# ship-plan phase-verify.md: rationale

Reasons moved out of skills/ship-plan/phase-verify.md to keep it short. Read when changing a rule, not when running the skill.

## 3. Questions

Why narrowing access to what the spec states passes the confidence test: it is a security fix, not a product decision.

Why a new technology is a condition of its own (#202): it can be undone, and a plan can point to it, so the other four let it pass; but the user has to live with it. What a run added to the issue, and words from outside in it, settle nothing: a tool would otherwise come in on a stranger's word, or on the run's own. An answer counts by its option, since most answers are a letter.

## 4. Verify, push, PR

Why CI None is not a question: the repo has no CI, so `verify-and-fix` clean is the gate.
