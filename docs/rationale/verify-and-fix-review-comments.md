# verify-and-fix review-comments.md: rationale

Incidents and reasons moved out of skills/verify-and-fix/review-comments.md to keep it short. Read when changing a rule, not when running the skill.

Why each item is read at `HEAD`: an outdated thread may already be fixed.

Why a bot is never re-requested: a ruleset that wants it re-reviews on push by itself.

Why `--comments` mode reviews only the fix commits: reviewers already saw the rest of the branch.

Why a comment that waits on a file takes the grade "Needs the user" (#143): that grade already holds the merge and leads to a hand-off.

Why it is answered at once: an unanswered item stays new and would use up ship-plan's 5 review rounds, one per poll.

Why a bot's thread on it stays open: resolving it would hide an open defect.

Why its reply names no file: the PR may be public.

Why `waits on <file>` is a form of its own: with `needs a decision`, a comment that turned into a product question would be new at every poll.

Why the host files name the same exception: a run at *Resolve a bot's thread* reads that line, and "a reply of any kind" alone would resolve the waiting thread.

Why a commit that settles it is pushed before the reply: the reply ends the hold on the merge, and the PR could be merged without the commit.

Why the waiting reply does not wait for a push: its fix has nothing to push, so a run that replies only after a push never sends it.

## Review reply

Why a promised change names a place grepped first: a reply once promised a README line the README already had, and the correction took a second comment and an edit of the Done comment.
