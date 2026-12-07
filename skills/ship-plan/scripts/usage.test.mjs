// Tests for the ship-run usage reader, on synthetic transcripts in a scratch HOME (no real
// transcript, no git, no network). Run: node --test skills/ship-plan/scripts/usage.test.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { projectDirs, projectSlug, readClaudeCode } from './usage-claude.mjs';

const scratchDirs = [];
after(() => { for (const d of scratchDirs) rmSync(d, { recursive: true, force: true }); });

const SI = '.superpowers/ship-issue/42/ledger.md';
const SP = '.superpowers/ship-plan/fix-42-x/ledger.md';
const VF = '.superpowers/verify-and-fix/fix-42-x/ledger.md';

// A scratch HOME and checkout with the run's two ledgers. `root` is `<scratch>/repo`, or a worktree
// of `<scratch>/main` with `worktree: true`. `session` and `agent` write transcripts under the
// project dir of `dir ?? root`; an entry given as a string is written raw; `agent` with `entries`
// null writes only the meta.
function fixture({ worktree = false } = {}) {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'usage-')));
  scratchDirs.push(scratch);
  const home = join(scratch, 'home');
  const root = worktree ? join(scratch, 'main', '.claude', 'worktrees', '42') : join(scratch, 'repo');
  const plan = `${root}/docs/plan-42.md`;
  const ledger = (rel, firstLine) => {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), `${firstLine}\n`);
  };
  ledger(SI, `Phase: I6 | Issue: #42 | Branch: fix/42-x | Spec: | Plan: ${plan} | ship-plan ledger: ${SP}`);
  ledger(SP, `Phase: done | Plan: ${plan} | Issue: #42 | PR: | merge: | base run:`);
  const run = {
    root, key: '42', branchSlug: 'fix-42-x', plan,
    dirs: { shipIssue: '.superpowers/ship-issue/42', shipPlan: '.superpowers/ship-plan/fix-42-x', verifyAndFix: '.superpowers/verify-and-fix/fix-42-x' },
  };
  const projectDir = (dir) => join(home, '.claude', 'projects', projectSlug(dir ?? root));
  const lines = (entries) => entries.map((e) => (typeof e === 'string' ? e : JSON.stringify(e))).join('\n') + '\n';
  const session = (id, entries, { dir } = {}) => {
    mkdirSync(projectDir(dir), { recursive: true });
    const file = join(projectDir(dir), `${id}.jsonl`);
    writeFileSync(file, lines(entries));
    return file;
  };
  const agent = (sessionId, agentId, meta, entries, { dir } = {}) => {
    const sub = join(projectDir(dir), sessionId, 'subagents');
    mkdirSync(sub, { recursive: true });
    writeFileSync(join(sub, `agent-${agentId}.meta.json`), JSON.stringify(meta));
    if (entries != null) writeFileSync(join(sub, `agent-${agentId}.jsonl`), lines(entries));
    return join(sub, `agent-${agentId}.jsonl`);
  };
  return { home, root, run, session, agent, ledger };
}

// Entry helpers. `at` is `hh:mm` or `hh:mm:ss` on 2026-12-01 (UTC).
const ts = (at) => `2026-12-01T${at.length === 5 ? `${at}:00` : at}Z`;
const cmd = (at, name, args) => ({
  type: 'user', timestamp: ts(at),
  message: { role: 'user', content: `<command-name>/${name}</command-name><command-args>${args}</command-args>` },
});
const prompt = (at, text) => ({ type: 'user', timestamp: ts(at), message: { role: 'user', content: text } });
const result = (at) => ({ type: 'user', timestamp: ts(at), message: { role: 'user', content: [{ type: 'tool_result' }] } });
let toolSeq = 0;
const asst = (at, rid, { model = 'claude-sonnet-5-5', usage = {}, tools = [], text } = {}) => ({
  type: 'assistant', timestamp: ts(at), ...(rid == null ? {} : { requestId: rid }),
  message: {
    role: 'assistant', model, usage,
    content: [
      ...(text == null ? [] : [{ type: 'text', text }]),
      ...tools.map(({ id = `toolu_${++toolSeq}`, name, input }) => ({ type: 'tool_use', id, name, input })),
    ],
  },
});
const use = ({ input = 0, output = 0, cacheRead = 0, w1h = 0, w5m = 0 } = {}) => ({
  input_tokens: input, output_tokens: output, cache_read_input_tokens: cacheRead,
  cache_creation_input_tokens: w1h + w5m,
  cache_creation: { ephemeral_1h_input_tokens: w1h, ephemeral_5m_input_tokens: w5m },
});
const costState = (usd) => ({ type: 'cost-state', totalCostUSD: usd, modelUsage: {} });

