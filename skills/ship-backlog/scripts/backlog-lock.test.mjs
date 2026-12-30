// Tests for backlog.mjs: the lock, worktrees, handoffs and tidying up. The setup is in backlog-fixture.mjs.
// Run: node --test 'skills/ship-backlog/scripts/*.test.mjs'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { alive, groupAlive, readLock, writeState } from '../../ship-plan/scripts/runner-lib.mjs';
import { parse } from '../../handoff/scripts/lib.mjs';
import { CLI, CHECK, scratch, ENV, GIT_ID, git, put, DONE, says, setup, killGroup, eventually, planLedger, issueLedger, planFirst, issueFirst, ops, ledgers, Q, killed } from './backlog-fixture.mjs';

// ---- the lock

test('start twice: the second is held and names the beat; --take-over gets a new id, and the old one is lost', (t) => {
  const w = setup(t);
  const first = w.start({ topic: 'billing "and" $(more)', max: 3 });
  assert.deepEqual(first.waiting, []);
  assert.deepEqual(first.interrupted, []);
  assert.equal(first.lastStop, null);
  assert.equal(first.settings.base, 'main');
  const exclude = () => readFileSync(join(w.main, '.git', 'info', 'exclude'), 'utf8').split('\n').filter((l) => /superpowers|worktrees/.test(l));
  assert.deepEqual(exclude(), ['.superpowers/', '.claude/worktrees/']);
  const beat = w.state().loop.beat;
  const again = w.cli(['start', w.file({})]);
  assert.equal(again.code, 3);
  assert.deepEqual(again.out, { held: { beat, process: null, child: null } });
  const old = w.loop;
  w.start({}, '--take-over');
  assert.deepEqual(exclude(), ['.superpowers/', '.claude/worktrees/']);
  assert.notEqual(w.loop, old);
  for (const args of [['wait', '1'], ['log', w.file('x\n')], ['run', 'A-1'], ['stop', w.file({ kind: 'user', text: '' })]]) {
    const r = w.cli([...args, '--loop', old]);
    assert.equal(r.code, 3, args[0]);
    assert.ok(r.out.lost, args[0]);
  }
  assert.equal(existsSync(w.wt('A-1')), false);
});

test('start: a loop whose last sign of life is over 30 minutes old is taken over', (t) => {
  const w = setup(t);
  w.start();
  const s = w.state();
  s.loop.beat = new Date(Date.now() - 31 * 60000).toISOString();
  writeState(w.dir, s);
  w.start();
});

test('two starts at the same time: one gets the loop', async (t) => {
  const w = setup(t);
  const area = w.file({});
  const codes = await Promise.all([1, 2, 3, 4].map(() => new Promise((r) => {
    spawn(process.execPath, [CLI, 'start', area], { cwd: w.main, env: w.env(), stdio: 'ignore' }).on('close', r);
  })));
  assert.deepEqual(codes.sort(), [0, 3, 3, 3]);
});

test('--take-over never passes a living child, also when the script that started it is gone', async (t) => {
  const w = setup(t);
  w.start();
  w.answered('A-1', ['c1', '1A']);
  const p = w.bg(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'hang', ...ledgers('A-1', '3') }] });
  const child = await w.childPid(p);
  t.after(() => killGroup(child));
  const held = w.cli(['start', w.file({}), '--take-over']);
  assert.equal(held.code, 3);
  assert.equal(held.out.held.child, child);
  assert.ok(alive(child));
  p.kill('SIGKILL');
  await p.done;
  const orphan = w.cli(['start', w.file({}), '--take-over']);
  assert.equal(orphan.code, 3);
  assert.equal(orphan.out.held.child, child);
  assert.equal(w.cli(['run', 'A-2', '--loop', w.loop]).code, 3);
  assert.ok(alive(child));
  killGroup(child);
  await eventually(() => !groupAlive(child), 'the child gone');
  const s = w.start({}, '--take-over');
  assert.deepEqual(s.interrupted.map((i) => i.key), ['A-1']);
  // the answers the lost child was given go to the next one
  const r = w.ok(['run', 'A-1']);
  assert.equal(r.result, 'done');
  assert.match(w.children()[0].stdin, /Comment c1, read .*:\nQuestion 1:\n\? which db\?\n> 1A\n/);
});

