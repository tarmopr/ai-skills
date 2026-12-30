#!/usr/bin/env node
// ship-backlog's script: what must not depend on a model. The lock, the state, the limits, the
// worktrees, the headless child runs, the waits and the handoff file. Run from any checkout of the repo:
//   node backlog.mjs start <area.json> [--take-over]   takes the loop: { milestone, topic, max, profile, questions }
//   node backlog.mjs state                             prints the state, indented, writes nothing
//   node backlog.mjs tell <reason file>                whether this reason was not told in the last 24 hours; it counts as told now
//   node backlog.mjs editors <KEY> <repo>              who edited the text or the title of a GitHub issue; reads only
// and, each with --loop <the id start printed>:
//   seen <list.json>                   which issues to read again: [{ key, updatedAt, blockers: [{ key, done }], pr }]
//   note <KEY> <fields.json>           merges NOTES' fields into the issue; `questions` not while a run or a wait lives
//   groomed                            stores that a full groom ended now
//   log <file>                         the file as one dated line in log.md
//   run <KEY> [--plan | --spec-only]   one child run with the answers in the issue's questions, to its result
//   wait <minutes>
//   handoff <KEY> <questions.md>
//   tidy <KEY>                         copies the ledgers and removes the worktree, or says why not
//   stop <reason.json>                 { kind, text }; releases the loop, and says whether the user is told
// Free text comes only from files. Each call prints one JSON object. Exit: 0 done, 1 error, 2 usage,
// 3 the loop is held or lost; 128+n when signal n ended a run or a wait.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { excludeRunFiles } from '../../ship-plan/scripts/runner.mjs';
import { makeDir, runGit } from '../../ship-plan/scripts/runner-lib.mjs';
import { checkedLoop, checkKey, DAY_MS, holding, inLoop, iso, living, loadState, log, lost, mainCheckout, MINUTE, narrowerTrust, newLoop, oneLine, PROFILES, readSettings, redactAll, refuseLive, Refused, stateDir, until, update, Usage } from './backlog-lib.mjs';
import { answersFile, isQuestions, keepQuestions, kept, LINE_ENDS, peekQuestions, settleQuestions } from './backlog-answers.mjs';
import { writeHandoff } from './backlog-handoff.mjs';
import { addNews, CHILD_RESULTS, FAILURES, limitReached, run, settle, SHIPPED, tally } from './backlog-run.mjs';
import { heldBy, readTrees, snapshot, tidy, worktreeOf, worktreePath } from './backlog-work.mjs';

export { until };

// ---- input

function readText(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch (e) {
    throw new Usage(`${file}: ${e.code}`);
  }
}
function readJson(file) {
  const text = readText(file);
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Usage(`${file}: ${oneLine(e.message)}`);
  }
}
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v) => typeof v === 'string';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function fieldsOf(value, known, what) {
  if (!isObject(value)) throw new Usage(`${what}: not a JSON object`);
  for (const [name, v] of Object.entries(value)) {
    if (!Object.hasOwn(known, name)) throw new Usage(`${what}: unknown field "${name}" (known: ${Object.keys(known).join(', ')})`);
    if (v !== null && !known[name](v)) throw new Usage(`${what}: "${name}" does not have the right form`);
  }
  return value;
}

const AREA = {
  milestone: isText,
  topic: isText,
  max: (v) => Number.isInteger(v) && v > 0,
  profile: (v) => PROFILES.includes(v),
  questions: (v) => v === true,
};

const blockerList = (v) => Array.isArray(v) && v.every((b) => isObject(b) && isText(b.key) && typeof b.done === 'boolean');
const blockersOf = (v) => (v ?? []).map(({ key, done }) => ({ key, done })).sort((a, b) => (a.key < b.key ? -1 : 1));