const write = (fx, rel, content = 'Phase: 1 |') => ({ name: 'Write', input: { file_path: `${fx.root}/${rel}`, content } });
const read = (fx, rel) => ({ name: 'Read', input: { file_path: `${fx.root}/${rel}` } });
const ids = (requests) => requests.map((r) => r.id);
const readRun = (fx) => readClaudeCode(fx.run, { home: fx.home });

test('projectSlug and projectDirs: worktree adds the main checkout, missing dirs skipped', () => {
  assert.equal(projectSlug('/x/ai-skills/.claude/worktrees/59'), '-x-ai-skills--claude-worktrees-59');
  const fx = fixture({ worktree: true });
  const main = dirname(dirname(dirname(fx.root)));
  assert.deepEqual(projectDirs(fx.root, fx.home), []);
  fx.session('s', [prompt('09:00', 'hi')], { dir: main });
  assert.deepEqual(projectDirs(fx.root, fx.home), [join(fx.home, '.claude', 'projects', projectSlug(main))]);
  fx.session('t', [prompt('09:00', 'hi')]);
  assert.deepEqual(projectDirs(fx.root, fx.home), [projectSlug(fx.root), projectSlug(main)].map((s) => join(fx.home, '.claude', 'projects', s)));
});

test('one requestId counts once', () => {
  const fx = fixture();
  fx.session('s1', [
    cmd('09:00', 'ai-skills:ship-issue', '42'),
    asst('09:01', 'r1', { usage: use({ output: 5 }), tools: [write(fx, SI)] }),
    asst('09:01', 'r1', { usage: use({ output: 5 }), text: 'a' }),
    asst('09:01', 'r1', { usage: use({ output: 5 }), text: 'b' }),
    asst('09:02', 'rs', { model: '<synthetic>', text: 'x' }),
    asst('09:03', null, { text: 'y' }),
  ]);
  const { sessions } = readRun(fx);
  assert.deepEqual(ids(sessions[0].requests), ['r1']);
  assert.deepEqual(sessions[0].requests[0], {
    id: 'r1', at: ts('09:01'), line: 2, model: 'claude-sonnet-5-5', input: 0, output: 5, cacheRead: 0, cacheWrite1h: 0, cacheWrite5m: 0,
  });
});

test('usage fields: missing counts are 0; an unsplit cache write counts as 5m', () => {
  const fx = fixture();
  fx.session('s1', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { usage: { output_tokens: 5, cache_creation_input_tokens: 70 }, tools: [write(fx, SI)] }),
    asst('09:02', 'r2', {
      usage: { output_tokens: 5, cache_creation_input_tokens: 70, cache_creation: { ephemeral_1h_input_tokens: 30, ephemeral_5m_input_tokens: 40 } },
      text: 'done',
    }),
  ]);
  const [r1, r2] = readRun(fx).sessions[0].requests;
  const tokens = ({ input, output, cacheRead, cacheWrite1h, cacheWrite5m }) => ({ input, output, cacheRead, cacheWrite1h, cacheWrite5m });
  assert.deepEqual(tokens(r1), { input: 0, output: 5, cacheRead: 0, cacheWrite1h: 0, cacheWrite5m: 70 });
  assert.deepEqual(tokens(r2), { input: 0, output: 5, cacheRead: 0, cacheWrite1h: 30, cacheWrite5m: 40 });
});