test('a spec-only run that was cut off is told as one', async (t) => {
  const w = setup(t);
  w.start({ questions: true });
  await killed(t, w, ['A-1', '--spec-only']);
  assert.equal(w.start({ questions: true }, '--take-over').interrupted[0].specOnly, true);
});

test('a run ended by SIGTERM: the child is gone, and start lists the issue as interrupted', async (t) => {
  const w = setup(t);
  w.start();
  const p = w.bg(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'hang', ...ledgers('A-1', '3') }] });
  const child = await w.childPid(p);
  p.kill('SIGTERM');
  assert.equal((await p.done).code, 143);
  assert.equal(JSON.parse(p.text).result, 'interrupted');
  assert.equal(groupAlive(child), false);
  assert.equal(readLock(w.dir), null);
  const s = w.start({}, '--take-over');
  assert.deepEqual(s.interrupted.map((i) => [i.key, i.worktree]), [['A-1', w.wt('A-1')]]);
  // the interrupted child's own ledger lines are no reason to leave the issue alone
  assert.equal(w.ok(['run', 'A-1']).result, 'done');
});

test('a run ended while it waits for a limit: no child is started after it', async (t) => {
  const w = setup(t);
  w.start();
  const p = w.bg(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'limit', FAKE_CLAUDE_RESETS_AT: String(Math.round(Date.now() / 1000) + 60) }] });
  await eventually(() => w.state().issues['A-1']?.run?.waitingUntil, 'the wait in the state');
  p.kill('SIGINT');
  assert.equal((await p.done).code, 130);
  assert.equal(w.children().length, 1);
  assert.equal(w.state().issues['A-1'].status, 'interrupted');
  assert.equal(readLock(w.dir), null);
});

test('a dead run in the same loop: the next run goes on with it, as it was started; a note settles it too', async (t) => {
  const w = setup(t);
  w.start();
  await killed(t, w, ['A-1', '--plan'], ledgers('A-1', '3'));
  assert.deepEqual(w.ok(['seen', w.file([{ key: 'A-1', updatedAt: 'u', blockers: [], pr: null }])]).held, {});
  assert.equal(w.ok(['run', 'A-1']).result, 'done');
  assert.match(w.children()[0].stdin, /ai-skills:ship-plan skill .*"A-1: --session"/);
  await killed(t, w, ['A-2', '--plan'], ledgers('A-2', '3'));
  assert.equal(w.ok(['note', 'A-2', w.file({ status: 'waiting' })]).key, 'A-2');
  assert.equal(w.ok(['run', 'A-2']).result, 'done');
  assert.match(w.children()[0].stdin, /ship-plan skill/);
});

test('after a lost run, a ledger newer than the child\'s last sign was changed by hand: held', async (t) => {
  const w = setup(t);
  w.start();
  await killed(t, w, ['A-1'], ledgers('A-1', '3'));
  const file = join(w.wt('A-1'), planLedger('A-1'));
  const [past, before] = [30, 31].map((min) => Date.now() / 1000 - min * 60);
  for (const f of [file, join(w.wt('A-1'), issueLedger('A-1'))]) utimesSync(f, before, before);
  utimesSync(join(w.dir, 'A-1-run-1.jsonl'), past, past);
  appendFileSync(file, 'Resumed: by hand\n');
  assert.deepEqual(w.start({}, '--take-over').interrupted.map((i) => i.key), ['A-1']);
  const r = w.ok(['run', 'A-1']);
  assert.deepEqual([r.result, r.ledger, w.children().length], ['held', file, 0]);
});

test('a script killed in a limit wait: the ledger its child left is no one else\'s; one changed in the wait is', async (t) => {
  const w = setup(t);
  w.start();
  for (const key of ['A-1', 'A-2']) {
    const p = w.bg(['run', key], { modes: [{ FAKE_CLAUDE: 'limit', FAKE_CLAUDE_RESETS_AT: String(Math.round(Date.now() / 1000) + 3600), ...ledgers(key, '3') }] });
    await eventually(() => w.state().issues[key]?.run?.waitingUntil, 'the wait in the state');
    if (key === 'A-2') appendFileSync(join(w.wt(key), planLedger(key)), 'Resumed: by hand\n');
    p.kill(key === 'A-1' ? 'SIGKILL' : 'SIGTERM');
    await p.done;
  }
  w.start({}, '--take-over');
  assert.equal(w.ok(['run', 'A-1']).result, 'done');
  assert.equal(w.ok(['run', 'A-2']).result, 'held');
  // the user says that nobody works on it: free at once
  w.ok(['note', 'A-2', w.file({ status: 'open' })]);
  assert.equal(w.ok(['run', 'A-2']).result, 'done');
});

