# ship-plan phase-verify.md: rationale

Reasons moved out of skills/ship-plan/phase-verify.md to keep it short. Read when changing a rule, not when running the skill.

## 3. Questions

Why narrowing access to what the spec states passes the confidence test: it is a security fix, not a product decision.

Why a new technology is a condition of its own (#202): it can be undone, and a plan can point to it, so the other four let it pass; but the user has to live with it. Only the user's own yes settles it. A first version let the issue's text settle it and listed the texts that do not count; two review rounds each found a hole in that list, since nothing marks every text that a run or a stranger put into an issue. The price is one question in the batch when an issue names its tool. An answer counts by its option, since most answers are a letter; a refusal is settled too, so that a text that names the tool is not read as a yes.

## 4. Verify, push, PR

Why CI None is not a question: the repo has no CI, so `verify-and-fix` clean is the gate.
