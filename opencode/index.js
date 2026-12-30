// ai-skills for OpenCode V2: registers the skills and ports three of the plugin's five Claude Code hooks.
// No dependencies: it runs from a git install with no `npm install`.
//   - skills/*/SKILL.md           -> ctx.skill.transform, with OpenCode notes and ${CLAUDE_SKILL_DIR} filled in
//   - SessionStart (handoffs)     -> a system part on a fresh session's model requests
//   - SessionStart (deps-check)   -> the same, once after an install or update
//   - PreToolUse on Agent         -> ctx.tool.hook('execute.before') on `subagent`
//   - pr-review-toolkit           -> its agents and review-pr command, read from the Claude Code install (toolkit.js)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkoutRoot, decideSubagent, liveShipRun } from '../hooks/agent-dispatch.mjs';
import { azDevopsExt, findMissing, formatReport, onPath, OPENCODE_REQUIREMENTS } from '../hooks/deps-check.mjs';
import { pendingHint } from '../skills/handoff/scripts/lib.mjs';
import { commandPrompt, findToolkit, readAgents, readCommands, TOOLKIT } from './toolkit.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS = join(ROOT, 'skills');

export const OPENCODE_NOTES = `**OpenCode notes.** This skill was written for Claude Code. Use these equivalents:
- \`AskUserQuestion\` is the \`question\` tool.
- The \`Skill\` tool, or a name like \`superpowers:brainstorming\` or \`ai-skills:ship-plan\`, is the \`skill\` tool with the bare id (\`brainstorming\`, \`ship-plan\`).
- An \`Agent\` dispatch is the \`subagent\` tool: \`agent\` (\`general\` for a general-purpose agent), \`description\`, \`prompt\`. Pass \`model\` as \`provider/model\` or \`provider/model#variant\`; there is no \`effort\` field, the variant plays that role. Subagents always run in the background and report when idle; pass \`sessionID\` to continue one.
- \`pr-review-toolkit:<name>\` agents (a bare \`code-reviewer\` means \`pr-review-toolkit:code-reviewer\`) are \`subagent\` agents of the same name, present when the Claude Code plugin is installed. If \`subagent\` says the agent does not exist, dispatch \`general\` with the same review brief.
- \`run_in_background\`, \`Monitor\` and \`PushNotification\` have no direct equivalent: run long commands with \`shell\` and \`background: true\`, and do not poll; you are told when they finish.
- \`EnterWorktree\` is \`tools.opencode.worktree_create\` inside \`execute\`; \`ToolSearch\` is the \`search\` function inside \`execute\`.
- Runner mode (\`--runner\`, \`Mode: runner\`), \`ship-queue\` and \`ship-backlog\` start \`claude -p\` children and need the \`claude\` CLI. In OpenCode use session mode; \`ship-queue\` and \`ship-backlog\` are not available.
- The main session's prompt cache lasts 5 minutes: a turn after a longer wait writes the whole context again. \`ship-issue\` and \`ship-plan\` stop with a handoff at their phase boundaries (ship-plan's \`long-waits.md\`); continue with \`continue-handoff\` in a fresh session.
- A skill is not a slash command here. Where an end line, an answer line or a handoff says \`/continue-handoff\`, \`/ship-plan …\` or \`/ship-issue …\`, write \`@continue-handoff\`, \`@ship-plan …\` or \`@ship-issue …\` in what you tell the user; \`/clear\` starts a new session, as \`/new\` does. The \`resume:\` line in a handoff file keeps its form.
- The main session's model and effort (its seat) are not checked here: no hook refuses a dispatch for them. Start a ship run on a strong model at high effort yourself.`;

