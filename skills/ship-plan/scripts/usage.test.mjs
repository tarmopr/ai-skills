// Tests for the ship-run usage reader, on synthetic transcripts in a scratch HOME (no real
// transcript, no git, no network). Run: node --test skills/ship-plan/scripts/usage.test.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { projectDirs, projectSlug, readClaudeCode } from './usage-claude.mjs';
import { aggregate, formatTokens, resolveRun, summaryLines } from './usage.mjs';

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
const costState = (usd, startTime) => ({ type: 'cost-state', totalCostUSD: usd, ...(startTime == null ? {} : { startTime }), modelUsage: {} });
const boundary = (at) => ({ type: 'system', subtype: 'compact_boundary', timestamp: ts(at) });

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
  assert.deepEqual(s.marks, [
    { at: ts('09:01'), named: ['2'] },
    { at: ts('09:03'), named: ['5'] },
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

test('cost-state and skipped lines: the highest cost-state of one process wins; bad and half-written lines counted', () => {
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

// --- usage.mjs: run resolution, aggregation, summary lines and CLI ---

const USAGE_JS = join(dirname(fileURLToPath(import.meta.url)), 'usage.mjs');
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const cli = (fx, args) => spawnSync(process.execPath, [USAGE_JS, ...args], { cwd: fx.root, env: { ...ENV, HOME: fx.home }, encoding: 'utf8' });
const SI_DIR = '.superpowers/ship-issue/42';
const edit = (fx, rel, oldS, newS) => ({ name: 'Edit', input: { file_path: `${fx.root}/${rel}`, old_string: oldS, new_string: newS } });
const report = (fx, run = fx.run) => aggregate(run, readClaudeCode(run, { home: fx.home }));

test('resolveRun forms: absolute, relative, trailing slash, ledger.md and the ship-plan dir give one run', () => {
  const fx = fixture();
  const abs = join(fx.root, SI_DIR);
  for (const arg of [abs, SI_DIR, `${abs}/`, `${SI_DIR}/`, `${abs}/ledger.md`, `${SI_DIR}/ledger.md`, join(fx.root, '.superpowers/ship-plan/fix-42-x')]) {
    assert.deepEqual(resolveRun(arg, fx.root), fx.run, arg);
  }
});

test('plan-only run: found by the plan path, no ship-issue dir', () => {
  const fx = fixture();
  const plan = `${fx.root}/docs/p.md`;
  const rel = '.superpowers/ship-plan/feature-x/ledger.md';
  fx.ledger(rel, `Phase: 4 | Plan: ${plan} | Issue: none | PR: | merge: | base run:`);
  fx.session('s', [cmd('09:00', 'ship-plan', plan), asst('09:01', 'r1', { tools: [edit(fx, rel, 'Phase: 3 |', 'Phase: 4 |')] })]);
  const run = resolveRun(join(fx.root, '.superpowers/ship-plan/feature-x'), fx.root);
  assert.equal(run.key, null);
  assert.equal(run.branchSlug, 'feature-x');
  assert.equal(run.dirs.shipIssue, null);
  const read = readClaudeCode(run, { home: fx.home });
  assert.equal(read.sessions.length, 1);
  assert.deepEqual(aggregate(run, read).run, {
    key: null, branchSlug: 'feature-x', plan: 'p.md',
    ledgerDirs: ['.superpowers/ship-plan/feature-x', '.superpowers/verify-and-fix/feature-x'],
  });
});

test('exit 2: a dir without ledger.md, another ledger kind, no argument', () => {
  const fx = fixture();
  mkdirSync(join(fx.root, '.superpowers/ship-issue/43'), { recursive: true });
  fx.ledger('.superpowers/other/x/ledger.md', 'Phase: 1 | Plan: x');
  const r = cli(fx, [join(fx.root, '.superpowers/ship-issue/43')]);
  assert.equal(r.status, 2);
  assert.equal(r.stdout, '');
  assert.equal(r.stderr, `Usage: not a ship-issue or ship-plan ledger dir: ${join(fx.root, '.superpowers/ship-issue/43')}\n`);
  for (const args of [['.superpowers/other/x'], [], ['--json']]) {
    const out = cli(fx, args);
    assert.equal(out.status, 2, args.join(' '));
    assert.equal(out.stdout, '');
    assert.match(out.stderr, /^Usage: [^\n]*\n$/);
  }
  assert.equal(cli(fx, []).stderr, 'Usage: node usage.mjs <ledger dir | ledger.md> [--json]\n');
});

test('no session: exit 0 and the no-session line, also with --json', () => {
  const fx = fixture();
  mkdirSync(join(fx.home, '.claude', 'projects', projectSlug(fx.root)), { recursive: true });
  const dir = join(fx.root, SI_DIR);
  for (const extra of [[], ['--json']]) {
    const r = cli(fx, [dir, ...extra]);
    assert.equal(r.status, 0);
    assert.equal(r.stderr, '');
    assert.equal(r.stdout, `Usage: no Claude Code session found for ${dir} (searched 1 project dirs)\n`);
  }
});

test('waits: a gap past the transcript cache lifetime, main and subagent; active subtracts main waits', () => {
  const fx = fixture();
  const file = fx.session('s', [
    cmd('10:00', 'ship-issue', '42'),
    asst('10:00', 'r1', { usage: use({ w1h: 1000 }), tools: [write(fx, SI), { id: 'toolu_w', name: 'Agent', input: {} }] }),
    asst('10:50', 'r2', { usage: use({ cacheRead: 1000 }), text: 'a' }),
    asst('12:00', 'r3', { usage: use({ w1h: 300000 }), text: 'b' }),
  ]);
  const agentFile = fx.agent('s', 'w', { toolUseId: 'toolu_w' }, [
    asst('10:01', 'a1', { usage: use({ w5m: 1000 }) }),
    asst('10:07', 'a2', { usage: use({ w5m: 40000 }) }),
  ]);
  const r = report(fx);
  const pick = ({ file: f, line, from, to, minutes, lifetimeMin, rewriteTokens }) => ({ file: f, line, from, to, minutes, lifetimeMin, rewriteTokens });
  assert.deepEqual(r.waits.map(pick), [
    { file: agentFile, line: 2, from: ts('10:01'), to: ts('10:07'), minutes: 6, lifetimeMin: 5, rewriteTokens: 40000 },
    { file, line: 4, from: ts('10:50'), to: ts('12:00'), minutes: 70, lifetimeMin: 60, rewriteTokens: 300000 },
  ]);
  assert.equal(r.totals.wallMin, 120);
  assert.equal(r.totals.activeMin, r.totals.wallMin - 70);
  assert.equal(r.sessions[0].cacheLifetimeMin, 60);
});

test('phases: latest named value, monotonic, carried over; subagents by dispatch time', () => {
  const fx = fixture();
  fx.session('s1', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [edit(fx, SP, 'Phase: 1 |', 'Phase: 2 |'), { id: 'toolu_p', name: 'Agent', input: {} }] }),
    asst('09:10', 'r2', { tools: [edit(fx, SP, 'Phase: 4 |', 'Phase: 4R |')] }),
    asst('09:20', 'r3', { tools: [write(fx, SP, 'Phase: 4 | loop')] }),
    asst('09:30', 'r4', { text: 'after the loop back' }),
  ]);
  fx.agent('s1', 'p', { toolUseId: 'toolu_p', model: 'haiku' }, [asst('09:02', 'a1', { model: 'claude-haiku-5-5', usage: use({ output: 1000 }) })]);
  fx.session('s2', [
    cmd('10:00', 'continue-handoff', ''),
    asst('10:01', 'r5', { tools: [read(fx, SP)] }),
    asst('10:02', 'r6', { text: 'done' }),
  ]);
  const r = report(fx);
  assert.deepEqual(r.phases.map((p) => p.name), ['start', '2', '4R']);
  const [start, two, fourR] = r.phases;
  assert.deepEqual([start.wallMin, start.mainRequests, start.subagents], [1, 0, 0]);
  assert.deepEqual([two.from, two.to, two.wallMin, two.mainRequests, two.subagents], [ts('09:01'), ts('09:10'), 9, 1, 1]);
  assert.deepEqual(Object.keys(two.byModel), ['claude-haiku-5-5', 'claude-sonnet-5-5']);
  assert.deepEqual([fourR.from, fourR.to, fourR.wallMin, fourR.mainRequests], [ts('09:10'), ts('10:02'), 22, 5]);
  assert.equal(r.agents[0].phase, '2');
  assert.deepEqual(Object.keys(r), ['v', 'harness', 'run', 'prices', 'totals', 'sessions', 'phases', 'agents', 'skills', 'waits']);
});

test('cross-check and unpriced: the whole file priced beside cost-state; an unknown model is null', () => {
  const fx = fixture();
  fx.session('s', [
    prompt('08:00', 'chat'),
    asst('08:01', 'p0', { usage: use({ output: 1000000 }), text: 'before the run' }),
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { usage: use({ output: 1000000 }), tools: [write(fx, SI)] }),
    boundary('09:01:30'),
    asst('09:02', 'r2', { model: 'claude-mystery-1', usage: use({ output: 1000000 }), text: 'x' }),
    'not json',
    costState(30),
  ]);
  const r = report(fx);
  const [s] = r.sessions;
  assert.equal(s.usd, 10);
  assert.deepEqual(s.crossCheck, { transcriptUsd: 20, costStateUsd: 30 });
  assert.equal(r.totals.byModel['claude-mystery-1'].usd, null);
  assert.equal(r.totals.byModel['claude-mystery-1'].output, 1000000);
  assert.deepEqual(r.totals.unpriced, ['claude-mystery-1']);
  assert.equal(r.totals.usd, 10);
  assert.equal(r.totals.requests, 2);
  const [first] = summaryLines(r);
  assert.ok(first.endsWith('(not priced: claude-mystery-1, 1 compactions, 1 lines skipped)'), first);
});

