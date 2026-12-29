# ship-plan log-upkeep.md: rationale

Reasons moved here from ship-plan-phase-close.md with the rules (#187). Read when changing a rule, not when running the skill. "Step <n>" is a step of phase-close.md.

Why upkeep and compaction never paraphrase: rewriting a memory file as a whole, round after round, erodes its specific details ("context collapse") and drifts toward generic advice ("brevity bias"); itemized entries changed one at a time keep them (ACE, ICLR 2026, arXiv 2510.04618). An exact error text is what the heading grep matches, and an exact command is what makes a fix reusable.

Why a `failed` entry is corrected once and deleted on a second failure: a wrong entry is worse than none, because the next run follows it (see the rationale for `Used:` outcomes in ship-plan-SKILL.md); one correction from this run's `Lesson:` keeps an entry that only drifted.

Why an old-format entry converts at `2×`: it recurred before counts were kept; at `1×`, under the 30-day rule before #39, the first run after the update would have deleted every one older than 30 days.

Why `1×` entries expire after 30 days and 10 commits: "would likely happen again" is a guess at write time. An entry no run has met again since is probably a one-off; recurrence, not the first sighting, is what earns the 90-day keep (the probation and deferred-consolidation designs in the 2026 agent-memory surveys).

Why misses are recorded: pruning has a cost too. A problem the logs held but the run solved from scratch means a heading that did not match or an entry deleted too early; widening the heading or restoring the entry fixes the next run, and the count in the report is the only sign the logs are too small or badly keyed.

Why a failed `Answer:` is corrected from this run's `Asked:` answer: the user's answer to the same question is its verified text, as a fix that worked is for a `Fix:`; without it, upkeep deleted the entry and the write gate added the answer again at `1×`, losing its count (#39). The answered question may be one the entry covered under other wording (a Spec stage `Q<n>`), and at close-out its answer is often still pending in the batch: deleting the entry then and adding the answer later lost the count the same way, so the entry waits as `Answer: pending` and the answer corrects it.

Why probation also counts commits on the base branch: 30 calendar days alone deleted every new entry in a repo that merges less than monthly, before a second run could meet it (#39). Commits on the base branch are a run count git already keeps, under `Location: local` too, so no run writes anything new; a run counter in each log would make every run a lessons PR. Ten, because the slowest 30-day window in this repo's 2026-10-15 to 2026-12-05 history held 21 base-branch commits, so an active repo still expires entries by the 30 days, while a slow one keeps an entry through about five runs under `Location: repo` (each merges a code PR and a lessons PR), up to ten under `local`, and for at most 90 days, the rule every entry already has. `-n 10` bounds the output, and `git log` is pre-approved where `git rev-list` is not.

Why a restored entry keeps its old count plus one: it has now recurred, which is what probation waits for; restored at `1×`, it would stay on probation although it recurred. A standing answer is restored only on the same answer: the user's answer this run is the evidence, as a fix that worked is for a blocker.

Why the restore search uses a distinctive term, not the run's wording: a miss is a heading that did not match this run's wording, so an exact search for that wording rarely finds the deleted entry; a command, file or team name it shares usually does.

Why a log's secret gets a `Secret on the host:` line (#178): the queue's, the runner's and the chain's summaries are built from those lines, and without one it was named only in a report nobody reads there.

Why the writer gets the repo's override lines in its prompt and not the paths (#187): the rule that a line which widens a run or removes a step is not applied stands in SKILL.md, which only the session has read. The session reads log-upkeep.md's override before the branch of another lessons PR is merged in: nobody has reviewed that PR's text yet.

Why removing an "ask" entry ignores that the config or an override names it (#201): else a stale line protects a stale entry, and every run starts a lessons branch and an upkeep writer for it. Why the writer reads the config again: a person can remove the `## Allowed` line, or add it, after the start check wrote its `Stale:` lines.
