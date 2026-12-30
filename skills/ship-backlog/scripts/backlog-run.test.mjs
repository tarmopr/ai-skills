// Tests for backlog.mjs: a run from its start to its result, and the loop's own state. The setup is in backlog-fixture.mjs.
// Run: node --test 'skills/ship-backlog/scripts/*.test.mjs'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, chmodSync, existsSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { readLock, writeState } from '../../ship-plan/scripts/runner-lib.mjs';
import { until } from './backlog.mjs';
import { CLI, scratch, git, put, CONFIG, DONE, says, setup, eventually, planLedger, planFirst, ledgers, Q, NOW, question, killed } from './backlog-fixture.mjs';

// ---- run

test('run: a detached worktree on origin/<base>; the main checkout stays as it is', (t) => {
  const w = setup(t);
  const other = join(dirname(w.main), 'other');
  git(dirname(w.main), 'clone', '-q', w.origin, other);
  put(join(other, 'new.txt'), 'new\n');
  git(other, 'add', '.');
  git(other, 'commit', '-q', '-m', 'newer');
  git(other, 'push', '-q', 'origin', 'main');
  git(w.main, 'switch', '-q', '-c', 'mine');
  put(join(w.main, 'staged.txt'), 's\n');
  git(w.main, 'add', 'staged.txt');
  put(join(w.main, 'README.md'), 'dirty\n');
  put(join(w.main, '.claude', 'ship-plan.local.md'), 'local\n');
  w.start({ profile: 'fast' });
  const look = () => [git(w.main, 'branch', '--show-current'), git(w.main, 'rev-parse', 'HEAD'), git(w.main, 'diff', '--cached'), git(w.main, 'diff'), git(w.main, 'status', '--porcelain')];
  const before = look();
  const r = w.ok(['run', 'A-1']);
  assert.deepEqual(look(), before);
  assert.equal(readFileSync(join(w.main, 'README.md'), 'utf8'), 'dirty\n');
  const wt = w.wt('A-1');
  assert.equal(git(wt, 'rev-parse', 'HEAD'), git(other, 'rev-parse', 'HEAD'));
  assert.equal(git(wt, 'branch', '--show-current'), '');
  assert.equal(readFileSync(join(wt, '.claude', 'ship-plan.local.md'), 'utf8'), 'local\n');
  const [child] = w.children();
  assert.equal(child.shipUnattended, 'A-1');
  assert.equal(child.shipRunner, undefined);
  assert.equal(child.shipRunnerKey, null);
  assert.equal(child.stdin.split('\n')[0], 'Invoke the ai-skills:ship-issue skill with the Skill tool, with the arguments "A-1 --session --profile fast". You are a ship-backlog child run: nobody is watching; follow the skill\'s Unattended mode.');
  assert.deepEqual(child.argv.slice(child.argv.indexOf('--model')), ['--model', 'opus', '--effort', 'high', '--permission-mode', 'auto']);
  assert.deepEqual({ ...r, report: basename(r.report) }, {
    key: 'A-1', result: 'done', reason: 'merged', run: 1, minutes: 0, costUsd: 0.42, costUnknown: 0, worktree: wt, report: 'A-1-report-1.md',
    failuresInARow: 0, shipped: 1, pending: [], answersRejected: [], children: 1, mode: 'auto', specs: 0,
  });
  assert.equal(readFileSync(r.report, 'utf8'), 'Work done.\nUNATTENDED: done merged\n');
  assert.equal(w.cli(['state'], { cwd: join(wt, '.claude') }).out.dir, w.dir);
  assert.equal(readLock(w.dir), null);
});

test('run: --plan starts ship-plan; the config sets the seat, and bypassPermissions needs the variable', (t) => {
  const w = setup(t, { config: ['## Queue', '- Child permission mode: bypassPermissions', '## Models', '| Role | Model | Effort |', '|---|---|---|', '| Backlog run | sonnet | max |'] });
  w.start();
  const r = w.ok(['run', 'A-1', '--plan']);
  const [child] = w.children();
  assert.match(child.stdin, /^Invoke the ai-skills:ship-plan skill with the Skill tool, with the arguments "A-1: --session"\./);
  assert.deepEqual(child.argv.slice(child.argv.indexOf('--model')), ['--model', 'sonnet', '--effort', 'max', '--permission-mode', 'auto']);
  assert.equal(r.mode, 'auto');
  assert.match(r.note, /bypassPermissions refused/);
  assert.match(readFileSync(join(w.dir, 'log.md'), 'utf8'), /A-1: run 1: bypassPermissions refused/);
  const allowed = w.ok(['run', 'A-2'], { env: { SHIP_RUNNER_ALLOW_BYPASS: '1' } });
  assert.equal(allowed.mode, 'bypassPermissions');
  assert.equal(w.children()[0].allowBypass, null);
});

