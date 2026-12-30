// Tests for backlog.mjs: usage limits, and the limits and fields of `## Backlog`. The setup is in backlog-fixture.mjs.
// Run: node --test 'skills/ship-backlog/scripts/*.test.mjs'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeState } from '../../ship-plan/scripts/runner-lib.mjs';
import { BIN, put, CONFIG, DONE, says, setup, killed } from './backlog-fixture.mjs';

// ---- usage limits

test('a usage limit: the same prompt in a fresh child after the reset, one result, both costs', (t) => {
  const w = setup(t);
  w.start();
  const r = w.runWith('A-1', [['c1', '1A']],
    { modes: [{ FAKE_CLAUDE: 'limit', FAKE_CLAUDE_RESETS_AT: String(Math.round(Date.now() / 1000)) }, { FAKE_CLAUDE: 'limit' }, DONE] });
  const kids = w.children();
  assert.equal(kids.length, 3);
  assert.equal(new Set(kids.map((k) => k.stdin)).size, 1);
  assert.equal(r.result, 'done');
  assert.equal(r.costUsd, 0.44);
  assert.equal(r.children, 3);
  assert.equal(w.state().costs.length, 3);
});

test('a usage limit more than 6 hours away: usage-limit with the time, and the issue is interrupted', (t) => {
  const w = setup(t);
  w.start();
  const at = Math.round(Date.now() / 1000) + 7 * 3600;
  const r = w.ok(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'limit', FAKE_CLAUDE_RESETS_AT: String(at) }] });
  assert.equal(w.children().length, 1);
  assert.equal(r.result, 'usage-limit');
  assert.equal(r.resetsAt, new Date(at * 1000).toISOString());
  assert.equal(w.state().issues['A-1'].status, 'interrupted');
});

test('a reset time that cannot be one is unknown: the next try comes after the usual pause', (t) => {
  const w = setup(t);
  w.start();
  assert.equal(w.ok(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'limit', FAKE_CLAUDE_RESETS_AT: String(Date.now()) }, DONE] }).result, 'done');
});

test('a usage limit: the next child starts at the stated reset, not before', (t) => {
  const w = setup(t);
  w.start();
  const at = Math.round(Date.now() / 1000) + 3;
  assert.equal(w.ok(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'limit', FAKE_CLAUDE_RESETS_AT: String(at) }, DONE] }).result, 'done');
  assert.ok(Date.parse(w.state().issues['A-1'].sessions[1].at) >= at * 1000);
});

// ---- limits of the config

test('limits: issues per day over all starts, cost per day, max of one loop; none set, none applied', (t) => {
  const w = setup(t, { config: ['## Backlog', '- Max issues per day: 1'] });
  w.start();
  w.ok(['run', 'A-1'], { modes: [says('blocked x')] });
  w.ok(['stop', w.file({ kind: 'user', text: 'stop' })]);
  w.start();
  const r = w.ok(['run', 'A-2']);
  assert.deepEqual([r.result, w.children().length], ['limit-set', 0]);
  assert.match(r.reason, /Max issues per day: 1/);
  assert.equal(existsSync(w.wt('A-2')), false);
  // an issue already started in these 24 hours is no new one
  assert.equal(w.ok(['run', 'A-1']).result, 'done');

  const c = setup(t, { config: ['## Backlog', '- Max cost per day: 0.40'] });
  c.start();
  c.ok(['run', 'A-1'], { modes: [says('waiting x')] });
  assert.match(c.ok(['run', 'A-1']).reason, /Max cost per day/);

  const m = setup(t);
  m.start({ max: 1 });
  m.ok(['run', 'A-1']);
  assert.match(m.ok(['run', 'A-2']).reason, /max 1/);
  m.start({}, '--take-over');
  for (let i = 2; i <= 13; i++) assert.equal(m.ok(['run', `A-${i}`]).result, 'done');
  assert.equal(m.state().loop.shipped.length, 12);
});

test('max counts the specs of a questions loop', (t) => {
  const w = setup(t);
  w.start({ questions: true, max: 2 });
  const run = (key, mode) => w.ok(['run', key, '--spec-only'], { modes: [mode] });
  assert.equal(run('A-0', { FAKE_CLAUDE: 'apierror' }).result, 'env-error');
  assert.deepEqual(w.state().loop.specs, []);
  assert.equal(run('A-1', says('waiting x')).specs, 1);
  assert.equal(run('A-1', says('waiting x')).specs, 1);
  assert.equal(run('A-2', says('spec-ready x')).specs, 2);
  const r = run('A-3', DONE);
  assert.equal(r.result, 'limit-set');
  assert.match(r.reason, /max 2/);
  assert.deepEqual(w.children(), []);
});

