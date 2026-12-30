import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, realpathSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { main } from './ledgers.mjs';

const scratch = () => realpathSync(mkdtempSync(join(tmpdir(), 'ledgers-')));

const put = (root, rel, lines, at = '2026-03-10T12:00:00Z') => {
  const dir = join(root, '.superpowers', rel);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'ledger.md');
  writeFileSync(file, lines.join('\n'));
  utimesSync(file, new Date(at), new Date(at));
  return file;
};

const report = (h, ...args) => {
  const r = main(args, { cwd: h, home: h });
  assert.equal(r.code, 0, r.err);
  return JSON.parse(r.out);
};

const ONE = ['Reviewed: a — round 1', 'Done: a — clean'];
const script = fileURLToPath(new URL('./ledgers.mjs', import.meta.url));
const command = (h, args = [], env = {}) =>
  spawnSync(process.execPath, [script, ...args], { cwd: h, env: { ...process.env, HOME: h, ...env }, encoding: 'utf8' });
const sum = (rows, key) => rows.reduce((n, row) => n + row[key], 0);

// --- arguments and output ---

test('a bad argument exits 2, is named on err and prints nothing', () => {
  const h = scratch();
  writeFileSync(join(h, 'a-file'), '');
  for (const args of [['--x'], ['--cut'], ['--cut', 'soon'], ['--cut', '2026-12-10T09:00'], ['--cut', '2026-02-30'], ['no-such'], ['a-file']]) {
    const r = main(args, { cwd: h, home: h });
    assert.equal(r.code, 2, args.join(' '));
    assert.equal(r.out, '');
    assert.ok(r.err.startsWith('Usage: node ledgers.mjs'), r.err);
    assert.ok(r.err.endsWith(`: ${args.at(-1)}\n`), r.err);
  }
});

test('an empty home is read when no folder is given', () => {
  const r = report(scratch());
  assert.deepEqual(r.ledgers, { read: 0, distinct: 0 });
  assert.deepEqual(r.rows, []);
  assert.deepEqual(Object.keys(r), ['v', 'folders', 'cuts', 'ledgers', 'rows', 'recurring', 'olderFolders', 'unreadable', 'copiesDiffer', 'unread']);
  assert.equal(r.v, 1);
  assert.deepEqual(r.folders, ['~']);
});

test('every row is one line of the output', () => {
  const h = scratch();
  put(join(h, 'a'), 'verify-and-fix/x', ONE);
  put(join(h, 'b'), 'verify-and-fix/x', ONE);
  const { out } = main([], { cwd: h, home: h });
  const { rows } = JSON.parse(out);
  assert.equal(rows.length, 2);
  assert.equal(out.split('\n').filter((l) => l.startsWith('{"repo":')).length, rows.length);
});

test('the file runs as a command', () => {
  const h = scratch();
  put(join(h, 'r'), 'verify-and-fix/x', ONE);
  const r = command(h);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).ledgers.read, 1);
});

// --- identity ---

const checkout = (dir, gitdir) => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, '.git'), `gitdir: ${gitdir}\n`);
  return dir;
};

const repoWithWorktree = () => {
  const h = scratch();
  const app = join(h, 'app');
  mkdirSync(join(app, '.git'), { recursive: true });
  return { h, app, wt: checkout(join(h, 'wt'), `${app}/.git/worktrees/wt`) };
};

test('worktrees and moved ledgers count for their repo', () => {
  const { h, app, wt } = repoWithWorktree();
  const rel = checkout(join(h, 'rel'), '../app/.git/worktrees/rel');
  put(app, 'verify-and-fix/a', ONE);
  put(wt, 'verify-and-fix/b', ONE);
  put(join(app, '.claude', 'worktrees', 'w2'), 'verify-and-fix/c', ONE);
  put(app, 'archive/K-1/superpowers/verify-and-fix/x', ONE);
  put(app, 'ship-backlog/done/K-1/superpowers/verify-and-fix/y', ONE);
  put(rel, 'verify-and-fix/d', ONE);
  const r = report(h);
  assert.deepEqual(r.rows.map((row) => row.repo), ['~/app']);
  assert.equal(sum(r.rows, 'loops'), 6);
});

