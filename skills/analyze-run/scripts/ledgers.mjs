// Counts over many ship runs: reads the ledgers of ship-issue, ship-plan, ship-queue and
// verify-and-fix under the given folders (the home folder when none is given) and prints JSON.
// Node built-ins only; it reads and never writes a file.
//
//   node ledgers.mjs [--cut <time>]… [<folder>…]
//
// A time is `yyyy-mm-dd` (local midnight) or an ISO time with `Z` or an offset.

import { readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const USAGE = 'Usage: node ledgers.mjs [--cut <time>]… [<folder>…]';
const KINDS = ['ship-issue', 'ship-plan', 'verify-and-fix', 'ship-queue'];
const TIME = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/;
const ROUND = /^Reviewed: .*?\bround (\d+)/gm;
const LEVEL = /^(?:Profile: |Ruling: profile (?:fast|balanced|thorough) → )(fast|balanced|thorough)\b/gm;
// The lists with one entry to a line, so that output cut off still shows whole rows.
const LISTS = ['rows', 'recurring', 'unreadable', 'copiesDiffer', 'unread'];

export function main(argv, { cwd, home }) {
  const args = readArgs(argv, cwd);
  if (args.error) return { code: 2, out: '', err: `${USAGE} — ${args.error}\n` };
  // .native gives the case on disk, as the path in a worktree's .git has it.
  const root = realpathSync.native(home);
  const tilde = (p) => (p === root || p.startsWith(root + sep) ? `~${p.slice(root.length)}` : p);
  const folders = args.folders.length ? args.folders : [root];
  const { ledgers, read, older, unreadable, copiesDiffer } = readLedgers(folders, tilde);

  const cuts = [...args.cuts].sort((a, b) => a.at - b.at);
  const rows = new Map();
  const rowOf = (repo, start) => {
    const period = periodOf(start, cuts);
    const key = `${repo}\n${period}`;
    if (!rows.has(key)) rows.set(key, { start, row: emptyRow(repo, period) });
    return rows.get(key).row;
  };

  const unread = [];
  for (const { file, repo, kind, text, start } of ledgers) {
    if (kind !== 'verify-and-fix') continue;
    const loop = loopOf(text);
    countLoop(rowOf(repo, start), loop);
    if (loop.rounds === null) unread.push({ file, why: 'no round' });
  }
  // Periods do not overlap, so any start of a row places it in time.
  const sorted = [...rows.values()]
    .sort((a, b) => (a.row.repo === b.row.repo ? a.start - b.start : a.row.repo < b.row.repo ? -1 : 1))
    .map(({ row }) => row);
  for (const row of sorted) {
    for (const counts of [row, ...Object.values(row.levels)]) {
      counts.round3Percent = percent(counts.round3, counts.loops - counts.noRound);
    }
  }

  const report = {
    v: 1,
    folders: folders.map(tilde),
    cuts: args.cuts.map((c) => c.text),
    ledgers: { read, distinct: ledgers.length },
    rows: sorted,
    recurring: [],
    olderFolders: Object.fromEntries([...older].sort()),
    unreadable,
    copiesDiffer,
    unread,
  };
  return { code: 0, out: format(report), err: '' };
}

// --- Arguments ---

function readArgs(argv, cwd) {
  const cuts = [];
  const folders = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--cut') {
      const text = argv[++i];
      if (text === undefined) return { error: `no time after: ${arg}` };
      const at = timeOf(text);
      if (at === null) return { error: `not a time: ${text}` };
      cuts.push({ text, at });
    } else if (arg.startsWith('-')) {
      return { error: `unknown flag: ${arg}` };
    } else {
      const folder = folderAt(resolve(cwd, arg));
      if (folder === null) return { error: `not a folder: ${arg}` };
      folders.push(folder);
    }
  }
  return { cuts, folders };
}

function timeOf(text) {
  const match = TIME.exec(text);
  if (!match) return null;
  const day = text.slice(0, 10);
  const [y, m, d] = day.split('-').map(Number);
  // Date.parse rolls 30 February over.
  if (new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10) !== day) return null;
  const at = Date.parse(match[1] ? text : `${text}T00:00`);
  return Number.isNaN(at) ? null : at;
}

function folderAt(path) {
  try {
    const real = realpathSync.native(path);
    return statSync(real).isDirectory() ? real : null;
  } catch {
    return null;
  }
}

// --- Ledgers ---

const skipped = (name) => name === 'node_modules' || name === 'Library'
  || (name.startsWith('.') && name !== '.claude' && name !== '.superpowers');

// No symlink is followed: a Dirent of one is neither a directory nor a file.
function walk(dir, found, unreadable) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    unreadable.add(dir);
    return;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skipped(entry.name)) walk(path, found, unreadable);
    } else if (entry.name === 'ledger.md' && entry.isFile() && path.split(sep).includes('.superpowers')) {
      found.add(path);
    }
  }
}