test('the permission mode is the narrower one of the loop\'s and the config\'s as it is now', (t) => {
  const w = setup(t);
  const env = { SHIP_RUNNER_ALLOW_BYPASS: '1' };
  const config = (mode) => put(join(w.main, '.claude', 'ship-plan.md'), [...CONFIG, '## Queue', `- Child permission mode: ${mode}`]);
  const mode = () => {
    const r = w.ok(['run', 'A-1'], { env });
    const { argv } = w.children()[0];
    assert.equal(argv[argv.indexOf('--permission-mode') + 1], r.mode);
    return r.mode;
  };
  w.start();
  // a child that changed state.json
  const s = w.state();
  s.loop.settings.childMode = 'bypassPermissions';
  writeState(w.dir, s);
  assert.equal(mode(), 'auto');
  config('dontAsk');
  assert.equal(mode(), 'dontAsk');
  config('dontAsk');
  w.start({}, '--take-over');
  config('bypassPermissions');
  assert.equal(mode(), 'dontAsk');
  rmSync(join(w.main, '.claude', 'ship-plan.md'));
  assert.equal(w.cli(['run', 'A-1', '--loop', w.loop], { env }).code, 1);
  assert.deepEqual(w.children(), []);
});

test('spec only: the child is told so, and the result makes no shipped issue', (t) => {
  const w = setup(t);
  w.start({ questions: true });
  const r = w.ok(['run', 'A-1', '--spec-only'], { modes: [says('spec-ready x')] });
  const [child] = w.children();
  assert.equal(child.shipSpecOnly, 'A-1');
  assert.match(child.stdin.split('\n')[0], / This run is spec only: it ends after its question batch\.$/);
  assert.deepEqual([r.result, r.shipped, r.specs], ['spec-ready', 0, 1]);
  assert.equal(w.state().issues['A-1'].status, 'spec-ready');
  w.start({}, '--take-over');
  const s = w.state();
  delete s.loop.specs; // a loop that an older version started
  writeState(w.dir, s);
  assert.equal(w.ok(['run', 'A-2'], { env: { SHIP_SPEC_ONLY: 'A-1' } }).specs, 0);
  assert.equal(w.children()[0].shipSpecOnly, '');
});

test('an issue with a spec written ahead waits in the next loop, which ships it', (t) => {
  const w = setup(t);
  w.start({ questions: true });
  w.ok(['run', 'A-1', '--spec-only'], { modes: [says('spec-ready x')] });
  w.ok(['stop', w.file({ kind: 'nothing', text: 'no issue is left' })]);
  assert.deepEqual(w.start().waiting.map(({ key, status }) => [key, status]), [['A-1', 'spec-ready']]);
  const r = w.ok(['run', 'A-1']);
  assert.deepEqual([r.result, r.shipped, w.children()[0].shipSpecOnly], ['done', 1, '']);
});

test('spec only: the flag and the loop must agree', (t) => {
  const w = setup(t);
  assert.equal(w.cli(['start', w.file({ questions: false })]).code, 2);
  const refused = (args, why) => {
    const r = w.cli(['run', ...args, '--loop', w.loop]);
    assert.equal(r.code, 2, JSON.stringify(r.out));
    assert.match(r.out.error, why);
    assert.deepEqual(w.children(), []);
  };
  w.start({ questions: true });
  refused(['A-1'], /this loop is a questions loop: run A-1 with --spec-only/);
  w.start({}, '--take-over');
  refused(['A-1', '--spec-only'], /this loop is no questions loop: run A-1 without --spec-only/);
});

test('spec only: an issue whose build has begun is refused', async (t) => {
  const w = setup(t);
  w.start();
  w.ok(['run', 'A-1'], { modes: [{ ...says('awaiting-review x'), ...ledgers('A-1', '4R awaiting review') }] });
  await killed(t, w, ['A-2', '--plan']);
  w.start({ questions: true }, '--take-over');
  for (const args of [['A-1'], ['A-2'], ['A-3', '--plan']]) {
    const r = w.cli(['run', ...args, '--spec-only', '--loop', w.loop]);
    assert.equal(r.code, 2, args[0]);
    assert.match(r.out.error, new RegExp(`${args[0]}: its build has begun: not in a questions loop`));
    assert.deepEqual(w.children(), []);
  }
  assert.equal(w.state().issues['A-1'].status, 'awaiting-review');
  assert.equal(w.state().issues['A-2'].status, 'interrupted');
});

test('spec-ready from a run that is not spec only is blocked', (t) => {
  const w = setup(t);
  w.start();
  const r = w.ok(['run', 'A-1'], { modes: [says('spec-ready x')] });
  assert.deepEqual([r.result, r.reason, r.failuresInARow], ['blocked', 'the child wrote only a spec', 1]);
});

test('no result line twice: no-result after two children; failures in a row count, a question resets them', (t) => {
  const w = setup(t);
  w.start();
  const none = w.ok(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'ok:no line' }] });
  assert.equal(w.children().length, 2);
  assert.deepEqual([none.result, none.failuresInARow, none.shipped], ['no-result', 1, 0]);
  assert.equal(w.ok(['run', 'A-2'], { modes: [says('blocked no sign-in')] }).failuresInARow, 2);
  const waiting = w.ok(['run', 'A-3'], { modes: [{ ...says('waiting 1 question'), ...ledgers('A-3', '3', [Q]) }] });
  assert.deepEqual([waiting.failuresInARow, waiting.pending], [0, [Q]]);
  const s = w.start({}, '--take-over');
  assert.deepEqual(s.waiting.map((i) => [i.key, i.status]), [['A-1', 'no-result'], ['A-2', 'blocked'], ['A-3', 'waiting']]);
});

test('an idle child is run once more, then no-result', (t) => {
  const w = setup(t);
  w.start();
  const r = w.ok(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'hang' }], env: { SHIP_BACKLOG_IDLE_MS: '700' } });
  assert.equal(r.result, 'no-result');
  assert.match(r.reason, /child idle/);
  assert.deepEqual([r.children, r.costUsd, r.costUnknown], [2, 0, 2]);
});