test('copies of one ledger count once, as the longest of them', () => {
  const { h, app, wt } = repoWithWorktree();
  const two = ['Reviewed: a — round 1', 'Reviewed: b — round 2'];
  put(app, 'verify-and-fix/same', ONE);
  put(wt, 'verify-and-fix/same', [ONE.join('\r\n')]);
  put(app, 'verify-and-fix/start', two.slice(0, 1));
  put(wt, 'verify-and-fix/start', two);
  const short = put(app, 'verify-and-fix/differ', ['Reviewed: z — round 3']);
  const long = put(wt, 'verify-and-fix/differ', two);
  const r = report(h);
  assert.deepEqual(r.ledgers, { read: 6, distinct: 3 });
  assert.deepEqual(r.copiesDiffer, [[long.replace(h, '~'), short.replace(h, '~')]]);
  assert.deepEqual(r.rows[0].rounds, { 1: 1, 2: 2 });
});

test('a folder typed in another letter case is the same repo', { skip: process.platform !== 'darwin' }, () => {
  const { h, app, wt } = repoWithWorktree();
  put(app, 'verify-and-fix/x', ONE);
  put(wt, 'verify-and-fix/x', ONE);
  assert.deepEqual(report(h, 'APP', 'wt').ledgers, { read: 2, distinct: 1 });
  const home = report(join(dirname(h), basename(h).toUpperCase()));
  assert.deepEqual(home.rows.map((row) => [row.repo, row.loops]), [['~/app', 1]]);
});

test('the same name in two repos is two ledgers', () => {
  const h = scratch();
  put(join(h, 'app'), 'verify-and-fix/x', ONE);
  put(join(h, 'other'), 'verify-and-fix/x', ONE);
  assert.deepEqual(report(h).rows.map((row) => [row.repo, row.loops]), [['~/app', 1], ['~/other', 1]]);
});

test('ledgers of no known skill, or with no name, are only counted', () => {
  const h = scratch();
  const r = join(h, 'r');
  for (const rel of ['verify/x', 'ship/x', 'verify-and-fix', '']) put(r, rel, ONE);
  const got = report(h);
  assert.deepEqual(got.olderFolders, { '.': 1, ship: 1, verify: 1, 'verify-and-fix': 1 });
  assert.deepEqual(got.rows, []);
  assert.equal(got.ledgers.read, 0);
});

test('a ledger reached through two folders is read once', () => {
  const h = scratch();
  put(join(h, 'app'), 'verify-and-fix/x', ONE);
  put(join(h, 'other'), 'verify-and-fix/x', ONE);
  assert.equal(report(h, h, h, 'app').ledgers.read, report(h).ledgers.read);
});

test('dependency, system and hidden folders are not walked', () => {
  const h = scratch();
  for (const dir of ['node_modules', 'Library', '.Trash', '.git', '.hidden']) put(join(h, dir, 'p'), 'verify-and-fix/x', ONE);
  assert.equal(report(h).ledgers.read, 0);
});

test('a given .superpowers folder is read as one', () => {
  const h = scratch();
  const app = join(h, 'app');
  put(app, 'verify-and-fix/x', ONE);
  put(app, 'verify-and-fix/y', ONE);
  put(app, 'archive/K-1/superpowers/verify-and-fix/y', ONE);
  const r = report(h, 'app/.superpowers');
  assert.deepEqual(r.rows.map((row) => [row.repo, row.loops]), [['~/app', 2]]);
});

// --- loops ---

const PROFILE = 'Profile: balanced (default), downshift on';
const LOOPS = {
  l1: [PROFILE, 'Reviewed: a1 — round 1, full, balanced', 'Reviewed: a2 — round 2, delta, balanced',
    'Reviewed: a3 — round 3, delta, balanced', 'Reviewed: a4 — delta after cap, balanced', 'Reviewed: a5 — round 1, full, balanced', 'Done: a5 — clean'],
  l2: ['Reviewed: abc1234 round 2', 'Stopped: abc1234 — not clean'],
  l3: ['Reviewed: abc (--comments call 2) full round 2'],
  l4: ['Progress: review round 4', '- Reviewed: x — round 9', 'Reviewed: y — round 1'],
  l5: ['Reviewed: e — round 1', 'Ruling: redesign the parser — same class twice — none', 'Ruling: redesign the cache — same class twice — none'],
  l6: ['Reviewed: f — round 1', 'Ruling: redesign not owed — two classes — none'],
  l7: [PROFILE, 'Ruling: profile balanced → fast — 3 lines, no risk — none', 'Reviewed: g — round 1'],
  l8: ['Profile: thorough (flag), downshift off'],
};

