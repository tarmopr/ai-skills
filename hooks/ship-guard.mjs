#!/usr/bin/env node
// PreToolUse hook for Bash: while a ship run is live in this checkout, deny what ship-plan never
// authorizes but its `allowed-tools` patterns would let through: a force push, an admin merge and
// `--no-verify`. It also asks for a prompt, live run or not, when a call that an `allowed-tools` wildcard
// pre-approves has arguments that `GIVEN` does not let pass, since they could make it another act than the
// skill texts give. It catches a run's slips, not evasion: a denied flag built from a variable or an escape code
// gets through. Node only, no dependencies.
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
export function* commandsOf(line) {
  for (const skipComments of line.includes('#') ? [true, false] : [true]) {
    for (const words of simpleCommands(line, skipComments)) yield [words, skipComments];
  }
}

const GIT_OPTIONS_WITH_VALUE = ['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env'];

// The program's name: alone, after a path or glued to a substitution.
const GIT = /(^|[/)])git$/;
const GH = /(^|[/)])gh$/;
const PROGRAM = /(^|[/)])(gh|git|az)$/;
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

// The calls the skills' `allowed-tools` wildcards pre-approve, and what the skill texts give them. A `*` there matches
// any text, so an entry takes more than its call. `call` matches the calls of one or more entries, the program first.
// `options` are the ones that may follow the first `skip` arguments, with the values each may have (`null`: a switch, at
// most `=true` or `=false`; `GLUED`: any, but only after a `=`, so the word after it is judged by itself), and `free` is
// how many other words may, each matching `word`. `stop` instead names the arguments that do more, where git has too many
// harmless ones to list. With `takes`, the word after an option it matches is a value, and after `--` come only paths. An
// entry with no rule here only reads, can be undone or is a script of ours that checks its arguments:
// `ship-guard.test.mjs` says which.
const ANY = /^/;
const GLUED = 'glued';
const REPO = { '-R': ANY, '--repo': ANY };
const READ = { '--hostname': ANY, '--jq': ANY, '-q': ANY, '--paginate': null, '--slurp': null };
const FIELD = /^(?!query=|operationName=)\w+=/;
const AZ = { '--query': ANY, '-o': ANY, '--output': ANY, '--org': ANY, '--organization': ANY };
const INVOKE = { ...AZ, '--route-parameters': ANY, '--api-version': ANY };
const PARAMETER = { free: Infinity, word: /^\w+=/ };
const BRANCH = '(feature|fix|docs|chore|refactor)/';
const GIVEN = [
  { call: /^gh api (user --jq \.login --hostname |repos\/.*\/(milestones|issues\/.*\/(sub_issues|parent)|rules\/branches\/|branches\/.*\/protection\/required_pull_request_reviews))/s,
    skip: 2, options: { ...READ, '-X': /^GET$/, '--method': /^GET$/, '-XGET': null } },
  { call: /^gh api graphql -f query=query ReviewThreads/, skip: 4, options: { ...READ, '-f': FIELD, '-F': FIELD } },
  { call: /^gh api graphql -f query=mutation (ReplyToThread|ResolveThread)/, skip: 3, options: { ...READ, '-f': FIELD, '-F': FIELD }, free: 1,
    word: /^query=mutation (ReplyToThread(\([^(){}]*\))?\s*\{\s*addPullRequestReviewThreadReply|ResolveThread(\([^(){}]*\))?\s*\{\s*resolveReviewThread)\(input:\s*\{[^(){}]*\}\)[\w\s{}]*$/ },
  { call: /^gh pr merge .*--(squash|merge) --delete-branch/s, skip: 2, options: { ...REPO, '--match-head-commit': ANY, '--squash': null, '--merge': null, '--delete-branch': null, '--auto': null }, free: 1 },
  { call: /^gh pr edit .*--add-reviewer /s, skip: 2, options: { ...REPO, '--add-reviewer': ANY }, free: 1 },
  { call: /^gh (pr|issue) comment /, skip: 2, options: { ...REPO, '--body': ANY, '-b': ANY, '--body-file': ANY, '-F': ANY }, free: 1 },
  { call: /^gh label create /, skip: 2, options: { ...REPO, '--color': ANY, '-c': ANY, '--description': ANY, '-d': ANY }, free: 1 },
  { call: /^az devops invoke --area git --resource pullRequests --http-method POST /, skip: 8, options: { ...INVOKE, '--in-file': ANY }, ...PARAMETER },
  { call: /^az devops invoke --area build --resource (timeline|logs) /, skip: 6, options: { ...INVOKE, '--http-method': /^GET$/ }, ...PARAMETER },
  { call: /^az devops invoke --area git --resource pullRequestThreads /, skip: 6, options: { ...INVOKE, '--in-file': ANY, '--http-method': /^(GET|POST|PATCH)$/ }, ...PARAMETER },
  { call: /^az devops invoke --area git --resource pullRequestThreadComments /, skip: 6, options: { ...INVOKE, '--in-file': ANY, '--http-method': /^(GET|POST)$/ }, ...PARAMETER },
  { call: /^az repos pr update --id .*--status completed --squash (true|false) --delete-source-branch true/s, skip: 3,
    options: { ...AZ, '--id': ANY, '--status': /^completed$/, '--squash': ANY, '--delete-source-branch': /^true$/, '--merge-commit-message': ANY } },
  { call: new RegExp(`^git push (-u )?origin ${BRANCH}`), skip: 2, free: 2, word: new RegExp(`^(origin|${BRANCH}[^:]*)$`),
    options: { '-u': null, '--set-upstream': null, '-q': null, '--quiet': null, '-v': null, '--verbose': null, '--porcelain': null, '--progress': null, '-n': null, '--dry-run': null, '-o': ANY, '--follow-tags': null,
      '-f': null, '--force': null, '--force-with-lease': GLUED, '--force-if-includes': null, '--no-verify': null } },
  { call: /^git reset --keep origin\//, skip: 3, options: { '-q': null, '--quiet': null } },
  { call: /^git add /, stop: /^(-[^-]*f|--f)/, takes: /^--(chmod|pathspec-from-file)$/ },
  { call: /^git (log|diff) /, stop: /^--output(?!-)/, takes: /^(-[a-z]*[SG]|--grep|--author|--committer)$/ },
  { call: /^git grep /, stop: /^(-[^-efmABC]*O|--op)/, takes: /^-[^-efmABCO]*[ef]$/ },
  { call: /^git fetch origin /, stop: /^--upl|:(?!refs\/(remotes|tags)\/).*\*/ },
  { call: new RegExp(`^git switch ((-c )?${BRANCH}|--detach origin/)`), stop: /^(-[^-]*f|--force(?!-)|--di)/ },
  { call: /^SHIP_QUEUE_PARENT=.* claude -p /s, skip: 0, free: 1, word: /^claude$/, options: { '-p': null, '--output-format': ANY, '--model': ANY, '--effort': ANY, '--permission-mode': ANY, '--add-dir': ANY } },
];

// Whether the arguments are only what the rule lets pass. With `options`, a redirection counts as none, and with
// comments skipped, a word that begins with `#` was quoted and is judged like any other. Without,
// it may start a comment: the rest counts as none, unless a word there begins with `-`.
function onlyGiven(args, { skip = 0, options = {}, free = 0, word = /^[^-]/, stop, takes }, skipComments) {
  for (let i = skip; i < args.length; i++) {
    const a = args[i];
    if (stop) {
      if (takes && a === '--') return true;
      if (stop.test(a)) return false;
      if (takes?.test(a)) i++;
      continue;
    }
    if (!skipComments && a.startsWith('#')) return !args.slice(i).some((later) => later.startsWith('-'));
    if (/^(\d*|&)[<>]+&?[^<>&]+$|^\d*>&\d$/.test(a)) continue;
    // The next word is the file. With a `-` it may be an option instead: a quoted `>` redirects nothing.
    if (/^(\d*|&)[<>]+$/.test(a)) { if (args[++i]?.startsWith('-')) return false; continue; }
    const [, name, glued] = /^(--[^=]+)=(.*)$/s.exec(a) ?? [a, a];
    if (Object.hasOwn(options, name)) {
      const values = options[name];
      if (values === null) {
        if (!/^(true|false)$/.test(glued ?? 'true')) return false;
      } else if (values !== GLUED && !values.test(glued ?? args[++i] ?? '')) return false;
    } else if (a.startsWith('-') || !word.test(a) || --free < 0) return false;
  }
  return true;
}

// Whether the line has a call that an entry pre-approves and that is more than the skills give. A word that
// holds spaces is read again as a line, as in blockedIn.
export function widerThanGiven(line) {
  for (const [words, skipComments] of commandsOf(line ?? '')) {
    for (const [i, word] of words.entries()) {
      const program = PROGRAM.exec(word)?.[2] ?? (word.startsWith('SHIP_QUEUE_PARENT=') ? word : null);
      if (program) {
        const args = words.slice(i + 1);
        const call = [program, ...args].join(' ');
        if (GIVEN.some((rule) => rule.call.test(call) && !onlyGiven(args, rule, skipComments))) return true;
      }
      if (/[\s`(]/.test(word) && word !== line && widerThanGiven(word)) return true;
    }
  }
  return false;
}

const ASK_REASON = 'This call does more than the one the ship skills pre-approve with this command, so it needs a yes. Nobody there to give one: go on without it, and name it in the report.';

function main() {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8'));
    const command = input.tool_input?.command;
    const denied = decideBash(command, () => liveShipRun(checkoutRoot(input.cwd || process.cwd()), Date.now()));
    if (denied || widerThanGiven(command)) {
      const out = { hookEventName: 'PreToolUse', permissionDecision: denied ? 'deny' : 'ask', permissionDecisionReason: denied ?? ASK_REASON };
      process.stdout.write(JSON.stringify({ hookSpecificOutput: out }));
    }
  } catch (e) {
    process.stderr.write(`ship-guard: ${e?.message ?? e}\n`); // allow, and say why
  }
}

if (isEntry(import.meta.url)) main();
