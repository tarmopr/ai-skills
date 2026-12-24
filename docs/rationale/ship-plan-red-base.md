# ship-plan red-base.md: rationale

Reasons moved out of skills/ship-plan/red-base.md to keep it short. Read when changing a rule, not when running the skill.

Why a billing refusal is never rerun: a wait does not clear it, and a rerun spends an attempt.

Why a listed transient on a deploying base branch is never rerun: a rerun redeploys, and `## Allowed` never covers that.

Why each rerun is a separate command: so it matches the pre-approval.

Why the revert takes no `-m`: a squash merge is an ordinary commit.

Why the revert's message is replaced when the reverted one holds a secret: `git revert` quotes the subject, so the run would push the secret again in a commit of its own, and the revert PR, the way back to a green base branch, would be held for it (review round 1 of #165). `git revert --no-edit` stays because it refuses when something else is staged, so the amend takes nothing else along; it comes before any push. The ledger line is there because the run has just read a live secret on the base branch: a PR an approver merged before section 5 has no hold, so without the line no report would ask to revoke it (round 2). A message that cannot be read is replaced too: the revert would push it unseen.

Why a posted text about a revert says nothing of where a secret stands (#167): the value was never written, but "this commit holds a key" on a public issue points every reader at it before it is revoked. Why an unread message gets a `Secret on the host:` line, and a failing amend a parked question (#167): both were silent, and the second left the base branch red with no next step.