test('window: from the start to the end of the last reference turn', () => {
  const fx = fixture();
  fx.session('s1', [
    prompt('09:00', 'what is up'),
    asst('09:00:05', 'r0', { text: 'chat' }),
    cmd('09:10', 'ai-skills:ship-issue', '42'),
    asst('09:11', 'r1', { tools: [write(fx, SI)] }),
    result('09:11:30'),
    asst('09:12', 'r2', { text: 'report' }),
    prompt('09:30', 'thanks'),
    asst('09:30:05', 'r3', { text: 'welcome' }),
  ]);
  const [s] = readRun(fx).sessions;
  assert.equal(s.id, 's1');
  assert.equal(s.from, '2026-12-01T09:10:00Z');
  assert.equal(s.to, '2026-12-01T09:12:00Z');
  assert.deepEqual(ids(s.requests), ['r1', 'r2']);
});

test('reference is a path component: no trailing slash counts, a longer name does not', () => {
  const fx = fixture();
  fx.session('s1', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [{ name: 'Bash', input: { command: 'cat .superpowers/ship-plan/fix-42-x', description: 'Read' } }] }),
  ]);
  assert.deepEqual(readRun(fx).sessions.map((s) => s.id), ['s1']);

  const other = fixture();
  other.session('s2', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [read(other, '.superpowers/ship-issue/420/ledger.md')] }),
  ]);
  assert.deepEqual(readRun(other).sessions, []);
});

test('another run and no start are left out', () => {
  const fx = fixture();
  fx.session('a', [cmd('09:00', 'ai-skills:ship-issue', '41'), asst('09:01', 'r1', { tools: [read(fx, SI)] })]);
  fx.session('b', [prompt('09:00', 'look at this run'), asst('09:01', 'r1', { tools: [read(fx, SI)] })]);
  // a later start with no key of its own keeps the session's identity
  fx.session('c', [
    cmd('09:00', 'ship-issue', 'ENG-41'),
    cmd('10:00', 'continue-handoff', ''),
    asst('10:01', 'r1', { tools: [read(fx, SI)] }),
  ]);
  assert.deepEqual(readRun(fx).sessions, []);
});

test('ship-plan answer keeps the identity; resume and worktree found', () => {
  const fx = fixture({ worktree: true });
  const main = dirname(dirname(dirname(fx.root)));
  fx.session('c', [
    cmd('09:00', 'continue-handoff', ''),
    asst('09:01', 'c1', { tools: [{ name: 'Skill', input: { skill: 'ai-skills:ship-plan', args: '--session' } }] }),
    asst('09:02', 'c2', { tools: [{ name: 'Edit', input: { file_path: `${fx.root}/${SP}`, old_string: 'Phase: 1 |', new_string: 'Phase: 2 |' } }] }),
  ]);
  fx.session('d', [
    cmd('10:00', 'ship-issue', '42'),
    asst('10:01', 'r1', { tools: [write(fx, SI)] }),
    prompt('10:05', 'answers follow'),
    asst('10:05:05', 'r5', { text: 'waiting' }),
    cmd('11:00', 'ai-skills:ship-plan', '1 yes'),
    asst('11:02', 'r9', { tools: [{ name: 'Edit', input: { file_path: `${fx.root}/${SP}`, old_string: 'Phase: 4 |', new_string: 'Phase: 5 |' } }] }),
  ], { dir: main });
  const out = readRun(fx);
  assert.equal(out.projectDirs.length, 2);
  assert.deepEqual(out.sessions.map((s) => s.id), ['c', 'd']);
  const d = out.sessions[1];
  assert.equal(d.from, '2026-12-01T10:00:00Z');
  assert.equal(d.to, '2026-12-01T11:02:00Z');
  assert.deepEqual(ids(d.requests), ['r1', 'r5', 'r9']);
  assert.equal(out.sessions[0].from, '2026-12-01T09:00:00Z');
  assert.deepEqual(ids(out.sessions[0].requests), ['c1', 'c2']);
});

