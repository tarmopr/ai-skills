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
const ROUND = /\bround (\d+)/;
// A review with no number on purpose.
const AFTER_CAP = /\bafter (?:the )?cap\b/;
// A level, in a review line only as a field of its own: `Reviewed: a — round 1, full, balanced (risk diff), …`.
const LEVEL = /^(?:Profile: |Ruling: profile (?:fast|balanced|thorough) (?:→|->) |Reviewed: (?:[^,\n\r\u2028\u2029]*, ){1,3}?(?=\w+ *(?:$|[,:;(—])))(fast|balanced|thorough)\b/gm;
// An answer. A mark stands by the recommended option; an option letter is A–E as a word, or (a)–(e).
const MARK = /[(\[,]\s*recommended\b/gi;
// [3] is the option's first word; it is only looked at, so that `A, B` gives both letters.
const OPTION = /(?:^|[\s(])(?:([A-E])(?=[.:),]|\s)|(?<=\()([a-e])(?=[,)]))(?=[.:),]*\s*(\S*))/g;
const ANSWER = /^["“]?(Q?\d+\s*)?([A-E])(?=$|[,:;.)"”]|\s(\S+))/;
// A letter after a separator: a second option of a list, or a second choice.
const NEXT_LETTER = String.raw`(?:[,;/+&]|\b(?:and|or)\b)\s*(?:(?:Q?\d+\s*)?\(?[A-E]|\([a-e](?=[,)]))(?![\p{L}\p{N}])`;
const SECOND_OPTION = new RegExp(NEXT_LETTER, 'u');
const SECOND_CHOICE = new RegExp(`^\\s*${NEXT_LETTER}`, 'u');
// What follows a mark that names its option: `recommended A`, `recommended: (b)`.
const NAMED = /^\s*[:=]?\s*(?:option\s+)?(?:\(?[A-E]|\([a-e]\))(?![\p{L}\p{N}])/u;
// Longer than any question; the patterns here take seconds on 100 KB.
const LONGEST = 10_000;
const NOT_A_QUESTION = /^(?:none\b(?![^?]*\?)|\(?I3 batch\)? — (?:none|empty)\b|batch empty\b)/i;
// An answer with one of these may turn down what it quotes.
const TURNS_DOWN = /\b(?:not|instead|rather)\b/i;
const NUMBER = /^(?:\d+\.\s*)?[(\[]?Q(\d+)\b/;
// The line's own number and `Q<n>`, which say nothing about what is asked.
const LEAD = /^(?:[(\[]?\d+[.)\]]\s*)?(?:[(\[]?Q\d+[)\]]?[.:]?\s*)?/;
// The lists with one entry to a line, so that output cut off still shows whole rows.
const LISTS = ['rows', 'recurring', 'unreadable', 'copiesDiffer', 'unread'];

// For sorting by a text.
const textOrder = (a, b) => (a < b ? -1 : 1);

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
    if (loop.unnumbered.length) unread.push({ file, why: 'review without a round number', lines: loop.unnumbered });
  }

  const asked = [];
  const unjudged = new Map();
  for (const [key, run] of runsOf(ledgers)) {
    const questions = questionsOf(run.ledgers);
    countRun(rowOf(run.repo, run.start), run.ledgers, questions);
    for (const question of questions) {
      asked.push({ ...question, run: key, repo: run.repo });
      if (question.result !== 'cannotTell') continue;
      if (!unjudged.has(question.file)) unjudged.set(question.file, []);
      unjudged.get(question.file).push(question.line);
    }
  }
  for (const [file, lines] of unjudged) unread.push({ file, why: 'answer', lines: lines.sort((a, b) => a - b) });

  // Periods do not overlap, so any start of a row places it in time.
  const sorted = [...rows.values()]
    .sort((a, b) => (a.row.repo === b.row.repo ? a.start - b.start : textOrder(a.row.repo, b.row.repo)))
    .map(({ row }) => row);
  for (const row of sorted) {
    for (const counts of [row, ...Object.values(row.levels)]) {
      counts.round3Percent = percent(counts.round3, counts.loops - counts.noRound);
    }
    row.questionsPerRun = row.runs ? Math.round((10 * row.questions) / row.runs) / 10 : null;
    row.tookPercent = percent(row.took, row.took + row.other);
  }

  const report = {
    v: 1,
    folders: folders.map(tilde),
    cuts: args.cuts.map((c) => c.text),
    ledgers: { read, distinct: ledgers.length },
    rows: sorted,
    recurring: recurringOf(asked),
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
  || (name.startsWith('.') && !['.claude', '.superpowers', '.worktrees'].includes(name));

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

// The folders that worktrees are made in.
const WORKTREES = [`${sep}.claude${sep}worktrees${sep}`, `${sep}.worktrees${sep}`];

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
  const folder = WORKTREES.find((w) => checkout.includes(w));
  return folder ? checkout.slice(0, checkout.indexOf(folder)) : checkout;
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
    const kindAt = below.findIndex((p) => KINDS.includes(p));
    const name = kindAt < 0 ? '' : below.slice(kindAt + 1).join('-');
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
        // An in-place edit makes a new file, so the folder may be older than its ledger. A copy is a
        // new file in a new folder, and may keep the time of the last change.
        times: [own.birthtimeMs, statSync(dirname(path)).birthtimeMs, own.mtimeMs],
      };
    } catch {
      unreadable.add(path);
      continue;
    }
    const repo = tilde(repoOf(parts.slice(0, at).join(sep) || sep));
    const key = [repo, below[kindAt], name].join('\0');
    if (!copies.has(key)) copies.set(key, { repo, kind: below[kindAt], name, all: [] });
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
  loops: 0, noRound: 0, unnumbered: 0, rounds: {}, round3: 0, round3Percent: null, redesign: 0, notDone: 0, levels: {},
  runs: 0, runsAsked: 0, runsStopped: 0, stopNotKnown: 0,
  questions: 0, questionsPerRun: null, took: 0, other: 0, tookPercent: null, cannotTell: 0, settled: 0, pending: 0,
});