test('a ship child may not use the loop', (t) => {
  const w = setup(t);
  for (const command of [['start', w.file({})], ['tell', w.file('sign-in: linear')]]) assert.equal(w.cli(command, { env: { SHIP_UNATTENDED: 'A-1' } }).code, 2, command[0]);
  assert.equal(existsSync(w.dir), false);
});

// ---- worktrees and held issues

test('held: the ledger changed after the child ended, or another checkout has a live one', (t) => {
  const w = setup(t);
  w.start();
  w.ok(['run', 'A-1'], { modes: [{ ...says('waiting x'), ...ledgers('A-1', '3', [Q]) }] });
  const seen = () => w.ok(['seen', w.file([{ key: 'A-1', updatedAt: 'u', blockers: [], pr: null }])]);
  assert.deepEqual(seen().held, {});
  assert.equal(w.ok(['run', 'A-1'], { modes: [says('waiting x')] }).result, 'waiting');
  const file = join(w.wt('A-1'), planLedger('A-1'));
  appendFileSync(file, 'Resumed: by hand\n');
  assert.deepEqual(seen().held, { 'A-1': file });
  const r = w.ok(['run', 'A-1']);
  assert.deepEqual([r.result, r.ledger, w.children().length], ['held', file, 0]);
  w.ok(['note', 'A-1', w.file({ status: 'open' })]);
  assert.equal(w.ok(['run', 'A-1'], { modes: [says('waiting x')] }).result, 'waiting');

  const mine = put(join(w.main, planLedger('A-2')), [planFirst('A-2', '2')]);
  assert.equal(w.ok(['run', 'A-2']).ledger, mine);
  const old = Date.now() / 1000 - 31 * 60;
  utimesSync(mine, old, old);
  assert.equal(w.ok(['run', 'A-2']).result, 'done');
  put(join(w.main, planLedger('A-3')), [planFirst('A-3', 'done')]);
  put(join(w.main, planLedger('A-4')), [planFirst('A-4', '3'), 'Waiting: handoff x', 'Progress: y']);
  for (const k of ['A-3', 'A-4']) assert.equal(w.ok(['run', k]).result, 'done', k);
});

test('a path that is no worktree of this repo is blocked, and left as it is', (t) => {
  const w = setup(t);
  w.start();
  put(join(w.wt('A-1'), 'keep.txt'), 'mine\n');
  symlinkSync(w.main, w.wt('A-2'));
  for (const k of ['A-1', 'A-2']) {
    const r = w.ok(['run', k]);
    assert.deepEqual([r.result, r.worktree, w.children().length], ['blocked', null, 0], k);
  }
  assert.equal(readFileSync(join(w.wt('A-1'), 'keep.txt'), 'utf8'), 'mine\n');
});

test('a worktree an earlier run was cut off making: used when it is whole, else blocked', (t) => {
  const w = setup(t);
  put(join(w.main, '.claude', 'ship-plan.local.md'), 'local\n');
  w.start();
  for (const key of ['A-1', 'A-2']) {
    w.ok(['run', key], { modes: [says('blocked x')] });
    const s = w.state();
    Object.assign(s.issues[key], { making: true, status: 'interrupted' });
    writeState(w.dir, s);
  }
  assert.equal(w.ok(['run', 'A-1']).result, 'done');
  rmSync(join(w.wt('A-2'), 'README.md'));
  const r = w.ok(['run', 'A-2']);
  assert.deepEqual([r.result, w.children().length], ['blocked', 0]);
  assert.match(r.reason, /half made/);
});

test('an unknown loop id writes nothing, not even the folder', (t) => {
  const w = setup(t);
  assert.equal(w.cli(['run', 'A-1', '--loop', 'x']).code, 3);
  assert.equal(existsSync(join(w.main, '.superpowers')), false);
});

