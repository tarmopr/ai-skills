# Profiles: how deep a run goes

One setting, `fast`, `balanced` or `thorough`, sets how deep a ship run goes:
the route and seats of `ship-issue`'s spec and plan stages, and how deep the
implement stage and `verify-and-fix` review. Every number it moves is here. A
profile changes how much a run checks, never what a run may do. Skills name a
lever in bold, as **Review round cap**, and read its value here for the
effective level.

## Resolving the level

1. `--profile <fast|balanced|thorough>`, a whole word at the start or end of the skill's arguments, like `--session`. It **pins** the level: no downshift. A `--profile` followed by any other word is not a flag: the level resolves by steps 2–3, the word is never the base branch, a plan path or answers, nothing is passed on, and the report names it.
2. Else `Profile:` in `## Repo` of `.claude/ship-plan.md` ([config-format.md](config-format.md)).
3. Else `balanced`.

- An unknown `Profile:` value is `balanced`, recorded with source `default` (step 3), and the report names it.
- Nested ship skills pass the flag along as they pass `--session`: `ship-queue` to `ship-issue` to `ship-plan` to `verify-and-fix`. The runner's `start` takes `--profile <p>` and adds it to every child's arguments; it does not keep it, so a rerun repeats it.
- A repo override file may name a stricter profile; that counts as the config's `Profile:`.
- The config's `## Profile` lever rows replace that lever's value at every level, downshifted ones included (on a risk diff, not a row naming a level below `balanced`: *Risk*).
- The ledger records it once at setup: `Profile: <level> (<flag|config|default>), downshift <on|off>`.
- `ship-issue` resolves the level the same way for its stages (steps 1–3, no downshift: there is no diff yet). It writes no `Profile:` line for it: its ledger's `Profile:` line is the flag's.

## Downshift

Applies only to review and the implement stage, never to `ship-issue`'s
stages, and only when the level did not come from `--profile`, `## Profile`
`Downshift:` is not `off`, and `Downshift lines:` (default 50) is not `0`.
A `Downshift:` other than `on` or `off`, or a `Downshift lines:` that is not a
whole number, is unknown: its default applies, and the report names it.

**The rule.** A diff is small when it has at most `Downshift lines:` lines
inserted plus deleted outside test files and docs (a comment-only hunk counts
zero) and is not a risk diff (*Risk*). A small diff runs **one level
lower**: `thorough` becomes `balanced`, `balanced` becomes `fast`, `fast` stays
`fast`.

A downshift never lowers **Blocks the loop**: it keeps the value of the
level the ledger's `Profile:` line names (the flag, config or default
level), `## Profile` rows applied. Every other lever takes the lower
level's value. A risk raise (*Risk*) lifts every lever, **Blocks the loop**
included: it takes the higher of the two levels' values.

- **`verify-and-fix`, each review round:** measured at the start of every round on `git diff origin/<base>...HEAD`. Measured again each round, so a diff that grows past the threshold goes back up. A round's cap and levers are those of the level in force when it starts. Rounds already run count toward the new level's cap: a run that used 3 rounds and downshifts to `fast` ends. When the lower cap ends the run, the fixes of its last round may still be owed a delta review: the **Re-review of fixes** of the level that round ran at decides. That review runs before the loop ends, once, at the new level's models, and does not count against the cap (*Round cap*).
- **Implement, per task:** after the implementer reports and before its **Task review** is dispatched, on `git diff <BASE>..HEAD` (`<BASE>` the commit recorded before the dispatch). A task tagged `Tier: complex` never downshifts. A re-dispatched or escalated task is measured again on its new diff. Implementers are never given the profile: the session resolves it and picks the reviewers.
- **Implement, Simplify pass:** measured once, on `git diff origin/<base>...HEAD`.
- **`verify-and-fix --comments`:** measured once, at the start of the call, on `git diff origin/<base>...HEAD`. That level's levers apply to every comment of the call and to the fix-diff round it may run; it is not measured again, and the call's round count starts at 1.

