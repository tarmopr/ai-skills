# ship-plan phase-close.md: rationale

Incidents and reasons moved out of skills/ship-plan/phase-close.md to keep it short. Read when changing a rule, not when running the skill.

## 7. Close out

Why step 1 reads the issue's acceptance criteria before the done status (#109): a two-repo issue scoped to one repo was about to be closed with the other repo's criterion open. `Done means:` is CI and deploy state only, so nothing read the criteria, and a scope answer named no criterion it left out. Why it counts earlier merges, not only this run's: read as "what this run merged", the last PR of a multi-PR issue could never close it. Why a check that only a deploy, a person or later use can make does not hold the issue: `Done means:` already owns deploy state, and a "how we know it worked" line can only be seen later.

Why only the user drops a criterion, and "a follow-up" does not drop one: the incident was closing on a scope ruling that only postponed a criterion.

Why a user's `dropped` or `delivered by` is also posted on the issue: the `Ruling: user` line is in one checkout's ledger, so a run in another checkout asked about the dropped criterion again (#77). Only your own account's opening counts, as for "Merged". It holds the URL as cut, never as pasted: a query can carry a token. A comment that fails goes in the report with its text, since a done run has no later batch to put it in; `done status set` waits for the status itself, or a later run would take the issue as finished. Cost: one comment per answer.

Why the sections a run appended are not the user's own text: they hold only that run's part, so read alone they always look met. Why every `## Done when` line in the description still counts: an earlier run's plan is not this run's, so its unfinished criterion would be lost, and a user adds criteria to that list after planning. Why a merge or CI line there is none: a plan with no criteria gets "Merged, base-branch CI green, …", which a repo with no CI could never meet. Why a comment counts too: a section too big, or refused, for the description is posted as one.

Why for another repo only a user's answer or your own account's comment counts: anyone can comment on a public repo.

Why only the opening of a "Merged" comment counts: a run quotes other people's claims in its own comments, and that must not turn a claim into proof.

Why another repo's part also needs a word on its base branch: the "Merged" comment is posted before base-branch CI has a result, and its own text says CI is running (#77). The word must come in a comment that links that PR or a CI run of that repo, since runs in two repos comment on one issue; the run's Done comment gives it, which is why its headline links the PR. Cost: a part whose run died before its Done comment stays open until it is answered.

Why a `delivered by` PR's state is read before its item closes: the close is for good, and an unmerged PR, or one merged into a feature branch, delivers nothing (#77). Another repo's target branch is only recorded: this run does not know that repo's base branch. Why the URL is cut to its PR number first, and a wrong URL leaves the item open: a pasted URL ending in `/files` or a query, an Azure DevOps repo with a space (`%20`) and a `visualstudio.com` link all came out "not read", so an unmerged PR closed its item on the user's word. Why the user's word still counts for a failed call or another host's PR: nobody could close that item otherwise. Cost: one wrong close, on record as `PR not read`. Why a login in the URL (`user:token@`) is cut too: the cut URL goes into a comment on the issue, which can be public. A URL that matches no pattern never reaches a command, because it is pasted text. On GitHub the host is checked too, against `github.com` and the run's own host: `gh` sends `GH_ENTERPRISE_TOKEN` to any other host a URL names, so a URL with a GitHub-shaped path on someone else's host got the token. Compared whole, since `github.com.evil.example` starts like `github.com`. The PR number must be a whole path segment, or `12abc` would be cut to PR 12. On Azure DevOps the project is compared too, since two projects can have a repo of the same name. The project part is optional, because the web URL of a repo named like its project leaves it out, and such a URL was asked for again without end. An answer that does not fit its item applies nothing: `dropped` on a `Done means:` item would close the issue with `Done means:` unmet.

Why open items are numbered: a bare `dropped` must not drop them all.

Why whatever holds a status back is a numbered item: a parked task or a missing commit is a fact of a finished run, and a rule that asked for it again would leave a ticket no answer could close.

Why `check again` on a ticket's task or commit item asks what the base branch holds: its conditions were the committed tasks and the `Commits:` line of a finished run, which never change, so no later check could pass (#77). With no plan task for the key, the ticket's own description is what there is to check. Cost: work from a merge that does not carry the key counts.

Why text below the appended sections counts: a user adds wishes at the end of the description.

Why the next-part line for an open criterion has no issue key or URL: both read as the finished issue.

Why every answer line names its run, a withheld status's by starting with the key: an answer can come weeks later, while other runs are open (#77).

Why a ticket's or the run issue's open item is not a question of the batch: an `Asked: … — pending` line would make the runner wait. For a ticket's item there is a second reason: the batch's answer line names the run, not the ticket. Each item has its own answer line under **Needs you** (#77). Cost: a run whose only leftovers are such items writes no handoff.

Why ship-queue still runs the dependents of a sub-issue left open: the merged code is on the base branch.

Why a part in another repo gets no handoff: a handoff resumes in this repo.

Why `Tickets:` issues are judged one by one, without waiting for the run issue: none is closed before all its own parts are done, and another key's open criterion says nothing about that.

Why a follow-up issue is checked against the review items first: an approver once filed an issue that covered both follow-ups the I3 batch had approved; creating them as well would have split the work in two.

Why the logs are grepped for the follow-up's subject too: a run once filed a duplicate of an issue that `interruptions.md` named, because that issue's summary said "fail once", not "flaky", and the tracker text search missed it.

Why item 7 prints a script's lines and does not sum anything by hand: the figures drifted between the two hand-made analyses (#52 and #40), and issue #59 asks the close-out for "a few lines". The reader (`usage.mjs`) is deterministic, so the same run gives the same lines every time, and the model only copies them.

Why the item says "so far": the reader runs inside the run, so the close-out's own turns and anything after it are missing (issue #59). A later `analyze-run` over the finished transcripts is the number of record; the close-out lines are an early estimate, and the heading says so.

Why the command is pre-approved in `allowed-tools`: an unattended or runner close-out must not stop on a permission prompt for a read-only report line (issue #59). The user authorized exactly this line on 2026-12-08, an edit that ship-plan's "does not authorize" list otherwise forbids; no other `allowed-tools` line changed. A failed or refused command is one line in the report, because the usage lines are a convenience and never block a close-out.

Why the reader counts a gap over 5 minutes after `done` as idle, whatever ends it (#84): such gaps end with a typed prompt, a message from another session or a task notification. A real step over 5 minutes there is left out of active time only, never of wall time or dollars. The next phase write ends the limit: a second part of the same issue shares the ledgers, and its waits for agents and CI are work.

Why a replaced plan is recognised by a write of this run's own ship-plan ledger line: a start on another plan also looks like another run's start, and the write tells them apart, with no false match in the 73 local ledgers checked. The ship-issue ledger does not count: the parts of one issue share it.

## 8. Lessons

Why `git fetch origin <base>` right before `git switch -c`: an earlier fetch is stale, and a lessons PR branched from it conflicts with every lessons PR that merged meanwhile.

Why open lessons PRs are merged into the new branch: so the logs build on them instead of conflicting.

Why learnings have one home each: the logs exist so the next run solves a recurring problem faster; they are not a history.

Why the shared skill files are never edited: every repo uses them, and they are published from their own git repository.

Why the lessons branch is pushed with `Answer: pending` before asking: so the lessons survive if the session ends.

Why lessons stay in the ledger during the run: editing the log files on the feature branch mixes them into the product PR.

Why upkeep and compaction never paraphrase: rewriting a memory file as a whole, round after round, erodes its specific details ("context collapse") and drifts toward generic advice ("brevity bias"); itemized entries changed one at a time keep them (ACE, ICLR 2026, arXiv 2510.04618). An exact error text is what the heading grep matches, and an exact command is what makes a fix reusable.

Why a `failed` entry is corrected once and deleted on a second failure: a wrong entry is worse than none, because the next run follows it (see the rationale for `Used:` outcomes in ship-plan-SKILL.md); one correction from this run's `Lesson:` keeps an entry that only drifted.

Why a move only proposed (under `local`) gets a `Proposed move:` line without the entry's text: the proposal was only in the writer's return and no ledger line held it, so a compaction or a new session lost it (#77). The entry stays in the log, and ledger lines are at most about 300 characters. Cost: the report reads the entry again.

Why a fix is logged only once it worked: memory papers gain most from a quality check before an entry is added (Xiong et al., arXiv 2505.16067); an untried fix written as known is the error the next run would propagate.

Why an old-format entry converts at `2×`: it recurred before counts were kept; at `1×`, under the 30-day rule before #39, the first run after the update would have deleted every one older than 30 days.

Why the refused-command and post-merge CI entries skip the "fix worked" check: their `Fix:` is a rule for the next run (put the line in the batch; check what CI does), not a command this run could try.

Why section 8 runs after step 6's drop: the standing answers that drop applies are `Used:` lines, and upkeep only sees the lines already in the ledger.

Why `1×` entries expire after 30 days and 10 commits: "would likely happen again" is a guess at write time. An entry no run has met again since is probably a one-off; recurrence, not the first sighting, is what earns the 90-day keep (the probation and deferred-consolidation designs in the 2026 agent-memory surveys).

Why misses are recorded: pruning has a cost too. A problem the logs held but the run solved from scratch means a heading that did not match or an entry deleted too early; widening the heading or restoring the entry fixes the next run, and the count in the report is the only sign the logs are too small or badly keyed.

Why upkeep returns corrections too, as `Corrected:` lines with the old and the new line: a corrected `Fix:` or `Answer:` changes what the next run does as much as a deletion; listed nowhere, the user could not veto it, and under `Location: local` there is no diff to read it from. Under `local` the old line in the ledger and the report is also the only way back (#39).

Why a failed `Answer:` is corrected from this run's `Asked:` answer: the user's answer to the same question is its verified text, as a fix that worked is for a `Fix:`; without it, upkeep deleted the entry and the write gate added the answer again at `1×`, losing its count (#39). The answered question may be one the entry covered under other wording (a Spec stage `Q<n>`), and at close-out its answer is often still pending in the batch: deleting the entry then and adding the answer later lost the count the same way, so the entry waits as `Answer: pending` and the answer corrects it.

Why probation also counts commits on the base branch: 30 calendar days alone deleted every new entry in a repo that merges less than monthly, before a second run could meet it (#39). Commits on the base branch are a run count git already keeps, under `Location: local` too, so no run writes anything new; a run counter in each log would make every run a lessons PR. Ten, because the slowest 30-day window in this repo's 2026-10-15 to 2026-12-05 history held 21 base-branch commits, so an active repo still expires entries by the 30 days, while a slow one keeps an entry through about five runs under `Location: repo` (each merges a code PR and a lessons PR), up to ten under `local`, and for at most 90 days, the rule every entry already has. `-n 10` bounds the output, and `git log` is pre-approved where `git rev-list` is not.

Why a restored entry keeps its old count plus one: it has now recurred, which is what probation waits for; restored at `1×`, it would stay on probation although it recurred. A standing answer is restored only on the same answer: the user's answer this run is the evidence, as a fix that worked is for a blocker.

Why the restore search uses a distinctive term, not the run's wording: a miss is a heading that did not match this run's wording, so an exact search for that wording rarely finds the deleted entry; a command, file or team name it shares usually does.

Why section 8 writes `Lessons branch: <name>` as soon as the branch is there, in every run: a run cut off at `Phase: 8` resumes on that branch (#84), and the answers to a batch now come in a fresh session, often on another day, and the branch name is date-based, so a resumed session finds the branch only by that line; before #63 only queued mode recorded it.

Why a lessons branch checked out in another worktree is worked on there: `git switch` refuses it (exit 128), and section 0, step 2 already works on an open run's checkout with `git -C` (#77). The rule goes by the refusal and the path in `git worktree list`, not by git's message, which differs by version ("already checked out at", newer "already used by worktree at"). Uncommitted changes there that the run did not make may be a person's, so nothing is touched. Cost: `git -C` prompts in a permission mode that prompts.

Why the checkout must be free before section 8 switches it: a reviewer's replay (#118) found that an answer to a finished run switched the checkout another run was on, so that run's next commit would land on the lessons branch, and its uncommitted work would be carried along or would block the switch (#138). The check is a whitelist of branches, not a search for other open runs' branches: a person's branch has no ledger. When it fails, nothing is applied, not even the parts that are not log entries: a done ledger with no pending `Asked:` line takes no answers, so once the answers were recorded the retyped line would find nothing. For the same reason another worktree that has the lessons branch is checked before the answer is recorded: found dirty or gone only at section 8, it would leave no pending line to take the answer again. Section 0, step 2 skips the check only for a merged or closed lessons PR, where section 8 switches nothing: with an open one it switches to that branch too. A closed one gets no second PR, so the report carries the entries the answers complete. No new handoff is written either: it would point at the same answer line the report already gives. A run's own close-out held back does write `Lessons: held`: a queue child's report ends with its session, and the queue reads ledgers to say what to free. The run creates no worktree of its own: section 1 forbids it, and `git worktree add` is not pre-approved, so the user gets the command. The branch is checked first, then uncommitted changes, which hold back only an answer still to be recorded: refused then, its `Asked:` line stays pending and can be typed again, while an answer already recorded has nothing left to retype. Before the switch to the lessons branch any such change holds it back. On that branch there is no switch to make, so only a change in a file that holds a pending entry does: an answer whose entry cannot be written would mean the lessons PR is never opened. The run's own close-out has worked beside such a file all along and `git switch -c` carries it, so holding it open for one would only delay its lessons. A file with a person's change that the section would write is left alone, because committing it would publish their edit; the cost is that the user adds that entry by hand. Cost: the answer waits while the checkout is busy, also the parts of it that write no file, and a clean checkout on another run's lessons branch counts as not free. So does an untracked file the run did not make, as in pre-flight: a stray scratch file delays an answer, not a close-out. A close-out is refused only on a foreign branch, when git refuses the switch, or when the other worktree that has the lessons branch is dirty or gone, and then leaves the run open at `Phase: 8`, which ship-queue reads as `done, lessons pending`. Why both batch bullets commit before they look for a commit of the branch's own: nothing before them commits this pass's edits, so a check placed first read a new lessons branch as one never to publish.

Why section 8's commits name their files (#138): a plain `git commit` takes the whole index, so a change a person had staged went into the lessons commit, and from there to a PR. With `-- <files>` it stays staged and out of the commit; `git add` comes first because `git commit -- <file>` does not know a new file. A merge is the exception: git refuses a partial commit during one, and it does not start a true merge over a staged change, so the index then holds only the merge. Why an entry not written gets a `Lessons: not written` line: it was only in the report, and a queue child's report ends with its session. It does not hold the run open, because nothing is left that the run may do: a person adds the entry. Under a lessons PR closed without a merge there is nothing to switch to or fill in, since no second PR is opened. Why `Lessons: held` names a worktree's folder, not its path: ship-queue posts the line in a tracker comment, and a whole path holds a home directory. The upkeep writer is told not to commit: a commit of its own would not have that form. An answer that comes after its entry was not written is still written once the file is free, else noted again with it: nothing else would keep the answer. Why a held close-out that goes on writes `Lessons: resumed`: ledger lines are never removed, so without it a run held once and then cut off read as held, and ship-queue took its own log edits for a busy checkout.

Why a resume at `Phase: 8` reads the lessons PR's state first: a run cut off between the merge and `Phase: done` would otherwise merge a merged PR again, or open a second one (#84).

Why a close-out that ends Done after another one appends `Lessons: new pass`: at `Phase: 8` the earlier close-out's `Lessons branch:`, `Lessons PR:` and `Upkeep:` lines read as this one's, so its new lessons could get no upkeep and no PR, and a second branch on the same day failed with `a branch named '…' already exists`, hence the `-2` (#77). A marker line, not deleting the old ones: ledger lines are a record. Only for Done: `Phase: 8` exists only with Done, so only there is a new close-out told from a resumed one. Why a `Lessons PR:` line decides which lines the new pass takes: it is the only proof that the earlier pass wrote its entries; one cut off after `Upkeep: done` may have written none, and taking only the lines below its last line of any kind lost its lessons. With no such line every lesson goes through the write gate again, which leaves an entry already there alone; upkeep does not take the lines before its last `Upkeep:` line again, since that would bump `Seen` twice. A branch that pass never pushed is still in the checkout, its log edits perhaps uncommitted, so the local one is read. Cost: one more line kind, and lessons gated twice.

Why upkeep is dispatched at most once per pass, and a cut-off one is neither rerun nor undone (`Upkeep: started`, `Upkeep: done`, #84): a rerun bumps `Seen` twice, and deletes an entry the first pass had just corrected, because it now carries `failed <date>`; under `Location: local` that loss is permanent. Undoing the half-done edits first (`git restore`) would discard edits a person made in the same checkout, and leaves a procedure already moved to an override file there twice. What a cut-off upkeep left undone costs little: a missed `Seen` bump or a log over budget for one more run.

Why a resume accounts for every uncommitted hunk before it commits a log (**Edits found on a resume**, #131): a cut-off pass leaves its log edits uncommitted in a checkout a person may also have edited, and a resumed run committed what it found there, a person's edits included. The upkeep writer appends its `Removed:`, `Corrected:` or `Missed:` line right before each edit, because a cut-off writer returns nothing: lines written from its return would leave deletions nothing explains, and the whole log held back. A `Seen:` or layout-only hunk counts as the run's: upkeep makes such edits with no ledger line, and they lose nothing. The file is the unit, as in verify-and-fix's section 5 (#143), because the commit form takes whole files. Costs: a person's hunk in a log holds this run's entries for that log out, as `Lessons: not written`; a person's `Seen:` edit is committed; and a line may name an edit that was not made.

Why **Push first** (#131): the lessons-PR guard reads `origin/<lessons branch>`, so a commit that a cut-off run made and never pushed was in neither the diff it judged nor the merged PR. A refused push means someone else pushed there: forcing would drop their commit, and merging either copy would leave the other's out. For an earlier pass's branch with no `Lessons PR:` line nothing is lost: the write gate gets every `Lesson:` and `Asked:` line again.

Why **Batch not empty** puts the pass's `Lesson:` and `Asked:` lines through the write gate a second time before it opens the PR (#131): a later pass takes only the lines below the `Lessons PR:` line, so a lesson written between the entries and the last answer, such as in a red close-out, stood above that line and never went through the gate. Upkeep does not run again, since it would bump `Seen` twice. Cost: a `Used:` line of that gap gets no `Seen` bump.