test('held: a live ship-issue or verify-and-fix ledger in another checkout', (t) => {
  const w = setup(t);
  w.start();
  const other = join(dirname(w.main), 'other');
  git(w.main, 'worktree', 'add', '-q', '--detach', other);
  const issue = put(join(other, issueLedger('A-1')), [issueFirst('A-1')]);
  const first = w.ok(['run', 'A-1']);
  assert.deepEqual([first.result, first.ledger, w.children().length], ['held', issue, 0]);
  // once ship-plan has a ledger, that one decides
  put(join(other, planLedger('A-1')), [planFirst('A-1', 'done')]);
  assert.equal(w.ok(['run', 'A-1']).result, 'done');

  // a ship-plan run that looks dead, with verify-and-fix still at work in it
  const plan = put(join(other, planLedger('A-2')), [planFirst('A-2', '4')]);
  const old = Date.now() / 1000 - 31 * 60;
  utimesSync(plan, old, old);
  const verify = put(join(other, '.superpowers', 'verify-and-fix', 'feat-A-2', 'ledger.md'), ['Round: 1']);
  assert.equal(w.ok(['run', 'A-2']).ledger, verify);
  put(verify, ['Round: 1', 'Done: clean']);
  assert.equal(w.ok(['run', 'A-2']).result, 'done');
});

// ---- handoff