test('an API error: env-error after one child; a network error is tried again', (t) => {
  const w = setup(t);
  w.start();
  const r = w.ok(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'apierror' }] });
  assert.equal(w.children().length, 1);
  assert.equal(r.result, 'env-error');
  assert.match(r.reason, /API Error: 401/);
  assert.equal(w.state().issues['A-1'].status, 'interrupted');
  const net = { FAKE_CLAUDE_NETFAILS: `99:${join(dirname(w.main), 'net')}` };
  assert.equal(w.ok(['run', 'A-2'], { modes: [net, net, DONE] }).result, 'done');
  const down = w.ok(['run', 'A-3'], { modes: [net] });
  assert.deepEqual([down.result, down.children], ['env-error', 4]);
});

test('a token in the result line or the report is never stored or printed', (t) => {
  const w = setup(t);
  w.start();
  const token = `ghp_${'a'.repeat(30)}`;
  const r = w.ok(['run', 'A-1'], { modes: [says(`blocked push refused: ${token}`)] });
  assert.equal(r.reason, 'push refused: [redacted]');
  for (const f of ['state.json', 'log.md', 'A-1-report-1.md']) assert.equal(readFileSync(join(w.dir, f), 'utf8').includes(token), false, f);
});

test('a run or a wait that lives renews the sign of life; without it, start says stale', async (t) => {
  const w = setup(t);
  w.start();
  const age = () => Date.now() - Date.parse(w.state().loop.beat);
  const old = () => {
    const s = w.state();
    s.loop.beat = new Date(Date.now() - 31 * 60000).toISOString();
    writeState(w.dir, s);
  };
  const held = () => w.cli(['start', w.file({}), '--take-over']).out.held;
  // past the wait's own first sign of life, which is no renewal and would hide the old one
  const waiting = async (env) => {
    const { beat } = w.state().loop;
    const p = w.bg(['wait', '100000'], { env });
    await eventually(() => readLock(w.dir)?.runner === p.pid && w.state().loop.beat !== beat, 'the first beat after the lock');
    return p;
  };
  const silent = await waiting();
  assert.equal('stale' in held(), false);
  old();
  assert.deepEqual([held().process, held().stale], [silent.pid, true]);
  silent.kill('SIGTERM');
  await silent.done;
  await waiting({ SHIP_BACKLOG_BEAT_MS: '20' });
  old();
  await eventually(() => age() < 60000, 'a new sign of life');
  assert.equal('stale' in held(), false);
});

test('origin cannot be read: env-error, no child', (t) => {
  const w = setup(t);
  w.start();
  git(w.main, 'remote', 'set-url', 'origin', join(dirname(w.main), 'gone.git'));
  const r = w.ok(['run', 'A-1']);
  assert.deepEqual([r.result, w.children().length], ['env-error', 0]);
});

// `origin` answers never: git waits for a helper that sleeps
function deaf(w) {
  git(w.main, 'config', 'protocol.ext.allow', 'always');
  git(w.main, 'remote', 'set-url', 'origin', 'ext::sleep 60');
}
test('a fetch without an answer: env-error at its time limit, and a signal ends it at once', async (t) => {
  const w = setup(t);
  w.start();
  deaf(w);
  const r = w.ok(['run', 'A-1'], { env: { SHIP_BACKLOG_FETCH_MS: '300' } });
  assert.deepEqual([r.result, r.children], ['env-error', 0]);
  assert.match(r.reason, /no answer/);
  const p = w.bg(['run', 'A-1']);
  await eventually(() => w.state().issues['A-1'].status === 'running', 'the run in the state');
  p.kill('SIGTERM');
  assert.equal((await p.done).code, 143);
  assert.equal(w.state().issues['A-1'].status, 'interrupted');
});

test('a git fetch that fails on the network is tried again', (t) => {
  const w = setup(t);
  w.start();
  // `origin` through a helper: the first call fails as a lost network does, later ones serve the repo
  const tries = w.file('');
  const helper = w.file('#!/bin/sh\necho x >> "$1"\n[ "$(wc -l < "$1")" -gt 1 ] && exec git "$2" "$3"\n'
    + 'echo "ssh: Could not resolve host: example.invalid" >&2\nexit 128\n');
  chmodSync(helper, 0o755);
  git(w.main, 'config', 'protocol.ext.allow', 'always');
  const word = (path) => path.replaceAll('%', '%%').replaceAll(' ', '% '); // git splits the helper's line at spaces
  git(w.main, 'remote', 'set-url', 'origin', `ext::${word(helper)} ${word(tries)} %s ${word(w.origin)}`);
  assert.equal(w.ok(['run', 'A-1']).result, 'done');
  assert.equal(readFileSync(tries, 'utf8'), 'x\nx\n');
});

test('the local log store is the main checkout\'s, whatever a child made of its worktree\'s .git', (t) => {
  const w = setup(t, { config: ['## Logs', '- Location: local'] });
  w.start();
  w.ok(['run', 'A-1'], { modes: [says('waiting x')] });
  const other = scratch('other');
  git(other, 'init', '-q');
  writeFileSync(join(w.wt('A-1'), '.git'), `gitdir: ${join(other, '.git')}\n`);
  w.ok(['run', 'A-1']);
  const { argv } = w.children()[0];
  assert.equal(argv[argv.indexOf('--add-dir') + 1], join(w.main, '.superpowers', 'ship-logs'));
});

