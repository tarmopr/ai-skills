#!/usr/bin/env node
// PreToolUse hook for Bash: while a ship run is live in this checkout, deny what ship-plan never
// authorizes but its `allowed-tools` patterns would let through: a force push, an admin merge and
// `--no-verify`. It also asks for a prompt, live run or not, when a `gh api` call that
// `allowed-tools` pre-approves as a read has any argument that a read does not need, a variable
// included; it does not judge a `gh api graphql` call. It catches a run's slips, not evasion: a
// denied flag built from a variable or an escape code gets through. Node only, no dependencies.
// Any internal error allows the call.
import { readFileSync } from 'node:fs';
import { checkoutRoot, isEntry, liveShipRun } from './agent-dispatch.mjs';

// The argument lists of a shell line's simple commands, quotes and backslashes removed as Bash does.
// The commands inside an unquoted substitution are in the list too. Its text (at most 1000 characters,
// so that deep nesting stays cheap) stays in the word it stands in, with `.` for what would make a
// caller read it a second time, take it for a redirection or miss the end of the flag before it.
// With `skipComments`, a comment ends at the newline or at the backtick that closes a substitution around it.
function simpleCommands(line, skipComments) {
  let command = [];
  let word = null;
  const commands = [command];
  // Every `(` and backtick not closed yet; a substitution holds the command and word around it. `ticks`:
  // it is a backtick one or stands in one.
  const open = [];
  const endWord = () => { if (word !== null) command.push(word); word = null; };
  const endCommand = () => { endWord(); commands.push(command = []); };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '\\') {
      if (line[++i] !== '\n') word = (word ?? '') + (line[i] ?? '');
    } else if (c === '$' && line[i + 1] === '$') {
      word = (word ?? '') + c + line[i++]; // the shell's pid: a quote after it is a plain one
    } else if (c === '"' || c === "'" || (c === '$' && /["']/.test(line[i + 1] ?? ''))) {
      const quote = c === '$' ? line[++i] : c; // a backslash escapes in all but a plain '…'
      word ??= '';
      while (++i < line.length && line[i] !== quote) {
        if (c !== "'" && line[i] === '\\' && ++i < line.length && line[i] === '\n') continue;
        word += line[i] ?? '';
      }
    } else if (c === '#' && word === null && skipComments) {
      const comment = open.at(-1)?.ticks ? /(?:\\[\\`]|[^\n`])*/y : /[^\n]*/y;
      comment.lastIndex = i;
      i += comment.exec(line)[0].length - 1;
    } else if (c === '&' && (line[i - 1] === '>' || line[i + 1] === '>')) {
      word = (word ?? '') + c;
    } else if (c === open.at(-1)?.close) {
      endWord();
      const outer = open.pop();
      if (outer.command) {
        ({ command, word } = outer);
        word = (word ?? '') + line.slice(outer.at, Math.min(i, outer.at + 1000)).replace(/[\s`(<>&]+/g, '.') + ')';
      } else endCommand();
    } else if (c === '`' || (/[$<>]/.test(c) && line[i + 1] === '(')) {
      if (c !== '`') word = (word ?? '') + line[i++];
      open.push({ close: c === '`' ? c : ')', ticks: c === '`' || open.at(-1)?.ticks, command, word, at: i });
      word = null;
      endCommand();
    } else if (/[\n;&|()]/.test(c)) {
      if (c === '(') open.push({ close: ')', ticks: open.at(-1)?.ticks });
      endCommand();
    } else if (/\s/.test(c)) {
      endWord();
    } else {
      word = (word ?? '') + c;
    }
  }
  endWord();
  for (const outer of open) if (outer.word) outer.command.push(outer.word); // never closed: split there
  return commands;
}

// The commands to judge, each with whether comments were skipped. A line with a `#` is read both ways:
// a comment's quote can hide the next line, and not every `#` that looks like a comment is one.
function* commandsOf(line) {
  for (const skipComments of line.includes('#') ? [true, false] : [true]) {
    for (const words of simpleCommands(line, skipComments)) yield [words, skipComments];
  }
}

const GIT_OPTIONS_WITH_VALUE = ['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env'];

// The program's name: alone, after a path or glued to a substitution.
const GIT = /(^|[/)])git$/;
const GH = /(^|[/)])gh$/;
// A subcommand or option without a substitution glued to its end.
const bare = (word) => word?.endsWith(')') ? word.replace(/\$?\..*/s, '') : word;

function blockedGit(args) {
  let at = 0;
  while (args[at]?.startsWith('-')) at += GIT_OPTIONS_WITH_VALUE.includes(bare(args[at])) ? 2 : 1;
  const subcommand = bare(args[at]);
  const rest = args.slice(at + 1);
  // A letter that takes a value ends a cluster: `-mn` is the message "n".
  if (subcommand === 'push' && rest.some((a) => /^(--for|-[^-o]*f|\+.)/.test(a))) return 'a force push';
  if (['commit', 'merge', 'push'].includes(subcommand) && rest.some((a) => /^--no-veri/.test(a))) return '`--no-verify`';
  if (subcommand === 'commit' && rest.some((a) => /^-[^-cmtuCFSU]*n/.test(a))) return '`--no-verify`';
  return null;
}

function blockedGh(args) {
  const merges = ['pr', 'merge'].every((name) => args.some((a) => bare(a) === name));
  return merges && args.some((a) => /^--admin\b/.test(a)) ? '`gh pr merge --admin`' : null;
}

// What the line does that ship-plan never authorizes, or null. A word that holds spaces can be a
// command itself (`bash -c "…"`), so it is read again as a line.
function blockedIn(line) {
  for (const [words] of commandsOf(line)) {
    for (const [i, word] of words.entries()) {
      const what = (GIT.test(word) && blockedGit(words.slice(i + 1)))
        || (GH.test(word) && blockedGh(words.slice(i + 1)))
        || (/[\s`(]/.test(word) && word !== line && blockedIn(word));
      if (what) return what;
    }
  }
  return null;
}

// The deny reason, or null to allow. findLive runs only when the command matches.
export function decideBash(command, findLive) {
  const what = blockedIn(command ?? '');
  if (!what) return null;
  const live = findLive();
  if (!live) return null;
  return `Blocked: ${what}. A ship run is live in this checkout (${live}), and ship-plan never authorizes it. Put it in the run's question batch with the exact command, and go on with what it does not block.`;
}

// The `gh api` reads that the skills' `allowed-tools` pre-approve, the `graphql` ones aside. A `*` there matches any text, so
// the same entries would let a write through.
const PRE_APPROVED = /^api (user --jq \.login --hostname |repos\/.*\/(milestones|issues\/.*\/(sub_issues|parent)|rules\/branches\/|branches\/.*\/protection\/required_pull_request_reviews))/s;
const READ_FLAG = /^(--paginate|--slurp|--(hostname|jq)=.*|--method=GET|-XGET)$/s;
const READ_OPTIONS = ['--hostname', '--jq', '-q'];

// Whether the arguments after the path are only those of a read; a redirection counts as none.
// With comments skipped, a word that begins with `#` was quoted and is judged like any other. Without,
// it may start a comment: the rest counts as none, unless a word there begins with `-`.
function onlyReads(args, skipComments) {
  for (let i = 2; i < args.length; i++) {
    const a = args[i];
    if (!skipComments && a.startsWith('#')) return !args.slice(i).some((later) => later.startsWith('-'));
    if (READ_FLAG.test(a) || /^(\d*|&)[<>]+&?[^<>&]+$|^\d*>&\d$/.test(a)) continue;
    if (READ_OPTIONS.includes(a) || /^(\d*|&)[<>]+$/.test(a)) i++;
    else if (/^(-X|--method)$/.test(a) && args[i + 1] === 'GET') i++;
    else return false;
  }
  return true;
}

// Whether the line has such a call that is more than a read. A word that holds spaces is read again
// as a line, as in blockedIn.
export function widerThanRead(line) {
  for (const [words, skipComments] of commandsOf(line ?? '')) {
    for (const [i, word] of words.entries()) {
      const args = GH.test(word) ? words.slice(i + 1) : [];
      if (PRE_APPROVED.test(args.join(' ')) && !onlyReads(args, skipComments)) return true;
      if (/[\s`(]/.test(word) && word !== line && widerThanRead(word)) return true;
    }
  }
  return false;
}

const ASK_REASON = 'This `gh api` call is more than the read that the ship skills pre-approve on this path, so it needs a yes. Nobody there to give one: go on without it, and name it in the report.';

function main() {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8'));
    const command = input.tool_input?.command;
    const denied = decideBash(command, () => liveShipRun(checkoutRoot(input.cwd || process.cwd()), Date.now()));
    if (denied || widerThanRead(command)) {
      const out = { hookEventName: 'PreToolUse', permissionDecision: denied ? 'deny' : 'ask', permissionDecisionReason: denied ?? ASK_REASON };
      process.stdout.write(JSON.stringify({ hookSpecificOutput: out }));
    }
  } catch (e) {
    process.stderr.write(`ship-guard: ${e?.message ?? e}\n`); // allow, and say why
  }
}

if (isEntry(import.meta.url)) main();
