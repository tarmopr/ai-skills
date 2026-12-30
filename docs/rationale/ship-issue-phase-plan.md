# ship-issue phase-plan.md and spec-ahead.md: rationale

Reasons moved out of skills/ship-issue/phase-plan.md and skills/ship-issue/spec-ahead.md to keep them short. Read when changing a rule, not when running the skill.

## I4. Plan: the Plan stage

Why the plan is committed unless git ignores it: ship-plan's pre-flight parks a dirty tree it did not make.

## spec-ahead.md

Why the base commit of a spec written ahead is recorded and never worked out later: once `origin/<base>` is merged into the branch, `git merge-base HEAD origin/<base>` gives the tip of `origin/<base>`, and the diff prints nothing and exits 0. Why `--no-renames`: plain `git diff --name-only` leaves out the old name of a renamed file, the name that a spec written before the rename gives. Why a failed fetch or diff is never "nothing changed": a failed fetch leaves `origin/<base>` as it was, and a diff from a commit that is gone exits 128 and names no file.

Why the base's commit is read once, right after the fetch, and that one is recorded: every session of a repo shares `origin/<base>`, so a fetch elsewhere can move it while the stage works, and a commit nobody compared would be recorded as checked. The merge may then take in more than was compared; I4 step 0 diffs from the recorded commit and shows it.

Why the base is merged in before a spec written ahead is revised: no other step before the build merges the base into the branch, so the stages and the build would read the old code.

Why the dispatch's `answers:` line in stage-prompts.md carries the reasons of spec-ahead.md step 6 beside the answers: one `revise` takes both at once, and a line that holds only one or the other would lose one of them.

Why [spec-ahead.md](../../skills/ship-issue/spec-ahead.md) has its cases for a cut-off run. A run can end after any step, and the next one must lose no change and no answer:

- `Spec stale:` is written first: the redo writes `issue.md` anew, and a later run that compared the issue with that copy would find nothing changed.
- A spec-only run leaves its plan uncommitted, and a cut-off one can leave a spec that no commit holds, or files half written. These are the run's own and no person's change: else the next run ends blocked on its own files.
- After `spec new dispatched` there is no finished spec to compare or revise, so the stage is sent again in mode `new`, on an `issue.md` written anew.
- After a cut-off `revise` every recorded answer is sent again, its marker gone or not: a replaced marker does not show that the answer was followed through the whole spec.
- A comment whose answer the ledger records is no change of the issue: else a later run would redo the spec for an answer it has.
- Some cut-offs between two ledger lines, or between a line and its commit, still end blocked. A block names the files and costs one look, while a wider "the run's own" could commit a person's edit.

## I5. Tracker

Why the local plan file is authoritative: the tracker's conversion of markdown can reflow lists, code and links.

Why a failed I5 call is parked and I6 tries it once more: the runner's plan child ends at `Phase: I6` after I5 and its `implement` child starts at I6, so a failed write was never tried again. ship-plan appends a missing `## Plan` itself, so what stayed lost was `## Done when`, the `Full plan:` line and I5's comment (#77). The plan child is not held at I5: that would block the run on a tracker outage, which ship-plan is told to survive. A retry that works leaves the `Parked:` line out of the plan, or ship-plan would ask about it. The retry reads the issue first: a write that failed halfway, or a retry that was cut off, may have landed (PR review). Cost: one failed call more.
