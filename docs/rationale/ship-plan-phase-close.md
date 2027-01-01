# ship-plan phase-close.md: rationale

Incidents and reasons moved out of skills/ship-plan/phase-close.md to keep it short. Read when changing a rule, not when running the skill.

## 7. Close out

Why step 1 reads the issue's acceptance criteria before the done status (#109): a two-repo issue scoped to one repo was about to be closed with the other repo's criterion open. `Done means:` is CI and deploy state only, so nothing read the criteria, and a scope answer named no criterion it left out. Why it counts earlier merges, not only this run's: read as "what this run merged", the last PR of a multi-PR issue could never close it. Why a check that only a deploy, a person or later use can make does not hold the issue: `Done means:` already owns deploy state, and a "how we know it worked" line can only be seen later.

Why only the user drops a criterion, and "a follow-up" does not drop one: the incident was closing on a scope ruling that only postponed a criterion.

Why the sections a run appended are not the user's own text: they hold only that run's part, so read alone they always look met. Why every `## Done when` line in the description still counts: an earlier run's plan is not this run's, so its unfinished criterion would be lost, and a user adds criteria to that list after planning. Why a merge or CI line there is none: a plan with no criteria gets "Merged, base-branch CI green, …", which a repo with no CI could never meet. Why a comment counts too: a section too big, or refused, for the description is posted as one.

Why for another repo only a user's answer or your own account's comment counts: anyone can comment on a public repo.

Why only the opening of a "Merged" comment counts: a run quotes other people's claims in its own comments, and that must not turn a claim into proof.

Why another repo's part also needs a word on its base branch: the "Merged" comment is posted before base-branch CI has a result, and its own text says CI is running (#77). The word must come in a comment that links that PR or a CI run of that repo, since runs in two repos comment on one issue; the run's Done comment gives it, which is why its headline links the PR. Cost: a part whose run died before its Done comment stays open until it is answered.