test('Haiku 5.5: a prompt over 100,000 tokens pays the long price, cached tokens included', () => {
  const cost = (...usages) => {
    const fx = fixture();
    fx.session('s', [
      cmd('09:00', 'ship-issue', '42'),
      ...usages.map((u, i) => asst(`09:0${i + 1}`, `r${i}`, { model: 'claude-haiku-5-5', usage: use(u), tools: i ? [] : [write(fx, SI)] })),
    ]);
    return report(fx).totals.usd;
  };
  const near = (got, want) => assert.ok(Math.abs(got - want) < 1e-9, `${got} != ${want}`);
  near(cost({ cacheRead: 100000, output: 1000000 }), 0.501);
  near(cost({ input: 1, cacheRead: 100000, output: 1000000 }), 2.5050005);
  near(cost({ cacheRead: 100000, w1h: 1, output: 1000000 }), 2.505001);
  near(cost({ cacheRead: 60000, output: 1000000 }, { cacheRead: 60000, output: 1000000 }), 1.0012);
});

test('formatTokens: k above 999, M above 999999', () => {
  assert.deepEqual([0, 999, 1000, 3000, 250000, 999999, 1000000, 2300000].map(formatTokens),
    ['0', '999', '1.0k', '3.0k', '250.0k', '1000.0k', '1.00M', '2.30M']);
});

// The summary fixture: one session, one haiku subagent. Prices from PRICES (per million tokens):
// sonnet r1 = 0.002 + 1.0 + 0.1 + 1.0 = 2.102, r2 = r3 = 1.102; haiku a1 = 0.5, a2 = 2.5 + 0.5 (long prompt).
function summaryFixture(extra = []) {
  const fx = fixture();
  const big = { input: 1000, output: 100000, cacheRead: 1000000 };
  const entries = [
    cmd('09:59:00', 'ai-skills:ship-issue', '42'),
    asst('10:00:00', 'r1', { usage: use({ ...big, w1h: 250000 }), tools: [write(fx, SI, 'Phase: I2 | Issue: #42'), { id: 'toolu_a1', name: 'Agent', input: {} }] }),
    result('10:00:30'),
    asst('10:10:00', 'r2', { usage: use(big), tools: [edit(fx, SP, 'Phase: 3 |', 'Phase: 4 |')] }),
    asst('10:20:00', 'r3', { usage: use(big), text: 'report' }),
    costState(5.52),
  ];
  fx.session('s1', [...entries, ...extra]);
  fx.agent('s1', 'a1', { agentType: 'general-purpose', description: 'Implement', model: 'haiku', effort: 'low', toolUseId: 'toolu_a1' }, [
    asst('10:01:00', 'a1r1', { model: 'claude-haiku-5-5', usage: use({ output: 1000000 }) }),
    asst('10:02:00', 'a1r2', { model: 'claude-haiku-5-5', usage: use({ output: 1000000, w5m: 800000 }) }),
  ]);
  return fx;
}

test('summary lines: the five lines as text', () => {
  const fx = summaryFixture();
  const r = cli(fx, [join(fx.root, SI_DIR)]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, [
    'Usage (Claude Code, API prices as a proxy): 21.0 min wall, 21.0 min active; 1 sessions, 3 main requests, 1 subagents; $7.81',
    'Tokens: output 2.30M, cache read 3.00M, cache write 1h 250.0k / 5m 800.0k, input 3.0k',
    'Phases: start 1.0 min $0.00; I2 10.0 min $5.60; 4 10.0 min $2.20',
    'Waits past cache lifetime: none',
    'Cross-check, whole sessions: transcripts $7.81, cost-state $5.52',
  ].join('\n') + '\n');
  const skipped = summaryFixture(['not json']);
  const first = cli(skipped, [join(skipped.root, SI_DIR)]).stdout.split('\n')[0];
  assert.ok(first.endsWith('$7.81 (1 lines skipped)'), first);
});

test('summary lines: waits counted, cost-state none', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('10:00', 'ship-issue', '42'),
    asst('10:00', 'r1', { usage: use({ w5m: 10 }), tools: [write(fx, SI)] }),
    asst('10:10', 'r2', { usage: use({ w5m: 1500 }), text: 'a' }),
    asst('10:20', 'r3', { usage: use({ w5m: 2000 }), text: 'b' }),
  ]);
  const lines = summaryLines(report(fx));
  assert.equal(lines.length, 5);
  assert.equal(lines[3], 'Waits past cache lifetime: 2 (20.0 min, 3.5k rewritten)');
  assert.equal(lines[4], 'Cross-check, whole sessions: transcripts $0.01, cost-state none');
  assert.ok(lines[0].includes('20.0 min wall, 0.0 min active'), lines[0]);
});

test('deterministic: the same --json output twice', () => {
  const fx = summaryFixture();
  const dir = join(fx.root, SI_DIR);
  const a = cli(fx, [dir, '--json']);
  const b = cli(fx, [dir, '--json']);
  assert.equal(a.status, 0, a.stderr);
  assert.equal(a.stdout, b.stdout);
  const j = JSON.parse(a.stdout);
  assert.equal(j.v, 1);
  assert.equal(j.harness, 'claude-code');
  assert.equal(j.prices.asOf, '2026-12-23');
  assert.equal(j.totals.usd, 7.81);
  assert.equal(j.phases[1].usd, 5.6);
});

