// What every ship-backlog command shares: the loop, its lock and state, the settings, the keys, the wait.
// Node only, no dependencies.
import { randomBytes } from 'node:crypto';
import { appendFileSync, readFileSync, writeSync } from 'node:fs';
import { constants } from 'node:os';
import { dirname, join } from 'node:path';
import { acquireLock, alive, clean, groupAlive, makeDir, readLock, readState, releaseLock, runGit, setChildPid, writeState } from '../../ship-plan/scripts/runner-lib.mjs';
import { endChildren, haltChildren, logStore, redact } from '../../ship-plan/scripts/runner-child.mjs';
import { baseBranch, CHILD_MODES, configSections, EFFORTS, MODEL_NAME, modelRows, parseConfig, WIDTH } from '../../ship-plan/scripts/runner.mjs';

// One minute of every wait; the tests make it short. Never used for the clock rules (the sign of
// life, the 24 hours of a daily limit, a reset 6 hours away).
export const MINUTE = Number(process.env.SHIP_BACKLOG_MINUTE_MS) || 60000;
const BEAT_MS = 30 * 60000; // older than this, the sign of life is none
const BEAT_EVERY_MS = Number(process.env.SHIP_BACKLOG_BEAT_MS) || 60000; // how often a run or wait renews it
export const DAY_MS = 24 * 3600e3;

export class Usage extends Error {} // exit 2
// Exit 3: { held: … } (another loop, or a living process) or { lost: … } (this loop's id is not the state's).
export class Refused extends Error {
  constructor(body) {
    super(JSON.stringify(body));
    this.body = body;
  }
}

export const iso = (ms = Date.now()) => new Date(ms).toISOString();
// Text a child, a tracker or git wrote, as one safe line.
export const oneLine = (text) => redact(clean(text)).trim();
// A JSON value with every secret in its texts as [redacted].
export function redactAll(v) {
  if (typeof v === 'string') return redact(v);
  if (!v || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(redactAll);
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, redactAll(x)]));
}
export const gitWords = (e) => oneLine(String(e.stderr ?? '').trim() || e.message);

// ---- where

// The main checkout, from any worktree of the repo.
export function mainCheckout(cwd) {
  let common;
  try {
    common = runGit(cwd, ['rev-parse', '--path-format=absolute', '--git-common-dir']).trim();
  } catch {
    throw new Error(`${cwd} is not in a git checkout`);
  }
  const store = logStore(cwd); // says why when there is no main checkout (a bare clone, a submodule)
  if (store?.why) throw new Error(store.why);
  return dirname(common);
}

export const stateDir = (main) => join(main, '.superpowers', 'ship-backlog');

// ---- keys

const DASHED = /^[A-Z][A-Z0-9]*-\d+$/;
const NUMBERED = /^(?:[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9._-]+)?#\d+$/;
// a tracker that is not listed takes both forms
const TRACKER_FORMS = new Map([['github', [NUMBERED]], ['jira', [DASHED]], ['linear', [DASHED]]]);

export const isKey = (key, forms = [DASHED, NUMBERED]) => typeof key === 'string' && !key.includes('\n') && forms.some((f) => f.test(key));

// An issue key in the tracker's form. It names files, a folder and an environment variable.
export function checkKey(key, tracker) {
  if (!isKey(key, TRACKER_FORMS.get(tracker))) throw new Usage(`${JSON.stringify(key)} is not an issue key of this tracker`);
  return key;
}

