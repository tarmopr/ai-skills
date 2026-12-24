# ship-plan long-waits.md: rationale

Reasons moved out of skills/ship-plan/long-waits.md to keep it short. Read when changing a rule, not when running the skill.

Why a wait for a person hands off: the #52 run's close-out `AskUserQuestion` waited 82 min, and `usage.mjs` printed `Waits past cache lifetime: 1 (82.0 min, 304.7k rewritten)`. #59's baseline priced it "$2.44, 16% of the run". #59's I3 was answered in 32.5 min, so when the person answers is unknowable.

Why on every harness and at every such point, whatever the context size: the session cannot read its own context size or the person's return time. The cost if wrong is a handoff of a few thousand tokens.

Why never `AskUserQuestion` there: a pending call holds the turn, and its answer can only arrive in the old session, which is the rewrite. Issue #63's comment: "the run does not hold a blocking question open on a large context".

Why I0, I1 and pre-flight questions keep `AskUserQuestion`: they come at the start, on a fresh session's context (about 52-58k tokens, #59 comment), with the user at the keyboard.

Why the batch is always its own comment: queued mode already posts one (`modes.md`), and the record survives the session.

Why the OpenCode boundaries: #58 body, "9 of 130 steps (7%) cost $5.63 of $10.38 (54%). Each followed a wait of more than 5 min". OpenCode cannot start a session from skill text, so the run stops until the user resumes.

Why boundaries are found through the harness notes, not by naming OpenCode: issue #63, "Plain skill text, so Antigravity can use the same points later".

Why `Phase: I6`, `3`, `6`: `I6` and `3` are the runner's own boundaries (ship-issue `modes.md` sets `Phase: I6` after I5, ship-plan `modes.md` `Phase: 3` after section 2b). `6` is new: the runner's merge child runs 4R to 6b and ends at `Phase: 7`, so a resume at `Phase: 6` starts at section 6, the base-branch CI watch.

Why the 2b boundary fires also when 2b is skipped: `fast` ends 2b at its step 1.

Why the merge boundary is only for the run's own PR: section 8 tells a lessons PR to "merge it through sections 5–6" (`phase-close.md`), and 6b returns it to the step that merged it, so a boundary there would split the close-out. Fix-forward and revert PRs are left out for a reason of their own: `red-base.md` has a fix-forward "do sections 4–6 again" and a revert "merge it through the same loop", so each merge goes straight back to section 6's base-branch CI step that sent the run to `red-base.md`, inside a repair cycle the run counts (at most 3) while the base branch is red; a handoff there would split that cycle.

Why `Waiting: handoff` ends a ship-plan ledger, while ship-issue keeps `Waiting: batch ...` last: I0's live-run rule (30 minutes, or 2 hours with a waiting last line) would stop a quick resume, and `runner-phases.mjs` and ship-queue parse `Waiting: batch`.

Why the run never marks an older handoff consumed: `mark.mjs` is not in ship-plan's or ship-issue's `allowed-tools`. The next handoff supersedes it, and `continue-handoff` consumes the one it picks up.

Why `continue-handoff` marks its handoff pending again when the resumed run still waits and writes none: it marks a handoff consumed before it starts the run, so the one that "still holds" was offered to no later session (#77). Every stop before the run's first step counts, not only a wait, and a failed `mark.mjs` is told to the user: in each the handoff would be lost the same way. Cost: an old handoff offered once more.

Why a resumed run that has gone on since its last handoff does not end "still awaiting": a resume can do work and end waiting again (it merges the base branch in, and the push dismisses the approval), and the old handoff no longer says where the run stands (#77). One test decides it: a `Resumed:` line below the last `Waiting: handoff` line. That line is written right before the first step that goes on, an answer recorded included, and the next handoff ends its effect. What "this session" did does not count: `/loop` ticks share a session, so after one push every idle tick posted and handed off again. Nor does any other ledger line: a resume writes `Used:`, `Profile:` and `Allowed:` lines, and section 5 records what blocks a merge, without going on. With no `Waiting: handoff` line at all (cut off before the first close-out) no handoff exists yet, so one is written. A queued run or a runner child writes no handoff, so it always ends with the one line, in section 5 too: each rerun would post "Not merged" again. Section 5 sets `Phase: 4R awaiting review` back when it ends a tick that found the merge blocked, so the next one resumes at section 4R, step 6. A blocked lessons PR is left open and reported instead: the run is at 8 or done by then, and a hand-off would reopen a finished run and tell its issue that it awaits review. Cost: one more comment and handoff after a resume that did work.

Why ship-issue's `/ship-issue` resume with no argument runs only in the recorded checkout: I0 takes the key from the current branch only when this skill's ledger for it is in that checkout, so in another worktree on the base branch the resume fell to I1. An answer line names the run, so I0 finds its ledger in any checkout `git worktree list` shows (#63, PR review).

Why every ship-plan answer line names its run: the answers come in a fresh session, and with another run open, `/ship-plan 1A` meant for a done run's question was applied to the open one (#77). `/ship-plan <KEY-n>: …` already worked for a withheld done status, and an answer that names no run still works when one ledger fits. With no issue the name is the ledger's folder: it exists, is unique in a checkout and has no `/`. Cost: a longer line, a long word to type with no issue, and an old handoff's unnamed line may lead to one question.

Why a done run asks the rest of a partly answered batch at once: it has no next wait, so the unanswered questions were never put again (#77). No second comment, since the first one still asks them. Cost: the lessons PR, which waits for every `Answer: pending` entry, stays unopened longer.

Why a line that only resumes a ship-plan run names it, `/ship-plan <run>:` (#132): with another run open, a bare `/ship-plan` asks which one is meant. Nothing after the colon is no answer, and the form is the one runner-session.md, follow-ups.md and ship-queue use. Why a close-out whose lessons are held back writes a handoff, also with an empty batch and the outcome Done: its report ends with the session, and nothing else would offer the run again. Why only once: a run held back again, not gone on since that handoff, has nothing new to say, and each `/loop` tick would write another. Why `try again` is never in `resume:`: a handoff's `resume:` line is run as it stands, and only the user may say it. So it stands under **Waiting on the user**, with the ledger's path in place of the `Push error:` text, which can quote a token.