const loopsRow = (crlf = []) => {
  const h = scratch();
  for (const [name, lines] of Object.entries(LOOPS)) {
    put(join(h, 'r'), `verify-and-fix/${name}`, crlf.includes(name) ? [lines.join('\r\n')] : lines);
  }
  const { rows } = report(h);
  assert.equal(rows.length, 1);
  return rows[0];
};

test('rounds, redesigns, unfinished loops and levels are counted', () => {
  const row = loopsRow();
  assert.equal(row.loops, 8);
  assert.equal(row.noRound, 1);
  assert.deepEqual(row.rounds, { 1: 4, 2: 2, 3: 1 });
  assert.equal(row.round3, 1);
  assert.equal(row.round3Percent, 14);
  assert.equal(row.redesign, 1);
  assert.equal(row.notDone, 6);
  assert.deepEqual(row.levels, {
    fast: { loops: 1, noRound: 0, round3: 0, round3Percent: 0 },
    balanced: { loops: 1, noRound: 0, round3: 1, round3Percent: 100 },
    thorough: { loops: 1, noRound: 1, round3: 0, round3Percent: null },
    'not given': { loops: 5, noRound: 0, round3: 0, round3Percent: 0 },
  });
});

test('CRLF ledgers give the same row', () => {
  assert.deepEqual(loopsRow(['l1', 'l5']), loopsRow());
});

// --- unread ---

test('a loop with no numbered Reviewed line has no rounds and is named', () => {
  const h = scratch();
  put(join(h, 'r'), 'verify-and-fix/a', ['Round 3 findings: two, both fixed', 'Done: a — clean']);
  const r = report(h);
  assert.equal(r.rows[0].noRound, 1);
  assert.deepEqual(r.rows[0].rounds, {});
  assert.equal(r.rows[0].round3Percent, null);
  assert.deepEqual(r.unread, [{ file: '~/r/.superpowers/verify-and-fix/a/ledger.md', why: 'no round' }]);
});

test('an empty ledger is a loop with no round that is not done', () => {
  const h = scratch();
  put(join(h, 'r'), 'verify-and-fix/a', []);
  const [row] = report(h).rows;
  assert.deepEqual([row.loops, row.noRound, row.notDone], [1, 1, 1]);
});

// --- periods ---

const twoMonths = () => {
  const h = scratch();
  // The earlier month has the later name, so the walk gives May first.
  put(join(h, 'r'), 'verify-and-fix/a', ONE, '2026-05-10T12:00:00Z');
  put(join(h, 'r'), 'verify-and-fix/b', ONE, '2026-03-10T12:00:00Z');
  return h;
};
const periods = (r) => r.rows.map((row) => row.period);

test('without a cut the periods are months, in time order', () => {
  assert.deepEqual(periods(report(twoMonths())), ['2026-03', '2026-05']);
});

test('one cut splits before and from it', () => {
  assert.deepEqual(periods(report(twoMonths(), '--cut', '2026-04-01')), ['before 2026-04-01', 'from 2026-04-01']);
});

test('cuts are ordered by time, and a start on a cut is from it', () => {
  const r = report(twoMonths(), '--cut', '2026-05-10T12:00:00Z', '--cut', '2026-04-01');
  assert.deepEqual(periods(r), ['before 2026-04-01', 'from 2026-05-10T12:00:00Z']);
  assert.deepEqual(r.cuts, ['2026-05-10T12:00:00Z', '2026-04-01']);
});

test('a cut with an offset is taken at that offset', () => {
  const h = twoMonths();
  assert.deepEqual(periods(report(h, '--cut', '2026-05-10T14:00+02:00')), ['before 2026-05-10T14:00+02:00', 'from 2026-05-10T14:00+02:00']);
  assert.deepEqual(periods(report(h, '--cut', '2026-05-10T14:00:01.5+02:00')), ['before 2026-05-10T14:00:01.5+02:00']);
});

