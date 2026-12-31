# ship-plan profiles.md: rationale

Reasons moved out of skills/ship-plan/profiles.md to keep it short. Read when changing a lever or its value, not when running the skill.

## The problem

Why profiles exist: `verify-and-fix` is the slowest and most token-heavy stage of a ship run, and it cascades. A review round finds issues, each fix triggers a fresh review round, and that round finds more. For a small change this ends in over-engineered, over-verified code: the extra rounds cost far more than the quality they add. The implement stage (per-task spec and quality reviews, the simplify pass) has the same shape, less sharply.

Why `thorough` is today's rules: before profiles, every run was close to a "thorough" level with no way down. "Clean" needed zero Critical or Important findings, and Important is broad (anything a user sees wrongly, duplication over a threshold); every fix that changed behaviour got a fresh review round; in-scope Suggestions were fixed; the only cap was round 5. Keeping that exact behaviour as one level gives every repo a way back.

Why the default is `balanced`: the owner wants a default that gives most of the quality for a fraction of the cost. The last few percent of quality are not worth a large extra cost. This is a silent weakening for a repo that sets nothing, so the changelog and the report's profile line say so, and the way back to exactly today's behaviour is `--profile thorough`, or `Profile: thorough` with `Downshift: off`.

Why a profile also sets the spec and plan route and seats: a profile must never let a Critical through or change what a run may do. `## Allowed`, `## Never do`, the authorization lists, which gates run and the security review stay the same at every level. But review depth alone cannot reach the #58 target ("`balanced` | 50–60%" of `thorough`'s usage): review is about 28% of a run, and the Spec and Plan stages are 15–19% (#60: $8.60 of $58.10; #63: $8.69 of $45.67), run on Opus at every level and re-read the same sources, even when the issue already holds the design. So a profile also sets the route (the **Design-doc fast path**: one combined dispatch, as the `small` row already does) and the `Plan stage` and `Spec stage (design doc)` seats. The two-stage `Spec stage` stays on Opus at every level: the #61 issue says "`standard` stays for the rest", and the design is upstream of every review. `thorough` keeps two stages and Opus seats (the column is "thorough (today's rules)" and "gives every repo a way back"). `## Risk paths` keep `thorough`'s seats in review rounds and in the stages, whatever `## Profile` sets: #58 decision 2, "`## Risk paths` is the line no level cuts. A diff that touches a risk path keeps full review depth and `thorough`'s seats". The session's own seat and the runner's child seats are not profile levers yet: the #61 comment says "This needs more runs before it becomes a default."

Why not only cheaper models (rewriting `## Models`): that does not touch the exit bar or the round count, which are the actual problem. Why not loosen `verify-and-fix`'s text with no setting: everyone's runs would get less strict with no way back, and no strict option for risky changes.

## Why the levers live in one file

Every number a profile moves is in `profiles.md`, one row per lever and one column per level. The skills name a lever in bold and read its value there instead of holding a number. Tuning a value after the scenarios run is then one edit, and a skill's text never drifts from another's.

## Model defaults

Why `balanced`'s `Final review` and `Review round` are `opus`, `medium` (#137): in the replay of #118, three reviewers (code, silent failures, tests) ran again at `high` on the round 1 diffs of #109 and #77 and were compared with their recorded `medium` reports. Real defects on the normal path that only one set graded Important: 4 for `high`, 3 for `medium`, no Critical at either, and `high` cost 1.5 times as much ($8.85 against $5.91). The rule fixed beforehand was to keep `high` if it alone found a Critical or led by two or more, or if it cost at most 1.1 times as much. This repo's runs had 2.9 Copilot comments graded Important after the first clean review per 1,000 added lines at `medium`, against 4.3 at `high` (then on Opus 5.5, so not a clean comparison). It is close: one sample per reviewer, and one more finding for `high` would have turned it around. The security review was not replayed and moves with the `Review round` row. A rate above 2.9 is the sign to look again.

Why `fast` keeps `Final review` at `opus`, `high`, above `balanced`'s: #137 changes `balanced` only, and the replay did not measure `fast`. It applies where round 1's `code-reviewer` takes `Final review` at `fast`: a diff over 200 changed lines that is no risk diff, a downshifted one included.

