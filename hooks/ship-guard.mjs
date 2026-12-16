#!/usr/bin/env node
// PreToolUse hook for Bash: while a ship run is live in this checkout, deny what ship-plan never
// authorizes but its `allowed-tools` patterns would let through: a force push, an admin merge and
// `--no-verify`. Node only, no dependencies. Any internal error allows the call.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkoutRoot, liveShipRun } from './agent-dispatch.mjs';

// Each stays inside one simple command: no newline, `;`, `&` or `|` in between.
const BLOCKED = [
  [/\bgit\b[^\n;&|]*\spush\b[^\n;&|]*\s(?:--force|-[a-zA-Z]*f|\+\S)/, 'a force push'],
  [/\bgh\s+pr\s+merge\b[^\n;&|]*\s--admin\b/, '`gh pr merge --admin`'],
  [/\bgit\b[^\n;&|]*\s(?:commit|merge|push)\b[^\n;&|]*\s--no-verify\b/, '`--no-verify`'],
];

// Bash drops these before git or gh sees its arguments, so `"--force"` is `--force`.
const unquote = (command) => command.replace(/\\\n/g, '').replace(/\\(.)/g, '$1').replace(/\$?["']/g, '');

// The deny reason, or null to allow. findLive runs only when the command matches.
export function decideBash(command, findLive) {
  const plain = unquote(command ?? '');
  const what = BLOCKED.find(([re]) => re.test(plain))?.[1];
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