test('a last change of zero is ignored', () => {
  const h = scratch();
  put(join(h, 'r'), 'verify-and-fix/a', ONE, 0);
  const r = report(h);
  assert.equal(r.rows.length, 1);
  assert.ok(!r.rows[0].period.startsWith('19'), r.rows[0].period);
});

test('a ledger is as old as its folder', { skip: process.platform !== 'darwin' }, () => {
  const h = scratch();
  const file = put(join(h, 'r'), 'verify-and-fix/a', ONE);
  const before = new Date('2026-01-15T12:00:00Z');
  utimesSync(dirname(file), before, before);
  assert.deepEqual(periods(report(h)), ['2026-01']);
});

test('a date cut is local midnight', () => {
  const h = scratch();
  // 23:30 on 31 March and 00:30 on 1 April in Tokyo, nine hours ahead of UTC.
  put(join(h, 'r'), 'verify-and-fix/a', ONE, '2026-03-31T14:30:00Z');
  put(join(h, 'r'), 'verify-and-fix/b', ONE, '2026-03-31T15:30:00Z');
  const r = command(h, ['--cut', '2026-04-01'], { TZ: 'Asia/Tokyo' });
  assert.equal(r.status, 0, r.stderr);
  const rows = JSON.parse(r.stdout).rows.map((row) => [row.period, row.loops]);
  assert.deepEqual(rows, [['before 2026-04-01', 1], ['from 2026-04-01', 1]]);
});

test('the start is the earliest time of any copy', () => {
  const { h, app, wt } = repoWithWorktree();
  put(app, 'verify-and-fix/x', ONE, '2026-03-10T12:00:00Z');
  put(wt, 'verify-and-fix/x', [...ONE, 'Reviewed: b — round 2'], '2026-05-10T12:00:00Z');
  assert.deepEqual(periods(report(h)), ['2026-03']);
});

// macOS only: nowhere else can a test set a creation time.
test('a ledger with no time at all is not counted and is named', { skip: process.platform !== 'darwin' }, () => {
  const { h, app, wt } = repoWithWorktree();
  const epoch = new Date(0);
  for (const name of ['a', 'b']) {
    const file = put(app, `verify-and-fix/${name}`, ONE, epoch);
    utimesSync(dirname(file), epoch, epoch);
  }
  put(wt, 'verify-and-fix/b', ONE);
  const r = report(h, '--cut', '2026-04-01');
  assert.deepEqual(r.unreadable, ['~/app/.superpowers/verify-and-fix/a/ledger.md']);
  assert.deepEqual(r.ledgers, { read: 2, distinct: 1 });
  assert.deepEqual(r.rows.map((row) => [row.period, row.loops]), [['before 2026-04-01', 1]]);
});

// --- what cannot be read ---

test('an unreadable ledger and folder are named, and the rest is counted', { skip: process.getuid?.() === 0 }, (t) => {
  const h = scratch();
  const r = join(h, 'r');
  put(r, 'verify-and-fix/ok', ONE);
  const locked = put(r, 'verify-and-fix/locked', ONE);
  const closed = join(h, 'closed');
  mkdirSync(closed);
  chmodSync(locked, 0o000);
  chmodSync(closed, 0o000);
  t.after(() => {
    chmodSync(locked, 0o644);
    chmodSync(closed, 0o755);
  });
  const got = report(h);
  assert.deepEqual(got.unreadable, ['~/closed', '~/r/.superpowers/verify-and-fix/locked/ledger.md']);
  assert.deepEqual(got.ledgers, { read: 1, distinct: 1 });
  assert.equal(got.rows[0].loops, 1);
});

test('no symlink is followed', () => {
  const h = scratch();
  const inside = join(h, 'in');
  const outside = join(h, 'out', 'repo');
  put(join(inside, 'r'), 'verify-and-fix/a', ONE);
  const target = put(outside, 'verify-and-fix/b', ONE);
  symlinkSync(inside, join(inside, 'loop'));
  symlinkSync(outside, join(inside, 'link'));
  const linked = join(inside, 'r', '.superpowers', 'verify-and-fix', 'b');
  mkdirSync(linked);
  symlinkSync(target, join(linked, 'ledger.md'));
  const got = report(h, 'in');
  assert.equal(got.ledgers.read, 1);
  assert.deepEqual(got.unreadable, []);
});
