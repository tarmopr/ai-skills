// The Claude Code plugin pr-review-toolkit, for OpenCode: its agents and its review-pr command,
// read from the user's Claude Code install when OpenCode starts, so they follow `claude plugin update`.
// Nothing is copied into this repo. No dependencies.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

export const TOOLKIT = 'pr-review-toolkit';
const DESCRIPTION_MAX = 300;

export function claudeDir(env = process.env) {
  return env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');
}

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
};
const hasFiles = (dir) => existsSync(join(dir, 'agents')) || existsSync(join(dir, 'commands'));

/**
 * The install directory of the Claude Code plugin, or null. `installed_plugins.json` first (the user's
 * own install, then any other scope); then the newest version under `plugins/cache/<marketplace>/`.
 */
export function findToolkit(dir = claudeDir()) {
  const plugins = readJson(join(dir, 'plugins', 'installed_plugins.json'))?.plugins ?? {};
  for (const [key, entries] of Object.entries(plugins)) {
    if (!key.startsWith(`${TOOLKIT}@`) || !Array.isArray(entries)) continue;
    const ordered = [...entries].sort((a, b) => Number(b?.scope === 'user') - Number(a?.scope === 'user'));
    for (const entry of ordered) if (entry?.installPath && hasFiles(entry.installPath)) return entry.installPath;
  }
  const cache = join(dir, 'plugins', 'cache');
  try {
    for (const market of readdirSync(cache)) {
      const versions = join(cache, market, TOOLKIT);
      if (!existsSync(versions)) continue;
      const newest = readdirSync(versions).filter((v) => !v.startsWith('.')).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).at(-1);
      if (newest && hasFiles(join(versions, newest))) return join(versions, newest);
    }
  } catch {
    // no cache directory
  }
  return null;
}

/** Frontmatter fields and body. Plain, quoted and block (`|`, `>`) scalars; no nesting. */
export function splitFrontmatter(text) {
  const m = text.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { fields: {}, body: text };
  const fields = {};
  const lines = m[1].split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const kv = lines[i].match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    const [, key, raw] = kv;
    const block = raw.match(/^([|>])[+-]?$/);
    if (block) {
      const rows = [];
      while (i + 1 < lines.length && (lines[i + 1].trim() === '' || /^\s/.test(lines[i + 1]))) rows.push(lines[(i += 1)]);
      const indent = Math.min(...rows.filter((r) => r.trim()).map((r) => r.match(/^\s*/)[0].length));
      const text2 = rows.map((r) => r.slice(Number.isFinite(indent) ? indent : 0)).join('\n').trim();
      fields[key] = block[1] === '>' ? text2.replace(/\n(?!\n)/g, ' ') : text2;
    } else if (/^".*"$/.test(raw)) {
      try {
        fields[key] = JSON.parse(raw);
      } catch {
        fields[key] = raw.slice(1, -1);
      }
    } else {
      fields[key] = raw.replace(/^'(.*)'$/, '$1');
    }
  }
  return { fields, body: m[2] };
}

/** The part of a description that says when to use the agent: before the first example, one line, capped. */
export function shortDescription(text) {
  const head = String(text ?? '').split(/\n\s*Examples?:|<example>/)[0].replace(/\s+/g, ' ').trim();
  if (head.length <= DESCRIPTION_MAX) return head;
  return `${head.slice(0, DESCRIPTION_MAX).replace(/\s+\S*$/, '')}…`;
}

const markdownFiles = (dir) => {
  try {
    return readdirSync(dir).filter((f) => f.endsWith('.md') && !f.startsWith('.')).sort();
  } catch {
    return [];
  }
};

/**
 * Agents for ctx.agent.transform, ids `pr-review-toolkit:<name>`. `model` and `color` are dropped: the
 * toolkit's `opus` and colour names mean nothing to OpenCode, and a subagent inherits the caller's model.
 */
export function readAgents(root, onError = () => {}) {
  const agents = [];
  for (const file of markdownFiles(join(root, 'agents'))) {
    try {
      const { fields, body } = splitFrontmatter(readFileSync(join(root, 'agents', file), 'utf8'));
      const name = fields.name || basename(file, '.md');
      if (!body.trim()) throw new Error('empty prompt');
      agents.push({ id: `${TOOLKIT}:${name}`, description: shortDescription(fields.description), system: body.trim() });
    } catch (e) {
      onError(`agent ${file}: ${e?.message ?? e}`);
    }
  }
  return agents;
}

export const COMMAND_NOTE = `OpenCode: start each review agent with the \`subagent\` tool, \`agent\` set to \`${TOOLKIT}:<name>\` (the names below are those without the prefix), and a prompt naming the changed files or diff range. Subagents run in the background and report when idle, so "sequential" means waiting for one report before starting the next, and "parallel" means starting them all, then waiting. Do not poll.`;

/** The command for ctx.command.transform: the toolkit's `review-pr`, as a prompt with its arguments filled in. */
export function readCommands(root, onError = () => {}) {
  const commands = [];
  for (const file of markdownFiles(join(root, 'commands'))) {
    try {
      const { fields, body } = splitFrontmatter(readFileSync(join(root, 'commands', file), 'utf8'));
      if (!body.trim()) throw new Error('empty prompt');
      commands.push({ name: `${TOOLKIT}:${basename(file, '.md')}`, description: fields.description || '', template: body.trim() });
    } catch (e) {
      onError(`command ${file}: ${e?.message ?? e}`);
    }
  }
  return commands;
}

/** The prompt a command sends: the note, then the template with `$ARGUMENTS` replaced. */
export const commandPrompt = (command, args) => `${COMMAND_NOTE}\n\n${command.template.replaceAll('$ARGUMENTS', () => args ?? '')}`;
