// The user's answers that no ledger shows as used yet: kept for the issue's next run in
// <git dir>/ship-backlog/answers/<KEY>.md, as the ship runner keeps its answers: outside every checkout
// and never named to a child. A child runs as the same user and can find them, so a file counts only
// when it is what this script wrote:
//  - while a run lives, its memory decides (restore): when a child ends, whatever is not as before is
//    moved aside and the script's own text is written back;
//  - for a script that was killed, the record beside the store does (readStore): the hash of each file,
//    written with it. A child that forges both a file and its hash, and whose script is killed before
//    the child ends, is not found out.
import { createHash } from 'node:crypto';
import { chmodSync, lstatSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeDir, readAnswers } from '../../ship-plan/scripts/runner-lib.mjs';
import { unusedName } from '../../ship-plan/scripts/runner.mjs';
import { folderName } from './backlog-lib.mjs';

// The line above each comment's text. Every line of the text itself begins with `>` (answersText), so
// nothing that a comment says can pass for one.
const COMMENT_LINE = /^Comment ([^\s,]+), read (\S.*?):\s*$/;
const LINE_ENDS = /\r\n|[\n\r\v\f\u0085\u2028\u2029]/;
const startsWithComment = (text) => COMMENT_LINE.test(text.split(/\r?\n/).find((l) => l.trim()) ?? '');

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const oneWord = (v) => typeof v === 'string' && /^[^\s,]+$/.test(v);
const isTime = (v) => typeof v === 'string' && v !== '' && v === v.trim() && !LINE_ENDS.test(v);
const isAnswer = (a) => isObject(a) && oneWord(a.id) && isTime(a.time) && typeof a.text === 'string';
// Whether v is the list of an issue's questions, each with its answers.
export const isQuestions = (v) => Array.isArray(v) && v.every((q) => isObject(q) && typeof q.text === 'string'
  && ['triage', 'child', 'session'].includes(q.for) && (q.answers === undefined || (Array.isArray(q.answers) && q.answers.every(isAnswer))));

// The answers in an issue's questions as the text its child gets, or null: each comment once, with its
// newest text, the oldest comment first.
export function answersText(questions) {
  if (!isQuestions(questions ?? [])) throw new Error('state.json: the questions of the issue do not have the right form');
  const byId = new Map();
  for (const a of (questions ?? []).flatMap((q) => q.answers ?? [])) {
    if (!byId.has(a.id) || Date.parse(a.time) > Date.parse(byId.get(a.id).time)) byId.set(a.id, a);
  }
  const quoted = (text) => text.split(LINE_ENDS).map((l) => (l ? `> ${l}` : '>')).join('\n');
  return [...byId.values()].sort((a, b) => Date.parse(a.time) - Date.parse(b.time) || 0)
    .map(({ id, time, text }) => `Comment ${id}, read ${time}:\n${quoted(text)}\n`).join('\n') || null;
}

// Whether a ledger says of every comment in the text that it was used.
export function allUsed(text, ledgers) {
  const lines = new Set(ledgers.flatMap((l) => l.lines.map((x) => x.trim())));
  return text.split(/\r?\n/).map((l) => COMMENT_LINE.exec(l)).filter(Boolean)
    .every(([, id, time]) => lines.has(`Answers used: comment ${id}, read ${time}`));
}

// The kept text without the comments that are in the given one too (an edited comment), then the
// given text as it is.
export function joinAnswers(kept, given) {
  if (!kept || !given) return given ?? kept ?? null;
  const ids = new Set(given.split(/\r?\n/).map((l) => COMMENT_LINE.exec(l)?.[1]).filter(Boolean));
  let drop = false;
  const left = kept.split('\n').filter((l) => {
    const m = COMMENT_LINE.exec(l);
    if (m) drop = ids.has(m[1]);
    return !drop;
  }).join('\n').trimEnd();
  return left ? `${left}\n\n${given}` : given;
}

// ---- the store

const folder = (main) => join(main, '.git', 'ship-backlog');
const store = (main) => join(folder(main), 'answers');
const record = (main) => join(folder(main), 'answers.json');
const fileName = (key) => `${folderName(key)}.md`;
export const answersFile = (main, key) => join(store(main), fileName(key));
const hash = (text) => createHash('sha256').update(text).digest('hex');
const ASIDE = /@rejected-\d+\.md$/;

function write(main, file, text) {
  const tmp = join(folder(main), `${process.pid}.tmp`);
  rmSync(tmp, { force: true });
  writeFileSync(tmp, text, { flag: 'wx', mode: 0o600 });
  renameSync(tmp, file);
}

// Both folders, as real ones that can be written: a link in their place is moved aside, not followed.
function open(main) {
  for (const dir of [folder(main), store(main)]) {
    const st = lstatSync(dir, { throwIfNoEntry: false });
    if (st && !st.isDirectory()) renameSync(dir, `${dir}@${process.pid}-${Date.now()}`);
    makeDir(dir);
    chmodSync(dir, 0o700);
  }
}