// The statuses the session may set: a child's result, once checked against the world, or `question`
// (asked about its readiness), `skipped` or `reassigned` (someone else's by now), which set it aside,
// `back` (the status it had before that), and `open` (the user's word to go on with it).
const ASIDE = ['skipped', 'reassigned'];
const NOTED_STATUS = [...CHILD_RESULTS, 'no-result', 'question', ...ASIDE, 'back', 'open'];
// What the loop can owe an issue: a read, a look for others' words or edits, or a post that failed; a question held back.
const UNDONE = ['not read', 'question held back', 'edits not read', 'PR not read', 'comments not read', 'not posted'];
const NOTES = {
  verdict: (v) => isText(v) || isObject(v),
  updatedAt: isText,
  blockers: blockerList,
  pr: () => true,
  status: (v) => NOTED_STATUS.includes(v),
  title: isText,
  url: isText,
  askedAt: isText,
  lastSeen: isText,
  ownComments: (v) => Array.isArray(v) && v.every(isText),
  questions: isQuestions,
  baseline: (v) => Array.isArray(v) && v.every(isText),
  undone: (v) => isObject(v) && Object.entries(v).every(([kind, why]) => UNDONE.includes(kind) && (why === null || isText(why))),
  handled: (v) => Number.isInteger(v) && v > 0,
};
const STOP_KINDS = ['nothing', 'limit', 'fault', 'user'];

// ---- commands

// What the loop waits on, a person or a PR; `interrupted` issues are listed apart.
const WAITING = NOTED_STATUS.filter((s) => !['done', 'back', 'open'].includes(s));
// The issues whose last run ended with a result that the session has not noted as handled.
const unhandledOf = (state) => Object.entries(state.issues).filter(([, i]) => i.status !== 'running' && i.runs && i.endedRun === i.runs && i.handled !== i.runs)
  .map(([key, i]) => ({ key, run: i.runs, result: i.result, reason: i.reason ?? null, pending: i.pending ?? [], report: i.report ?? null }));
// Of these, what stopped the loop then is no reason to stop a new one.
const LOOP_ENDS = ['usage-limit', 'env-error', 'limit-set', 'base-red'];
const keptOf = (main, state) => Object.entries(state.issues).filter(([key, i]) => i.status === 'done' && existsSync(worktreePath(main, key))).map(([key]) => ({ key, worktree: worktreePath(main, key) }));

// The worktrees the loop makes in the main checkout never show up there as untracked files.
function excludeWorktrees(main) {
  try {
    runGit(main, ['check-ignore', '-q', '.claude/worktrees/x']);
  } catch (e) {
    if (e.status !== 1) throw e;
    excludeRunFiles(main, '.claude/worktrees');
  }
}

function start(main, dir, [areaFile], { takeOver }) {
  const area = { milestone: null, topic: null, max: null, profile: null, questions: null, ...fieldsOf(readJson(areaFile), AREA, areaFile) };
  const settings = readSettings(main);
  refuseLive(dir, loadState(dir), takeOver);
  excludeRunFiles(main);
  excludeWorktrees(main);
  const out = update(dir, (state) => {
    refuseLive(dir, state, takeOver);
    const { texts, rejected } = settle(main, dir, state);
    state.loop = newLoop(area, settings);
    const trees = readTrees(main);
    const mine = (key, i) => ({ worktree: worktreeOf(main, key), answers: kept(texts, key) === null ? null : answersFile(main, key), held: heldBy(main, key, i, trees), goOn: Boolean(i.goOn) });
    const pick = (fits) => Object.entries(state.issues).filter(([, i]) => fits(i));
    for (const { key, run: n, result } of unhandledOf(state)) {
      if (!LOOP_ENDS.includes(result)) continue;
      state.issues[key].handled = n;
      log(dir, `${key}: run ${n} handled: ${result} ended an earlier loop, no reason to stop this one`);
    }
    return {
      loop: state.loop.id,
      settings,
      waiting: pick((i) => WAITING.includes(i.status) || (i.goOn && !i.status)).map(([key, i]) => ({
        key, status: i.status ?? null, reason: i.reason ?? null, title: i.title ?? null, url: i.url ?? null, pr: i.pr ?? null, questions: i.questions ?? null,
        askedAt: i.askedAt ?? null, lastSeen: i.lastSeen ?? null, handoff: i.handoff ?? null, report: i.report ?? null, ...mine(key, i),
      })),
      interrupted: pick((i) => i.status === 'interrupted').map(([key, i]) => ({ key, reason: i.reason, plan: Boolean(i.run?.plan), specOnly: Boolean(i.run?.specOnly), questions: i.questions ?? null, ...mine(key, i) })),
      unhandled: unhandledOf(state),
      answersRejected: rejected,
      kept: keptOf(main, state),
      lastStop: state.lastStop && { kind: state.lastStop.kind, text: state.lastStop.text, at: state.lastStop.at },
      lastGroom: state.lastGroom,
    };
  });
  log(dir, `loop ${out.loop} started${takeOver ? ' (taken over)' : ''}: ${JSON.stringify(area)}`);
  return out;
}

