#!/usr/bin/env node
// PreToolUse hook for Bash: ask before a command that scales, resizes or deletes something that is running, and point
// to the risk-check skill. A reminder, not a security boundary. What gets through: a script, an alias, a function that
// holds the program itself, a variable, a heredoc fed to a shell, a substitution in a heredoc's body or in a quoted
// text that does not start with `$(`, the rest of a command after a `#` in nested quotes, the commands after an
// odd quote in nested quotes (`"${v//'"'/}"`) or after a heredoc with an odd quote in its body on a line that
// `withoutHeredocs` misreads (a `((` that is two subshells, a `#` in `[[ … ]]`, a comment glued to a `)`), `az rest`,
// `az … update --set`, another tool or another CLI.
// The list is `BUILT_IN`, each `az … update` with an option that sets a size, and the config's `## Risky commands`.
// Node only, no dependencies. Any internal error allows the call.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkoutRoot, isEntry } from './agent-dispatch.mjs';
import { commandsOf } from './ship-guard.mjs';

// An entry is a program, then words of its subcommand that stand side by side in the call, then flags that stand
// anywhere in it. A `^` before the first of those words: only options, and a value of one, stand before it.
const VERBS = ['delete', 'delete-batch', 'delete-instances', 'delete-machines', 'purge', 'scale', 'resize'];
// The short forms of an option that sets a size, by service: the same letter means something else on another one.
const SHORT = ['sql db update -c', 'sql db update -e', 'sql elastic-pool update -c', 'sql elastic-pool update -e', 'sql instance-pool update -c',
  'sql instance-pool update -e', 'sql mi update -c', 'sql mi update -e', 'appservice plan update -m', 'aks nodepool update -s',
  'aks nodepool manual-scale update -c', 'aks bastion update -s', 'acr agentpool update -c', 'cosmosdb service update -c',
  'cosmosdb mongocluster update -d', 'disk update -z', 'disk config update -z', 'managed-cassandra datacenter update -n', 'maps account update -s',
  'storage share-rm update -q', 'webapp update -i', 'webapp update -w'];
const BUILT_IN = [...VERBS, ...SHORT].map((words) => `az ${words}`);
// An option sets a size when its name ends in a word for a size, then at most bounds or units. A rule, since a list of
// names was always short of some: the update commands of az 2.90.0 have 144 such options.
const SIZE = /^--([a-z0-9-]+-)?(sku(-name|-tier)?|tier|sizes?|capacity|count|replicas|cpu|memory|iops|mbps|mibps|throughput|storage|quota|dtu|v-?cores|instances|executors|workers|nodes|units?|objective|edition|burst|partitions|bandwidth|(performance|service)-level)(-(max|min|limit|request|bytes|gb|mb|read-only|read-write|gbps|mibps|in-[a-z]+))*$/;
// Names that end like a size and set none.
const NO_SIZE = /^--(enable|disable)-|-(alerts-storage|approver-count|batch-size|blob-size|blocked-nodes|completion-count|delivery-count|message-size(-in-[a-z]+)?|rsa-size|seed-nodes)$|^--(os-sku|sample-size|window-size|use-uncompressed-size|prioritize-unhealthy-instances|organizational-unit)$/;
// `SIZE` takes a time that grows with the square of a name's length, so a name over 100 characters is not
// tested. The longest option found in az 2.90.0 has 67.
const setsSize = (arg) => { const [option] = arg.split('=', 1); return option.length <= 100 && SIZE.test(option) && !NO_SIZE.test(option); };

