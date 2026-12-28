// `run <KEY>`: one issue's child run, from the limits to the result.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isEnvError, isLimitError, isNetworkError, logStore, redact, runChild } from '../../ship-plan/scripts/runner-child.mjs';
import { NET_RETRY_MINUTES } from '../../ship-plan/scripts/runner-phases.mjs';
import { DAY_MS, folderName, holding, inLoop, iso, loadState, log, MINUTE, oneLine, until, update, Usage } from './backlog-lib.mjs';
import { consumeHandoffs } from './backlog-handoff.mjs';
import { ensureWorktree, heldBy, ledgersOf, pending, readTrees, snapshot } from './backlog-work.mjs';

// What a child's last line can say, and which of them, with the script's own, count as a failure.
export const CHILD_RESULTS = ['done', 'merged-open', 'waiting', 'blocked', 'awaiting-review', 'awaiting-merge', 'not-merged', 'base-red'];
const FAILURES = ['blocked', 'no-result', 'not-merged'];
const SHIPPED = ['done', 'merged-open'];
// The work was cut off by something that has nothing to do with the issue: the next start goes on with it.
const CUT_OFF = ['usage-limit', 'env-error'];
const RESULT_LINE = new RegExp(`^[*\`]*UNATTENDED: (${CHILD_RESULTS.join('|')})(?![\\w-])[ :—-]*(.*)$`, 'gm');

const IDLE_MS = Number(process.env.SHIP_BACKLOG_IDLE_MS) || 120 * 60000;
const LIMIT_PAUSE_MINUTES = 30; // when the reset time is not known, or past
const LIMIT_MAX_MS = 6 * 3600e3;

// ---- answers

const COMMENT_LINE = /^Comment ([^\s,]+), read (\S.*?):\s*$/;

// The answers file's text, as it is. Its first line that is not empty must name the comment: the
// child tells by it which answers it has used.
export function readAnswersFile(file) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (e) {
    throw new Usage(`the answers file cannot be read: ${file}: ${e.code}`);
  }
  if (!COMMENT_LINE.test(text.split(/\r?\n/).find((l) => l.trim()) ?? '')) throw new Usage(`${file}: the first line must be "Comment <id>, read <time>:"`);
  return text;
}

// Whether a ledger says of every comment in the text that it was used.
function allUsed(text, ledgers) {
  const lines = new Set(ledgers.flatMap((l) => l.lines.map((x) => x.trim())));
  return text.split(/\r?\n/).map((l) => COMMENT_LINE.exec(l)).filter(Boolean)
    .every(([, id, time]) => lines.has(`Answers used: comment ${id}, read ${time}`));
}