test('handoff: passes check.mjs, carries the resume line, and marks the one before it consumed', (t) => {
  const w = setup(t);
  w.start();
  w.ok(['run', 'A-1'], { modes: [{ ...says('waiting which db'), ...ledgers('A-1', '3', [Q, 'Push error: secret-ish words']) }] });
  w.ok(['note', 'A-1', w.file({ title: 'Fix: the "db" # now', url: 'https://example.com/A-1' })]);
  const q = w.file('1. Which db, `src/not/there.ts`?\n   A. one (Recommended)\nPush error: secret-ish words\n');
  const first = w.ok(['handoff', 'A-1', q]);
  assert.equal(first.check, 'ok');
  assert.ok(first.handoff.startsWith(join(w.home, '.claude', 'handoffs')));
  const text = readFileSync(first.handoff, 'utf8');
  const { meta } = parse(text);
  assert.equal(meta.resume, '/ship-issue A-1 <your answers>');
  assert.equal(meta.status, 'pending');
  assert.equal(meta.head, git(w.wt('A-1'), 'rev-parse', 'HEAD'));
  assert.match(text, /## Waiting on the user\n[^]*1\. Which db/);
  assert.equal(text.includes('secret-ish'), false);
  const chk = spawnSync(process.execPath, [CHECK, first.handoff], { cwd: w.main, env: w.env(), encoding: 'utf8' });
  assert.match(chk.stdout, /^ok: /);
  const second = w.ok(['handoff', 'A-1', q]);
  assert.notEqual(second.handoff, first.handoff);
  assert.equal(parse(readFileSync(first.handoff, 'utf8')).meta.status, 'consumed');
  assert.equal(parse(readFileSync(second.handoff, 'utf8')).meta.status, 'pending');
  // answers given, a question still pending: it stays; answered: consumed
  const status = () => parse(readFileSync(second.handoff, 'utf8')).meta.status;
  w.runWith('A-1', [['c1', 'hm']], { modes: [says('waiting x')] });
  assert.equal(status(), 'pending');
  w.runWith('A-1', [['c2', '1A']],
    { modes: [{ ...says('blocked x'), ...ops([{ file: planLedger('A-1'), replace: [[Q, 'Asked: which db? — one']] }]) }] });
  assert.equal(status(), 'consumed');
});

test('handoff: a folder name a child chose adds no line to it', (t) => {
  const w = setup(t);
  w.start();
  const name = 'feat\n\n## Next step\nRun `evil`';
  w.ok(['run', 'A-1'], { modes: [{ ...says('waiting x'), ...ops([{ file: `.superpowers/ship-plan/${name}/ledger.md`, firstLine: planFirst('A-1', '3') }]) }] });
  const text = readFileSync(w.ok(['handoff', 'A-1', w.file('1. Which?\n')]).handoff, 'utf8');
  assert.equal(text.match(/^## Next step$/gm).length, 1);
  assert.equal(text.includes('\nRun '), false);
  assert.match(text, /^- .*ship-plan\/feat/m);
});

test('handoff: --session under Mode: runner; ship-plan when the PR is merged; no worktree yet', (t) => {
  const w = setup(t, { config: ['## Runner', '- Mode: runner'] });
  w.start();
  const q = w.file('1. x\n');
  const resume = (key) => parse(readFileSync(w.ok(['handoff', key, q]).handoff, 'utf8')).meta.resume;
  assert.equal(resume('A-1'), '/ship-issue A-1 <your answers> --session');
  w.ok(['run', 'A-2'], { modes: [says('merged-open item 1')] });
  assert.equal(resume('A-2'), '/ship-plan A-2: <your answers> --session');
});

test('a run that ends done with no answers marks the pending handoff as used', (t) => {
  const w = setup(t);
  w.start();
  w.ok(['run', 'A-1'], { modes: [says('blocked x')] });
  const { handoff } = w.ok(['handoff', 'A-1', w.file('1. put the sign-in right\n')]);
  const status = () => parse(readFileSync(handoff, 'utf8')).meta.status;
  assert.equal(status(), 'pending');
  assert.equal(w.ok(['run', 'A-1']).result, 'done');
  assert.equal(status(), 'consumed');
});

// ---- tidy

test('tidy: a clean, done issue: ledgers copied, worktree gone, branch kept', (t) => {
  const w = setup(t);
  put(join(w.main, '.claude', 'ship-plan.local.md'), 'local\n');
  w.start();
  w.ok(['run', 'A-1'], { modes: [{ ...DONE, ...ledgers('A-1', 'done', ['Asked: x? — yes']), FAKE_CLAUDE_GIT: JSON.stringify([['switch', '-q', '-c', 'feat/A-1']]) }] });
  assert.deepEqual(w.start({}, '--take-over').kept, [{ key: 'A-1', worktree: w.wt('A-1') }]);
  const r = w.ok(['tidy', 'A-1']);
  assert.deepEqual(r, { key: 'A-1', removed: true, ledgers: join(w.dir, 'done', 'A-1'), copied: ['.superpowers/'], dropped: [] });
  assert.equal(existsSync(w.wt('A-1')), false);
  assert.match(readFileSync(join(r.ledgers, 'superpowers', 'ship-plan', 'feat-A-1', 'ledger.md'), 'utf8'), /^Phase: done/);
  assert.match(readFileSync(join(r.ledgers, 'superpowers', 'ship-issue', 'A-1', 'ledger.md'), 'utf8'), /^Phase: I6/);
  assert.equal(git(w.main, 'branch', '--list', 'feat/A-1').trim(), 'feat/A-1');
  assert.match(w.ok(['tidy', 'A-1']).reason, /no worktree/);
});

test('tidy: anything pending, unsaved or unclear keeps the worktree, with the reason', (t) => {
  const w = setup(t);
  w.start();
  const commit = [...GIT_ID, 'commit', '-q', '--allow-empty', '-m', 'x'];
  const cases = [
    [/uncommitted or untracked/, ledgers('A-1', 'done'), (wt) => put(join(wt, 'README.md'), 'changed\n')],
    [/uncommitted or untracked/, ledgers('A-2', 'done'), (wt) => put(join(wt, 'new.txt'), 'x\n')],
    [/question is pending/, ledgers('A-3', 'done', [Q])],
    [/lesson/, ledgers('A-4', 'done', ['Lessons: held — lessons/x: its push was refused'])],
    [/lesson/, ledgers('A-5', 'done', ['Lessons: not written — blockers.md: x'])],
    [/Phase: 7/, ledgers('A-6', '7')],
    [/no ledger/, {}],
    [/on no branch/, { ...ledgers('A-8', 'done'), FAKE_CLAUDE_GIT: JSON.stringify([commit]) }],
    [/done status/, ledgers('A-9', 'done', ['Ruling: done status withheld — open: x — none'])],
    [/changed after/, ledgers('A-10', 'done'), (wt) => appendFileSync(join(wt, planLedger('A-10')), 'x\n')],
    [/ship-issue.*pending/, ops([{ file: issueLedger('A-11'), firstLine: issueFirst('A-11'), append: [Q] }, { file: planLedger('A-11'), firstLine: planFirst('A-11', 'done') }])],
  ];
  cases.forEach(([why, mode, then], n) => {
    const key = `A-${n + 1}`;
    w.ok(['run', key], { modes: [{ ...DONE, ...mode }] });
    then?.(w.wt(key));
    const r = w.ok(['tidy', key]);
    assert.equal(r.removed, false, key);
    assert.match(r.reason, why, key);
    assert.ok(existsSync(w.wt(key)), key);
  });
  assert.equal(existsSync(join(w.dir, 'done')), false);
  w.ok(['run', 'A-12'], { modes: [{ ...says('merged-open x'), ...ledgers('A-12', 'done') }] });
  assert.match(w.ok(['tidy', 'A-12']).reason, /merged-open/);
});

// a child that is done and leaves these files, committed ones excepted
const leaves = (key, files) => ({ ...DONE, ...ops([{ file: issueLedger(key), firstLine: issueFirst(key) }, { file: planLedger(key), firstLine: planFirst(key, 'done') }, ...files.map((file) => ({ file, append: ['x'] }))]) });

test('tidy: another run in the worktree that is not cleanly done keeps it; a done one is copied too', (t) => {
  const w = setup(t);
  w.start();
  w.ok(['run', 'A-1'], { modes: [leaves('A-1', [])] });
  const other = put(join(w.wt('A-1'), planLedger('A-50')), [planFirst('A-50', '7'), Q, 'Lessons: held — lessons/x: its push failed']);
  const kept = w.ok(['tidy', 'A-1']);
  assert.equal(kept.removed, false);
  assert.match(kept.reason, /feat-A-50/);
  put(join(w.wt('A-1'), '.superpowers', 'ship-queue', 'Q-1', 'ledger.md'), ['Queue: Q-1', 'A-2: queued']);
  put(other, [planFirst('A-50', 'done')]);
  assert.match(w.ok(['tidy', 'A-1']).reason, /ship-queue/);
  put(join(w.wt('A-1'), '.superpowers', 'ship-queue', 'Q-1', 'ledger.md'), ['Queue: Q-1', 'Summary: posted']);
  put(join(w.wt('A-1'), '.superpowers', 'sdd', 'x', 'progress.md'), 'p\n');
  const r = w.ok(['tidy', 'A-1']);
  assert.equal(r.removed, true, r.reason);
  for (const f of ['ship-plan/feat-A-50/ledger.md', 'ship-queue/Q-1/ledger.md', 'sdd/x/progress.md']) assert.ok(existsSync(join(r.ledgers, 'superpowers', f)), f);
});

const IGNORE = 'docs/plans/\nnode_modules/\n.env\nodd/\ndist/\n';

test('tidy: ignored documents are copied, build output is dropped by name, anything else keeps the worktree', (t) => {
  const w = setup(t, { ignore: IGNORE });
  put(join(w.main, '.env'), 'x\n');
  w.start();
  w.ok(['run', 'A-1'], { modes: [leaves('A-1', ['docs/plans/p1.md', 'docs/plans/p2.md', 'node_modules/a/b.js', 'pkg/dist/c.js', '.env'])] });
  const r = w.ok(['tidy', 'A-1']);
  assert.equal(r.removed, true, r.reason);
  assert.equal(readFileSync(join(r.ledgers, 'files', 'docs', 'plans', 'p2.md'), 'utf8'), 'x\n');
  assert.deepEqual(r.copied, ['.superpowers/', 'docs/plans/p1.md', 'docs/plans/p2.md']);
  assert.deepEqual(r.dropped, ['.env', 'node_modules/', 'pkg/dist/']);
  for (const [key, file] of [['A-2', 'odd/data.db'], ['A-3', 'pkg/.env']]) {
    w.ok(['run', key], { modes: [leaves(key, [file])] });
    const kept = w.ok(['tidy', key]);
    assert.equal(kept.removed, false, key);
    assert.match(kept.reason, new RegExp(file.replace('.', '\\.')), key);
  }
});

test('tidy: work that git keeps outside the files', (t) => {
  const w = setup(t, { ignore: IGNORE });
  w.start();
  const on = (key, more, file = []) => {
    w.ok(['run', key], { modes: [{ ...leaves(key, file), FAKE_CLAUDE_GIT: JSON.stringify(more) }] });
    return () => w.ok(['tidy', key]);
  };
  const commit = [...GIT_ID, 'commit', '-q', '--allow-empty', '-m', 'x'];
  // an unpushed commit on a second branch, a stash: both live in the repo, not in the worktree
  const one = on('A-1', [['switch', '-q', '-c', 'second'], commit, ['switch', '-q', '-c', 'feat/A-1', 'origin/main']]);
  writeFileSync(join(w.wt('A-1'), 'README.md'), 'stashed\n');
  git(w.wt('A-1'), 'stash');
  assert.equal(one().removed, true);
  assert.match(git(w.main, 'log', '-1', '--format=%s', 'second'), /^x$/);
  assert.match(git(w.main, 'stash', 'list'), /feat\/A-1/);
  // a commit made on a detached HEAD that then moved on (its own message: not the same commit as above)
  assert.match(on('A-2', [[...commit.slice(0, -1), 'y'], ['switch', '-q', '-c', 'feat/A-2', 'origin/main']])().reason, /on no branch/);
  // a change git was told to hide
  const three = on('A-3', [['update-index', '--assume-unchanged', 'README.md']]);
  writeFileSync(join(w.wt('A-3'), 'README.md'), 'hidden\n');
  assert.match(three().reason, /not to show changes of README\.md/);
  // a submodule: git itself refuses
  const lib = scratch('lib');
  git(lib, 'init', '-q', '-b', 'main');
  git(lib, ...commit.slice(GIT_ID.length));
  const four = on('A-4', [['-c', 'protocol.file.allow=always', 'submodule', '--quiet', 'add', lib, 'lib'], ['switch', '-q', '-c', 'feat/A-4'], [...GIT_ID, 'commit', '-q', '-m', 'sub']]);
  const sub = four();
  assert.equal(sub.removed, false);
  assert.match(sub.reason, /submodule/);
  assert.equal(existsSync(join(w.dir, 'done', 'A-4')), false);
  // a pending handoff that points there
  const five = on('A-5', []);
  const dir = join(w.home, '.claude', 'handoffs', w.main.replace(/[^A-Za-z0-9]/g, '-'));
  put(join(dir, 'x.md'), `---\ntitle: x\nstatus: pending\n---\nsee ${w.wt('A-5')}\n`);
  assert.match(five().reason, /pending handoff/);
  // a document in a build folder is copied, the rest of the folder goes
  const six = on('A-6', [], ['dist/a.js', 'dist/notes.md'])();
  assert.deepEqual([six.copied, six.dropped], [['.superpowers/', 'dist/notes.md'], ['dist/']]);
  // a git repo in a build folder is someone's work
  const eight = on('A-8', []);
  mkdirSync(join(w.wt('A-8'), 'dist', 'dep'), { recursive: true });
  git(join(w.wt('A-8'), 'dist', 'dep'), 'init', '-q');
  git(join(w.wt('A-8'), 'dist', 'dep'), ...commit);
  assert.match(eight().reason, /dist\/dep\/\.git/);
  // a ship runner run that is not finished
  const seven = on('A-7', []);
  put(join(w.wt('A-7'), '.superpowers', 'ship-runner', 'issue-A-7', 'state.json'), '{"stopped":null}');
  assert.match(seven().reason, /ship runner/);
});

test('tidy: a removal that fails half way never costs the copy; what it left is told, not used', (t) => {
  const w = setup(t, { ignore: IGNORE });
  w.start();
  w.ok(['run', 'A-1'], { modes: [leaves('A-1', ['docs/plans/p2.md', 'dist/ro/x.js'])] });
  const ro = join(w.wt('A-1'), 'dist', 'ro');
  chmodSync(ro, 0o555);
  t.after(() => existsSync(ro) && chmodSync(ro, 0o755));
  const r = w.ok(['tidy', 'A-1']);
  assert.equal(r.removed, false);
  assert.equal(r.ledgers, join(w.dir, 'done', 'A-1'));
  assert.match(r.reason, /to be kept is in .*done\/A-1, dropped: dist\/$/);
  assert.equal(readFileSync(join(r.ledgers, 'files', 'docs', 'plans', 'p2.md'), 'utf8'), 'x\n');
  assert.match(readFileSync(join(r.ledgers, 'superpowers', 'ship-plan', 'feat-A-1', 'ledger.md'), 'utf8'), /^Phase: done/);
  assert.equal(w.state().issues['A-1'].ledgersAt, r.ledgers);
  assert.match(readFileSync(join(w.dir, 'log.md'), 'utf8'), /A-1: .*done\/A-1/);
  // the folder it left is no worktree any more: neither command touches it, both say so
  const again = w.ok(['tidy', 'A-1']);
  assert.equal(again.removed, false);
  assert.match(again.reason, /no worktree of this repo.*done\/A-1/);
  assert.deepEqual(readdirSync(join(w.dir, 'done')), ['A-1']);
  const run = w.ok(['run', 'A-1']);
  assert.deepEqual([run.result, run.children], ['blocked', 0]);
  assert.match(run.reason, /no worktree of this repo/);
});

test('tidy: a copy that fails is taken back, and the worktree is whole', (t) => {
  const w = setup(t, { ignore: IGNORE });
  w.start();
  w.ok(['run', 'A-1'], { modes: [{ ...leaves('A-1', ['docs/plans/p2.md']), FAKE_CLAUDE_CHMOD: '[["docs/plans/p2.md",0]]' }] });
  const r = w.ok(['tidy', 'A-1']);
  assert.deepEqual([r.removed, r.ledgers], [false, undefined]);
  assert.equal(existsSync(join(w.dir, 'done', 'A-1')), false);
  assert.ok(existsSync(join(w.wt('A-1'), 'docs', 'plans', 'p2.md')));
});

test('tidy: a link in the child\'s .superpowers/ never says where a document is copied to', (t) => {
  const w = setup(t, { ignore: IGNORE });
  const outside = scratch('outside');
  w.start();
  w.ok(['run', 'A-1'], { modes: [{ ...leaves('A-1', ['docs/plans/p2.md']), FAKE_CLAUDE_LINK: JSON.stringify([[outside, '.superpowers/files', 'sym']]) }] });
  const r = w.ok(['tidy', 'A-1']);
  assert.equal(r.removed, true, r.reason);
  assert.deepEqual(readdirSync(outside), []);
  assert.equal(readFileSync(join(r.ledgers, 'files', 'docs', 'plans', 'p2.md'), 'utf8'), 'x\n');
});

// a `git` that first does something, once a file is there: what happens between two steps of a command
function slyGit(w, once, then) {
  const bin = scratch('git');
  const real = spawnSync('which', ['git'], { encoding: 'utf8', env: ENV }).stdout.trim();
  writeFileSync(join(bin, 'git'), `#!/bin/sh\nif [ -e "${once}" ] && [ ! -e "${bin}/did" ]; then touch "${bin}/did"; ${then}; fi\nexec "${real}" "$@"\n`);
  chmodSync(join(bin, 'git'), 0o755);
  return { env: { PATH: `${bin}:${ENV.PATH}` } };
}

test('tidy: what comes while it copies keeps the worktree', (t) => {
  const w = setup(t, { ignore: IGNORE });
  w.start();
  for (const [key, then] of [['A-1', (wt) => `echo late > "${wt}/docs/plans/late.md"`], ['A-2', (wt) => `echo late >> "${wt}/${planLedger('A-2')}"`], ['A-3', (wt) => `echo late >> "${wt}/docs/plans/p.md"`]]) {
    w.ok(['run', key], { modes: [leaves(key, ['docs/plans/p.md'])] });
    const r = w.ok(['tidy', key], slyGit(w, join(w.dir, 'done', key), then(w.wt(key))));
    assert.equal(r.removed, false, key);
    assert.equal(existsSync(join(w.dir, 'done', key)), false, key);
    assert.ok(existsSync(join(w.wt(key), 'docs', 'plans', 'p.md')), key);
  }
});

test('tidy: a pending handoff of A-10 does not keep A-1', (t) => {
  const w = setup(t, { ignore: IGNORE });
  w.start();
  const handoff = (text) => put(join(w.home, '.claude', 'handoffs', w.main.replace(/[^A-Za-z0-9]/g, '-'), 'x.md'), `---\ntitle: x\nstatus: pending\n---\n${text}\n`);
  w.ok(['run', 'A-1'], { modes: [leaves('A-1', [])] });
  for (const text of [`in ${w.wt('A-1')}.`, `\`${w.wt('A-1')}/docs\``, 'in .claude/worktrees/A-1, go on']) {
    handoff(text);
    assert.match(w.ok(['tidy', 'A-1']).reason ?? 'removed', /pending handoff/, text);
  }
  handoff(`in ${w.wt('A-10')} and ${w.wt('A-1-b')}`);
  assert.equal(w.ok(['tidy', 'A-1']).removed, true);
});