test('subagents: dispatched in the window counted whole, nested ones too, earlier ones left out', () => {
  const fx = fixture();
  fx.session('s', [
    prompt('09:00', 'chat first'),
    asst('09:00:05', 'r0', { tools: [{ id: 'toolu_before', name: 'Agent', input: { prompt: 'x' } }] }),
    cmd('09:10', 'ship-issue', '42'),
    asst('09:11', 'r1', { tools: [write(fx, SI), { id: 'toolu_in', name: 'Agent', input: { prompt: 'implement' } }] }),
    result('09:11:30'),
    asst('09:12', 'r2', { text: 'report' }),
    prompt('09:30', 'thanks'),
  ]);
  fx.agent('s', 'before', { agentType: 'Explore', description: 'Look', model: 'haiku', effort: 'low', toolUseId: 'toolu_before' },
    [asst('09:00:10', 'b1')]);
  fx.agent('s', 'in', { agentType: 'general-purpose', description: 'Implement task 1', model: 'sonnet', effort: 'high', toolUseId: 'toolu_in' }, [
    asst('09:11:10', 'a1'),
    asst('09:11:20', 'a2', { tools: [{ id: 'toolu_nested', name: 'Agent', input: { prompt: 'look' } }] }),
    asst('09:40', 'a3', { text: 'late' }),
  ]);
  fx.agent('s', 'nested', { agentType: 'Explore', description: 'Search', model: 'haiku', effort: 'low', toolUseId: 'toolu_nested' },
    [asst('09:11:25', 'n1', { model: 'claude-haiku-5-5' })]);
  const [s] = readRun(fx).sessions;
  assert.deepEqual(s.agents.map((a) => a.toolUseId).sort(), ['toolu_in', 'toolu_nested']);
  const inAgent = s.agents.find((a) => a.toolUseId === 'toolu_in');
  assert.deepEqual(ids(inAgent.requests), ['a1', 'a2', 'a3']);
  assert.equal(inAgent.dispatchedAt, '2026-12-01T09:11:00Z');
  assert.equal(inAgent.file, join(fx.home, '.claude', 'projects', projectSlug(fx.root), 's', 'subagents', 'agent-in.jsonl'));
  assert.deepEqual(
    { model: inAgent.model, effort: inAgent.effort, agentType: inAgent.agentType, description: inAgent.description },
    { model: 'sonnet', effort: 'high', agentType: 'general-purpose', description: 'Implement task 1' },
  );
  const nested = s.agents.find((a) => a.toolUseId === 'toolu_nested');
  assert.equal(nested.dispatchedAt, '2026-12-01T09:11:20Z');
  assert.deepEqual(ids(nested.requests), ['n1']);
  assert.deepEqual(s.agents.map((a) => a.toolUseId), ['toolu_in', 'toolu_nested']);
});

test('broken subagent files: not counted, the session still is, nothing throws', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [write(fx, SI), { id: 'toolu_a', name: 'Agent', input: {} }, { id: 'toolu_b', name: 'Agent', input: {} }] }),
  ]);
  fx.agent('s', 'nojsonl', { agentType: 'x', toolUseId: 'toolu_a' }, null);
  fx.agent('s', 'noid', { agentType: 'x' }, [asst('09:01:10', 'n1')]);
  const removed = fx.agent('s', 'gone', { agentType: 'x', toolUseId: 'toolu_b' }, [asst('09:01:10', 'g1')]);
  unlinkSync(removed);
  fx.session('t', [cmd('10:00', 'ship-issue', '42'), asst('10:01', 'r1', { tools: [read(fx, SP)] })]);
  const { sessions } = readRun(fx);
  assert.deepEqual(sessions.map((s) => s.id), ['s', 't']);
  assert.deepEqual(sessions[0].agents, []);
  assert.deepEqual(sessions[1].agents, []);
});