// The key as a folder and file name: #12 -> 12, owner/repo#12 -> owner-repo-12.
export const folderName = (key) => key.replace(/^#/, '').replace(/[/#]/g, '-');

// ---- settings

const NONE = /^(?:none|no limit)?$/i;
const BACKLOG_FIELDS = ['rules', 'answers from', 'issues from', 'answer wait', 'max issues per day', 'max cost per day', 'max new questions', 'groom every', 'blocked label'];

// Throws for a line of `## Backlog` that looks like a limit and is not read as one, and for a per-day
// limit or `Issues from:` without a value; a warning for any other field nobody knows.
function checkFields(file, lines, warnings) {
  for (const line of (lines ?? []).filter((l) => !l.trim().startsWith('<!--'))) {
    const name = /^\s*(?:[-*]\s+)?([^:|]+):/.exec(line)?.[1].trim(); // as configSections reads one
    if (BACKLOG_FIELDS.includes(name?.toLowerCase())) {
      // no value is no `none`
      if (/^(?:max (?:issues|cost) per day|issues from)$/i.test(name) && !line.slice(line.indexOf(':') + 1).replace(/`/g, '').trim()) throw new Error(`${file}: ## Backlog "${name}" has no value`);
      continue;
    }
    if (/^[\W\d]*max/i.test(line)) throw new Error(`${file}: ## Backlog "${line.trim()}" is no field that is known: a limit must not be lost`);
    if (name) warnings.push(`## Backlog "${name}": no such field; ignored`);
  }
}

const configFile = (main) => join(main, '.claude', 'ship-plan.md');
function readConfig(main) {
  try {
    return readFileSync(configFile(main), 'utf8');
  } catch (e) {
    throw new Error(`the config cannot be read: ${configFile(main)}: ${e.code}`);
  }
}
function childModeOf(field, warnings = []) {
  const mode = field('queue', 'Child permission mode') || 'auto';
  if (CHILD_MODES.includes(mode)) return mode;
  warnings.push(`Child permission mode: "${mode}" is not one of ${CHILD_MODES.join(', ')}; using auto`);
  return 'auto';
}

// The mode of the loop, or the config's as it is now when that is narrower: a child that edits
// state.json gets no wider one.
export function narrowerMode(main, mode) {
  const now = childModeOf(configSections(readConfig(main)).field);
  return WIDTH[now] < WIDTH[mode] ? now : mode;
}

const listOf = (v) => (NONE.test(v) ? '' : v).split(',').map((s) => s.trim()).filter(Boolean);

// Whose issues and whose answers count, by the loop's settings, or by the config as it is now where that
// is narrower: a child that edits state.json lets nobody in.
export function narrowerTrust(main, { issuesFrom, answersFrom } = {}) {
  let field = () => '';
  try {
    ({ field } = configSections(readConfig(main)));
  } catch {
    // no config that can be read: nobody beside the user
  }
  const now = listOf(field('backlog', 'Answers from'));
  return {
    issuesFrom: issuesFrom === 'anyone' && field('backlog', 'Issues from').toLowerCase() === 'anyone' ? 'anyone' : 'trusted',
    answersFrom: Array.isArray(answersFrom) ? answersFrom.filter((who) => now.includes(who)) : [],
  };
}

// What the loop reads from the main checkout's .claude/ship-plan.md, once, at `start`. A limit that is
// set but cannot be read is an error: it must never count as no limit.
export function readSettings(main) {
  const file = configFile(main);
  const text = readConfig(main);
  const { sections, field } = configSections(text);
  const runner = parseConfig(text);
  const warnings = runner.warnings.filter((w) => w.startsWith('Location:'));
  checkFields(file, sections.get('backlog'), warnings);
  const value = (name) => {
    const v = field('backlog', name);
    return NONE.test(v) ? null : v;
  };
  const limit = (name, form, says) => {
    const v = value(name);
    if (v === null) return null;
    const m = form.exec(v);
    if (!m) throw new Error(`${file}: ## Backlog "${name}: ${v}" is not ${says}`);
    return Number(m[1]);
  };
  const count = (name, fallback) => {
    const v = value(name);
    if (v === null) return fallback;
    if (/^\d+$/.test(v)) return Number(v);
    warnings.push(`${name}: "${v}" is not a whole number; using ${fallback}`);
    return fallback;
  };
  const issuesFrom = field('backlog', 'Issues from').toLowerCase() || 'trusted';
  if (!['trusted', 'anyone'].includes(issuesFrom)) throw new Error(`${file}: ## Backlog "Issues from: ${field('backlog', 'Issues from')}" is not trusted or anyone`);
  const base = baseBranch(main, runner);
  if (!isBranch(base.name)) throw new Error(`${file}: "${base.name}" is not a branch name`);
  return {
    base: base.name,
    baseFrom: base.from,
    tracker: field('repo', 'Tracker').toLowerCase() || null,
    childMode: childModeOf(field, warnings),
    ...modelRows(sections.get('models'), { 'Backlog run': { model: 'opus', effort: 'high' } }, warnings)['Backlog run'],
    runnerMode: field('runner', 'Mode').toLowerCase() === 'runner',
    logsLocal: runner.logsLocal,
    rules: value('Rules'),
    answersFrom: listOf(field('backlog', 'Answers from')),
    issuesFrom,
    answerWait: count('Answer wait', 30),
    maxIssuesPerDay: limit('Max issues per day', /^(\d+)$/, 'a whole number'),
    maxCostPerDay: limit('Max cost per day', /^\$?(\d+(?:\.\d+)?)(?: ?USD)?$/i, 'an amount in USD'),
    maxNewQuestions: count('Max new questions', 10),
    groomEvery: count('Groom every', 7),
    blockedLabel: value('Blocked label'),
    warnings,
  };
}

const isBranch = (v) => typeof v === 'string' && /^[A-Za-z0-9][\w./-]*$/.test(v) && !v.includes('..');
export const PROFILES = ['fast', 'balanced', 'thorough'];

// The loop of state.json, for a command that puts its values into a prompt, an argument or a path. A
// child can write that file, so each one is checked again, every time.
export function checkedLoop({ area, settings }) {
  const good = {
    profile: area?.profile === null || PROFILES.includes(area?.profile),
    base: isBranch(settings?.base),
    model: typeof settings?.model === 'string' && MODEL_NAME.test(settings.model) && !settings.model.startsWith('-'),
    effort: EFFORTS.includes(settings?.effort),
    childMode: CHILD_MODES.includes(settings?.childMode),
  };
  const bad = Object.keys(good).filter((k) => !good[k]);
  if (bad.length) throw new Error(`state.json: the loop's ${bad.join(', ')} does not have the right form: start the loop again`);
}

// ---- state

const EMPTY = { loop: null, lastStop: null, lastGroom: null, listed: [], heldNow: [], starts: [], costs: [], issues: {} };
export function loadState(dir) {
  const state = { ...structuredClone(EMPTY), ...readState(dir) };
  // the keys name files and folders
  for (const key of Object.keys(state.issues)) {
    if (!isKey(key)) throw new Error(`${join(dir, 'state.json')}: ${JSON.stringify(key)} is not an issue key`);
  }
  return state;
}

// Read, change and write the state while no other command does: a `run` and a `note` may write at the
// same time. The mutex is a lock folder of its own, held for milliseconds; one left by a process that
// died is taken over (acquireLock). fn throws: nothing is written. fn must not wait and must not call
// this again.
const MUTEX_WAIT_MS = 10000;
export function update(dir, fn) {
  makeDir(dir);
  const mutex = join(dir, 'mutex');
  releaseLock(mutex, process.pid); // a dead process's, whose pid this one now has
  const nap = new Int32Array(new SharedArrayBuffer(4));
  for (const t0 = Date.now(); !acquireLock(mutex, process.pid).ok;) {
    if (Date.now() - t0 > MUTEX_WAIT_MS) throw new Error(`${join(mutex, 'lock')} is held by process ${readLock(mutex)?.runner ?? '?'}`);
    Atomics.wait(nap, 0, 0, 15);
  }
  try {
    const state = loadState(dir);
    const out = fn(state);
    writeState(dir, state);
    return out;
  } finally {
    releaseLock(mutex, process.pid);
  }
}

// What still lives of a `run` or `wait`: { process, child } (pids, or null), or null when nothing does.
// child is the leader of the child's process group, alive while anything of the group is.
export function living(dir) {
  const lock = readLock(dir);
  const pid = (p) => (Number.isInteger(p) && p > 1 && p !== process.pid ? p : null);
  const script = pid(lock?.runner);
  const child = pid(lock?.child);
  const left = { process: script && alive(script) ? script : null, child: child && (alive(child) || groupAlive(child)) ? child : null };
  return left.process || left.child ? left : null;
}

const beatFresh = (loop) => Math.abs(Date.now() - Date.parse(loop.beat)) < BEAT_MS;

// Refuse a new loop beside a live one. take: go past the sign of life, never past a living process.
// stale: one lives and gives no sign of life: a pid that another program has now, or a child whose
// script is gone.
export function refuseLive(dir, state, take) {
  const left = living(dir);
  if (left || (state.loop && !take && beatFresh(state.loop))) {
    const stale = left && !(state.loop && beatFresh(state.loop)) ? { stale: true } : {};
    throw new Refused({ held: { beat: state.loop?.beat ?? null, process: null, child: null, ...left, ...stale } });
  }
}

export const newLoop = (area, settings) => ({
  id: randomBytes(6).toString('hex'), beat: iso(), startedAt: iso(), area, settings, shipped: [], specs: [], results: [], failuresInARow: 0, costUsd: 0,
});

export const lost = (id, now) => new Refused({ lost: { loop: id, takenOver: Boolean(now), beat: now?.beat ?? null } });

// update() for the loop `id`: refused when it is no longer the state's; a new sign of life.
export function inLoop(dir, id, fn = () => {}) {
  return update(dir, (state) => {
    if (state.loop?.id !== id) throw lost(id, state.loop);
    state.loop.beat = iso();
    return fn(state);
  });
}

// ---- the log and the output

export function log(dir, ...lines) {
  const at = iso();
  appendFileSync(join(dir, 'log.md'), lines.map((l) => `${at} ${oneLine(l)}\n`).join(''));
}

// The one JSON object of a call that ends by a signal; a closed stdout is no reason to stop ending.
function printNow(body) {
  try {
    writeSync(1, `${JSON.stringify(body)}\n`);
  } catch {
    // nobody reads any more
  }
}

// ---- waiting, and holding the lock

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// Wait ms by the clock, looked at once a minute at least: a computer that slept through the time ends
// the wait when it wakes. A clock set back never makes it longer than ms of waiting.
export async function until(ms, { now = Date.now, tick = sleep } = {}) {
  const end = now() + ms;
  let waited = 0;
  for (let left; (left = Math.min(end - now(), ms - waited)) > 0;) {
    const step = Math.min(left, 60000);
    await tick(step);
    waited += step;
  }
}

const SIGNALS = ['SIGTERM', 'SIGINT', 'SIGHUP'];

// Run body() with `lock` held by this process. On a signal or an error outside body: no new child
// starts, the child's process group is ended, onEnd(why) writes the end and returns what is printed,
// the lock goes, the process exits. A group that outlives SIGKILL keeps the lock, which names it.
export async function holding(dir, id, onEnd, body) {
  const held = (left) => new Refused({ held: { beat: loadState(dir).loop?.beat ?? null, process: null, child: null, ...left } });
  const left = living(dir);
  if (left) throw held(left);
  releaseLock(dir); // a dead process's, whose pid this one now has
  const lock = acquireLock(dir, process.pid);
  if (!lock.ok) throw held({ process: lock.holder });

  let stopping = false;
  const attempt = (fn) => {
    try {
      return fn();
    } catch (e) {
      console.error(`backlog: ${e.message}`);
      return null;
    }
  };
  const stop = async (code, why) => {
    if (stopping) return;
    stopping = true;
    clearInterval(beats);
    haltChildren();
    let survivors = [];
    try {
      survivors = await endChildren();
    } finally {
      const end = attempt(() => onEnd(why)) ?? { error: why };
      if (survivors.length) attempt(() => setChildPid(dir, survivors[0]));
      else attempt(() => releaseLock(dir));
      printNow(survivors.length ? { ...end, childAlive: survivors[0] } : end);
      process.exit(code);
    }
  };
  const onSignal = (signal) => stop(128 + constants.signals[signal], `ended by ${signal}`);
  const onCrash = (e) => stop(1, `script error: ${oneLine(e?.message ?? e)}`);
  for (const s of SIGNALS) process.on(s, onSignal);
  process.on('uncaughtException', onCrash);
  process.on('unhandledRejection', onCrash);
  const beats = setInterval(() => attempt(() => update(dir, (state) => {
    if (state.loop?.id === id) state.loop.beat = iso();
  })), BEAT_EVERY_MS);
  // stop() is ending the process: nothing here goes on beside it
  const park = async () => {
    if (stopping) await new Promise(() => {});
  };
  try {
    const out = await body();
    await park();
    return out;
  } catch (e) {
    await park();
    if (!(e instanceof Refused || e instanceof Usage)) attempt(() => onEnd(`script error: ${oneLine(e.message)}`));
    throw e;
  } finally {
    clearInterval(beats);
    for (const s of SIGNALS) process.off(s, onSignal);
    process.off('uncaughtException', onCrash);
    process.off('unhandledRejection', onCrash);
    attempt(() => releaseLock(dir));
  }
}
