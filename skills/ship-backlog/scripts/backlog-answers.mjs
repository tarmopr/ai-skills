// The user's answers that no ledger shows as used yet: kept for the issue's next run in
// <git dir>/ship-backlog/answers/<KEY>.md, as the ship runner keeps its answers: outside every checkout
// and never named to a child. A child runs as the same user and can find them, so a file counts only
// when it is what this script wrote:
//  - while a run lives, its memory decides (restore): when a child ends, whatever is not as before is
//    moved aside and the script's own text is written back;
//  - for a script that was killed, the record beside the store does (readStore): the hash of each file,
//    written with it. A child that forges both a file and its hash, and whose script is killed before
//    the child ends, is not found out.
// The questions of each issue, with their answers, stand in state.json, for `state` to print; what
// counts is the copy beside the kept answers, <KEY>.questions.json, guarded in the same way.
import { createHash } from 'node:crypto';
import { chmodSync, lstatSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeDir, readAnswers } from '../../ship-plan/scripts/runner-lib.mjs';
import { unusedName } from '../../ship-plan/scripts/runner.mjs';
import { folderName } from './backlog-lib.mjs';

// The line above each comment's text. Every line of the text itself begins with `>`, and every line of a
// question it answers with `?` (answersText), so nothing that either says can pass for one.
const COMMENT_LINE = /^Comment ([^\s,]+), read (\S.*?):\s*$/;
export const LINE_ENDS = /\r\n|[\n\r\v\f\u0085\u2028\u2029]/;
const startsWithComment = (text) => COMMENT_LINE.test(text.split(/\r?\n/).find((l) => l.trim()) ?? '');

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const oneWord = (v) => typeof v === 'string' && /^[^\s,]+$/.test(v);
const isTime = (v) => typeof v === 'string' && v !== '' && v === v.trim() && !LINE_ENDS.test(v);
const isAnswer = (a) => isObject(a) && oneWord(a.id) && isTime(a.time) && typeof a.text === 'string';
// Whether v is the list of an issue's questions, each with its answers.
export const isQuestions = (v) => Array.isArray(v) && v.every((q) => isObject(q) && typeof q.text === 'string'
  && ['triage', 'child', 'session'].includes(q.for) && (q.answers === undefined || (Array.isArray(q.answers) && q.answers.every(isAnswer))));

