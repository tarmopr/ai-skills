import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, realpathSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { judge, main } from './ledgers.mjs';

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

test('the file runs as a command, and reads the home folder, not the one it runs in', () => {
  const h = scratch();
  put(join(h, 'r'), 'verify-and-fix/x', ONE);
  const r = command(scratch(), [], { HOME: h });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).ledgers.read, 1);
});

test('the command ends with the code and the message of a bad argument', () => {
  const r = command(scratch(), ['--cut', 'soon']);
  assert.deepEqual([r.status, r.stdout], [2, '']);
  assert.ok(r.stderr.startsWith('Usage: '), r.stderr);
});

test('control and direction characters of a ledger are written as escapes', () => {
  const h = scratch();
  const line = 'Asked: Which \u009b31m name \u202e for \u200e the \u{e0041} flag\u2028 \ufe0f\u034f\u3164\u2800\u00a0\u3000\u2029\ufff9? — pending';
  put(join(h, 'r'), 'ship-issue/1', [line]);
  put(join(h, 'r'), 'ship-issue/2', [line]);
  const { out } = main([], { cwd: h, home: h });
  assert.doesNotMatch(out, /[\u007f-\u00a0\u2800\u3000\p{Cf}\p{DI}\p{Zl}\p{Zp}]/u);
  assert.equal(JSON.parse(out).recurring[0].example, line.slice('Asked: '.length));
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

test('a ledger in .worktrees counts for its repo', () => {
  const { h, app } = repoWithWorktree();
  put(checkout(join(app, '.worktrees', 'w3'), `${app}/.git/worktrees/w3`), 'verify-and-fix/a', ONE);
  put(join(app, '.worktrees', 'removed'), 'verify-and-fix/b', ONE);
  assert.deepEqual(report(h).rows.map((row) => [row.repo, row.loops]), [['~/app', 2]]);
});

test('the first skill folder on the path gives the kind, and the folders below it the name', () => {
  const h = scratch();
  put(join(h, 'r'), 'ship-plan/verify-and-fix/x', ['Phase: 3 | Issue: none']);
  put(join(h, 'r'), 'verify-and-fix/feature/x', ONE);
  put(join(h, 'r'), 'verify-and-fix/feature-x', ONE);
  const r = report(h);
  assert.deepEqual(r.ledgers, { read: 3, distinct: 2 });
  assert.equal(r.rows[0].loops, 1);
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
  // Words of another line's text.
  l9: ['Ruling: the line "Ruling: redesign x" stays — none', 'Reviewed: h — round 2', 'Fixing: h — x — Done: is not read'],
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
  assert.equal(row.loops, 9);
  assert.equal(row.noRound, 1);
  assert.deepEqual(row.rounds, { 1: 4, 2: 3, 3: 1 });
  assert.equal(row.round3, 1);
  assert.equal(row.round3Percent, 13);
  assert.equal(row.redesign, 1);
  assert.equal(row.notDone, 7);
  assert.equal(row.unnumbered, 0);
  assert.deepEqual(row.levels, {
    fast: { loops: 1, noRound: 0, round3: 0, round3Percent: 0 },
    balanced: { loops: 1, noRound: 0, round3: 1, round3Percent: 100 },
    thorough: { loops: 1, noRound: 1, round3: 0, round3Percent: null },
    'not given': { loops: 6, noRound: 0, round3: 0, round3Percent: 0 },
  });
});

const levelOf = (...lines) => {
  const h = scratch();
  put(join(h, 'r'), 'verify-and-fix/a', [PROFILE, ...lines]);
  return Object.keys(report(h).rows[0].levels).join();
};

test('the level is the last one that a profile or review line names', () => {
  const down = 'Ruling: profile balanced → fast — 3 lines, no risk — none';
  assert.equal(levelOf(down.replace('→', '->')), 'fast');
  assert.equal(levelOf(down, 'Reviewed: a — round 1, full, balanced (risk diff), code-reviewer'), 'balanced');
  assert.equal(levelOf('Reviewed: a — round 1, full, fast'), 'fast');
  assert.equal(levelOf('Reviewed: a — delta after cap, fast: no findings'), 'fast');
  // Not in the level's place, or a word of a sentence.
  assert.equal(levelOf('Reviewed: a — round 1, full, code-reviewer, security-review, fast'), 'balanced');
  assert.equal(levelOf('Reviewed: a — round 1, full, fast enough now'), 'balanced');
});

test('CRLF ledgers give the same row', () => {
  assert.deepEqual(loopsRow(['l1', 'l5']), loopsRow());
});

// --- unread ---

test('a loop with no numbered Reviewed line has no rounds and is named', () => {
  const h = scratch();
  put(join(h, 'r'), 'verify-and-fix/a', ['Round 3 findings: two, both fixed', 'Reviewed: a — the whole branch', 'Done: a — clean']);
  const r = report(h);
  assert.deepEqual([r.rows[0].noRound, r.rows[0].unnumbered], [1, 0]);
  assert.deepEqual(r.rows[0].rounds, {});
  assert.equal(r.rows[0].round3Percent, null);
  assert.deepEqual(r.unread, [{ file: '~/r/.superpowers/verify-and-fix/a/ledger.md', why: 'no round' }]);
});

test('a review line without a round number beside numbered ones is counted and named', () => {
  const h = scratch();
  put(join(h, 'r'), 'verify-and-fix/a', ['Reviewed: a — round 1, full, balanced', 'Reviewed: b — delta after cap, balanced', 'Done: b — clean',
    'Reviewed: c — delta, balanced, code-reviewer: 1 finding, left after the cap', 'Reviewed: d — comments, delta, balanced',
    'Reviewed: e — delta after cap? no: round 2, delta']);
  const r = report(h);
  assert.deepEqual([r.rows[0].rounds, r.rows[0].noRound, r.rows[0].unnumbered], [{ 2: 1 }, 0, 1]);
  assert.deepEqual(r.unread, [{ file: '~/r/.superpowers/verify-and-fix/a/ledger.md', why: 'review without a round number', lines: [4, 5] }]);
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

test('rows go by repo, then by time', () => {
  const h = twoMonths();
  put(join(h, 'a'), 'verify-and-fix/a', ONE, '2026-04-10T12:00:00Z');
  assert.deepEqual(report(h).rows.map((row) => [row.repo, row.period]), [['~/a', '2026-04'], ['~/r', '2026-03'], ['~/r', '2026-05']]);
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

test('a last change of zero is ignored', (t) => {
  const h = scratch();
  const file = put(join(h, 'r'), 'verify-and-fix/a', ONE, 0);
  if (!statSync(dirname(file)).birthtimeMs) return t.skip('no creation time on this file system');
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

// --- answers ---

const JUDGED = [
  ['Q1: go? A yes (recommended); B no — A', 'took'],
  ['Is the recommended flag on? A yes (recommended); B no — B, yes: keep it', 'other'],
  ['Ship it? (A yes, recommended; B no) — 2A', 'took'],
  ['Which? (a, recommended) x; (b) y — Q1A: x', 'took'],
  ['Merge now? — Merge when green (Recommended)', 'took'],
  ['Where? A here (recommended); B there — A separate issue', 'cannotTell'],
  ['May I? A go ahead, assigned (recommended); B wait — A go ahead, assigned', 'took'],
  ['Go? A yes; B no — A', 'cannotTell'],
  ['Go? A yes (recommended); B no (recommended) — A', 'cannotTell'],
  ['Go? A yes (recommended); B no — pending', 'pending'],
  ['Go? — settled: merged by hand', 'settled'],
  ['Is the build green?', 'cannotTell'],
  ['q? — A yes (Recommended); B no', 'cannotTell'],
  ['q? — A yes (Recommended) / B no', 'cannotTell'],
  // Options with no words between them, a bracket after the letter, a comma after the first word.
  ['Which of A, B (recommended) or C? — B', 'took'],
  ['Go? A yes (recommended); B no — B (after the release)', 'other'],
  ['Go? A yes, then merge (recommended); B no — A yes', 'took'],
  // A sentence that starts with "A" is not option A.
  ['A separate flag? A here (recommended); B there — A separate issue', 'cannotTell'],
  // The chosen letter wins over a mark that the answer quotes.
  ['Go? A yes (recommended); B no — B, recommended was not taken', 'other'],
  ['Go? A yes (recommended); B no — 2B, not the (recommended) one', 'other'],
  ['Go? A yes (recommended); B no — B (not A, recommended)', 'other'],
  // The next word is not the option's, so the letter may be a word.
  ['Go? A yes (recommended); B no — B instead of the (recommended) A', 'cannotTell'],
  ['Go? A yes (recommended); B no — B rather than A', 'cannotTell'],
  // A list of options with no answer.
  ['Merge now? — A yes (recommended), B no', 'cannotTell'],
  ['Merge now? — A yes (recommended) or B no?', 'cannotTell'],
  ['Merge now? — (a) yes (recommended), (b) no', 'cannotTell'],
  ['Merge now? — A+B (recommended)', 'cannotTell'],
  // Only the letters that make a list are options.
  ['Which? A x; B y; C both A and B (recommended) — C', 'took'],
  ['Which? A x; B y; C both A and B (recommended) — B', 'other'],
  ['Do what? A keep; B drop, as in plan A (recommended) — B', 'took'],
  ['Where? A here; B A new file (recommended) — B', 'took'],
  ['Is A flag needed? A yes (recommended); B no — A yes', 'took'],
  // Two chosen letters.
  ['Go? A yes (recommended); B no — A, B', 'cannotTell'],
  ['Go? A yes (recommended); B no — A and B', 'cannotTell'],
  ['Go? A yes (recommended); B no — A+B', 'cannotTell'],
  ['Go? A yes (recommended); B no — 2A and B', 'cannotTell'],
  ['Go? A yes (recommended); B no — 1A, 2B', 'cannotTell'],
  ['Go? A yes (recommended); B no — A, a follow-up later', 'took'],
  // A mark that names a letter.
  ['Go? A yes, B no, recommended A — B', 'cannotTell'],
  ['Go? — B, recommended: A', 'cannotTell'],
  // With no letter to go by, an answer that turns something down quotes no choice.
  ['Go? — B, not the (recommended) one', 'cannotTell'],
  ['Merge now? — Instead of merge when green (Recommended), wait', 'cannotTell'],
  ['Merge now? — I would rather wait than merge when green (Recommended)', 'cannotTell'],
  ['Merge now? — Merge the notes when green (Recommended)', 'took'],
  // Long, but still a question.
  [`Go? ${'Many words. '.repeat(90)}A yes (recommended); B no — A`, 'took'],
];

test('an answer is judged only where the line shows the recommended option and the chosen one', () => {
  for (const [text, result] of JUDGED) assert.equal(judge(text), result, text);
});

test('a line too long to be a question is not judged, however it is made', () => {
  for (const part of ['A ', '(A,', ' A.', 'A ,,,,']) {
    const start = Date.now();
    assert.equal(judge(`${part.repeat(40_000)}(recommended)? — A`), 'cannotTell');
    assert.ok(Date.now() - start < 1000, part);
  }
});

test('a made-up line within the limit is judged in time', () => {
  const start = Date.now();
  assert.equal(judge(`${'(A)'.repeat(1500)}${'!'.repeat(4800)}x (recommended)? — A`), 'took');
  assert.ok(Date.now() - start < 1000);
});

test('a made-up review line does not slow the count', () => {
  for (const end of ['\r', '\u2028', '\u2029']) {
    const h = scratch();
    put(join(h, 'r'), 'verify-and-fix/x', [`Reviewed: ${end}`.repeat(20_000), 'Reviewed: a1 — round 1, full, balanced, code-reviewer']);
    const start = Date.now();
    const { rows } = report(h);
    assert.ok(Date.now() - start < 1000);
    assert.equal(rows[0].levels.balanced.loops, 1);
  }
});

const asked = (...texts) => texts.map((text) => `Asked: ${text}`);

test('a ledger with CRLF line ends is judged the same', () => {
  const h = scratch();
  put(join(h, 'r'), 'ship-issue/1', [`${asked('Go? A yes (recommended); B no — A').join()}\r\n`]);
  assert.equal(report(h).rows[0].took, 1);
});

test('lines whose answer cannot be judged are named', () => {
  const h = scratch();
  put(join(h, 'r'), 'ship-issue/1', ['Phase: I3', ...asked('Is the build green?', 'Merge now? — Merge it (Recommended)', 'Keep the old name? — maybe later')]);
  const r = report(h);
  assert.deepEqual(r.unread, [{ file: '~/r/.superpowers/ship-issue/1/ledger.md', why: 'answer', lines: [2, 4] }]);
  assert.deepEqual([r.rows[0].questions, r.rows[0].cannotTell, r.rows[0].took], [3, 2, 1]);
});

// --- questions ---

// One run: a ship-issue ledger and the ship-plan ledger of the same issue.
const oneRun = (issue, plan) => {
  const h = scratch();
  put(join(h, 'r'), 'ship-issue/1', issue);
  put(join(h, 'r'), 'ship-plan/b', ['Phase: 3 | Issue: 1', ...plan]);
  const { rows } = report(h);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].runs, 1);
  return rows[0];
};

test('a question copied into a second ledger of the run is one question', () => {
  const same = asked('Keep the old name? A yes (recommended); B no — A');
  assert.equal(oneRun(same, same).questions, 1);
  const long = asked('1. Q1: Where should the new flag live, in the config or on the command line? — pending');
  assert.equal(oneRun(long, asked('Q1: Where should the flag live? — A')).questions, 1);
  assert.equal(oneRun(asked('1. (Q2) Which name for the new flag? — pending'), asked('Q2: The name? — A')).questions, 1);
});

test('the copy with an answer that can be judged counts, else the first answered one', () => {
  const q = (answer) => asked(`Keep the old name? A yes (recommended); B no — ${answer}`);
  const counts = (row) => [row.questions, row.took, row.other, row.cannotTell, row.pending];
  assert.deepEqual(counts(oneRun(q('pending'), q('A'))), [1, 1, 0, 0, 0]);
  assert.deepEqual(counts(oneRun(q('yes, keep it'), q('A'))), [1, 1, 0, 0, 0]);
  assert.deepEqual(counts(oneRun(q('pending'), q('yes, keep it'))), [1, 0, 0, 1, 0]);
  assert.deepEqual(counts(oneRun(q('B'), q('A'))), [1, 0, 1, 0, 0]);
});

test('a line that says there was no question is none', () => {
  const none = [...asked('none', '(I3 batch) — none (empty batch)', 'I3 batch — empty: no questions', 'batch empty — no marker'),
    ...asked('none.', 'None (nothing to ask)', 'none — the plan settles it', 'none, all settled by the spec',
      'none needed for this issue', 'none yet'),
    'Ruling: recommended option taken: x'];
  const row = oneRun(none, []);
  assert.deepEqual([row.questions, row.runsAsked], [0, 0]);
});

test('a question of a review loop counts for its run, and quoted lines count for none', () => {
  const h = scratch();
  put(join(h, 'r'), 'ship-plan/b', ['Phase: 3 | Issue: 1', 'Ruling: "Asked: Which name? — A" is no question of this run', 'Lesson: "Waiting: batch" was missing']);
  put(join(h, 'r'), 'verify-and-fix/b', [...ONE, ...asked('decision on the cache: keep it? — keep it')]);
  const [row] = report(h).rows;
  assert.deepEqual([row.runs, row.questions, row.cannotTell, row.runsStopped], [1, 1, 1, 0]);
});

test('different questions stay apart', () => {
  assert.equal(oneRun(asked('Keep the old name? — pending'), asked('Ship the docs too? — pending')).questions, 2);
  assert.equal(oneRun(asked('Go? — pending', 'OK? — pending'), []).questions, 2);
});

test('the same words with other numbers are another question', () => {
  const row = oneRun(asked('Merge #12 now? — A'), asked('Merge #15 now? — pending'));
  assert.deepEqual([row.questions, row.pending], [2, 1]);
  // The number of the line itself is not one of them.
  assert.equal(oneRun(asked('3. Merge #12 now? — pending'), asked('Merge #12 now? — A')).questions, 1);
});

test('each refusal of one PR asks a question of its own', () => {
  const again = (k, answer) => `merge PR #70 again after refusal ${k}? Merge method squash merging is not allowed — A: run the merge again, once what refused it is put right (Recommended), B: I merge it by hand — ${answer}`;
  const row = oneRun([], ['Merge refused: PR #70 — refusal 1: Merge method squash merging is not allowed', ...asked(again(1, 'A')),
    'Merge refused: PR #70 — refusal 2: Merge method squash merging is not allowed', ...asked(again(2, 'pending'))]);
  assert.deepEqual([row.questions, row.took, row.pending], [2, 1, 1]);
});

test('the same Q<n> on unlike words is another question', () => {
  assert.equal(oneRun(asked('Q1: Where should the flag live? — A'), asked('Q1: Delete the old branch now? — pending')).questions, 2);
});

test('a question that starts with the word none is a question', () => {
  assert.equal(oneRun(asked('None of the tests pass, skip them? — pending'), []).questions, 1);
});

test('questions per run and the share that took the recommendation', () => {
  const h = scratch();
  put(join(h, 'r'), 'ship-issue/1', asked('Keep the old name? A yes (recommended); B no — A', 'Ship the docs too? A yes (recommended); B no — B'));
  put(join(h, 'r'), 'ship-issue/2', asked('Which colour for the button? — pending'));
  put(join(h, 's'), 'ship-issue/1', asked('Which colour for the button? — settled: read from the file'));
  const [r, s] = report(h).rows;
  assert.deepEqual([r.questions, r.questionsPerRun, r.took, r.other, r.tookPercent, r.pending], [3, 1.5, 1, 1, 50, 1]);
  assert.deepEqual([s.settled, s.tookPercent], [1, null]);
});

// --- runs and stops ---

const QUESTION = 'Keep the old name? A yes (recommended); B no';

test('a run stopped when it sent a batch or a question is pending', () => {
  const h = scratch();
  const r = join(h, 'r');
  put(r, 'ship-issue/1', [...asked(`${QUESTION} — A`), 'Waiting: batch of 1, sent 2026-03-10; heads: none']);
  put(r, 'ship-issue/2', asked(`${QUESTION} — pending`));
  put(r, 'ship-issue/3', asked(`${QUESTION} — A`));
  put(r, 'ship-issue/4', ['Waiting: handoff — the context is large']);
  const [row] = report(h).rows;
  assert.deepEqual([row.runs, row.runsAsked, row.runsStopped, row.stopNotKnown], [4, 3, 2, 1]);
  assert.equal(row.questionsPerRun, 0.8);
});

test('the ledgers of one issue or branch are one run', () => {
  const h = scratch();
  const r = join(h, 'r');
  const runs = () => sum(report(h).rows, 'runs');
  put(r, 'ship-issue/42', ['Phase: I4']);
  put(r, 'ship-plan/feat-x', ['Phase: done | Issue: #42']);
  put(r, 'verify-and-fix/feat-x', ONE);
  assert.equal(runs(), 1);
  put(r, 'ship-plan/fix-y', ['Phase: done | Issue: none']);
  put(r, 'verify-and-fix/fix-y', ONE);
  assert.equal(runs(), 2);
  put(r, 'ship-plan/fix-y2', ['Phase: done | Issue: none']);
  put(r, 'ship-plan/feat-x2', ['Phase: done | Issue: #42']);
  put(r, 'ship-plan/v1', ['Phase: done | Issue: 50']);
  put(r, 'ship-plan/v2', ['Phase: done | Issue: 50']);
  assert.equal(runs(), 4);
  put(r, 'ship-plan/z', ['Phase: 3']);
  put(r, 'verify-and-fix/z', ONE);
  assert.equal(runs(), 5);
  put(r, 'ship-queue/42', ['Phase: 1']);
  assert.equal(runs(), 6);
  put(r, 'ship-issue/PROJ-7', ['Phase: I4']);
  put(r, 'ship-plan/w', ['Phase: 3 | Issue: https://tracker.example/browse/proj-7 | PR: #1']);
  assert.equal(runs(), 7);
  put(join(h, 's'), 'ship-issue/42', ['Phase: I4']);
  assert.equal(runs(), 8);
});

test('the ledgers of a run with no issue are one run', () => {
  const h = scratch();
  const question = asked('Keep the old name? A yes (recommended); B no — A');
  const issue = (branch) => `Phase: I6 | Issue: none | Branch: ${branch} | Spec: x`;
  put(join(h, 'r'), 'ship-issue/export-button', [issue('feature/export-button'), ...question]);
  put(join(h, 'r'), 'ship-plan/feature-export-button', ['Phase: 3 | Plan: x | Issue: none | PR:', ...question]);
  put(join(h, 'r'), 'verify-and-fix/feature-export-button', ONE);
  // Their branches are not made yet.
  put(join(h, 'r'), 'ship-issue/other-idea', [issue('')]);
  put(join(h, 'r'), 'ship-issue/third-idea', [issue('none')]);
  put(join(h, 'r'), 'ship-issue/fourth-idea', [issue('none')]);
  const r = report(h);
  assert.deepEqual([r.rows[0].runs, r.rows[0].questions, r.rows[0].took], [4, 1, 1]);
  assert.deepEqual(r.recurring, []);
});

// How many runs a ship-issue ledger, a ship-plan and a verify-and-fix ledger in the folder `feature-x-1` make.
const joined = (name, head, planIssue, ...more) => {
  const h = scratch();
  put(join(h, 'r'), `ship-issue/${name}`, [`Phase: I6 | ${head}`]);
  put(join(h, 'r'), 'ship-plan/feature-x-1', [`Phase: 3 | Plan: x | Issue: ${planIssue} | PR:`]);
  put(join(h, 'r'), 'verify-and-fix/feature-x-1', ONE);
  for (const [rel, lines] of more) put(join(h, 'r'), rel, lines);
  return report(h).rows[0].runs;
};

test('a run is one, whichever of its ledgers names the issue', () => {
  assert.equal(joined('K-1', 'Issue: K-1 | Branch: feature/x/1 | Spec: s', 'K-1'), 1);
  // The tracker could not be reached when ship-plan started.
  assert.equal(joined('K-1', 'Issue: K-1 | Branch: feature/x/1 | Spec: s', 'none'), 1);
  // The issue was made after the spec.
  assert.equal(joined('slug', 'Issue: none | Branch: feature/x/1 | Spec: s', 'K-1'), 1);
  // ship-plan named its folder otherwise, and ship-issue wrote it down.
  assert.equal(joined('K-1', 'Issue: K-1 | Branch: fix/y | ship-plan ledger: /r/.superpowers/ship-plan/feature-x-1/ledger.md', 'none'), 1);
  // The review loop ran before ship-plan had a ledger: no ship-plan ledger of the folder.
  const h = scratch();
  put(join(h, 'r'), 'ship-issue/K-1', ['Phase: I6 | Issue: K-1 | Branch: fix/y']);
  put(join(h, 'r'), 'verify-and-fix/fix-y', ONE);
  assert.equal(report(h).rows[0].runs, 1);
});

test('two issues on one branch are two runs, each with its own ledgers', () => {
  const other = ['ship-issue/K-2', ['Phase: I6 | Issue: K-2 | Branch: feature/x/1']];
  assert.equal(joined('K-1', 'Issue: K-1 | Branch: feature/x/1', 'K-1', other), 2);
  assert.equal(joined('K-1', 'Issue: K-1 | Branch: feature/x/1', 'none', other), 2);
  // The question of the issue that ship-plan names stands in both ledgers of its run.
  const h = scratch();
  const question = asked('Keep the old name? A yes (recommended); B no — A');
  put(join(h, 'r'), 'ship-issue/K-1', ['Phase: I6 | Issue: K-1 | Branch: x', ...question]);
  put(join(h, 'r'), 'ship-issue/K-2', ['Phase: I6 | Issue: K-2 | Branch: x']);
  put(join(h, 'r'), 'ship-plan/x', ['Phase: 3 | Issue: K-1', ...question]);
  assert.equal(report(h).rows[0].questions, 1);
});

test('a run is in the period of its first ledger, a loop in its own', () => {
  for (const [issueAt, loopAt] of [['03', '05'], ['05', '03']]) {
    const h = scratch();
    put(join(h, 'r'), 'ship-issue/k', ['Phase: I4'], `2026-${issueAt}-10T12:00:00Z`);
    put(join(h, 'r'), 'verify-and-fix/k', ONE, `2026-${loopAt}-10T12:00:00Z`);
    assert.deepEqual(report(h).rows.map((row) => [row.period, row.runs, row.loops]), [
      ['2026-03', 1, loopAt === '03' ? 1 : 0],
      ['2026-05', 0, loopAt === '05' ? 1 : 0],
    ].filter(([, runs, loops]) => runs || loops));
  }
});

// --- recurring ---

const SIGN_IN = [
  'Sign in on the test site with the test user after the merge? A yes (recommended); B no — A',
  'Sign in on the test site as the test user? — pending',
  'May I sign in on the test site with the test user? — pending',
];

// Each entry is one run: [repo, issue, the lines, the ledger's day in March].
const many = (...runs) => {
  const h = scratch();
  for (const [repo, issue, lines, day = 10] of runs) put(join(h, repo), `ship-issue/${issue}`, lines, `2026-03-${day}T12:00:00Z`);
  const { out } = main([], { cwd: h, home: h });
  return { out, recurring: JSON.parse(out).recurring };
};
const at = (repo, issue, line) => `~/${repo}/.superpowers/ship-issue/${issue}/ledger.md:${line}`;

test('one question worded three ways is one recurring entry, with its newest wording', () => {
  const runs = (days) => many(
    ['x', 1, ['Phase: I3', ...asked(SIGN_IN[0])], days[0]],
    ['x', 2, asked(SIGN_IN[1]), days[1]],
    ['y', 3, ['Phase: I3', 'Ruling: x', ...asked(SIGN_IN[2])], days[2]],
  ).recurring;
  const entry = { runs: 3, repos: 2, example: SIGN_IN[2], at: [at('x', 1, 2), at('x', 2, 1), at('y', 3, 3)] };
  assert.deepEqual(runs([10, 11, 12]), [entry]);
  assert.deepEqual(runs([12, 11, 10]), [{ ...entry, example: SIGN_IN[0] }]);
});

test('two wordings in one run only do not recur', () => {
  assert.deepEqual(many(['x', 1, asked(SIGN_IN[0], SIGN_IN[1])]).recurring, []);
});

test('only a question of two runs or more is listed', () => {
  const branch = asked('Delete the old branch now? — pending');
  assert.equal(many(['x', 1, branch], ['x', 2, branch]).recurring.length, 1);
  const once = many(['x', 1, branch], ['x', 2, asked('Which colour should the button be? — pending')]);
  assert.deepEqual(once.recurring, []);
  assert.ok(!once.out.includes('branch'), once.out);
});

test('a question of fewer than three words is not compared', () => {
  assert.deepEqual(many(['x', 1, asked('Merge now? — pending')], ['x', 2, asked('Merge now? — pending')]).recurring, []);
});

test('alike questions chain into one group, and the group of most runs is first', () => {
  const q = (words) => asked(`${words}? — pending`);
  const { recurring } = many(
    ['x', '0a', q('Restart the worker')],
    ['x', '0b', q('Restart the worker')],
    // The first and the second share one word of five; the third shares half with each.
    ['x', 1, q('Alpha bravo charlie')],
    ['x', 2, q('Charlie delta echo')],
    ['x', 3, q('Bravo charlie delta')],
  );
  assert.deepEqual(recurring.map((e) => [e.runs, e.at[0]]), [[3, at('x', 1, 1)], [2, at('x', '0a', 1)]]);
});

test('an example is cut at 200 characters', () => {
  const long = asked(`Keep the ${'very '.repeat(50)}old name? — pending`.padEnd(300, '.'));
  assert.equal(long[0].length, 'Asked: '.length + 300);
  assert.equal(many(['x', 1, long], ['x', 2, long]).recurring[0].example.length, 200);
});
