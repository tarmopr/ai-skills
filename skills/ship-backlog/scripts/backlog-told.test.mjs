// Tests for backlog.mjs: what a stop tells the user, and what it told before. The setup is in backlog-fixture.mjs.
// Run: node --test 'skills/ship-backlog/scripts/*.test.mjs'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeState } from '../../ship-plan/scripts/runner-lib.mjs';
import { git, put, says, setup, planLedger, planFirst, NOW, question } from './backlog-fixture.mjs';

// ---- whether a stop is told

test('tell: a reason is told once a day, also when nothing else of the loop can be read', (t) => {
  const w = setup(t);
  const tell = (text) => w.cli(['tell', w.file(text)]);
  assert.deepEqual(tell('sign-in: linear\n'), { code: 0, out: { tell: true }, err: '' });
  assert.equal(git(w.main, 'status', '--porcelain'), '');
  assert.equal(tell('sign-in: linear').out.tell, false);
  assert.equal(tell('sign-in: github').out.tell, true);
  assert.equal(tell('sign-in: linear').out.tell, false);
  const file = join(w.dir, 'told.json');
  const told = JSON.parse(readFileSync(file, 'utf8'));
  told['sign-in: linear'] = new Date(Date.now() - 25 * 3600e3).toISOString();
  writeFileSync(file, JSON.stringify(told));
  writeFileSync(join(w.dir, 'state.json'), '{ half');
  assert.equal(tell('sign-in: github').out.tell, false);
  assert.equal(tell('sign-in: linear').out.tell, true);
  assert.equal(tell('sign-in: linear').out.tell, false);
  for (const broken of ['{ half', 'null', '[]']) {
    writeFileSync(file, broken);
    assert.deepEqual([tell('x').out.tell, tell('x').out.tell], [true, false], broken);
  }
  assert.equal(tell(' \n').code, 2);
  const token = `ghp_${'b'.repeat(30)}`;
  tell(`start: ${token}`);
  assert.equal(readFileSync(file, 'utf8').includes(token), false);
});

const row = (key, more = {}) => ({ key, updatedAt: NOW, blockers: [], pr: null, ...more });

// one start: it lists these rows, does `during`, and stops: [quiet, tell]
const oneStart = (w, rows, { kind = 'nothing', text = '', during = () => {} } = {}) => {
  w.start();
  const { quiet } = w.ok(['seen', w.file(rows)]);
  during();
  const { tell } = w.ok(['stop', w.file({ kind, text })]);
  return [quiet, tell];
};

test('told once: an issue that was undone, then judged', (t) => {
  const w = setup(t);
  const start = (fields) => oneStart(w, [row('A-2')], { during: () => fields && w.ok(['note', 'A-2', w.file(fields)]) });
  assert.deepEqual(start({ undone: { 'not read': 'HTTP 502' } }), [false, true]);
  assert.deepEqual(start({ verdict: 'not-ready: a phone call', undone: { 'not read': null } }), [false, true]);
  assert.deepEqual(start(), [true, false]);
});

const asked = (...given) => ({ ...question(...given), for: 'triage' });

test('told once: an answer on an issue that is no candidate', (t) => {
  const w = setup(t);
  const note = (fields) => () => w.ok(['note', 'A-1', w.file(fields)]);
  const list = (updatedAt, done = false) => [row('A-1', { updatedAt, blockers: [{ key: 'A-2', done }] })];
  assert.deepEqual(oneStart(w, list(NOW), { during: note({ status: 'question', verdict: 'question', questions: [asked()] }) }), [false, true]);
  assert.deepEqual(oneStart(w, list('later'), { during: note({ verdict: null, questions: [asked(['c1', '1B, after A-2'])] }) }), [false, true]);
  assert.deepEqual(oneStart(w, list('later')), [true, false]);
  // its blocker is done: now the triage can judge it
  w.start();
  const { quiet, read } = w.ok(['seen', w.file(list('later', true))]);
  assert.deepEqual([quiet, read], [false, ['A-1']]);
});

test('told once: an answer on a candidate; one found before a quiet end makes that start loud', (t) => {
  const w = setup(t);
  const list = [row('A-1')];
  const note = (fields) => w.ok(['note', 'A-1', w.file(fields)]);
  oneStart(w, list, { during: () => note({ status: 'question', verdict: 'question', questions: [asked()] }) });
  assert.deepEqual(oneStart(w, list), [true, false]);
  w.start();
  const seen = () => {
    const { quiet, read } = w.ok(['seen', w.file(list)]);
    return [quiet, read];
  };
  assert.deepEqual(seen(), [true, []]);
  note({ verdict: null, questions: [asked(['c1', '1A'])] });
  assert.deepEqual(seen(), [false, ['A-1']]);
  // a session closed right here, and one stopped by a limit before the triage came to it
  w.start({}, '--take-over');
  assert.deepEqual(seen(), [false, ['A-1']]);
  assert.equal(w.ok(['stop', w.file({ kind: 'limit', text: 'usage limit' })]).tell, true);
  assert.deepEqual(oneStart(w, list, { during: () => note({ verdict: 'not-ready: a phone call' }) }), [false, true]);
  assert.deepEqual(oneStart(w, list), [true, false]);
});

