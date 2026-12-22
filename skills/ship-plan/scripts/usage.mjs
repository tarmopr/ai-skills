// The ship-run usage report: resolves a run from its ledger dir, reads its Claude Code sessions
// (usage-claude.mjs) and prints the JSON (`--json`, v: 1) or five summary lines. Node built-ins
// only; it reads and never writes a file.
//
//   node usage.mjs <ledger dir | ledger.md> [--json]
//
// `aggregate` keeps every number unrounded, except `context.mean` (an integer); minutes (one
// decimal) and dollars (two) are rounded only when printed, by `formatJson` and `summaryLines`.

import { readFileSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cmp, readClaudeCode } from './usage-claude.mjs';

/** API list prices per million tokens, a proxy for plan usage. Model names match exactly.
 *  `longPrompt` replaces a row for a request whose prompt is over its `over` tokens. */
export const PRICES = {
  asOf: '2026-12-23',
  source: 'API list prices, proxy for plan usage',
  perMTok: {
    'claude-fable-5-2': { input: 8, output: 40, cacheRead: 0.2, cacheWrite5m: 10, cacheWrite1h: 16 },
    'claude-opus-5-6': { input: 4, output: 20, cacheRead: 0.2, cacheWrite5m: 5, cacheWrite1h: 8 },
    'claude-sonnet-5-6': { input: 2, output: 10, cacheRead: 0.1, cacheWrite5m: 2.5, cacheWrite1h: 4 },
    'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2, cacheWrite5m: 5, cacheWrite1h: 8 },
    'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: 0.1, cacheWrite5m: 2.5, cacheWrite1h: 4 },
    'claude-haiku-5-5': {
      input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite5m: 0.125, cacheWrite1h: 0.2,
      longPrompt: { over: 100000, input: 0.5, output: 2.5, cacheRead: 0.05, cacheWrite5m: 0.625, cacheWrite1h: 1 },
    },
  },
};

export const PHASE_ORDER = ['start', 'I0', 'I1', 'I2', 'I3', 'I4', 'I5', 'I6', '0', '1', '2', '2b', '3', '4', '4R', '5', '6', '6b', '7', '8', 'done'];

// After the run is done, a gap over this many minutes counts as idle, whatever ends it.
const IDLE_AFTER_DONE_MIN = 5;

const USAGE = 'Usage: node usage.mjs <ledger dir | ledger.md> [--json]';
const TOKENS = ['input', 'output', 'cacheRead', 'cacheWrite1h', 'cacheWrite5m'];

// --- Run resolution ---

function ledgerDir(arg, cwd) {
  const dir = resolve(cwd, arg);
  return basename(dir) === 'ledger.md' ? dirname(dir) : dir;
}

/** The run of a ship-issue or ship-plan ledger dir (or its ledger.md), relative to `cwd`.
 *  @returns {import('./usage-claude.mjs').Run} @throws {Error} with `code` 2 when it is not one. */
