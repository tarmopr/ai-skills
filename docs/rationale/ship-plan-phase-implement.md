# ship-plan phase-implement.md: rationale

Incidents and reasons moved out of skills/ship-plan/phase-implement.md to keep it short. Read when changing a rule, not when running the skill.

## 0. Pre-flight

Why pre-flight asks everything at once: the user has just invoked the skill and is probably still there. This is the cheapest moment to ask anything, and the last one until the end.

Why ledgers are listed in every checkout: a `/loop` or a new session can start in another checkout than the run's.

Why an open run in another checkout is never worked on by switching this checkout: git refuses a branch checked out in another worktree.

Why a plan is never picked without an argument: a `/loop` left running after a run finished would start shipping something nobody asked for.

Why the profile is resolved once and kept in the ledger: a resume (an answer line, a compaction, a runner child) often comes without the flag, and a run that started pinned must not fall back to the config level halfway. Why `--profile` goes on to `verify-and-fix` only when the ledger says `flag`: passing a level resolved from the config would pin it there and switch that loop's downshift off.

Why a resume that finds the checkout on its own lessons branch asks nothing (#131): the run's own cut-off close-out left it there, with the run's own log edits perhaps uncommitted, and the rule for a checkout that is off the base branch or not clean turned them into a question that blocked the resume. At `Phase: 7` or `8` section 8 handles the edits; earlier, **Edits found on a resume** commits what it can account for, and only what is left goes in the batch.

Why an answer to a pending question of a finished run sets its ledger back to `Phase: 8` while it is applied (#131): a ledger that stayed `Phase: done` read as finished, so a run cut off there was never resumed. Back to 8 and not a new marker line: `/ship-plan`, the queue and the runner already resume a ledger at `Phase: 8`, and section 8 already goes on from there. `long-waits.md` names that ledger beside the done one, because it has no next wait either: its unanswered questions are asked again before it ends. Costs: the usage report counts that time under `done`, and the run counts as live to the hooks again until `Phase: done` is written back.

## 1. Tracker and branch

Why the key is written as the tracker's *Issue keys* says: the integration links the branch, its commits and its PR to the issue by that key.

Why `Branch:` goes in the ledger: the ledger's folder name writes `/` as `-`, so a resume cannot recover the branch name from it.

Why no worktree of its own: a fresh worktree lacks untracked files the repo needs (dependencies, env files).

Why a branch outside the five types needs allow lines: the pre-approved push and switch patterns match only `feature/`, `fix/`, `docs/`, `chore/` and `refactor/`.

## 2. Implement

Why every implementer dispatch carries the repo's rules: an implementer sees only its own prompt.

Why the tracker's commit-text rule: a closing keyword in a commit that reaches the base branch closes the issue before `Done means:` is met.

Why `## Global Constraints` goes in verbatim: the task brief holds only the task's own text, so a step that takes a value "from Global Constraints" sent an implementer to read the whole plan.

Why reports are capped at 20 lines: the session keeps every report until it compacts.

Why each test left failing on purpose is named against the brief: an implementer reported 6 failing tests as all intended, but its brief named 5. The sixth failed because its setup was wrong, and the count alone hid it (issue #112).

Why its final whole-branch review is skipped: `verify-and-fix`'s review round 1 is that review. Running both reviewed the same diff twice.

Why `finishing-a-development-branch` is skipped: its menu is the question this skill already answered.

Why "copy them exactly; do not substitute your own model name": implementers given the trailer lines without that sentence have written their own trailer, and a haiku implementer did so even with it.

Why the `git rebase -x … --trailer` fix: it replaces a wrong trailer, leaves a right one as it is, and changes only this task's commits. A pushed wrong trailer stays because fixing it needs a force-push, which this skill never does.

Why `model` and `effort` are never left out: an omitted model inherits this session's.

Why each task's review is sized on its own diff: a two-line task and a 300-line task of one plan need different review depth, and the branch diff grows with each task. `Tier: complex` never downshifts because its tag already says depth pays. At `fast` the per-task review and the simplify pass are skipped because `verify-and-fix`'s round 1 reviews the whole branch anyway. Implementers are never told the profile, so it cannot change what they build, only who reviews it.

## 2b. Simplify

Why a separate pass: the per-task reviewers each see one task, so code duplicated across tasks only shows here.

Why before verification, not in the review round: it edits code, and the review agents read the code in parallel.

Why only the steps dispatch it: an agent description that says "triggered automatically" is a hint to the model; under this skill nothing runs it on its own.
