// Tests for the Agent-dispatch hook. Run: node --test hooks/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decide, decideSeat, decideSubagent, liveShipRun, sessionFloors } from './agent-dispatch.mjs';

const now = Date.now();
const fresh = () => mkdtempSync(join(tmpdir(), 'agent-dispatch-'));
const live = (dir) => liveShipRun(dir, now);
const scan = (dir) => () => live(dir);

function ledger(root, sub, firstLine, ageMs = 0) {
  return ledgerLines(root, sub, [firstLine, 'Ruling: x'], ageMs);
}

function ledgerLines(root, sub, lines, ageMs = 0) {
  const dir = join(root, '.superpowers', sub);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'ledger.md');
  writeFileSync(file, `${lines.join('\n')}\n`);
  const t = (now - ageMs) / 1000;
  utimesSync(file, t, t);
  return file;
}

test('no ledger: allow', () => {
  assert.equal(decide({ prompt: 'x' }, scan(fresh())), null);
});

test('live ship-plan ledger, effort missing: deny names effort, the ledger and ## Models', () => {
  const dir = fresh();
  ledger(dir, 'ship-plan/feature-x', 'Phase: 2 | Plan: p | Issue: none');
  const r = decide({ prompt: 'x', model: 'sonnet' }, scan(dir));
  assert.match(r, /Missing: effort/);
  assert.match(r, /feature-x\/ledger\.md/);
  assert.match(r, /## Models/);
});

test('model and effort given, or a fork: allow without scanning', () => {
  const boom = () => assert.fail('scanned');
  assert.equal(decide({ prompt: 'x', model: 'sonnet', effort: 'high' }, boom), null);
  assert.equal(decide({ prompt: 'x', subagent_type: 'fork' }, boom), null);
});

test('Phase: done: allow', () => {
  const dir = fresh();
  ledger(dir, 'ship-plan/feature-x', 'Phase: done | Plan: p');
  assert.equal(live(dir), null);
});

test('ledger older than 6 h: allow', () => {
  const dir = fresh();
  ledger(dir, 'ship-plan/feature-x', 'Phase: 2 | Plan: p', 6 * 3600e3 + 1000);
  assert.equal(live(dir), null);
});

test('verify-and-fix ledger with no Phase line, fresh: deny names model when it is missing', () => {
  const dir = fresh();
  ledger(dir, 'verify-and-fix/feature-x', 'Round 1: gates green');
  assert.match(decide({ prompt: 'x', effort: 'high' }, scan(dir)), /Missing: model/);
});

test('ship-issue and ship-queue ledgers count', () => {
  const a = fresh();
  assert.equal(live(a), null);
  const issue = ledger(a, 'ship-issue/PROJ-1', 'Phase: I2 | Issue: PROJ-1');
  assert.equal(live(a), issue);
  const b = fresh();
  const queue = ledger(b, 'ship-queue/PROJ-9', 'Phase: running | Parent: PROJ-9');
  assert.equal(live(b), queue);
});

test('both missing: the reason names both', () => {
  const dir = fresh();
  ledger(dir, 'ship-issue/PROJ-1', 'Phase: I2');
  assert.match(decide({ prompt: 'x' }, scan(dir)), /Missing: model, effort/);
});

test('another skill folder under .superpowers does not count', () => {
  const dir = fresh();
  ledger(dir, 'sdd/some-plan', 'Phase: 2');
  assert.equal(live(dir), null);
});

test('a root that does not exist: no live run, no throw', () => {
  assert.equal(live(join(tmpdir(), 'no-such-dir-agent-dispatch')), null);
});

test('verify-and-fix ledger ending with Done: allow', () => {
  const dir = fresh();
  ledgerLines(dir, 'verify-and-fix/feature-x', ['Round 1: gates green', 'Done: abc1234 — clean']);
  assert.equal(live(dir), null);
});

test('verify-and-fix ledger with a round after Done: live again', () => {
  const dir = fresh();
  const file = ledgerLines(dir, 'verify-and-fix/feature-x', ['Done: abc1234 — clean', 'Round 1: gates green']);
  assert.equal(live(dir), file);
});

test('verify-and-fix ledger with a line after Done:, its same-named ship-plan ledger Phase: done: allow', () => {
  const dir = fresh();
  ledgerLines(dir, 'ship-plan/feature-x', ['Phase: done | Plan: p']);
  ledgerLines(dir, 'verify-and-fix/feature-x', ['Done: abc1234 — clean', 'Review: r1 someone APPROVED — fine — none']);
  assert.equal(live(dir), null);
});

test('verify-and-fix ledger with a line after Done:, its ship-plan ledger open or absent: live', () => {
  const open = fresh();
  ledgerLines(open, 'ship-plan/feature-x', ['Phase: 4 | Plan: p'], 7 * 3600e3);
  const file = ledgerLines(open, 'verify-and-fix/feature-x', ['Done: abc1234 — clean', 'Round 2: gates green']);
  assert.equal(live(open), file);
  const alone = fresh();
  const other = ledgerLines(alone, 'verify-and-fix/feature-y', ['Done: abc1234 — clean', 'Round 2: gates green']);
  assert.equal(live(alone), other);
});

test('ship-queue ledger ending with Summary: posted or Stopped: allow', () => {
  const a = fresh();
  ledgerLines(a, 'ship-queue/PROJ-9', ['Phase: running | Parent: PROJ-9', 'Summary: posted 2026-11-02 10:00']);
  assert.equal(live(a), null);
  const b = fresh();
  ledgerLines(b, 'ship-queue/PROJ-9', ['Phase: preflight | Parent: PROJ-9', 'Stopped: config missing']);
  assert.equal(live(b), null);
});

test('ship-issue ledger whose ship-plan ledger is Phase: done: allow', () => {
  const dir = fresh();
  ledgerLines(dir, 'ship-plan/feature-x', ['Phase: done | Plan: p']);
  ledgerLines(dir, 'ship-issue/PROJ-1', ['Phase: I4 | Issue: PROJ-1 | Branch: feature/x | Spec: s | Plan: p | ship-plan ledger: .superpowers/ship-plan/feature-x/ledger.md']);
  assert.equal(live(dir), null);
});

test('ship-issue ledger whose ship-plan ledger is open: live', () => {
  const dir = fresh();
  ledgerLines(dir, 'ship-plan/feature-x', ['Phase: 4 | Plan: p'], 7 * 3600e3);
  const file = ledgerLines(dir, 'ship-issue/PROJ-1', ['Phase: I4 | Issue: PROJ-1 | ship-plan ledger: .superpowers/ship-plan/feature-x/ledger.md']);
  assert.equal(live(dir), file);
});

test('ship-issue ledger whose ship-plan ledger sat in a checkout that is gone: allow', () => {
  const dir = fresh();
  const gone = join(fresh(), 'removed-worktree');
  ledgerLines(dir, 'ship-issue/PROJ-1', [`Phase: I6 | Issue: PROJ-1 | ship-plan ledger: ${join(gone, '.superpowers', 'ship-plan', 'feature-x', 'ledger.md')}`]);
  assert.equal(live(dir), null);
});

test('ship-issue ledger whose ship-plan ledger is not written yet, in a checkout that exists: live', () => {
  const abs = fresh();
  const absFile = ledgerLines(abs, 'ship-issue/PROJ-1', [`Phase: I6 | Issue: PROJ-1 | ship-plan ledger: ${join(fresh(), '.superpowers', 'ship-plan', 'feature-x', 'ledger.md')}`]);
  assert.equal(live(abs), absFile);
  const rel = fresh();
  const relFile = ledgerLines(rel, 'ship-issue/PROJ-2', ['Phase: I6 | Issue: PROJ-2 | ship-plan ledger: .superpowers/ship-plan/feature-y/ledger.md']);
  assert.equal(live(rel), relFile);
});

test('deny reason gives the absolute defaults path and what an unrelated session passes', () => {
  const dir = fresh();
  ledger(dir, 'ship-plan/feature-x', 'Phase: 2 | Plan: p');
  const r = decide({ prompt: 'x' }, scan(dir));
  assert.match(r, /\/skills\/ship-plan\/config-format\.md/);
  assert.doesNotMatch(r, /defaults: ship-plan\/config-format\.md/);
  assert.match(r, /not part of that run/);
});

function runnerState(root, id, state, ageMs = 0) {
  const dir = join(root, '.superpowers', 'ship-runner', id);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'state.json');
  writeFileSync(file, JSON.stringify(state));
  const t = (now - ageMs) / 1000;
  utimesSync(file, t, t);
  return file;
}

