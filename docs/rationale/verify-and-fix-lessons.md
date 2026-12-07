# verify-and-fix lessons.md: rationale

Incidents and reasons moved out of skills/verify-and-fix/lessons.md to keep it short. Read when changing a rule, not when running the skill.

Why a run on its own still writes `Lesson:` lines in its own ledger and hands them to the upkeep subagent: section 8's upkeep corrects a `failed` entry only from a `Lesson:`. Without one it deleted the entry, and the write gate then added the fix again at `1×`, losing its `Seen` count and putting it back on probation (#39).