// A verify-and-fix ledger is one loop. Its level is the one it ended at.
function loopOf(text) {
  const reviews = text.split('\n').flatMap((line, i) => {
    if (!line.startsWith('Reviewed: ')) return [];
    // After the next colon come findings, which may speak of the cap too.
    const head = line.slice('Reviewed: '.length).split(': ', 1)[0];
    return [{ line: i + 1, round: ROUND.exec(line)?.[1], afterCap: AFTER_CAP.test(head) }];
  });
  const rounds = reviews.filter((r) => r.round).map((r) => Number(r.round));
  return {
    // The highest, not the last: a later call on the branch starts at round 1 again.
    rounds: rounds.length ? Math.max(...rounds) : null,
    // With no number at all, the whole loop is `no round`.
    unnumbered: rounds.length ? reviews.filter((r) => !r.round && !r.afterCap).map((r) => r.line) : [],
    // `Ruling: redesign not owed` is none.
    redesign: /^Ruling: redesign(?! not )/m.test(text),
    notDone: !/^(?:Done|Stopped): /m.test(text),
    level: [...text.matchAll(LEVEL)].at(-1)?.[1] ?? 'not given',
  };
}

function countLoop(row, { rounds, unnumbered, redesign, notDone, level }) {
  row.levels[level] ??= { loops: 0, noRound: 0, round3: 0, round3Percent: null };
  for (const counts of [row, row.levels[level]]) {
    counts.loops++;
    if (rounds === null) counts.noRound++;
    else if (rounds >= 3) counts.round3++;
  }
  if (rounds !== null) row.rounds[rounds] = (row.rounds[rounds] ?? 0) + 1;
  if (unnumbered.length) row.unnumbered++;
  if (redesign) row.redesign++;
  if (notDone) row.notDone++;
}

const percent = (n, of) => (of ? Math.round((100 * n) / of) : null);

// --- Runs and questions ---

// A field of a ledger's first line.
const headOf = (text, field) => new RegExp(`(?:^|\\|)\\s*${field}:([^|]*)`).exec(text.split('\n', 1)[0])?.[1].trim();

