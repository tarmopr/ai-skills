#!/usr/bin/env node
// SessionStart hook: after a fresh start or /clear, tell Claude that this repo
// has a pending handoff, so it can offer /continue-handoff.
// A hint, not a gate: any failure exits 0 silently and the session starts as normal.
import { pendingHint } from './lib.mjs';

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { input += c; });
process.stdin.on('end', () => {
  try {
    let source = 'startup';
    let cwd = process.cwd();
    try { const j = JSON.parse(input || '{}'); source = j.source || source; cwd = j.cwd || cwd; } catch {}
    // After a compaction the summary already carries the work, and a resumed
    // conversation has its own history; a handoff would only compete with them.
    if (!['startup', 'clear'].includes(source)) return;
    // A ship runner, ship-queue or ship-backlog child: headless, so there is no user to offer it to.
    if (process.env.SHIP_RUNNER || process.env.SHIP_QUEUE_PARENT || process.env.SHIP_UNATTENDED) return;
    const context = pendingHint(cwd);
    if (!context) return;
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: context } }));
  } catch {
    // never block a session start
  }
});