// The answers in an issue's questions as the text its child gets, or null: each comment once, with the
// questions it answers and its newest text (a message typed in the chat: each of its texts), the oldest
// comment first.
export function answersText(questions) {
  if (!isQuestions(questions ?? [])) throw new Error('state.json: the questions of the issue do not have the right form');
  const byId = new Map();
  for (const q of questions ?? []) {
    for (const a of q.answers ?? []) {
      const had = byId.get(a.id);
      // a message typed in the chat is never edited, and has a text for each question it answers
      const all = had && a.id.startsWith('chat-');
      const newest = !had || (!all && Date.parse(a.time) > Date.parse(had.time)) ? { ...a, texts: new Set([a.text]) } : had;
      if (all) newest.texts.add(a.text);
      // a Set: a question that holds the id twice stands there once
      byId.set(a.id, { ...newest, asked: (had?.asked ?? new Set()).add(q) });
    }
  }
  const marked = (mark, text) => text.split(LINE_ENDS).map((l) => (l ? `${mark} ${l}` : mark)).join('\n');
  // what `1A` answers, from the guarded questions, so the child looks no comment up for it
  const above = (q) => `Question${Number.isInteger(q.n) ? ` ${q.n}` : ''}${q.for === 'triage' ? ', asked before any run' : ''}:\n${marked('?', q.text)}\n`;
  return [...byId.values()].sort((a, b) => Date.parse(a.time) - Date.parse(b.time) || 0)
    .map(({ id, time, texts, asked }) => `Comment ${id}, read ${time}:\n${[...asked].map(above).join('')}${marked('>', [...texts].join('\n'))}\n`).join('\n') || null;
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
const QUESTIONS = '.questions.json';
const questionsName = (key) => `${folderName(key)}${QUESTIONS}`;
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
  const byName = new Map(keys.flatMap((key) => [[fileName(key), key], [questionsName(key), key]]));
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

// What the record says: { hashes, known(name): the hashes a file may have, whyNot(name, text) }.
function vouched(main) {
  let hashes = {};
  try {
    hashes = JSON.parse(readAnswers(record(main))) ?? {};
  } catch {
    // no record: nothing vouches for a file
  }
  const known = (name) => (Object.hasOwn(hashes, name) ? [hashes[name]].flat() : []);
  const whyNot = (name, text) => {
    if (!known(name).length) return 'not written by this script';
    if (!known(name).includes(hash(text))) return 'changed since this script wrote it';
    if (name.endsWith(QUESTIONS)) return isQuestions(JSON.parse(text)) ? null : 'no list of questions';
    return startsWithComment(text) ? null : 'no "Comment <id>, read <time>:" line';
  };
  return { hashes, known, whyNot };
}

// What is kept, as far as the record vouches for it: { texts, rejected: [{ key, reason, restored }] }.
// Only for a command beside which no child lives.
export function readStore(main, keys) {
  const { hashes, known, whyNot } = vouched(main);
  const mustBeThere = Object.keys(hashes).filter((name) => !known(name).includes(null));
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

function keepFile(main, texts, name, text) {
  const old = texts.get(name) ?? null;
  if (old === text) return;
  open(main);
  writeRecord(main, { ...hashesOf(texts), [name]: [old, text].map((t) => (t === null ? null : hash(t))) });
  if (text === null) {
    texts.delete(name);
    rmSync(join(store(main), name), { force: true });
  } else {
    texts.set(name, text);
    write(main, join(store(main), name), text);
  }
  writeRecord(main, hashesOf(texts));
}

// Keep the text for the issue, or with null forget what is kept.
export const keep = (main, texts, key, text) => keepFile(main, texts, fileName(key), text);

// ---- the questions

// Only for a command beside which no child lives.
export const keepQuestions = (main, texts, key, questions) => keepFile(main, texts, questionsName(key), questions === null ? null : JSON.stringify(questions));

// The questions as the store has them, for a command that writes nothing: readStore without its clean-up,
// also while a child lives.
export function peekQuestions(main, keys) {
  const { known, whyNot } = vouched(main);
  const texts = new Map();
  const rejected = [];
  const real = [folder(main), store(main)].every((dir) => lstatSync(dir, { throwIfNoEntry: false })?.isDirectory());
  for (const key of keys) {
    const name = questionsName(key);
    let why;
    try {
      const text = real ? readAnswers(join(store(main), name)) : null;
      why = text === null ? 'the store is no folder' : whyNot(name, text);
      if (!why) texts.set(name, text);
    } catch (e) {
      why = e.code === 'ENOENT' ? 'the file is gone' : 'not a plain file that can be read';
    }
    if (why && known(name).length && !known(name).includes(null)) rejected.push({ key, reason: why, restored: false });
  }
  return { texts, rejected };
}

// The questions in the state as the store has them: what else is there was written by no note.
export function settleQuestions(state, texts, keys = []) {
  const rejected = [];
  for (const key of new Set([...Object.keys(state.issues), ...keys])) {
    const own = texts.get(questionsName(key)) ?? null;
    const now = state.issues[key]?.questions;
    if ((now === undefined ? null : JSON.stringify(now)) === own) continue;
    const issue = (state.issues[key] ??= {});
    if (own === null) delete issue.questions;
    else issue.questions = JSON.parse(own);
    rejected.push({ key, reason: 'its questions in state.json were changed by no note', restored: own !== null });
  }
  return rejected;
}

export const rejectedLines = (rejected) => rejected.map((r) => `${r.key ?? 'no known issue'}: kept answers rejected: ${r.reason}${r.restored ? '; the script\'s own text is back' : ''}`);
