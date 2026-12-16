#!/usr/bin/env node
// PreToolUse hook for Bash: while a ship run is live in this checkout, deny what ship-plan never
// authorizes but its `allowed-tools` patterns would let through: a force push, an admin merge and
// `--no-verify`. Node only, no dependencies. Any internal error allows the call.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkoutRoot, liveShipRun } from './agent-dispatch.mjs';

// The argument lists of a shell line's simple commands, quotes and backslashes removed as Bash does.
function simpleCommands(line) {
  const commands = [[]];
  let word = null;
  const endWord = () => { if (word !== null) commands.at(-1).push(word); word = null; };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '\\') {
      if (line[++i] !== '\n') word = (word ?? '') + (line[i] ?? '');
    } else if (c === '$' && /["']/.test(line[i + 1] ?? '')) {
      continue;
    } else if (c === '"' || c === "'") {
      word ??= '';
      while (++i < line.length && line[i] !== c) {
        if (c === '"' && line[i] === '\\' && ++i < line.length && line[i] === '\n') continue;
        word += line[i] ?? '';
      }
    } else if (c === '&' && (line[i - 1] === '>' || line[i + 1] === '>')) {
      word = (word ?? '') + c;
    } else if (/[\n;&|()`]/.test(c)) {
      endWord();
      commands.push([]);
    } else if (/\s/.test(c)) {
      endWord();
    } else {
      word = (word ?? '') + c;
    }
  }
  endWord();
  return commands;
}

const GIT_OPTIONS_WITH_VALUE = ['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env'];

function blockedGit(args) {
  let at = 0;
  while (args[at]?.startsWith('-')) at += GIT_OPTIONS_WITH_VALUE.includes(args[at]) ? 2 : 1;
  const [subcommand, ...rest] = args.slice(at);
  const flags = rest.includes('--') ? rest.slice(0, rest.indexOf('--')) : rest;
  // A letter that takes a value ends a cluster: `-mn` is the message "n".
  if (subcommand === 'push' && (flags.some((a) => /^(--for|-[^-o]*f)/.test(a)) || rest.some((a) => /^\+./.test(a)))) return 'a force push';
  if (['commit', 'merge', 'push'].includes(subcommand) && flags.some((a) => /^--no-veri/.test(a))) return '`--no-verify`';
  if (subcommand === 'commit' && flags.some((a) => /^-[^-cmtuCFSU]*n/.test(a))) return '`--no-verify`';
  return null;
}

// What the line does that ship-plan never authorizes, or null. A word that holds spaces can be a
// command itself (`bash -c "…"`), so it is read again as a line.
function blockedIn(line) {
  for (const words of simpleCommands(line)) {
    for (const [i, word] of words.entries()) {
      const args = words.slice(i + 1);
      const what = /(^|\/)git$/.test(word) ? blockedGit(args)
        : /(^|\/)gh$/.test(word) && args.includes('pr') && args.includes('merge') && args.some((a) => /^--admin\b/.test(a)) ? '`gh pr merge --admin`'
        : /[\s`(]/.test(word) && word !== line ? blockedIn(word)
        : null;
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

function main() {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8'));
    const reason = decideBash(input.tool_input?.command, () => liveShipRun(checkoutRoot(input.cwd || process.cwd()), Date.now()));
    if (reason) {
      const out = { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason };
      process.stdout.write(JSON.stringify({ hookSpecificOutput: out }));
    }
  } catch (e) {
    process.stderr.write(`ship-guard: ${e?.message ?? e}\n`); // allow, and say why
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