test('start: a limit that cannot be read is an error, never no limit', (t) => {
  const w = setup(t, { config: ['## Backlog', '- Max issues per day: two'] });
  const r = w.cli(['start', w.file({})]);
  assert.equal(r.code, 1);
  assert.match(r.out.error, /Max issues per day/);
  assert.equal(w.state(), null);
});

test('## Backlog: every field is read; a bad value is a warning, for a limit an error', (t) => {
  const w = setup(t);
  const FIELDS = [ // name, value, setting, what it reads as, a bad value and what that reads as (null: an error)
    ['Rules', 'docs/rules.md', 'rules', 'docs/rules.md', 'none', null],
    ['Answers from', 'robin-dev, sam', 'answersFrom', ['robin-dev', 'sam'], 'none', []],
    ['Issues from', 'Anyone', 'issuesFrom', 'anyone', 'members', Error],
    ['Answer wait', '0', 'answerWait', 0, 'long', 30],
    ['Max issues per day', '2', 'maxIssuesPerDay', 2, 'two', Error],
    ['Max cost per day', '$2.50 USD', 'maxCostPerDay', 2.5, '2,50', Error],
    ['Max new questions', '3', 'maxNewQuestions', 3, '-1', 10],
    ['Groom every', '14', 'groomEvery', 14, 'week', 7],
    ['Blocked label', 'on hold', 'blockedLabel', 'on hold', 'none', null],
  ];
  const settings = (...lines) => {
    put(join(w.main, '.claude', 'ship-plan.md'), [...CONFIG, '## Backlog', ...lines]);
    return w.cli(['state']).out;
  };
  const all = settings(...FIELDS.map(([name, value]) => `- ${name}: ${value}`)).settings;
  assert.deepEqual(FIELDS.map(([, , field]) => all[field]), FIELDS.map((f) => f[3]));
  assert.deepEqual(all.warnings, []);
  assert.deepEqual([settings().settings.issuesFrom, settings('- Issues from: trusted').settings.issuesFrom], ['trusted', 'trusted']);
  for (const none of ['', ' none', ' no limit']) assert.match(settings(`- Issues from:${none}`).settingsError, /Issues from/, none);
  for (const [name, , field, , bad, reads] of FIELDS) {
    const { settings: got, settingsError } = settings(`- ${name}: ${bad}`);
    if (reads === Error) assert.match(settingsError, new RegExp(`${name}: ${bad}`));
    else {
      assert.deepEqual(got[field], reads, name);
      assert.equal(got.warnings.some((x) => x.startsWith(`${name}: "${bad}"`)), bad !== 'none', name);
    }
  }
});