test('a mark\'s own request is in the new phase, also when the write is a later entry of that request', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:59', 'ship-issue', '42'),
    asst('10:00:00', 'r1', { usage: use({ output: 1000 }), text: 'writing the ledger' }),
    asst('10:00:05', 'r1', { usage: use({ output: 1000 }), tools: [write(fx, SI, 'Phase: I2 | Issue: #42')] }),
    asst('10:10:00', 'r2', { text: 'done' }),
  ]);
  const [s] = readRun(fx).sessions;
  assert.deepEqual(s.marks, [{ at: ts('10:00:00'), named: ['I2'] }]);
  const r = report(fx);
  assert.deepEqual(r.phases.map((p) => [p.name, p.from, p.to, p.mainRequests]), [
    ['start', ts('09:59'), ts('10:00:00'), 0],
    ['I2', ts('10:00:00'), ts('10:10'), 2],
  ]);
});

// --- Review round 1 (#59) ---

test('cost-state: the highest total of each process (startTime), summed over the resumed processes', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [write(fx, SI)] }),
    costState(3.0, 1000),
    costState(1.0, 1000),
    costState(0.5, 2000),
    costState(2.0, 2000),
  ]);
  assert.equal(readRun(fx).sessions[0].costStateUsd, 5.0);
});

test('resolveRun: the ship-plan and verify-and-fix dirs come from the ship-issue ledger\'s ship-plan ledger field', () => {
  const fx = fixture();
  fx.ledger(SI, `Phase: I6 | Issue: #42 | Branch: fix/42-x | Spec: | Plan: ${fx.run.plan} | ship-plan ledger: ${fx.root}/.superpowers/ship-plan/fix-42-x-2/ledger.md`);
  const run = resolveRun(join(fx.root, SI_DIR), fx.root);
  assert.equal(run.dirs.shipPlan, '.superpowers/ship-plan/fix-42-x-2');
  assert.equal(run.dirs.verifyAndFix, '.superpowers/verify-and-fix/fix-42-x-2');
  // an empty field: from Branch, as before
  fx.ledger(SI, `Phase: I6 | Issue: #42 | Branch: fix/42-x | Spec: | Plan: ${fx.run.plan} | ship-plan ledger:`);
  assert.deepEqual(resolveRun(join(fx.root, SI_DIR), fx.root), fx.run);
});

test('projectDirs: a session started in another worktree of the main checkout is found', () => {
  const fx = fixture({ worktree: true });
  const main = dirname(dirname(dirname(fx.root)));
  const elsewhere = join(main, '.claude', 'worktrees', 'a');
  fx.session('w', [cmd('09:00', 'ship-issue', '42'), asst('09:01', 'r1', { tools: [write(fx, SI)] })], { dir: elsewhere });
  assert.ok(projectDirs(fx.root, fx.home).includes(join(fx.home, '.claude', 'projects', projectSlug(elsewhere))));
  assert.deepEqual(readRun(fx).sessions.map((s) => s.id), ['w']);

  // the root is the main checkout itself
  const top = fixture();
  const wt = join(top.root, '.claude', 'worktrees', 'a');
  top.session('m', [cmd('09:00', 'ship-issue', '42'), asst('09:01', 'r1', { tools: [write(top, SI)] })], { dir: wt });
  top.session('n', [prompt('09:00', 'hi')]);
  assert.deepEqual(projectDirs(top.root, top.home), [projectSlug(top.root), projectSlug(wt)].map((s) => join(top.home, '.claude', 'projects', s)));
  assert.deepEqual(readRun(top).sessions.map((s) => s.id), ['m']);
});

test('typed prompts: a task notification or a compact summary does not end the window; a human origin does', () => {
  for (const [label, entry] of [
    ['task-notification', { type: 'user', timestamp: ts('09:02'), origin: { kind: 'task-notification' }, message: { role: 'user', content: '<task-notification>done</task-notification>' } }],
    ['compact summary', { type: 'user', timestamp: ts('09:02'), isCompactSummary: true, message: { role: 'user', content: 'This session is being continued' } }],
  ]) {
    const fx = fixture();
    fx.session('s', [
      cmd('09:00', 'ship-issue', '42'),
      asst('09:01', 'r1', { tools: [write(fx, SI)] }),
      entry,
      asst('09:03', 'r2', { text: 'report' }),
      { ...prompt('09:30', 'thanks'), origin: { kind: 'human' } },
      asst('09:30:05', 'r3', { text: 'welcome' }),
    ]);
    const [s] = readRun(fx).sessions;
    assert.deepEqual(ids(s.requests), ['r1', 'r2'], label);
    assert.equal(s.to, ts('09:03'), label);
  }
});

test('typed prompts: a meta entry with array text content (a skill load) does not end the window', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [write(fx, SI)] }),
    { type: 'user', timestamp: ts('09:01:30'), isMeta: true, message: { role: 'user', content: [{ type: 'text', text: 'Base directory for this skill: x' }] } },
    asst('09:02', 'r2', { text: 'report' }),
  ]);
  assert.deepEqual(ids(readRun(fx).sessions[0].requests), ['r1', 'r2']);
});

test('plan-only run started with a relative plan path: found by the plan basename', () => {
  const fx = fixture();
  const rel = '.superpowers/ship-plan/feature-x/ledger.md';
  fx.ledger(rel, `Phase: 4 | Plan: ${fx.root}/docs/p.md | Issue: none | PR: | merge: | base run:`);
  fx.session('s', [cmd('09:00', 'ship-plan', 'docs/p.md'), asst('09:01', 'r1', { tools: [edit(fx, rel, 'Phase: 3 |', 'Phase: 4 |')] })]);
  const run = resolveRun(join(fx.root, '.superpowers/ship-plan/feature-x'), fx.root);
  assert.deepEqual(readClaudeCode(run, { home: fx.home }).sessions.map((s) => s.id), ['s']);
});

test('session order is by window start, not id: the earlier session\'s phase carries into the later one', () => {
  const fx = fixture();
  fx.session('z', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'z1', { tools: [edit(fx, SP, 'Phase: 4 |', 'Phase: 4R |')] }),
  ]);
  fx.session('a', [
    cmd('10:00', 'continue-handoff', ''),
    asst('10:01', 'a1', { tools: [read(fx, SP)] }),
    asst('10:02', 'a2', { text: 'done' }),
  ]);
  const r = report(fx);
  assert.deepEqual(r.sessions.map((s) => s.id), ['z', 'a']);
  assert.deepEqual(r.phases.map((p) => [p.name, p.mainRequests]), [['start', 0], ['4R', 3]]);
});

test('totals.wallMin: the union of the session windows', () => {
  const two = (fx, [a, b], [c, d]) => {
    fx.session('s1', [cmd(a, 'ship-issue', '42'), asst(b, 'r1', { tools: [write(fx, SI)] })]);
    fx.session('s2', [cmd(c, 'continue-handoff', ''), asst(d, 'r2', { tools: [read(fx, SI)] })]);
    return report(fx).totals.wallMin;
  };
  assert.equal(two(fixture(), ['09:00', '09:30'], ['10:00', '10:02']), 32);
  assert.equal(two(fixture(), ['09:00', '09:30'], ['09:20', '09:40']), 40);
});

test('--json rows: the keys analyze-run reads', () => {
  const fx = summaryFixture([asst('11:30:00', 'r4', { tools: [{ name: 'Skill', input: { skill: 'superpowers:writing-plans' } }] })]);
  const r = cli(fx, [join(fx.root, SI_DIR), '--json']);
  assert.equal(r.status, 0, r.stderr);
  const j = JSON.parse(r.stdout);
  assert.deepEqual(Object.keys(j.sessions[0]), ['id', 'file', 'from', 'to', 'wallMin', 'requests', 'cacheLifetimeMin', 'context', 'byModel', 'usd', 'crossCheck', 'skippedLines']);
  assert.deepEqual(Object.keys(j.sessions[0].context), ['start', 'end', 'mean', 'peak', 'compactions']);
  assert.deepEqual(Object.keys(j.sessions[0].crossCheck), ['transcriptUsd', 'costStateUsd']);
  assert.deepEqual(Object.keys(j.agents[0]), ['session', 'file', 'agentType', 'description', 'model', 'effort', 'phase', 'dispatchedAt', 'steps', 'wallMin', 'byModel', 'usd']);
  assert.deepEqual(Object.keys(j.phases[0]), ['name', 'from', 'to', 'wallMin', 'mainRequests', 'subagents', 'byModel', 'usd']);
  assert.deepEqual(Object.keys(j.waits[0]), ['file', 'line', 'from', 'to', 'minutes', 'lifetimeMin', 'rewriteTokens']);
  assert.deepEqual(Object.keys(j.skills[0]), ['at', 'skill', 'phase']);
});