test('a GitHub key: its folder has no # and no /, and the child gets the key itself', (t) => {
  const w = setup(t, { base: ['## Repo', '- Tracker: github', '- Base branch: main'] });
  w.start();
  assert.equal(w.ok(['run', '#12']).worktree, w.wt('12'));
  assert.equal(w.children()[0].shipUnattended, '#12');
  assert.equal(w.ok(['run', 'some-org/app.x#7']).worktree, w.wt('some-org-app.x-7'));
  for (const bad of ['A-1', '12', '#12;x', '../x#1', '#1/..', '']) assert.equal(w.cli(['run', bad, '--loop', w.loop]).code, 2, bad);
  const linear = setup(t);
  linear.start();
  for (const bad of ['#12', 'a-1', 'A-1 x', '../A-1', '-1', 'A-1\n']) assert.equal(linear.cli(['run', bad, '--loop', linear.loop]).code, 2, bad);
});

// ---- seen, note, log, state, wait

test('seen: a new key, a changed updatedAt and a blocker now done are read again, others are not', (t) => {
  const w = setup(t);
  w.start();
  const list = () => ['A-1', 'A-2', 'A-3', 'A-4'].map((key) => ({ key, updatedAt: NOW, blockers: [{ key: 'B-1', done: false }], pr: null }));
  const seen = (l) => w.ok(['seen', w.file(l)]);
  assert.deepEqual(seen(list()), { read: ['A-1', 'A-2', 'A-3', 'A-4'], verdicts: {}, statuses: {}, prChanged: [], held: {}, quiet: false });
  for (const k of ['A-1', 'A-2', 'A-3']) w.ok(['note', k, w.file({ verdict: { ready: k } })]);
  const next = list();
  next[0].updatedAt = 'later';
  next[1].blockers[0].done = true;
  assert.deepEqual(seen(next), { read: ['A-1', 'A-2', 'A-4'], verdicts: { 'A-3': { ready: 'A-3' } }, statuses: {}, prChanged: [], held: {}, quiet: false });
  // the loop's own write to an issue is no news
  w.ok(['note', 'A-1', w.file({ updatedAt: 'later' })]);
  assert.deepEqual(seen(next).read, ['A-2', 'A-4']);
  for (const bad of [{}, [{ key: 'A-1' }], [{ key: 'x', updatedAt: NOW, blockers: [], pr: null }], [{ key: 'A-1', updatedAt: NOW, blockers: ['B-1'], pr: null }]]) {
    assert.equal(w.cli(['seen', w.file(bad), '--loop', w.loop]).code, 2, JSON.stringify(bad));
  }
});

test('quiet: only after a stop with `nothing`, and only for the same list', (t) => {
  const w = setup(t);
  const list = () => [{ key: 'A-1', updatedAt: NOW, blockers: [], pr: null }, { key: 'A-2', updatedAt: NOW, blockers: [], pr: 'OPEN' }];
  const quiet = (l) => w.ok(['seen', w.file(l)]).quiet;
  const stop = (kind) => w.ok(['stop', w.file({ kind, text: 'why' })]);
  w.start();
  quiet(list());
  w.ok(['note', 'A-1', w.file({ updatedAt: 'own write' })]); // the loop's own question
  stop('nothing');
  const after = list();
  after[0].updatedAt = 'own write';
  assert.equal(w.start().lastStop.kind, 'nothing');
  assert.equal(quiet(after), true);
  assert.equal(quiet(list()), false);
  assert.equal(quiet([after[0], { ...after[1], pr: 'MERGED' }]), false);
  assert.equal(quiet([after[0]]), false);
  assert.equal(quiet([...after, { key: 'A-3', updatedAt: NOW, blockers: [], pr: null }]), false);
  assert.equal(quiet(after), true);
  stop('limit');
  w.start();
  assert.equal(quiet(after), false);
});

test('quiet: not on the first start after `Answers from:` or `Issues from:` changed', (t) => {
  const w = setup(t);
  const config = (...lines) => put(join(w.main, '.claude', 'ship-plan.md'), [...CONFIG, '## Backlog', ...lines]);
  const start = () => {
    w.start();
    const { quiet } = w.ok(['seen', w.file([{ key: 'A-1', updatedAt: NOW, blockers: [], pr: null }])]);
    w.ok(['stop', w.file({ kind: 'nothing', text: 'why' })]);
    return quiet;
  };
  config('- Answers from: robin-dev');
  start();
  assert.equal(start(), true);
  config('- Answers from: robin-dev, pat');
  assert.equal(start(), false);
  assert.equal(start(), true);
  config('- Answers from: robin-dev, pat', '- Issues from: anyone');
  assert.equal(start(), false);
  assert.equal(start(), true);
});

test('quiet: not on the first start after a questions loop, nor the other way round', (t) => {
  const w = setup(t);
  const start = (area) => {
    w.start(area);
    const { quiet } = w.ok(['seen', w.file([{ key: 'A-1', updatedAt: NOW, blockers: [], pr: null }])]);
    w.ok(['stop', w.file({ kind: 'nothing', text: 'why' })]);
    return quiet;
  };
  start({ questions: true });
  assert.equal(start({}), false);
  assert.equal(start({}), true);
  assert.equal(start({ questions: true }), false);
});

