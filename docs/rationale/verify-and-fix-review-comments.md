# verify-and-fix review-comments.md: rationale

Incidents and reasons moved out of skills/verify-and-fix/review-comments.md to keep it short. Read when changing a rule, not when running the skill.

Why each item is read at `HEAD`: an outdated thread may already be fixed.

Why a bot is never re-requested: a ruleset that wants it re-reviews on push by itself.

Why `--comments` mode reviews only the fix commits: reviewers already saw the rest of the branch.

Why a comment that waits on a file takes the grade "Needs the user" (#143): that grade already holds the merge and leads to a hand-off. A Suggestion that is not an approver's own request keeps its grade: it holds nothing.

Why it is answered at once, before any push: the reply writes the `Replied: … waits on <file>` line, and that line is what makes the comment "new again" in the comment fetch. Its fix has nothing to push, so a run that replies only after a push would never send it.

Why a bot's thread on it stays open: resolving it would hide an open defect.

Why its reply names no file: the PR may be public.

Why `waits on <file>` is a form of its own: with `needs a decision`, a comment that turned into a product question would be new at every poll.

Why the host files name the same exception: a run at *Resolve a bot's thread* reads that line, and "a reply of any kind" alone would resolve the waiting thread.

Why a commit that settles it is pushed before the reply: the new `Review:` line ends the hold on the merge, and without the push the PR could then merge without the commit.

Why a comment taken up again gets a new `Review:` line: the last one counts, so without it a settled comment stays graded "needs the user" and holds the merge.

Why a new comment in a waiting thread takes over the wait: it has a key of its own, so both keys would hold the merge, and both would be answered once the file is free. Only a comment that is not yours: the run posts under the user's login, so its own "Waits on a file" reply would else close the wait.

Why `--comments` applies *Risk* and every **Re-review of fixes** trigger: naming only *Downshift* and "a fix changes behaviour" read as the whole list.

Why a cut-off call's list names an unreviewed fix and an unresolved bot thread: neither shows as a comment without a reply, so no later call would take them up.

Why a moved PR branch ends with `Stopped:` (#178): after `Done:` the next call takes up nothing, so the replies and the push still owed were lost once the user had answered.

Why neither side is picked in a conflict in the merge rules (#240): the old text said "resolve any conflict", and so also one in the lines that authorize or forbid a merge. Taking one side there could drop a rule that a person had just added, and ship-plan would then merge by what is left. Its section 5, step 2 already had the exception, "the run never picks a side of those lines"; this skill meets the same conflict when it takes in an "Update branch". The abort is safe here, unlike that of an open merge found on arrival: the call began this merge itself, a moment before. A conflict anywhere else in the config, such as in the gate table, is resolved as before.

## Review reply

Why a promised change names a place grepped first: a reply once promised a README line the README already had, and the correction took a second comment and an edit of the Done comment.

Why no reply, PR body or review-round comment gives a SHA of the branch (#176): a commit can be rewritten later to take a secret out, and the host still serves the old copy under its SHA. A reader finds a fix in the PR's commit list. The host's own pointers (that list, a force-push event) stay: that is why the reports say to revoke.