// The record: { <name>: [hashes, any of which the file may have; null: it may be missing] }. It is always
// written before a file is, by `keep` with the old and the new hash of that file: a script killed in
// between leaves nothing that looks forged. `restore` writes only the hashes of its own texts: one that
// cannot go on leaves nothing forged that looks its own.
const hashesOf = (texts) => Object.fromEntries([...texts].map(([name, text]) => [name, [hash(text)]]));
const writeRecord = (main, hashes) => write(main, record(main), `${JSON.stringify(hashes)}\n`);

// Go through the store's files. good(name, text) says why one does not count, or null: that one is moved
// aside as <KEY>@rejected-<n>.md. names: those that must be there. Returns { texts, rejected }: name ->
// text of what counts, and [{ key, reason }], key null for a file of no known issue.
function sort(main, keys, names, good) {
  open(main);
  const dir = store(main);
  const byName = new Map(keys.map((key) => [fileName(key), key]));
  const texts = new Map();
  const rejected = [];
  for (const name of readdirSync(dir).filter((f) => !ASIDE.test(f)).sort()) {
    let text = null;
    let why;
    try {
      text = readAnswers(join(dir, name));
      why = good(name, text);
    } catch {
      why = 'not a plain file that can be read';
    }
    if (why) {
      const key = byName.get(name) ?? null;
      try {
        renameSync(join(dir, name), join(dir, unusedName(dir, `${key ? folderName(key) : 'unknown'}@rejected-`)));
      } catch (e) {
        why += `; not moved aside: ${e.code}`;
      }
      rejected.push({ key, name, reason: why });
    } else texts.set(name, text);
  }
  for (const name of names) if (!texts.has(name) && !rejected.some((r) => r.name === name)) rejected.push({ key: byName.get(name) ?? null, name, reason: 'the file is gone' });
  return { texts, rejected: rejected.sort((a, b) => (a.key === null) - (b.key === null) || (a.name < b.name ? -1 : 1)) };
}

// What is kept, as far as the record vouches for it: { texts, rejected: [{ key, reason, restored }] }.
// Only for a command beside which no child lives.
export function readStore(main, keys) {
  let hashes = {};
  try {
    hashes = JSON.parse(readAnswers(record(main))) ?? {};
  } catch {
    // no record: nothing vouches for a file
  }
  const known = (name) => (Object.hasOwn(hashes, name) ? [hashes[name]].flat() : []);
  const mustBeThere = Object.keys(hashes).filter((name) => !known(name).includes(null));
  const whyNot = (name, text) => {
    if (!known(name).length) return 'not written by this script';
    if (!known(name).includes(hash(text))) return 'changed since this script wrote it';
    return startsWithComment(text) ? null : 'no "Comment <id>, read <time>:" line';
  };
  const { texts, rejected } = sort(main, keys, mustBeThere, whyNot);
  if (JSON.stringify(hashes) !== JSON.stringify(hashesOf(texts))) writeRecord(main, hashesOf(texts));
  return { texts, rejected: rejected.map(({ key, reason }) => ({ key, reason, restored: false })) };
}

// A child has ended: the record and the store as they are in memory (texts) again, the record first.
// Never throws: what cannot be put right is told, and the record does not cover it.
export function restore(main, keys, texts) {
  const failed = new Map();
  const attempt = (what, fn) => {
    try {
      return fn();
    } catch (e) {
      failed.set(what, e.code ?? e.message);
      return null;
    }
  };
  attempt('the record', () => {
    open(main);
    writeRecord(main, hashesOf(texts));
  });
  const { texts: left, rejected } = attempt('the store', () => sort(main, keys, texts.keys(), (name, text) => (texts.get(name) === text ? null : 'written while a child ran')))
    ?? { texts: new Map(), rejected: [] };
  for (const [name, text] of texts) if (!left.has(name)) attempt(name, () => write(main, join(store(main), name), text));
  if (failed.size) attempt('the record', () => writeRecord(main, hashesOf([...texts].filter(([name]) => !failed.has(name)))));
  return [
    ...rejected.map(({ key, name, reason }) => ({ key, reason: failed.has(name) ? `${reason}; not put back: ${failed.get(name)}` : reason, restored: texts.has(name) && !failed.has(name) })),
    ...['the record', 'the store'].filter((what) => failed.has(what)).map((what) => ({ key: null, reason: `${what} cannot be put right: ${failed.get(what)}`, restored: false })),
  ];
}

export const kept = (texts, key) => texts.get(fileName(key)) ?? null;

// Keep the text for the issue, or with null forget what is kept.
export function keep(main, texts, key, text) {
  if (kept(texts, key) === text) return;
  open(main);
  const both = [kept(texts, key), text].map((t) => (t === null ? null : hash(t)));
  writeRecord(main, { ...hashesOf(texts), [fileName(key)]: both });
  if (text === null) {
    texts.delete(fileName(key));
    rmSync(answersFile(main, key), { force: true });
  } else {
    texts.set(fileName(key), text);
    write(main, answersFile(main, key), text);
  }
  writeRecord(main, hashesOf(texts));
}

export const rejectedLines = (rejected) => rejected.map((r) => `${r.key ?? 'no known issue'}: kept answers rejected: ${r.reason}${r.restored ? '; the script\'s own text is back' : ''}`);
