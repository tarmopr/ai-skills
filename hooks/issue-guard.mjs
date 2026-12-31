#!/usr/bin/env node
// PreToolUse hook for Bash and the trackers' create tools: refuse the first new issue of a session, once, and point to
// the create-issue skill, which looks through the open issues first. It refuses, since what a hook says on an allowed
// call is read only next to the call's result, when the issue is there. A reminder, not a guard: the same call passes
// the second time, and `gh api`, a script or another CLI passes at once. A subagent has its session's id, so the two
// share the one refusal.
// Quiet in a ship child, while a ship run is live in the checkout, once the session loaded a skill that looks first
// (LOOKS_FIRST: a run makes issues before its ledger is there and after it is done, too), and in a repo whose config
// names no tracker. Node only, no dependencies. Any internal error allows the call.
import { mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkoutRoot, isEntry, liveShipRun, skillLoaded } from './agent-dispatch.mjs';
import { risky } from './risk-guard.mjs';

const COMMANDS = ['gh issue create', 'gh issue new'];
const TOOL = /^mcp__.+__(createJiraIssue|CreateIssue|create_issue|issue_write)$/;
const LOOKS_FIRST = ['create-issue', 'groom-backlog', 'ship-backlog', 'ship-issue', 'ship-plan', 'ship-queue', 'verify-and-fix'];
const KEEP_MS = 7 * 86400e3;

export function isCreate({ tool_name: tool, tool_input: args } = {}) {
  if (tool === 'Bash') return risky(args?.command, COMMANDS);
  const name = TOOL.exec(tool ?? '')?.[1];
  return Boolean(name) && (name !== 'issue_write' || args?.method === 'create');
}

// Whether the config names a tracker: its `Tracker:` line, else one of the trackers' sections.
export function hasTracker(configText) {
  const text = configText.replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*(```|~~~)[\s\S]*?^\s*\1.*$/gm, '');
  const line = /^[ \t]*[-*][ \t]+Tracker:[ \t]*`?([\w-]*)/im.exec(text);
  return line ? /^(jira|linear|github)$/i.test(line[1]) : /^##[ \t]+(jira|linear|github issues)[ \t]*\r?$/im.test(text);
}

// Whether this session has not been told yet; it writes the mark. A mark that cannot be written throws, which allows
// the call: without one it would refuse for ever.
export function firstTime(dir, session) {
  if (!/^[\w-]+$/.test(session ?? '')) return false;
  mkdirSync(dir, { recursive: true });
  try {
    writeFileSync(join(dir, session), '', { flag: 'wx' });
  } catch (e) {
    if (e.code === 'EEXIST') return false;
    throw e;
  }
  try {
    for (const file of readdirSync(dir).map((f) => join(dir, f))) {
      if (statSync(file).mtimeMs < Date.now() - KEEP_MS) unlinkSync(file);
    }
  } catch { /* another session removed one; the next session's first create cleans the rest */ }
  return true;
}

const REASON = 'Not created yet. Look through the open issues first, with the ai-skills:create-issue skill: the work may be covered, belong in an issue that is there or under a parent, or replace an old one. Already looked, or the user wants just this issue as it is: run the same call again, it passes now. This is said once in a session, so another create sent together with this one may have gone through: give it the same look.';

function main() {
  try {
    const { SHIP_RUNNER, SHIP_QUEUE_PARENT, SHIP_UNATTENDED, CLAUDE_PLUGIN_DATA: data } = process.env;
    if (SHIP_RUNNER || SHIP_QUEUE_PARENT || SHIP_UNATTENDED || !data) return;
    const input = JSON.parse(readFileSync(0, 'utf8'));
    if (!isCreate(input)) return;
    const root = checkoutRoot(input.cwd || process.cwd());
    if (!hasTracker(readFileSync(join(root, '.claude', 'ship-plan.md'), 'utf8')) || liveShipRun(root, Date.now())) return;
    if (skillLoaded(input.transcript_path, LOOKS_FIRST)) return;
    if (!firstTime(join(data, 'issue-guard'), input.session_id)) return;
    const out = { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: REASON };
    process.stdout.write(JSON.stringify({ hookSpecificOutput: out }));
  } catch (e) {
    if (e?.code !== 'ENOENT') process.stderr.write(`issue-guard: ${e?.message ?? e}\n`); // allow, and say why
  }
}
if (isEntry(import.meta.url)) main();
