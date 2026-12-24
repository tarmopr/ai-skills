# ship-plan phase-merge.md: rationale

Incidents and reasons moved out of skills/ship-plan/phase-merge.md to keep it short. Read when changing a rule, not when running the skill.

## 4R. Review

What the section is for: most repos require an approval from someone other than the author, and reviewers, people or an AI reviewer, leave comments. Section 4R waits for them and has `verify-and-fix` handle every comment. Steps 1 and 2 run as soon as the PR opens so the review request and the AI review go out right away.

Why one `sleep 300` at a time, never one background loop over the whole window: the user sees nothing until the loop ends, and cannot ask for status meanwhile. A signal wait (#105) may be silent until the watched run ends, at most what is left of the 20 minutes, because the run's end is what the user waits for.

Why the hand-off makes no lessons branch: the checkout stays on the feature branch, so the ledger is found again on resume.

Why a resumed run with nothing new ends with one line and no comment, lessons or window: so a `/loop` does not pile up.

Why a fix that waits on a file holds the merge by the ledger's open waits and its last line, and each poll checks the files (#143): a waiting finding that is no PR comment has no reply and no grade the merge check reads, so the PR could merge without the fix, and no fetch would show that its file is free. The last `Done:` line alone is not enough: a call cut off between `Not fixing:` and `Done:` left an older `Done: … clean` as the last one.

Why a pending AI review first looks for a standing answer (#105): a repo's standing answer named the review's workflow run and said never a fixed sleep, but *Reading the logs* says to look before a question, a gate or a tool, not before a wait, so the run slept. The 20 minutes and `Review wait:` stay. Why that bullet says what follows once the 20 minutes are over: its end sent every still pending review to the next bullet, which is one more sleep.

## 5. Merge

Why the PR branch is fetched first: the user may already have updated it on the host.

Why a merge, never a rebase: a rebase needs a force-push.

Why never grep a file for `>>>>>>>`: a log or a doc can quote the markers in its prose. `git diff --name-only --diff-filter=U` and `git diff --cached --check` are the checks.

Why the "other copies of the same source" check runs again after merging the base: a PR that merged first may have brought its own copy.

Why reviewers are re-requested after the push: resolving a conflict can change the diff, and the push can dismiss an approval.

Why `Phase: 5 awaiting merge` ends with one line and no comment or lessons: so a `/loop` does not pile up.

Why `Commits:` is counted right before the merge: a squash merge folds the commits into one.

Why a refused merge (step 5) rewrites the first line to `Phase: 5 awaiting merge` before its batch: the batch now hands off and stops (#63), and a fresh session resuming at `Phase: 5` re-entered section 5 at step 1 and retried the merge step 5 forbids. Why only for the code PR: step 3 sets that phase "For the code PR" only, and its resume handler treats the merge as the code PR's (the merged comment, Slack's *Mark merged*), so a refused lessons PR would post them again and phase-close.md would keep the lessons parked; a fix-forward or revert PR keeps its route from before (#63 review), and a lessons PR's is below.

Why a permission refusal's `Lesson:` and `allowed-tools` line come before the batch: asking the batch (section 3, step 5) now hands off and stops, so text after it was never reached and the saved batch lacked the line the user needs to add (#63, PR review).

Why step 5 reads the PR's state before it calls a merge refused (#131): `gh pr merge` merges first and only then switches the checkout and deletes the branches, so an error in that clean-up fails the command for a PR that is merged, and a run that believed the exit code skipped its base-branch run. A state that cannot be read counts as refused, since no other command is safe to repeat, but a lessons PR's line says `state not read`: `merge refused` would keep that PR out of every later lessons PR and stop a resume from merging it, over one failed read. A passing failure (a network error, a 5xx) is not a refusal: with the PR read as open, one more try is safe, and without it a run waited for a person over a dropped connection.

Why a lessons PR's refusal does not ask mid-run (#131): the code is merged and the rest of the close-out does not depend on that PR, while asking the batch hands off and stops (#63). Its `Lessons: left open` line comes before the other lines of the refusal: it alone keeps a resume from running the refused merge again. Nothing else in the run waits for an answer about it either, so it is an item the user settles by merging the PR, as an open item of a withheld done status is.

Why a lessons PR gets no "Merged" comment, no Slack mark and its own SHA line: the comment, the mark and the first line's `merge:` are the code PR's.

Why hidden files are checked before a merge: with `assume-unchanged`, `git merge` of a file the person and the other side both changed stops with "Aborting" and still drops the person's line. That happens when the branches have diverged; in a fast-forward the merge aborts and the line stays. With `skip-worktree` it is refused and the line stays.

Why step 4 reads the PR's title and description before each merge command, and step 3 before it asks for a hand merge (#161): a person can edit either after the PR opens, and GitHub's merge settings can take both into the base branch's history, which a run never rewrites. Why a hold, not a subject and body the run writes: the secret still has to be revoked by a person, and the hold needs no second form of the merge command. Why no answer lifts it: a false alarm is settled by editing the text or merging by hand, both a person's own act. Why a posted comment and a lessons PR's `left open` why say only that the merge is held: others read them while the secret may not be revoked yet. Why a held fix-forward, revert or lessons PR is merged by hand: `Phase: 5 awaiting merge` is the code PR's, so `/ship-plan <run>` brings no resume back to the others' merge for sure. Why an open hold authorizes nothing: the base branch can gain a `Merge deploys to:` or the branch fall behind while a person edits the text, so a resume checks everything again, and an answer counts only in the resume that brings it, for good once the PR was held: tied to the open hold, the old answer came back one resume after the release, or through section 4R (three review rounds of #161). Why `Merge released:` comes only after the merge command (the reads of step 3 and section 8 come with no merge command, so a clean one writes it at once): written before it, a cut-off or a second failed read left a PR that no reader saw as held. Why the hand-merge read writes the same lines: the queue's and the runner's summaries are built from ledgers.

Why step 4 reads the commit messages too, whatever the repo's squash setting (#165): the setting can change, and a hand merge can use another method. Why a hold, and no squash message of the run's own: the secret still has to be revoked by a person, a merge commit brings the commits themselves, and a run never rewrites a pushed commit. Why the PR's state comes first: an approver can merge the PR during the review wait, the host then deletes the branch, and the failed fetch held a PR that was merged already (review round 1 of #165). Why both fetches come before the log: a stale `origin/<branch>` still shows the commits a rewrite replaced. Why `perhaps on <base>` for a PR merged while held: the person may have left the secret out of the message they wrote, and a run cut off after its own clean merge looks the same. Why an answer inside a `/loop` prompt never counts after a hold, not even on the first tick: each tick brings the same prompt back, and this way there is no state to keep.

Why the merge names the commit read (#167): a commit pushed between the read and the merge command was merged unread when no required check stopped it. Only GitHub can say which commit to merge: `az repos pr update` has no option for it, and the CLI completes the PR's last source commit. A moved head is a refusal and not a retry: someone else pushed, as for a lessons push. Why a PR the run did not merge is still read (#167): an approver can merge it during the review wait, and then no report asked to revoke a secret in its text. The log from `<merge sha>^1` to the PR's head lists the merge's own message and the PR's commits for squash, merge and rebase alike. Why a closed PR gets no hold (#167): there is nothing to merge, and `text not read` hid that it was closed. Why a queued run asks again (#167): it ends with one line and asks nothing, so after a released hold its old answer was dropped and no question stood for a new one. Why a refusal can leave a hold open (#167): a hold used to end at any refused merge, but when the head moved, nobody had read what was pushed, so the warning ended on a text that still could hold the secret. Such a PR goes on as a held one, with no question in the batch, and a resume reads it anew. Why the state is read at each poll and on every entry of section 5 (#167): a PR that a person merged unapproved or closed during the review wait read as "rules not met", so the run waited out its window, asked for an approval and reported neither. Why commits a merge left out get a ledger line (#167): a person can merge while the run commits a review fix, and the close-out, often another session, then said Done with the fix only on a local branch. Why a reopened PR goes back to section 4R (#167): a first merge reaches section 5 only once the review rules are met, and its checks, reviews and deploys can have changed while it was closed, and an answer to "merge it" would have named none of them.