/** name and description of a SKILL.md's frontmatter, and the body after it. Plain scalars only. */
export function splitSkill(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { name: undefined, description: undefined, body: text };
  const fields = {};
  let last = null;
  for (const raw of m[1].split('\n')) {
    const line = raw.replace(/\r$/, '');
    const kv = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (kv) {
      last = kv[1];
      fields[last] = /^[>|][+-]?$/.test(kv[2]) ? '' : kv[2];
    } else if (last && line.trim()) {
      fields[last] = `${fields[last]} ${line.trim()}`.trim();
    }
  }
  const unquote = (v) => v?.replace(/^(["'])([\s\S]*)\1$/, '$2');
  return { name: unquote(fields.name), description: unquote(fields.description), body: m[2] };
}

/** The skills under `dir`, shaped for ctx.skill.transform. */
export function readSkills(dir = SKILLS) {
  const skills = [];
  if (!existsSync(dir)) return skills;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const skillDir = join(dir, entry.name);
    const file = join(skillDir, 'SKILL.md');
    if (!existsSync(file)) continue;
    const { name, description, body } = splitSkill(readFileSync(file, 'utf8'));
    skills.push({
      id: entry.name,
      name: name || entry.name,
      ...(description ? { description } : {}),
      path: file,
      content: `${OPENCODE_NOTES}\n\n${body.replaceAll('${CLAUDE_SKILL_DIR}', skillDir)}`,
    });
  }
  return skills;
}

/** Plugin name -> loaded, from ctx.plugin.list(); null when the list cannot be read. */
export function pluginMap(list) {
  if (!Array.isArray(list)) return null;
  const plugins = new Map();
  for (const p of list) {
    const target = p?.source?.target ?? p?.source?.path ?? '';
    const names = [p?.id, String(target).match(/^(@?[^@]+)/)?.[1], basename(String(target))];
    for (const raw of names) {
      const name = String(raw ?? '').replace(/^opencode-/, '');
      if (name) plugins.set(name, plugins.get(name) || p?.state?.status === 'active');
    }
  }
  return plugins;
}

const HOW = 'the `continue-handoff` skill (mention `@continue-handoff`, or ask for a handoff by name)';

export async function setup(ctx) {
  if (!ctx?.skill?.transform || !ctx?.session?.hook || !ctx?.tool?.hook || !ctx?.agent?.transform || !ctx?.command?.transform) return; // not a V2 host

  const skills = readSkills();
  await ctx.skill.transform((editor) => {
    for (const skill of skills) {
      try {
        editor.add(skill);
      } catch (e) {
        console.error(`[ai-skills] skipped skill ${skill.id}: ${e?.message ?? e}`); // one bad skill must not disable the plugin
      }
    }
  });

  const toolkit = findToolkit();
  if (toolkit) {
    const onError = (m) => console.error(`[ai-skills] ${TOOLKIT}: skipped ${m}`);
    const agents = readAgents(toolkit, onError);
    const commands = readCommands(toolkit, onError);
    await ctx.agent.transform((editor) => {
      for (const { id, description, system } of agents) {
        editor.update(id, (agent) => {
          agent.description = description;
          agent.mode = 'subagent';
          agent.system = system;
        });
      }
    });
    await ctx.command.transform((editor) => {
      for (const command of commands) {
        editor.add({
          name: command.name,
          description: command.description,
          execute: ({ sessionID, prompt, delivery }) => ctx.session.prompt({ ...prompt, sessionID, text: commandPrompt(command, prompt?.text), delivery }),
        });
      }
    });
  }

  await ctx.tool.hook('execute.before', (event) => {
    if (event.tool !== 'subagent') return;
    const reason = decideSubagent(event.input, () => liveShipRun(checkoutRoot(ctx.location.directory), Date.now()));
    if (reason) throw new Error(reason);
  });

  // What a fresh top-level session is told, decided once per session and repeated on every
  // model request so the prefix stays stable. An old session, a subagent's, or one whose
  // text is empty gets nothing.
  const notices = new Map();
  let depsReport; // undefined: not checked yet; null or text once it has been

  const depsText = async () => {
    if (depsReport !== undefined) return depsReport;
    depsReport = null;
    try {
      const stamp = (await ctx.storage.get('deps')) ?? {};
      if (stamp.root === ROOT) return null;
      const listed = await ctx.plugin.list().catch(() => null); // { data: [...] }, empty while plugins are still loading
      const plugins = pluginMap(Array.isArray(listed) ? listed : listed?.data);
      if (plugins && findToolkit() !== null) plugins.set(TOOLKIT, true); // absent stays absent: reported as missing
      const found = findMissing({
        has: (cmd) => onPath(cmd, process.env.PATH, process.platform) !== null,
        azDevopsExt: () => azDevopsExt(onPath('az', process.env.PATH, process.platform)),
        plugins: () => plugins,
      }, OPENCODE_REQUIREMENTS);
      const before = Array.isArray(stamp.missing) ? stamp.missing : [];
      const fresh = found.filter((f) => !before.includes(f.req.id));
      await ctx.storage.set('deps', { root: ROOT, missing: found.map((f) => f.req.id) });
      if (!fresh.length) return null;
      const text = formatReport(fresh, process.platform, 'ai-skills storage "deps"', 'To see it again, remove the ai-skills plugin storage entry "deps".');
      depsReport = `${text}\nThe user has not asked to install these; installing needs their go-ahead. Mention this in your first reply.`;
    } catch (e) {
      console.error(`[ai-skills] deps check failed: ${e?.message ?? e}`);
    }
    return depsReport;
  };

  const decide = async (event) => {
    if (event.messages.some((m) => m.role === 'assistant')) return null;
    const session = await ctx.session.get({ sessionID: event.sessionID }).catch(() => null);
    if (session?.parentID) return null;
    const parts = [];
    try {
      const hint = pendingHint(ctx.location.directory, HOW);
      if (hint) parts.push(hint);
    } catch (e) {
      console.error(`[ai-skills] handoff check failed: ${e?.message ?? e}`);
    }
    const deps = await depsText();
    if (deps) {
      parts.push(deps);
      depsReport = null; // one session carries it
    }
    return parts.length ? parts.join('\n\n') : null;
  };

  await ctx.session.hook('context', async (event) => {
    if (!notices.has(event.sessionID)) notices.set(event.sessionID, await decide(event));
    const text = notices.get(event.sessionID);
    if (text) event.system.push({ type: 'text', text });
  });
}

export default { id: 'ai-skills', setup };
