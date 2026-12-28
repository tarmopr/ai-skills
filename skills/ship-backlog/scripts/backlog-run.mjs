// `run <KEY>`: one issue's child run, from the limits to the result.
import { readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { grantLogStore, isEnvError, isLimitError, isNetworkError, redact, runChild } from '../../ship-plan/scripts/runner-child.mjs';
import { NET_RETRY_MINUTES } from '../../ship-plan/scripts/runner-phases.mjs';
import { checkedLoop, DAY_MS, folderName, holding, inLoop, iso, living, loadState, log, MINUTE, narrowerMode, newLoop, oneLine, until, update, Usage } from './backlog-lib.mjs';
import { allUsed, joinAnswers, keep, kept, readStore, rejectedLines, restore } from './backlog-answers.mjs';
import { consumeHandoffs } from './backlog-handoff.mjs';
import { ensureWorktree, heldBy, ledgersOf, pending, readTrees, snapshot, snapshotAfterLoss, worktreeOf } from './backlog-work.mjs';

// What a child's last line can say, and which of them, with the script's own, count as a failure.
export const CHILD_RESULTS = ['done', 'merged-open', 'waiting', 'blocked', 'awaiting-review', 'awaiting-merge', 'not-merged', 'base-red'];
export const FAILURES = ['blocked', 'no-result', 'not-merged'];
export const SHIPPED = ['done', 'merged-open'];
// The work was cut off by something that has nothing to do with the issue: the next start goes on with it.
const CUT_OFF = ['usage-limit', 'env-error'];
const RESULT_LINE = new RegExp(`^[*\`]*UNATTENDED: (${CHILD_RESULTS.join('|')})(?![\\w-])[ :—-]*(.*)$`, 'gm');

const IDLE_MS = Number(process.env.SHIP_BACKLOG_IDLE_MS) || 120 * 60000;
const LIMIT_PAUSE_MINUTES = 30; // when the reset time is not known, or past
const LIMIT_MAX_MS = 6 * 3600e3;
const LIMIT_ABSURD_MS = 8 * DAY_MS; // no limit lasts longer than a week: not a time in seconds

function promptText(key, { plan, profile, answers }) {
  const [skill, args] = plan ? ['ship-plan', `${key}: --session`] : ['ship-issue', `${key} --session`];
  const head = `Invoke the ai-skills:${skill} skill with the Skill tool, with the arguments "${args}${profile ? ` --profile ${profile}` : ''}". `
    + "You are a ship-backlog child run: nobody is watching; follow the skill's Unattended mode.";
  return answers ? `${head}\n\nAnswers from the issue's comments, copied exactly:\n${answers}` : `${head}\n`;
}

// ---- limits

const within24h = (list) => list.filter((x) => Date.now() - Date.parse(x.at) < DAY_MS);

// Which limit stops a run of this issue, or null. The issues of a day are counted by issue: going on
// with one that was started in these 24 hours is no new one.
export function limitReached(state, key) {
  const { area, settings, shipped } = state.loop;
  if (area.max !== null && shipped.length >= area.max) return `max ${area.max} is reached`;
  const started = new Set(within24h(state.starts).map((s) => s.key));
  if (settings.maxIssuesPerDay !== null && !started.has(key) && started.size >= settings.maxIssuesPerDay) return `Max issues per day: ${settings.maxIssuesPerDay} is reached`;
  const cost = within24h(state.costs).reduce((sum, c) => sum + (c.costUsd ?? 0), 0);
  if (settings.maxCostPerDay !== null && cost >= settings.maxCostPerDay) return `Max cost per day: ${settings.maxCostPerDay} USD is reached ($${cost.toFixed(2)})`;
  return null;
}

// ---- the run

// The number of this run: one more than any the state or a file in the folder has.
function nextRun(dir, name, issue) {
  const used = readdirSync(dir).filter((f) => f.startsWith(`${name}-`)).map((f) => /^(?:prompt|report)-(\d+)\.md$/.exec(f.slice(name.length + 1))?.[1]).filter(Boolean);
  return 1 + Math.max(0, Number.isSafeInteger(issue.runs) ? issue.runs : 0, ...used.map(Number));
}

// The issue's work was cut off, and what the run was for (`plan`) holds for the one that goes on with it.
const cutShort = (issue, reason) => Object.assign(issue, { status: 'interrupted', reason, run: { ...issue.run, cutOff: true } });

// The issues whose run ended without a word: neither its script nor its child lives, the state still
// says `running`. Called in update(), by every command that reads or sets a status.
export function settleDead(main, dir, state) {
  if (living(dir)) return;
  for (const [key, issue] of Object.entries(state.issues)) {
    if (issue.status !== 'running') continue;
    cutShort(issue, 'the script ended without a word');
    const child = issue.sessions?.find((c) => !c.to);
    if (!child) continue; // none was running: the ledgers are as the last child to end left them
    child.to = iso();
    issue.ledgers = snapshotAfterLoss(main, dir, key, issue.ledgers);
  }
}

// How many of the loop's last runs failed, one after the other.
export function tally(loop) {
  loop.results = loop.results.slice(-50);
  const ok = loop.results.findLastIndex((r) => !r.failed);
  return (loop.failuresInARow = loop.results.length - 1 - ok);
}

export function run({ main, dir, loop, key, given, plan }) {
  const name = folderName(key);
  const change = (fn) => update(dir, (state) => fn(state.issues[key], state));
  const at = { keys: [], answers: null, texts: null, childRuns: false, rejected: [], costUsd: 0, costUnknown: 0, children: 0, ms: 0, text: null, extra: {}, notes: [] };
  // The child has ended, however it did. First the answers are as before it: whatever it made of
  // state.json, which is read only then. The ledgers as it left them are its own.
  const childEnded = (fn) => {
    at.childRuns = false;
    const rejected = restore(main, at.keys, at.texts);
    at.rejected.push(...rejected);
    log(dir, ...rejectedLines(rejected));
    change((issue, state) => {
      Object.assign(issue.sessions.at(-1), { to: iso() });
      issue.ledgers = snapshot(main, key);
      fn?.(issue, state);
    });
  };
  const onEnd = (why) => {
    if (at.childRuns) childEnded();
    change((issue) => {
      if (issue?.status === 'running') cutShort(issue, why);
    });
    log(dir, `${key}: run interrupted: ${why}`);
    return { key, result: 'interrupted', reason: why, worktree: worktreeOf(main, key), answersRejected: at.rejected };
  };

  return holding(dir, loop, onEnd, async () => {
    // 1. limits, and someone else's work
    const trees = readTrees(main);
    const begin = inLoop(dir, loop, (state) => {
      checkedLoop(state.loop);
      const childMode = narrowerMode(main, state.loop.settings.childMode);
      const twin = Object.keys(state.issues).find((k) => k !== key && folderName(k).toLowerCase() === name.toLowerCase());
      if (twin) throw new Usage(`${key} and ${twin} have the same folder name`);
      const issue = (state.issues[key] ??= {});
      settleDead(main, dir, state);
      // stored before anything can refuse the run: the session has marked these comments as read
      const found = readStore(main, Object.keys(state.issues));
      Object.assign(at, { keys: Object.keys(state.issues), texts: found.texts, rejected: found.rejected, answers: joinAnswers(kept(found.texts, key), given) });
      log(dir, ...rejectedLines(found.rejected));
      keep(main, at.texts, key, at.answers);
      const refused = (result, reason, more) => {
        if (issue.goOn?.status && !issue.status) Object.assign(issue, { status: issue.goOn.status, reason: issue.goOn.reason });
        state.loop.results.push({ key, run: null, failed: false });
        return { refused: { key, result, reason, ...more, answersRejected: at.rejected, failuresInARow: tally(state.loop), shipped: state.loop.shipped.length } };
      };
      const limit = limitReached(state, key);
      if (limit) return refused('limit-set', limit);
      const ledger = heldBy(main, key, issue, trees);
      if (ledger) return refused('held', `someone else works on it: ${ledger}`, { ledger });
      const n = nextRun(dir, name, issue);
      const asPlan = plan || Boolean(issue.run?.cutOff && issue.run.plan);
      Object.assign(issue, { status: 'running', reason: null, runs: n, run: { n, startedAt: iso(), plan: asPlan } });
      delete issue.goOn;
      if (state.lastStop) state.lastStop.list = null; // from here on there is something new
      return { n, asPlan, halfMade: issue.making, area: state.loop.area, settings: { ...state.loop.settings, childMode } };
    });
    if (begin.refused) {
      log(dir, `${key}: ${begin.refused.result}: ${begin.refused.reason}`);
      return begin.refused;
    }
    const { n, asPlan, settings } = begin;
    log(dir, `${key}: run ${n} started${asPlan ? ' (ship-plan)' : ''}${at.answers ? ', with answers' : ''}`);
    at.n = n;
    const end = (result, reason, extra) => finish({ main, dir, loop, key, name, at, result, reason: oneLine(reason), extra: { ...at.extra, ...extra } });

    // 2. the worktree
    const made = await ensureWorktree(main, key, settings.base, { halfMade: begin.halfMade, onMake: () => change((issue) => { issue.making = true; }) });
    if (!made.path) return end(made.env ? 'env-error' : 'blocked', made.env ?? made.blocked);
    change((issue) => Object.assign(issue, { making: false, worktree: made.path }));

    // 3. the prompt
    const prompt = promptText(key, { plan: asPlan, profile: begin.area.profile, answers: at.answers });
    writeFileSync(join(dir, `${name}-prompt-${n}.md`), prompt);

    // 4. the child
    let mode = settings.childMode;
    if (mode === 'bypassPermissions' && process.env.SHIP_RUNNER_ALLOW_BYPASS !== '1') {
      mode = 'auto';
      at.notes.push('bypassPermissions refused, auto used: set SHIP_RUNNER_ALLOW_BYPASS=1');
    }
    at.extra.mode = mode;
    // the local log store, from the main checkout: a child can rewrite its worktree's `.git` file
    const logs = settings.logsLocal ? { store: join(main, '.superpowers', 'ship-logs'), expected: join(realpathSync(main), '.superpowers', 'ship-logs') } : null;
    const grant = logs ? grantLogStore(logs) : {};
    if (grant.why) at.notes.push(`log store not granted: ${oneLine(grant.why)}`);
    if (at.notes.length) at.extra.note = at.notes.join('; ');
    for (const text of at.notes) log(dir, `${key}: run ${n}: ${text}`);
    const child = {
      dir, cwd: made.path, key: name, phase: 'run', prompt, model: settings.model, effort: settings.effort, mode,
      env: { SHIP_UNATTENDED: key }, runnerEnv: false, markerRe: RESULT_LINE, idleMs: IDLE_MS, logs,
    };
    change((issue, state) => {
      if (issue.listed) issue.prKnown = issue.listed.pr;
      state.starts = [...within24h(state.starts), { key, at: iso() }];
    });

    // 5. what cuts a child off
    const pause = async (ms, why) => {
      change((issue) => { issue.run.waitingUntil = iso(Date.now() + ms); });
      log(dir, `${key}: ${why}; the next try is at ${iso(Date.now() + ms)}`);
      await until(ms);
      change((issue) => { delete issue.run.waitingUntil; });
    };
    let network = 0;
    let again = false;
    for (;;) {
      const t0 = Date.now();
      at.childRuns = true;
      change((issue) => (issue.sessions ??= []).push({ run: n, at: iso(t0), to: null, sessionId: null, costUsd: null, minutes: null }));
      const r = await runChild(child);
      at.children++;
      at.ms += Date.now() - t0;
      at.costUsd += r.costUsd ?? 0;
      if (r.costUsd === null) at.costUnknown++;
      if (r.text) at.text = r.text;
      childEnded((issue, state) => {
        state.costs = [...within24h(state.costs), { key, at: iso(), costUsd: r.costUsd }];
        if (state.loop) state.loop.costUsd += r.costUsd ?? 0;
        issue.costUsd = (issue.costUsd ?? 0) + (r.costUsd ?? 0);
        Object.assign(issue.sessions.at(-1), { sessionId: r.sessionId, costUsd: r.costUsd, minutes: Math.round((Date.now() - t0) / 60000) });
      });
      if (isLimitError(r.error)) {
        network = 0;
        const given = r.limitResetsAt === null ? null : r.limitResetsAt * 1000;
        const reset = given !== null && given - Date.now() < LIMIT_ABSURD_MS ? given : null;
        if (reset !== null && reset - Date.now() > LIMIT_MAX_MS) return end('usage-limit', `usage limit until ${iso(reset)}`, { resetsAt: iso(reset) });
        const left = reset === null ? 0 : reset + MINUTE - Date.now();
        await pause(left > 0 ? left : LIMIT_PAUSE_MINUTES * MINUTE, 'usage limit');
        continue;
      }
      if (isNetworkError(r.error)) {
        if (network >= NET_RETRY_MINUTES.length) return end('env-error', r.error);
        await pause(NET_RETRY_MINUTES[network++] * MINUTE, 'network error');
        continue;
      }
      network = 0;
      if (isEnvError(r.error)) return end('env-error', r.error);
      const idle = /^child idle /.test(r.error ?? '');
      if (r.marker && !idle) return end(r.marker.status, r.marker.text.replace(/[*`]+$/, ''));
      const why = r.error ?? 'the child ended without an UNATTENDED: line';
      if (again) return end('no-result', why);
      again = true;
      log(dir, `${key}: ${why}; once more`);
    }
  });
}

// 6. The report, the handoff and the state, in this order: cut off before the state is written, the
// issue is still `running`, and the next start goes on with it.
function finish({ main, dir, loop, key, name, at, result, reason, extra }) {
  const report = at.text === null ? null : join(dir, `${name}-report-${at.n}.md`);
  if (report) writeFileSync(report, `${redact(at.text).trimEnd()}\n`);
  const ledgers = ledgersOf(main, key);
  const asked = pending(ledgers);
  const applied = at.answers && at.children && ledgers.length && !asked.length && ![...CUT_OFF, 'no-result'].includes(result);
  if (result === 'done' || applied) consumeHandoffs(main, key);
  const out = update(dir, (state) => {
    const issue = state.issues[key];
    if (CUT_OFF.includes(result)) cutShort(issue, reason);
    else Object.assign(issue, { status: result, reason });
    // `done` with a question still pending is no proof that the answers were used
    if (at.answers && (allUsed(at.answers, ledgers) || (result === 'done' && !asked.length))) keep(main, at.texts, key, null);
    Object.assign(issue, { result, report, endedRun: at.n, endedAt: iso(), pending: asked.map(oneLine) });
    const mine = state.loop?.id === loop ? state.loop : newLoop({}, {});
    mine.beat = iso();
    mine.results.push({ key, run: at.n, failed: FAILURES.includes(result) });
    if (SHIPPED.includes(result) && !mine.shipped.includes(key)) mine.shipped.push(key);
    return {
      key, result, reason, run: at.n, minutes: Math.round(at.ms / 60000), costUsd: Number(at.costUsd.toFixed(4)), costUnknown: at.costUnknown,
      children: at.children, worktree: worktreeOf(main, key), report, pending: issue.pending, answersRejected: at.rejected, failuresInARow: tally(mine), shipped: mine.shipped.length, ...extra,
    };
  });
  log(dir, `${key}: run ${at.n} ended: ${result}${reason ? `: ${reason}` : ''} ($${out.costUsd.toFixed(2)}, ${out.children} ${out.children === 1 ? 'child' : 'children'})`);
  return out;
}