// ---- what the user knows: `told` of each issue, its word and its row in the list as they last heard them

// Whose issues and whose answers the loop takes.
const trustOf = ({ loop: { settings } }) => ({ issuesFrom: settings.issuesFrom, answersFrom: settings.answersFrom });

// The listed issues that the user hears about: not those that someone else works on.
const known = (state) => state.listed.filter((key) => !state.heldNow.includes(key));

// A reason without what differs each time: an amount, a time, a request id. The status in `HTTP 401` stays.
const plain = (text) => text.split(/\s+/).filter((word, n, all) => !/\d/.test(word) || (/^\W*HTTP$/.test(all[n - 1]) && /^\d{3}\W*$/.test(word))).join(' ');

// An issue's word: its verdict, its status with the reason, what kinds of things are undone, and
// whether an answer waits for the triage.
const wordOf = (i) => JSON.stringify([i.verdict ?? null, i.status ?? null, plain(i.reason ?? ''), Object.keys(i.undone ?? {}).sort(),
  i.status === 'question' && i.verdict === undefined && Boolean(i.questions?.some((q) => q.answers?.length))]);
const newWord = (state) => known(state).some((key) => state.issues[key].told?.word !== wordOf(state.issues[key]));

// Of an issue that someone else works on only a comment counts, and only when the loop asked on it: it
// can be the user's word to go on.
const askedOn = (state) => state.listed.filter((key) => state.heldNow.includes(key) && state.issues[key].questions?.length);
const newRow = (state) => known(state).some((key) => !same(state.issues[key].told?.row, state.issues[key].listed))
  || askedOn(state).some((key) => state.issues[key].told?.row?.updatedAt !== state.issues[key].listed.updatedAt);

function markTold(state) {
  for (const key of known(state)) state.issues[key].told = { word: wordOf(state.issues[key]), row: state.issues[key].listed };
  for (const key of askedOn(state)) state.issues[key].told = { ...state.issues[key].told, row: state.issues[key].listed };
}

// Whether this reason was not told in the last 24 hours; it counts as told now. Kept beside the state,
// which a start that failed may not be able to read.
function newToday(dir, reason) {
  const store = join(dir, 'told.json');
  let told = {};
  try {
    told = JSON.parse(readFileSync(store, 'utf8'));
  } catch {
    // none yet, or not to be read: nothing counts as told
  }
  const lately = Object.fromEntries(Object.entries(isObject(told) ? told : {}).filter(([, at]) => Math.abs(Date.now() - Date.parse(at)) < DAY_MS));
  if (Object.hasOwn(lately, reason)) return false;
  writeFileSync(store, `${JSON.stringify({ ...lately, [reason]: iso() })}\n`);
  return true;
}

function tell(main, dir, [file]) {
  const reason = oneLine(readText(file));
  if (!reason) throw new Usage(`${file}: no reason in it`);
  makeDir(dir);
  excludeRunFiles(main);
  return { tell: newToday(dir, reason) };
}

// Anyone with write access can change an issue's text and title, and no `gh issue` call says who did.
const EDITORS_QUERY = `query IssueEditors($o:String!,$r:String!,$n:Int!){repository(owner:$o,name:$r){issue(number:$n){
  userContentEdits(first:100){totalCount nodes{editor{login}}}
  timelineItems(first:100,itemTypes:[RENAMED_TITLE_EVENT]){totalCount nodes{... on RenamedTitleEvent{actor{login}}}}}}}`;