test('## Backlog: a field nobody knows is a warning, one that looks like a limit an error', (t) => {
  const w = setup(t);
  const start = (...lines) => {
    put(join(w.main, '.claude', 'ship-plan.md'), [...CONFIG, '## Backlog', ...lines]);
    return w.cli(['start', w.file({}), '--take-over']);
  };
  const { out } = start('Words of the user, no field.', '<!-- Max cost per day: 5 -->', '- Blocked labels: x', '- max ISSUES per day: 2');
  assert.deepEqual([out.settings.warnings.length, out.settings.maxIssuesPerDay], [1, 2]);
  assert.match(out.settings.warnings[0], /"Blocked labels"/);
  for (const line of ['- Max cost per dya: 5', '- **Max cost per day:** 5', '+ Max cost per day: 5', '- Max cost per day 5', 'Maximum cost: 5', '1. Max cost per day: 5', '2) Max issues per day: 5', '- Max cost per day:', '- Max issues per day: ``']) {
    const r = start(line);
    assert.equal(r.code, 1, line);
    assert.ok(r.out.error.includes(line.replace(/^[\W\d]*/, '').replace(/[:\s`]+$/, '')), r.out.error);
  }
});

test('## Backlog: a limit said to be none is none', (t) => {
  const w = setup(t, { config: ['## Backlog', '- Max cost per day: none', '- Max issues per day: no limit'] });
  const { settings } = w.start();
  assert.deepEqual([settings.maxCostPerDay, settings.maxIssuesPerDay, settings.warnings], [null, null, []]);
});

// ---- limits and guards that hold with nobody watching (#206)

const DAY = 24 * 3600e3;
const COSTLY = { config: ['## Backlog', '- Max cost per day: 100'] };

test('Max cost per day: a child that told no cost stops the next one, also within the run', (t) => {
  const w = setup(t, COSTLY);
  w.start();
  const r = w.ok(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'hang' }], env: { SHIP_BACKLOG_IDLE_MS: '700' } });
  // its own failure, which waits for a word: as an interrupted issue it would hang first in every loop
  assert.deepEqual([r.result, r.children, r.costUnknown, r.failuresInARow], ['no-result', 1, 1, 1]);
  assert.match(r.reason, /^child idle .*; no second try: Max cost per day: 100 USD, and the cost of a child of A-1 is unknown: no run before \d{4}-/);
  assert.equal(w.state().issues['A-1'].status, 'no-result');
  for (const key of ['A-1', 'A-2']) assert.deepEqual([w.ok(['run', key]).result, w.children().length], ['limit-set', 0], key);
  // it counts for 24 hours, not for ever; of several, the one that ended last says until when
  const s = w.state();
  const ended = Date.parse(s.issues['A-1'].sessions[0].to);
  s.issues['A-9'] = { sessions: [{ costUsd: null, to: new Date(ended - 3600e3).toISOString() }] };
  writeState(w.dir, s);
  assert.ok(w.ok(['run', 'A-2']).reason.endsWith(`a child of A-1 is unknown: no run before ${new Date(ended + DAY).toISOString()}`));
  delete s.issues['A-9'];
  s.issues['A-1'].sessions[0].to = new Date(Date.now() - DAY - 60000).toISOString();
  writeState(w.dir, s);
  assert.equal(w.ok(['run', 'A-2']).result, 'done');
});

test('Max cost per day: a child whose script was killed told no cost', async (t) => {
  for (const signal of ['SIGTERM', 'SIGKILL']) {
    const w = setup(t, COSTLY);
    w.start();
    if (signal === 'SIGKILL') await killed(t, w, ['A-1']);
    else {
      const p = w.bg(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'hang' }] });
      await w.childPid(p);
      p.kill(signal);
      await p.done;
    }
    const r = w.ok(['run', 'A-2']);
    assert.deepEqual([r.result, w.children().length], ['limit-set', 0], signal);
  }
});

test('Max cost per day: a lost child ended at its last sign of life, not when it is found', async (t) => {
  const w = setup(t, COSTLY);
  w.start();
  await killed(t, w, ['A-1']);
  const past = Math.floor(Date.now() / 1000) - 25 * 3600;
  utimesSync(join(w.dir, 'A-1-run-1.jsonl'), past, past);
  const s = w.state();
  s.issues['A-1'].sessions[0].at = new Date((past - 60) * 1000).toISOString();
  writeState(w.dir, s);
  assert.equal(w.ok(['run', 'A-2']).result, 'done');
  assert.equal(Date.parse(w.state().issues['A-1'].sessions[0].to), past * 1000);
  // with no transcript left it ended when it began, not before every limit's day
  const v = setup(t, COSTLY);
  v.start();
  await killed(t, v, ['A-1']);
  rmSync(join(v.dir, 'A-1-run-1.jsonl'));
  assert.equal(v.ok(['run', 'A-2']).result, 'limit-set');
  // a higher limit does not lift the block, none does
  for (const [line, result] of [['- Max cost per day: 1000', 'limit-set'], ['', 'done']]) {
    writeFileSync(join(v.main, '.claude', 'ship-plan.md'), [...CONFIG, '## Backlog', line, ''].join('\n'));
    v.start({}, '--take-over');
    assert.equal(v.ok(['run', 'A-2']).result, result, line);
  }
});

test('Max cost per day: a child whose end was not written still counts, whatever its issue\'s status', (t) => {
  const w = setup(t, COSTLY);
  w.start();
  w.ok(['run', 'A-1']);
  const s = w.state();
  Object.assign(s.issues['A-1'].sessions[0], { to: null, costUsd: null });
  writeState(w.dir, s);
  assert.equal(w.ok(['run', 'A-2']).result, 'limit-set');
});

test('Max cost per day: a child that never started cost nothing', (t) => {
  const refused = setup(t, COSTLY);
  refused.start();
  // `claude` ends before any session, as with an option it does not know
  const r = refused.ok(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'crash' }, { FAKE_CLAUDE: 'crash' }] });
  assert.deepEqual([r.result, r.children, r.costUnknown], ['no-result', 2, 0]);
  assert.equal(refused.ok(['run', 'A-2']).result, 'done');
  // one that had a session may have spent something
  const begun = setup(t, COSTLY);
  begun.start();
  assert.equal(begun.ok(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'crashafter' }] }).costUnknown, 1);

  const w = setup(t, COSTLY);
  w.start();
  assert.equal(w.ok(['run', 'A-1'], { env: { CLAUDE_BIN: join(BIN, 'no-such') } }).result, 'env-error');
  assert.equal(w.ok(['run', 'A-2']).result, 'done');
});

test('a further child of a run is held to the limits too', (t) => {
  const w = setup(t, { config: ['## Backlog', '- Max cost per day: 0.005'] });
  w.start();
  const r = w.ok(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'limit' }, DONE] });
  assert.deepEqual([r.result, r.children, w.children().length], ['limit-set', 1, 1]);
  assert.equal(w.state().issues['A-1'].status, 'interrupted');
  // it ended that loop: the next one does not stop on it again
  assert.deepEqual(w.start({}, '--take-over').unhandled, []);
});

test('a failed first try, then a usage limit, then a limit of the config: no-result', (t) => {
  const w = setup(t, { config: ['## Backlog', '- Max cost per day: 0.425'] });
  w.start();
  const r = w.ok(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'ok:no line' }, { FAKE_CLAUDE: 'limit' }, DONE] });
  assert.deepEqual([r.result, r.children], ['no-result', 2]);
  assert.match(r.reason, /; no second try: Max cost per day: 0\.425 USD is reached/);
});

test('Max cost per day: a child cut off after a result line told only a part of its cost', (t) => {
  const does = (code) => ({ CHILD_DOES: `data:text/javascript,${encodeURIComponent(code)}` });
  // the idle clock runs from the spawn, so the child's start must fit in the window: a long one for the
  // child that hangs, none for those that end by themselves
  for (const [result, code, idle] of [
    ['no-result', 'setTimeout(() => {}, 120000)', { SHIP_BACKLOG_IDLE_MS: '10000' }],
    ['done', "process.on('exit', () => process.kill(process.pid, 'SIGKILL'))"],
    ['done', 'process.exitCode = 3'],
  ]) {
    const w = setup(t, COSTLY);
    w.start();
    const r = w.ok(['run', 'A-1'], { env: { ...does(code), ...idle } });
    assert.deepEqual([r.result, r.children, r.costUsd, r.costUnknown], [result, 1, 0.42, 1], code);
    const s = w.state();
    assert.deepEqual([s.costs[0].costUsd, s.loop.costUsd, s.issues['A-1'].costUsd, s.issues['A-1'].sessions[0].costUsd], [0.42, 0.42, 0.42, null], code);
    assert.deepEqual([w.ok(['run', 'A-2']).result, w.children().length], ['limit-set', 0], code);
  }
  // an error as the last result is the end of the child: that cost is the whole one, also with exit 1
  const w = setup(t, COSTLY);
  w.start();
  const r = w.ok(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'apierror' }], env: does('process.exitCode = 1') });
  assert.deepEqual([r.result, r.costUnknown], ['env-error', 0]);
  assert.match(r.reason, /^exit 1; is_error: /);
  assert.equal(w.ok(['run', 'A-2']).result, 'done');
});

test('both daily limits count the last 24 hours, no more and no less', (t) => {
  const w = setup(t, { config: ['## Backlog', '- Max issues per day: 1', '- Max cost per day: 1'] });
  w.start();
  const minutesShort = (n) => new Date(Date.now() - DAY + n * 60000).toISOString();
  const run = (key, past) => {
    writeState(w.dir, { ...w.state(), starts: [], costs: [], ...past });
    return w.ok(['run', key]);
  };
  assert.match(run('A-1', { starts: [{ key: 'A-9', at: minutesShort(1) }] }).reason, /Max issues per day/);
  assert.equal(run('A-1', { starts: [{ key: 'A-9', at: minutesShort(-1) }] }).result, 'done');
  assert.match(run('A-2', { costs: [{ key: 'A-9', at: minutesShort(1), costUsd: 5 }] }).reason, /Max cost per day/);
  assert.equal(run('A-2', { costs: [{ key: 'A-9', at: minutesShort(-1), costUsd: 5 }] }).result, 'done');
});