test('live runner state counts as a live ship run', () => {
  const dir = fresh();
  const file = runnerState(dir, 'issue-X', { kind: 'issue', id: 'X', current: 'X', stopped: null });
  assert.equal(live(dir), file);
  assert.match(decide({ model: 'sonnet' }, scan(dir)), /Missing: effort/);
});

test('runner state stopped, older than 6 h or unreadable: allow', () => {
  const dir = fresh();
  runnerState(dir, 'issue-A', { stopped: '2026-11-02T10:00:00Z' });
  runnerState(dir, 'issue-B', { stopped: null }, 6 * 3600e3 + 1000);
  const bad = join(dir, '.superpowers', 'ship-runner', 'issue-C');
  mkdirSync(bad, { recursive: true });
  writeFileSync(join(bad, 'state.json'), '{not json');
  assert.equal(live(dir), null);
});

// review round 1, C8: a runner that died without writing `stopped` leaves no live run behind
test('runner state with a lock: live only while the lock\'s runner pid is alive; no lock: the state decides', () => {
  const dead = fresh();
  const deadRun = runnerState(dead, 'issue-D', { stopped: null });
  writeFileSync(join(dirname(deadRun), 'lock'), JSON.stringify({ runner: spawnSync(process.execPath, ['-e', '']).pid, child: null }));
  assert.equal(live(dead), null);
  const alive = fresh();
  const liveRun = runnerState(alive, 'issue-L', { stopped: null });
  writeFileSync(join(dirname(liveRun), 'lock'), JSON.stringify({ runner: process.pid, child: null }));
  assert.equal(live(alive), liveRun);
  const noLock = fresh();
  const noLockRun = runnerState(noLock, 'issue-N', { stopped: null });
  assert.equal(live(noLock), noLockRun);
});

