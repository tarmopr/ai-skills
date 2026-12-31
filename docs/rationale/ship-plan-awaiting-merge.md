# ship-plan awaiting-merge.md: rationale

Reasons moved here from ship-plan-phase-merge.md with the rules (#187). Read when changing a rule, not when running the skill. "Step <n>" is a step of phase-merge.md.

Why `Phase: 5 awaiting merge` ends with one line and no comment or lessons: so a `/loop` does not pile up.

Why an open hold authorizes nothing: the base branch can gain a `Merge deploys to:` or the branch fall behind while a person edits the text, so a resume checks everything again, and an answer counts only in the resume that brings it, for good once the PR was held: tied to the open hold, the old answer came back one resume after the release, or through section 4R (three review rounds of #161).

Why the hand-merge read writes the same lines: the queue's and the runner's summaries are built from ledgers.

Why an answer inside a `/loop` prompt never counts after a hold, not even on the first tick: each tick brings the same prompt back, and this way there is no state to keep.

Why a queued run asks again (#167): it ends with one line and asks nothing, so after a released hold its old answer was dropped and no question stood for a new one.

Why an answer counts by where its line stands (#189): `Asked:` lines are rewritten in place and carry no time, so the answer that the refused merge ran on looked like a new one on each later resume. Below the last `Merge refused:` line it can only be newer. Why no `## Allowed` line does it: that line permits a deploy, and the refusal was about something else. Why a runner child wants the number: the runner gives a child's answers again when that child failed. Why an answer stands in only for the environments that it or its question names: the base branch can have gained one since. Why a pending question holds back an older answer: after an answer for `test` only, each resume went through steps 1 to 3 and asked for `demo` again. Why a question written just now is shown above the one line: that line alone leaves the user a question that they never saw. Why each later question carries the refusal's number: an answer to it is given to a runner child too, and counts there only with the number. Why a `## Never do` line makes a hand merge: the line that the batch would propose for `## Allowed` can be there already. Why no `## Allowed` line is proposed after a refusal: it would not let the run try again.