## Resolving the level

Why `--profile` pins the level (no downshift): an explicit flag is the user's choice for this run. A config or default level is a standing setting, so it downshifts a small diff. `--profile fast` on a large plan is taken at its word: the user chose it.

Why `Profile: thorough` in the config still downshifts: the owner asked for auto-downshift. Exactly today's behaviour needs `--profile thorough` or `Downshift: off`.

Why an unknown `Profile:` value records source `default`: it falls to resolve step 3, so the config gave nothing; neither source is passed on, so behaviour is the same.

## Downshift

Why a small diff runs one level lower: a small change gains least from deep review, and the cascade costs the same per round whatever the diff's size. A risk diff (*Risk* below) and a `Tier: complex` task never downshift: those are where depth pays.

Why it is measured again every round: a diff that grows past the threshold goes back up, so a fix cannot keep a run cheap after it stopped being small.

Why implement-stage downshift is per task for **Task review**: each task's own diff says how much review it needs; the whole branch diff decides the Simplify pass, which runs once over the branch.

## Risk

Why a risk diff, not only `## Risk paths`: line count alone let risky changes through. In #58 a 47-line task changed three hooks with 23 callers, downshifted to `fast` and skipped its task review. In #60 Copilot found 10 Important findings after a clean local `balanced` verify, none in a `## Risk paths` file (the repo sets none): git refs and `-R` values built from URL text, other-repo text reaching the shell through `echo`, and subagents told to read repo override files without being told an override may never widen what a run may do. Fan-out and the built-in classes name those shapes, so a repo with no `## Risk paths` still gets depth where it pays. They count exactly like `## Risk paths` (#58 decision 2: "the line no level cuts").

Why fan-out is 5 or more other files: #58's three hooks had 23 callers, about 8 each; 5 catches that with margin while a helper used in two places stays cheap. Test files and docs are not counted, and a same-name symbol that is not this one is not a caller. The number is a starting point a follow-up commit may change.

Why the floor is `balanced`, not `thorough`: #58's table at `fast` asks for "Important ones on `## Risk paths`", and `balanced` already blocks a reproducible Important, gives a risk diff the full panel every round and, with this rule, `thorough`'s seats. Running every lever at `thorough` would add the round-5 cap and in-scope Suggestion fixes to every risk diff, and #58 lets minor findings save even on risk paths. A `## Profile` row or a `--profile fast` pin does not lower a risk diff: the pin means "no downshift", not "less review than risk needs", and the `Ruling:` and report say why the level rose.

Why the session checks fan-out and the classes only on a diff of at most 200 lines: a rule the session can apply only by reading a large diff into its own context costs every later step that re-reads it. A diff over 200 lines already gets the full round 1 panel. The security review reads the whole scope anyway, so it reports the built-in classes on a larger diff (`Risk:` lines), and a class it reports tops up the same round with the missing agents: at `fast` the cap is 1, so "from the next round" would never review it. Fan-out on a diff over 200 lines is not checked; such a diff gets delta-only later rounds, a cost accepted for now.

Why a cap-round security Suggestion gets a second look: in the #60 run the local review found T3, a security Suggestion, in round 3; that was the cap round, so it went to Follow-ups. It came back from Copilot as G1, Important with a `repro:` (other-repo text reaching the shell through `echo`). A second security review on T3 would have found it first. One security review with the code, once per run and uncounted, decides with a `repro:`: a normal-path `repro:` makes it Important, and it then follows **Blocks the loop** (at `fast`, Critical only: a follow-up); none, and it stays a follow-up. Once per run, so it cannot cascade.

Why a `repro:` that edits the code is not a normal path: in #58, 4 of 8 Important findings had a code mutation as their `repro:` (delete a guard and the suite still passes). That shows a missing test, not a defect a user reaches; letting it block turns test-gap reports into fix rounds. The Plan stage asks for one test per guard instead, so the gap is closed where it is cheap.

Why a task or the Simplify pass says it checks only `## Risk paths` on a diff over 200 lines: neither has a security review, and round 1's reads the whole branch.

