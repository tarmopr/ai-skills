# ship-plan held-merge.md: rationale

Reasons moved here from ship-plan-phase-merge.md with the rules (#187). Read when changing a rule, not when running the skill. "Step <n>" is a step of phase-merge.md.

Why a hold, not a subject and body the run writes: the secret still has to be revoked by a person, and the hold needs no second form of the merge command.

Why no answer lifts it: a false alarm is settled by editing the text or merging by hand, both a person's own act.

Why a posted comment and a lessons PR's `left open` why say only that the merge is held: others read them while the secret may not be revoked yet.

Why a held fix-forward, revert or lessons PR is merged by hand: `Phase: 5 awaiting merge` is the code PR's, so `/ship-plan <run>` brings no resume back to the others' merge for sure.

Why `Merge released:` comes only after the merge command (the reads of step 3 and section 8 come with no merge command, so a clean one writes it at once): written before it, a cut-off or a second failed read left a PR that no reader saw as held.

Why a hold, and no squash message of the run's own: the secret still has to be revoked by a person, a merge commit brings the commits themselves, and a run never rewrites a pushed commit.

Why `perhaps on <base>` for a PR merged while held: the person may have left the secret out of the message they wrote, and a run cut off after its own clean merge looks the same.

Why a PR the run did not merge is still read (#167): an approver can merge it during the review wait, and then no report asked to revoke a secret in its text. The log from `<merge sha>^1` to the PR's head lists the merge's own message and the PR's commits for squash, merge and rebase alike.

Why a closed PR gets no hold (#167): there is nothing to merge, and `text not read` hid that it was closed.

Why commits a merge left out get a ledger line (#167): a person can merge while the run commits a review fix, and the close-out, often another session, then said Done with the fix only on a local branch. Two logs, because each alone lists too much: without the `--cherry-pick` log, commits rebased on the host count as missing; with `--not origin/<base>` in it, a merge commit takes the PR's side out of the comparison and they count again, so it has `<merge sha>^1`; and that log alone still lists a commit that landed later. No posted text gives a SHA of them: the host still serves an old copy by its SHA, and its message can hold the secret.

Why a reopened PR goes back to section 4R (#167): a first merge reaches section 5 only once the review rules are met, and its checks, reviews and deploys can have changed while it was closed, and an answer to "merge it" would have named none of them.

Why the secret lines stand above the hold's, in one write (#176): when they were written after `Merge held:`, a run could be cut off between the two. If a person then edited the text, the resume released the hold and nothing said to revoke. A single write rarely splits; one that does leaves at worst only some of the secret lines and no hold. The next read before a merge then writes what is missing if the secret is still there; if it is gone, only the lines that were written ask to revoke it. A PR that a person merges before that read is read with its merge message. Cost: a summary built from such a ledger does not say that the PR is held, and can ask to remove a secret that is already gone.

Why a PR merged unread or while held also has its own texts checked (#176): a squash message need not hold what the title or description held, so a look at the base branch alone can miss a live key.

Why a secret's line goes by the open hold (#178): with no hold, an earlier line hid a second secret in the same place.
