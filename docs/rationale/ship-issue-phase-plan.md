# ship-issue phase-plan.md: rationale

Reasons moved out of skills/ship-issue/phase-plan.md to keep it short. Read when changing a rule, not when running the skill.

## I4. Plan: the Plan stage

Why the plan is committed unless git ignores it: ship-plan's pre-flight parks a dirty tree it did not make.

## I5. Tracker

Why the local plan file is authoritative: the tracker's conversion of markdown can reflow lists, code and links.

Why a failed I5 call is parked and I6 tries it once more: the runner's plan child ends at `Phase: I6` after I5 and its `implement` child starts at I6, so a failed write was never tried again. ship-plan appends a missing `## Plan` itself, so what stayed lost was `## Done when`, the `Full plan:` line and I5's comment (#77). The plan child is not held at I5: that would block the run on a tracker outage, which ship-plan is told to survive. A retry that works leaves the `Parked:` line out of the plan, or ship-plan would ask about it. The retry reads the issue first: a write that failed halfway, or a retry that was cut off, may have landed (PR review). Cost: one failed call more.