// `unknown`: someone who edited it has no login (a deleted account), or not every edit was read.
function editors(main, dir, [key, repo]) {
  const parts = /^(?:([\w.-]+)\/)?([\w.-]+)\/([\w.-]+)$/.exec(repo);
  if (!parts) throw new Usage(`editors: ${JSON.stringify(repo)} is not <owner>/<name> or <host>/<owner>/<name>`);
  const [, host = 'github.com', owner, name] = parts;
  const [, prefix, n] = /^(.*)#(\d+)$/.exec(key) ?? [];
  if (!n) throw new Usage(`editors: ${JSON.stringify(key)} has no #<number>`);
  // a key has no host; one that names its repo must name this one
  if (prefix && prefix.toLowerCase() !== `${owner}/${name}`.toLowerCase()) throw new Usage(`editors: ${JSON.stringify(key)} is not an issue of ${repo}`);
  const args = ['api', 'graphql', '--hostname', host, '-f', `query=${EDITORS_QUERY}`, '-f', `o=${owner}`, '-f', `r=${name}`, '-F', `n=${n}`];
  const r = spawnSync('gh', args, { cwd: main, encoding: 'utf8', timeout: 60000 });
  if (r.error || r.status !== 0) throw new Error(`gh: ${r.error?.message || r.stderr.trim().replace(/^gh: /, '') || `ended with ${r.status ?? r.signal}`}`);
  let issue;
  try {
    issue = JSON.parse(r.stdout).data.repository.issue;
  } catch {
    // not the answer to this query: no issue in it
  }
  const lists = [[issue?.userContentEdits, 'editor'], [issue?.timelineItems, 'actor']];
  if (!lists.every(([list]) => Array.isArray(list?.nodes))) throw new Error('gh: no issue in its answer');
  const logins = lists.flatMap(([list, who]) => list.nodes.map((node) => node?.[who]?.login));
  const unknown = !logins.every(Boolean) || !lists.every(([list]) => Number.isInteger(list.totalCount) && list.totalCount <= list.nodes.length);
  return { editors: [...new Set(logins.filter(Boolean))].sort(), unknown };
}

function showState(main, dir) {
  const state = loadState(dir);
  const { texts, rejected } = peekQuestions(main, Object.keys(state.issues));
  const out = withRejected({ dir, live: living(dir), unhandled: unhandledOf(state), ...state }, [...rejected, ...settleQuestions(state, texts)]);
  if (state.loop) return { ...out, loop: { ...state.loop, settings: { ...state.loop.settings, ...narrowerTrust(main, state.loop.settings) } } };
  try {
    return { ...out, settings: readSettings(main) };
  } catch (e) {
    return { ...out, settings: null, settingsError: oneLine(e.message) };
  }
}

function seen(main, dir, [listFile], { loop }) {
  const rows = readJson(listFile);
  if (!Array.isArray(rows)) throw new Usage(`${listFile}: not a JSON list`);
  const tracker = loadState(dir).loop?.settings.tracker;
  const list = rows.map((row, n) => {
    const { key, updatedAt, blockers, pr = null } = isObject(row) ? row : {};
    if (!isText(updatedAt) || !blockerList(blockers)) throw new Usage(`${listFile}: entry ${n + 1} is not { key, updatedAt, blockers: [{ key, done }], pr }`);
    return [checkKey(key, tracker), { updatedAt, blockers: blockersOf(blockers), pr }];
  });
  const trees = readTrees(main);
  return inLoop(dir, loop, (state) => {
    const { rejected } = settle(main, dir, state);
    const out = { read: [], verdicts: {}, statuses: {}, prChanged: [], held: {}, quiet: false };
    for (const [key, now] of list) {
      const issue = (state.issues[key] ??= {});
      const was = issue.judged; // what the stored verdict was made from
      if (issue.verdict !== undefined && was && was.updatedAt === now.updatedAt && same(was.blockers, now.blockers)) out.verdicts[key] = issue.verdict;
      else out.read.push(key);
      if (issue.status) out.statuses[key] = issue.status;
      // told again with every list until a note gives the pr, or a child of the issue starts
      if (issue.prKnown === undefined) issue.prKnown = now.pr;
      else if (!same(issue.prKnown, now.pr)) out.prChanged.push(key);
      const ledger = heldBy(main, key, issue, trees);
      if (ledger) out.held[key] = ledger;
      issue.listed = now;
    }
    state.listed = list.map(([key]) => key);
    state.heldNow = Object.keys(out.held);
    const undone = known(state).filter((key) => state.issues[key].undone);
    if (undone.length) out.undone = Object.fromEntries(undone.map((key) => [key, state.issues[key].undone]));
    // quiet: nothing new since a stop with `nothing`, the same kind of loop, the same people trusted, and nothing left undone.
    // What is new on an issue that someone else works on waits until it is free, which is new then.
    const then = state.lastStop;
    const free = (key) => !heldBy(main, key, state.issues[key], trees);
    out.quiet = then?.kind === 'nothing' && same(then.keys, [...state.listed].sort()) && same(then.trust, trustOf(state)) && !undone.length
      && (then.questions ?? null) === (state.loop.area.questions ?? null)
      && !newWord(state) && !newRow(state) && !out.prChanged.some((key) => !out.held[key]) && !then.held.some(free)
      && !Object.entries(state.issues).some(([key, i]) => (i.status === 'interrupted' || i.goOn) && free(key));
    return withRejected(out, rejected);
  });
}

