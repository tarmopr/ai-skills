// The Claude Code reader of the ship-run usage report: finds the run's sessions in
// `$HOME/.claude/projects`, and reads each one's window, requests, subagents, phase marks, Skill
// calls and cost-state. Node built-ins only; it reads and never writes.

/** @typedef {{ root: string, key: string|null, branchSlug: string|null, plan: string,
 *   dirs: { shipIssue: string|null, shipPlan: string|null, verifyAndFix: string|null } }} Run
 *  dirs are relative to root: '.superpowers/ship-issue/42', '.superpowers/ship-plan/fix-42-x', … */
/** @typedef {{ id: string, at: string, line: number, model: string, input: number, output: number,
 *   cacheRead: number, cacheWrite1h: number, cacheWrite5m: number }} Request
 *  one per requestId: the first entry's usage, model, timestamp and 1-based line */
/** @typedef {{ file: string, agentType: string, description: string, model: string, effort: string,
 *   toolUseId: string, dispatchedAt: string, requests: Request[] }} Agent */
/** @typedef {{ id: string, file: string, from: string, to: string, intervals: { from: string, to: string }[],
 *   requests: Request[], agents: Agent[], marks: { at: string, named: string[] }[], skills: { at: string, skill: string }[],
 *   wholeFile: { requests: Request[], agentRequests: Request[] }, costStateUsd: number|null,
 *   compactions: number, skippedLines: number }} Session
 *  from/to are the window's outer bounds; intervals are its counted stretches, in time order;
 *  compactions are the window's, the main transcript's only */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