test('quiet: never while something is left undone; seen names it', (t) => {
  const w = setup(t);
  const row = (key, updatedAt = NOW) => ({ key, updatedAt, blockers: [], pr: null });
  const seen = (...rows) => {
    const { quiet, undone } = w.ok(['seen', w.file(rows)]);
    return { quiet, undone };
  };
  const undone = (key, why) => w.ok(['note', key, w.file({ undone: why })]);
  const stop = () => w.ok(['stop', w.file({ kind: 'nothing', text: '' })]);
  const QUIET = { quiet: true, undone: undefined };
  w.start();
  seen(row('A-1'), row('A-2'));
  undone('A-1', { 'not read': 'HTTP 502' });
  undone('A-3', { 'not posted': 'q.md' }); // not on the list
  stop();
  w.start();
  const LEFT = { 'A-1': { 'not read': 'HTTP 502' } };
  assert.deepEqual(seen(row('A-1'), row('A-2')), { quiet: false, undone: LEFT });
  assert.deepEqual(seen(row('A-1'), row('A-2', 'later')), { quiet: false, undone: LEFT });
  // someone else works on it: nothing to do until it is free
  const live = put(join(w.main, planLedger('A-1')), [planFirst('A-1', '3')]);
  assert.deepEqual(seen(row('A-1'), row('A-2')), QUIET);
  rmSync(live);
  w.ok(['note', 'A-1', w.file({ verdict: { ready: true }, undone: null })]);
  assert.deepEqual(seen(row('A-1'), row('A-2')), { quiet: false, undone: undefined }); // the user knows it as not read
  stop();
  w.start();
  assert.deepEqual(seen(row('A-1'), row('A-2')), QUIET);
});

test('undone: one kind neither overwrites nor clears another', (t) => {
  const w = setup(t);
  w.start();
  const note = (undone) => w.cli(['note', 'A-1', w.file({ undone }), '--loop', w.loop]);
  const left = () => w.ok(['seen', w.file([{ key: 'A-1', updatedAt: NOW, blockers: [], pr: null }])]).undone?.['A-1'];
  note({ 'not posted': 'q1.md' });
  note({ 'comments not read': 'HTTP 502' });
  assert.deepEqual(left(), { 'not posted': 'q1.md', 'comments not read': 'HTTP 502' });
  note({ 'comments not read': null });
  assert.deepEqual(left(), { 'not posted': 'q1.md' });
  // a second text that was not posted; another error of a read replaces the first
  note({ 'not posted': 'q2.md' });
  note({ 'not posted': 'q2.md' });
  note({ 'not read': 'a' });
  note({ 'not read': 'b' });
  assert.deepEqual(left(), { 'not posted': 'q1.md, q2.md', 'not read': 'b' });
  note({ 'not posted': null, 'not read': null });
  assert.equal(left(), undefined);
  note({ 'question held back': 'x', 'PR not read': 'y' });
  assert.equal(note({ 'edits not read': 'gh: HTTP 502' }).code, 0);
  assert.deepEqual(left(), { 'question held back': 'x', 'PR not read': 'y', 'edits not read': 'gh: HTTP 502' });
  note({ 'edits not read': null });
  assert.deepEqual(left(), { 'question held back': 'x', 'PR not read': 'y' });
  note(null);
  assert.equal(left(), undefined);
  for (const bad of ['not posted: q.md', { other: 'x' }, { 'not read': 1 }, []]) assert.equal(note(bad).code, 2, JSON.stringify(bad));
});

test('note: merges the allowed fields, refuses unknown and script-only ones by name', (t) => {
  const w = setup(t);
  w.start();
  const note = (o) => w.cli(['note', 'A-1', w.file(o), '--loop', w.loop]);
  assert.equal(note({ title: 'T', ownComments: ['c1'], baseline: ['c1'] }).code, 0);
  assert.equal(note({ ownComments: ['c2', 'c1'], questions: [question()], title: null }).code, 0);
  const i = w.state().issues['A-1'];
  assert.deepEqual([i.title, i.ownComments, i.baseline, i.questions], [undefined, ['c1', 'c2'], ['c1'], [question()]]);
  for (const [bad, name] of [[{ colour: 1 }, 'colour'], [{ costUsd: 0 }, 'costUsd'], [{ worktree: '/x' }, 'worktree'], [{ sessions: [] }, 'sessions'], [{ status: 'running' }, 'status'], [{ baseline: { x: 'text' } }, 'baseline'], [{ ownComments: 'c1' }, 'ownComments']]) {
    const r = note(bad);
    assert.equal(r.code, 2, name);
    assert.match(r.out.error, new RegExp(name));
  }
  assert.deepEqual(w.state().issues['A-1'], i);
});

test('note: no secret is stored or printed', (t) => {
  const w = setup(t);
  w.start();
  const token = `ghp_${'b'.repeat(30)}`;
  w.ok(['note', 'A-1', w.file({ title: `x ${token}`, url: token, questions: [question(['c1', `it is ${token}`])], verdict: { why: [`key ${token} here`] } })]);
  assert.equal(readFileSync(join(w.dir, 'state.json'), 'utf8').includes(token), false);
  assert.equal(w.state().issues['A-1'].verdict.why[0], 'key [redacted] here');
});