// --- Review round 2 (#59) ---

test('run switch in one session: another run\'s stretch is not counted (42, then 43, then 42 again)', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [write(fx, SI, 'Phase: I2 | Issue: #42')] }),
    cmd('09:10', 'ship-issue', '43'),
    asst('09:11', 'o1', { tools: [
      { id: 'toolu_o', name: 'Agent', input: {} },
      write(fx, SP, 'Phase: 4 | Plan: x'),
      { name: 'Skill', input: { skill: 'superpowers:writing-plans' } },
    ] }),
    cmd('09:20', 'ai-skills:ship-issue', '42'),
    asst('09:21', 'r2', { tools: [read(fx, SI)] }),
  ]);
  fx.agent('s', 'o', { toolUseId: 'toolu_o' }, [asst('09:12', 'oa1')]);
  const [s] = readRun(fx).sessions;
  assert.deepEqual([s.from, s.to], [ts('09:00'), ts('09:21')]);
  assert.deepEqual(ids(s.requests), ['r1', 'r2']);
  assert.deepEqual(s.agents, []);
  assert.deepEqual(s.marks, [{ at: ts('09:01'), named: ['I2'] }]);
  assert.deepEqual(s.skills, []);
});

test('phase marks only from ledger writes: a Bash read makes none; sed -i, a redirect, tee and MultiEdit do', () => {
  const fx = fixture();
  const bash = (command) => ({ name: 'Bash', input: { command, description: 'x' } });
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'g1', { tools: [bash(`grep 'Phase: done' ${SP}`)] }),
    asst('09:02', 'g2', { tools: [bash(`grep 'Phase: done' ${SP} > /dev/null`)] }),
    asst('09:03', 'm1', { tools: [bash(`sed -i '' '1s/Phase: 2 /Phase: 4 /' ${SP}`)] }),
    asst('09:04', 'm2', { tools: [bash(`printf 'Phase: 4R |\\n' >> ${fx.root}/${SP}`)] }),
    asst('09:05', 'm3', { tools: [bash(`echo 'Phase: 5 |' | tee ${SP}`)] }),
    asst('09:06', 'm4', { tools: [{ name: 'MultiEdit', input: { file_path: `${fx.root}/${SI}`, edits: [{ old_string: 'Phase: I5 |', new_string: 'Phase: I6 |' }] } }] }),
  ]);
  assert.deepEqual(readRun(fx).sessions[0].marks, [
    { at: ts('09:03'), named: ['4'] },
    { at: ts('09:05'), named: ['5'] },
    { at: ts('09:06'), named: ['I6'] },
  ]);
});

// The appended Ruling that quotes two phases (the #63 run), and the other quotes of a phase.
const QUOTE_BASH = (sp) => `cat >> ${sp} <<'EOF'\nRuling: stops (after I5 Phase: I6 /ship-issue; after section 5 Phase: 6 /ship-plan) until the user resumes\nEOF`;
const bashTool = (command) => ({ name: 'Bash', input: { command, description: 'x' } });

test('a quote of a phase is no mark', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'q1', { tools: [bashTool(QUOTE_BASH(SP))] }),
    asst('09:02', 'q2', { tools: [bashTool(`cat >> ${SP} <<'EOF'\nPhase: 4\nEOF`)] }),
    asst('09:03', 'q3', { tools: [edit(fx, SP, 'Ruling: a', 'Ruling: a, Phase: 6')] }),
    asst('09:04', 'q4', { tools: [write(fx, SP, 'Ruling: x\nPhase: 6 |')] }),
    asst('09:05', 'q5', { tools: [bashTool(`sed -i '' 's/Phase: 2/Phase: 6/' ${SP}`)] }),
    asst('09:06', 'q6', { tools: [bashTool(`printf '%s\\n' 'Ruling: a' 'Phase: 6' > ${SP}`)] }),
    asst('09:07', 'q7', { tools: [bashTool(`printf '%s\\n' "Phase: 6 |" >> ${SP}`)] }),
    asst('09:08', 'q8', { tools: [bashTool(`perl -ne 's/^Phase: 4 /Phase: 6 /; print' ${SP}`)] }),
    asst('09:09', 'q9', { tools: [bashTool(`printf 'Ruling: %s\\n' 'Phase: 6' > ${SP}`)] }),
    asst('09:10', 'q10', { tools: [bashTool(`perl -Mstrict -ne 's/^Phase: 4 /Phase: 6 /; print' ${SP}`)] }),
    asst('09:11', 'q11', { tools: [bashTool(`perl -MList::Util=max -ne 's/^Phase: 4 /Phase: 6 /; print' ${SP}`)] }),
    asst('09:12', 'q12', { tools: [bashTool(`perl -mstrict -Ilib -ne 's/^Phase: 4 /Phase: 6 /; print' ${SP}`)] }),
  ]);
  assert.deepEqual(readRun(fx).sessions[0].marks, []);
});

test('first-line writes in the forms real runs use', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'f1', { tools: [bashTool(`sed -i '' '1s/Phase: I2/Phase: I4/' ${SI}`)] }),
    asst('09:02', 'f2', { tools: [bashTool(`sed -i '' 's/^Phase: 1 /Phase: 2 /' ${SP}`)] }),
    asst('09:03', 'f3', { tools: [bashTool(`sed -i '' '1s/| merge: |/| merge: abc |/; 1s/Phase: 5 /Phase: 6 /' ${SP}`)] }),
    asst('09:04', 'f4', { tools: [bashTool(`sed -i '' "1s#^Phase: I5\\(.*\\)| x#Phase: I6\\1| x#" ${SI}`)] }),
    asst('09:05', 'f5', { tools: [bashTool(`cat > ${SI} <<EOF\nPhase: I2 | Issue: #42\nEOF`)] }),
    asst('09:06', 'f6', { tools: [edit(fx, SP, 'Phase: 3 |', 'Phase: 4 |')] }),
    asst('09:07', 'f7', { tools: [bashTool(`perl -i -pe 's/^Phase: [^|\\n]*/Phase: 5 / if $. == 1' ${SP}`)] }),
    asst('09:08', 'f8', { tools: [bashTool(`L=${SP}; perl -pi -e 's/^Phase: 6 \\|/Phase: done |/ if $.==1' $L`)] }),
    asst('09:09', 'f9', { tools: [bashTool(`printf '%s\\n' "Phase: 2 | Plan: p" 'Branch: b' > ${SP}`)] }),
    asst('09:10', 'f10', { tools: [bashTool(`{ printf '%s\\n' "Phase: 2 | Plan: p" 'Branch: b'; } > ${SP}`)] }),
    asst('09:11', 'f11', { tools: [bashTool(`perl -0pi -e 's/^Phase: 6 /Phase: 6b /' ${SP}`)] }),
  ]);
  assert.deepEqual(readRun(fx).sessions[0].marks, [
    { at: ts('09:01'), named: ['I4'] },
    { at: ts('09:02'), named: ['2'] },
    { at: ts('09:03'), named: ['6'] },
    { at: ts('09:04'), named: ['I6'] },
    { at: ts('09:05'), named: ['I2'] },
    { at: ts('09:06'), named: ['4'] },
    { at: ts('09:07'), named: ['5'] },
    { at: ts('09:08'), named: ['done'] },
    { at: ts('09:09'), named: ['2'] },
    { at: ts('09:10'), named: ['2'] },
    { at: ts('09:11'), named: ['6b'] },
  ]);
});

