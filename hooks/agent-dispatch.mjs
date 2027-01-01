#!/usr/bin/env node
// PreToolUse hook for Agent: while a ship run is live in this checkout, deny a dispatch without
// `model` or `effort` (an omitted model inherits the session's costly one; the skills' rule gets
// lost after compactions). It also denies every dispatch, a fork included, from a run's main session
// on a seat below the floor: Haiku, Sonnet or Opus under high, Fable under medium, or what the
// config's `Session` rows set instead. Node only, no dependencies.
// Any internal error allows the call.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILLS = ['ship-plan', 'ship-issue', 'verify-and-fix', 'ship-queue'];
const LIVE_MS = 6 * 3600e3;
const DEFAULTS = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'ship-plan', 'config-format.md');
const DONE = /^Phase: done\b/;

const attempt = (fn, fallback) => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};
const read = (file) => readFileSync(file, 'utf8');
const list = (dir) => attempt(() => readdirSync(dir), []);
// Whether a ledger's first line is `Phase: done`; null when it cannot be read.
const phaseDone = (file) => attempt(() => DONE.test(read(file).split('\n', 1)[0]), null);

// Run ended: first line `Phase: done`; last line `Done:`, `Summary: posted` or `Stopped:`; a
// verify-and-fix whose same-named ship-plan ledger is done (even with lines after `Done:`); or a
// ship-issue whose `ship-plan ledger:` is done or sat in a checkout now gone. A missing ledger in
// a checkout that exists stays live: ship-issue writes the path before ship-plan creates the file.
function ended(text, root, skill, run) {
  const lines = text.split('\n').filter((l) => l.trim());
  const first = lines[0] ?? '';
  if (DONE.test(first) || /^(Done:|Summary: posted\b|Stopped:)/.test(lines.at(-1) ?? '')) return true;
  if (skill === 'verify-and-fix' && phaseDone(join(root, '.superpowers', 'ship-plan', run, 'ledger.md'))) return true;
  const m = first.match(/\bship-plan ledger: ([^|\s]+)/);
  if (!m || m[1] === 'none') return false;
  const sp = isAbsolute(m[1]) ? m[1] : join(root, m[1]);
  const done = phaseDone(sp);
  if (done !== null) return done;
  const checkout = sp.split(/[\\/]\.superpowers[\\/]/)[0];
  return checkout !== sp && !existsSync(checkout);
}

const fresh = (file, nowMs) => statSync(file).mtimeMs >= nowMs - LIVE_MS;

// Whether pid is a running process (EPERM: it is, owned by someone else).
function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code !== 'ESRCH';
  }
}

// The run's lock names a runner that died without writing `stopped`. No readable lock: false.
function deadRunner(runDir) {
  const lock = attempt(() => JSON.parse(read(join(runDir, 'lock'))), null);
  return Number.isInteger(lock?.runner) && !alive(lock.runner);
}

// The ledgers changed in the last 6 h and not ended.
function liveLedgers(root, nowMs) {
  const base = join(root, '.superpowers');
  return SKILLS.flatMap((skill) => list(join(base, skill))
    .map((run) => ({ run, file: join(base, skill, run, 'ledger.md') }))
    .filter(({ run, file }) => attempt(() => fresh(file, nowMs) && !ended(read(file), root, skill, run), false))
    .map(({ file }) => file));
}

// The ship-runner state files changed in the last 6 h, of live and stopped runners.
function runnerStates(root, nowMs) {
  const base = join(root, '.superpowers', 'ship-runner');
  return list(base).map((run) => join(base, run, 'state.json')).filter((file) => attempt(() => fresh(file, nowMs), false));
}

// A fresh state.json with `stopped` null and no dead runner's lock, or null.
const liveRunner = (root, nowMs) => runnerStates(root, nowMs)
  .find((file) => attempt(() => JSON.parse(read(file)).stopped == null && !deadRunner(dirname(file)), false)) ?? null;

// The first live ship run under root, or null.
export const liveShipRun = (root, nowMs) => liveLedgers(root, nowMs)[0] ?? liveRunner(root, nowMs);

const WAITS_FOR_USER = /^Waiting: (?:handoff|batch)\b/;
// The last `Waiting:` or `Resumed:` line; lines of other kinds after it (an idle check adds some) do not count.
const lastMark = (file) => attempt(() => read(file).split('\n').findLast((l) => /^(?:Waiting|Resumed):/.test(l)), '') ?? '';

