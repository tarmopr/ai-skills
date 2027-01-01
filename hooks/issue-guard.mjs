#!/usr/bin/env node
// PreToolUse hook for Bash and the trackers' create tools: refuse the first new issue of a session, once, and point to
// the create-issue skill, which looks through the open issues first. It refuses, since what a hook says on an allowed
// call is read only next to the call's result, when the issue is there. A reminder, not a guard: the same call passes
// the second time, and `gh api`, a script or another CLI passes at once. A subagent has its session's id, so the two
// share the one refusal.
// Quiet in a ship child, while a ship run is live in the checkout, once the session loaded a skill that looks first
// (LOOKS_FIRST: a run makes issues before its ledger is there and after it is done, too), and in a repo whose config
// names no tracker. Node only, no dependencies. An internal error allows the call and is said on stderr. Two do not
// allow it: a transcript that cannot be read counts as one that loads no such skill, and an old mark that cannot be
// removed is only said. No data folder or no session ID: allowed without a word.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkoutRoot, isEntry, liveShipRun, skillLoaded } from './agent-dispatch.mjs';
import { risky } from './risk-guard.mjs';

const COMMANDS = ['gh ^issue create', 'gh ^issue new'];
const TOOL = /^mcp__.+__(createJiraIssue|CreateIssue|create_issue|issue_write)$/;
const LOOKS_FIRST = ['create-issue', 'groom-backlog', 'ship-issue', 'ship-plan'];
const KEEP_MS = 7 * 86400e3;

export function isCreate({ tool_name: tool, tool_input: args } = {}) {
  if (tool === 'Bash') return risky(args?.command, COMMANDS);
  const name = TOOL.exec(tool ?? '')?.[1];
  return Boolean(name) && (name !== 'issue_write' || args?.method === 'create');
}

// Whether the config names a tracker: the `Tracker:` line of its `## Repo`, else one of the trackers' sections.
export function hasTracker(configText) {
  const text = configText.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*(```|~~~)[\s\S]*?^\s*\1.*$/gm, '');
  const sections = text.split(/^[ \t]*##[ \t]+/m).slice(1).map((s) => [s.split('\n', 1)[0].trim().toLowerCase(), s]);
  const repo = sections.find(([name]) => name === 'repo')?.[1] ?? '';
  const line = /^[ \t]*(?:[-*][ \t]+)?Tracker:[ \t]*`?([\w-]*)/im.exec(repo);
  return line ? /^(jira|linear|github)$/i.test(line[1]) : sections.some(([name]) => ['jira', 'linear', 'github issues'].includes(name));
}

const warn = (e) => process.stderr.write(`issue-guard: ${e?.message ?? e}\n`);

// Whether nothing is left to say: the session has its mark, or no ID that could name one.
const told = (dir, session) => !/^[\w-]+$/.test(session ?? '') || existsSync(join(dir, session));

// Whether this session has not been told yet; it writes the mark. A mark that cannot be written throws, which allows
// the call: without one it would refuse for ever.
export function firstTime(dir, session) {
  if (told(dir, session)) return false;
  mkdirSync(dir, { recursive: true });
  try {
    writeFileSync(join(dir, session), '', { flag: 'wx' });
  } catch (e) {
    if (e.code === 'EEXIST') return false; // a call sent together with this one was first
    throw e;
  }
  let marks = [];
  try {
    marks = readdirSync(dir).map((f) => join(dir, f));
  } catch (e) {
    warn(e);
  }
  for (const file of marks) {
    try {
      if (statSync(file).mtimeMs < Date.now() - KEEP_MS) unlinkSync(file);
    } catch (e) {
      if (e.code !== 'ENOENT') warn(e); // ENOENT: another session removed it
    }
  }
  return true;
}

// The config's text; '' without one, which names no tracker.
function configOf(root) {
  try {
    return readFileSync(join(root, '.claude', 'ship-plan.md'), 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return '';
    throw e;
  }
}

const REASON = 'Not created yet. Look through the open issues first, with the ai-skills:create-issue skill: the work may be covered, belong in an issue that is there or under a parent, or replace an old one. Already looked, or the user wants just this issue as it is: run the same call again, it passes now. This is said once in a session, so another create sent together with this one may have gone through: give it the same look.';

function main() {
  try {
    const { SHIP_RUNNER, SHIP_QUEUE_PARENT, SHIP_UNATTENDED, CLAUDE_PLUGIN_DATA: data } = process.env;
    if (SHIP_RUNNER || SHIP_QUEUE_PARENT || SHIP_UNATTENDED || !data) return;
    const input = JSON.parse(readFileSync(0, 'utf8'));
    if (!isCreate(input)) return;
    const root = checkoutRoot(input.cwd || process.cwd());
    if (!hasTracker(configOf(root)) || liveShipRun(root, Date.now())) return;
    const dir = join(data, 'issue-guard');
    if (told(dir, input.session_id) || skillLoaded(input.transcript_path, LOOKS_FIRST) || !firstTime(dir, input.session_id)) return;
    const out = { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: REASON };
    process.stdout.write(JSON.stringify({ hookSpecificOutput: out }));
  } catch (e) {
    warn(e); // allow, and say why
  }
}
if (isEntry(import.meta.url)) main();