test('a first-line sed substitution marks whatever its search pattern; an unaddressed one needs ^Phase: ', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 's1', { tools: [bashTool(`sed -i '' '1s/.*/Phase: 4 | Plan: x/' ${SP}`)] }),
    asst('09:02', 's2', { tools: [bashTool(`sed -i '' '1s#.*#Phase: 5 | Plan: x#' ${SP}`)] }),
    asst('09:03', 's3', { tools: [bashTool(`sed -i '' '1s/a\\/b/Phase: 2 /' ${SP}`)] }),
    asst('09:04', 's4', { tools: [bashTool(`sed -i '' '1s/Phase: 4 |/x|/; s/y/Phase: 6 /' ${SP}`)] }),
    asst('09:05', 's5', { tools: [bashTool(`sed -i '' 's/.*/Phase: 4 | x/' ${SP}`)] }),
    asst('09:06', 's6', { tools: [bashTool(`sed -i '' 's/^Phase: 4 /Phase: 6 /' ${SP}`)] }),
  ]);
  assert.deepEqual(readRun(fx).sessions[0].marks, [
    { at: ts('09:01'), named: ['4'] },
    { at: ts('09:02'), named: ['5'] },
    { at: ts('09:03'), named: ['2'] },
    { at: ts('09:06'), named: ['6'] },
  ]);
});

test('a ledger write whose directory is quoted apart from ledger.md still creates it', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'd1', { tools: [bashTool(`D=${SI_DIR}; cat > "$D"/ledger.md <<'EOF'\nPhase: I2 | Issue: #42\nEOF`)] }),
    asst('09:02', 'd2', { tools: [bashTool(`D=.superpowers/ship-plan/fix-42-x; echo "Phase: 1 | Plan: x" | tee "$D"/ledger.md`)] }),
    asst('09:03', 'd3', { tools: [bashTool(`{ echo 'Phase: 2 | Plan: x'; } > '.superpowers/ship-plan/fix-42-x'/ledger.md`)] }),
    asst('09:04', 'd4', { tools: [bashTool(`D=.superpowers/ship-plan/fix-42-x; cat >> "$D"/ledger.md <<'EOF'\nPhase: 6 |\nEOF`)] }),
  ]);
  assert.deepEqual(readRun(fx).sessions[0].marks, [
    { at: ts('09:01'), named: ['I2'] },
    { at: ts('09:02'), named: ['1'] },
    { at: ts('09:03'), named: ['2'] },
  ]);
});

test('a truncating heredoc marks only from its first payload line (the heredoc twin of the multi-line Write)', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'h1', { tools: [bashTool(`cat > ${SP} <<EOF\nRuling: x\nPhase: 6 |\nEOF`)] }),
    asst('09:02', 'h2', { tools: [bashTool(`cat > ${SI} <<EOF\nPhase: I2 | Issue: #42\nEOF`)] }),
    asst('09:03', 'h3', { tools: [bashTool(`cat <<'EOF' > ${SP}\nPhase: 3 | x\nEOF`)] }),
    asst('09:04', 'h4', { tools: [bashTool(`echo start\ncat > ${SP} <<EOF\nPhase: 1 | x\nEOF`)] }),
    asst('09:05', 'h5', { tools: [bashTool(`Phase: 6 |\ncat > ${SP} <<EOF\nRuling: x\nEOF`)] }),
    asst('09:06', 'h6', { tools: [bashTool(`cat > ${SP} <<EOF\nRuling: x\necho "Phase: 6 |"\nEOF`)] }),
    asst('09:07', 'h7', { tools: [bashTool(`cat <<EOF > /tmp/x\nPhase: 6 |\nEOF\n: > ${SP}`)] }),
    asst('09:08', 'h8', { tools: [bashTool(`cat > ${SP} <<EOF\nPhase: 2 | x\nEOF\ncat >> ${SP} <<EOF\nPhase: 6 |\nEOF`)] }),
    asst('09:09', 'h9', { tools: [bashTool(`{ echo "Phase: 4 | Plan: x"; } > ${SP}`)] }),
  ]);
  assert.deepEqual(readRun(fx).sessions[0].marks, [
    { at: ts('09:02'), named: ['I2'] },
    { at: ts('09:03'), named: ['3'] },
    { at: ts('09:04'), named: ['1'] },
    { at: ts('09:08'), named: ['2'] },
    { at: ts('09:09'), named: ['4'] },
  ]);
});

test('a creating heredoc decides the mark alone: an echo or printf after it adds none', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'k1', { tools: [bashTool(`cat > ${SP} <<'EOF'\nPhase: 2 | x\nEOF\nprintf 'Phase: 6 |\\n' >> ${SP}`)] }),
    asst('09:02', 'k2', { tools: [bashTool(`cat > ${SP} <<'EOF'\nPhase: 2 | x\nEOF\necho "Phase: 6 started" >> .superpowers/ship-plan/fix-42-x/events.md`)] }),
    asst('09:03', 'k3', { tools: [bashTool(`cat > ${SP} <<'EOF'\nRuling: x\nEOF\nprintf 'Phase: 6 |\\n' >> ${SP}`)] }),
    asst('09:04', 'k4', { tools: [bashTool(`{ echo "Phase: 1 | Plan: x"; } > ${SP}`)] }),
  ]);
  assert.deepEqual(readRun(fx).sessions[0].marks, [
    { at: ts('09:01'), named: ['2'] },
    { at: ts('09:02'), named: ['2'] },
    { at: ts('09:04'), named: ['1'] },
  ]);
});

test('each ledger write is read by its own producer: a heredoc body is no command, each creation marks alone', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'p1', { tools: [bashTool(`cat >> ${SP} <<'EOF'\nRuling: example sed -i '1s/Phase: 2/Phase: 6/' ${SP}\nEOF`)] }),
    asst('09:02', 'p2', { tools: [bashTool(`cat > ${SI} <<'EOF'\nPhase: I6 | x\nEOF\necho 'Phase: 1 | Plan: x' > ${SP}`)] }),
    asst('09:03', 'p3', { tools: [bashTool(`{ echo 'Ruling: x'; echo 'Phase: 6 |'; } > ${SP}`)] }),
    asst('09:04', 'p4', { tools: [bashTool(`{ echo "Phase: 1 | Plan: x"; } > ${SP}`)] }),
  ]);
  assert.deepEqual(readRun(fx).sessions[0].marks, [
    { at: ts('09:02'), named: ['I6', '1'] },
    { at: ts('09:04'), named: ['1'] },
  ]);
});

test('a brace group whose first command starts on the next line is read by that command', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'b1', { tools: [bashTool(`{\necho "Phase: 1 | Plan: x"\necho "Branch: b"\n} > ${SP}`)] }),
    asst('09:02', 'b2', { tools: [bashTool(`{\necho 'Ruling'\necho 'Phase: 6'\n} > ${SP}`)] }),
    asst('09:03', 'b3', { tools: [bashTool(`{ echo 'Ruling: x'; echo 'Phase: 6 |'; } > ${SP}`)] }),
    asst('09:04', 'b4', { tools: [bashTool(`{ echo "Phase: 2 | Plan: x"; } > ${SP}`)] }),
    asst('09:05', 'b5', { tools: [bashTool(`{\n  echo "Phase: 4 | Plan: x"\n} > ${SP}`)] }),
  ]);
  assert.deepEqual(readRun(fx).sessions[0].marks, [
    { at: ts('09:01'), named: ['1'] },
    { at: ts('09:04'), named: ['2'] },
    { at: ts('09:05'), named: ['4'] },
  ]);
});