test('phase marks: values named in writes to the ship-issue or ship-plan ledger dir', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'm1', { tools: [{ name: 'Edit', input: { file_path: `${fx.root}/${SP}`, old_string: 'Phase: 1 |', new_string: 'Phase: 2 |' } }] }),
    asst('09:02', 'm2', { tools: [write(fx, VF, 'Phase: 4 | Branch: fix/42-x')] }),
    asst('09:03', 'm3', { tools: [write(fx, SP, 'Phase: 5 awaiting merge | Plan: x')] }),
    asst('09:04', 'm4', { tools: [write(fx, SP, 'Phase: 10 | Plan: x')] }),
  ]);
  const [s] = readRun(fx).sessions;
  assert.ok(s.marks[0].named.includes('1') && s.marks[0].named.includes('2'));
  assert.deepEqual(s.marks, [
    { at: '2026-12-01T09:01:00Z', named: ['1', '2'] },
    { at: '2026-12-01T09:03:00Z', named: ['5'] },
  ]);
});

test('skills: each Skill tool_use in the window', () => {
  const fx = fixture();
  fx.session('s', [
    prompt('08:00', 'chat'),
    asst('08:01', 'p0', { tools: [{ name: 'Skill', input: { skill: 'superpowers:brainstorming' } }] }),
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [{ name: 'Skill', input: { skill: 'superpowers:writing-plans', args: 'x' } }] }),
    asst('09:02', 'r2', { tools: [write(fx, SI), { name: 'Skill', input: { skill: 'ai-skills:ship-plan', args: '--session' } }] }),
  ]);
  assert.deepEqual(readRun(fx).sessions[0].skills, [
    { at: '2026-12-01T09:01:00Z', skill: 'superpowers:writing-plans' },
    { at: '2026-12-01T09:02:00Z', skill: 'ai-skills:ship-plan' },
  ]);
});

test('cost-state and skipped lines: last cost-state wins; bad and half-written lines counted', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [write(fx, SI)] }),
    costState(1.5),
    'not json',
    costState(2.25),
    '{"type":"assist',
  ]);
  const [s] = readRun(fx).sessions;
  assert.equal(s.costStateUsd, 2.25);
  assert.equal(s.skippedLines, 2);

  const other = fixture();
  other.session('s', [cmd('09:00', 'ship-issue', '42'), asst('09:01', 'r1', { tools: [write(other, SI)] })]);
  other.agent('s', 'x', { toolUseId: 'toolu_none' }, [asst('09:02', 'x1'), 'oops']);
  const [t] = readRun(other).sessions;
  assert.equal(t.costStateUsd, null);
  assert.equal(t.skippedLines, 1);
});

test('whole file: every request of the file and of every subagent', () => {
  const fx = fixture();
  fx.session('s', [
    prompt('08:00', 'chat'),
    asst('08:01', 'p0', { text: 'hello' }),
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [write(fx, SI), { id: 'toolu_in', name: 'Agent', input: {} }] }),
    result('09:02'),
    asst('09:03', 'r2', { text: 'report' }),
  ]);
  fx.agent('s', 'in', { toolUseId: 'toolu_in' }, [asst('09:01:10', 'a1')]);
  fx.agent('s', 'other', { toolUseId: 'toolu_gone' }, [asst('07:00', 'o1')]);
  const [s] = readRun(fx).sessions;
  assert.deepEqual(ids(s.requests), ['r1', 'r2']);
  assert.deepEqual(ids(s.wholeFile.requests), ['p0', 'r1', 'r2']);
  assert.deepEqual(ids(s.wholeFile.agentRequests).sort(), ['a1', 'o1']);
  assert.deepEqual(s.agents.map((a) => a.toolUseId), ['toolu_in']);
});