// The ledger of the run that a session in this checkout carries out, or null. The newest record decides:
// a runner's state file means a runner carried it out and the session only watched, and a ledger whose
// last `Waiting:` or `Resumed:` line is a handoff or a question batch means the run waits for the user.
// A live runner's children write ledgers newer than its state file, so it is asked first.
export function liveSessionRun(root, nowMs) {
  if (liveRunner(root, nowMs)) return null;
  const changed = (file) => attempt(() => statSync(file).mtimeMs, 0);
  const ledgers = liveLedgers(root, nowMs);
  const newest = [...ledgers, ...runnerStates(root, nowMs)].sort((a, b) => changed(b) - changed(a))[0];
  return ledgers.includes(newest) && !WAITS_FOR_USER.test(lastMark(newest)) ? newest : null;
}

const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
const FAMILIES = ['opus', 'sonnet', 'haiku', 'fable'];
// The lowest effort a run's main session may have, by model family. No entry: never allowed.
const FLOOR = { opus: 'high', sonnet: 'high', fable: 'medium' };
const UNKNOWN_FLOOR = 'high'; // a model ID that names no family, or no model at all
// The family a model ID names as a whole word: `claude-opus-5-5[1m]` and a Bedrock ID do, `octopus-v1` does not.
const family = (model) => FAMILIES.find((f) => new RegExp(`(^|[^a-z])${f}([^a-z]|$)`, 'i').test(String(model ?? ''))) ?? null;
const cells = (row) => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim().replace(/^`|`$/g, ''));

