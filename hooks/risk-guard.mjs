#!/usr/bin/env node
// PreToolUse hook for Bash: ask before a command that scales, resizes or deletes something that is running, and point
// to the risk-check skill. A reminder, not a security boundary: a script, an alias, a variable, a heredoc fed to a
// shell, another tool or another CLI gets through. The list is `BUILT_IN` plus the config's `## Risky commands`.
// Node only, no dependencies. Any internal error allows the call.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkoutRoot, isEntry } from './agent-dispatch.mjs';
import { commandsOf } from './ship-guard.mjs';

// An entry is a program, then words of its subcommand that stand side by side in the call, then flags that stand
// anywhere in it. The options that change a size, by the `az … update --help` of the services that have one:
const SIZES = ['sku', 'sku-name', 'vm-sku', 'size', 'size-gb', 'vm-size', 'tier', 'edition', 'service-objective', 'capacity', 'min-capacity', 'number-of-workers',
  'max-elastic-worker-count', 'min-instances', 'max-burst', 'node-count', 'count', 'min-count', 'max-count', 'min-replicas', 'max-replicas',
  'cpu', 'memory', 'throughput', 'max-throughput', 'maximum-throughput-units',
  'storage-size', 'max-size'];
const VERBS = ['delete', 'delete-batch', 'delete-instances', 'delete-machines', 'purge', 'scale', 'resize'];
const BUILT_IN = [...VERBS.map((verb) => `az ${verb}`), ...SIZES.map((size) => `az update --${size}`)];

const NOTHING_HAPPENS = /^(--help|--what-if|--dryrun|--dry-run(=(client|server))?)$/;
// What may stand before a command. After a wrapper or a shell, with options of its own, any later word may be the program.
const BEFORE = /^(do|then|else|if|elif|while|until|time|!|\{|\w+=.*)$/s;
const WRAPPER = /^(sudo|env|timeout|nohup|nice|xargs|exec|command)$/;
const SHELL = /^((ba|z|da|s)?sh|eval)$/;
const HEREDOC = /(?<!<)<<-?[ \t]*\\?(['"]?)([\w.-]+)\1([^\n]*)(?:\n(?![ \t]*\2[ \t]*(?:\n|$))[^\n]*)*\n[ \t]*\2[ \t]*(?=\n|$)/g;
const name = (word) => word.split('/').at(-1);

function matches(entry, program, args) {
  const [first, ...rest] = entry.split(/\s+/);
  if (name(first) !== program) return false;
  const words = rest.filter((w) => !w.startsWith('-'));
  const flags = rest.filter((w) => w.startsWith('-'));
  // One word right after an option is that option's value: `group show -n delete`.
  const isOptionValue = (i) => words.length === 1 && /^-[^=]*$/.test(args[i - 1] ?? '');
  return flags.every((f) => args.some((a) => a === f || a.startsWith(`${f}=`)))
    && (!words.length || args.some((_, i) => !isOptionValue(i) && words.every((w, j) => args[i + j] === w)));
}

// Whether the line runs a listed command. Text that only quotes one does not count: a heredoc's body, an argument.
export function risky(line, entries = BUILT_IN) {
  for (const [words] of commandsOf(String(line ?? '').replace(HEREDOC, '$3'))) {
    const start = words.findIndex((w) => !BEFORE.test(w));
    const wraps = WRAPPER.test(words[start]) || SHELL.test(name(words[start] ?? ''));
    for (const [i, word] of words.entries()) {
      if (/^(\w+=)?\$\(/.test(word) && word !== line && risky(word, entries)) return true;
      const isProgram = i === start || (wraps && i > start);
      if (!isProgram) continue;
      const args = words.slice(i + 1);
      if (SHELL.test(name(word)) && args.some((a) => /\s/.test(a) && risky(a, entries))) return true;
      if (!args.some((a) => NOTHING_HAPPENS.test(a)) && entries.some((e) => matches(e, name(word), args))) return true;
    }
  }
  return false;
}

// The bullets of the config's `## Risky commands`. One in an HTML comment or a fenced block is an example.
export function repoEntries(configText) {
  const text = configText.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*(```|~~~)[\s\S]*?^\s*\1.*$/gm, '');
  const section = text.split(/^##\s+/m).find((s) => /^risky commands\s*$/im.test(s.split('\n', 1)[0])) ?? '';
  return [...section.matchAll(/^\s*[-*]\s+(?:`([^`\n]+)`|([^`\n]+))/gm)].map((m) => (m[1] ?? m[2]).trim()).filter(Boolean);
}

function readConfig(cwd) {
  try {
    return readFileSync(join(checkoutRoot(cwd), '.claude', 'ship-plan.md'), 'utf8');
  } catch {
    return '';
  }
}

const REASON = 'This can change or delete something that is running or hard to get back. Not checked yet? Say no and ask for the risk-check skill: what was measured, what depends on it, how to undo it. Nobody there to say yes: it did not run. Do not run it another way; name it in the report.';

function main() {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8'));
    const command = input.tool_input?.command;
    if (risky(command) || risky(command, repoEntries(readConfig(input.cwd || process.cwd())))) {
      const out = { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: REASON };
      process.stdout.write(JSON.stringify({ hookSpecificOutput: out }));
    }
  } catch (e) {
    process.stderr.write(`risk-guard: ${e?.message ?? e}\n`); // allow, and say why
  }
}
if (isEntry(import.meta.url)) main();