// The answers of this run: those of an earlier run that no ledger shows as used (its child was cut
// off, or could not record them), then the given ones. A comment that comes twice is applied once.
function answersFor(issue, given) {
  let kept = null;
  try {
    kept = issue?.answers ? readFileSync(issue.answers, 'utf8') : null;
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  if (!kept || given?.includes(kept.trim())) return given;
  return given ? `${kept}${kept.endsWith('\n') ? '' : '\n'}\n${given}` : kept;
}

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
function limitReached(state, key) {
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
  const used = readdirSync(dir).filter((f) => f.startsWith(`${name}-`)).map((f) => /^(?:answers|prompt|report)-(\d+)\.md$/.exec(f.slice(name.length + 1))?.[1]).filter(Boolean);
  return 1 + Math.max(0, issue.runs ?? 0, ...used.map(Number));
}

export const interrupt = (main, key, issue, reason) => Object.assign(issue, { status: 'interrupted', reason, ledgers: snapshot(main, key) });

export function run({ main, dir, loop, key, given, plan }) {
  const name = folderName(key);
  const change = (fn) => update(dir, (state) => fn(state.issues[key], state));
  const onEnd = (why) => {
    change((issue) => issue?.status === 'running' && interrupt(main, key, issue, why));
    log(dir, `${key}: run interrupted: ${why}`);
    return { key, result: 'interrupted', reason: why, worktree: loadState(dir).issues[key]?.worktree ?? null };
  };

  return holding(dir, loop, onEnd, async () => {
    // 1. limits, and someone else's work
    const trees = readTrees(main);
    const begin = inLoop(dir, loop, (state) => {
      const twin = Object.keys(state.issues).find((k) => k !== key && folderName(k).toLowerCase() === name.toLowerCase());
      if (twin) throw new Usage(`${key} and ${twin} have the same folder name`);
      const issue = (state.issues[key] ??= {});
      // stored before anything can refuse the run: the session has marked these comments as read
      const answers = answersFor(issue, given);
      const n = nextRun(dir, name, issue);
      const file = answers ? join(dir, `${name}-answers-${n}.md`) : null;
      if (file) writeFileSync(file, answers);
      issue.answers = file;
      const refused = (result, reason, more) => {
        state.loop.failuresInARow = 0;
        return { refused: { key, result, reason, ...more, failuresInARow: 0, shipped: state.loop.shipped.length } };
      };
      const limit = limitReached(state, key);
      if (limit) return refused('limit-set', limit);
      const ledger = heldBy(main, key, issue, trees);
      if (ledger) return refused('held', `someone else works on it: ${ledger}`, { ledger });
      // what an interrupted run was started for holds for the one that goes on with it
      const asPlan = plan || (issue.status === 'interrupted' && Boolean(issue.run?.plan));
      Object.assign(issue, { status: 'running', reason: null, runs: n, run: { n, startedAt: iso(), plan: asPlan } });
      if (state.lastStop) state.lastStop.list = null; // from here on there is something new
      return { n, answers, asPlan, halfMade: issue.making, area: state.loop.area, settings: state.loop.settings };
    });
    if (begin.refused) {
      log(dir, `${key}: ${begin.refused.result}: ${begin.refused.reason}`);
      return begin.refused;
    }
    const { n, answers, asPlan, settings } = begin;
    log(dir, `${key}: run ${n} started${asPlan ? ' (ship-plan)' : ''}${answers ? ', with answers' : ''}`);
    const at = { n, answers, costUsd: 0, costUnknown: 0, children: 0, ms: 0, text: null, extra: {} };
    const end = (result, reason, extra) => finish({ main, dir, loop, key, name, at, result, reason: oneLine(reason), extra: { ...at.extra, ...extra } });

    // 2. the worktree
    const made = await ensureWorktree(main, key, settings.base, { halfMade: begin.halfMade, onMake: () => change((issue) => { issue.making = true; }) });
    if (!made.path) return end(made.env ? 'env-error' : 'blocked', made.env ?? made.blocked);
    change((issue) => Object.assign(issue, { making: false, worktree: made.path }));

    // 3. the prompt
    const prompt = promptText(key, { plan: asPlan, profile: begin.area.profile, answers });
    writeFileSync(join(dir, `${name}-prompt-${n}.md`), prompt);

    // 4. the child
    let mode = settings.childMode;
    if (mode === 'bypassPermissions' && process.env.SHIP_RUNNER_ALLOW_BYPASS !== '1') {
      mode = 'auto';
      at.extra.note = 'bypassPermissions refused, auto used: set SHIP_RUNNER_ALLOW_BYPASS=1';
    }
    at.extra.mode = mode;
    const logs = settings.logsLocal ? logStore(made.path) : null;
    if (logs?.why) at.extra.note = [at.extra.note, `log store not granted: ${logs.why}`].filter(Boolean).join('; ');
    const child = {
      dir, cwd: made.path, key: name, phase: 'run', prompt, model: settings.model, effort: settings.effort, mode,
      env: { SHIP_UNATTENDED: key }, runnerEnv: false, markerRe: RESULT_LINE, idleMs: IDLE_MS, logs: logs?.store ? logs : null,
    };
    change((issue, state) => {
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
      const r = await runChild(child);
      at.children++;
      at.ms += Date.now() - t0;
      at.costUsd += r.costUsd ?? 0;
      if (r.costUsd === null) at.costUnknown++;
      if (r.text) at.text = r.text;
      change((issue, state) => {
        state.costs = [...within24h(state.costs), { key, at: iso(), costUsd: r.costUsd }];
        if (state.loop) state.loop.costUsd += r.costUsd ?? 0;
        issue.costUsd = (issue.costUsd ?? 0) + (r.costUsd ?? 0);
        (issue.sessions ??= []).push({ run: n, at: iso(t0), sessionId: r.sessionId, costUsd: r.costUsd, minutes: Math.round((Date.now() - t0) / 60000) });
      });
      if (isLimitError(r.error)) {
        network = 0;
        const reset = r.limitResetsAt === null ? null : r.limitResetsAt * 1000;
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
    const cutOff = CUT_OFF.includes(result);
    if (cutOff) interrupt(main, key, issue, reason);
    else Object.assign(issue, { status: result, reason, ledgers: snapshot(main, key) });
    if (result === 'done' || (at.answers && allUsed(at.answers, ledgers))) issue.answers = null;
    Object.assign(issue, { result, report, endedAt: iso(), pending: asked.map(oneLine) });
    const mine = state.loop?.id === loop ? state.loop : { shipped: [], failuresInARow: 0 };
    mine.beat = iso();
    mine.failuresInARow = FAILURES.includes(result) ? mine.failuresInARow + 1 : 0;
    if (SHIPPED.includes(result) && !mine.shipped.includes(key)) mine.shipped.push(key);
    return {
      key, result, reason, run: at.n, minutes: Math.round(at.ms / 60000), costUsd: Number(at.costUsd.toFixed(4)), costUnknown: at.costUnknown,
      children: at.children, worktree: issue.worktree ?? null, report, pending: issue.pending, failuresInARow: mine.failuresInARow, shipped: mine.shipped.length, ...extra,
    };
  });
  log(dir, `${key}: run ${at.n} ended: ${result}${reason ? `: ${reason}` : ''} ($${out.costUsd.toFixed(2)}, ${out.children} ${out.children === 1 ? 'child' : 'children'})`);
  return out;
}
