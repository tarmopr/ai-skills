# ship-plan phase-close.md: rationale

Incidents and reasons moved out of skills/ship-plan/phase-close.md to keep it short. Read when changing a rule, not when running the skill.

## 7. Close out

Why a follow-up issue is checked against the review items first: an approver once filed an issue that covered both follow-ups the I3 batch had approved; creating them as well would have split the work in two.

Why the logs are grepped for the follow-up's subject too: a run once filed a duplicate of an issue that `interruptions.md` named, because that issue's summary said "fail once", not "flaky", and the tracker text search missed it.

## 8. Lessons

Why `git fetch origin <base>` right before `git switch -c`: an earlier fetch is stale, and a lessons PR branched from it conflicts with every lessons PR that merged meanwhile.

Why open lessons PRs are merged into the new branch: so the logs build on them instead of conflicting.

Why learnings have one home each: the logs exist so the next run solves a recurring problem faster; they are not a history.

Why the shared skill files are never edited: every repo uses them, and they are published from their own git repository.

Why the lessons branch is pushed with `Answer: pending` before asking: so the lessons survive if the session ends.

Why lessons stay in the ledger during the run: editing the log files on the feature branch mixes them into the product PR.

Why upkeep and compaction never paraphrase: rewriting a memory file as a whole, round after round, erodes its specific details ("context collapse") and drifts toward generic advice ("brevity bias"); itemized entries changed one at a time keep them (ACE, ICLR 2026, arXiv 2510.04618). An exact error text is what the heading grep matches, and an exact command is what makes a fix reusable.

Why a `failed` entry is corrected once and deleted on a second failure: a wrong entry is worse than none, because the next run follows it (see the rationale for `Used:` outcomes in ship-plan-SKILL.md); one correction from this run's `Lesson:` keeps an entry that only drifted.

Why a fix is logged only once it worked: memory papers gain most from a quality check before an entry is added (Xiong et al., arXiv 2505.16067); an untried fix written as known is the error the next run would propagate.

Why an old-format entry converts at `2×`: it recurred before counts were kept; at `1×` the first run after the update would delete every one older than 30 days.

Why the refused-command and post-merge CI entries skip the "fix worked" check: their `Fix:` is a rule for the next run (put the line in the batch; check what CI does), not a command this run could try.

Why section 8 runs after step 6's drop: the standing answers that drop applies are `Used:` lines, and upkeep only sees the lines already in the ledger.

Why `1×` entries expire after 30 days: "would likely happen again" is a guess at write time. An entry no run has met again since is probably a one-off; recurrence, not the first sighting, is what earns the 90-day keep (the probation and deferred-consolidation designs in the 2026 agent-memory surveys).

Why misses are recorded: pruning has a cost too. A problem the logs held but the run solved from scratch means a heading that did not match or an entry deleted too early; widening the heading or restoring the entry fixes the next run, and the count in the report is the only sign the logs are too small or badly keyed.
