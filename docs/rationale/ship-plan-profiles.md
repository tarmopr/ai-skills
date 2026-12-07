# ship-plan profiles.md: rationale

Reasons moved out of skills/ship-plan/profiles.md to keep it short. Read when changing a lever or its value, not when running the skill.

## The problem

Why profiles exist: `verify-and-fix` is the slowest and most token-heavy stage of a ship run, and it cascades. A review round finds issues, each fix triggers a fresh review round, and that round finds more. For a small change this ends in over-engineered, over-verified code: the extra rounds cost far more than the quality they add. The implement stage (per-task spec and quality reviews, the simplify pass) has the same shape, less sharply.

Why `thorough` is today's rules: before profiles, every run was close to a "thorough" level with no way down. "Clean" needed zero Critical or Important findings, and Important is broad (anything a user sees wrongly, duplication over a threshold); every fix that changed behaviour got a fresh review round; in-scope Suggestions were fixed; the only cap was round 5. Keeping that exact behaviour as one level gives every repo a way back.

Why the default is `balanced`: the owner wants a default that gives most of the quality for a fraction of the cost. The last few percent of quality are not worth a large extra cost. This is a silent weakening for a repo that sets nothing, so the changelog and the report's profile line say so, and the way back to exactly today's behaviour is `--profile thorough`, or `Profile: thorough` with `Downshift: off`.

Why a profile only changes review depth: it must never let a Critical through or change what a run may do. `## Allowed`, `## Never do`, the authorization lists, which gates run and the security review stay the same at every level.

Why not only cheaper models (rewriting `## Models`): that does not touch the exit bar or the round count, which are the actual problem. Why not loosen `verify-and-fix`'s text with no setting: everyone's runs would get less strict with no way back, and no strict option for risky changes.

## Why the levers live in one file

Every number a profile moves is in `profiles.md`, one row per lever and one column per level. The skills name a lever in bold and read its value there instead of holding a number. Tuning a value after the scenarios run is then one edit, and a skill's text never drifts from another's.

## Resolving the level

Why `--profile` pins the level (no downshift): an explicit flag is the user's choice for this run. A config or default level is a standing setting, so it downshifts a small diff. `--profile fast` on a large plan is taken at its word: the user chose it.

Why `Profile: thorough` in the config still downshifts: the owner asked for auto-downshift. Exactly today's behaviour needs `--profile thorough` or `Downshift: off`.

Why an unknown `Profile:` value records source `default`: it falls to resolve step 3, so the config gave nothing; neither source is passed on, so behaviour is the same.

## Downshift

Why a small diff runs one level lower: a small change gains least from deep review, and the cascade costs the same per round whatever the diff's size. `## Risk paths` and a `Tier: complex` task never downshift: those are where depth pays.

Why it is measured again every round: a diff that grows past the threshold goes back up, so a fix cannot keep a run cheap after it stopped being small.

Why implement-stage downshift is per task for **Task review**: each task's own diff says how much review it needs; the whole branch diff decides the Simplify pass, which runs once over the branch.

## A Critical or security fix always gets a delta review

Why at every level, also at `fast` and after the cap round: a level that lets a Critical through, or lets a fix of one merge unreviewed, is a failure even when it works technically. A bad Critical fix must not reach the base branch checked by the gates alone. The review is one delta pass (`code-reviewer` and the security review), so it is cheap, and it does not count against the cap so that a cap of 1 still allows it.

## The `repro:` field

Why an Important finding needs a `repro:` to block at `fast` and `balanced`: it makes the **Blocks the loop** lever mechanical. The session does not re-judge a reviewer's grade; it checks whether the finding names an input, request or steps that reach it on the normal path. Without one, or with one that needs a state the spec rules out and the branch's code also rules out, the finding is still reported with its grade, only it does not stop the loop. The session reads the enforcing code before treating a state as unreachable: a spec prohibition alone is not enough, because a validator the branch changed can still accept the state, and a reproducible bug would then be deferred.

## Round-cap leftovers end `clean`

Why non-Critical findings left at the cap end `clean` with follow-ups at `fast` and `balanced`: a cap of 1 or 3 that ended `not clean` on any finding left would block nearly every push. The findings are not lost: they go under Follow-ups with their grades, and the report's profile line names their count. A Critical left is still `not clean` at every level, and `thorough` keeps today's round-5 rule.

## Config lessons

Why a lessons PR that lowers review depth stays open: it loosens what a run checks, as a removed gate does; deeper review may be written like a new gate. A change that fits both lists is a loosening change (config-format.md).