const withRejected = (out, rejected) => (rejected.length ? { ...out, answersRejected: rejected } : out);

const heldNow = (dir, state) => new Refused({ held: { beat: state.loop?.beat ?? null, process: null, child: null, ...living(dir) } });

function note(main, dir, [key, file], { loop }) {
  const given = redactAll(fieldsOf(readJson(file), NOTES, file));
  if ('blockers' in given) given.blockers = blockersOf(given.blockers);
  return inLoop(dir, loop, (state) => {
    const issue = (state.issues[key] ??= {});
    const { updatedAt, blockers, status: wanted, ownComments, handled, undone, ...plain } = given;
    const { texts, rejected } = settle(main, dir, state);
    // a child could write whatever such a note left for later
    if ('questions' in given && !texts) throw heldNow(dir, state);
    // set aside: the status from before is kept for `back` and `open`
    const before = ASIDE.includes(issue.status) ? issue.before ?? issue.result ?? 'question' : issue.status;
    const status = wanted === 'back' ? before : wanted;
    if (handled && handled !== issue.endedRun) throw new Error(`${key}: run ${handled} is not its last one that ended (${issue.endedRun ?? 'none'})`);
    if (status !== undefined && issue.status === 'running') throw new Error(`a run of ${key} is going: it sets the status`);
    for (const [name, v] of Object.entries(plain)) {
      if (v === null) delete issue[name];
      else issue[name] = v;
    }
    if (undone === null) delete issue.undone;
    for (const [kind, why] of Object.entries(undone ?? {})) {
      const left = { ...issue.undone };
      if (why === null) delete left[kind];
      else if (kind !== 'not posted' || !left[kind]) left[kind] = why;
      else if (!left[kind].split(', ').includes(why)) left[kind] += `, ${why}`; // each text waits for its post
      if (Object.keys(left).length) issue.undone = left;
      else delete issue.undone;
    }
    // what the issue looks like now: known to the next `seen` and to `stop`
    const now = Object.fromEntries(['updatedAt', 'blockers', 'pr'].filter((f) => f in given).map((f) => [f, given[f]]));
    issue.listed = { updatedAt: null, blockers: [], pr: null, ...issue.listed, ...now };
    if ('pr' in given) issue.prKnown = given.pr;
    if ('verdict' in given) issue.judged = structuredClone(issue.listed);
    else if (issue.judged) Object.assign(issue.judged, now);
    if (ownComments === null) delete issue.ownComments;
    else if (ownComments) issue.ownComments = [...new Set([...(issue.ownComments ?? []), ...ownComments])];
    if (status === 'open' || status === null) {
      // until a run is let in: one that is refused, or never comes, must not lose the issue
      if (status === 'open') issue.goOn = { status: before ?? issue.goOn?.status ?? null, reason: issue.reason ?? issue.goOn?.reason ?? null };
      for (const f of ['status', 'reason', 'ledgers', 'before']) delete issue[f];
      // the user's word that nobody works on it: its worktree's ledgers are as they should be now
      const ledgers = snapshot(main, key);
      if (Object.keys(ledgers).length) issue.ledgers = ledgers;
    } else if (status !== undefined) {
      if (ASIDE.includes(status)) issue.before = before ?? issue.goOn?.status;
      else delete issue.before;
      issue.status = status;
      delete issue.goOn;
    }
    // the session found that the issue's last run failed after all: it counts, once
    const result = state.loop.results.find((r) => r.key === key && r.run === issue.runs);
    if (result && FAILURES.includes(status)) result.failed = true;
    // nor did it ship
    if (SHIPPED.includes(issue.result) && CHILD_RESULTS.includes(status) && !SHIPPED.includes(status)) state.loop.shipped = state.loop.shipped.filter((k) => k !== key);
    if (ownComments?.length) addNews(state, key, false);
    if (handled) {
      issue.handled = handled;
      log(dir, `${key}: run ${handled} handled`);
    }
    if ('questions' in given) keepQuestions(main, texts, key, given.questions);
    return withRejected({ key, noted: Object.keys(given), failuresInARow: tally(state.loop), shipped: state.loop.shipped.length, limit: limitReached(state, key), status: issue.status ?? null }, rejected);
  });
}