const NOTHING_HAPPENS = /^(--help|--what-if|--dryrun|--dry-run(=(client|server))?)$/;
// What may stand before a command. After a wrapper, a shell or a function of the line, any later word may be the program.
const BEFORE = /^(do|then|else|if|elif|while|until|time|!|\{|\w+=.*)$/s;
const WRAPPER = /^(sudo|env|g?timeout|nohup|nice|xargs|exec|command|caffeinate|stdbuf|watch)$/;
const FUNCTION = /(?:^|[\s;&|{(])(?:function[ \t]+([\w-]+)|([\w-]+)[ \t]*\(\))/g;
const SHELL = /^((ba|z|da|s)?sh|eval)$/;
const HEREDOC = /<<-?[ \t]*\\?(['"]?)([\w.-]+)\1(?=[\s;&|()<>`]|$)/y;
// What stands before a `#` that starts a comment. Without `)`: in `$(pwd)#gen` the `#` is part of the word.
const BEFORE_COMMENT = /^$|(?<!\\)[\s;&|(<>]$|\\\n$/;
const name = (word) => word.split('/').at(-1);

function matches(entry, program, args) {
  const [first, ...rest] = entry.split(/\s+/);
  if (name(first) !== program) return false;
  const words = rest.filter((w) => !w.startsWith('-'));
  const leads = words[0]?.startsWith('^');
  if (leads) words[0] = words[0].slice(1);
  const flags = rest.filter((w) => w.startsWith('-'));
  // One word right after an option is that option's value: `group show -n delete`.
  const isOption = (i) => /^-[^=]*$/.test(args[i] ?? '');
  const isOptionValue = (i) => words.length === 1 && isOption(i - 1);
  const isFirst = (i) => args.slice(0, i).every((a, j) => a.startsWith('-') || isOption(j - 1));
  return flags.every((f) => args.some((a) => a === f || a.startsWith(`${f}=`)))
    && (!words.length || args.some((_, i) => !isOptionValue(i) && (!leads || isFirst(i)) && words.every((w, j) => args[i + j] === w)));
}

const listed = (entries, program, args) => entries.some((e) => matches(e, program, args))
  || (entries === BUILT_IN && args.some(setsSize) && matches('az update', program, args));

// The line without its heredocs. `<<X` starts one only where Bash reads code: not in quotes, in a comment, in `((…))` or
// in `${…}`, where a `(` is text unless a `$` stands before it. A body goes only when its end line follows.
function withoutHeredocs(line) {
  if (!line.includes('<<')) return line;
  const ends = new Map(); // a delimiter → where the lines that hold only it begin
  let at = 0;
  for (const text of line.split('\n')) {
    const delimiter = /^[ \t]*([\w.-]+)[ \t]*$/.exec(text)?.[1];
    if (delimiter && !ends.has(delimiter)) ends.set(delimiter, []);
    ends.get(delimiter)?.push(at);
    at += text.length + 1;
  }
  const passed = new Map(); // a delimiter → how many of its lines are behind
  const open = []; // what is not closed yet: a `"`, a backtick, `}` of `${`, `)`, or `))` for one inside `((…))`
  let waiting = [], out = '', from = 0;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    const top = open.at(-1);
    const code = top !== '))' && top !== '}';
    if (c === '\\') i++;
    else if (c === '`') top === '`' ? open.pop() : open.push('`');
    else if (top === '"') {
      if (c === '"') open.pop();
      else if (c === '$' && line[i + 1] === '(') open.push(line[++i + 1] === '(' ? '))' : ')');
      else if (c === '$' && line[i + 1] === '{') open.push('}');
    } else if (c === '"') open.push('"');
    else if (c === "'") {
      if (top === '}' && open.at(-2) === '"' && !/^'[^'}]*'/.test(line.slice(i, i + 100))) continue; // text in `"${v:-it's}"`; the bound keeps it fast
      const escapes = /(?<![$\\])\$$/.test(line.slice(Math.max(0, i - 2), i));
      while (++i < line.length && line[i] !== "'") if (escapes && line[i] === '\\') i++;
    } else if (c === '$' && line[i + 1] === '{') open.push('}');
    else if (c === '}' && top === '}') open.pop();
    else if (c === '(') { if (top !== '}' || line[i - 1] === '$') open.push((top === '))' && line[i - 1] !== '$') || line[i + 1] === '(' ? '))' : ')'); }
    else if (c === ')' && top?.startsWith(')')) open.pop();
    else if (c === '#' && code && BEFORE_COMMENT.test(line.slice(Math.max(0, i - 2), i))) {
      while (i + 1 < line.length && line[i + 1] !== '\n' && !(top === '`' && line[i + 1] === '`')) i++;
    } else if (c === '<' && line[i - 1] !== '<' && code) {
      HEREDOC.lastIndex = i;
      const found = HEREDOC.exec(line);
      if (!found) continue;
      waiting.push(found[2]);
      out += line.slice(from, i);
      from = i + found[0].length;
      i = from - 1;
    } else if (c === '\n' && waiting.length) {
      let last = i; // the newline before the next body
      for (const delimiter of waiting) {
        const starts = ends.get(delimiter) ?? [];
        let n = passed.get(delimiter) ?? 0;
        while (n < starts.length && starts[n] <= last) n++;
        passed.set(delimiter, n);
        if (n === starts.length) continue;
        const next = line.indexOf('\n', starts[n]);
        last = next < 0 ? line.length : next;
      }
      waiting = [];
      if (last > i) {
        out += line.slice(from, i);
        from = last;
        i = last - 1;
      }
    }
  }
  return out + line.slice(from);
}

// Whether the line runs a listed command. Text that only quotes one does not count: a heredoc's body, an argument.
// `outer`: the functions of the line around this one.
export function risky(line, entries = BUILT_IN, outer = []) {
  const text = withoutHeredocs(String(line ?? ''));
  const functions = [...outer, ...[...text.matchAll(FUNCTION)].map((m) => m[1] ?? m[2])];
  // The programs the entries name. In one command only the first word of each, and the first shell, is judged: what
  // follows a later one follows it too, and a long command would be read once for every word.
  const programs = new Set(entries.map((e) => name(e.split(/\s+/, 1)[0])));
  for (const [all, skipsComments] of commandsOf(text)) {
    // The second reading is for a `#` that is no comment. It takes a real comment's words for arguments, so they are cut,
    // up to the next separator. A `;` or an apostrophe in a comment can so cost one prompt too many.
    const comment = skipsComments ? -1 : all.findIndex((w) => w.startsWith('#'));
    const words = comment < 0 ? all : all.slice(0, comment);
    const start = words.findIndex((w) => !BEFORE.test(w));
    const first = name(words[start] ?? '');
    const wraps = WRAPPER.test(first) || SHELL.test(first) || functions.includes(first);
    const unjudged = new Set(programs);
    let shellRead = false;
    const lastNoOp = words.findLastIndex((w) => NOTHING_HAPPENS.test(w)); // a program before it changes nothing
    for (const [i, word] of words.entries()) {
      if (/^(\w+=)?\$\(/.test(word) && word !== line && risky(word, entries, functions)) return true;
      const isProgram = i === start || (wraps && i > start);
      if (!isProgram) continue;
      const program = name(word);
      if (!shellRead && SHELL.test(program)) {
        shellRead = true;
        if (words.slice(i + 1).some((a) => /\s/.test(a) && risky(a, entries, functions))) return true;
      }
      if (i >= lastNoOp && unjudged.delete(program) && listed(entries, program, words.slice(i + 1))) return true;
    }
  }
  return false;
}

// The bullets of the config's `## Risky commands`. One in an HTML comment or a fenced block is an example.
export function repoEntries(configText) {
  const text = configText.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*(```|~~~)[\s\S]*?^\s*\1.*$/gm, '');
  const section = text.split(/^##\s+/m).find((s) => /^risky commands\s*$/im.test(s.split('\n', 1)[0])) ?? '';
  return [...section.matchAll(/^[ \t]*[-*][ \t]+(?:`([^`\n]+)`|([^`\n]+))/gm)].map((m) => (m[1] ?? m[2]).trim()).filter(Boolean);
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
