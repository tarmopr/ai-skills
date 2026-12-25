# ship-plan awaiting-merge.md: rationale

Reasons moved here from ship-plan-phase-merge.md with the rules (#187). Read when changing a rule, not when running the skill. "Step <n>" is a step of phase-merge.md.

Why `Phase: 5 awaiting merge` ends with one line and no comment or lessons: so a `/loop` does not pile up.

Why an open hold authorizes nothing: the base branch can gain a `Merge deploys to:` or the branch fall behind while a person edits the text, so a resume checks everything again, and an answer counts only in the resume that brings it, for good once the PR was held: tied to the open hold, the old answer came back one resume after the release, or through section 4R (three review rounds of #161).

Why the hand-merge read writes the same lines: the queue's and the runner's summaries are built from ledgers.

Why an answer inside a `/loop` prompt never counts after a hold, not even on the first tick: each tick brings the same prompt back, and this way there is no state to keep.

Why a queued run asks again (#167): it ends with one line and asks nothing, so after a released hold its old answer was dropped and no question stood for a new one.