const groomed = (dir, { loop }) => inLoop(dir, loop, (state) => ({ lastGroom: (state.lastGroom = iso()) }));

// One call writes one line: log.md is read as state too, and a quoted line break must not start a line.
function addLog(dir, [file], { loop }) {
  const line = readText(file).split(LINE_ENDS).map((l) => l.trim()).filter(Boolean).join(' ');
  inLoop(dir, loop);
  if (line) log(dir, line);
  return { logged: line ? 1 : 0 };
}

function wait(dir, [text], { loop }) {
  const minutes = Number(text);
  if (!/^\d+(\.\d+)?$/.test(text) || !(minutes > 0)) throw new Usage(`wait: "${text}" is not a number of minutes`);
  return holding(dir, loop, (why) => ({ waited: null, reason: why }), async () => {
    inLoop(dir, loop);
    await until(minutes * MINUTE);
    inLoop(dir, loop);
    return { waited: minutes };
  });
}

function handoff(main, dir, [key, questionsFile], { loop }) {
  const [issue, settings] = inLoop(dir, loop, (state) => {
    checkedLoop(state.loop);
    return [state.issues[key] ?? {}, state.loop.settings];
  });
  const made = writeHandoff({ main, key, issue, settings, questionsFile });
  if (made.problems) throw Object.assign(new Error('the handoff file has problems'), { more: { key, handoff: made.handoff, problems: made.problems } });
  inLoop(dir, loop, (state) => {
    (state.issues[key] ??= {}).handoff = made.handoff;
  });
  return { key, handoff: made.handoff, check: 'ok', consumed: made.consumed };
}

function tidyIssue(main, dir, [key], { loop }) {
  const issue = inLoop(dir, loop, (state) => state.issues[key]);
  // where the copies are is known before the first file goes
  const made = tidy(main, dir, key, issue, (to) => {
    inLoop(dir, loop, (state) => { state.issues[key].ledgersAt = to; });
    log(dir, `${key}: copied to ${to}, removing the worktree`);
  });
  if (made.reason) {
    if (made.ledgers) log(dir, `${key}: ${made.reason}`);
    const { reason, ...copies } = made;
    return { key, removed: false, reason, ...copies };
  }
  inLoop(dir, loop, (state) => Object.assign(state.issues[key], { worktree: null, ledgers: null }));
  log(dir, `${key}: worktree removed${made.dropped.length ? `, dropped: ${made.dropped.join(', ')}` : ''}`);
  return { key, removed: true, ...made };
}

// Whether the user hears of this stop: something ended or was posted since the last one they heard of
// (`news`, kept outside the loop, whose session can be closed before it stops), an issue's word is not
// the one they know, or the reason, or that something is undone, was not told in the last 24 hours. With
// `nothing` a row that changed counts too. A red base is told once per text: triage.md says when it stays
// the same.
function isTold(dir, state, kind, text) {
  const baseRed = text.startsWith('base red:');
  const undone = known(state).filter((key) => state.issues[key].undone).sort();
  const reasons = [];
  if (undone.length) reasons.push(`undone: ${undone.join(', ')}`);
  if (['limit', 'fault'].includes(kind) && !baseRed) reasons.push(`${kind}: ${plain(text)}`);
  const fresh = reasons.filter((reason) => newToday(dir, reason)).length > 0; // every one of them counts as told now
  return fresh || kind === 'user' || Boolean(state.news) || newWord(state)
    || (baseRed && text !== state.lastStop?.text)
    || (kind === 'nothing' && (!state.lastStop || newRow(state)));
}