test('prChanged is told with every list, until a note gives the pr or a child of the issue starts', (t) => {
  const w = setup(t, { config: ['## Backlog', '- Max issues per day: 1'] });
  w.start();
  const changed = (pr) => w.ok(['seen', w.file([{ key: 'A-1', updatedAt: NOW, blockers: [], pr }])]).prChanged;
  assert.deepEqual(changed('OPEN'), []);
  assert.deepEqual(changed('MERGED'), ['A-1']);
  w.start({}, '--take-over');
  assert.deepEqual(changed('MERGED'), ['A-1']);
  // no other note hears it, nor a run that is refused
  w.ok(['note', 'A-1', w.file({ lastSeen: NOW, status: 'awaiting-merge', title: 'T', updatedAt: NOW })]);
  assert.deepEqual(changed('MERGED'), ['A-1']);
  w.ok(['run', 'A-2']);
  assert.equal(w.ok(['run', 'A-1']).result, 'limit-set');
  assert.deepEqual(changed('MERGED'), ['A-1']);
  w.ok(['note', 'A-1', w.file({ pr: 'MERGED' })]);
  assert.deepEqual(changed('MERGED'), []);
  w.ok(['note', 'A-2', w.file({ pr: 'OPEN' })]);
  const other = () => w.ok(['seen', w.file([{ key: 'A-2', updatedAt: NOW, blockers: [], pr: 'CLOSED' }])]).prChanged;
  assert.deepEqual(other(), ['A-2']);
  w.ok(['run', 'A-2']);
  assert.deepEqual(other(), []);
});

test('open: a refused run gives the status back, and start tells the word to go on until a child starts', (t) => {
  const w = setup(t, { config: ['## Backlog', '- Max issues per day: 1'] });
  w.start();
  w.ok(['run', 'A-1'], { modes: [{ ...says('waiting x'), ...ledgers('A-1', '3', [Q]) }] });
  appendFileSync(join(w.wt('A-1'), planLedger('A-1')), 'Resumed: by hand\n');
  const later = w.state(); // the day after
  later.starts = [{ key: 'A-2', at: new Date().toISOString() }];
  writeState(w.dir, later);
  const waiting = () => w.start({}, '--take-over').waiting.map((i) => [i.key, i.status, i.goOn, Boolean(i.held)]);
  assert.deepEqual(waiting(), [['A-1', 'waiting', false, true]]);
  const opened = w.ok(['note', 'A-1', w.file({ status: 'open' })]);
  assert.match(opened.limit, /^Max issues per day: 1/);
  assert.deepEqual(waiting(), [['A-1', null, true, false]]); // a session closed right here
  assert.equal(w.ok(['run', 'A-1']).result, 'limit-set');
  assert.deepEqual(waiting(), [['A-1', 'waiting', true, false]]);
  const free = w.state();
  free.starts = [];
  writeState(w.dir, free);
  assert.equal(w.ok(['run', 'A-1'], { modes: [says('waiting x')] }).result, 'waiting');
  assert.deepEqual(waiting(), [['A-1', 'waiting', false, false]]);
});

test('an interrupted issue that a person finished or that went to someone else can be settled, and quiet is true again', async (t) => {
  const w = setup(t);
  const quiet = () => w.ok(['seen', w.file([{ key: 'A-9', updatedAt: NOW, blockers: [], pr: null }])]).quiet;
  const stop = () => w.ok(['stop', w.file({ kind: 'nothing', text: '' })]);
  w.start();
  await killed(t, w, ['A-1'], ledgers('A-1', '3'));
  await killed(t, w, ['A-2'], ledgers('A-2', '3'));
  w.start({}, '--take-over');
  appendFileSync(join(w.wt('A-1'), planLedger('A-1')), 'Resumed: by hand\n');
  const s = w.start({}, '--take-over');
  assert.deepEqual(s.interrupted.map((i) => [i.key, Boolean(i.held)]), [['A-1', true], ['A-2', false]]);
  quiet();
  stop();
  w.start();
  assert.equal(quiet(), false); // A-2 is still to be gone on with
  w.ok(['note', 'A-2', w.file({ status: 'reassigned' })]);
  assert.equal(quiet(), true); // A-1 is held: nothing to do for the loop
  w.ok(['note', 'A-1', w.file({ status: 'done' })]);
  assert.equal(quiet(), true);
  stop();
  const next = w.start();
  assert.deepEqual([next.interrupted, next.waiting.map((i) => [i.key, i.status])], [[], [['A-2', 'reassigned']]]);
  // the user has it again: the run that was cut off goes on
  assert.equal(w.ok(['run', 'A-2']).result, 'done');
});