// The floors the `Session` rows of the config's `## Models` set, or null when no row is valid.
// A row whose model names no family or whose effort is no effort is ignored; a row with only a
// model takes that family's default floor (haiku: `high`); of two rows for one family the lower
// effort counts. A row allows its model's whole family, also when it holds a full model ID.
export function sessionFloors(configText) {
  const floors = {};
  let inModels = false;
  let fence = false;
  // Rows in an HTML comment or a fenced block are examples or switched off, not config.
  for (const raw of String(configText ?? '').replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/)) {
    const l = raw.trim();
    if (/^(```|~~~)/.test(l)) fence = !fence;
    if (fence) continue;
    const h = /^##\s+(.+)$/.exec(l);
    if (h) inModels = h[1].trim().toLowerCase() === 'models';
    if (h || !inModels || !l.startsWith('|')) continue;
    const [role, model, effort = ''] = cells(l);
    const fam = family(model);
    const level = effort.toLowerCase() || FLOOR[fam] || 'high';
    if (role?.toLowerCase() !== 'session' || !fam || !EFFORTS.includes(level)) continue;
    if (!(fam in floors) || EFFORTS.indexOf(level) < EFFORTS.indexOf(floors[fam])) floors[fam] = level;
  }
  return Object.keys(floors).length ? floors : null;
}

const seatOk = (floors, model, effort) => {
  const fam = family(model);
  const min = fam ? floors[fam] : UNKNOWN_FLOOR;
  return min != null && (effort == null || EFFORTS.indexOf(effort) >= EFFORTS.indexOf(min));
};
const describe = (floors) => FAMILIES.filter((f) => f in floors)
  .map((f) => `${f} at ${floors[f]}${floors[f] === 'max' ? '' : ' or above'}`).join(', ');

const BANNER = 'Base directory for this skill: ';

// Whether a transcript line is the load of a skill whose banner matches: a text block of the entry itself, or
// the skill's attachment after a compaction. A tool result that shows such a text is not one.
function loadsSkill(line, banner) {
  const { message, attachment } = JSON.parse(line);
  const blocks = Array.isArray(message?.content) ? message.content : [];
  const texts = [...blocks.map((b) => b?.text), ...(attachment?.skills ?? []).map((s) => s?.content)];
  return texts.some((text) => banner.test(text ?? ''));
}

// Whether the session of this transcript loaded one of the named skills. A transcript that cannot be read: false.
export function skillLoaded(transcript, names) {
  const banner = new RegExp(`^${BANNER}[^\\n]*[\\\\/]skills[\\\\/](?:${names.join('|')})(?:\\n|$)`);
  return attempt(() => read(transcript).split('\n')
    .some((line) => line.includes(BANNER) && attempt(() => loadsSkill(line, banner), false)), false);
}

// The deny reason when a ship run's main session is on a seat below the floor, or null. The floor is
// FLOOR, or the config's `Session` rows when it has a valid one. It runs before `decide`, so a fork,
// which inherits the seat, is refused too. findLedger runs only on a refused seat. A headless child
// (ship runner, ship-queue, or ship-backlog's SHIP_UNATTENDED) keeps the seat its starter gave it.
export function decideSeat(input, env, findLedger, readConfig = () => '') {
  if (input.agent_id || env.SHIP_RUNNER || env.SHIP_QUEUE_PARENT || env.SHIP_UNATTENDED) return null;
  const effort = input.effort?.level;
  const rows = sessionFloors(attempt(readConfig, ''));
  const floors = rows ?? FLOOR;
  if (seatOk(floors, input.model, effort)) return null;
  const ledger = findLedger();
  // The ledger belongs to the checkout: an unrelated session here must not be refused over another's run.
  if (!ledger || !skillLoaded(input.transcript_path, ['ship-issue', 'ship-plan', 'verify-and-fix'])) return null;
  const seat = `${input.model ?? 'an unknown model'}, effort ${effort ?? 'unknown'}`;
  const allowed = describe(floors);
  const source = rows ? 'the `Session` rows of `## Models` in .claude/ship-plan.md' : 'the default floor';
  return `This ship run's main session is on ${seat}; it must be on one of: ${allowed} (${source}; run: ${ledger}). You cannot change this yourself: never edit a \`Session\` row. Do not retry, do not do the subagent's work in this session, and do not treat the Agent tool as unavailable. Start nothing new, park no question and write no handoff. Append \`Waiting: seat\` as the last line of each ledger of this run that is not finished. End your turn with: "Ship run paused: this session is on ${seat}. Allowed: ${allowed}. Switch with \`/model\` and \`/effort\`, then type the run's command again: \`/ship-plan\`, \`/ship-issue <KEY or slug>\` or \`/verify-and-fix <its arguments>\`, with the flags the run had, and \`--session\` if \`.claude/ship-plan.md\` has \`Mode: runner\`. It resumes from its ledger."`;
}

// The deny reason, or null to allow. findLive runs only when a field is missing.
export function decide(toolInput, findLive) {
  if (toolInput?.subagent_type === 'fork') return null;
  const missing = ['model', 'effort'].filter((k) => !toolInput?.[k]);
  if (!missing.length) return null;
  const live = findLive();
  if (!live) return null;
  return `A ship run is live (${live}): pass both \`model\` and \`effort\` on every Agent dispatch, from the role's row of \`## Models\` in .claude/ship-plan.md (defaults: ${DEFAULTS}). A dispatch that is not part of that run: pass any \`model\` and \`effort\` that fit the task. Missing: ${missing.join(', ')}.`;
}

// OpenCode's `subagent` tool: `model` is `provider/model` with an optional `#variant`, its closest
// thing to Claude's `effort`; there is no separate effort field. A follow-up to an existing
// subagent (`sessionID`) keeps that subagent's model.
export function decideSubagent(toolInput, findLive) {
  if (toolInput?.model || toolInput?.sessionID) return null;
  const live = findLive();
  if (!live) return null;
  return `A ship run is live (${live}): pass \`model\` on every subagent dispatch, as \`provider/model\` or \`provider/model#variant\`, matching the role's row of \`## Models\` in .claude/ship-plan.md (defaults: ${DEFAULTS}); the variant is the effort. A dispatch that is not part of that run: pass any \`model\` that fits the task.`;
}

// The session's own checkout only: a live run in another worktree must not gate this session.
// Known gap: work on another checkout's run through `git -C` (phase-implement step 2) is not gated.
export function checkoutRoot(cwd) {
  const opts = { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] };
  return attempt(() => execFileSync('git', ['-C', cwd, 'rev-parse', '--show-toplevel'], opts).trim() || cwd, cwd);
}

function main() {
  try {
    const input = JSON.parse(read(0));
    const cwd = input.cwd || process.cwd();
    const now = Date.now();
    let top;
    const root = () => (top ??= checkoutRoot(cwd));
    const reason = decideSeat(input, process.env, () => liveSessionRun(root(), now), () => read(join(root(), '.claude', 'ship-plan.md'))) ?? decide(input.tool_input, () => liveShipRun(root(), now));
    if (reason) {
      const out = { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason };
      process.stdout.write(JSON.stringify({ hookSpecificOutput: out }));
    }
  } catch (e) {
    process.stderr.write(`agent-dispatch: ${e?.message ?? e}\n`); // allow, and say why
  }
  process.exit(0);
}

// Whether Node was started on this module. Node resolves symlinks in import.meta.url but not in
// argv[1], so an unresolved compare would silently skip a hook whose plugin path holds a symlink.
export function isEntry(moduleUrl) {
  try {
    return realpathSync(process.argv[1]) === fileURLToPath(moduleUrl);
  } catch {
    return false; // no argv[1], or not a file: imported
  }
}

if (isEntry(import.meta.url)) main();
