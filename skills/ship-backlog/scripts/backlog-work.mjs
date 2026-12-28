// An issue's worktree and ledgers: making the one, reading the others, and removing both when all is done.
import { copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { basename, dirname, join, relative } from 'node:path';
import { runGit, SAFE_GIT } from '../../ship-plan/scripts/runner-lib.mjs';
import { isNetworkError } from '../../ship-plan/scripts/runner-child.mjs';
import { firstLineFields, issueId, NET_RETRY_MINUTES, pendingQuestions, readLines } from '../../ship-plan/scripts/runner-phases.mjs';
import { list } from '../../handoff/scripts/lib.mjs';
import { folderName, gitWords, MINUTE, oneLine, until } from './backlog-lib.mjs';

export const worktreePath = (main, key) => join(main, '.claude', 'worktrees', folderName(key));
const LOCAL_CONFIG = join('.claude', 'ship-plan.local.md');

const real = (path) => {
  try {
    return realpathSync(path);
  } catch {
    return null;
  }
};

// Every checkout of the repo that is there, the main one first.
export const checkouts = (main) => runGit(main, ['worktree', 'list', '--porcelain']).split('\n')
  .filter((l) => l.startsWith('worktree ')).map((l) => l.slice(9)).filter((p) => existsSync(p));

// Whether path is a linked worktree of this repo itself: never a link to one, nor the main checkout.
export const isWorktree = (main, path) => Boolean(lstatSync(path, { throwIfNoEntry: false })?.isDirectory())
  && checkouts(main).slice(1).some((c) => real(c) === real(path));

// The issue's worktree, or null: from the key, never from a path in state.json.
export const worktreeOf = (main, key) => (isWorktree(main, worktreePath(main, key)) ? worktreePath(main, key) : null);

// What `git status` lists: [{ code, path }], a folder with a `/` at its end. ignored: only what git ignores.
const statusOf = (tree, ignored) => runGit(tree, ['status', '--porcelain', '-z', '--no-renames', '--untracked-files=normal', ...(ignored ? ['--ignored=traditional'] : [])])
  .split('\0').filter(Boolean).map((l) => ({ code: l.slice(0, 2), path: l.slice(3) })).filter((c) => (c.code === '!!') === Boolean(ignored));

// The host's name not found, a connection refused or cut: git's words for what may pass.
const GIT_NET = /could not resolve host|timed out|connection (?:refused|reset|closed)|network is unreachable|early eof/i;

// `git fetch origin <base>`: null, or { why, late } (late: no answer in time). A process of its own, so a
// signal is acted on meanwhile; it goes with this one. SIGTERM first: git then removes its lock files.
const FETCH_MS = Number(process.env.SHIP_BACKLOG_FETCH_MS) || 5 * 60000;
const fetchBase = (main, base) => new Promise((done) => {
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
  delete env.SHIP_RUNNER_ALLOW_BYPASS;
  const git = spawn('git', [...SAFE_GIT, 'fetch', '--quiet', 'origin', base], { cwd: main, env, stdio: ['ignore', 'ignore', 'pipe'], detached: true });
  const kill = (signal) => {
    try {
      process.kill(-git.pid, signal);
    } catch {
      // gone
    }
  };
  const leave = () => kill('SIGTERM');
  process.on('exit', leave);
  let late = false;
  let hard;
  const timer = setTimeout(() => {
    late = true;
    leave();
    hard = setTimeout(() => kill('SIGKILL'), 5000);
  }, FETCH_MS);
  let words = '';
  git.stderr.on('data', (d) => { words = (words + d).slice(-2000); });
  const end = (why) => {
    clearTimeout(timer);
    clearTimeout(hard);
    process.off('exit', leave);
    done(late ? { late, why: `no answer in ${Math.round(FETCH_MS / 60000)} minutes` } : why === null ? null : { why: oneLine(why || 'failed without a word') });
  };
  git.on('error', (e) => end(e.message));
  git.on('close', (code) => end(code === 0 ? null : words.trim()));
});

// The issue's worktree: the one there is, else a new one, detached on origin/<base> as fetched now.
// halfMade: an earlier run was cut off while it made it. onMake() runs right before `git worktree add`.
// Returns { path }, { blocked: why } (this issue alone) or { env: why } (every issue would hit it).
export async function ensureWorktree(main, key, base, { halfMade, onMake }) {
  const path = worktreePath(main, key);
  const name = relative(main, path);
  if (lstatSync(path, { throwIfNoEntry: false })) {
    if (!isWorktree(main, path)) return { blocked: `${name} exists and is no worktree of this repo` };
    if (halfMade && statusOf(path).some((c) => !ownCopy(main, path, c))) return { blocked: `${name} was left half made by a run that was cut off: remove it by hand` };
  } else {
    for (let failed = 0; ; failed++) {
      const no = await fetchBase(main, base);
      if (!no) break;
      if (no.late || failed >= NET_RETRY_MINUTES.length || !(GIT_NET.test(no.why) || isNetworkError(no.why))) return { env: `git fetch origin ${base}: ${no.why}` };
      await until(NET_RETRY_MINUTES[failed] * MINUTE);
    }
    onMake();
    try {
      runGit(main, ['worktree', 'add', '--detach', path, `origin/${base}`]);
    } catch (e) {
      return { blocked: `git worktree add: ${gitWords(e)}` };
    }
  }
  const [from, to] = [join(main, LOCAL_CONFIG), join(path, LOCAL_CONFIG)];
  if (existsSync(from) && !existsSync(to)) {
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(from, to);
  }
  return { path };
}

// ---- ledgers

const KINDS = { issue: 'ship-issue', plan: 'ship-plan', verify: 'verify-and-fix', queue: 'ship-queue' };

// Every ship ledger of a checkout: { tree, kind, run, file, lines, issue, stamp, mtimeMs }. One that
// cannot be read has lines null; a queue's names no issue. A verify-and-fix ledger belongs to the ship-plan run of its name.
export function readTree(tree) {
  const all = [];
  for (const [kind, skill] of Object.entries(KINDS)) {
    const base = join(tree, '.superpowers', skill);
    let runs = [];
    try {
      runs = readdirSync(base);
    } catch (e) {
      if (e.code !== 'ENOENT') all.push({ tree, kind, run: null, file: base, lines: null, issue: null });
    }
    for (const run of runs) {
      const file = join(base, run, 'ledger.md');
      let lines = null;
      let st = null;
      try {
        st = statSync(file);
        lines = readLines(file);
      } catch (e) {
        if (['ENOENT', 'ENOTDIR'].includes(e.code)) continue;
      }
      let issue = null;
      if (kind === 'verify') issue = all.find((l) => l.kind === 'plan' && l.run === run)?.issue ?? null;
      else if (lines && kind !== 'queue') issue = issueId(firstLineFields(lines[0]).Issue);
      all.push({ tree, kind, run, file, lines, issue, stamp: `${st?.mtimeMs}:${st?.size}`, mtimeMs: st?.mtimeMs });
    }
  }
  return all;
}

export const ofIssue = (ledgers, key) => ledgers.filter((l) => l.lines && l.issue === issueId(key));
export const ledgersOf = (main, key) => ofIssue(readTree(worktreePath(main, key)), key);

// A ledger's name in a snapshot: its path in its checkout.
const nameOf = (l) => relative(l.tree, l.file);

// The ledgers as they are now, to tell later whether someone else wrote in one.
export const snapshot = (main, key) => Object.fromEntries(ledgersOf(main, key).map((l) => [nameOf(l), l.stamp]));

// When an issue's children last wrote to a transcript, in ms; 0 with none.
export function lastSign(dir, key) {
  const mine = readdirSync(dir).filter((f) => f.startsWith(`${folderName(key)}-run-`) && f.endsWith('.jsonl'));
  return Math.max(0, ...mine.map((f) => statSync(join(dir, f)).mtimeMs));
}

// The same after a run that nobody saw end. Its child wrote no ledger after its last sign of life, the
// last line of its transcript (a second is allowed for a write in the same moment): a ledger newer than
// that was changed by hand, and is left out, so it counts as changed.
export function snapshotAfterLoss(main, dir, key, was = {}) {
  const last = lastSign(dir, key);
  return Object.fromEntries(ledgersOf(main, key)
    .filter((l) => l.mtimeMs <= last + 1000 || was[nameOf(l)] === l.stamp).map((l) => [nameOf(l), l.stamp]));
}

// The first ledger that is new or not as in the snapshot.
const changedSince = (ledgers, was) => ledgers.find((l) => was[nameOf(l)] !== l.stamp) ?? null;

const last = (lines, re) => lines.filter((l) => re.test(l)).at(-1) ?? '';
const verified = (l) => /^(?:Done|Stopped):/.test(last(l.lines, /\S/));
const isDone = (l) => /^Phase: done\b/.test(l.lines[0] ?? '');

// ship-issue I0's live-run row: changed in the last 30 minutes, not finished and not paused for the
// user. Once ship-plan has a ledger, that one decides alone.
const LIVE_MS = 30 * 60000;
function live(l, ledgers) {
  if (Date.now() - l.mtimeMs > LIVE_MS || isDone(l)) return false;
  if (/^Waiting: (?:handoff|seat)\b/.test(last(l.lines, /^(?:Waiting|Resumed):/))) return false;
  const plans = ledgers.filter((x) => x.kind === 'plan');
  if (l.kind === 'issue') return !plans.length;
  if (l.kind === 'verify') return !verified(l) && !plans.some((p) => p.run === l.run && isDone(p));
  return true;
}

// The ledger that shows someone else works on the issue, or null. trees: readTree of every checkout.
// In the issue's own worktree, once a child of the loop has run there: any change since it ended.
export function heldBy(main, key, issue, trees) {
  const own = real(worktreePath(main, key));
  for (const all of trees) {
    const ledgers = ofIssue(all, key);
    if (!ledgers.length) continue;
    const found = issue?.ledgers && own && real(ledgers[0].tree) === own ? changedSince(ledgers, issue.ledgers) : ledgers.find((l) => live(l, ledgers));
    if (found) return found.file;
  }
  return null;
}
export const readTrees = (main) => checkouts(main).map(readTree);

// The issue's pending `Asked:` lines. ship-plan's ledger takes over ship-issue's questions, and only
// there are they answered: once it exists, ship-issue's lines no longer count.
export function pending(ledgers) {
  const plans = ledgers.filter((l) => l.kind === 'plan');
  return (plans.length ? plans : ledgers.filter((l) => l.kind === 'issue'))
    .flatMap((l) => pendingQuestions(l.tree, l.run, { ledger: l.file }));
}

// ---- tidy

const BUSY = ['rebase-merge', 'rebase-apply', 'MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'BISECT_LOG'];

// Why a run in the worktree, this issue's or another one's, is not cleanly done, or null.
function unfinished(l, all) {
  if (!l.lines) return `a ledger cannot be read: ${l.file}`;
  if (l.kind === 'queue') return /^(?:Done:|Summary: posted\b)/.test(last(l.lines, /\S/)) || isDone(l) ? null : `not finished: ${l.file}`;
  if (l.kind === 'verify') {
    const done = /^Done:/.test(last(l.lines, /\S/)) || all.some((p) => p.kind === 'plan' && p.run === l.run && isDone(p));
    return done ? null : `not finished: ${l.file}`;
  }
  const asked = pendingQuestions(l.tree, l.run, { ledger: l.file });
  if (l.kind === 'issue') {
    const plans = all.filter((p) => p.kind === 'plan' && p.issue === l.issue);
    if (!plans.length && !isDone(l)) return `no ship-plan ledger for the run of ${l.file}`;
    // ship-plan's ledger must hold each question that ship-issue's still shows as pending
    const lost = asked.some((q) => !plans.some((p) => p.lines.some((x) => x.startsWith(q.replace(/pending\s*$/, '')))));
    return lost ? `ship-issue's ledger has a pending question that ship-plan's does not know: ${l.file}` : null;
  }
  if (!isDone(l)) return `${l.file} says ${oneLine(l.lines[0].split(' | ')[0])}`;
  if (asked.length) return `a question is pending: ${l.file}`;
  if (/withheld/.test(last(l.lines, /^Ruling: done status/))) return `the done status is withheld: ${l.file}`;
  if (last(l.lines, /^Lessons: (?:held|resumed)/).startsWith('Lessons: held') || l.lines.some((x) => x.startsWith('Lessons: not written'))) return `a lesson is held or not written: ${l.file}`;
  return null;
}

// Why the worktree must stay, or null. What cannot be read or told is a reason too.
function reasonToKeep(main, key, issue) {
  const path = worktreePath(main, key);
  if (issue?.status !== 'done') return `the issue's status is ${issue?.status ?? 'not known'}, not done`;
  if (!lstatSync(path, { throwIfNoEntry: false })) return 'no worktree is there';
  if (!isWorktree(main, path)) return `${relative(main, path)} is no worktree of this repo${issue.ledgersAt ? `: if a removal that failed left it, the copies are in ${oneLine(issue.ledgersAt)}` : ''}`;
  if (lstatSync(join(path, '.superpowers'), { throwIfNoEntry: false })?.isDirectory() === false) return 'its .superpowers is no folder';
  const all = readTree(path);
  const mine = ofIssue(all, key);
  const changed = changedSince(mine, issue.ledgers ?? {});
  if (changed) return `a ledger changed after the loop's child ended: ${changed.file}`;
  if (!mine.some((l) => l.kind === 'plan')) return `no ledger of a ship-plan run for ${key} is there`;
  for (const l of all) {
    const why = unfinished(l, all);
    if (why) return why;
  }
  const runners = join(path, '.superpowers', 'ship-runner');
  for (const run of existsSync(runners) ? readdirSync(runners) : []) {
    const state = join(runners, run, 'state.json');
    if (existsSync(state) && !JSON.parse(readFileSync(state, 'utf8')).stopped) return `a ship runner run is not finished: ${state}`;
  }
  const dirty = statusOf(path).filter((c) => !ownCopy(main, path, c)).map((c) => c.path);
  if (dirty.length) return `uncommitted or untracked: ${oneLine(dirty.slice(0, 5).join(', '))}${dirty.length > 5 ? ` and ${dirty.length - 5} more` : ''}`;
  const hidden = runGit(path, ['ls-files', '-v', '-z']).split('\0').find((l) => /^[a-zS] /.test(l) && existsSync(join(path, l.slice(2))));
  if (hidden) return `git was told not to show changes of ${oneLine(hidden.slice(2))}`;
  const gitDir = runGit(path, ['rev-parse', '--absolute-git-dir']).trim();
  // git would refuse the removal of these two
  if (existsSync(join(gitDir, 'locked'))) return 'the worktree is locked';
  if (existsSync(join(gitDir, 'modules')) || runGit(path, ['ls-files', '-s', '-z']).split('\0').some((l) => l.startsWith('160000 '))) return 'it holds a submodule';
  const busy = BUSY.find((f) => existsSync(join(gitDir, f)));
  if (busy) return `git is in the middle of something there (${busy})`;
  // commits only this worktree knows: at its HEAD, or left behind when a detached HEAD moved on
  const heads = runGit(path, ['reflog', 'show', '--format=%gs', 'HEAD']).split('\n').map((l) => /^checkout: moving from ([0-9a-f]{40,64}) to /.exec(l)?.[1]).filter(Boolean);
  for (const sha of new Set(['HEAD', ...heads])) {
    if (!runGit(path, ['for-each-ref', '--count=1', '--contains', sha, 'refs/heads', 'refs/remotes', 'refs/tags']).trim()) return `${sha === 'HEAD' ? 'its HEAD' : sha.slice(0, 12)} has commits that are on no branch`;
  }
  // named to its end: A-1 is not in A-10 or A-1.b, but in `A-1/docs` and `A-1.`
  const named = new RegExp(`${relative(main, path).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-]|\\.\\w)`);
  const waiting = list(main).find((h) => h.meta.status === 'pending' && named.test(readFileSync(h.file, 'utf8')));
  if (waiting) return `a pending handoff points there: ${waiting.file}`;
  return null;
}

// Whether a `git status` entry is the untracked local config this script copied there, unchanged.
function ownCopy(main, path, { code, path: name }) {
  if (code !== '??' || (name !== LOCAL_CONFIG && name !== `${dirname(LOCAL_CONFIG)}/`)) return false;
  if (name.endsWith('/') && readdirSync(join(path, name)).length > 1) return false;
  return sameFile(join(main, LOCAL_CONFIG), join(path, LOCAL_CONFIG));
}
function sameFile(a, b) {
  try {
    return readFileSync(a).equals(readFileSync(b));
  } catch {
    return false;
  }
}

// ---- what git ignores there: `git worktree remove` deletes it without a word

// Folders a tool makes again from what is committed: dependencies and caches, dropped whole, and build
// output, dropped but for the documents in it. Under docs/ only node_modules is taken for one.
const FETCHED = new Set(['node_modules', 'bower_components', 'Pods', '.venv', 'venv', '.tox', '.gradle', '.dart_tool', '.next', '.nuxt', '.svelte-kit', '.angular',
  '.turbo', '.cache', '.parcel-cache', '.vite', '__pycache__', '.pytest_cache', '.mypy_cache', '.ruff_cache']);
const BUILT = new Set(['dist', 'build', 'out', 'target', 'bin', 'obj', 'coverage', '.output', 'DerivedData']);
const NO_LOSS = /^\.DS_Store$|\.tsbuildinfo$|\.pyc$/;
const DOCUMENT = /\.(?:md|mdx|markdown|txt|rst|adoc)$/i;

// { copy, drop } lists of paths, or { keep: path } for the first one that is none of: a document (or
// anything under docs/), build output, a link, the same file as in the main checkout.
function sortIgnored(main, path) {
  const out = { copy: [], drop: [] };
  // of build output: its documents to the copies; the path of a git repo in it, which is a reason to keep
  const documents = (name) => {
    for (const e of readdirSync(join(path, name), { withFileTypes: true })) {
      const f = join(name, e.name);
      if (e.name === '.git') return f;
      if (e.isDirectory() && !FETCHED.has(e.name)) {
        const keep = documents(f);
        if (keep) return keep;
      } else if (e.isFile() && DOCUMENT.test(e.name)) out.copy.push(f);
    }
    return null;
  };
  const sort = (name) => {
    const file = join(path, name);
    const base = basename(name);
    const st = lstatSync(file);
    const docs = /^docs\//i.test(name);
    if (st.isDirectory()) {
      if (base === 'node_modules' || (!docs && (FETCHED.has(base) || BUILT.has(base)))) {
        const keep = BUILT.has(base) ? documents(name) : null;
        if (keep) return keep;
        out.drop.push(`${name.replace(/\/$/, '')}/`);
        return null;
      }
      if (base === '.git') return file;
      for (const f of readdirSync(file)) {
        const keep = sort(join(name, f));
        if (keep) return keep;
      }
    } else if (st.isSymbolicLink() || NO_LOSS.test(base) || (st.isFile() && sameFile(join(main, name), file))) out.drop.push(name);
    else if (st.isFile() && (docs || DOCUMENT.test(base))) out.copy.push(name);
    else return name;
    return null;
  };
  for (const { path: name } of statusOf(path, true)) {
    if (name === '.superpowers/') continue; // copied whole
    const keep = sort(name);
    if (keep) return { keep };
  }
  return { copy: out.copy.sort(), drop: out.drop.sort() };
}

// Whether b holds what a holds: the same names, kinds, bytes and link targets.
function sameTree(a, b) {
  const [x, y] = [a, b].map((f) => lstatSync(f, { throwIfNoEntry: false }));
  if (!x || !y) return false;
  if (x.isSymbolicLink()) return y.isSymbolicLink() && readlinkSync(a) === readlinkSync(b);
  if (x.isFile()) return y.isFile() && sameFile(a, b);
  if (!x.isDirectory() || !y.isDirectory()) return false;
  const names = readdirSync(a).sort();
  return names.join('\0') === readdirSync(b).sort().join('\0') && names.every((n) => sameTree(join(a, n), join(b, n)));
}

// Copy .superpowers/ to <dir>/done/<key>/superpowers/ and every ignored document to files/ beside it: two
// folders made here, so nothing is written through a link that came from the child's tree. Then look at
// everything once more, call onCopied(copy), and remove the worktree; never with --force, so git still
// refuses what it finds unsaved.
//
// Until git starts to remove, the worktree is whole, and a copy that is not used goes. From then on the
// copy is never deleted, whatever git says: a removal that fails has deleted a part, and what is left is
// no worktree any more. Returns { ledgers (the copy), copied, dropped (ignored and not copied) }, or
// { reason }, with these three too when the removal had started.
export function tidy(main, dir, key, issue, onCopied) {
  const path = worktreePath(main, key);
  const look = () => {
    const reason = reasonToKeep(main, key, issue);
    if (reason) return { reason };
    const ignored = sortIgnored(main, path);
    return ignored.keep ? { reason: `git ignores it, and it is neither a document nor known build output: ${oneLine(ignored.keep)}` } : ignored;
  };
  let to = null;
  const unused = (reason) => {
    try {
      if (to) rmSync(to, { recursive: true, force: true });
    } catch {
      // a copy too many
    }
    return { reason };
  };
  let found;
  try {
    found = look();
    if (found.reason) return found;
    mkdirSync(join(dir, 'done'), { recursive: true });
    let free = join(dir, 'done', folderName(key));
    for (let n = 2; lstatSync(free, { throwIfNoEntry: false }); n++) free = join(dir, 'done', `${folderName(key)}-${n}`);
    mkdirSync(free);
    to = free;
    const pairs = [['.superpowers', join(to, 'superpowers')], ...found.copy.map((name) => [name, join(to, 'files', name)])];
    for (const [name, copy] of pairs) cpSync(join(path, name), copy, { recursive: true, verbatimSymlinks: true });
    const now = look();
    if (now.reason) return unused(now.reason);
    const changed = pairs.find(([name, copy]) => !sameTree(join(path, name), copy))?.[0];
    if (changed || JSON.stringify(now) !== JSON.stringify(found)) return unused(`it changed while it was copied${changed ? `: ${oneLine(changed)}` : ''}`);
    onCopied(to);
  } catch (e) {
    return unused(`could not be read or copied: ${gitWords(e)}`);
  }

  const all = { ledgers: to, copied: ['.superpowers/', ...found.copy.map(oneLine)], dropped: found.drop.map(oneLine) };
  const config = join(path, LOCAL_CONFIG);
  let mine = false;
  try {
    mine = statusOf(path).some((c) => ownCopy(main, path, c));
    if (mine) rmSync(config);
    runGit(main, ['worktree', 'remove', path]);
    return all;
  } catch (e) {
    if (mine && isWorktree(main, path) && !existsSync(config)) copyFileSync(join(main, LOCAL_CONFIG), config);
    return { reason: `git worktree remove failed, and may have deleted a part: ${gitWords(e)}; what was to be kept is in ${to}${all.dropped.length ? `, dropped: ${all.dropped.join(', ')}` : ''}`, ...all };
  }
}