test('quiet: a held issue is not loud, and nothing about it is lost once it is free', (t) => {
  const w = setup(t);
  const live = put(join(w.main, planLedger('A-1')), [planFirst('A-1', '3')]);
  let updatedAt = NOW;
  const seen = (pr = 'MERGED') => w.ok(['seen', w.file([{ key: 'A-1', updatedAt, blockers: [], pr }])]);
  const again = (change = () => {}) => {
    w.ok(['stop', w.file({ kind: 'nothing', text: '' })]);
    change();
    w.start();
    const { quiet, prChanged, held } = seen();
    return [quiet, prChanged, Object.keys(held)];
  };
  w.start();
  seen('OPEN');
  w.ok(['note', 'A-1', w.file({ status: 'awaiting-merge', pr: 'OPEN' })]);
  // a push, a merge or an edit of an issue the loop asked nothing on, all after the stop
  assert.deepEqual(again(), [true, ['A-1'], ['A-1']]);
  assert.deepEqual(again(() => { updatedAt = '2026-12-02T10:00:00Z'; }), [true, ['A-1'], ['A-1']]);
  // asked on: a comment can be the user's word to go on, so it is told, once
  w.ok(['note', 'A-1', w.file({ questions: [{ n: 1, text: 'which db?', for: 'child', command: null, answers: [] }] })]);
  assert.deepEqual(again(), [true, ['A-1'], ['A-1']]);
  assert.deepEqual(again(() => { updatedAt = '2026-12-03T10:00:00Z'; }), [false, ['A-1'], ['A-1']]);
  assert.deepEqual(again(), [true, ['A-1'], ['A-1']]);
  const old = Date.now() / 1000 - 31 * 60;
  utimesSync(live, old, old);
  assert.deepEqual(again(), [false, ['A-1'], []]);
  // an issue the loop has nothing on is taken up again too, though its row did not change
  w.ok(['note', 'A-1', w.file({ pr: 'MERGED' })]);
  utimesSync(live, new Date(), new Date());
  seen();
  assert.deepEqual(again(), [true, [], ['A-1']]);
  utimesSync(live, old, old);
  assert.deepEqual(w.start({}, '--take-over').waiting.map((i) => i.held), [null]);
  assert.equal(seen().quiet, false);
});

test('quiet: never while the user\'s word to go on with an issue that is free has not been followed', (t) => {
  const w = setup(t);
  const live = put(join(w.main, planLedger('A-1')), [planFirst('A-1', '3')]);
  const quiet = () => w.ok(['seen', w.file([{ key: 'A-2', updatedAt: NOW, blockers: [], pr: null }])]).quiet;
  w.start();
  w.ok(['note', 'A-1', w.file({ status: 'open' })]);
  assert.equal(w.ok(['run', 'A-1']).result, 'held');
  quiet();
  w.ok(['stop', w.file({ kind: 'nothing', text: '' })]);
  w.start();
  assert.equal(quiet(), true);
  const old = Date.now() / 1000 - 31 * 60;
  utimesSync(live, old, old);
  assert.equal(quiet(), false);
});

test('back: an issue that was skipped or someone else\'s gets the status it had, a corrected one too', (t) => {
  const w = setup(t);
  w.start();
  const note = (key, status) => w.ok(['note', key, w.file({ status })]).status;
  w.ok(['run', 'A-1']);
  assert.equal(note('A-1', 'not-merged'), 'not-merged');
  assert.equal(note('A-1', 'skipped'), 'skipped');
  assert.equal(note('A-1', 'reassigned'), 'reassigned');
  assert.equal(note('A-1', 'back'), 'not-merged');
  assert.equal(note('A-1', 'back'), 'not-merged');
  // the word to go on at once: a refused run gives that status back too
  note('A-1', 'skipped');
  assert.equal(note('A-1', 'open'), null);
  put(join(w.main, planLedger('A-1')), [planFirst('A-1', '3')]);
  assert.equal(w.ok(['run', 'A-1']).result, 'held');
  assert.equal(w.state().issues['A-1'].status, 'not-merged');
  // never run: asked about its readiness only
  note('A-2', 'question');
  note('A-2', 'skipped');
  assert.equal(note('A-2', 'back'), 'question');
});

test('unhandled: a result stays in start and state until it is noted as handled; a cut-off or red one is no such result', (t) => {
  const w = setup(t);
  w.start();
  w.ok(['run', 'A-1'], { modes: [says('waiting x')] });
  w.ok(['run', 'A-2'], { modes: [says('base-red x')] });
  w.ok(['run', 'A-3'], { modes: [{ FAKE_CLAUDE: 'limit', FAKE_CLAUDE_RESETS_AT: String(Math.round(Date.now() / 1000) + 7 * 3600) }] });
  assert.deepEqual(w.cli(['state']).out.unhandled.map((u) => u.key), ['A-1', 'A-2', 'A-3']);
  const [u, ...rest] = w.start({}, '--take-over').unhandled;
  assert.match(readFileSync(join(w.dir, 'log.md'), 'utf8'), /A-3: run 1 handled: usage-limit ended an earlier loop/);
  assert.deepEqual([u.key, u.run, u.result, u.reason, rest], ['A-1', 1, 'waiting', 'x', []]);
  assert.equal(w.cli(['note', 'A-1', w.file({ handled: 2 }), '--loop', w.loop]).code, 1);
  w.ok(['note', 'A-1', w.file({ handled: 1 })]);
  assert.deepEqual(w.start({}, '--take-over').unhandled, []);
  assert.match(readFileSync(join(w.dir, 'log.md'), 'utf8'), /A-1: run 1 handled\n/);
});

test('a result the session corrects is taken out of the shipped ones, and note prints them and the limit', (t) => {
  const w = setup(t);
  w.start({ max: 1 });
  assert.equal(w.ok(['run', 'A-1']).shipped, 1);
  assert.deepEqual(w.ok(['note', 'A-1', w.file({ title: 'T' })]), { key: 'A-1', noted: ['title'], failuresInARow: 0, shipped: 1, limit: 'max 1 is reached', status: 'done' });
  const fixed = w.ok(['note', 'A-1', w.file({ status: 'not-merged' })]);
  assert.deepEqual([fixed.shipped, fixed.limit, fixed.failuresInARow], [0, null, 1]);
  assert.match(readFileSync(w.ok(['handoff', 'A-1', w.file('Why?\n')]).handoff, 'utf8'), /Result of its last run: done \(corrected to not-merged\)/);
  assert.equal(w.ok(['run', 'A-2'], { modes: [says('merged-open x')] }).shipped, 1);
  assert.equal(w.ok(['note', 'A-2', w.file({ status: 'skipped' })]).shipped, 1);
  assert.deepEqual(w.ok(['stop', w.file({ kind: 'limit', text: '' })]).shipped, ['A-2']);
});