test('a quoted later phase does not move the timeline', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [write(fx, SP, 'Phase: 1 | Plan: x')] }),
    asst('09:10', 'r2', { tools: [bashTool(QUOTE_BASH(SP))] }),
    asst('09:20', 'r3', { tools: [edit(fx, SP, 'Phase: 1 |', 'Phase: 2 |')] }),
    asst('09:30', 'r4', { tools: [edit(fx, SP, 'Phase: 3 |', 'Phase: 4 |')] }),
    asst('09:40', 'r5', { text: 'end' }),
  ]);
  assert.deepEqual(report(fx).phases.map((p) => p.name), ['start', '1', '2', '4']);
});

test('agent wallMin: from its dispatch to its last request', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [write(fx, SI), { id: 'toolu_d', name: 'Agent', input: {} }] }),
  ]);
  fx.agent('s', 'd', { toolUseId: 'toolu_d' }, [asst('09:02', 'd1')]);
  assert.equal(report(fx).agents[0].wallMin, 1);
});

test('activeMin: the union of each session\'s window minus its own waits, never below 0', () => {
  const fx = fixture();
  fx.session('s1', [cmd('09:00', 'ship-issue', '42'), asst('09:00', 'r1', { tools: [write(fx, SI)] }), asst('09:10', 'r2', { text: 'a' })]);
  fx.session('s2', [cmd('09:00', 'continue-handoff', ''), asst('09:00', 'q1', { tools: [read(fx, SI)] }), asst('09:10', 'q2', { text: 'b' })]);
  const r = report(fx);
  assert.equal(r.waits.length, 2);
  assert.equal(r.totals.wallMin, 10);
  assert.equal(r.totals.activeMin, 0);
});

test('phases across overlapping sessions: each request takes the phase current at its own time', () => {
  const fx = fixture();
  fx.session('a', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:05', 'a1', { tools: [edit(fx, SP, 'Phase: 1 |', 'Phase: 2 |')] }),
    asst('10:30', 'a2', { tools: [edit(fx, SP, 'Phase: 3 |', 'Phase: 4 |')] }),
    asst('11:00', 'a3', { text: 'done' }),
  ]);
  fx.session('b', [
    cmd('09:30', 'continue-handoff', ''),
    asst('09:31', 'b1', { tools: [read(fx, SP)] }),
    asst('09:40', 'b2', { text: 'checked' }),
  ]);
  const r = report(fx);
  assert.deepEqual(r.phases.map((p) => [p.name, p.mainRequests]), [['start', 0], ['2', 3], ['4', 2]]);
  const two = r.phases[1];
  assert.deepEqual([two.from, two.to], [ts('09:05'), ts('10:30')]);
});

test('phase marks from ledger writes through a shell variable; a variable that is only named makes none', () => {
  const fx = fixture();
  const bash = (command) => ({ name: 'Bash', input: { command, description: 'x' } });
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'v1', { tools: [bash(`D=.superpowers/ship-plan/fix-42-x && mkdir -p $D && { echo "Phase: 1 | Plan: x"; } > $D/ledger.md`)] }),
    asst('09:02', 'v2', { tools: [bash(`L=${SP} && sed -i '' '1s/^Phase: [^|]*/Phase: 2 /' "$L" && printf '%s\\n' 'Phase: 2 noted' >> \${L}`)] }),
    asst('09:03', 'v3', { tools: [bash(`W=.superpowers/sdd/x && L=${SP} && echo "Phase: 5 of $L" >> $W/progress.md`)] }),
    asst('09:04', 'v4', { tools: [bash(`L=${SP} && grep 'Phase: done' $L > /dev/null`)] }),
  ]);
  assert.deepEqual(readRun(fx).sessions[0].marks, [
    { at: ts('09:01'), named: ['1'] },
    { at: ts('09:02'), named: ['2'] },
  ]);
});

// --- Review round 3 (#59) ---

test('counted intervals: another run\'s stretch is out of the session\'s wall, active time and waits', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [write(fx, SI, 'Phase: I2 | Issue: #42')] }),
    cmd('09:10', 'ship-issue', '43'),
    asst('09:11', 'o1', { text: 'other run' }),
    cmd('09:20', 'ai-skills:ship-issue', '42'),
    asst('09:21', 'r2', { tools: [read(fx, SI)] }),
  ]);
  const [s] = readRun(fx).sessions;
  assert.deepEqual([s.from, s.to], [ts('09:00'), ts('09:21')]);
  assert.deepEqual(s.intervals, [{ from: ts('09:00'), to: ts('09:01') }, { from: ts('09:20'), to: ts('09:21') }]);
  const r = report(fx);
  assert.equal(r.sessions[0].wallMin, 2);
  assert.equal(r.totals.wallMin, 2);
  assert.deepEqual(r.waits, []);
  assert.equal(r.totals.activeMin, 2);
  assert.deepEqual(r.phases.map((p) => [p.name, p.wallMin]), [['start', 1], ['I2', 1]]);
});

test('phase wall: the union of its segments across sessions; the phases sum to the total wall', () => {
  const fx = fixture();
  fx.session('a', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:05', 'a1', { tools: [edit(fx, SP, 'Phase: 1 |', 'Phase: 2 |')] }),
    asst('10:30', 'a2', { tools: [edit(fx, SP, 'Phase: 3 |', 'Phase: 4 |')] }),
    asst('11:00', 'a3', { text: 'done' }),
  ]);
  fx.session('b', [
    cmd('09:30', 'continue-handoff', ''),
    asst('09:31', 'b1', { tools: [read(fx, SP)] }),
    asst('09:40', 'b2', { text: 'checked' }),
  ]);
  const r = report(fx);
  assert.deepEqual(r.phases.map((p) => [p.name, p.wallMin]), [['start', 5], ['2', 85], ['4', 30]]);
  assert.equal(r.phases.reduce((t, p) => t + p.wallMin, 0), r.totals.wallMin);
  assert.equal(r.totals.wallMin, 120);
});

test('start flags: --session, --runner, --small, --comments and --profile <level> are not the identity', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [write(fx, SI, 'Phase: I2 | Issue: #42')] }),
    cmd('09:10', 'ship-issue', '--session 43'),
    asst('09:11', 'o1', { text: 'other run' }),
    cmd('09:20', 'ship-issue', '42 --profile fast'),
    asst('09:21', 'r2', { tools: [read(fx, SI)] }),
    cmd('09:30', 'ship-issue', '--runner --profile thorough 43 --small'),
    asst('09:31', 'o2', { text: 'other run again' }),
    { type: 'assistant', timestamp: ts('09:40'), requestId: 'r3', message: { role: 'assistant', model: 'claude-sonnet-5-5', usage: {}, content: [
      { type: 'tool_use', id: 'toolu_s', name: 'Skill', input: { skill: 'ai-skills:ship-issue', args: '--comments 42 --session' } },
    ] } },
    asst('09:41', 'r4', { tools: [read(fx, SI)] }),
  ]);
  const [s] = readRun(fx).sessions;
  assert.deepEqual(ids(s.requests), ['r1', 'r2', 'r3', 'r4']);
  assert.deepEqual(s.intervals, [
    { from: ts('09:00'), to: ts('09:01') },
    { from: ts('09:20'), to: ts('09:21') },
    { from: ts('09:40'), to: ts('09:41') },
  ]);
});