export function resolveRun(arg, cwd) {
  const dir = ledgerDir(arg, cwd);
  const m = /^(.+)\/\.superpowers\/(ship-issue|ship-plan)\/([^/]+)$/.exec(dir);
  if (!m || !isFile(`${dir}/ledger.md`)) {
    const e = new Error(`Usage: not a ship-issue or ship-plan ledger dir: ${arg}`);
    e.code = 2;
    throw e;
  }
  const [, root, kind, name] = m;
  const fields = ledgerFields(readFileSync(`${dir}/ledger.md`, 'utf8').split('\n')[0]);
  let key;
  let branchSlug;
  let planDir;
  if (kind === 'ship-issue') {
    key = name;
    branchSlug = fields.Branch ? fields.Branch.replaceAll('/', '-') : null;
    // The ledger's `ship-plan ledger:` path, when set, names the ship-plan dir; else the Branch slug does.
    planDir = /(?:^|\/)\.superpowers\/ship-plan\/([^/]+)\/ledger\.md$/.exec(fields['ship-plan ledger'] ?? '')?.[1] ?? branchSlug;
  } else {
    const issue = (fields.Issue ?? '').replace(/^#/, '');
    key = issue && issue !== 'none' ? issue : null;
    branchSlug = name;
    planDir = name;
  }
  return {
    root, key, branchSlug, plan: fields.Plan ?? '',
    dirs: {
      shipIssue: key ? `.superpowers/ship-issue/${key}` : null,
      shipPlan: planDir ? `.superpowers/ship-plan/${planDir}` : null,
      verifyAndFix: planDir ? `.superpowers/verify-and-fix/${planDir}` : null,
    },
  };
}

// A ledger's first line: `|`-separated `Name: value` fields; the first of a name wins.
function ledgerFields(line) {
  const fields = {};
  for (const part of line.split('|')) {
    const at = part.indexOf(':');
    if (at < 0) continue;
    const name = part.slice(0, at).trim();
    if (!(name in fields)) fields[name] = part.slice(at + 1).trim();
  }
  return fields;
}

// --- Aggregation ---

/** The report (JSON v: 1; analyze-run reads its keys, in this order), numbers unrounded but `context.mean`. */
export function aggregate(run, read) {
  const sessions = read.sessions;
  const { phaseAt, segments, afterDone } = phaseTimeline(sessions);
  const phases = new Map();
  const phase = (name) => {
    if (!phases.has(name)) phases.set(name, { segments: [], mainRequests: 0, subagents: 0, requests: [] });
    return phases.get(name);
  };
  const waits = [];
  const active = [];
  const sessionRows = [];
  const agentRows = [];
  const skills = [];
  const all = [];

  sessions.forEach((s, i) => {
    for (const seg of segments[i]) phase(seg.phase).segments.push(seg);
    for (const r of s.requests) {
      const p = phase(phaseAt(r.at));
      p.mainRequests++;
      p.requests.push(r);
    }
    const counted = spans(s);
    const main = waitsOf(s.file, s.requests, counted, afterDone);
    waits.push(...main.waits);
    active.push(...activeIntervals(counted, main.idle));
    all.push(...s.requests);

    for (const a of s.agents) {
      const name = phaseAt(a.dispatchedAt);
      const p = phase(name);
      p.subagents++;
      p.requests.push(...a.requests);
      waits.push(...waitsOf(a.file, a.requests).waits);
      all.push(...a.requests);
      const byModel = modelTotals(a.requests);
      agentRows.push({
        session: s.id, file: a.file, agentType: a.agentType, description: a.description, model: a.model, effort: a.effort,
        phase: name, dispatchedAt: a.dispatchedAt, steps: a.requests.length, wallMin: a.requests.length ? minutes(a.dispatchedAt, a.requests.at(-1).at) : 0,
        byModel, usd: usdOf(byModel),
      });
    }
    for (const k of s.skills) skills.push({ at: k.at, skill: k.skill, phase: phaseAt(k.at) });

    const byModel = modelTotals(s.requests);
    const n = s.requests.length;
    sessionRows.push({
      id: s.id, file: s.file, from: s.from, to: s.to, wallMin: unionMin(counted), requests: n,
      cacheLifetimeMin: main.lifetimeMin,
      context: {
        ...(n
          ? { start: promptTokens(s.requests[0]), end: promptTokens(s.requests[n - 1]), mean: Math.round(s.requests.reduce((t, r) => t + promptTokens(r), 0) / n) }
          : { start: 0, end: 0, mean: 0 }),
        peak: s.requests.reduce((top, r) => Math.max(top, promptTokens(r)), 0),
        compactions: s.compactions,
      },
      byModel, usd: usdOf(byModel),
      crossCheck: { transcriptUsd: usdOf(modelTotals([...s.wholeFile.requests, ...s.wholeFile.agentRequests])), costStateUsd: s.costStateUsd },
      skippedLines: s.skippedLines,
    });
  });

  const phaseRows = [];
  for (const name of PHASE_ORDER) {
    const p = phases.get(name);
    if (!p) continue;
    const wallMin = unionMin(p.segments.map((seg) => [ms(seg.from), ms(seg.to)]));
    if (wallMin <= 0 && !p.mainRequests && !p.subagents) continue;
    const byModel = modelTotals(p.requests);
    phaseRows.push({
      name, from: earliest(p.segments.map((seg) => seg.from)), to: latest(p.segments.map((seg) => seg.to)), wallMin,
      mainRequests: p.mainRequests, subagents: p.subagents, byModel, usd: usdOf(byModel),
    });
  }

  waits.sort((a, b) => ms(a.from) - ms(b.from) || cmp(a.file, b.file) || a.line - b.line);
  const wallMin = unionMin(sessions.flatMap(spans));
  const byModel = modelTotals(all);
  return {
    v: 1,
    harness: 'claude-code',
    run: { key: run.key, branchSlug: run.branchSlug, plan: run.plan ? basename(run.plan) : '', ledgerDirs: [run.dirs.shipIssue, run.dirs.shipPlan, run.dirs.verifyAndFix].filter(Boolean) },
    prices: PRICES,
    totals: {
      wallMin, activeMin: unionMin(active),
      sessions: sessions.length, subagents: agentRows.length, requests: all.length,
      byModel, usd: usdOf(byModel), unpriced: Object.keys(byModel).filter((m) => byModel[m].usd === null),
    },
    sessions: sessionRows,
    phases: phaseRows,
    agents: agentRows,
    skills,
    waits,
  };
}

// One phase timeline over every session's marks in time order: a mark that names a later phase than
// the current one takes effect at its own timestamp. A request, agent or skill takes the phase current
// at its time; each counted interval of a session is cut into segments at the changes inside it.
// `afterDone(at)`: the last mark up to that time is `done`; a later pass that writes its phase ends it.
function phaseTimeline(sessions) {
  const rank = (p) => PHASE_ORDER.indexOf(p);
  const marks = sessions.flatMap((s) => s.marks).sort((a, b) => ms(a.at) - ms(b.at));
  const highestOf = (mark) => mark.named.reduce((a, b) => (rank(b) > rank(a) ? b : a));
  const changes = [];
  let current = 'start';
  for (const mark of marks) {
    const highest = highestOf(mark);
    if (rank(highest) > rank(current)) {
      current = highest;
      changes.push({ at: mark.at, phase: current });
    }
  }
  const phaseAt = (at) => {
    let p = 'start';
    for (const c of changes) if (ms(c.at) <= ms(at)) p = c.phase;
    return p;
  };
  const segments = sessions.map((s) => s.intervals.flatMap((iv) => {
    const out = [];
    let from = iv.from;
    let name = phaseAt(iv.from);
    for (const c of changes) {
      if (ms(c.at) <= ms(iv.from) || ms(c.at) > ms(iv.to)) continue;
      out.push({ phase: name, from, to: c.at });
      ({ at: from, phase: name } = c);
    }
    out.push({ phase: name, from, to: iv.to });
    return out;
  }));
  const afterDone = (at) => {
    const last = marks.findLast((m) => ms(m.at) <= ms(at));
    return last !== undefined && highestOf(last) === 'done';
  };
  return { phaseAt, segments, afterDone };
}

// A session's counted intervals as [from, to] in ms.
const spans = (s) => s.intervals.map((iv) => [ms(iv.from), ms(iv.to)]);

// Counted intervals minus a session's own main idle gaps, as [from, to] in ms.
function activeIntervals(counted, idle) {
  const out = [];
  for (const [from, to] of counted) {
    let at = from;
    for (const gap of idle) {
      if (ms(gap.to) <= at || ms(gap.from) >= to) continue;
      if (ms(gap.from) > at) out.push([at, ms(gap.from)]);
      at = Math.max(at, ms(gap.to));
    }
    if (to > at) out.push([at, to]);
  }
  return out;
}

// Gaps between consecutive requests longer than the transcript's cache lifetime: 60 min when it
// wrote any 1h cache, else 5. Each records the next request's cache write. With `counted` (a session's
// intervals in ms), only a gap between two requests inside one interval is a wait. `idle` holds the gaps
// that are not active time, under the same rule: those past the lifetime, and, after done, those past
// IDLE_AFTER_DONE_MIN.
function waitsOf(file, requests, counted, afterDone = () => false) {
  const lifetimeMin = requests.some((r) => r.cacheWrite1h > 0) ? 60 : 5;
  const within = (r) => (counted ? counted.findIndex(([from, to]) => ms(r.at) >= from && ms(r.at) <= to) : 0);
  const waits = [];
  const idle = [];
  for (let i = 1; i < requests.length; i++) {
    const [prev, next] = [requests[i - 1], requests[i]];
    const gap = minutes(prev.at, next.at);
    if (within(prev) < 0 || within(prev) !== within(next)) continue;
    if (gap > (afterDone(prev.at) ? IDLE_AFTER_DONE_MIN : lifetimeMin)) idle.push({ from: prev.at, to: next.at });
    if (gap > lifetimeMin) {
      waits.push({ file, line: next.line, from: prev.at, to: next.at, minutes: gap, lifetimeMin, rewriteTokens: next.cacheWrite1h + next.cacheWrite5m });
    }
  }
  return { lifetimeMin, waits, idle };
}

// A request's prompt, cached tokens included.
const promptTokens = (r) => r.input + r.cacheRead + r.cacheWrite1h + r.cacheWrite5m;

// The prices of one request: its model's row, or that row's `longPrompt`; null for a model not in PRICES.
function priceOf(r) {
  const price = Object.hasOwn(PRICES.perMTok, r.model) ? PRICES.perMTok[r.model] : null;
  return price?.longPrompt && promptTokens(r) > price.longPrompt.over ? price.longPrompt : price;
}

// Token counts and dollars by model, models in name order; each request is priced on its own, and a
// model not in PRICES gets usd null.
function modelTotals(requests) {
  const totals = {};
  for (const r of requests) {
    const t = (totals[r.model] ??= { requests: 0, input: 0, output: 0, cacheRead: 0, cacheWrite1h: 0, cacheWrite5m: 0, usd: 0 });
    t.requests++;
    for (const k of TOKENS) t[k] += r[k];
    const price = priceOf(r);
    t.usd = price ? t.usd + TOKENS.reduce((sum, k) => sum + r[k] * price[k], 0) : null;
  }
  const out = {};
  for (const model of Object.keys(totals).sort()) {
    const t = totals[model];
    out[model] = { ...t, usd: t.usd === null ? null : t.usd / 1e6 };
  }
  return out;
}

const usdOf = (byModel) => Object.values(byModel).reduce((t, m) => t + (m.usd ?? 0), 0);
const sumTokens = (byModel, k) => Object.values(byModel).reduce((t, m) => t + m[k], 0);

function unionMin(intervals) {
  let total = 0;
  let end = -Infinity;
  for (const [from, to] of [...intervals].sort((a, b) => a[0] - b[0])) {
    if (to > end && to > from) total += to - Math.max(from, end);
    end = Math.max(end, to);
  }
  return total / 60000;
}

// --- Output ---

const ONE_DECIMAL = new Set(['wallMin', 'activeMin', 'minutes']);
const TWO_DECIMALS = new Set(['usd', 'transcriptUsd', 'costStateUsd']);

/** The report as printed: minutes to one decimal, dollars to two. */
export function formatJson(report) {
  return `${JSON.stringify(report, (key, value) => {
    if (typeof value !== 'number') return value;
    if (ONE_DECIMAL.has(key)) return round(value, 1);
    if (TWO_DECIMALS.has(key)) return round(value, 2);
    return value;
  }, 2)}\n`;
}

/** The five summary lines of a report. */
export function summaryLines(report) {
  const { totals, sessions, phases, waits } = report;
  const sum = (items, f) => items.reduce((t, x) => t + f(x), 0);
  const skipped = sum(sessions, (s) => s.skippedLines);
  const compactions = sum(sessions, (s) => s.context.compactions);
  const notes = [
    totals.unpriced.length ? `not priced: ${totals.unpriced.join(', ')}` : '',
    compactions ? `${compactions} compactions` : '',
    skipped ? `${skipped} lines skipped` : '',
  ].filter(Boolean);
  const tok = (k) => formatTokens(sumTokens(totals.byModel, k));
  const costStates = sessions.filter((s) => s.crossCheck.costStateUsd !== null);
  return [
    `Usage (Claude Code, API prices as a proxy): ${min(totals.wallMin)} min wall, ${min(totals.activeMin)} min active; `
      + `${totals.sessions} sessions, ${sum(sessions, (s) => s.requests)} main requests, ${totals.subagents} subagents; $${usd(totals.usd)}`
      + (notes.length ? ` (${notes.join(', ')})` : ''),
    `Tokens: output ${tok('output')}, cache read ${tok('cacheRead')}, cache write 1h ${tok('cacheWrite1h')} / 5m ${tok('cacheWrite5m')}, input ${tok('input')}`,
    `Phases: ${phases.map((p) => `${p.name} ${min(p.wallMin)} min $${usd(p.usd)}`).join('; ') || 'none'}`,
    `Waits past cache lifetime: ${waits.length
      ? `${waits.length} (${min(sum(waits, (w) => w.minutes))} min, ${formatTokens(sum(waits, (w) => w.rewriteTokens))} rewritten)`
      : 'none'}`,
    `Cross-check, whole sessions: transcripts $${usd(sum(sessions, (s) => s.crossCheck.transcriptUsd))}, `
      + (costStates.length ? `cost-state $${usd(sum(costStates, (s) => s.crossCheck.costStateUsd))}` : 'cost-state none'),
  ];
}

/** Token counts: above 999,999 as `x.xxM`, above 999 as `x.xk`. */
export function formatTokens(n) {
  if (n > 999999) return `${(n / 1e6).toFixed(2)}M`;
  if (n > 999) return `${(n / 1e3).toFixed(1)}k`;
  return String(n);
}

/** @returns {{ code: number, out: string, err: string }} */
export function main(argv, { cwd, home }) {
  const json = argv.includes('--json');
  const args = argv.filter((a) => a !== '--json');
  if (args.length !== 1) return { code: 2, out: '', err: `${USAGE}\n` };
  let run;
  try {
    run = resolveRun(args[0], cwd);
  } catch (e) {
    if (e.code === 2) return { code: 2, out: '', err: `${e.message}\n` };
    throw e;
  }
  const read = readClaudeCode(run, { home });
  if (!read.sessions.length) {
    return { code: 0, out: `Usage: no Claude Code session found for ${ledgerDir(args[0], cwd)} (searched ${read.projectDirs.length} project dirs)\n`, err: '' };
  }
  const report = aggregate(run, read);
  return { code: 0, out: json ? formatJson(report) : `${summaryLines(report).join('\n')}\n`, err: '' };
}

// --- Helpers ---

function isFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

const ms = (iso) => Date.parse(iso);
const earliest = (isos) => isos.reduce((a, b) => (a === null || ms(b) < ms(a) ? b : a), null);
const latest = (isos) => isos.reduce((a, b) => (a === null || ms(b) > ms(a) ? b : a), null);
const minutes = (from, to) => Math.max(0, ms(to) - ms(from)) / 60000;
const round = (n, digits) => Math.round(n * 10 ** digits) / 10 ** digits;
const min = (n) => round(n, 1).toFixed(1);
const usd = (n) => round(n, 2).toFixed(2);

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const { code, out, err } = main(process.argv.slice(2), { cwd: process.cwd(), home: homedir() });
    process.stdout.write(out);
    process.stderr.write(err);
    process.exitCode = code;
  } catch (e) {
    process.stderr.write(`usage.mjs: ${e.message}\n`);
    process.exitCode = 1;
  }
}