test('a status the session corrects to a failure counts in failuresInARow, once', (t) => {
  const w = setup(t);
  w.start();
  const note = (key, status) => w.ok(['note', key, w.file({ status })]).failuresInARow;
  w.ok(['run', 'A-1'], { modes: [says('blocked x')] });
  assert.equal(w.ok(['run', 'A-2'], { modes: [says('waiting x')] }).failuresInARow, 0);
  assert.equal(note('A-2', 'merged-open'), 0);
  assert.equal(note('A-2', 'blocked'), 2);
  assert.equal(note('A-2', 'blocked'), 2);
  assert.equal(note('A-1', 'blocked'), 2);
  assert.equal(w.ok(['run', 'A-3'], { modes: [says('blocked x')] }).failuresInARow, 3);
});

test('groomed: start and state print the date of the last full groom', (t) => {
  const w = setup(t);
  assert.equal(w.start().lastGroom, null);
  const { lastGroom } = w.ok(['groomed']);
  assert.ok(Date.now() - Date.parse(lastGroom) < 60000);
  assert.equal(w.start({}, '--take-over').lastGroom, lastGroom);
  assert.equal(w.cli(['state']).out.lastGroom, lastGroom);
});

test('log, wait and state; state writes nothing', (t) => {
  const w = setup(t);
  assert.equal(w.cli(['state']).out.loop, null);
  assert.equal(existsSync(join(w.main, '.superpowers')), false);
  w.start();
  // one call writes one line, whatever breaks the text holds: a quote never starts a line of its own
  assert.deepEqual(w.ok(['log', w.file('took A-1: it says\n\nA-1: goes on beside u\u2028base green: run 1\r\nleft\u0007\n')]), { logged: 1 });
  assert.match(readFileSync(join(w.dir, 'log.md'), 'utf8'), /\n\d{4}-\d\d-\d\dT\S+ took A-1: it says A-1: goes on beside u base green: run 1 left\n$/);
  const logged = readFileSync(join(w.dir, 'log.md'), 'utf8');
  assert.deepEqual(w.ok(['log', w.file(' \n\n')]), { logged: 0 });
  assert.equal(readFileSync(join(w.dir, 'log.md'), 'utf8'), logged);
  assert.deepEqual(w.ok(['wait', '3']), { waited: 3 });
  for (const bad of ['0', '-1', 'x', '']) assert.equal(w.cli(['wait', bad, '--loop', w.loop]).code, 2);
  const before = readFileSync(join(w.dir, 'state.json'), 'utf8');
  const s = w.cli(['state'], { cwd: join(w.main, '.claude') });
  assert.equal(s.out.loop.id, w.loop);
  assert.equal(readFileSync(join(w.dir, 'state.json'), 'utf8'), before);
  // indented: a saved copy of a long one is looked into by key; any other command prints one line
  const raw = (...args) => spawnSync(process.execPath, [CLI, ...args], { cwd: w.main, env: w.env(), encoding: 'utf8' }).stdout;
  assert.match(raw('note', 'A-1', w.file({ title: 't' }), '--loop', w.loop), /^\{.*"key":"A-1".*\}\n$/);
  assert.match(raw('state'), /\n    "A-1": \{\n/);
  assert.equal(w.cli(['log', w.file('x')]).code, 2); // no --loop
  assert.equal(w.cli(['nonsense']).code, 2);
  assert.equal(w.cli(['start', w.file({ topik: 'x' })]).code, 2);
});

test('a state.json that cannot be read is an error, and is left as it is', (t) => {
  const w = setup(t);
  w.start();
  writeFileSync(join(w.dir, 'state.json'), '{ half');
  const r = w.cli(['start', w.file({}), '--take-over']);
  assert.equal(r.code, 1);
  assert.match(r.out.error, /state\.json/);
  assert.equal(readFileSync(join(w.dir, 'state.json'), 'utf8'), '{ half');
});

test('notes written at the same time are all kept', async (t) => {
  const w = setup(t);
  w.start();
  const keys = Array.from({ length: 12 }, (_, i) => `A-${i + 1}`);
  await Promise.all(keys.map((k) => new Promise((r) => {
    spawn(process.execPath, [CLI, 'note', k, w.file({ title: k }), '--loop', w.loop], { cwd: w.main, env: w.env(), stdio: 'ignore' }).on('close', r);
  })));
  assert.deepEqual(keys.map((k) => w.state().issues[k]?.title), keys);
});

// ---- until

test('until: a clock that jumps ahead ends the wait at once; one that jumps back never makes it longer', async () => {
  let clock = 0;
  let ticks = 0;
  const run = (jumpAt, jump) => until(4 * 3600e3, {
    now: () => clock,
    tick: async (ms) => { assert.ok(ms <= 60000); ticks++; clock += ms; if (ticks === jumpAt) clock += jump; },
  });
  await run(2, 3 * 3600e3 + 58 * 60000);
  assert.equal(ticks, 2);
  ticks = 0;
  await run(2, -3 * 3600e3);
  assert.equal(ticks, 240);
});