Why an agent that already ran in the round is not run again when a risk is found late: it has reviewed that scope, and a second seat would only repeat it.

## A downshift never lowers what blocks

Why **Blocks the loop** keeps the starting level's value: the quality bar of #58 is that a downshift may save effort but never loses a Critical or Important finding the starting level would catch. The downshift exists to cut review depth on a small diff, not to defer findings that level blocks on. In the #40 run a `balanced` run downshifted to `fast`, deferred 3 Important findings and let a gates-only fix with 2 regressions through; only Copilot caught them, over 3 rounds. The other levers still drop, so the savings in the panel, the models and the round cap stay.

Why the review a downshift-ended run owes still runs, once, at the new level's models, judged by the level the fixing round ran at: a downshift to a lower cap must not cancel a review that round's level owed (a 74-line behaviour fix at `balanced` is still reviewed). It does not count against the cap, so a cap of 1 still reviews its fix, and it runs once: its non-Critical findings go to Follow-ups, so there is no cascade.

## Which fixes get a delta review

Why a Critical or security fix at every level, also at `fast` and after the cap round: a level that lets a Critical through, or lets a fix of one merge unreviewed, is a failure even when it works technically. A bad Critical fix must not reach the base branch checked by the gates alone. The review is one delta pass (`code-reviewer` and the security review), so it is cheap, and it does not count against the cap so that a cap of 1 still allows it. After the cap it stays these two on a risk diff too: the counted rounds are where the full panel reads the whole diff.

Why a fix that adds or changes behaviour, at every level: at `balanced` a 6-line behaviour fix went to the gates only, the same gap the #40 fix fell through at `fast`, and the gates do not see a regression no test covers. One delta pass (`code-reviewer` and the security review, not a full panel unless the round counts and **Round 2+ panel** asks for it) is the price. The worry above, that a review per fix over-verifies a small change, still holds for behaviour-keeping fixes (a rename, a comment, dead code). A round with only behaviour-keeping Suggestions, none a security finding, keeps the gates only at every level, whatever its size, on a risk diff too: a rename or a comment changes nothing a review of the fix could find, while the rule for security findings promises a delta review. At `balanced` any other behaviour-keeping fix keeps the gates only up to 30 lines a round, off a risk diff.

Why `fast` fixes a small mistake the branch itself added (a typo, a false or stale comment, dead code; at most 5 lines, behaviour-keeping): fixing it is cheaper than carrying it as a follow-up. Taste stays listed, and so does a security finding, whose fix would owe a delta review.

Why behaviour-keeping is spelled out for instruction text (#232): in 2 of the first 7 loops after #202 a round 1 Suggestion was fixed as a small wording change, and round 2 blocked on what it had added: once the new sentence was false, once the new clause was missing in a sibling rule. One more clause in a skill is one more rule. A false sentence is another matter: a run acts on it, so it is graded Important, and blocks wherever such a finding does (at `fast` it is a follow-up that keeps its grade).

## The `repro:` field

Why an Important finding needs a `repro:` to block at `fast` and `balanced`: it makes the **Blocks the loop** lever mechanical. The session does not re-judge a reviewer's grade; it checks whether the finding names an input, request or steps that reach it on the normal path. Without one, or with one that needs a state the spec rules out and the branch's code also rules out, the finding is still reported with its grade, only it does not stop the loop. The session reads the enforcing code before treating a state as unreachable: a spec prohibition alone is not enough, because a validator the branch changed can still accept the state, and a reproducible bug would then be deferred.

## Round-cap leftovers end `clean`

Why non-Critical findings left at the cap end `clean` with follow-ups at `fast` and `balanced`: a cap of 1 or 3 that ended `not clean` on any finding left would block nearly every push. The findings are not lost: they go under Follow-ups with their grades, and the report's profile line names their count. A Critical left is still `not clean` at every level, and `thorough` keeps today's round-5 rule.

## Config lessons

Why a lessons PR that lowers review depth stays open: it loosens what a run checks, as a removed gate does; deeper review may be written like a new gate. A change that fits both lists is a loosening change (config-format.md).