test('told once: each kind left undone, also on one day; the same again once a day', (t) => {
  const w = setup(t);
  const start = (undone) => oneStart(w, [row('A-2')], { during: () => w.ok(['note', 'A-2', w.file({ undone })]) })[1];
  assert.equal(start({ 'not read': 'HTTP 502' }), true);
  assert.equal(start({ 'not read': 'HTTP 503' }), false);
  assert.equal(start({ 'not read': null, 'not posted': 'q.md' }), true);
  assert.equal(start({}), false);
  const file = join(w.dir, 'told.json');
  writeFileSync(file, readFileSync(file, 'utf8').replace(/"20[^"]*"/g, JSON.stringify(new Date(Date.now() - 25 * 3600e3).toISOString())));
  assert.equal(start({}), true);
  assert.equal(start({}), false);
});

test('told beside a red base the user knows: what is new or undone on an issue, a run that ended', (t) => {
  const w = setup(t);
  const start = (during) => oneStart(w, [row('A-1')], { kind: 'fault', text: 'base red: run 7', during })[1];
  assert.equal(start(), true);
  assert.equal(start(), false);
  assert.equal(start(() => w.ok(['note', 'A-1', w.file({ undone: { 'comments not read': 'HTTP 502' } })])), true);
  assert.equal(start(), false);
  assert.equal(start(() => w.ok(['run', 'A-9'], { modes: [says('blocked x')] })), true);
  assert.equal(start(), false);
});

test('told: nothing of an issue that someone else works on, and what is new on it once it is free', (t) => {
  const w = setup(t);
  const list = [row('A-1'), row('A-2')];
  const note = (key, fields) => () => w.ok(['note', key, w.file(fields)]);
  oneStart(w, list, { during: note('A-1', { status: 'question', verdict: 'question', questions: [asked()] }) });
  const live = ['A-1', 'A-2'].map((key) => put(join(w.main, planLedger(key)), [planFirst(key, '3')]));
  assert.deepEqual(oneStart(w, list, { during: note('A-1', { verdict: null, questions: [asked(['c1', '1A'])] }) }), [true, false]);
  assert.deepEqual(oneStart(w, list, { during: note('A-2', { undone: { 'comments not read': 'HTTP 502' } }) }), [true, false]);
  assert.deepEqual(oneStart(w, list, { kind: 'fault', text: 'base red: run 7' }), [true, true]);
  assert.deepEqual(oneStart(w, list, { kind: 'fault', text: 'base red: run 7' }), [false, false]);
  live.forEach((file) => rmSync(file));
  assert.deepEqual(oneStart(w, list), [false, true]);
  assert.equal(oneStart(w, list)[1], false);
});

test('an issue that gets free makes one start loud; it is told only when it has something new', (t) => {
  const w = setup(t);
  assert.deepEqual(oneStart(w, [row('A-1')]), [false, true]);
  const live = put(join(w.main, planLedger('A-1')), [planFirst('A-1', '3')]);
  assert.deepEqual(oneStart(w, [row('A-1')]), [true, false]);
  rmSync(live);
  assert.deepEqual(oneStart(w, [row('A-1')]), [false, false]);
  assert.deepEqual(oneStart(w, [row('A-1')]), [true, false]);
});

test('told once: what a stop at a limit has told is not told again by one with `nothing`', (t) => {
  const w = setup(t);
  const list = [row('A-1', { updatedAt: 'later' })];
  assert.deepEqual(oneStart(w, list, { kind: 'limit', text: 'usage limit', during: () => w.ok(['note', 'A-1', w.file({ verdict: 'ready' })]) }), [false, true]);
  assert.deepEqual(oneStart(w, list), [false, false]);
  assert.deepEqual(oneStart(w, list), [true, false]);
});

test('told once: a verdict that changes, whatever the loop stops with', (t) => {
  const w = setup(t);
  const start = (verdict, how) => oneStart(w, [row('A-1')], { ...how, during: () => verdict && w.ok(['note', 'A-1', w.file({ verdict })]) });
  const limit = { kind: 'limit', text: 'Max issues per day: 1 is reached' };
  assert.deepEqual(start('ready', limit), [false, true]);
  assert.deepEqual(start(null, limit), [false, false]);
  assert.deepEqual(start('not-ready: a phone call', limit), [false, true]);
  assert.deepEqual(start({ kind: 'not-ready', why: 'a vendor setting' }, limit), [false, true]);
  assert.deepEqual(start(null, limit), [false, false]);
});

test('told: an issue that leaves the list and comes back only when it is not as the user knows it', (t) => {
  const w = setup(t);
  const [one, two] = [row('A-1'), row('A-2')];
  assert.deepEqual(oneStart(w, [one, two]), [false, true]);
  assert.deepEqual(oneStart(w, [one]), [false, false]);
  assert.deepEqual(oneStart(w, [one]), [true, false]);
  assert.deepEqual(oneStart(w, [one, two]), [false, false]);
  oneStart(w, [one]);
  assert.deepEqual(oneStart(w, [one, row('A-2', { updatedAt: 'later' })]), [false, true]);
  assert.deepEqual(oneStart(w, [one, row('A-3')]), [false, true]);
});

test('the first start of all is told, also with an empty list; a start after a limit, a fault or the user\'s stop is loud', (t) => {
  const w = setup(t);
  assert.deepEqual(oneStart(w, []), [false, true]);
  assert.deepEqual(oneStart(w, []), [true, false]);
  assert.deepEqual(oneStart(w, [row('A-1')]), [false, true]);
  for (const kind of ['limit', 'fault', 'user']) {
    assert.deepEqual(oneStart(w, [row('A-1')], { kind, text: 'x' }), [true, true], kind);
    assert.deepEqual(oneStart(w, [row('A-1')]), [false, false], kind);
  }
});

test('told once: a listed issue whose run is cut off at every start, whatever request id the error has', (t) => {
  const w = setup(t);
  const start = (id) => {
    const reason = `API Error: HTTP 529 (request ${id})`;
    return oneStart(w, [row('A-1')], { kind: 'fault', text: reason, during: () => {
      w.ok(['run', 'A-1'], { modes: [{ FAKE_CLAUDE: 'apierror' }] });
      const s = w.state();
      s.issues['A-1'].reason = reason;
      writeState(w.dir, s);
    } })[1];
  };
  assert.deepEqual([start('7f3a'), start('99c1')], [true, false]);
});

test('stop: tell is false for what an earlier stop of the last 24 hours told, unless a run ended or something was posted', (t) => {
  const w = setup(t);
  const rows = (updatedAt = NOW) => [row('A-1', { updatedAt })];
  const loop = (kind, text, during = () => {}) => {
    w.start();
    during();
    const { tell } = w.ok(['stop', w.file({ kind, text })]);
    assert.equal(w.state().lastStop.tell, tell);
    return tell;
  };
  // a limit or a fault: once a day per reason, whatever amount, time or id its text has
  assert.equal(loop('limit', 'Max cost per day: 5 USD is reached ($5.32)'), true);
  assert.equal(loop('limit', 'Max cost per day: 5 USD is reached ($7.01)'), false);
  assert.equal(loop('limit', 'Max issues per day: 1 is reached'), true);
  assert.equal(loop('fault', 'list page 2: HTTP 502 (request 7f3a:11)'), true);
  assert.equal(loop('fault', 'list page 3: HTTP 502 (request 99c1:20)'), false);
  assert.equal(loop('fault', 'list page 3: HTTP 401 (request 99c1:20)'), true); // another status is another reason
  // a run that was only cut off is no news; one that ended is, and so is a comment
  const api = { modes: [{ FAKE_CLAUDE: 'apierror' }] };
  const cut = () => {
    const { result, run } = w.ok(['run', 'A-9'], api);
    assert.equal(result, 'env-error');
    w.ok(['note', 'A-9', w.file({ handled: run })]);
  };
  assert.equal(loop('fault', 'sign-in failed', cut), true);
  assert.equal(loop('fault', 'sign-in failed', cut), false);
  assert.equal(loop('fault', 'sign-in failed', () => w.ok(['run', 'A-8'], { modes: [says('blocked x')] })), true);
  assert.equal(loop('fault', 'sign-in failed'), false);
  assert.equal(loop('limit', 'Max issues per day: 1 is reached', () => w.ok(['note', 'A-1', w.file({ ownComments: ['c1'] })])), true);
  // a result that a session before this one left
  w.start();
  w.ok(['run', 'A-7'], { modes: [says('waiting x')] });
  w.start({}, '--take-over');
  w.ok(['note', 'A-7', w.file({ handled: 1 })]);
  assert.equal(w.ok(['stop', w.file({ kind: 'limit', text: 'Max issues per day: 1 is reached' })]).tell, true);
  // the user's own stop always
  assert.deepEqual([loop('user', 'stop'), loop('user', 'stop')], [true, true]);
  // nothing: when the list is new, or once a day for what is left undone
  loop('user', 'stop', () => w.ok(['note', 'A-9', w.file({ status: 'skipped' })])); // one cut off makes each start loud
  const seen = (list) => () => w.ok(['seen', w.file(list)]);
  assert.equal(loop('nothing', '', seen(rows())), true);
  assert.equal(loop('nothing', '', seen(rows())), false);
  const undone = () => {
    seen(rows())();
    w.ok(['note', 'A-1', w.file({ undone: { 'not read': 'HTTP 502' } })]);
  };
  assert.equal(loop('nothing', '', undone), true);
  assert.equal(loop('nothing', '', undone), false);
  assert.equal(loop('nothing', '', seen(rows('later'))), true);
  // left undone, and stopped by what was told already: the undone was not
  assert.equal(loop('limit', 'Max issues per day: 1 is reached', () => {
    w.ok(['seen', w.file([...rows(), row('A-2')])]);
    w.ok(['note', 'A-2', w.file({ undone: { 'question held back': 'x' } })]);
  }), true);
  // a day later
  const file = join(w.dir, 'told.json');
  const told = JSON.parse(readFileSync(file, 'utf8'));
  writeFileSync(file, JSON.stringify(Object.fromEntries(Object.keys(told).map((k) => [k, new Date(Date.now() - 25 * 3600e3).toISOString()]))));
  assert.equal(loop('limit', 'Max cost per day: 5 USD is reached ($5.02)'), true);
});

test('stop: what a session that was closed did not tell is told by the next stop, whatever its kind', (t) => {
  const w = setup(t);
  const again = () => {
    w.start({}, '--take-over');
    w.ok(['seen', w.file([row('A-2')])]);
  };
  const stop = (kind, text) => {
    const { tell, shipped } = w.ok(['stop', w.file({ kind, text })]);
    return { tell, shipped };
  };
  for (const [kind, text] of [['nothing', ''], ['limit', 'Max issues per day: 1 is reached'], ['fault', 'base red: run 7']]) {
    w.start({}, '--take-over');
    w.ok(['seen', w.file([row('A-1'), row('A-2')])]);
    stop(kind, text);
    // A-1 ships and is handled, and the session is closed before its stop
    w.start();
    const { run } = w.ok(['run', 'A-1'], { modes: [says('done x')] });
    w.ok(['note', 'A-1', w.file({ handled: run })]);
    again();
    // a comment beside it is news too, but nothing shipped
    w.ok(['note', 'A-2', w.file({ ownComments: ['c1'] })]);
    assert.deepEqual(stop(kind, text), { tell: true, shipped: ['A-1'] }, kind);
    again();
    assert.deepEqual(stop(kind, text), { tell: false, shipped: [] }, kind);
  }
  // one that was found not merged after all is no shipped one
  w.start();
  const { run } = w.ok(['run', 'A-1'], { modes: [says('done x')] });
  again();
  w.ok(['note', 'A-1', w.file({ handled: run, status: 'not-merged' })]);
  again();
  assert.deepEqual(stop('nothing', ''), { tell: true, shipped: [] });
  // nor is one that a person closed after a run that did not ship
  w.start();
  w.ok(['run', 'A-3'], { modes: [says('blocked x')] });
  w.ok(['note', 'A-3', w.file({ handled: 1 })]);
  w.ok(['note', 'A-3', w.file({ status: 'done' })]);
  assert.deepEqual(stop('nothing', ''), { tell: true, shipped: [] });
  // a stop before the result was handled told it: handling it later is no news
  w.start();
  w.ok(['run', 'A-4'], { modes: [says('done x')] });
  assert.deepEqual(stop('fault', 'note failed'), { tell: true, shipped: ['A-4'] });
  w.start();
  w.ok(['note', 'A-4', w.file({ handled: 1 })]);
  assert.deepEqual(stop('fault', 'note failed'), { tell: false, shipped: [] });
});
test('stop: a red base is told once per text, by the text of the last stop', (t) => {
  const w = setup(t);
  const stop = (text) => {
    w.start();
    return w.ok(['stop', w.file({ kind: 'fault', text })]).tell;
  };
  assert.deepEqual(['base red: run 7', 'base red: run 7', 'base red: run 8', 'base red: run 8', 'base red: run 7'].map(stop), [true, false, true, false, true]);
});
