// Tests for the OpenCode plugin. Run: node --test opencode/*.test.mjs
// Isolated: a scratch HOME (handoffs), a PATH with stub tools, a fake plugin context. No OpenCode needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, mkdirSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { handoffDir } from '../skills/handoff/scripts/lib.mjs';
import plugin, { OPENCODE_NOTES, pluginMap, readSkills, setup, splitSkill } from './index.js';
import { COMMAND_NOTE } from './toolkit.js';
import { writeToolkit } from './test-helpers.mjs';

const noWin = { skip: process.platform === 'win32' };
const scratch = (p) => realpathSync(mkdtempSync(join(tmpdir(), `opencode-${p}-`)));

// Runs fn with HOME and PATH replaced, restoring both after.
async function withEnv({ home, path }, fn) {
  const old = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE, PATH: process.env.PATH };
  Object.assign(process.env, { HOME: home, USERPROFILE: home, PATH: path });
  try { return await fn(); } finally {
    for (const [k, v] of Object.entries(old)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
}

// A Claude Code config dir holding the toolkit, as `claude plugin install` leaves it.
function claudeWithToolkit(home) {
  const root = writeToolkit(join(home, '.claude', 'plugins', 'cache', 'claude-plugins-official', 'pr-review-toolkit', '1.0.1'), {
    agents: { 'code-reviewer': '---\nname: code-reviewer\ndescription: Reviews code.\nmodel: opus\n---\nYou review.', 'silent-failure-hunter': '---\ndescription: Hunts.\n---\nYou hunt.' },
    commands: { 'review-pr': '---\ndescription: PR review\n---\nAspects: "$ARGUMENTS"' },
  });
  return root;
}

// A stub dir with gh, az and jq that exit 0, in front of the real PATH (git is still needed).
function stubPath() {
  const dir = scratch('bin');
  for (const name of ['gh', 'az', 'jq']) {
    writeFileSync(join(dir, name), '#!/bin/sh\nexit 0\n');
    chmodSync(join(dir, name), 0o755);
  }
  return `${dir}${delimiter}${process.env.PATH}`;
}

function pendingHandoff(dir, name = 'p') {
  const hd = handoffDir(dir);
  mkdirSync(hd, { recursive: true });
  writeFileSync(join(hd, `${name}.md`), '---\nstatus: pending\ntitle: Open one\ncreated: 2026-11-07T10:00:00Z\n---\nbody\n');
}

// A plugin context that records what setup registers.
function fakeCtx({ directory, plugins = [], stored = new Map() } = {}) {
  const ctx = { added: [], agents: new Map(), commands: new Map(), prompts: [], hooks: {}, stored };
  Object.assign(ctx, {
    location: { directory },
    skill: { transform: async (cb) => cb({ add: (s) => ctx.added.push(s) }) },
    tool: { hook: async (name, cb) => { ctx.hooks[`tool.${name}`] = cb; } },
    agent: { transform: async (cb) => cb({ update: (id, fn) => { const agent = {}; fn(agent); ctx.agents.set(id, agent); } }) },
    command: { transform: async (cb) => cb({ add: (c) => ctx.commands.set(c.name, c) }) },
    session: {
      hook: async (name, cb) => { ctx.hooks[`session.${name}`] = cb; },
      prompt: async (input) => { ctx.prompts.push(input); },
      get: async ({ sessionID }) => ({ id: sessionID, ...(sessionID.startsWith('child') ? { parentID: 'ses_parent' } : {}) }),
    },
    storage: { get: async (k) => stored.get(k), set: async (k, v) => { stored.set(k, v); } },
    plugin: { list: async () => ({ data: plugins }) },
  });
  return ctx;
}

const contextEvent = (sessionID, messages = [{ role: 'user' }]) => ({ sessionID, messages, system: [] });
const text = (event) => event.system.map((p) => p.text).join('\n');

// ---- skills

test('splitSkill: plain, quoted and folded scalars; the body without frontmatter', () => {
  const s = splitSkill('---\nname: a\ndescription: "Use when: x"\nallowed-tools:\n  - Bash(x)\n---\nBody\n');
  assert.deepEqual([s.name, s.description, s.body], ['a', 'Use when: x', 'Body\n']);
  const f = splitSkill('---\nname: b\ndescription: >\n  one\n  two\n---\nB');
  assert.equal(f.description, 'one two');
  assert.deepEqual(splitSkill('no frontmatter'), { name: undefined, description: undefined, body: 'no frontmatter' });
});

test('readSkills: every skill of the plugin, with notes, and ${CLAUDE_SKILL_DIR} filled in', () => {
  const skills = readSkills();
  const ids = skills.map((s) => s.id).sort();
  assert.deepEqual(ids, readdirSync(new URL('../skills/', import.meta.url)).filter((n) => !n.startsWith('.')).sort());
  for (const s of skills) {
    assert.ok(s.description, `${s.id} has a description`);
    assert.ok(s.content.startsWith(OPENCODE_NOTES), `${s.id} starts with the notes`);
    assert.doesNotMatch(s.content, /\$\{CLAUDE_SKILL_DIR\}/);
    assert.match(s.path, new RegExp(`${s.id}[\\\\/]SKILL\\.md$`));
  }
  const handoff = skills.find((s) => s.id === 'handoff');
  assert.match(handoff.content, /node .*[\\/]skills[\\/]handoff[\\/]scripts[\\/]gather\.mjs/);
});

test('notes: name the OpenCode tools the skills need', () => {
  for (const tool of ['`question`', '`skill`', '`subagent`', '`model`', 'worktree_create', 'session mode', '5 minutes', 'long-waits.md', 'continue-handoff', '@continue-handoff', '@ship-plan', '@ship-issue', 'keeps its form', 'no hook refuses']) assert.match(OPENCODE_NOTES, new RegExp(tool));
});

// ---- plugin list

test('pluginMap: by id or by package target, failed counts as not loaded, unreadable is null', () => {
  const m = pluginMap([
    { id: 'superpowers', source: { type: 'local', path: '/x/y' }, state: { status: 'active' } },
    { source: { type: 'package', target: 'opencode-foo@1.2.0' }, state: { status: 'active' } },
    { id: 'bad', source: { type: 'builtin' }, state: { status: 'failed', error: 'e' } },
  ]);
  assert.equal(m.get('superpowers'), true);
  assert.equal(m.get('foo'), true);
  assert.equal(m.get('bad'), false);
  assert.equal(pluginMap(undefined), null);
});

// ---- setup

test('plugin: the id, and a host with no V2 skill domain is left alone', async () => {
  assert.equal(plugin.id, 'ai-skills');
  assert.equal(await setup({}), undefined);
});

test('setup: registers every skill; one that fails to add does not stop the rest', async () => {
  const ctx = fakeCtx({ directory: scratch('proj') });
  await setup(ctx);
  assert.equal(ctx.added.length, readSkills().length);
  const flaky = fakeCtx({ directory: scratch('proj') });
  let n = 0;
  flaky.skill.transform = async (cb) => cb({ add: (s) => { if (n++ === 0) throw new Error('bad'); flaky.added.push(s); } });
  await setup(flaky);
  assert.equal(flaky.added.length, readSkills().length - 1);
});

test('toolkit: agents and the command are registered from the Claude Code install, nothing without it', async () => {
  const home = scratch('home');
  await withEnv({ home, path: process.env.PATH }, async () => {
    const without = fakeCtx({ directory: scratch('proj') });
    await setup(without);
    assert.equal(without.agents.size + without.commands.size, 0);

    claudeWithToolkit(home);
    const ctx = fakeCtx({ directory: scratch('proj') });
    await setup(ctx);
    assert.deepEqual([...ctx.agents.keys()].sort(), ['pr-review-toolkit:code-reviewer', 'pr-review-toolkit:silent-failure-hunter']);
    assert.deepEqual(ctx.agents.get('pr-review-toolkit:code-reviewer'), { description: 'Reviews code.', mode: 'subagent', system: 'You review.' });
    const command = ctx.commands.get('pr-review-toolkit:review-pr');
    assert.equal(command.description, 'PR review');
    await command.execute({ sessionID: 'ses_1', prompt: { text: 'tests errors', files: [] }, delivery: 'queue' });
    assert.deepEqual(ctx.prompts, [{ text: `${COMMAND_NOTE}\n\nAspects: "tests errors"`, files: [], sessionID: 'ses_1', delivery: 'queue' }]);
  });
});

test('subagent hook: during a live ship run a dispatch needs model; other tools and runs are untouched', async () => {
  const dir = scratch('proj');
  const ctx = fakeCtx({ directory: dir });
  await setup(ctx);
  const before = ctx.hooks['tool.execute.before'];
  assert.doesNotThrow(() => before({ tool: 'subagent', input: { prompt: 'x' } }), 'no live run');
  const ledger = join(dir, '.superpowers', 'ship-plan', 'feature-x');
  mkdirSync(ledger, { recursive: true });
  writeFileSync(join(ledger, 'ledger.md'), 'Phase: 2 | Plan: p | Issue: none\nRuling: x\n');
  assert.throws(() => before({ tool: 'subagent', input: { prompt: 'x' } }), /ship run is live.*pass `model`/);
  assert.doesNotThrow(() => before({ tool: 'subagent', input: { model: 'anthropic/claude-sonnet-5-5#high' } }));
  assert.doesNotThrow(() => before({ tool: 'subagent', input: { sessionID: 'ses_1' } }));
  assert.doesNotThrow(() => before({ tool: 'read', input: {} }));
});

test('session notice: a pending handoff reaches a fresh top-level session on every request, nobody else', noWin, async () => {
  const dir = scratch('proj');
  const home = scratch('home');
  await withEnv({ home, path: stubPath() }, async () => {
    pendingHandoff(dir);
    const ctx = fakeCtx({ directory: dir, plugins: [{ id: 'superpowers', state: { status: 'active' } }] });
    await setup(ctx);
    const hook = ctx.hooks['session.context'];

    const first = contextEvent('ses_new');
    await hook(first);
    assert.match(text(first), /- p \(.*\): Open one/);
    assert.match(text(first), /@continue-handoff/);
    const next = contextEvent('ses_new', [{ role: 'user' }, { role: 'assistant' }, { role: 'user' }]);
    await hook(next);
    assert.equal(text(next), text(first), 'same text on later steps, so the prefix stays stable');

    for (const [id, messages] of [['ses_old', [{ role: 'user' }, { role: 'assistant' }]], ['child_1', undefined]]) {
      const event = contextEvent(id, messages);
      await hook(event);
      assert.deepEqual(event.system, [], id);
    }
  });
});

test('deps notice: missing superpowers is reported to one session, once per install', noWin, async () => {
  const dir = scratch('proj');
  const home = scratch('home');
  await withEnv({ home, path: stubPath() }, async () => {
    const stored = new Map();
    const ctx = fakeCtx({ directory: dir, stored });
    await setup(ctx);
    const hook = ctx.hooks['session.context'];

    const first = contextEvent('ses_a');
    await hook(first);
    assert.match(text(first), /ai-skills: missing tools or plugins/);
    assert.match(text(first), /- superpowers — /);
    assert.match(text(first), /- pr-review-toolkit — .*claude plugin install pr-review-toolkit/);
    assert.doesNotMatch(text(first), /- (gh|jq|az|claude) — /);
    const again = contextEvent('ses_a');
    await hook(again);
    assert.equal(text(again), text(first));

    const other = contextEvent('ses_b');
    await hook(other);
    assert.deepEqual(other.system, [], 'only one session carries the report');
    assert.deepEqual(stored.get('deps').missing, ['superpowers', 'pr-review-toolkit']);

    const restarted = fakeCtx({ directory: dir, stored });
    await setup(restarted);
    const event = contextEvent('ses_c');
    await restarted.hooks['session.context'](event);
    assert.deepEqual(event.system, [], 'same install, already reported');
  });
});

test('deps notice: the toolkit is not reported once the Claude Code plugin is installed', noWin, async () => {
  const home = scratch('home');
  await withEnv({ home, path: stubPath() }, async () => {
    claudeWithToolkit(home);
    const ctx = fakeCtx({ directory: scratch('proj') });
    await setup(ctx);
    const event = contextEvent('ses_a');
    await ctx.hooks['session.context'](event);
    assert.match(text(event), /- superpowers — /);
    assert.doesNotMatch(text(event), /pr-review-toolkit — /);
    assert.deepEqual(ctx.stored.get('deps').missing, ['superpowers']);
  });
});
