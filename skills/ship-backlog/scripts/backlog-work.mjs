// An issue's worktree and ledgers: making the one, reading the others, and removing both when all is done.
import { copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { runGit } from '../../ship-plan/scripts/runner-lib.mjs';
import { isNetworkError } from '../../ship-plan/scripts/runner-child.mjs';
import { firstLineFields, issueId, NET_RETRY_MINUTES, pendingQuestions, readLines } from '../../ship-plan/scripts/runner-phases.mjs';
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

const changes = (tree) => runGit(tree, ['status', '--porcelain', '--untracked-files=normal']).split('\n').filter(Boolean);

// The host's name not found, a connection refused or cut: git's words for what may pass.
const GIT_NET = /could not resolve host|timed out|connection (?:refused|reset|closed)|network is unreachable|early eof/i;

// The issue's worktree: the one there is, else a new one, detached on origin/<base> as fetched now.
// halfMade: an earlier run was cut off while it made it. onMake() runs right before `git worktree add`.
// Returns { path }, { blocked: why } (this issue alone) or { env: why } (every issue would hit it).
export async function ensureWorktree(main, key, base, { halfMade, onMake }) {
  const path = worktreePath(main, key);
  const name = relative(main, path);
  if (lstatSync(path, { throwIfNoEntry: false })) {
    if (!isWorktree(main, path)) return { blocked: `${name} exists and is no worktree of this repo` };
    if (halfMade && changes(path).some((l) => !ownCopy(main, path, l))) return { blocked: `${name} was left half made by a run that was cut off: remove it by hand` };
  } else {
    for (let failed = 0; ; failed++) {
      try {
        runGit(main, ['fetch', '--quiet', 'origin', base]);
        break;
      } catch (e) {
        const why = gitWords(e);
        if (failed >= NET_RETRY_MINUTES.length || !(GIT_NET.test(why) || isNetworkError(why))) return { env: `git fetch origin ${base}: ${why}` };
        await until(NET_RETRY_MINUTES[failed] * MINUTE);
      }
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

const KINDS = { issue: 'ship-issue', plan: 'ship-plan', verify: 'verify-and-fix' };

// Every ship ledger of a checkout: { tree, kind, run, file, lines, issue, stamp, mtimeMs }. One that
// cannot be read has lines null. A verify-and-fix ledger belongs to the ship-plan run of its name.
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
      const issue = kind === 'verify' ? all.find((l) => l.kind === 'plan' && l.run === run)?.issue ?? null
        : lines && issueId(firstLineFields(lines[0]).Issue);
      all.push({ tree, kind, run, file, lines, issue, stamp: `${st?.mtimeMs}:${st?.size}`, mtimeMs: st?.mtimeMs });
    }
  }
  return all;
}

export const ofIssue = (ledgers, key) => ledgers.filter((l) => l.lines && l.issue === issueId(key));
export const ledgersOf = (main, key) => ofIssue(readTree(worktreePath(main, key)), key);

// The ledgers as they are now, to tell later whether someone else wrote in one.
export const snapshot = (main, key) => Object.fromEntries(ledgersOf(main, key).map((l) => [relative(l.tree, l.file), l.stamp]));

// The first ledger that is new or not as in the snapshot.
const changedSince = (ledgers, was) => ledgers.find((l) => was[relative(l.tree, l.file)] !== l.stamp) ?? null;

const last = (lines, re) => lines.filter((l) => re.test(l)).at(-1) ?? '';
const isDone = (l) => /^Phase: done\b/.test(l.lines[0] ?? '');

// ship-issue I0's live-run row, on the safe side: changed in the last 2 hours whatever its last line,
// not finished and not paused for the user. Once ship-plan has a ledger, that one decides alone.
const LIVE_MS = 2 * 3600e3;
function live(l, ledgers) {
  if (Date.now() - l.mtimeMs > LIVE_MS || isDone(l)) return false;
  if (/^Waiting: (?:handoff|seat)\b/.test(last(l.lines, /^(?:Waiting|Resumed):/))) return false;
  const plans = ledgers.filter((x) => x.kind === 'plan');
  if (l.kind === 'issue') return !plans.length;
  if (l.kind === 'verify') return !/^(?:Done|Stopped):/.test(last(l.lines, /\S/)) && !plans.some((p) => p.run === l.run && isDone(p));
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

// Why the worktree must stay, or null. What cannot be read or told is a reason too.
function reasonToKeep(main, key, issue) {
  const path = worktreePath(main, key);
  if (issue?.status !== 'done') return `the issue's status is ${issue?.status ?? 'not known'}, not done`;
  if (!lstatSync(path, { throwIfNoEntry: false })) return 'no worktree is there';
  if (!isWorktree(main, path)) return `${relative(main, path)} is no worktree of this repo`;
  const all = readTree(path);
  const unread = all.find((l) => !l.lines);
  if (unread) return `a ledger cannot be read: ${unread.file}`;
  const ledgers = ofIssue(all, key);
  const changed = changedSince(ledgers, issue.ledgers ?? {});
  if (changed) return `a ledger changed after the loop's child ended: ${changed.file}`;
  const plans = ledgers.filter((l) => l.kind === 'plan');
  if (!plans.length) return `no ledger of a ship-plan run for ${key} is there`;
  for (const { lines, file } of plans) {
    if (!isDone({ lines })) return `${file} says ${oneLine(lines[0].split(' | ')[0])}`;
    if (/withheld/.test(last(lines, /^Ruling: done status/))) return `the done status is withheld: ${file}`;
    const lessons = last(lines, /^Lessons: (?:held|resumed)/);
    if (lessons.startsWith('Lessons: held') || lines.some((l) => l.startsWith('Lessons: not written'))) return `a lesson is held or not written: ${file}`;
  }
  if (pending(ledgers).length) return 'a question is pending';
  // ship-plan's ledger must hold each question that ship-issue's still shows as pending
  for (const l of ledgers.filter((x) => x.kind === 'issue')) {
    for (const q of pendingQuestions(l.tree, l.run, { ledger: l.file })) {
      const asked = q.replace(/pending\s*$/, '');
      if (!plans.some((p) => p.lines.some((x) => x.startsWith(asked)))) return `ship-issue's ledger has a pending question that ship-plan's does not know: ${l.file}`;
    }
  }
  const dirty = changes(path).filter((l) => !ownCopy(main, path, l));
  if (dirty.length) return `uncommitted or untracked: ${oneLine(dirty.slice(0, 5).map((l) => l.slice(3)).join(', '))}${dirty.length > 5 ? ` and ${dirty.length - 5} more` : ''}`;
  const gitDir = runGit(path, ['rev-parse', '--absolute-git-dir']).trim();
  const busy = BUSY.find((f) => existsSync(join(gitDir, f)));
  if (busy) return `git is in the middle of something there (${busy})`;
  if (!runGit(path, ['for-each-ref', '--count=1', '--contains', 'HEAD', 'refs/heads', 'refs/remotes']).trim()) return 'its HEAD has commits that are on no branch';
  return null;
}

// Whether a `git status` line is the untracked local config this script copied there, unchanged.
function ownCopy(main, path, line) {
  if (line !== `?? ${LOCAL_CONFIG}` && line !== `?? ${dirname(LOCAL_CONFIG)}/`) return false;
  try {
    if (line.endsWith('/') && readdirSync(join(path, dirname(LOCAL_CONFIG))).length > 1) return false;
    return readFileSync(join(main, LOCAL_CONFIG)).equals(readFileSync(join(path, LOCAL_CONFIG)));
  } catch {
    return false;
  }
}

// Copy the issue's ledger folders, and the spec and plan they name, to <dir>/done/<key>/, then remove
// the worktree; never with --force, so git still refuses what it finds unsaved. Returns { ledgers } (the
// copy) or { reason }.
export function tidy(main, dir, key, issue) {
  const path = worktreePath(main, key);
  try {
    const reason = reasonToKeep(main, key, issue);
    if (reason) return { reason };
    let to = join(dir, 'done', folderName(key));
    for (let n = 2; existsSync(to); n++) to = join(dir, 'done', `${folderName(key)}-${n}`);
    const ledgers = ledgersOf(main, key);
    for (const l of ledgers) cpSync(dirname(l.file), join(to, KINDS[l.kind], l.run), { recursive: true });
    for (const name of new Set(ledgers.flatMap((l) => { const f = firstLineFields(l.lines[0]); return [f.Spec, f.Plan]; }))) {
      const file = name && real(name.startsWith('/') ? name : join(path, name));
      if (file?.startsWith(`${real(path)}/`) && statSync(file).isFile()) cpSync(file, join(to, basename(file)));
    }
    const copy = join(path, LOCAL_CONFIG);
    const mine = changes(path).some((l) => ownCopy(main, path, l));
    if (mine) rmSync(copy);
    try {
      runGit(main, ['worktree', 'remove', path]);
    } catch (e) {
      if (mine) copyFileSync(join(main, LOCAL_CONFIG), copy);
      return { reason: `git worktree remove: ${gitWords(e)}` };
    }
    return { ledgers: to };
  } catch (e) {
    return { reason: `could not be read: ${gitWords(e)}` };
  }
}