// The issue of a ship-plan ledger's first line, if it has one.
function issueOf({ text }) {
  const issue = headOf(text, 'Issue')?.split(/[/#]/).at(-1);
  return issue === 'none' ? undefined : issue || undefined;
}

// Gives the run of a ledger. A ship-issue ledger is named after its issue, or with no issue a slug; the
// ship-plan and verify-and-fix ledgers of its run after the branch. Either side may be the only one
// that names the issue, so they are joined by the folder that the ship-issue ledger names. An issue in
// ship-plan that has a ship-issue ledger comes first: two issues may share a branch.
function runNames(ledgers) {
  const at = (repo, name) => `${repo}\0${name.toLowerCase()}`;
  const issues = new Set();
  const named = new Map();
  for (const { kind, repo, name, text } of ledgers) {
    if (kind !== 'ship-issue') continue;
    issues.add(at(repo, name));
    const branch = headOf(text, 'Branch')?.replaceAll('/', '-');
    const folder = /ship-plan\/([^/|]+)\/ledger\.md/.exec(headOf(text, 'ship-plan ledger'))?.[1];
    for (const n of [branch, folder]) if (n) named.set(at(repo, n), name);
  }
  const plans = new Map();
  for (const ledger of ledgers) {
    if (ledger.kind !== 'ship-plan') continue;
    const here = at(ledger.repo, ledger.name);
    const issue = issueOf(ledger);
    plans.set(here, issue && issues.has(at(ledger.repo, issue)) ? issue : named.get(here) ?? issue ?? ledger.name);
  }
  return ({ kind, repo, name }) => {
    const byBranch = kind === 'ship-plan' || kind === 'verify-and-fix';
    return (byBranch && (plans.get(at(repo, name)) ?? named.get(at(repo, name)))) || name;
  };
}

// A run is an issue, without one a branch; a queue is a run of its own.
// Its ledgers come in the order their questions are read: by kind, then by name.
function runsOf(ledgers) {
  const runNameOf = runNames(ledgers);
  const runs = new Map();
  const ordered = [...ledgers].sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || textOrder(a.name, b.name));
  for (const ledger of ordered) {
    const { repo, kind, start } = ledger;
    const runKey = [repo, kind === 'ship-queue' ? 'queue' : 'issue', runNameOf(ledger).toLowerCase()].join('\0');
    if (!runs.has(runKey)) runs.set(runKey, { repo, start, ledgers: [] });
    const run = runs.get(runKey);
    run.start = Math.min(run.start, start);
    run.ledgers.push(ledger);
  }
  return runs;
}

// What `text`, the rest of an `Asked: ` line, says about the answer. Nothing is guessed.
export function judge(text) {
  if (text.includes(' — pending')) return 'pending';
  if (text.includes(' — settled')) return 'settled';
  const at = text.lastIndexOf(' — ');
  if (at < 0 || text.length > LONGEST) return 'cannotTell';
  const question = text.slice(0, at);
  const tail = text.slice(at + 3);
  const answer = ANSWER.exec(tail);
  const marks = marksIn(question);
  // With a letter chosen and one option marked, the letters decide, whatever else the answer quotes.
  if (answer && marks.length === 1) return byLetters(question, marks[0], answer, tail);
  return quotesMarked(tail) ? 'took' : 'cannotTell';
}

const marksIn = (text) => [...text.matchAll(MARK)];

const namesLetter = (text, mark) => NAMED.test(text.slice(mark.index + mark[0].length));

// The answer quotes the one marked option, is no list of options and turns nothing down.
function quotesMarked(answer) {
  const marks = marksIn(answer);
  return marks.length === 1 && !namesLetter(answer, marks[0]) && !SECOND_OPTION.test(answer) && !TURNS_DOWN.test(answer);
}

function byLetters(question, mark, answer, tail) {
  const [chosen, number, letter, next] = answer;
  if (namesLetter(question, mark) || SECOND_CHOICE.test(tail.slice(chosen.length))) return 'cannotTell';
  const options = optionsOf(question);
  // `A separate issue` is not option A: with no number, the next word must be the option's.
  if (!number && next && !next.startsWith('(') && options.find((o) => o.letter === letter)?.word !== bare(next)) {
    return 'cannotTell';
  }
  const recommended = options.findLast((o) => o.at < mark.index);
  if (!recommended) return 'cannotTell';
  return recommended.letter === letter ? 'took' : 'other';
}

// The options are a list in order, and prose holds letters too: of the letters found, the longest
// run A, B, C, …, and of runs equally long the last one.
function optionsOf(question) {
  const found = [...question.matchAll(OPTION)]
    .map((m) => ({ at: m.index, letter: (m[1] ?? m[2]).toUpperCase(), word: bare(m[3]) }));
  let best = [];
  found.forEach((first, i) => {
    if (first.letter !== 'A') return;
    const list = [first];
    for (const option of found.slice(i + 1)) {
      if (option.letter === 'ABCDE'[list.length]) list.push(option);
    }
    if (list.length >= best.length) best = list;
  });
  return best;
}

const bare = (word) => word.replace(/(?<![.,:;!?)"”])[.,:;!?)"”]+$/, '');

// One question per line, or per set of lines that are copies of it.
function questionsOf(ledgers) {
  const lines = ledgers.flatMap(({ file, text, start }) => text.split('\n').flatMap((line, i) => {
    if (!line.startsWith('Asked: ')) return [];
    const asked = line.slice('Asked: '.length);
    if (NOT_A_QUESTION.test(asked)) return [];
    const compared = asked.split(/\?| — /, 1)[0].replace(LEAD, '');
    return [{
      file, line: i + 1, start, text: asked,
      words: new Set(compared.toLowerCase().match(/\p{L}{3,}/gu)),
      digits: (compared.match(/\d+/g) ?? []).sort().join(),
      number: NUMBER.exec(asked)?.[1],
      result: judge(asked),
    }];
  }));
  return chain(lines, sameQuestion).map((copies) => copies.find((q) => q.result === 'took' || q.result === 'other')
    ?? copies.find((q) => q.text.includes(' — ') && q.result !== 'pending')
    ?? copies[0]);
}

const shared = (a, b) => [...a.words].filter((w) => b.words.has(w)).length;

// By `Q<n>`, when half the words of the shorter one are in both; else by the same words and numbers.
const sameQuestion = (a, b) => (a.number !== undefined && a.number === b.number
    && 2 * shared(a, b) >= Math.min(a.words.size, b.words.size))
  || (a.words.size > 0 && a.words.size === b.words.size && shared(a, b) === a.words.size && a.digits === b.digits);

// At least half of all the words of both are in both.
const alike = (a, b) => 2 * shared(a, b) >= a.words.size + b.words.size - shared(a, b);

// Items that are alike, straight or through others, are one group, in the items' order.
function chain(items, isAlike) {
  const label = items.map((_, i) => i);
  for (let i = 1; i < items.length; i++) {
    for (let j = 0; j < i; j++) {
      if (label[i] === label[j] || !isAlike(items[j], items[i])) continue;
      const from = label[i];
      label.forEach((l, k) => {
        if (l === from) label[k] = label[j];
      });
    }
  }
  const groups = new Map();
  items.forEach((item, i) => {
    if (!groups.has(label[i])) groups.set(label[i], []);
    groups.get(label[i]).push(item);
  });
  return [...groups.values()];
}

function countRun(row, ledgers, questions) {
  // Not `Waiting: handoff`: that is also written with no question.
  const stopped = ledgers.some((l) => /^Waiting: batch/m.test(l.text)) || questions.some((q) => q.result === 'pending');
  row.runs++;
  if (questions.length) row.runsAsked++;
  if (stopped) row.runsStopped++;
  else if (questions.length) row.stopNotKnown++;
  row.questions += questions.length;
  for (const { result } of questions) row[result]++;
}

// The questions that two runs or more asked, in any words alike. Fewer than three
// words (of three letters or more) say too little.
function recurringOf(questions) {
  const compared = questions.filter((q) => q.words.size >= 3)
    .sort((a, b) => (a.file === b.file ? a.line - b.line : textOrder(a.file, b.file)));
  return chain(compared, alike)
    .map((group) => ({
      runs: new Set(group.map((q) => q.run)).size,
      repos: new Set(group.map((q) => q.repo)).size,
      example: group.reduce((newest, q) => (q.start > newest.start ? q : newest)).text.slice(0, 200),
      at: group.map((q) => `${q.file}:${q.line}`),
    }))
    .filter((entry) => entry.runs >= 2)
    .sort((a, b) => b.runs - a.runs || textOrder(a.at[0], b.at[0]));
}

// Ledger text may hold characters that move the terminal's cursor, turn the text around or are not seen.
const escaped = (json) => json.replace(/[\u007f-\u009f\u2800\p{Cf}\p{DI}\p{Zl}\p{Zp}]|(?! )\p{Zs}/gu,
  (c) => c.split('').map((unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`).join(''));

function format(report) {
  const lines = Object.entries(report).map(([key, value]) => {
    const json = LISTS.includes(key) && value.length
      ? `[\n${value.map((v) => JSON.stringify(v)).join(',\n')}\n]`
      : JSON.stringify(value);
    return `"${key}":${json}`;
  });
  return escaped(`{\n${lines.join(',\n')}\n}\n`);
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
