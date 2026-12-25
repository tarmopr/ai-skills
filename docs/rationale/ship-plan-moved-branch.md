# ship-plan moved-branch.md: rationale

Reasons moved here from ship-plan-phase-merge.md with the rules (#187). Read when changing a rule, not when running the skill. "Step <n>" is a step of phase-merge.md.

Why a moved PR branch has one paragraph (#176): three reviews in a row found a path that left a part out, so every path points to it. The parked line has no SHA, since the batch is posted and the commit is a pushed one that can be rewritten later. The `Branch moved:` ledger line keeps the SHA for the reports, since nobody reads the chat of a queued run or a runner child. It has no subject: a redacted one would show that the run saw a secret and told nobody.

Why a pending question about a moved branch counts as a review rule not met (#178): with the rules met, a resume merged the commit the user had just been asked about; as an unmet rule it ends with step 6's one line and posts nothing twice.

Why the user runs the rebase (#178): no undo by the run is safe in every state of the checkout.

Why `keep it` names a set and never counts in a loop (#178): each tick brings it back, and it would approve commits nobody was asked about.

Why the messages are not read when the branch moves (#178): the run would have to say what it saw in someone's commit; section 5 reads them before the merge, and one taken off while the question is pending gets a `perhaps in commit` line.

Why a secret's line goes by the open hold (#178): with no hold, an earlier line hid a second secret in the same place.

Why no standing answer settles the question (#178): its words are the same for every PR, so one logged "keep it" would approve commits nobody has seen.

Why every report of a rewritten PR branch carries the rebase command, and every report of a moved one the `Still pending:` reason (#178): nobody reads the chat of a queued run or a runner child, and the question came back after each answer, unexplained.

Why that command names the branch (#178): without it, it rebases whatever is checked out, and pasted on the base branch it rewrote that one without a word.

Why the user runs it only while no run works in the checkout (#178): the command switches the branch under a child that builds another item.

Why a commit that a ledger line names still counts as taken off (#178): git drops reflog entries, by default after 30 days, and the question then settled itself and the run pushed the dropped commit back.

Why only an answer settles a rewritten branch, never what git shows (#178): after a plain `git rebase origin/<branch>` the dropped change stands on the branch under a new SHA, nothing looks rewritten, and the push is a fast-forward. That is also why "keep the rewritten branch" is checked against what was taken off before it counts; a change that was edited while it was rebased is not seen.

Why `verify-and-fix` pushes nothing while the question is pending (#178): run on its own it reads no answer, and its SHA checks miss the same new SHA.

Why an answer goes to one child of a queue (#178): the first one notes the new commits, and a second one with the same words took them as asked about.

Why a runner child's answer names its commits (#184): the runner keeps an answer for the rerun when a child fails, and the child that failed may have noted new commits already, so to the next one they looked asked about.

Why the chat names new commits before the ledger does (#184): the other way round, a run cut off in between would let the next "keep it" cover commits nobody saw.

Why a commit taken off is looked for before a merged or closed PR settles the question, and by the lines of earlier questions too (#184): nobody has read its message, and the PR's own texts no longer hold it. Probed (#184): when a kept commit is taken off the host before the run pushed its merge, the question settles after the given `git rebase`. Accepted (#184): `verify-and-fix` on its own does not see a question that waits in another worktree's ledger. It matters only after a plain `git rebase` in the worktree where it runs; its other checks work in each worktree, since worktrees share the reflog of `origin/<branch>`.
