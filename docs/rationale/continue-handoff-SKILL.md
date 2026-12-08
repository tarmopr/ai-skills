# continue-handoff SKILL.md: rationale

Reasons moved out of skills/continue-handoff/SKILL.md to keep it short. Read when changing a rule, not when running the skill.

Why a ship run's handoff is marked pending again when the user has no answers yet: step 4 already marked it consumed, so no pending handoff would remain and the SessionStart hook would never offer the run again; the run itself cannot mark it, since `mark.mjs` is not in the ship skills' `allowed-tools` (#63 review).
