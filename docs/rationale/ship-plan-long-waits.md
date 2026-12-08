# ship-plan long-waits.md: rationale

Reasons moved out of skills/ship-plan/long-waits.md to keep it short. Read when changing a rule, not when running the skill.

Why a wait for a person hands off: the #52 run's close-out `AskUserQuestion` waited 82 min, and `usage.mjs` printed `Waits past cache lifetime: 1 (82.0 min, 304.7k rewritten)`. #59's baseline priced it "$2.44, 16% of the run". #59's I3 was answered in 32.5 min, so when the person answers is unknowable.

Why on every harness and at every such point, whatever the context size: the session cannot read its own context size or the person's return time. The cost if wrong is a handoff of a few thousand tokens.

Why never `AskUserQuestion` there: a pending call holds the turn, and its answer can only arrive in the old session, which is the rewrite. Issue #63's comment: "the run does not hold a blocking question open on a large context".

Why I0, I1 and pre-flight questions keep `AskUserQuestion`: they come at the start, on a fresh session's context (about 52-58k tokens, #59 comment), with the user at the keyboard.

Why the batch is always its own comment: queued mode already posts one (`modes.md`), and the record survives the session.

Why the OpenCode boundaries: #58 body, "9 of 130 steps (7%) cost $5.63 of $10.38 (54%). Each followed a wait of more than 5 min". OpenCode cannot start a session from skill text, so the run stops until the user resumes.

Why boundaries are found through the harness notes, not by naming OpenCode: issue #63, "Plain skill text, so Antigravity can use the same points later".

Why `Phase: I6`, `3`, `6`: they are the runner's own boundaries (ship-plan `modes.md`, ship-issue `modes.md`).

Why the 2b boundary fires also when 2b is skipped, and the merge boundary only for the run's own PR: `fast` ends 2b at its step 1, and lessons and fix-forward PRs merge "through sections 5-6" and return to the step that merged them.

Why `Waiting: handoff` ends a ship-plan ledger, while ship-issue keeps `Waiting: batch ...` last: I0's live-run rule (30 minutes, or 2 hours with a waiting last line) would stop a quick resume, and `runner-phases.mjs` and ship-queue parse `Waiting: batch`.

Why the run never marks an older handoff consumed: `mark.mjs` is not in ship-plan's or ship-issue's `allowed-tools`. The next handoff supersedes it, and `continue-handoff` consumes the one it picks up.