const START = /^\/?(?:ai-skills:)?(ship-issue|ship-plan|verify-and-fix|ship-queue|continue-handoff)$/;
const MARK = '(I[0-6]|2b|4R|6b|done|[0-8])(?![0-9A-Za-z])';
const AT_START = new RegExp(`^Phase: ${MARK}`);
const ISSUE_KEY = /^[A-Z][A-Z0-9]+-\d+$/;
const ISSUE_REF = [/^#(\d+)$/, /^[\w.-]+\/[\w.-]+#(\d+)$/, /^https?:\/\/[^/\s]+\/[\w.-]+\/[\w.-]+\/issues\/(\d+)\/?$/];

/** A Claude Code project dir name: every character outside [A-Za-z0-9] becomes `-`. */
export function projectSlug(path) {
  return path.replace(/[^A-Za-z0-9]/g, '-');
}

/** The project dirs of the checkout at `root`, of its main checkout (`root` itself unless it is a
 *  worktree under `<main>/.claude/worktrees/`), then of every worktree of that main checkout in name
 *  order, since a session started in one worktree can work in another; existing ones only. */
export function projectDirs(root, home) {
  const projects = resolve(home, '.claude', 'projects');
  const at = root.indexOf('/.claude/worktrees/');
  const main = at > 0 ? root.slice(0, at) : root;
  const worktrees = `${projectSlug(main)}--claude-worktrees-`;
  const dirs = [root, main].map((r) => resolve(projects, projectSlug(r)));
  for (const name of listDir(projects) ?? []) {
    if (name.startsWith(worktrees)) dirs.push(resolve(projects, name));
  }
  return [...new Set(dirs)].filter((d) => listDir(d) !== null);
}

/** @returns {{ projectDirs: string[], sessions: Session[] }} */
export function readClaudeCode(run, { home }) {
  const dirs = projectDirs(run.root, home);
  const sessions = [];
  for (const dir of dirs) {
    for (const name of listDir(dir).filter((n) => n.endsWith('.jsonl'))) {
      const file = join(dir, name);
      if (!statSync(file).isFile()) continue;
      const session = readSession(run, dir, file);
      if (session) sessions.push(session);
    }
  }
  sessions.sort((a, b) => cmp(a.from, b.from) || cmp(a.id, b.id));
  return { projectDirs: dirs, sessions };
}

function readSession(run, projectDir, file) {
  const { entries, skipped } = readJsonl(file);
  const { shipIssue, shipPlan, verifyAndFix } = run.dirs;
  const refDirs = [shipIssue, shipPlan, verifyAndFix].filter(Boolean).map(dirPattern);
  const markDirs = [shipIssue, shipPlan].filter(Boolean).map(dirPattern);
  const planDirs = [shipPlan].filter(Boolean).map(dirPattern);

  // Walk the starts, keep the run identity, find the first counting start and the last reference to a ledger dir.
  // An entry counts when the identity after its starts does: a start of another run begins a stretch
  // that is not counted, up to the next start of this run. A start on another plan counts after all when its
  // stretch writes this run's ship-plan phase: the plan was replaced. The ship-plan ledger only: parts of
  // one issue share a ship-issue ledger.
  let identity = 'none';
  let startIdx = -1;
  let planStart = -1;
  let lastRef = -1;
  const counted = [];
  const onStart = (skill, args, i) => {
    identity = startIdentity(run, skill, args, identity);
    if (startIdentity(run, skill, args, 'none') === 'otherPlan') planStart = i;
    if (startIdx < 0 && counts(identity)) startIdx = i;
  };
  entries.forEach(({ e }, i) => {
    if (e.type === 'user') {
      const start = commandStart(e);
      if (start) onStart(start.skill, start.args, i);
    } else {
      for (const block of toolUses(e)) {
        const skill = block.name === 'Skill' ? START.exec(str(block.input?.skill))?.[1] : undefined;
        if (skill) onStart(skill, str(block.input?.args), i);
        if (identity === 'otherPlan' && phaseMarks(block, planDirs).length) {
          identity = 'this';
          counted.fill(true, planStart);
          if (startIdx < 0) startIdx = planStart;
        }
        if (counts(identity) && refDirs.some((re) => re.test(topStrings(block.input)))) lastRef = i;
      }
    }
    counted.push(counts(identity));
  });
  if (lastRef < 0) return null;

  // The window ends at the last assistant entry before the next typed prompt after the last reference;
  // `from` and `to` are its extent, and only its counted entries are read.
  let next = entries.findIndex(({ e }, i) => i > lastRef && isTypedPrompt(e));
  if (next < 0) next = entries.length;
  let endIdx = next - 1;
  while (entries[endIdx].e.type !== 'assistant') endIdx--;
  const window = entries.slice(startIdx, endIdx + 1).filter((_, j) => counted[startIdx + j]);
  const intervals = countedIntervals(entries, counted, startIdx, endIdx);

  // A mark takes its request's time (the first entry's), so the request that writes it is in the new phase.
  const requests = requestsOf(window);
  const requestAt = new Map(requests.map((r) => [r.id, r.at]));
  const marks = [];
  const skills = [];
  for (const { e } of window) {
    for (const block of toolUses(e)) {
      if (block.name === 'Skill' && typeof block.input?.skill === 'string') skills.push({ at: e.timestamp, skill: block.input.skill });
      const named = phaseMarks(block, markDirs);
      if (named.length) marks.push({ at: requestAt.get(e.requestId) ?? e.timestamp, named });
    }
  }

  const id = basename(file, '.jsonl');
  const subagents = readSubagents(join(projectDir, id, 'subagents'), window);
  return {
    id, file,
    from: entries[startIdx].e.timestamp,
    to: entries[endIdx].e.timestamp,
    intervals,
    requests,
    agents: subagents.agents,
    marks, skills,
    wholeFile: { requests: requestsOf(entries), agentRequests: subagents.agentRequests },
    costStateUsd: costStateUsd(entries),
    compactions: window.filter(({ e }) => e.type === 'system' && e.subtype === 'compact_boundary').length,
    skippedLines: skipped + subagents.skipped,
  };
}

// The window's counted stretches: each opens at the start that makes the identity count and ends at its
// last counted assistant entry before the start of another run, or at the window's end (the same rule as
// the window end), so idle time before another run's start is not counted; a stretch with no assistant
// entry gives none. An entry with no timestamp moves no bound.
function countedIntervals(entries, counted, startIdx, endIdx) {
  const out = [];
  let open = null;
  let last = null;
  const close = () => {
    if (open !== null && last !== null) out.push({ from: open, to: last });
    open = null;
    last = null;
  };
  for (let i = startIdx; i <= endIdx; i++) {
    const { e } = entries[i];
    if (typeof e.timestamp !== 'string') continue;
    if (!counted[i]) {
      close();
      continue;
    }
    if (open === null) open = e.timestamp;
    if (e.type === 'assistant') last = e.timestamp;
  }
  close();
  return out;
}

// A start's run identity: 'this' when its first argument names the run's key or plan, 'other' when it names
// another issue, 'otherPlan' when it names another plan (another run's start, which this run's replaced plan
// also looks like), else the previous one ('unknown' at the session's first start; 'none' before it).
// An issue reference (`#<n>`, `<owner>/<name>#<n>`, `https://<host>/<owner>/<name>/issues/<n>`) names `<n>`.
// References count under 'this' and 'unknown'.
function startIdentity(run, skill, args, previous) {
  const w = withoutFlags(args)[0] ?? '';
  const ref = ISSUE_REF.map((re) => re.exec(w)?.[1]).find(Boolean);
  const x = ref ?? w.replace(/^#/, '').split('/').pop();
  if (w && ((run.key && x === run.key) || (run.plan && (w === run.plan || basename(w) === basename(run.plan))))) return 'this';
  if ((skill === 'ship-issue' || skill === 'ship-queue') && (/^\d+$/.test(x) || ISSUE_KEY.test(x))) return 'other';
  if (skill === 'ship-plan' && w.endsWith('.md')) return 'otherPlan';
  if (skill === 'ship-plan' && (ref || ISSUE_KEY.test(w))) return 'other';
  return previous === 'none' ? 'unknown' : previous;
}

// Claude Code resets totalCostUSD when a process resumes the session (a new startTime), and the total
// can drop within one process: the highest total of each startTime, summed; null with no cost-state.
function costStateUsd(entries) {
  const byStart = new Map();
  for (const { e } of entries) {
    if (e.type !== 'cost-state' || !Number.isFinite(e.totalCostUSD)) continue;
    byStart.set(e.startTime, Math.max(byStart.get(e.startTime) ?? -Infinity, e.totalCostUSD));
  }
  return byStart.size ? [...byStart.values()].reduce((t, v) => t + v, 0) : null;
}

// The ship skills' flags at the start and the end of a start's args are not its argument:
// `--runner`, `--session`, `--small`, `--comments`, and `--profile` with its level.
const FLAG = /^--(?:runner|session|small|comments|profile)$/;
const LEVEL = /^(?:fast|balanced|thorough)$/;
function withoutFlags(args) {
  const words = args.trim().split(/\s+/).filter(Boolean);
  while (FLAG.test(words[0] ?? '')) words.splice(0, words[0] === '--profile' && LEVEL.test(words[1] ?? '') ? 2 : 1);
  for (;;) {
    if (FLAG.test(words.at(-1) ?? '')) words.pop();
    else if (words.at(-2) === '--profile' && LEVEL.test(words.at(-1))) words.splice(-2);
    else return words;
  }
}

const counts = (identity) => identity === 'this' || identity === 'unknown';

function commandStart(e) {
  const content = e.message?.content;
  if (typeof content !== 'string') return null;
  const name = /<command-name>([^<]*)<\/command-name>/.exec(content)?.[1].trim();
  const skill = name && START.exec(name)?.[1];
  if (!skill) return null;
  return { skill, args: /<command-args>([\s\S]*?)<\/command-args>/.exec(content)?.[1] ?? '' };
}

// A prompt the person typed: a user entry that is not meta, not a compact summary, has no origin
// other than `human` (a task notification is not typed), and holds no tool_result.
function isTypedPrompt(e) {
  if (e.type !== 'user' || e.isMeta || e.isCompactSummary === true) return false;
  if (e.origin?.kind !== undefined && e.origin.kind !== 'human') return false;
  const content = e.message?.content;
  if (typeof content === 'string') return true;
  return Array.isArray(content) && !content.some((b) => b?.type === 'tool_result');
}

// Counted subagents: metas whose toolUseId is an Agent call in the window, then in a counted agent's
// transcript, to a fixed point. Every agent transcript is read for the whole-file cross-check.
function readSubagents(dir, window) {
  const names = listDir(dir) ?? [];
  const transcripts = new Map();
  let skipped = 0;
  for (const name of names.filter((n) => /^agent-.+\.jsonl$/.test(n))) {
    const read = readJsonl(join(dir, name));
    transcripts.set(join(dir, name), read);
    skipped += read.skipped;
  }
  const metas = [];
  for (const name of names) {
    const agentId = /^agent-(.+)\.meta\.json$/.exec(name)?.[1];
    if (!agentId) continue;
    const file = join(dir, `agent-${agentId}.jsonl`);
    let meta;
    try {
      meta = JSON.parse(readFileSync(join(dir, name), 'utf8'));
    } catch {
      continue; // an unreadable or half-written meta: the agent cannot be matched
    }
    if (typeof meta?.toolUseId === 'string' && transcripts.has(file)) metas.push({ file, meta });
  }

  const dispatched = new Map();
  const collectAgentCalls = (items) => {
    for (const { e } of items) {
      for (const block of toolUses(e)) {
        if (block.name === 'Agent' && typeof block.id === 'string' && !dispatched.has(block.id)) dispatched.set(block.id, e.timestamp);
      }
    }
  };
  collectAgentCalls(window);
  const agents = [];
  const counted = new Set();
  for (let grew = true; grew;) {
    grew = false;
    for (const { file, meta } of metas) {
      if (counted.has(file) || !dispatched.has(meta.toolUseId)) continue;
      counted.add(file);
      grew = true;
      const { entries } = transcripts.get(file);
      collectAgentCalls(entries);
      agents.push({
        file, agentType: str(meta.agentType), description: str(meta.description), model: str(meta.model), effort: str(meta.effort),
        toolUseId: meta.toolUseId, dispatchedAt: dispatched.get(meta.toolUseId), requests: requestsOf(entries),
      });
    }
  }
  agents.sort((a, b) => cmp(a.dispatchedAt, b.dispatchedAt) || cmp(a.file, b.file));
  const agentRequests = [...transcripts.values()].flatMap(({ entries }) => requestsOf(entries));
  return { agents, agentRequests, skipped };
}

// One request per requestId, the first entry's; no requestId or a <synthetic> model is no API request.
function requestsOf(items) {
  const seen = new Set();
  const out = [];
  for (const { line, e } of items) {
    if (e.type !== 'assistant' || typeof e.requestId !== 'string' || !e.requestId) continue;
    const model = str(e.message?.model);
    if (model === '<synthetic>' || seen.has(e.requestId)) continue;
    seen.add(e.requestId);
    out.push({ id: e.requestId, at: e.timestamp, line, model, ...tokens(e.message?.usage) });
  }
  return out;
}

// Claude Code's usage fields; a missing count is 0, a cache write with no 1h/5m split is 5m.
function tokens(usage) {
  const u = usage && typeof usage === 'object' ? usage : {};
  const n = (v) => (Number.isFinite(v) ? v : 0);
  const split = u.cache_creation && typeof u.cache_creation === 'object' ? u.cache_creation : null;
  return {
    input: n(u.input_tokens),
    output: n(u.output_tokens),
    cacheRead: n(u.cache_read_input_tokens),
    cacheWrite1h: split ? n(split.ephemeral_1h_input_tokens) : 0,
    cacheWrite5m: split ? n(split.ephemeral_5m_input_tokens) : n(u.cache_creation_input_tokens),
  };
}

// A line that is not a JSON object is skipped and counted (a live transcript can end half-written).
function readJsonl(file) {
  const entries = [];
  let skipped = 0;
  readFileSync(file, 'utf8').split('\n').forEach((text, i) => {
    if (!text.trim()) return;
    let e;
    try {
      e = JSON.parse(text);
    } catch {
      skipped++;
      return;
    }
    if (e && typeof e === 'object' && !Array.isArray(e)) entries.push({ line: i + 1, e });
    else skipped++;
  });
  return { entries, skipped };
}

// A phase mark is the `Phase:` field of the ledger's first line: a write of it (a Write's first line,
// an Edit that rewrites a line starting `Phase: `, a first-line `sed -i` or `perl -i` substitution, a
// truncating write of `<dir>/ledger.md`). A `Phase: X` quoted anywhere else (a Ruling, an event line, an
// appended line) is not a mark (#79: a quoted `Phase: 6` moved a run forward). Returns the phases the block
// marks, in order; [] for none.
function phaseMarks(block, dirs) {
  const input = block.input && typeof block.input === 'object' ? block.input : {};
  if (block.name === 'Write' || block.name === 'Edit' || block.name === 'MultiEdit') {
    // Any file right in the ledger's folder: some runs write the first lines to `head.txt`, then `cat` it into ledger.md.
    if (!dirs.some((re) => new RegExp(`${re.source}/[^/]+$`).test(str(input.file_path)))) return [];
    if (block.name === 'Write') return startMark(input.content);
    let edits = [input];
    if (block.name === 'MultiEdit') edits = Array.isArray(input.edits) ? input.edits : [];
    return edits.flatMap((ed) => {
      const rewritesPhaseLine = ed && typeof ed === 'object' && str(ed.old_string).startsWith('Phase: ');
      return rewritesPhaseLine ? startMark(ed.new_string) : [];
    });
  }
  if (block.name !== 'Bash') return [];
  // Read outside heredoc bodies (a body is data, never a command), comments and line continuations blanked.
  const lines = shellLines(expandVars(str(input.command)));
  const code = lines.map((l) => l.text).join('\n').replace(QUOTED, (q) => (q === '\\\n' || q[0] === '#' ? ' '.repeat(q.length) : q));
  const masked = maskQuotes(code);
  const words = ledgerWords(code, masked, dirs);
  const found = rewriteMarks(code, masked, words);
  let at = 0;
  for (const l of lines) {
    // The ledger's creation: a truncating write (`>` not `>>`, `2>`, `&>`, `>&`; `tee` without -a), marked by
    // its own producer: the heredoc it opens (its first payload line), else the command or group it writes.
    const end = at + l.text.length;
    const write = words.filter((w) => w.start >= at && w.start < end).map((w) => ({ ...w, by: CREATES.exec(w.before) })).find((w) => w.by);
    if (write) {
      const by = write.start - write.before.length + write.by.index;
      const marked = l.firstPayload !== null ? startMark(l.firstPayload) : producerMark(code, by, code[by] !== '>');
      found.push(...marked.map((phase) => ({ at: by, phase })));
    }
    at = end + 1;
  }
  return found.sort((x, y) => x.at - y.at).map((m) => m.phase);
}

// The shell words that end in the run's ledger.md: where each starts, up to 200 masked characters `before` it, and
// whether that file is `whole` (not `ledger.md.tmp`). Quoted text holds no word break, so a path with blanks is one
// word, and a path that a quoted program or sentence only mentions does not end its word.
function ledgerWords(code, masked, dirs) {
  const ends = dirs.map((re) => new RegExp(`${re.source}["']?/ledger\\.md([\\w.$-]*)["']?[)\`]*$`));
  return [...masked.matchAll(/[^\s;&|<>]+/g)].flatMap(({ 0: word, index: start }) => {
    const path = ends.map((re) => re.exec(code.slice(start, start + word.length))).find(Boolean);
    return path ? [{ start, before: masked.slice(Math.max(0, start - 200), start), whole: path[1] === '' }] : [];
  });
}

// What stands before a word that a truncating redirect, or a `tee` that does not append, writes.
const CREATES = /(?<![>&\d])>\s*$|\btee(?:\s+-(?!-?a)\S+)*\s+$/;

// `sed` or `perl` with an in-place flag. A Perl switch that takes the rest of its word (`-Mstrict`, `-Ilib`,
// `-Ci`, `-e…`) ends the search for the `i` in it.
const IN_PLACE = /^(?:sed(?:\s+-\S+)*?\s+(?:-[A-Za-z0-9]*i|--in-place)|perl(?:\s+-\S+)*?\s+-(?:(?![CMmIeEFx])[A-Za-z0-9])*i)/;

// What may stand before a command's own word: blanks, a group or subshell, shell keywords and prefix commands,
// assignments. The two forms of assignment never match the same text, so a long run of them stays cheap.
const COMMAND_START = /^(?:\s|[({!]|\$\(|(?:if|then|else|elif|do|while|until|time|command|exec|env|sudo)\s|[A-Za-z_]\w*=(?:(?!\$\()\S*\s|(?=\$\()))*(?:(?![!{])[^\s"'()]*\/)?(?=(?:sed|perl)\s)/;

// What stands before a file argument: no redirect, and no switch that takes the program (`-e`, `-pe`).
const ARGUMENT = /[^<>\s]\s+$(?<!\s-[A-Za-z0-9]*[eE]\s+)/;

// The phases the in-place rewrites in a text mark, each with its position. A rewrite counts only as a command
// of its own (not a word or a quoted string in another command's arguments), with the run's ledger.md as an
// argument (not the target of a redirect).
function rewriteMarks(code, masked, words) {
  const marks = [];
  for (const { 0: own, index } of masked.matchAll(/(?:>&|[^;&|\n])+/g)) {
    const start = COMMAND_START.exec(own);
    if (!start) continue;
    const at = index + start[0].length;
    const end = index + own.length;
    const command = code.slice(at, end);
    if (!IN_PLACE.test(command) || !words.some((w) => w.whole && w.start > at && w.start < end && ARGUMENT.test(w.before))) continue;
    for (const m of command.matchAll(SED_SUB)) if (m[1] || m[3].startsWith('^Phase: ')) marks.push({ at, phase: m[4] });
  }
  return marks;
}

// An escaped character, a quoted string or a comment of a shell text.
const QUOTED = /\\[^]|\$'(?:\\[^]|[^'\\])*'|'[^']*'|"(?:\\[^]|[^"\\])*"|(?<![^\s;&|(])#[^\n]*/g;

// A shell text of the same length with quoted strings, escaped characters and comments blanked out.
function maskQuotes(text) {
  return text.replace(QUOTED, (q) => (/^['"]/.test(q) ? q[0] + '_'.repeat(q.length - 2) + q[0] : '_'.repeat(q.length)));
}

// `1s/<anything>/Phase: b…/` marks the first line whatever it matches; an unaddressed `s/^Phase: …/Phase: b…/`
// only when its search pattern is anchored. Any one-character delimiter; the search pattern ends at its own
// (unescaped) delimiter, so it never runs on into a later `s` command.
const SED_SUB = new RegExp(`(?:^|[\\s;'"])(1)?s([^\\s\\\\])((?:\\\\.|(?!\\2)[^\\\\\\n])*)\\2Phase: ${MARK}`, 'g');
const ECHOED = new RegExp(`^\\s*(?:echo|printf)(?:\\s+-\\S+)*(?:\\s+["']%s\\\\n[^"']*["'])?\\s+["']Phase: ${MARK}`);

// The mark of the output written at `end` (a redirect, or a `tee` after a pipe): the first command of the
// `{ …; }` group just before it, else the command itself, must be an `echo`/`printf` whose first argument
// (after a `%s\n…` format) opens with `Phase: X` (`{ echo 'Ruling: x'; echo 'Phase: 6'; }` writes
// `Ruling: x` first: no mark).
function producerMark(text, end, piped) {
  const masked = maskQuotes(text);
  let head = masked.slice(0, end).trimEnd();
  if (piped) head = head.replace(/\|$/, '').trimEnd();
  let start = Math.max(...[';', '&', '|', '\n', '('].map((s) => head.lastIndexOf(s))) + 1;
  if (head.endsWith('}')) {
    let depth = 0;
    for (start = head.length - 1; start >= 0 && (depth += { '}': 1, '{': -1 }[head[start]] ?? 0) > 0; start--);
    if (start < 0) return [];
    start += 1 + masked.slice(start + 1).search(/\S|$/);
    end = masked.slice(start).search(/[;&|\n]|$/) + start;
  }
  const m = ECHOED.exec(text.slice(start, end));
  return m ? [m[1]] : [];
}

// A command's lines outside heredoc bodies. Each carries `firstPayload`: the first line of the body of
// the heredoc it opens (`<<EOF`, `<<-'EOF'`; not `<<<`), or null when it opens none or more than one.
function shellLines(command) {
  const all = command.split('\n');
  const lines = [];
  for (let i = 0; i < all.length; i++) {
    const words = [...all[i].matchAll(/(?<!<)<<-?[ \t]*(["']?)(\w+)\1/g)].map((m) => m[2]);
    lines.push({ text: all[i], firstPayload: words.length === 1 ? (all[i + 1] ?? '') : null });
    for (const word of words) {
      do i++; while (i < all.length && all[i].trim() !== word);
    }
  }
  return lines;
}

// The phase a text opens with (`Phase: 3`), as a list of zero or one.
function startMark(text) {
  const m = AT_START.exec(str(text));
  return m ? [m[1]] : [];
}

// A command with each `$NAME` or `${NAME}` it sets (`NAME=value`, in order) replaced by its value. A `NAME=` in a
// heredoc body or inside quotes (a script, a message) sets nothing.
function expandVars(command) {
  const vars = new Map();
  const expand = (text) => text.replace(/\$\{?([A-Za-z_]\w*)\}?/g, (ref, name) => (vars.has(name) ? vars.get(name) : ref));
  const code = shellLines(command).map((l) => l.text).join('\n');
  const masked = maskQuotes(code);
  for (const m of code.matchAll(/(?:^|[\s;&|({])([A-Za-z_]\w*)=("[^"]*"|'[^']*'|[^\s;&|)]*)/g)) {
    const at = m.index + m[0].indexOf(m[1]);
    if (masked.slice(at, at + m[1].length) !== m[1]) continue;
    vars.set(m[1], expand(m[2].replace(/^(["'])([\s\S]*)\1$/, '$2')));
  }
  return expand(command);
}

// A ledger dir as a path component: followed by `/`, the end, or a character outside [A-Za-z0-9._-].
function dirPattern(dir) {
  return new RegExp(`${dir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=/|$|[^A-Za-z0-9._-])`);
}

function toolUses(e) {
  if (e.type !== 'assistant' || !Array.isArray(e.message?.content)) return [];
  return e.message.content.filter((b) => b?.type === 'tool_use');
}

// Only the top-level string values of a tool input, one per line.
function topStrings(input) {
  if (!input || typeof input !== 'object') return '';
  return Object.values(input).filter((v) => typeof v === 'string').join('\n');
}

// A dir's sorted entries, or null when it does not exist.
function listDir(dir) {
  try {
    return readdirSync(dir).sort();
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return null;
    throw e;
  }
}

const str = (v) => (typeof v === 'string' ? v : '');

/** Comparator for strings: -1, 0 or 1. */
export function cmp(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}
