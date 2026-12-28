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
import { lstatSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeDir, readAnswers } from '../../ship-plan/scripts/runner-lib.mjs';
import { unusedName } from '../../ship-plan/scripts/runner.mjs';
import { folderName, Usage } from './backlog-lib.mjs';

const COMMENT_LINE = /^Comment ([^\s,]+), read (\S.*?):\s*$/;
const startsWithComment = (text) => COMMENT_LINE.test(text.split(/\r?\n/).find((l) => l.trim()) ?? '');

// The answers file's text, as it is. Its first line that is not empty must name the comment: the
// child tells by it which answers it has used.
export function readAnswersFile(file) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (e) {
    throw new Usage(`the answers file cannot be read: ${file}: ${e.code}`);
  }
  if (!startsWithComment(text)) throw new Usage(`${file}: the first line must be "Comment <id>, read <time>:"`);
  return text;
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

// Both folders, as real ones: a link in their place is moved aside, not followed.
function open(main) {
  for (const dir of [folder(main), store(main)]) {
    const st = lstatSync(dir, { throwIfNoEntry: false });
    if (st && !st.isDirectory()) renameSync(dir, `${dir}@${process.pid}-${Date.now()}`);
    makeDir(dir);
  }
}

const recordAll = (main, texts) => write(main, record(main), `${JSON.stringify(Object.fromEntries([...texts].map(([name, text]) => [name, hash(text)])))}\n`);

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
      renameSync(join(dir, name), join(dir, unusedName(dir, `${key ? folderName(key) : 'unknown'}@rejected-`)));
      rejected.push({ key, name, reason: why });
    } else texts.set(name, text);
  }
  for (const name of names) if (!texts.has(name) && !rejected.some((r) => r.name === name)) rejected.push({ key: byName.get(name) ?? null, name, reason: 'the file is gone' });
  return { texts, rejected: rejected.sort((a, b) => (a.key === null) - (b.key === null) || (a.name < b.name ? -1 : 1)) };
}
const told = (rejected, texts) => rejected.map(({ key, name, reason }) => ({ key, reason, restored: texts.has(name) }));

// What is kept, as far as the record vouches for it: { texts, rejected: [{ key, reason, restored }] }.
// Only for a command beside which no child lives.
export function readStore(main, keys) {
  let hashes = {};
  try {
    hashes = JSON.parse(readAnswers(record(main))) ?? {};
  } catch {
    // no record: nothing vouches for a file
  }
  const { texts, rejected } = sort(main, keys, Object.keys(hashes), (name, text) => (
    !Object.hasOwn(hashes, name) ? 'not written by this script' : hashes[name] !== hash(text) ? 'changed since this script wrote it'
      : startsWithComment(text) ? null : 'no "Comment <id>, read <time>:" line'));
  if (rejected.length) recordAll(main, texts);
  return { texts, rejected: told(rejected, texts) };
}

// A child has ended: the store and the record as they are in memory (texts) again.
export function restore(main, keys, texts) {
  const { texts: left, rejected } = sort(main, keys, texts.keys(), (name, text) => (texts.get(name) === text ? null : 'written while a child ran'));
  for (const [name, text] of texts) if (!left.has(name)) write(main, join(store(main), name), text);
  recordAll(main, texts);
  return told(rejected, texts);
}

export const kept = (texts, key) => texts.get(fileName(key)) ?? null;

// Keep the text for the issue, or with null forget what is kept.
export function keep(main, texts, key, text) {
  if (kept(texts, key) === text) return;
  open(main);
  if (text === null) {
    texts.delete(fileName(key));
    rmSync(answersFile(main, key), { force: true });
  } else {
    texts.set(fileName(key), text);
    write(main, answersFile(main, key), text);
  }
  recordAll(main, texts);
}

export const rejectedLines = (rejected) => rejected.map((r) => `${r.key ?? 'no known issue'}: kept answers rejected: ${r.reason}${r.restored ? '; the script\'s own text is back' : ''}`);