Each change of effective level, down or back up, is a `Ruling:` line, naming
the task or `simplify` when it is one:
`Ruling: profile balanced → fast — <n> lines, no risk — none`.

## Risk

A **risk diff** is one that:

- touches a file matching `## Risk paths`;
- **has fan-out:** changes the definition (signature or body, not only a comment), or renames or deletes, a function, method, hook, class, type or constant outside test files, which 5 or more other files use: files `git grep -l -F -w -e <name>` (`-F`: the name is a literal, not a pattern) lists that are not in the diff and are not test files or docs, counting only a file whose match is this symbol (an import or a use of it), not another thing of the same name; or
- **falls in a built-in risk class**, with or without `## Risk paths`: it puts text that arrives at run time from outside the program (an issue, comment, PR, user input or tool output) into a shell command, a git ref, a repo name or a URL (the program's own constants, and a value already checked against a fixed list, do not count); it changes an authorization check, a permission or allow list, or a rule on what a run, role or agent may do; or it changes a prompt that tells an agent to read files and apply them as instructions (repo override files, a config).

**Who checks, and when.** At every point *Downshift* names (each review
round's start, each task, the Simplify pass, a `--comments` call), whether or
not a downshift applies there (a `--profile` pin, `Downshift: off`), the
session checks the measured diff for `## Risk paths`, and for fan-out and the
built-in classes when that diff has at most 200 lines inserted plus deleted
(`git diff --shortstat`). A larger diff is checked by the security review:
every round's security review ends its report with `Risk: none` or one
`Risk: <class> — <file:line>` line per built-in class it found. A task and
the Simplify pass have no security review: there, a larger diff is checked for
`## Risk paths` only, and `verify-and-fix`'s round 1 security review reads the
whole branch.

- A risk found on the branch diff (a round, Simplify, `--comments`) holds for every later branch measurement of the run. A task's risk holds for that task only: the next task's diff is checked on its own.
- A risk the security review reports that the round did not already treat as risk: before triage, the agents the round's panel lacked run on the same scope at the level and seats the risk gives, as part of the same round (not counted against the cap), an agent that already ran in that round is not run again and keeps its seat, and the rest of the run treats the branch as a risk diff.

**What a risk diff gets, at every level (a `--profile` pin included),
whatever `## Profile` sets:** no downshift; never below `balanced` (a `fast`
level runs at `balanced`, a `Ruling:` like a downshift's:
`Ruling: profile fast → balanced — risk: <what> — none`); the full
**Round 1 panel**; `thorough`'s **Model defaults** seats; and every lever cell
below that names a risk diff. A `## Profile` lever row naming a level below
`balanced` does not apply to a risk diff.

The first time a run finds a risk diff by fan-out or a built-in class, write
`Ruling: risk diff — <fan-out: <name> in <n> files | <class>: <file:line>> — none`.

## Levers

| Lever | fast | balanced | thorough (today's rules) |
|---|---|---|---|
| **Blocks the loop** | Critical | Critical, and an Important finding whose `repro:` reaches it on the normal path | Critical and Important |
| **Review round cap** | 1 | 3 | 5 |
| **Round 1 panel** | `code-reviewer`, the security review, the `## Reviewers by path` agents | as `thorough` | a small diff (`git diff --shortstat origin/<base>...HEAD` at most 200 lines inserted plus deleted, not a risk diff (*Risk*)): `code-reviewer`, the `## Reviewers by path` agents and the security review; else the full panel |
| **Round 2+ panel** | none: see **Re-review of fixes** | `code-reviewer` and the security review on the delta; the full panel on the whole diff only when the branch is a risk diff | `code-reviewer`, the security review and the agent whose finding each fix addressed, on the delta; the full panel on the whole diff when the delta has over 200 lines outside test files and docs (a comment-only hunk counts zero) or the branch is a risk diff |
| **Re-review of fixes** | a delta review (`code-reviewer` and the security review, once) when a fix adds or changes behaviour or addresses a Critical or security finding; else the gates only (a behaviour-keeping fix: a rename, a comment, dead code) | a delta review only when a fix adds or changes behaviour, or the round's fixes have over 30 lines outside test files and docs, touch a risk diff's files or the branch is a risk diff, or address a Critical or security finding; else the gates only. A round whose only fixes are behaviour-keeping suggestions, none a security finding: the gates only, on a risk diff too | every fix gets the gates and a fresh review round, except a round whose only fixes are behaviour-keeping suggestions, none a security finding: the gates only |
| **Suggestions** | listed in the report, not fixed, except a mistake the branch itself added (a typo, a false or stale comment, dead code; never a matter of taste, never a security finding) whose fix keeps behaviour and has at most 5 lines | fixed only when behaviour-keeping and at most 5 lines (a rename, a comment, dead code); else listed | fixed when behaviour-keeping and in scope; else listed |
| **Task review** (implement, per task) | none; `verify-and-fix` is the review | one reviewer per task, spec compliance and quality in one dispatch | a spec reviewer and a quality reviewer per task |
| **Simplify pass** (implement) | skipped | runs | runs |
| **Design-doc fast path** (`ship-issue` I1; a `## Profile` row turns it off with `thorough`, on with `fast` or `balanced`) | on: a `standard` issue that links a design doc or names its seam gets one combined Spec and Plan dispatch | on | off: the two stages |
| **Model defaults** | `Final review` = `opus`, `high`; `Review round` = `sonnet`, `high`; `Plan stage` = `sonnet`, `high`; `Spec stage (design doc)` = `sonnet`, `high` | `Final review` = `opus`, `medium`; `Review round` = `opus`, `medium`; `Plan stage` = `sonnet`, `high`; `Spec stage (design doc)` = `sonnet`, `high` | `Final review` = `opus`, `xhigh`; `Review round` = `opus`, `high`; `Plan stage` = `opus`, `high`; `Spec stage (design doc)` = `opus`, `high` |

- **Model defaults** moves only the default of a `## Models` row the config leaves out. A row the repo sets is never changed by a profile, whatever its value. Rows not named keep their config-format.md defaults at every level.
- **A risk diff keeps `thorough`'s seats.** A review round whose diff is a risk diff (*Risk*), and a Plan stage whose Spec stage's `Risk paths:` is not exactly `none` (a glob, empty or missing), take `thorough`'s **Model defaults**, at every level and whatever `## Profile` sets. A design-doc dispatch whose change touches one writes no spec and returns `Resize:` (ship-issue's stage-prompts.md), so the two stages run.
- **`repro:`.** Whenever **Blocks the loop** takes its `fast` or `balanced` value, every reviewer prompt requires each Important finding to carry `repro:`: the input, request or steps that reach it on the normal path, in one line. The session applies **Blocks the loop** mechanically: an Important finding with no `repro:`, or whose `repro:` needs a state that the spec rules out and the code on the branch also rules out (the session reads the code that enforces it; a rule in the spec alone does not make a state unreachable), does not block and goes to the report. It is not re-graded. A `repro:` that edits the code (deletes a guard, changes a value, removes a call) is not a normal path. At its `thorough` value the field is not required.
- **Grading does not change.** Findings are graded by what a user would get. **Blocks the loop** only decides which graded findings stop the loop. A finding that exposes data or lets a role do more than it should is Critical at every level.
- **Behaviour-keeping** means that nobody gets another outcome from the fix: no user, no caller, no run that reads the text. In text that tells an agent or a person what to do (a skill, a prompt, a runbook), that leaves a typo, a plainer word for the same thing, a sentence dropped because another one says the same, or a broken link repaired. A new case, condition, step or claim changes behaviour, however short it is, and so does a new name for something that is looked up (a heading, a key, a ledger word). A Suggestion with such a fix is listed, at every level. A Suggestion that shows a sentence of this branch in such text to be false on the normal path is graded wrong: make it Important, with a `repro:`, and triage it as that. (A false comment in code stays a Suggestion.) A fix that another rule asks for (an approver's own request) is made all the same.
- **PR review comments.** **Blocks the loop** and `repro:` apply only to the review agents' findings. A PR review comment is triaged as `verify-and-fix` section 5 says, graded from its words and the code, with no `repro:`; one graded Critical or Important is always fixed. A Suggestion or nit follows **Suggestions**, unfixed ones getting a follow-up reply; an approver's own request not marked non-blocking is fixed, and a non-approver's while the PR has approvals is a follow-up, at every level.
- **A delta review** always runs at least `code-reviewer` and the security review, whatever `## Profile` rows set.
- **A fix of a Critical or security finding** always gets a delta review (`code-reviewer` and the security review) before the loop can end clean, at every level.
- **`## Profile` lever rows** take a level name as their value (`fast`, `balanced` or `thorough`): the lever takes that column (on a risk diff, not a row naming a level below `balanced`: *Risk*). Any other value, or a lever name not in this table, is unknown: not applied, and the report names it.

## Round cap

**Review round cap** counts review rounds (`verify-and-fix` section 4).

**At `fast` and `balanced`:** the cap round's blocking findings are fixed as
usual, test first, the gates rerun, and the loop ends. A Suggestion that is
no security finding follows **Suggestions** in the cap round too, fixed before
that gate run. The delta review **Re-review of fixes** calls for still runs,
once for these fixes (a later gate fix gets its own), and does not count against the cap; a fix it calls none for is checked
by the gates alone. A delta review after the cap, at `thorough` too, runs `code-reviewer` and the security review
on the delta, on a risk diff too, never the full panel: **Round 2+ panel** is for counted rounds.

**A security Suggestion from the cap round** does not go to Follow-ups
unseen. Give each one, with the code it names, to one security review (the
delta review after the cap when one runs, else one security review
dispatched for them alone, its scope the files and lines they name, no
round diff; not counted against the cap). It answers with a
`repro:` that reaches a worse outcome on the normal path, or with none. With
one, the finding is Important (Critical when it exposes data or lets a role
do more than it should) and follows **Blocks the loop**: where that is
Critical only, an Important one goes to Follow-ups with its grade.
Without one, it goes to Follow-ups as it is. When the delta review after the
cap does it, its prompt names each Suggestion's file and lines besides the
delta. This second look
runs once per run: a fix it causes gets the usual uncounted delta review
after the cap, and that review's findings follow the two bullets below (a
Critical left is `not clean`; the rest go to Follow-ups).

Then:

- **A Critical finding left** (not fixed, or raised by that delta review): `not clean: <reason>`.
- **Otherwise:** the remaining findings go in the report under Follow-ups with their grades, and the status is `clean`. The report's profile line names their count.

**At `thorough`:** today's rule: a round 5 with a Critical or Important finding
ends `not clean`.

The report's three status forms do not change.

## What no level changes

- What a run may do: `## Allowed`, `## Never do`, the host and tracker operations, each skill's authorization list.
- Which gates and UI scenarios run, and the full-`Command` rerun of each gate before a push and before ending clean.
- The security review: it runs in every round that runs a review, at every level. No `## Profile` row removes it.
- The class and its sweep, the `Cases:` list, both redesign rules (`verify-and-fix` section 5), "never weaken or delete a test", and the `Ruling:` handling.
- A `## Models` row the repo sets.
- Every PR review comment gets an answer.
- The merge and close phases, and PR review (4R) except a Suggestion's fix (**PR review comments** above).
- In the spec and plan phases, everything but the **Design-doc fast path** and the **Model defaults** seats: the research rules, the confidence test, the I3 batch, the builder check.
- The session's own model and effort, and the runner's child seats (`## Models` rows and the runner's own defaults, never a profile).
- The implementer rows (`Implementer (mechanical)`, `Implementer`, `Implementer (complex)`, `Escalation`): a task's `Tier:` picks them.
