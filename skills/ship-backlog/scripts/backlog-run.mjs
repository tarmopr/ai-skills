// `run <KEY>`: one issue's child run, from the limits to the result.
import { readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { grantLogStore, isEnvError, isLimitError, isNetworkError, redact, runChild } from '../../ship-plan/scripts/runner-child.mjs';
import { NET_RETRY_MINUTES } from '../../ship-plan/scripts/runner-phases.mjs';
import { checkedLoop, DAY_MS, folderName, holding, inLoop, iso, living, log, MINUTE, narrowerMode, newLoop, oneLine, until, update, Usage } from './backlog-lib.mjs';
import { allUsed, answersText, joinAnswers, keep, kept, readStore, rejectedLines, restore, settleQuestions } from './backlog-answers.mjs';
import { consumeHandoffs } from './backlog-handoff.mjs';
import { ensureWorktree, heldBy, lastSign, ledgersOf, pending, readTrees, snapshot, snapshotAfterLoss, worktreeOf } from './backlog-work.mjs';

// What a child's last line can say, and which of them, with the script's own, count as a failure.
export const CHILD_RESULTS = ['done', 'merged-open', 'waiting', 'blocked', 'awaiting-review', 'awaiting-merge', 'not-merged', 'base-red', 'spec-ready'];
export const FAILURES = ['blocked', 'no-result', 'not-merged'];
export const SHIPPED = ['done', 'merged-open'];
// What the user has not heard of yet, by issue: true when a run ended, false when only a comment was posted.
export const addNews = (state, key, ended) => { state.news = { ...state.news, [key]: ended || Boolean(state.news?.[key]) }; };
// The work was cut off by something that has nothing to do with the issue: the next start goes on with it.
export const CUT_OFF = ['usage-limit', 'env-error', 'limit-set'];
const RESULT_LINE = new RegExp(`^[*\`]*UNATTENDED: (${CHILD_RESULTS.join('|')})(?![\\w-])[ :—-]*(.*)$`, 'gm');

const IDLE_MS = Number(process.env.SHIP_BACKLOG_IDLE_MS) || 120 * 60000;
const LIMIT_PAUSE_MINUTES = 30; // when the reset time is not known, or past
const LIMIT_MAX_MS = 6 * 3600e3;
const LIMIT_ABSURD_MS = 8 * DAY_MS; // no limit lasts longer than a week: not a time in seconds
// A child ended in the middle of its work. It prints a result line per turn, so the cost it told is that
// of the turns before: after an idle kill or a signal always. Of the non-zero exits only one after an
// error as the last result is the end of the work: that cost is the whole one.
const COST_IN_PART = /^(?:child idle |killed by |exit \d+\b(?!; is_error: ))/;

function promptText(key, { plan, profile, answers, specOnly }) {
  const [skill, args] = plan ? ['ship-plan', `${key}: --session`] : ['ship-issue', `${key} --session`];
  const head = `Invoke the ai-skills:${skill} skill with the Skill tool, with the arguments "${args}${profile ? ` --profile ${profile}` : ''}". `
    + "You are a ship-backlog child run: nobody is watching; follow the skill's Unattended mode."
    + (specOnly ? ' This run is spec only: it ends after its question batch.' : '');
  return answers ? `${head}\n\nAnswers from the issue's comments, copied exactly:\n${answers}` : `${head}\n`;
}

// ---- limits

const within24h = (list) => list.filter((x) => Date.now() - Date.parse(x.at) < DAY_MS);

// The children that ended and told no cost, or only a part of it, by when each ended.
const unknownCosts = (state) => Object.entries(state.issues)
  .flatMap(([key, i]) => (i.sessions ?? []).filter((c) => c.costUsd === null && c.to).map((c) => ({ key, at: c.to })));

// Which limit stops a run of this issue, or null. The issues of a day are counted by issue: going on
// with one that was started in these 24 hours is no new one.
export function limitReached(state, key) {
  const { area, settings, shipped } = state.loop;
  // a questions loop ships nothing: its `max` counts the specs
  const counted = area.questions ? state.loop.specs ?? [] : shipped;
  if (area.max !== null && counted.length >= area.max) return `max ${area.max} is reached`;
  const started = new Set(within24h(state.starts).map((s) => s.key));
  if (settings.maxIssuesPerDay !== null && !started.has(key) && started.size >= settings.maxIssuesPerDay) return `Max issues per day: ${settings.maxIssuesPerDay} is reached`;
  if (settings.maxCostPerDay !== null) {
    const last = within24h(unknownCosts(state)).sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).at(-1);
    if (last) return `Max cost per day: ${settings.maxCostPerDay} USD, and the cost of a child of ${last.key} is unknown: no run before ${iso(Date.parse(last.at) + DAY_MS)}`;
    const cost = within24h(state.costs).reduce((sum, c) => sum + (c.costUsd ?? 0), 0);
    if (cost >= settings.maxCostPerDay) return `Max cost per day: ${settings.maxCostPerDay} USD is reached ($${cost.toFixed(2)})`;
  }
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
const cutOffPlan = (issue) => Boolean(issue?.run?.cutOff && issue.run.plan);

// What a run left open that ended without a word, neither its script nor its child alive: a child with no
// end in the state, and the issue still `running`.
function settleDead(main, dir, state) {
  if (living(dir)) return;
  for (const [key, issue] of Object.entries(state.issues)) {
    // whatever the issue's status, as the write of an end can fail: with none, its cost counts nowhere
    const child = issue.sessions?.find((c) => !c.to);
    // it ended at its last sign of life, maybe days ago, not now
    if (child) child.to = iso(Math.max(lastSign(dir, key), Date.parse(child.at) || Date.now()));
    if (issue.status !== 'running') continue;
    cutShort(issue, 'the script ended without a word');
    // with no child running, they are as the last one to end left them
    if (child) issue.ledgers = snapshotAfterLoss(main, dir, key, issue.ledgers);
  }
}

// What a command of the session finds first, in update(): an issue whose run is dead, and the questions
// and answers as no child wrote them. Returns { texts, rejected }, texts null while a run or a wait
// lives: its script has them in memory then.
export function settle(main, dir, state) {
  if (living(dir)) return { texts: null, rejected: [] };
  settleDead(main, dir, state);
  const { texts, rejected } = readStore(main, Object.keys(state.issues));
  const all = [...rejected, ...settleQuestions(state, texts)];
  log(dir, ...rejectedLines(all));
  return { texts, rejected: all };
}

// How many of the loop's last runs failed, one after the other.
export function tally(loop) {
  loop.results = loop.results.slice(-50);
  const ok = loop.results.findLastIndex((r) => !r.failed);
  return (loop.failuresInARow = loop.results.length - 1 - ok);
}

export function run({ main, dir, loop, key, plan, specOnly }) {
  const name = folderName(key);
  const change = (fn) => update(dir, (state) => fn(state.issues[key], state));
  const progress = { keys: [], answers: null, texts: null, childRuns: false, rejected: [], costUsd: 0, costUnknown: 0, children: 0, ms: 0, text: null, extra: {}, notes: [] };
  // The child has ended, however it did. First the answers are as before it: whatever it made of
  // state.json, which is read only then. The ledgers as it left them are its own.
  const childEnded = (fn) => {
    progress.childRuns = false;
    const tell = (rejected) => {
      progress.rejected.push(...rejected);
      log(dir, ...rejectedLines(rejected));
    };
    tell(restore(main, progress.keys, progress.texts));
    change((issue, state) => {
      tell(settleQuestions(state, progress.texts, progress.keys));
      Object.assign(issue.sessions.at(-1), { to: iso() });
      issue.ledgers = snapshot(main, key);
      fn?.(issue, state);
    });
  };
  const onEnd = (why) => {
    if (progress.childRuns) childEnded();
    change((issue) => {
      if (issue?.status === 'running') cutShort(issue, why);
    });
    log(dir, `${key}: run interrupted: ${why}`);
    return { key, result: 'interrupted', reason: why, worktree: worktreeOf(main, key), answersRejected: progress.rejected };
  };

  return holding(dir, loop, onEnd, async () => {
    // 1. limits, and someone else's work
    const trees = readTrees(main);
    const begin = inLoop(dir, loop, (state) => {
      checkedLoop(state.loop);
      const childMode = narrowerMode(main, state.loop.settings.childMode);
      const twin = Object.keys(state.issues).find((k) => k !== key && folderName(k).toLowerCase() === name.toLowerCase());
      if (twin) throw new Usage(`${key} and ${twin} have the same folder name`);
      // a child can write state.json: the flag of each run must agree with the loop
      const questions = Boolean(state.loop.area.questions);
      if (specOnly !== questions) throw new Usage(`this loop is ${questions ? 'a' : 'no'} questions loop: run ${key} ${questions ? 'with' : 'without'} --spec-only`);
      if (specOnly && (plan || cutOffPlan(state.issues[key]) || ledgersOf(main, key).some((l) => l.kind === 'plan'))) {
        throw new Usage(`${key}: its build has begun: not in a questions loop`);
      }
      const issue = (state.issues[key] ??= {});
      // stored before anything can refuse the run: the session has marked these comments as read
      const found = settle(main, dir, state);
      Object.assign(progress, { keys: Object.keys(state.issues), texts: found.texts, rejected: found.rejected, answers: joinAnswers(kept(found.texts, key), answersText(issue.questions)) });
      keep(main, progress.texts, key, progress.answers);
      const refused = (result, reason, more) => {
        if (issue.goOn?.status && !issue.status) Object.assign(issue, { status: issue.goOn.status, reason: issue.goOn.reason });
        state.loop.results.push({ key, run: null, failed: false });
        return { refused: { key, result, reason, ...more, answersRejected: progress.rejected, failuresInARow: tally(state.loop), shipped: state.loop.shipped.length } };
      };
      const limit = limitReached(state, key);
      if (limit) return refused('limit-set', limit);
      const ledger = heldBy(main, key, issue, trees);
      if (ledger) return refused('held', `someone else works on it: ${ledger}`, { ledger });
      const n = nextRun(dir, name, issue);
      const asPlan = plan || cutOffPlan(issue);
      Object.assign(issue, { status: 'running', reason: null, runs: n, run: { n, startedAt: iso(), plan: asPlan, specOnly } });
      delete issue.goOn;
      if (state.lastStop) state.lastStop.keys = null; // from here on there is something new
      return { n, asPlan, halfMade: issue.making, area: state.loop.area, settings: { ...state.loop.settings, childMode } };
    });
    if (begin.refused) {
      log(dir, `${key}: ${begin.refused.result}: ${begin.refused.reason}`);
      return begin.refused;
    }
    const { n, asPlan, settings } = begin;
    log(dir, `${key}: run ${n} started${asPlan ? ' (ship-plan)' : ''}${specOnly ? ' (spec only)' : ''}${progress.answers ? ', with answers' : ''}`);
    progress.n = n;
    const end = (result, reason, extra) => finish({ main, dir, loop, key, name, specOnly, progress, result, reason: oneLine(reason), extra: { ...progress.extra, ...extra } });

    // 2. the worktree
    const made = await ensureWorktree(main, key, settings.base, { halfMade: begin.halfMade, onMake: () => change((issue) => { issue.making = true; }) });
    if (!made.path) return end(made.env ? 'env-error' : 'blocked', made.env ?? made.blocked);
    change((issue) => Object.assign(issue, { making: false, worktree: made.path }));

    // 3. the prompt
    const prompt = promptText(key, { plan: asPlan, profile: begin.area.profile, answers: progress.answers, specOnly });
    writeFileSync(join(dir, `${name}-prompt-${n}.md`), prompt);

    // 4. the child
    let mode = settings.childMode;
    if (mode === 'bypassPermissions' && process.env.SHIP_RUNNER_ALLOW_BYPASS !== '1') {
      mode = 'auto';
      progress.notes.push('bypassPermissions refused, auto used: set SHIP_RUNNER_ALLOW_BYPASS=1');
    }
    progress.extra.mode = mode;
    // the local log store, from the main checkout: a child can rewrite its worktree's `.git` file
    const logs = settings.logsLocal ? { store: join(main, '.superpowers', 'ship-logs'), expected: join(realpathSync(main), '.superpowers', 'ship-logs') } : null;
    const grant = logs ? grantLogStore(logs) : {};
    if (grant.why) progress.notes.push(`log store not granted: ${oneLine(grant.why)}`);
    if (progress.notes.length) progress.extra.note = progress.notes.join('; ');
    for (const text of progress.notes) log(dir, `${key}: run ${n}: ${text}`);
    const child = {
      dir, cwd: made.path, key: name, phase: 'run', prompt, model: settings.model, effort: settings.effort, mode,
      env: { SHIP_UNATTENDED: key, SHIP_SPEC_ONLY: specOnly ? key : '' }, runnerEnv: false, markerRe: RESULT_LINE, idleMs: IDLE_MS, logs,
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
    let failed = null; // why the first try gave no result
    for (;;) {
      // the child before may have used a limit up, or told no cost. After a failed try the run is a
      // failure: left as interrupted, the issue would go first in the next loop and fail again
      const limit = progress.children ? inLoop(dir, loop, (state) => limitReached(state, key)) : null;
      if (limit) return failed ? end('no-result', `${failed}; no second try: ${limit}`) : end('limit-set', limit);
      const t0 = Date.now();
      progress.childRuns = true;
      change((issue) => (issue.sessions ??= []).push({ run: n, at: iso(t0), to: null, sessionId: null, costUsd: null, minutes: null }));
      const r = await runChild(child);
      // a child that never started, or that `claude` refused before a session began, cost nothing
      const error = r.error ?? '';
      const neverBegan = /^spawn failed:/.test(error) || (/^exit \d/.test(error) && !r.sessionId && r.costUsd === null);
      const costUsd = neverBegan ? 0 : r.costUsd;
      const wholeCost = !neverBegan && COST_IN_PART.test(error) ? null : costUsd; // the sums take the part too
      progress.children++;
      progress.ms += Date.now() - t0;
      progress.costUsd += costUsd ?? 0;
      if (wholeCost === null) progress.costUnknown++;
      if (r.text) progress.text = r.text;
      childEnded((issue, state) => {
        state.costs = [...within24h(state.costs), { key, at: iso(), costUsd }];
        if (state.loop) state.loop.costUsd += costUsd ?? 0;
        issue.costUsd = (issue.costUsd ?? 0) + (costUsd ?? 0);
        Object.assign(issue.sessions.at(-1), { sessionId: r.sessionId, costUsd: wholeCost, minutes: Math.round((Date.now() - t0) / 60000) });
      });
      if (isLimitError(r.error)) {
        network = 0;
        const stated = r.limitResetsAt === null ? null : r.limitResetsAt * 1000;
        const reset = stated !== null && stated - Date.now() < LIMIT_ABSURD_MS ? stated : null;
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
      if (r.marker && !idle) {
        // as `spec-ready` the issue would be ranked and run again without end
        if (r.marker.status === 'spec-ready' && !specOnly) return end('blocked', 'the child wrote only a spec');
        return end(r.marker.status, r.marker.text.replace(/[*`]+$/, ''));
      }
      const why = r.error ?? 'the child ended without an UNATTENDED: line';
      if (failed) return end('no-result', why);
      failed = why;
      log(dir, `${key}: ${why}; once more, if no limit forbids it`);
    }
  });
}

// 6. The report, the handoff and the state, in this order: cut off before the state is written, the
// issue is still `running`, and the next start goes on with it.
function finish({ main, dir, loop, key, name, specOnly, progress, result, reason, extra }) {
  const report = progress.text === null ? null : join(dir, `${name}-report-${progress.n}.md`);
  if (report) writeFileSync(report, `${redact(progress.text).trimEnd()}\n`);
  const ledgers = ledgersOf(main, key);
  const asked = pending(ledgers);
  const applied = progress.answers && progress.children && ledgers.length && !asked.length && ![...CUT_OFF, 'no-result'].includes(result);
  if (result === 'done' || applied) consumeHandoffs(main, key);
  const out = update(dir, (state) => {
    const issue = state.issues[key];
    if (CUT_OFF.includes(result)) cutShort(issue, reason);
    else Object.assign(issue, { status: result, reason });
    // `done` with a question still pending is no proof that the answers were used
    if (progress.answers && (allUsed(progress.answers, ledgers) || (result === 'done' && !asked.length))) keep(main, progress.texts, key, null);
    Object.assign(issue, { result, report, endedRun: progress.n, endedAt: iso(), pending: asked.map(oneLine) });
    const mine = state.loop?.id === loop ? state.loop : newLoop({}, {});
    mine.beat = iso();
    if (!CUT_OFF.includes(result)) addNews(state, key, true);
    mine.results.push({ key, run: progress.n, failed: FAILURES.includes(result) });
    if (SHIPPED.includes(result) && !mine.shipped.includes(key)) mine.shipped.push(key);
    if (specOnly && !CUT_OFF.includes(result)) mine.specs = [...new Set([...(mine.specs ?? []), key])];
    return {
      key, result, reason, run: progress.n, minutes: Math.round(progress.ms / 60000), costUsd: Number(progress.costUsd.toFixed(4)), costUnknown: progress.costUnknown,
      children: progress.children, worktree: worktreeOf(main, key), report, pending: issue.pending, answersRejected: progress.rejected, failuresInARow: tally(mine), shipped: mine.shipped.length, specs: mine.specs?.length ?? 0, ...extra,
    };
  });
  log(dir, `${key}: run ${progress.n} ended: ${result}${reason ? `: ${reason}` : ''} ($${out.costUsd.toFixed(2)}, ${out.children} ${out.children === 1 ? 'child' : 'children'})`);
  return out;
}