function stop(main, dir, [file], { loop }) {
  const { kind, text } = fieldsOf(readJson(file), { kind: (v) => STOP_KINDS.includes(v), text: isText }, file);
  if (!kind) throw new Usage(`${file}: "kind" must be one of ${STOP_KINDS.join(', ')}`);
  const left = living(dir);
  if (left) throw new Refused({ held: { beat: loadState(dir).loop?.beat ?? null, ...left } });
  const out = inLoop(dir, loop, (state) => {
    const { costUsd } = state.loop;
    // with those that an earlier loop shipped and nobody told
    const untold = Object.keys(state.news ?? {}).filter((key) => state.news[key] && [state.issues[key]?.result, state.issues[key]?.status].every((s) => SHIPPED.includes(s)));
    const shipped = [...new Set([...untold, ...state.loop.shipped])];
    const why = oneLine(text ?? '');
    const now = isTold(dir, state, kind, why);
    if (now) {
      markTold(state);
      delete state.news;
    }
    state.lastStop = { kind, text: why, tell: now, at: iso(), held: state.heldNow, keys: [...state.listed].sort(), trust: trustOf(state), questions: state.loop.area.questions ?? null };
    state.loop = null;
    return { stopped: kind, tell: now, shipped, costUsd: Number(costUsd.toFixed(4)), kept: keptOf(main, state) };
  });
  log(dir, `loop ${loop} stopped: ${kind}: ${text ?? ''}`);
  return out;
}

// ---- the command line

// How many arguments, whether the first is an issue key, which flags; every one that is not `free`
// needs --loop.
const COMMANDS = {
  start: { args: 1, flags: ['--take-over'], free: true, call: start },
  state: { args: 0, free: true, call: showState },
  tell: { args: 1, free: true, call: tell },
  editors: { args: 2, key: true, free: true, call: editors },
  seen: { args: 1, call: seen },
  note: { args: 2, key: true, call: note },
  groomed: { args: 0, call: (main, dir, a, f) => groomed(dir, f) },
  log: { args: 1, call: (main, dir, a, f) => addLog(dir, a, f) },
  run: {
    args: 1, key: true, flags: ['--plan', '--spec-only'],
    call: (main, dir, [key], f) => run({ main, dir, loop: f.loop, key, plan: Boolean(f.plan), specOnly: Boolean(f.specOnly) }),
  },
  wait: { args: 1, call: (main, dir, a, f) => wait(dir, a, f) },
  handoff: { args: 2, key: true, call: handoff },
  tidy: { args: 1, key: true, call: tidyIssue },
  stop: { args: 1, call: stop },
};
const VALUES = ['--loop'];

function parseArgs([name, ...rest]) {
  if (!Object.hasOwn(COMMANDS, name ?? '')) throw new Usage(`usage: backlog.mjs <${Object.keys(COMMANDS).join('|')}> … (not ${JSON.stringify(name ?? '')})`);
  const command = COMMANDS[name];
  const args = [];
  const flags = {};
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (!a.startsWith('--')) args.push(a);
    else if (a !== '--loop' && !command.flags?.includes(a)) throw new Usage(`${name}: unknown flag ${a}`);
    else {
      const to = a.slice(2).replace(/-(\w)/g, (m, c) => c.toUpperCase());
      if (VALUES.includes(a) && !rest[i + 1]) throw new Usage(`${name}: ${a} needs a value`);
      flags[to] = VALUES.includes(a) ? rest[++i] : true;
    }
  }
  if (args.length !== command.args) throw new Usage(`${name}: ${command.args} argument(s) expected, ${args.length} given`);
  if (!command.free && !flags.loop) throw new Usage(`${name}: --loop <id> is missing`);
  return { name, command, args, flags };
}

// { code, out } of one call.
async function main(argv) {
  try {
    const { name, command, args, flags } = parseArgs(argv);
    // a ship child must not start runs or change the limits it runs under
    const child = ['SHIP_UNATTENDED', 'SHIP_RUNNER', 'SHIP_QUEUE_PARENT'].find((v) => process.env[v]);
    if (child && name !== 'state') throw new Usage(`${name}: refused in a ship child (${child} is set)`);
    const root = mainCheckout(process.cwd());
    const dir = stateDir(root);
    const now = command.free ? null : loadState(dir).loop;
    if (command.key) checkKey(args[0], now?.settings.tracker);
    if (!command.free && now?.id !== flags.loop) throw lost(flags.loop, now); // checked again with each write
    return { code: 0, out: await command.call(root, dir, args, flags) };
  } catch (e) {
    if (e instanceof Refused) return { code: 3, out: e.body };
    return { code: e instanceof Usage ? 2 : 1, out: { error: oneLine(e.message), ...e.more } };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const { code, out } = await main(process.argv.slice(2));
  // state is indented: a saved copy of a long one is looked into by key
  process.stdout.write(`${JSON.stringify(out, null, process.argv[2] === 'state' ? 2 : 0)}\n`);
  process.exitCode = code;
}