// The hook end to end, in a scratch repo with a linked worktree. No GIT_* from a calling hook
// and no global or system git config.
const HOOK = join(dirname(fileURLToPath(import.meta.url)), 'agent-dispatch.mjs');
const GIT_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
Object.assign(GIT_ENV, { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' });
function git(cwd, ...args) {
  const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { cwd, encoding: 'utf8', env: GIT_ENV });
  assert.equal(r.status, 0, r.stderr);
}
function repoWithWorktree() {
  const base = fresh();
  const main = join(base, 'main');
  const wt = join(base, 'wt');
  mkdirSync(join(main, 'sub'), { recursive: true });
  git(main, 'init', '-q');
  git(main, 'commit', '-q', '--allow-empty', '-m', 'init');
  git(main, 'worktree', 'add', '-q', '--detach', wt);
  mkdirSync(join(wt, 'sub'));
  return { main, wt };
}
// A runner child may run this suite: no SHIP_* may reach the hook unless a test sets it.
const HOOK_ENV = Object.fromEntries(Object.entries(GIT_ENV).filter(([k]) => !k.startsWith('SHIP_')));
function runHook(cwd, toolInput = { prompt: 'x' }, extra = {}, env = {}) {
  const r = spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ cwd, tool_input: toolInput, ...extra }), encoding: 'utf8', env: { ...HOOK_ENV, ...env } });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput : null;
}

test('hook: a live run in another worktree of the repo does not gate this session', () => {
  const { main, wt } = repoWithWorktree();
  ledger(wt, 'ship-plan/feature-other', 'Phase: 4R awaiting review | Plan: p');
  assert.equal(runHook(main), null);
  assert.equal(runHook(join(main, 'sub')), null);
});

test('hook: a live run in the session\'s own worktree gates it, from any folder in it', () => {
  const { main, wt } = repoWithWorktree();
  ledger(wt, 'ship-plan/feature-own', 'Phase: 2 | Plan: p');
  for (const cwd of [wt, join(wt, 'sub')]) {
    const out = runHook(cwd);
    assert.equal(out.permissionDecision, 'deny');
    assert.match(out.permissionDecisionReason, /feature-own\/ledger\.md/);
  }
  ledger(main, 'ship-issue/PROJ-1', 'Phase: I2 | Issue: PROJ-1');
  assert.match(runHook(join(main, 'sub')).permissionDecisionReason, /PROJ-1\/ledger\.md/);
});

test('hook: outside a git repo, the cwd itself is the root', () => {
  const dir = fresh();
  ledger(dir, 'ship-plan/feature-x', 'Phase: 2 | Plan: p');
  assert.equal(runHook(dir).permissionDecision, 'deny');
  assert.equal(runHook(dir, { prompt: 'x', model: 'sonnet', effort: 'low' }), null);
});