// The repo of a checkout: a worktree's is its main checkout.
function repoOf(checkout) {
  let git = '';
  try {
    git = readFileSync(join(checkout, '.git'), 'utf8');
  } catch {
    // A main checkout (.git is a folder) or no checkout at all.
  }
  const gitdir = /^gitdir: (.+?)\r?$/m.exec(git)?.[1];
  if (gitdir) {
    const parts = resolve(checkout, gitdir).split(sep);
    if (parts.at(-3) === '.git' && parts.at(-2) === 'worktrees') return parts.slice(0, -3).join(sep);
  }
  const at = checkout.indexOf(`${sep}.claude${sep}worktrees${sep}`);
  return at < 0 ? checkout : checkout.slice(0, at);
}

// One ledger per repo, kind and name, with the text of its longest copy and the earliest time of any.
function readLedgers(folders, tilde) {
  const found = new Set();
  const unreadable = new Set();
  for (const folder of folders) walk(folder, found, unreadable);

  const copies = new Map();
  const older = new Map();
  for (const path of found) {
    const parts = path.split(sep);
    const at = parts.indexOf('.superpowers');
    const below = parts.slice(at + 1, -1);
    const k = below.findIndex((p) => KINDS.includes(p));
    const name = k < 0 ? '' : below.slice(k + 1).join('-');
    if (!name) {
      const under = below[0] ?? '.';
      older.set(under, (older.get(under) ?? 0) + 1);
      continue;
    }
    let copy;
    try {
      const own = statSync(path);
      copy = {
        path,
        file: tilde(path),
        text: readFileSync(path, 'utf8').replaceAll('\r\n', '\n'),
        times: [own.birthtimeMs, statSync(dirname(path)).birthtimeMs, own.mtimeMs],
      };
    } catch {
      unreadable.add(path);
      continue;
    }
    const repo = tilde(repoOf(parts.slice(0, at).join(sep) || sep));
    const key = [repo, below[k], name].join('\0');
    if (!copies.has(key)) copies.set(key, { repo, kind: below[k], name, all: [] });
    copies.get(key).all.push(copy);
  }

  const copiesDiffer = [];
  const ledgers = [];
  let read = 0;
  for (const { repo, kind, name, all } of copies.values()) {
    const start = Math.min(...all.flatMap((c) => c.times).filter((t) => t > 0));
    // Every time is 0: no period can be given.
    if (start === Infinity) {
      for (const copy of all) unreadable.add(copy.path);
      continue;
    }
    read += all.length;
    const [longest, ...rest] = all.sort((a, b) => b.text.length - a.text.length);
    for (const other of rest) {
      if (!longest.text.startsWith(other.text)) copiesDiffer.push([longest.file, other.file]);
    }
    ledgers.push({ file: longest.file, repo, kind, name, text: longest.text, start });
  }
  return { ledgers, read, older, unreadable: [...unreadable].map(tilde).sort(), copiesDiffer };
}

// --- Counts ---

function periodOf(start, cuts) {
  if (!cuts.length) {
    const day = new Date(start);
    return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}`;
  }
  const last = cuts.findLast((c) => start >= c.at);
  return last ? `from ${last.text}` : `before ${cuts[0].text}`;
}

const emptyRow = (repo, period) => ({
  repo, period,
  loops: 0, noRound: 0, rounds: {}, round3: 0, round3Percent: null, redesign: 0, notDone: 0, levels: {},
  runs: 0, runsAsked: 0, runsStopped: 0, stopNotKnown: 0,
  questions: 0, questionsPerRun: null, took: 0, other: 0, tookPercent: null, cannotTell: 0, settled: 0, pending: 0,
});

// A verify-and-fix ledger is one loop. Its level is the one it ended at.
function loopOf(text) {
  const rounds = [...text.matchAll(ROUND)].map((m) => Number(m[1]));
  return {
    rounds: rounds.length ? Math.max(...rounds) : null,
    redesign: /^Ruling: redesign(?! not )/m.test(text),
    notDone: !/^(?:Done|Stopped): /m.test(text),
    level: [...text.matchAll(LEVEL)].at(-1)?.[1] ?? 'not given',
  };
}

function countLoop(row, { rounds, redesign, notDone, level }) {
  row.levels[level] ??= { loops: 0, noRound: 0, round3: 0, round3Percent: null };
  for (const counts of [row, row.levels[level]]) {
    counts.loops++;
    if (rounds === null) counts.noRound++;
    else if (rounds >= 3) counts.round3++;
  }
  if (rounds !== null) row.rounds[rounds] = (row.rounds[rounds] ?? 0) + 1;
  if (redesign) row.redesign++;
  if (notDone) row.notDone++;
}

const percent = (n, of) => (of ? Math.round((100 * n) / of) : null);

function format(report) {
  const lines = Object.entries(report).map(([key, value]) => {
    const json = LISTS.includes(key) && value.length
      ? `[\n${value.map((v) => JSON.stringify(v)).join(',\n')}\n]`
      : JSON.stringify(value);
    return `"${key}":${json}`;
  });
  return `{\n${lines.join(',\n')}\n}\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const { code, out, err } = main(process.argv.slice(2), { cwd: process.cwd(), home: homedir() });
    process.stdout.write(out);
    process.stderr.write(err);
    process.exitCode = code;
  } catch (e) {
    process.stderr.write(`ledgers.mjs: ${e.message}\n`);
    process.exitCode = 1;
  }
}
