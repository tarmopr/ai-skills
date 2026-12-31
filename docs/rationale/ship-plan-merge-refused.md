# ship-plan merge-refused.md: rationale

Reasons moved here from ship-plan-phase-merge.md with the rules (#187). Read when changing a rule, not when running the skill. "Step <n>" is a step of phase-merge.md.

Why a refused merge (step 5) rewrites the first line to `Phase: 5 awaiting merge` before its batch: the batch now hands off and stops (#63), and a fresh session resuming at `Phase: 5` re-entered section 5 at step 1 and retried the merge step 5 forbids.

Why only for the code PR: step 3 sets that phase "For the code PR" only, and its resume handler treats the merge as the code PR's (the merged comment, Slack's *Mark merged*), so a refused lessons PR would post them again and phase-close.md would keep the lessons parked; a fix-forward or revert PR keeps its route from before (#63 review), and a lessons PR's is below.

Why a permission refusal's `Lesson:` and `allowed-tools` line come before the batch: asking the batch (section 3, step 5) now hands off and stops, so text after it was never reached and the saved batch lacked the line the user needs to add (#63, PR review).

Why step 5 reads the PR's state before it calls a merge refused (#131): `gh pr merge` merges first and only then switches the checkout and deletes the branches, so an error in that clean-up fails the command for a PR that is merged, and a run that believed the exit code skipped its base-branch run. A state that cannot be read counts as refused, since no other command is safe to repeat, but a lessons PR's line says `state not read`: `merge refused` would keep that PR out of every later lessons PR and stop a resume from merging it, over one failed read. A passing failure (a network error, a 5xx) is not a refusal: with the PR read as open, one more try is safe, and without it a run waited for a person over a dropped connection.

Why a lessons PR's refusal does not ask mid-run (#131): the code is merged and the rest of the close-out does not depend on that PR, while asking the batch hands off and stops (#63). Its `Lessons: left open` line comes before the other lines of the refusal: it alone keeps a resume from running the refused merge again. Nothing else in the run waits for an answer about it either, so it is an item the user settles by merging the PR, as an open item of a withheld done status is.

Why a refusal can leave a hold open (#167): a hold used to end at any refused merge, but when the head moved, nobody had read what was pushed, so the warning ended on a text that still could hold the secret. Such a PR goes on as a held one, with no question in the batch, and a resume reads it anew.

Why a refusal has a ledger line of its own (#189): the first line shows a refused code PR only, and it says neither when the refusal came nor how often. A fix-forward or revert PR keeps the first line, so its resume ran the merge again. Why none for a moved head: there the moved head is itself the reason, and nobody has to decide anything. Why an open hold does not keep the line away: a held PR that read clean was refused at the same head, and with no line the next resume ran the merge again. Why the line and its question hold the error: after a cut-off nobody would know what to put right, and the question reaches the user through a runner, a queue or a comment that shows nothing else of the ledger.