test('hook: an internal error allows the call and says why on stderr', () => {
  const r = spawnSync(process.execPath, [HOOK], { input: '{not json', encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
  assert.match(r.stderr, /agent-dispatch: .*JSON/);
});

// ---- decideSubagent: OpenCode's `subagent` tool

test('subagent: no live run allows a dispatch without model', () => {
  assert.equal(decideSubagent({ prompt: 'x' }, scan(fresh())), null);
});

test('subagent: live run, no model: deny names the ledger, ## Models and the variant', () => {
  const dir = fresh();
  ledger(dir, 'ship-plan/feature-x', 'Phase: 2 | Plan: p | Issue: none');
  const r = decideSubagent({ prompt: 'x', agent: 'general' }, scan(dir));
  assert.match(r, /feature-x\/ledger\.md/);
  assert.match(r, /## Models/);
  assert.match(r, /provider\/model#variant/);
});

test('subagent: live run with a model, or a follow-up to an existing subagent: allow', () => {
  const dir = fresh();
  ledger(dir, 'ship-plan/feature-x', 'Phase: 2 | Plan: p | Issue: none');
  assert.equal(decideSubagent({ model: 'anthropic/claude-sonnet-5-5#high' }, scan(dir)), null);
  assert.equal(decideSubagent({ sessionID: 'ses_abc', prompt: 'continue' }, scan(dir)), null);
});

test('subagent: the live-run scan runs only when model and sessionID are both missing', () => {
  let scans = 0;
  const find = () => { scans += 1; return null; };
  decideSubagent({ model: 'a/b' }, find);
  decideSubagent({ sessionID: 'ses_x' }, find);
  assert.equal(scans, 0);
  decideSubagent({}, find);
  assert.equal(scans, 1);
});

// ---- decideSeat: the main session of a ship run must be on a seat at or above the floor

const line = (content) => JSON.stringify({ type: 'user', message: { role: 'user', content } });
const skillLoaded = (name) => line([{ type: 'text', text: `Base directory for this skill: /home/u/.claude/plugins/cache/tarmopr/ai-skills/0.38.0/skills/${name}\n\n# ${name}\nRead /home/u/ai-skills/skills/ship-plan\nfirst.` }]);
function transcript(...lines) {
  const file = join(fresh(), 'session.jsonl');
  writeFileSync(file, `${lines.join('\n')}\n`);
  return file;
}
const SONNET = { model: 'claude-sonnet-5-5', effort: { level: 'medium' } };
const OPUS = { model: 'claude-opus-5-5', effort: { level: 'high' } };
const FULL = { prompt: 'x', model: 'sonnet', effort: 'high' };
// The skill's live ledger and a transcript that loaded it: only the seat can decide.
function shipSession(skill = 'ship-plan') {
  const dir = fresh();
  ledger(dir, `${skill}/feature-x`, 'Phase: 2 | Plan: p');
  return { dir, transcript_path: transcript(line('ship it'), skillLoaded(skill)) };
}

test('seat: sonnet at medium in a live ship run: refused, the text names model, effort, ledger, the allowed seats and their source', () => {
  const { dir, transcript_path } = shipSession();
  const out = runHook(dir, FULL, { ...SONNET, transcript_path });
  assert.equal(out.permissionDecision, 'deny');
  assert.match(out.permissionDecisionReason, /claude-sonnet-5-5, effort medium/);
  assert.match(out.permissionDecisionReason, /feature-x\/ledger\.md/);
  assert.match(out.permissionDecisionReason, /must be on one of: opus at high or above, sonnet at high or above, fable at medium or above \(the default floor;/);
  assert.match(out.permissionDecisionReason, /Allowed: opus at high or above, sonnet at high or above, fable at medium or above\. Switch with `\/model` and `\/effort`/);
  assert.match(out.permissionDecisionReason, /never edit a `Session` row/);
});

test('seat: the refusal forbids the work in this session, has the ledger marked, and its pause line keeps the run\'s arguments and session mode', () => {
  const { dir, transcript_path } = shipSession();
  const { permissionDecisionReason } = runHook(dir, FULL, { ...SONNET, transcript_path });
  assert.match(permissionDecisionReason, /do not do the subagent's work in this session/);
  assert.match(permissionDecisionReason, /Append `Waiting: seat` as the last line of each ledger of this run that is not finished/);
  assert.match(permissionDecisionReason, /End your turn with: "Ship run paused/);
  assert.match(permissionDecisionReason, /`\/verify-and-fix <its arguments>`, with the flags the run had, and `--session` if `\.claude\/ship-plan\.md` has `Mode: runner`/);
});

test('seat: the newest ledger\'s last Waiting: or Resumed: line is a handoff or a question batch: allowed', () => {
  for (const lines of [
    ['Waiting: handoff 2026-12-16 /h/x.md'],
    ['Waiting: batch of 2, sent 2026-12-16; heads: none'],
    ['Waiting: handoff 2026-12-16 /h/x.md', 'Merge blocked: one approval missing'],
    ['Waiting: batch of 2, sent 2026-12-16; heads: none', 'Ruling: user 2026-12-16'],
    ['Waiting: handoff 2026-12-16 /h/x.md', 'Ruling: the run was Resumed: 2026-12-15'],
    ['Waiting: handoff 2026-12-16 /h/x.md', 'Resumed: 2026-12-16', 'Waiting: handoff 2026-12-17 /h/y.md'],
  ]) {
    const dir = fresh();
    ledgerLines(dir, 'ship-issue/PROJ-1', ['Phase: I6 | Issue: PROJ-1', 'Ruling: x'], 60e3);
    ledgerLines(dir, 'ship-plan/feature-x', ['Phase: 4R awaiting review | Plan: p', ...lines]);
    assert.equal(runHook(dir, FULL, { ...SONNET, transcript_path: transcript(skillLoaded('ship-plan')) }), null, lines.join(' / '));
  }
});

test('seat: a run paused on the seat, or one that wrote Resumed: after its handoff or its answers: refused', () => {
  for (const lines of [
    ['Waiting: seat'],
    ['Waiting: handoff 2026-12-16 /h/x.md', 'Resumed: 2026-12-16'],
    ['Waiting: batch of 2, sent 2026-12-16; heads: none', 'Ruling: user 2026-12-16', 'Resumed: 2026-12-16', 'Stage: spec revise dispatched 2026-12-16'],
    ['Waiting: handoff 2026-12-16 /h/x.md', 'Resumed: 2026-12-16', 'Waiting: seat'],
  ]) {
    const dir = fresh();
    ledgerLines(dir, 'ship-plan/feature-x', ['Phase: 2 | Plan: p', ...lines]);
    const out = runHook(dir, FULL, { ...SONNET, transcript_path: transcript(skillLoaded('ship-plan')) });
    assert.equal(out?.permissionDecision, 'deny', lines.join(' / '));
  }
});

test('seat: a new run next to an older one that handed off: refused, naming the new run\'s ledger', () => {
  const dir = fresh();
  ledgerLines(dir, 'ship-plan/feature-a', ['Phase: 4R awaiting review | Plan: p', 'Waiting: handoff 2026-12-16 /h/x.md'], 60e3);
  ledger(dir, 'ship-issue/PROJ-2', 'Phase: I2 | Issue: PROJ-2');
  const out = runHook(dir, FULL, { ...SONNET, transcript_path: transcript(skillLoaded('ship-issue')) });
  assert.match(out?.permissionDecisionReason ?? 'allowed', /PROJ-2\/ledger\.md/);
});

test('seat: a session in a subfolder of the checkout: refused', () => {
  const { main } = repoWithWorktree();
  ledger(main, 'ship-plan/feature-x', 'Phase: 2 | Plan: p');
  const out = runHook(join(main, 'sub'), FULL, { ...SONNET, transcript_path: transcript(skillLoaded('ship-plan')) });
  assert.equal(out?.permissionDecision, 'deny');
});

test('seat: a transcript that starts at a compaction and holds the skill only as an attachment: refused', () => {
  const { dir } = shipSession();
  const attachment = { type: 'invoked_skills', skills: [{ name: 'ai-skills:ship-plan', path: 'plugin:ai-skills:ship-plan', content: 'Base directory for this skill: /home/u/ai-skills/skills/ship-plan\n\nBody.' }] };
  const transcript_path = transcript(JSON.stringify({ type: 'attachment', attachment }));
  assert.equal(runHook(dir, FULL, { ...SONNET, transcript_path })?.permissionDecision, 'deny');
});

test('seat: a run started as ship-issue or as verify-and-fix is refused too', () => {
  for (const skill of ['ship-issue', 'verify-and-fix']) {
    const { dir, transcript_path } = shipSession(skill);
    assert.equal(runHook(dir, FULL, { ...SONNET, transcript_path })?.permissionDecision, 'deny', skill);
  }
});

test('seat: a missing model, a missing effort or an unknown model does not excuse the half that is wrong: refused', () => {
  const { dir, transcript_path } = shipSession();
  for (const [seat, shown] of [
    [{ effort: { level: 'medium' } }, /an unknown model, effort medium/],
    [{ model: 'claude-haiku-5-5' }, /claude-haiku-5-5, effort unknown/],
    [{ model: 'my-gateway-model', effort: { level: 'medium' } }, /my-gateway-model, effort medium/],
  ]) {
    assert.match(runHook(dir, FULL, { ...seat, transcript_path })?.permissionDecisionReason ?? 'allowed', shown);
  }
});

test('seat: haiku at any effort, or a seat below the default floor, in a live ship run: refused', () => {
  const { dir, transcript_path } = shipSession();
  for (const [model, level] of [
    ['claude-haiku-5-5', 'high'], ['claude-haiku-5-5', 'max'],
    ['claude-opus-5-5', 'low'], ['claude-opus-5-5', 'medium'],
    ['claude-sonnet-5-5', 'low'], ['claude-sonnet-5-5', 'medium'],
    ['claude-fable-5-2', 'low'], ['claude-opus-5-5', 'ultra'],
  ]) {
    const out = runHook(dir, FULL, { model, effort: { level }, transcript_path });
    assert.equal(out?.permissionDecision, 'deny', `${model} ${level}`);
    assert.match(out.permissionDecisionReason, new RegExp(`${model}, effort ${level}`));
  }
});

test('seat: at or above the default floor, with a [1m] suffix or as a Bedrock ID: allowed without looking for a ledger', () => {
  const boom = () => assert.fail('scanned');
  for (const [model, level] of [
    ['claude-opus-5-5', 'high'], ['claude-opus-5-5[1m]', 'xhigh'], ['us.anthropic.claude-opus-4-5-20251101-v1:0', 'max'],
    ['claude-sonnet-5-5', 'high'], ['claude-sonnet-5-5', 'max'],
    ['claude-fable-5-2', 'medium'], ['claude-fable-5-2', 'high'], ['claude-fable-5-2[1m]', 'max'],
  ]) {
    assert.equal(decideSeat({ model, effort: { level } }, {}, boom), null, `${model} ${level}`);
  }
});

// A live ship session whose config holds these `## Models` rows.
function configured(rows, before = '') {
  const s = shipSession();
  mkdirSync(join(s.dir, '.claude'), { recursive: true });
  writeFileSync(join(s.dir, '.claude', 'ship-plan.md'), `## Repo\nHost: github\n${before}\n## Models\n| Role | Model | Effort |\n|---|---|---|\n${rows.join('\n')}\n\n## Gates\n| Session | haiku | low |\n`);
  return s;
}
const seatOf = (model, level) => ({ model, effort: { level } });

test('seat: `Session` rows replace the default floor: a strict config refuses what the default allows and names the rows', () => {
  const { dir, transcript_path } = configured(['| Review round | sonnet | low |', '| Session | opus | high |']);
  for (const [model, level] of [['claude-fable-5-2', 'max'], ['claude-sonnet-5-5', 'high'], ['claude-opus-5-5', 'medium']]) {
    const out = runHook(dir, FULL, { ...seatOf(model, level), transcript_path });
    assert.equal(out?.permissionDecision, 'deny', `${model} ${level}`);
    assert.match(out.permissionDecisionReason, /must be on one of: opus at high or above \(the `Session` rows of `## Models` in \.claude\/ship-plan\.md;/);
  }
  assert.equal(runHook(dir, FULL, { ...seatOf('claude-opus-5-5', 'xhigh'), transcript_path }), null);
});

test('seat: `Session` rows widen the floor too: sonnet at medium, haiku, a full model ID, a row without effort, a max row', () => {
  const { dir, transcript_path } = configured(['| session | `sonnet` | medium |', '| Session | claude-haiku-5-5 |', '| Session | fable | max |', '| Session | sonnet | xhigh |']);
  assert.equal(runHook(dir, FULL, { ...seatOf('claude-sonnet-5-5', 'medium'), transcript_path }), null);
  assert.equal(runHook(dir, FULL, { ...seatOf('claude-haiku-5-5', 'high'), transcript_path }), null);
  assert.equal(runHook(dir, FULL, { ...seatOf('claude-fable-5-2', 'max'), transcript_path }), null);
  for (const [model, level] of [['claude-haiku-5-5', 'medium'], ['claude-fable-5-2', 'xhigh'], ['claude-opus-5-5', 'max'], ['claude-sonnet-5-5', 'low']]) {
    const out = runHook(dir, FULL, { ...seatOf(model, level), transcript_path });
    assert.match(out?.permissionDecisionReason ?? 'allowed', /one of: sonnet at medium or above, haiku at high or above, fable at max \(the `Session` rows/, `${model} ${level}`);
  }
});

test('seat: a `Session` row that names no model family or no effort, or sits outside `## Models`: ignored, the default floor holds', () => {
  for (const rows of [[], ['| Session | gpt | high |'], ['| Session | opus | highest |'], ['| Session |  | high |']]) {
    const { dir, transcript_path } = configured(rows, '| Session | haiku | low |');
    assert.equal(runHook(dir, FULL, { ...seatOf('claude-fable-5-2', 'medium'), transcript_path }), null, rows[0]);
    const out = runHook(dir, FULL, { ...seatOf('claude-haiku-5-5', 'high'), transcript_path });
    assert.match(out?.permissionDecisionReason ?? 'allowed', /the default floor/, rows[0]);
  }
});

test('seat: an unknown model ID or a missing model keeps the high floor under `Session` rows, and a config that cannot be read is the default floor', () => {
  const { dir, transcript_path } = configured(['| Session | fable | medium |']);
  assert.equal(runHook(dir, FULL, { ...seatOf('my-gateway-model', 'high'), transcript_path }), null);
  assert.equal(runHook(dir, FULL, { ...seatOf('my-gateway-model', 'medium'), transcript_path })?.permissionDecision, 'deny');
  assert.equal(runHook(dir, FULL, { effort: { level: 'medium' }, transcript_path })?.permissionDecision, 'deny');
  const boom = () => { throw new Error('unreadable'); };
  assert.equal(decideSeat(seatOf('claude-fable-5-2', 'medium'), {}, () => assert.fail('scanned'), boom), null);
  assert.equal(sessionFloors(undefined), null);
  assert.deepEqual(sessionFloors('## Models\r\n| Session | opus | xhigh |\r\n| Session | Opus | high |\r\n'), { opus: 'high' });
  // a row with only a model takes the family's default floor; cells may be cased, in backticks, or followed by more cells
  assert.deepEqual(sessionFloors('## Models\n| Session | fable |\n| `Session` | Opus | High | a note |\n| Session | haiku |\n'), { fable: 'medium', opus: 'high', haiku: 'high' });
  assert.deepEqual(sessionFloors('## Models\n| Session | claude-opus-4-1 | max |\n'), { opus: 'max' });
  // a family is a whole word of the model ID
  assert.equal(sessionFloors('## Models\n| Session | octopus-v1 | low |\n'), null);
  assert.equal(decideSeat({ model: 'octopus-v1', effort: { level: 'high' } }, {}, () => assert.fail('scanned')), null);
  assert.match(decideSeat({ model: 'octopus-v1', effort: { level: 'medium' }, transcript_path: shipSession().transcript_path }, {}, () => 'ledger.md', () => '## Models\n| Session | opus | low |\n') ?? 'allowed', /octopus-v1, effort medium/);
  // an indented heading opens and closes the section
  assert.deepEqual(sessionFloors('  ## Models  \n| Session | opus | max |\n  ## Gates\n| Session | haiku | low |\n'), { opus: 'max' });
  // a row in an HTML comment or a fenced block is not config
  assert.equal(sessionFloors('## Models\n<!--\n| Session | opus | high |\n-->\n```markdown\n| Session | haiku | low |\n```\n'), null);
  assert.deepEqual(sessionFloors('## Models\n<!-- | Session | opus | high | -->\n~~~\n## Gates\n~~~\n| Session | fable | high |\n'), { fable: 'high' });
});

test('seat: a wrong seat gets the seat message whether the dispatch passes model and effort, passes neither, or is a fork', () => {
  const { dir, transcript_path } = shipSession();
  for (const toolInput of [FULL, { prompt: 'x' }, { prompt: 'x', subagent_type: 'fork' }]) {
    const out = runHook(dir, toolInput, { ...SONNET, transcript_path });
    assert.match(out?.permissionDecisionReason ?? 'allowed', /Ship run paused/);
  }
});

test('seat: a ship skill loaded from a Windows path counts: refused', () => {
  const transcript_path = transcript(line([{ type: 'text', text: 'Base directory for this skill: C:\\Users\\u\\ai-skills\\skills\\ship-plan\n\nBody.' }]));
  assert.match(decideSeat({ ...SONNET, transcript_path }, {}, () => 'ledger.md') ?? 'allowed', /Ship run paused/);
});

test('seat: a subagent (agent_id set) on a wrong seat: allowed', () => {
  const { dir, transcript_path } = shipSession();
  assert.equal(runHook(dir, FULL, { ...SONNET, transcript_path, agent_id: 'a1' }), null);
});

test('seat: SHIP_RUNNER, SHIP_QUEUE_PARENT or SHIP_UNATTENDED set, wrong seat: allowed', () => {
  const { dir, transcript_path } = shipSession();
  for (const name of ['SHIP_RUNNER', 'SHIP_QUEUE_PARENT', 'SHIP_UNATTENDED']) {
    assert.equal(runHook(dir, FULL, { ...SONNET, transcript_path }, { [name]: '1' }), null, name);
  }
});

test('seat: the session did not load a ship skill (none, only ship-queue, a longer name, or the phrase inside a tool result): allowed', () => {
  const dir = fresh();
  ledger(dir, 'ship-plan/feature-x', 'Phase: 2 | Plan: p');
  const inResult = line([{ type: 'tool_result', tool_use_id: 't1', content: 'cat output:\nBase directory for this skill: /home/u/ai-skills/skills/ship-plan\n\nmore' }]);
  const cases = {
    'no skill': transcript(line('hello')),
    'only ship-queue': transcript(line('hello'), skillLoaded('ship-queue')),
    'a longer name': transcript(line('hello'), skillLoaded('ship-planner')),
    'a tool result': transcript(line('hello'), inResult),
    'a tool result made of text blocks': transcript(line([{ type: 'tool_result', tool_use_id: 't1', content: JSON.parse(skillLoaded('ship-plan')).message.content }])),
    'a tool result that prints a transcript': transcript(line([{ type: 'tool_result', tool_use_id: 't1', content: skillLoaded('ship-plan') }])),
    'the banner in the middle of a text': transcript(line([{ type: 'text', text: 'I quote it:\nBase directory for this skill: /home/u/ai-skills/skills/ship-plan\n\nBody.' }])),
  };
  for (const [name, transcript_path] of Object.entries(cases)) {
    assert.equal(runHook(dir, FULL, { ...SONNET, transcript_path }), null, name);
  }
});

test('seat: the skill in a second text block, or after a truncated line: refused', () => {
  const second = line([{ type: 'text', text: 'hello' }, { type: 'text', text: 'Base directory for this skill: /home/u/ai-skills/skills/ship-plan\n\nBody.' }]);
  const whole = skillLoaded('ship-plan');
  for (const [name, lines] of [['a second block', [second]], ['after a truncated line', [whole.slice(0, 110), whole]]]) {
    const dir = fresh();
    ledger(dir, 'ship-plan/feature-x', 'Phase: 2 | Plan: p');
    assert.equal(runHook(dir, FULL, { ...SONNET, transcript_path: transcript(...lines) })?.permissionDecision, 'deny', name);
  }
});

test('seat: a transcript that is missing or unreadable: allowed', () => {
  const dir = fresh();
  ledger(dir, 'ship-plan/feature-x', 'Phase: 2 | Plan: p');
  assert.equal(runHook(dir, FULL, SONNET), null);
  assert.equal(runHook(dir, FULL, { ...SONNET, transcript_path: join(fresh(), 'none.jsonl') }), null);
  assert.equal(runHook(dir, FULL, { ...SONNET, transcript_path: fresh() }), null);
});

test('seat: a session that watches a runner, or watched one that stopped: allowed', () => {
  const transcript_path = transcript(skillLoaded('ship-plan'));
  const watching = fresh();
  runnerState(watching, 'issue-X', { stopped: null }, 60e3);
  ledger(watching, 'ship-plan/feature-x', 'Phase: 2 | Plan: p');
  const watched = fresh();
  ledger(watched, 'ship-plan/feature-x', 'Phase: 4R awaiting review | Plan: p', 60e3);
  runnerState(watched, 'issue-X', { stopped: '2026-12-16T10:00:00Z' });
  assert.equal(runHook(watching, FULL, { ...SONNET, transcript_path }), null);
  assert.equal(runHook(watched, FULL, { ...SONNET, transcript_path }), null);
});

test('seat: a session that took the run over after its runner stopped: refused', () => {
  const dir = fresh();
  runnerState(dir, 'issue-X', { stopped: '2026-12-16T10:00:00Z' }, 60e3);
  ledger(dir, 'ship-plan/feature-x', 'Phase: 5 | Plan: p');
  const out = runHook(dir, FULL, { ...SONNET, transcript_path: transcript(skillLoaded('ship-plan')) });
  assert.equal(out?.permissionDecision, 'deny');
});

test('seat: no model with effort high, no effort on opus, an unknown model ID at high: allowed', () => {
  const { transcript_path } = shipSession();
  const found = () => '/x/ledger.md';
  assert.equal(decideSeat({ effort: { level: 'high' }, transcript_path }, {}, found), null);
  assert.equal(decideSeat({ model: 'claude-opus-5-5', transcript_path }, {}, found), null);
  assert.equal(decideSeat({ model: 'my-gateway-model', effort: { level: 'high' }, transcript_path }, {}, found), null);
});

test('seat: wrong seat, no ledger or only a finished run\'s: allowed', () => {
  const transcript_path = transcript(line('ship it'), skillLoaded('ship-plan'));
  const finished = fresh();
  ledger(finished, 'ship-plan/feature-x', 'Phase: done | Plan: p');
  assert.equal(runHook(fresh(), FULL, { ...SONNET, transcript_path }), null);
  assert.equal(runHook(finished, FULL, { ...SONNET, transcript_path }), null);
});

test('seat: right seat with effort missing from the dispatch: the model-and-effort message', () => {
  const { dir, transcript_path } = shipSession();
  const out = runHook(dir, { prompt: 'x', model: 'sonnet' }, { ...OPUS, transcript_path });
  assert.match(out.permissionDecisionReason, /Missing: effort/);
  assert.doesNotMatch(out.permissionDecisionReason, /Ship run paused/);
});