test('qualified keys and issue URLs name the run for ship-issue and ship-plan', () => {
  const fx = fixture();
  const skill = (at, rid, name, args) => ({ type: 'assistant', timestamp: ts(at), requestId: rid, message: { role: 'assistant', model: 'claude-sonnet-5-5', usage: {}, content: [
    { type: 'tool_use', id: `toolu_${rid}`, name: 'Skill', input: { skill: name, args } },
  ] } });
  fx.session('s', [
    cmd('09:00', 'ship-issue', '41'),
    asst('09:01', 'o1', { text: 'other run' }),
    cmd('09:10', 'ship-issue', 'acme/repo#42'),
    asst('09:11', 'r1', { tools: [write(fx, SI, 'Phase: I2 | Issue: #42')] }),
    skill('09:20', 'o2', 'ai-skills:ship-plan', 'acme/repo#41'),
    asst('09:21', 'o3', { text: 'other run' }),
    cmd('09:30', 'ship-issue', 'https://git.example.com/acme/repo/issues/42'),
    asst('09:31', 'r2', { tools: [read(fx, SI)] }),
    skill('09:40', 'o4', 'ai-skills:ship-plan', 'https://git.example.com/acme/repo/issues/41/'),
    asst('09:41', 'o5', { text: 'other run' }),
    skill('09:50', 'r3', 'ai-skills:ship-plan', 'acme/repo#42 --session'),
    asst('09:51', 'r4', { tools: [read(fx, SP)] }),
  ]);
  const [s] = readRun(fx).sessions;
  assert.deepEqual(ids(s.requests), ['r1', 'r2', 'r3', 'r4']);
  assert.deepEqual(s.intervals, [
    { from: ts('09:10'), to: ts('09:11') },
    { from: ts('09:30'), to: ts('09:31') },
    { from: ts('09:50'), to: ts('09:51') },
  ]);
});

test('counted intervals end at the last counted assistant entry: idle time before a typed other-run start is not active', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { usage: use({ w5m: 10 }), tools: [read(fx, SI)] }),
    cmd('11:00', 'ship-issue', '43'),
    asst('11:01', 'o1', { usage: use({ w5m: 10 }), text: 'other run' }),
    cmd('11:30', 'ship-issue', '42'),
    asst('11:31', 'r2', { usage: use({ w5m: 10 }), tools: [read(fx, SI)] }),
  ]);
  const [s] = readRun(fx).sessions;
  assert.deepEqual(s.intervals, [{ from: ts('09:00'), to: ts('09:01') }, { from: ts('11:30'), to: ts('11:31') }]);
  const r = report(fx);
  assert.equal(r.totals.wallMin, 2);
  assert.equal(r.totals.activeMin, 2);
  assert.deepEqual(r.waits, []);
});

test('an in-place rewrite marks only as a command of its own, on its own ledger', () => {
  const other = '/r/.superpowers/ship-plan/feature-9-other/ledger.md';
  const rewrite = (path, from = '4', to = '6') => `perl -i -pe 's/^Phase: ${from} /Phase: ${to} /' ${path}`;
  const none = [
    `perl -wMstrict -ne 's/^Phase: 4 /Phase: 6 /; print' ${SP}`,
    `perl -nE 's/^Phase: 4 /Phase: 6 /; say if /i/' ${SP}`,
    `echo "Ruling: ${rewrite('x')} is the form" >> ${SP}`,
    `echo "Ruling: first line
${rewrite(SP)}" >> notes.md`,
    `${rewrite(other)}; cat ${SP}`,
    `${rewrite(other)} && head -1 ${SP}`,
    `sed -i '' 's/^Phase: 4 /Phase: 6 /' ${other}; cat ${SP}`,
    `${rewrite(other)}
cat ${SP}`,
    `${rewrite(other)} || cat ${SP}`,
    `echo "Ruling: the \\"form\\"; ${rewrite(SP)}" >> notes.md`,
    `perl -ne "print if m{sed -i 's/^Phase: 4 /Phase: 6 /'}" ${SP}`,
    `perl -Ci -ne 's/^Phase: 4 /Phase: 6 /; print' ${SP}`,
    rewrite(SP.replace('ledger.md', 'notes.md')),
    rewrite(`${SP}.bak`),
    `${rewrite(other)} > ${SP}`,
    `${rewrite(other)} # like ${SP}`,
    `echo ${rewrite(SP)} >> notes.md`,
    `git commit -m perl -i 's/^Phase: 4 /Phase: 6 /' ${SP}`,
    `perl -i -pe 's#^Phase: 4 #Phase: 6 | Related: ${SP} | #' ${other}`,
    `perl -i -pe 's/^Phase: 4 /Phase: 6 /; # as in ${SP}' ${other}`,
    rewrite(`"$(cat ${SP})"`),
    `echo 'Phase: 6 | x' > "$(dirname ${SP})/notes.md"`,
  ];
  const marked = [
    `${rewrite(other)}; ${rewrite(SP, '4', '5')}`,
    `# don't touch the rest
${rewrite(SP, '4', '5')}`,
    `perl -i -pe 's/^Phase: [^|\\n]*/Phase: 5 / if $. == 1' \\
  '${SP}'`,
    `cd /r && { ${rewrite(SP, '4', '5')}; } && echo ok 2>&1`,
    `sed -E -i '' 's/^Phase: 4 /Phase: 5 /' ${SP}`,
    `sed -Ei 's/^Phase: 4 /Phase: 5 /' ${SP}`,
    `sed --in-place 's/^Phase: 4 /Phase: 5 /' ${SP}`,
    `perl -p -i -e 's/^Phase: 4 /Phase: 5 /' ${SP}`,
    `cd /r/pr#84 && ${rewrite(SP, '4', '5')}`,
    `printf $'don\\'t\\n'; ${rewrite(SP, '4', '5')}`,
    `LC_ALL=C N="a b" /usr/bin/${rewrite(SP, '4', '5')}`,
    `if true; then ${rewrite(SP, '4', '5')}; fi`,
    `out=$(${rewrite(SP, '4', '5')} 2>&1)`,
    rewrite(`2>&1 "${SP}"`, '4', '5'),
    rewrite(`"/r/a b/${SP}"`, '4', '5'),
    rewrite(`/r/a\\ b/${SP}`, '4', '5'),
    `L='/r/a b/${SP}'; ${rewrite('"$L"', '4', '5')}`,
    rewrite(`"$(git rev-parse --show-toplevel)/${SP}"`, '4', '5'),
    rewrite(`"$HOME"/${SP}`, '4', '5'),
    `echo 'Phase: 5 | x' > "/r/a b/${SP}"`,
    `echo 'Phase: 5 | x' | tee '/r/a b/${SP}'`,
    rewrite(`$(git rev-parse --show-toplevel)/${SP}`, '4', '5'),
    `{ echo 'Phase: 5 | x'; tail -n +2 ${SP}; } > ${SP}.tmp && mv ${SP}.tmp ${SP}`,
  ];
  const run = (commands) => {
    const one = fixture();
    one.session('s', [cmd('09:00', 'ship-issue', '42'), ...commands.map((c, i) => asst(`09:${10 + i}`, `r${i}`, { tools: [bashTool(c), read(one, SP)] }))]);
    return readRun(one).sessions[0].marks.map((m) => m.named.join());
  };
  assert.deepEqual(run(none), []);
  assert.deepEqual(run(marked), marked.map(() => '5'));
  assert.deepEqual(run([`echo 'Phase: 5 | x' > ${SP}; ${rewrite(SP, '5', '6')}`]), ['5,6']);
  assert.deepEqual(run([
    `echo 'Phase: 6 | write > ${SP}' >> notes.md`,
    `echo 'Phase: 6 | x' > notes.md # not > ${SP}`,
    `echo 'see > ${SP}' | cat; echo 'Phase: 5 | x' > ${SP}`,
  ]), ['5'], 'a redirect in quotes or a comment creates no ledger');
});

