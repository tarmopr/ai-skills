# ship-plan red-base.md: rationale

Reasons moved out of skills/ship-plan/red-base.md to keep it short. Read when changing a rule, not when running the skill.

Why a billing refusal is never rerun: a wait does not clear it, and a rerun spends an attempt.

Why a listed transient on a deploying base branch is never rerun: a rerun redeploys, and `## Allowed` never covers that.

Why each rerun is a separate command: so it matches the pre-approval.

Why the revert takes no `-m`: a squash merge is an ordinary commit.

Why the revert's message is replaced when the reverted one holds a secret: `git revert` quotes the subject, so the run would push the secret again in a commit of its own, and the revert PR, the way back to a green base branch, would be held for it (review round 1 of #165). `git revert --no-edit` stays because it refuses when something else is staged, so the amend takes nothing else along; it comes before any push. The ledger line is there because the run has just read a live secret on the base branch: a PR an approver merged before section 5 has no hold, so without the line no report would ask to revoke it (round 2). A message that cannot be read is replaced too: the revert would push it unseen.

Why a posted text about a revert says nothing of where a secret stands (#167): the value was never written, but "this commit holds a key" on a public issue points every reader at it before it is revoked. Why an unread message gets a `Secret on the host:` line, and a failing amend a parked question (#167): both were silent, and the second left the base branch red with no next step.

Why the ledger names the run's own fix PR (`Fix branch:`, `Fix PR:`, `Fix merge:`), and no name on the host does (#240): with no ledger line of a fixed form, a resumed run had no way back to its fix-forward or revert PR and could open a second one. A branch name on the host proves nothing: a fork's PR can come from a branch of the same name. So a PR is found by the ledger's lines, and with no `Fix PR:` line only as the PR of the run's own branch, checked out here. `Fix branch:` is written before the branch is made, so that a cut-off at any later point can be told. An earlier attempt at such a rule was taken out of #189, as it needed "a design of its own": "each version let a run get round a person's no".

Why `Still red:` (#240): the base branch's run can be green while the validation after it fails. Each `/loop` tick is a resume, so without the line every tick would validate the same commit of the base branch again. A failed validation that sends the run to this file writes the line too (review round 4): it is what tells, any number of merges later, that a check of this change has failed.

Why a person's closing of the fix PR binds every replacement (#240): a new PR with the same fix, or a revert in its place, would get round their no. It binds until the user's own answer says to open a new one, which no log entry, standing answer or `## Allowed` line gives. That answer opens a new PR and lifts nothing else: an open hold still stops it, and a refusal is copied to the new PR, which costs one more question. The refusal is found from the ledger's `Closed:` and `Merge refused:` lines each time a `Fix PR:` line is written, and written in the same edit: two versions that carried it in a step of their own lost it after a cut-off, and the replacement merged with no answer (review rounds 1 and 2). That answer counts in no `/loop` tick, because the prompt brings the same answer with every tick.

Why a green base branch needs no fix PR (#240): someone else put it right, and the fix or the revert could undo what did. So the PR is not merged, nor a branch without a PR pushed. The cost: a person closes a PR.

Why no revert PR stands beside an open fix-forward PR (#240): they are two repairs of one fault, and the run keeps to one open PR for a red base branch. The cost: the base branch stays red until a person closes the fix-forward PR.

Why the cap of 3 counts the branches that the ledger's `Fix branch: … — fix-forward` lines name (#240): it holds for the run over all its sessions, and a resumed session remembers no cycle of the one before it.

Why the name is checked before the `Fix branch:` line (#240, review round 1): a resume takes the branch on that line for the run's own, and a person's branch can have the same name. `git branch -a` shows only what was fetched, so a found PR is the run's only when its head commit is in the branch here (round 2). Why the parked item gives two ways on (round 4): a rename frees a run from someone else's PR, but it would also free it from its own PR that a person had changed and closed.

Why the look at the base branch fetches it and waits for its newest run (#240, review round 1): the newest finished run can be red from before a person's fix whose run is still going, and the fix PR would then undo it. Why a validation that cannot run counts as passed there (round 2): section 6b never keeps a run open for it, and as red it let a revert go over a person's good fix. Not after a failed validation, though: with CI green all along, a check that cannot run shows nothing, and the needed fix would be dropped. Which of the two it was is read from the `Still red:` lines (round 4); read from the host's run of the last merge (round 3), a validation that failed one merge earlier was passed over. Why a person's revert of the run's merge is no Done (round 3): the base branch is green because the change is gone. The `Reverted:` line makes that news once, so that the next tick is quiet (round 4).

Why the permission for a rerun comes from the base branch only (#240): the text named no copy for `Rerun a transient deploy failure on:`, so a line that stood only in the checkout, not committed, could allow a second deploy. It is read again after each wait: someone can take it back in those minutes (round 2). When the base branch's config cannot be read, nothing is rerun. A `## Never do` line only restricts, so one in the checkout's config counts too, and so does an environment that only the checkout's `Merge deploys to:` names: it only asks for more permission (review round 1).

Why an override line about reruns counts from both copies (#245): an override file only restricts, and the step read the checkout's files alone, so a line that `<base>` had just gained was passed over and a failure that it forbids to rerun was rerun. The PR's copy is not read: the PR is merged by then.

Why a rewritten branch of the run's own fix PR gets a rebase and an added commit a merge (#245): the item gave a merge for both, and in a scratch repository that merge brought back the file of the commit that had been taken off, while `git rebase --rebase-merges --onto` left it off and kept the added commit. The run picks the command, since its own checkout has the log that tells the two apart. Why its SHA is given in the chat only: a commit can be taken off because it holds a secret.

Why a revert by someone else has a section of its own and is looked for first (#245): the look stood behind the validation, which fails when the change is gone. That read as "still red", so an approved fix PR could be merged on top of the revert. Why it runs right before the fix PR's merge command too: the PR can wait long for a review, and the look at its start is old by then. Why a commit on a `Fix merge:` line does not count: the run's own revert names the merge in the same words. Limit: a revert whose message names neither the commit, the PR nor its title is not seen.

Why the `Reverted:` line alone does not end the close-out (#245): it is written first, so a run that was cut off right after it had told nobody. The `Waiting: handoff` line below it is what shows that the close-out has run; a queued run writes none, and there the pending question does, which the queue's summary lists. The question comes after the status, so its line shows that both are done. A revert gets no comment of its own: the closing comment tells it, and a cut-off between two comments would have to be told apart.

Why a `Still red:` line names what failed, and brings a resumed run here without a `Fix branch:` line (#245): after a cut-off before that line, section 6b ran alone, could not run, and let the run end as Done. With the failed scenario named, another one that cannot run does not hold up a run whose failure was put right. Why a `Validated:` line: a later session cannot see that a validation passed, and an old `Still red:` line would then turn a run that was right into a red one.