Why the errors in `criteria not checked:` and `(PR not read: …)` are redacted where those lines are written, although the host and tracker files redact every text sent (#181): the ledger is not sent, and the report and the queue's summary are built from it. The errors are redacted and not left out, because they tell the user why nothing was checked. The criteria item takes the place of the tracker's *Auth* rule, which would put the same error in the ledger as it came and go on without the tracker, so the Done comment that lists the item would not go out. So a failed read alone puts no question in the batch and writes no handoff: the report gives the item with its `check again` line, as it does for the status item and the comment item.

Why `check again` on a ticket's task or commit item asks what the base branch holds: its conditions were the committed tasks and the `Commits:` line of a finished run, which never change, so no later check could pass (#77). With no plan task for the key, the ticket's own description is what there is to check. Cost: work from a merge that does not carry the key counts.

Why text below the appended sections counts: a user adds wishes at the end of the description.

Why the next-part line for an open criterion has no issue key or URL: both read as the finished issue.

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

Why a move only proposed (under `local`) gets a `Proposed move:` line without the entry's text: the proposal was only in the writer's return and no ledger line held it, so a compaction or a new session lost it (#77). The entry stays in the log, and ledger lines are at most about 300 characters. Cost: the report reads the entry again.

Why a fix is logged only once it worked: memory papers gain most from a quality check before an entry is added (Xiong et al., arXiv 2505.16067); an untried fix written as known is the error the next run would propagate.

Why the refused-command and post-merge CI entries skip the "fix worked" check: their `Fix:` is a rule for the next run (put the line in the batch; check what CI does), not a command this run could try.

Why section 8 runs after step 6's drop: the standing answers that drop applies are `Used:` lines, and upkeep only sees the lines already in the ledger.

Why upkeep returns corrections too, as `Corrected:` lines with the old and the new line: a corrected `Fix:` or `Answer:` changes what the next run does as much as a deletion; listed nowhere, the user could not veto it, and under `Location: local` there is no diff to read it from. Under `local` the old line in the ledger and the report is also the only way back (#39).

Why section 8 writes `Lessons branch: <name>` as soon as the branch is there, in every run: a run cut off at `Phase: 8` resumes on that branch (#84), and the answers to a batch now come in a fresh session, often on another day, and the branch name is date-based, so a resumed session finds the branch only by that line; before #63 only queued mode recorded it.

Why the checkout must be free before section 8 switches it: a reviewer's replay (#118) found that an answer to a finished run switched the checkout another run was on, so that run's next commit would land on the lessons branch, and its uncommitted work would be carried along or would block the switch (#138). The check is a whitelist of branches, not a search for other open runs' branches: a person's branch has no ledger. When it fails, nothing is applied, not even the parts that are not log entries: a done ledger with no pending `Asked:` line takes no answers, so once the answers were recorded the retyped line would find nothing. For the same reason another worktree that has the lessons branch is checked before the answer is recorded: found dirty or gone only at section 8, it would leave no pending line to take the answer again. Section 0, step 2 skips the check only for a merged or closed lessons PR, where section 8 switches nothing: with an open one it switches to that branch too. A closed one gets no second PR, so the report carries the entries the answers complete. The branch is checked first, then uncommitted changes, which hold back only an answer still to be recorded: refused then, its `Asked:` line stays pending and can be typed again, while an answer already recorded has nothing left to retype. Before the switch to the lessons branch any such change holds it back. On that branch there is no switch to make, so only a change in a file that holds a pending entry does: an answer whose entry cannot be written would mean the lessons PR is never opened. The run's own close-out has worked beside such a file all along and `git switch -c` carries it, so holding it open for one would only delay its lessons. A file with a person's change that the section would write is left alone, because committing it would publish their edit; the cost is that the user adds that entry by hand. Cost: the answer waits while the checkout is busy, also the parts of it that write no file, and a clean checkout on another run's lessons branch counts as not free. So does an untracked file the run did not make, as in pre-flight: a stray scratch file delays an answer, not a close-out. A close-out is refused only on a foreign branch, when git refuses the switch, or when the other worktree that has the lessons branch is dirty or gone, and then leaves the run open at `Phase: 8`, which ship-queue reads as `done, lessons pending`. Why both batch bullets commit before they look for a commit of the branch's own: nothing before them commits this pass's edits, so a check placed first read a new lessons branch as one never to publish.

Why section 8's commits name their files (#138): a plain `git commit` takes the whole index, so a change a person had staged went into the lessons commit, and from there to a PR. With `-- <files>` it stays staged and out of the commit; `git add` comes first because `git commit -- <file>` does not know a new file. A merge is the exception: git refuses a partial commit during one, and it does not start a true merge over a staged change, so the index then holds only the merge. The upkeep writer is told not to commit: a commit of its own would not have that form.

Why a resume accounts for each change in every uncommitted hunk before it commits a log (**Edits found on a resume**, #131): a cut-off pass leaves its log edits uncommitted in a checkout a person may also have edited, and a resumed run committed what it found there, a person's edits included. The upkeep writer appends its `Removed:`, `Corrected:` or `Missed:` line right before each edit, because a cut-off writer returns nothing: lines written from its return would leave deletions nothing explains, and the whole log held back. An entry dropped after an "ask each time" or one-off answer gets its `Removed:` line first, or a resume after a cut-off reads the run's own deletion as a person's. A `Seen:` or layout-only change counts as the run's: upkeep makes such edits with no ledger line, and they lose nothing. The file is the unit, as in verify-and-fix's section 5 (#143), because the commit form takes whole files. A change in `## Allowed` or `## Logs` is never the run's, even when a `Lesson:` line proposed the exact line: the report asks the person to add it, so finding it there means that they did. Costs: a person's hunk in a log holds this run's entries for that log out, as `Lessons: not written`; a person's `Seen:` edit is committed; and a line may name an edit that was not made.

Why **Push first** (#131): the lessons-PR guard reads `origin/<lessons branch>`, so a commit that a cut-off run made and never pushed was in neither the diff it judged nor the merged PR.

Why **Batch not empty** puts the pass's `Lesson:` and `Asked:` lines through the write gate a second time before it opens the PR (#131): a later pass takes only the lines below the `Lessons PR:` line, so a lesson written between the entries and the last answer, such as in a red close-out, stood above that line and never went through the gate. Upkeep does not run again, since it would bump `Seen` twice. Cost: a `Used:` line of that gap gets no `Seen` bump.

Why no lessons PR when only `Seen` counts would change (#105): 7 of 18 log commits in this repo changed only `Seen:` lines, each paying an agent, a PR, CI, an AI review and a base-branch run. It is decided before the branch: after upkeep the agent is already paid and the checkout sits on a lessons branch, ship-plan has no pre-approved `git switch <base>`, and `git restore` would discard a person's edits. A dropped count is cheap (a missed `Seen` bump; **Misses** restores an entry that expired and came back), so there is no exception for `1×`. Old entries are then deleted only by the next run that writes something. An open lessons PR stops the skip: the next lessons branch is what takes it in. An overturned ruling counts beside the `Lesson:` and `Asked:` lines: its standing answer comes from the ruling itself, while the `Lesson:` line it gets is calibration and changes no log, so a check of those lines alone would drop it.

Why the lessons-PR guard reads the unpushed commits before it pushes: a person can commit on that branch too, and the push would publish it. `--not --remotes=origin` leaves out what a merge of the base branch or of another open lessons PR brought in, and `--cc` shows what a person wrote while resolving such a merge, which `git log -p` leaves out. The run's own conflict resolution prints there too, so the run notes its merges with a `Merged:` line; a merge without one that prints a change waits for a person. It reads the merge first: a merge has no file list, so it takes what a person staged meanwhile. The other pushes of the branch read them too: a person is most likely to commit there while the batch waits for answers, or while the PR waits for its checks and its review. No `Lesson:` line explains a review fix, so its `Checked:` line, written once every hunk was found to be the run's, says that it is the run's own. verify-and-fix's stop there ends its ledger with `Stopped:` and not `Done:`: the next call then takes up the replies, and `hooks/agent-dispatch.mjs` still reads that call as ended. `try again` pushes such a commit: the `Push error:` line names it and says so, and the `Push allowed:` line writes the user's word down for that commit alone, since `Lessons: resumed` can also follow a held line with another reason. The guard fetches `<base>` first because its diff compares against it.

Why an open lessons PR with a secret in a commit message is not merged into the new lessons branch: its commits would come along, and one such commit would hold every later lessons PR. One whose messages cannot be read stays out for the same reason. Both get step 4's ledger lines, so every summary says that nobody merges them yet. Why the search's branch name must match a pattern: anyone can open a PR from a fork, and `docs/ship-plan-lessons-$(command)` is a valid branch name that a shell runs.

Why a release in section 8 needs the title and description too (#167): `Merge released:` means that all three texts read clean everywhere else, and a release after the messages alone could lose the warning when a person then merged the PR. Why a field read clean is only to be revoked (#167): there is nothing left to remove. A summary that has only the ledger takes a `Merge released:` line below the `Secret on the host:` line as that proof, which is why a secret that returns gets a new line.

Why every report of a secret says that revoking cannot wait (#176): a person who has edited a title or description, or rewritten a commit, can take the secret as gone. GitHub keeps a description's edits, a title change's old title and old commits under their SHA. No ledger line says that a text which the run could not read holds a secret, so what the reports say of a hold, a closed PR and a merged PR covers it.

Why the lessons PR's body leaves out the correction of a line that held a secret (#178): it told every reader where in git history to look. Why the session looks for a missing `Secret on the host:` line after upkeep, and after an upkeep that was cut off (#184): the writer appends the lines, and one it left out was in no summary.

Why the rare cases have files of their own (#187): both phase files had grown with rules for cases most runs never meet, to 44 KB and 63 KB, and every run read them. A phase file keeps each check that decides whether a case applies, and the parts the normal path uses too. The upkeep writer reads log-upkeep.md itself, so the session does not load rules it never applies.

Why trying a validation again does not count as going on (#245): the run writes a `Resumed:` line before it starts the scenario agent, and with that line below the last handoff each `/loop` tick would close out in full again, with a new comment and a new handoff, though nothing had changed. The same holds for the `Still red:` line that a newer commit of someone else gets when the validation fails as before.

Why the lines that are no news are listed, and not those that are (#245, review round 2): the first form named the news, and two review rounds each found a line that it left out (a merged fix, then a new question), so a run that was cut off right after such a line ended quietly and nobody was told. With the short list turned round, a ledger line nobody thought of gives one close-out too many, never one too few. Why a queued run and a runner child write `Told:`: they write no handoff line, and the `Outcome:` line stands at the top of the ledger, where it cannot show what came after it.

Why **Only `Seen` counts would change** has the fourth condition (#201): without it a run with nothing else to log never removes the "ask" entry a `Stale:` line names.

Why a request left after a refused sign-in is not dropped with the settled questions (#201): the permission was there and the act still failed, so only the person can do it. Dropped, the scenario stays under Not tested and nobody is asked. Why a question that a new `## Allowed` line settles is handled as the user's answer: the person added the line so that the run could do the work, and the answer path already has the comment, the failed scenario, the merge and the pending log entry. Why it reads the config of the base branch: a line in the checkout alone is not yet the repo's. Why such an entry then counts as standing in the checkout's file too: the checkout can be older than the line, and the question would be recorded as settled while the driver, seeing no permission, did not sign in. Why `## UI testing` must read the same in both copies and a `## Never do` line of either counts: the new permission would else be used at the older URL, with the older users, or against a rule only one copy has. Why it is read again right before the act: the person can take the line back after it settled the question, and the ledger would not show it.