test('a Write of the ledger head to a file of its own in the ledger folder marks; one in any other folder does not', () => {
  const fx = fixture();
  const others = ['feature-9-other', 'fix-42-x (copy)', 'fix-42-x/archive'].map((dir) => `.superpowers/ship-plan/${dir}/head.txt`);
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [...others.map((path) => write(fx, path, 'Phase: 6 | Plan: x')), read(fx, SP)] }),
    asst('09:02', 'r2', { tools: [write(fx, SP.replace('ledger.md', 'head.txt'), 'Phase: 2 | Plan: docs/plan-42.md'), bashTool(`cd ${SP.replace('/ledger.md', '')} && cat head.txt from-issue.txt > ledger.md`)] }),
  ]);
  assert.deepEqual(readRun(fx).sessions[0].marks.map((m) => m.named.join()), ['2']);
});

test('an assignment in a heredoc body or a quoted program sets no shell variable', () => {
  const dir = SP.replace('/ledger.md', '');
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [bashTool(`D=${dir}; cat > x.mjs <<'EOF'\nconst D=process.argv[2];\nEOF\nperl -i -pe 's/^Phase: 1 /Phase: 2 /' $D/ledger.md`)] }),
    asst('09:02', 'r2', { tools: [bashTool(`D=${dir}; node -e 'const D=1' && perl -i -pe 's/^Phase: 2 /Phase: 4 /' "$D/ledger.md"`)] }),
  ]);
  assert.deepEqual(readRun(fx).sessions[0].marks.map((m) => m.named.join()), ['2', '4']);
});

test('a replaced plan: the pass started with the old plan counts too', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-plan', 'docs/plan-42-old.md'),
    asst('09:00:30', 'r0', { text: 'reads the plan first' }),
    asst('09:01', 'r1', { tools: [write(fx, SP, 'Phase: 1 | Plan: docs/plan-42-old.md'), { id: 'toolu_a', name: 'Agent', input: {} }] }),
    asst('09:10', 'r2', { text: 'not clean' }),
    cmd('09:20', 'ship-plan', 'docs/plan-42.md'),
    asst('09:21', 'r3', { tools: [read(fx, SP)] }),
  ]);
  fx.agent('s', 'a', { toolUseId: 'toolu_a' }, [asst('09:02', 'a1')]);
  const [s] = readRun(fx).sessions;
  assert.equal(s.from, ts('09:00'));
  assert.deepEqual(ids(s.requests), ['r0', 'r1', 'r2', 'r3']);
  assert.equal(s.agents.length, 1);
});

test('a start on another plan that never writes this run\'s ship-plan first line stays another run', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-plan', 'docs/plan-43.md'),
    asst('09:01', 'r1', { tools: [read(fx, SP), bashTool(`echo 'Ruling: x' >> ${SP}`), write(fx, SI, 'Phase: I6 |')] }),
  ]);
  assert.deepEqual(readRun(fx).sessions, []);
  const noPlanDir = { ...fx.run, dirs: { ...fx.run.dirs, shipPlan: null, verifyAndFix: null } };
  assert.deepEqual(readClaudeCode(noPlanDir, { home: fx.home }).sessions, []);
});

test('two other plans in one session: only the stretch that writes this run\'s first line counts', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-plan', 'docs/plan-43.md'),
    asst('09:01', 'r1', { tools: [read(fx, SP)] }),
    cmd('09:10', 'ship-plan', 'docs/plan-42-old.md'),
    cmd('09:10:30', 'continue-handoff', ''), // names no plan: the stretch still starts at 09:10
    asst('09:11', 'r2', { tools: [write(fx, SP, 'Phase: 1 |')] }),
    cmd('09:20', 'ship-plan', 'docs/plan-42.md'),
    asst('09:21', 'r3', { tools: [read(fx, SP)] }),
  ]);
  const [s] = readRun(fx).sessions;
  assert.equal(s.from, ts('09:10'));
  assert.deepEqual(ids(s.requests), ['r2', 'r3']);
});

test('active time: after done a gap over 5 minutes is idle; the same gap before it is not', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:00', 'r1', { usage: use({ w1h: 10 }), tools: [write(fx, SI, 'Phase: I6 |')] }),
    asst('09:47', 'r2', { tools: [edit(fx, SP, 'Phase: 8 |', 'Phase: done |')] }),
    asst('09:48', 'r3', { text: 'report' }),
    prompt('10:35', 'what next?'),
    asst('10:35', 'r4', { tools: [read(fx, SP)] }),
    asst('10:36', 'r5', { text: 'ok' }),
  ]);
  const r = report(fx);
  assert.equal(r.totals.wallMin, 96);
  assert.equal(r.totals.activeMin, 49);
  assert.deepEqual(r.waits, []);
});

test('active time: after done the limit is 5 minutes, from the request that wrote done', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { usage: use({ w1h: 10 }), tools: [write(fx, SP, 'Phase: done |')] }),
    asst('09:07', 'r2', { text: 'after 6 minutes' }),
    asst('09:11', 'r3', { tools: [read(fx, SP)] }),
  ]);
  assert.equal(report(fx).totals.activeMin, 5);
});

test('active time: a later pass that writes its phase after done ends the 5 minute limit', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:02', 'r1', { usage: use({ w1h: 10 }), tools: [write(fx, SI, 'Phase: done |')] }),
    asst('09:20', 'r2', { tools: [write(fx, SP, 'Phase: 2 |')] }),
    asst('09:40', 'r3', { text: 'waited for an agent' }),
    asst('10:00', 'r4', { tools: [read(fx, SP)] }),
  ]);
  const r = report(fx);
  assert.equal(r.totals.wallMin, 60);
  assert.equal(r.totals.activeMin, 42);
});

test('active time: a gap after done that spans another run\'s stretch is not taken out twice', () => {
  const fx = fixture();
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { tools: [write(fx, SP, 'Phase: done |')] }),
    cmd('09:10', 'ship-issue', '43'),
    asst('09:11', 'o1', { text: 'other run' }),
    cmd('09:20', 'ship-issue', '42'),
    asst('09:21', 'r2', { tools: [read(fx, SP)] }),
  ]);
  assert.equal(report(fx).totals.activeMin, 2);
});

test('compaction: counted inside the window only, with the peak context', () => {
  const fx = fixture();
  fx.session('s', [
    boundary('08:59'),
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { usage: use({ cacheRead: 300000 }), tools: [write(fx, SI)] }),
    boundary('09:02'),
    { type: 'system', subtype: 'turn_duration', timestamp: ts('09:02:30') },
    asst('09:03', 'r2', { usage: use({ cacheRead: 20000 }), text: 'on' }),
    prompt('09:10', 'bye'),
    boundary('09:11'),
  ]);
  const r = report(fx);
  assert.deepEqual(r.sessions[0].context, { start: 300000, end: 20000, mean: 160000, peak: 300000, compactions: 1 });
  assert.ok(summaryLines(r)[0].endsWith('(1 compactions)'), summaryLines(r)[0]);
});

test('prices: the newest models are priced', () => {
  const fx = fixture();
  const all = use({ input: 1e6, output: 1e6, cacheRead: 1e6, w1h: 1e6, w5m: 1e6 });
  fx.session('s', [
    cmd('09:00', 'ship-issue', '42'),
    asst('09:01', 'r1', { model: 'claude-fable-5-2', usage: all, tools: [write(fx, SI)] }),
    asst('09:02', 'r2', { model: 'claude-opus-5-6', usage: all, text: 'a' }),
    asst('09:03', 'r3', { model: 'claude-sonnet-5-6', usage: all, tools: [read(fx, SI)] }),
  ]);
  const { byModel, unpriced } = report(fx).totals;
  assert.deepEqual(unpriced, []);
  assert.deepEqual(Object.values(byModel).map((m) => m.usd.toFixed(2)), ['74.20', '37.20', '18.60']);
});

test('context: a window with no API request is all zeros', () => {
  const fx = fixture();
  fx.session('s', [cmd('09:00', 'ship-issue', '42'), asst('09:01', null, { tools: [read(fx, SI)] })]);
  assert.deepEqual(report(fx).sessions[0].context, { start: 0, end: 0, mean: 0, peak: 0, compactions: 0 });
});
