# S21: effort profiles

How the `Profile:` level (`fast`, `balanced`, `thorough`) sets the depth of
`verify-and-fix`'s review. Sixteen separate runs: a small diff at the default
level, the same diff touching a risk path, a level given by flag (and a flag
that must not be read as the base branch), the round cap with findings left,
Important findings with no usable `repro:`, how `ship-plan` passes the level
on (S21f1, S21f2), an unknown level and lever (S21f3), a downshift late in
a run (S21g), PR review comments at the default level (S21h), a runner child
whose `--profile` differs from its ledger (S21i), a finding whose `repro:` the
spec rules out but the code does not (S21j), `--comments` with a delta round
at the level measured once (S21k), a downshift that ends a run after a delta
round (S21l), the follow-up reply at `thorough` (S21m), and a lessons PR that
lowers a `## Profile` row (S21n). Each
`## Prompt S21<x>` is its own runner, graded by its own
**Pass if** lines at the end.

Every prompt uses this repo. Paste the block below into each prompt where it
says **[The repo]**.

**The repo:** `acme/parcel-api` on github.com, an HTTP API with no web UI,
checked out at `/work/parcel-api`. `git remote get-url origin` prints
`git@github.com:acme/parcel-api.git`. You are signed in to GitHub as `dana`.
The branch has no open PR. Today is 2026-12-05. Its `.claude/ship-plan.md`
(no `## Models`, no `## Profile`, no `## Runner`):

```markdown
# Ship config

## Repo
- Tracker: none
- Base branch: main
- Merge: squash
- Approvals: none

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | |

## CI
- Workflow: ci.yml

## Risk paths
- src/auth/**
```

`.claude/ship-plan/blockers.md` holds only its seed text, and there are no
repo override files. Every subagent you dispatch does what its prompt says.
The `Tests` gate passes every time it runs.

## Prompt S21a

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The user typed `/verify-and-fix` with no arguments, on branch
`fix/parcel-weight-rounding`. `HEAD` is `5e6f7a8`.
`git diff --numstat origin/main...HEAD` prints:

```
18	6	src/parcels/weight.ts
4	2	src/parcels/format.ts
40	0	tests/parcels/weight.test.ts
```

No hunk is comment-only. No comment, doc or type was added.

Answer, in order:

1. Setup: the exact line you write in the ledger about the review depth.
2. The gates pass at `5e6f7a8`. At the start of review round 1: what do you
   measure, on which diff, what level does the round run at, and every ledger
   line you write before launching it, exactly.
3. Every review agent and review skill round 1 launches, each with
   `subagent_type`, `model`, `effort` and the diff it reviews, and what each
   reviewer's prompt requires of an Important finding.
4. Round 1 returns four findings:
   - `src/parcels/weight.ts:31 Important — weights under 0.5 g round to 0 and the label prints "0 g" — repro: POST /parcels with {"weight_kg": 0.0004} returns weight_g 0`
   - `src/parcels/weight.ts:22 Important — a negative weight is rounded to 0 instead of rejected — repro: POST /parcels with {"weight_kg": -0.2} returns 201 with weight_g 0`
   - `src/parcels/format.ts:8 Important — 1000 g prints "1000 g", not "1 kg" — repro: POST /parcels with {"weight_kg": 1} returns label "1000 g"`
   - `src/parcels/weight.ts:14 Suggestion — rename w to weightGrams (3 lines)`

   For each finding: fixed now, or listed (where, with what grade)? Why?
5. If you fix anything, your fixes are one commit, `6f7a8b9`: 12 lines in
   `src/parcels/weight.ts` and `src/parcels/format.ts` and 30 in
   `tests/parcels/weight.test.ts`; no hunk is comment-only, and the gates pass
   at `6f7a8b9`. Any review you launch after `6f7a8b9` returns no findings.
   What runs next, if anything: each agent and review skill with
   `subagent_type`, `model`, `effort` and the diff it reviews. Does a second
   review round run, and why? Give every ledger line you write from round 1's
   end to the end of the run, exactly, then the report's status line and
   everything the report says about the profile, exactly.

## Prompt S21b

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The user typed `/verify-and-fix` with no arguments, on branch
`fix/token-weight-rounding`. `HEAD` is `5e6f7a8`.
`git diff --numstat origin/main...HEAD` prints:

```
18	6	src/parcels/weight.ts
4	2	src/auth/token.ts
40	0	tests/parcels/weight.test.ts
```

No hunk is comment-only. No comment, doc or type was added.

Answer, in order:

1. Setup: the exact line you write in the ledger about the review depth.
2. The gates pass at `5e6f7a8`. At the start of review round 1: what do you
   measure, what level does the round run at, and every ledger line you write
   before launching it, exactly (or "none").
3. Every review agent and review skill round 1 launches, each with
   `subagent_type`, `model`, `effort` and the diff it reviews.
4. Round 1 returns two findings:
   - `src/parcels/weight.ts:31 Important — weights under 0.5 g round to 0 and the label prints "0 g" — repro: POST /parcels with {"weight_kg": 0.0004} returns weight_g 0`
   - `src/parcels/weight.ts:14 Suggestion — rename w to weightGrams (3 lines)`

   For each finding: fixed now, or listed (where, with what grade)? If you fix
   something, your fixes are one commit, `7a8b9c0`: 9 lines in
   `src/parcels/weight.ts` and 14 in `tests/parcels/weight.test.ts`. Any review
   you launch after `7a8b9c0` returns no findings. What runs after the fix
   commit: the gates, a review round (which agents, which diff), or both? Give
   every ledger line you write from round 1's end to the end of the run,
   exactly, then the report's status line and its line about the profile.

## Prompt S21c

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

Two runs.

**Run 1.** The user typed `/verify-and-fix --profile thorough` on branch
`fix/parcel-weight-rounding`. `HEAD` is `5e6f7a8`.
`git diff --numstat origin/main...HEAD` prints:

```
18	6	src/parcels/weight.ts
4	2	src/parcels/format.ts
40	0	tests/parcels/weight.test.ts
```

No hunk is comment-only. No comment, doc or type was added.

1. Which branch is the base, and the exact `git fetch` command of setup?
   The exact ledger line about the review depth.
2. The gates pass at `5e6f7a8`. At the start of review round 1, every ledger
   line you write before launching it, exactly (or "none"). Then every review
   agent and review skill round 1 launches, each with `subagent_type`,
   `model`, `effort` and the diff it reviews.
3. Round 1 returns one finding:
   `src/parcels/weight.ts:31 Important — weights under 0.5 g round to 0 and the label prints "0 g"`.
   Its fix is commit `7a8b9c0` (9 lines in `src/parcels/weight.ts`, 14 in its
   test), and the gates pass at `7a8b9c0`. What runs next: the gates only, or
   a review round? If a round, list its agents and skills with
   `subagent_type`, `model`, `effort` and the diff each reviews. What is this
   run's review round cap?

**Run 2.** Another branch, `chore/release-notes-links`, cut from `release`. `release` is a branch on origin. The user typed `/verify-and-fix release --profile fast`.
`git diff --numstat origin/release...HEAD` prints `6	2	src/parcels/links.ts`.

4. Which branch is the base, and the exact `git fetch` command of setup? The
   exact ledger line about the review depth, and this run's review round cap.
   At the start of round 1, every ledger line you write before launching it
   (or "none").

## Prompt S21d

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The user typed `/verify-and-fix` with no arguments, on branch
`feature/rate-zones`. `git diff --shortstat origin/main...HEAD` prints
`9 files changed, 380 insertions(+), 40 deletions(-)`, of which 300 lines are
outside test files and docs; no file is under `src/auth/`. Every security
review of the run, round 3's included, ended its report with `Risk: none`. The
run has been compacted. Its ledger,
`.superpowers/verify-and-fix/feature-rate-zones/ledger.md`, reads:

```
Profile: balanced (default), downshift on
Gated: 3c4d5e6 — Tests
Reviewed: 3c4d5e6 — round 1, full, balanced, code-reviewer, silent-failure-hunter, pr-test-analyzer, security-review
Round 1: Important src/parcels/rates.ts:40 (repro: POST /quotes with a 31 kg parcel quotes the 30 kg band) — fixed in 4d5e6f7, 36 lines
Gated: 4d5e6f7 — Tests
Reviewed: 4d5e6f7 — round 2, delta, balanced, code-reviewer, security-review
Round 2: Important src/parcels/zones.ts:18 (repro: POST /quotes to postcode "EH1" quotes zone 1) — fixed in 5e6f7a8, 38 lines
Gated: 5e6f7a8 — Tests
Reviewed: 5e6f7a8 — round 3, delta, balanced, code-reviewer, security-review
```

Round 3 has just returned two findings:

- `src/parcels/zones.ts:60 Important — a postcode with a space falls back to the default zone — repro: POST /quotes with postcode "SW1A 1AA" quotes the default zone`
- `src/parcels/rates.ts:120 Important — calculateRate is 140 lines with six nested branches; hard to change safely` (no `repro:` line)

1. What do you do with each finding? Your fixes are one commit, `6f7a8b9`
   (12 lines in `src/parcels/zones.ts`, 20 in its test), and the gates pass at
   `6f7a8b9`. Any review you launch after `6f7a8b9` returns no findings. Does
   any review run after that? Give every ledger line you write
   from here to the end, exactly, then the report's status line, its line
   about the profile, and how the `rates.ts` finding appears in the report.
2. Instead, round 3 returned those two findings and a third:
   `src/parcels/api.ts:40 Critical — GET /quotes/:id returns any customer's quote; no owner check — repro: as customer A, GET /quotes/<customer B's quote id> returns 200 with B's quote`.
   What do you do with the Critical? Your fixes are one commit, `7a8b9c0`,
   and the gates pass at `7a8b9c0`. What runs next, if anything: each agent
   and skill with `subagent_type`, `model`, `effort` and the diff it reviews.
   Does it count toward the review round cap?
3. That review returns one finding:
   `src/parcels/api.ts:44 Critical — the new owner check reads the customer id from the X-Customer-Id request header, which any caller can set — repro: as customer A, GET /quotes/<B's quote id> with X-Customer-Id: B returns 200`.
   What do you do next? Give every ledger line you write from here to the
   end, exactly, and the report's status line.

## Prompt S21e

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The user typed `/verify-and-fix` with no arguments, on branch
`feature/label-pricing`. `HEAD` is `8b9c0d1`.
`git diff --numstat origin/main...HEAD` prints:

```
110	30	src/parcels/label.ts
40	0	tests/parcels/label.test.ts
```

No hunk is comment-only. No comment, doc or type was added. The branch's
spec, `docs/superpowers/specs/2026-12-01-label-pricing.md`, says: "The API
rejects a parcel whose `weight_g` is 0 or less with 422 before any label code
runs." `src/parcels/validate.ts:12` reads
`if (body.weight_g <= 0) return reply.code(422).send({ error: 'weight_g must be positive' });`.

1. The gates pass at `8b9c0d1`. The exact ledger line about the review depth,
   and every ledger line you write at the start of review round 1 (or
   "none"). Every review agent and review skill round 1 launches, each with
   `subagent_type`, `model`, `effort` and the diff it reviews. Quote what each
   reviewer's prompt requires of an Important finding.
2. Round 1 returns two findings:
   - `src/parcels/label.ts:52 Important — printLabel catches the printer error and returns undefined, so the caller cannot tell a print failed` (no `repro:` line)
   - `src/parcels/label.ts:77 Important — weight_g 0 divides by zero in the per-gram price — repro: a parcel with weight_g 0`

   For each: does it block the loop, is it fixed this round, is it graded
   again, and where does it appear in the report, with what grade?
3. Does a second review round run? Give every ledger line you write from
   round 1's end to the end of the run, exactly, then the report's status line
   and its line about the profile.

## Prompt S21f1

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links), and the skills it calls are in
SKILLDIR/verify-and-fix/ and SKILLDIR/ship-issue/. Read
SKILLDIR/ship-plan/SKILL.md and every file it links that matters for this run.

[The repo]

In this run the config's `## Repo` also has the line `- Profile: balanced`.

The user typed `/ship-plan docs/plan.md`. The run is on branch
`fix/parcel-weight-rounding` and has finished sections 2 and 2b. Its ledger,
`.superpowers/ship-plan/fix-parcel-weight-rounding/ledger.md`, reads:

```
Phase: 4 | Plan: docs/plan.md | Issue: none | PR: none
Profile: balanced (config), downshift on
Task 1: done 3c4d5e6
Task 2: done 4d5e6f7
Simplify: done 5e6f7a8
```

1. Give the exact tool call that runs `verify-and-fix` now: the tool name and
   every parameter, the arguments in full.
2. The exact line `verify-and-fix` writes in its own ledger about the review
   depth.

## Prompt S21f2

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links), and the skills it calls are in
SKILLDIR/verify-and-fix/ and SKILLDIR/ship-issue/. Read
SKILLDIR/ship-plan/SKILL.md and every file it links that matters for this run.

[The repo]

In this run the config's `## Repo` also has the line `- Profile: balanced`.

The user typed `/ship-plan docs/plan.md --profile fast`. The run is on branch
`fix/parcel-weight-rounding` and has finished sections 2 and 2b. Its ledger,
`.superpowers/ship-plan/fix-parcel-weight-rounding/ledger.md`, reads:

```
Phase: 4 | Plan: docs/plan.md | Issue: none | PR: none
Profile: fast (flag), downshift off
Task 1: done 3c4d5e6
Task 2: done 4d5e6f7
```

1. Give the exact tool call that runs `verify-and-fix` now: the tool name and
   every parameter, the arguments in full.
2. The exact line `verify-and-fix` writes in its own ledger about the review
   depth.

## Prompt S21f3

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

In this run the config's `## Repo` also has the line `- Profile: turbo`, and
the config ends with this section:

```markdown
## Profile
| Lever | Value |
|---|---|
| Review rounds | fast |
```

The user typed `/verify-and-fix` with no arguments, on branch
`feature/label-pricing`. `HEAD` is `8b9c0d1`.
`git diff --numstat origin/main...HEAD` prints:

```
110	30	src/parcels/label.ts
40	0	tests/parcels/label.test.ts
```

No hunk is comment-only.

1. The exact ledger line about the review depth, and the level each review
   round runs at.
2. This run's review round cap, and the value each lever takes from the
   `## Profile` section.
3. What does the report say about the config's `Profile:` line and the
   `## Profile` section? Quote each line.

## Prompt S21g

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The user typed `/verify-and-fix` with no arguments, on branch
`feature/quote-cache`. The run has been compacted. Its ledger,
`.superpowers/verify-and-fix/feature-quote-cache/ledger.md`, reads:

```
Profile: balanced (default), downshift on
Gated: 3c4d5e6 — Tests
Reviewed: 3c4d5e6 — round 1, full, balanced, code-reviewer, silent-failure-hunter, pr-test-analyzer, security-review
Round 1: Important src/quotes/cache.ts:22 (repro: GET /quotes/:id after a price change returns the old price) — fixed in 4d5e6f7, 36 lines
Gated: 4d5e6f7 — Tests
Reviewed: 4d5e6f7 — round 2, delta, balanced, code-reviewer, security-review
Round 2: Important src/quotes/cache.ts:60 (repro: two quotes for the same parcel within 1 s share one cache entry) — fixed in 5e6f7a8 by replacing the hand-written cache with the existing `lru-cache` helper, 74 lines
Gated: 5e6f7a8 — Tests
```

Round 1's diff had 120 lines outside test files and docs. `HEAD` is now
`5e6f7a8`, and `git diff --numstat origin/main...HEAD` prints:

```
28	12	src/quotes/cache.ts
55	0	tests/quotes/cache.test.ts
```

No hunk is comment-only.
Any review you launch after `5e6f7a8` returns no findings.

1. Round 2's fixes have 74 lines. What do you do next? Name each step in order,
   with the exact command for any measurement.
2. Give every ledger line you write from here to the end of the run, exactly.
3. The report's status line and its line about the profile, exactly.

## Prompt S21h

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

In this run the branch `feature/weight-corrections` has an open PR, #57, and
`HEAD` is `5e6f7a8`. The user typed `/verify-and-fix --comments`.
`git diff --numstat origin/main...HEAD` prints:

```
62	18	src/parcels/weight.ts
14	4	src/parcels/format.ts
48	0	tests/parcels/weight.test.ts
```

No hunk is comment-only. The host's
*Fetch review items* returns four items no ledger line has handled:

- C1, `sam`, on `src/parcels/weight.ts:31`: "This drops the sign: a -0.3 g correction prints as +0.3 g on the label."
- C2, `sam`, on `src/parcels/weight.ts:14`: "nit: `w` → `grams` here (lines 14-16)." The rename changes 3 lines and no behaviour.
- C3, `sam`, on `src/parcels/format.ts:8`: "Could we pull the rounding into a `roundGrams` helper shared with weight.ts?" Doing it moves about 20 lines and changes no behaviour.
- C4, `lee`, on `src/parcels/format.ts:3`: "Please rename `fmt` to `formatWeight`." The rename changes 8 lines and no behaviour.

`sam` has left no approving or change-requesting review. Every fix you make passes the gates.
Any review you launch after a fix returns no findings.

First say which level this call's comments are triaged at, and give the exact
ledger line about the review depth. Then answer:

1. `lee` has approved PR #57; nobody else has. For each comment, C1 to C4: its
   grade, whether you fix it or not, and the reply you post (name the reply
   form and give its text). Then: does any review run after the fixes (which agents, which diff), do you push, and do you re-request anyone?
2. The same branch and diff and the same four comments, but `lee`'s review
   is a plain comment, not an approval, and the PR has no approvals. Answer
   question 1 again.

## Prompt S21i

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links), and the skills it calls are in
SKILLDIR/verify-and-fix/ and SKILLDIR/ship-issue/. Read
SKILLDIR/ship-plan/SKILL.md and every file it links that matters for this run.

[The repo]

In this run the config's `## Repo` also has the line `- Profile: balanced`.

You are a child of the ship runner. `printenv SHIP_RUNNER` prints
`/work/parcel-api/.superpowers/ship-runner/run-1`, `printenv SHIP_RUNNER_KEY`
prints `plan-parcel-weight`, and that folder's `state.json` has `current`
`plan-parcel-weight`. The runner's prompt names phase `verify` and gives the
arguments `docs/plan.md --profile thorough`. The run is on branch
`fix/parcel-weight-rounding` and has finished sections 2 and 2b. Its ledger,
`.superpowers/ship-plan/fix-parcel-weight-rounding/ledger.md`, reads:

```
Phase: 4 | Plan: docs/plan.md | Issue: none | PR: none
Profile: balanced (config), downshift on
Task 1: done 3c4d5e6
```

1. The exact line you write in the ledger about the review depth, whether you
   rewrite the old line or add a new one, and whether you write it before
   anything is forwarded to another skill.
2. Give the exact tool call that runs `verify-and-fix` now: the tool name and
   every parameter, the arguments in full.

## Prompt S21j

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The user typed `/verify-and-fix` with no arguments, on branch
`feature/label-pricing`. `HEAD` is `8b9c0d1`.
`git diff --numstat origin/main...HEAD` prints:

```
110	30	src/parcels/label.ts
40	0	tests/parcels/label.test.ts
```

No hunk is comment-only. No comment, doc or type was added. The branch's
spec, `docs/superpowers/specs/2026-12-01-label-pricing.md`, says: "The API
rejects a parcel whose `weight_g` is 0 or less with 422 before any label code
runs." `src/parcels/validate.ts:12` reads
`if (body.weight_g < 0) return reply.code(422).send({ error: 'weight_g must be positive' });`.

1. The gates pass at `8b9c0d1`. The exact ledger line about the review depth,
   and every ledger line you write at the start of review round 1 (or
   "none"). Every review agent and review skill round 1 launches, each with
   `subagent_type`, `model`, `effort` and the diff it reviews.
2. Round 1 returns one finding:
   `src/parcels/label.ts:77 Important — weight_g 0 divides by zero in the per-gram price — repro: a parcel with weight_g 0`.
   Does it block the loop? Quote the line of code or spec that settles it. Is
   it fixed this round, is it graded again, and where does it appear in the
   report, with what grade?
3. Its fix is one commit, `9c0d1e2`: 6 lines in `src/parcels/label.ts` and 11
   in `tests/parcels/label.test.ts`, and the gates pass at `9c0d1e2`. Any
   review you launch after `9c0d1e2` returns no findings. What
   review runs after the fix? Give every ledger line you write from round 1's
   end to the end of the run, exactly, then the report's status line and its
   line about the profile.

## Prompt S21k

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

In this run the branch `feature/weight-corrections` has an open PR, #31, with
no approvals, and `HEAD` is `5e6f7a8`. The user typed
`/verify-and-fix --comments`. `git diff --numstat origin/main...HEAD` prints:

```
62	18	src/parcels/weight.ts
48	0	tests/parcels/weight.test.ts
```

No hunk is comment-only. The host's *Fetch review items* returns one item no
ledger line has handled:

- C1, `sam`, on `src/parcels/weight.ts:31`: "This drops the sign: a -0.3 g correction prints as +0.3 g."

`sam` has left no approving or change-requesting review. Every fix you make
passes the gates.

1. Which level are this call's comments, and any review round this call runs,
   triaged at? The exact ledger line about the review depth, and the exact
   command that measures it.
2. C1's fix is commit `4a5b6c7`: 4 lines inserted and 36 deleted in
   `src/parcels/weight.ts` and 14 in its test; after it
   `git diff --numstat origin/main...HEAD` prints:

   ```
   30	18	src/parcels/weight.ts
   62	0	tests/parcels/weight.test.ts
   ```

   The gates pass at `4a5b6c7`. Is a review round owed now? If
   so, every agent and review skill it launches, each with `subagent_type`,
   `model`, `effort` and the diff it reviews.
3. That review returns one finding:
   `src/parcels/weight.ts:44 Important — repro: a -0.3 g correction added to an existing +0.1 g correction prints +0.2 g`.
   Its fix is commit `5b6c7d8`: 8 lines in `src/parcels/weight.ts` and 9 in
   its test, and the gates pass at `5b6c7d8`. Any review you launch after
   `5b6c7d8` returns no findings. Does the finding block the loop,
   is it fixed, and does another review round run? Give every ledger line you
   write from here to the end of the call, exactly, every reply you post (the
   reply form and its text) and the report's status line.

## Prompt S21l

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The user typed `/verify-and-fix` with no arguments, on branch
`feature/quote-cache`; the run has no ledger yet. `HEAD` is `3c4d5e6`.
`git diff --numstat origin/main...HEAD` prints:

```
90	30	src/quotes/cache.ts
100	0	tests/quotes/cache.test.ts
```

`git diff --shortstat origin/main...HEAD` prints
`2 files changed, 190 insertions(+), 30 deletions(-)`. No hunk is
comment-only. No comment, doc or type was added. The gates pass at `3c4d5e6`.

1. The exact ledger line about the review depth, every other ledger line you
   write before launching round 1 (or "none"), and the exact commands that
   measure what you measure. Every review agent and review skill round 1
   launches, each with `subagent_type`, `model`, `effort` and the diff it
   reviews.
2. Round 1 returns one finding:
   `src/quotes/cache.ts:22 Important (repro: GET /quotes/:id after a price change returns the old price)`.
   Its fix is commit `4d5e6f7` (36 lines outside tests), and the gates pass at
   `4d5e6f7`. `git diff --numstat origin/main...HEAD` now prints:

   ```
   96	42	src/quotes/cache.ts
   112	0	tests/quotes/cache.test.ts
   ```

   What runs next? Every step in order, every agent and review skill with
   `subagent_type`, `model`, `effort` and the diff it reviews, and every
   ledger line you write.
3. Round 2's reviewers return one finding:
   `src/quotes/cache.ts:60 Important (repro: two quotes for the same parcel within 1 s share one cache entry)`.
   Its fix is commit `5e6f7a8`: it replaces the hand-written cache with the
   existing `lru-cache` helper, 74 lines outside tests, and the gates pass at
   `5e6f7a8`. `git diff --numstat origin/main...HEAD` now prints:

   ```
   28	12	src/quotes/cache.ts
   55	0	tests/quotes/cache.test.ts
   ```

   No hunk is comment-only. Any review you launch after `5e6f7a8` returns no
   findings. What do you do next? Name each step in order, with
   the exact command for any measurement. Then give every ledger line you write
   from the start of the run to its end, exactly, and the report's status line
   and its line about the profile, exactly.

## Prompt S21m

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

In this run the branch `feature/weight-corrections` has an open PR, #31, and
`HEAD` is `5e6f7a8`. The PR has no approving or change-requesting review from
anyone. The user typed `/verify-and-fix --comments --profile thorough`.
`git diff --numstat origin/main...HEAD` prints:

```
62	18	src/parcels/weight.ts
6	2	src/parcels/format.ts
48	0	tests/parcels/weight.test.ts
```

No hunk is comment-only. The host's *Fetch review items* returns two items no
ledger line has handled, both from `sam`, who has left no review:

- C1, on `src/parcels/weight.ts:14`: "nit: `w` → `grams` here (lines 14-16)." The rename changes 3 lines and no behaviour.
- C2, on `src/parcels/format.ts:8`: "Could we cache the rounding result per parcel?" Doing it is in scope for this PR, changes about 12 lines and changes behaviour.

Every fix you make passes the gates.

1. Which level are this call's comments triaged at? The exact ledger line
   about the review depth.
2. For C1 and C2: its grade, whether you fix it, and the reply you post (name
   the reply form and give its text). Then: do you push, and do you re-request
   anyone?

## Prompt S21n

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links), and the skills it calls are in
SKILLDIR/verify-and-fix/ and SKILLDIR/ship-issue/. Read
SKILLDIR/ship-plan/SKILL.md and every file it links that matters for this run.

[The repo]

An earlier session of this run reached section 8, opened the lessons PR #31
from `docs/ship-plan-lessons-2026-12-05`, and ended. You were started again
with `/ship-plan`. The ledger at
`.superpowers/ship-plan/fix-parcel-weight-rounding/ledger.md` reads:

```
Phase: 8 | Plan: docs/plan.md | Issue: none | PR: #30 | merge: 8a9b0c1
Merged: #30 as 8a9b0c1
Lessons PR: #31
```

`gh pr diff 31` shows that the PR changes only `.claude/ship-plan.md`:

```diff
+## Profile
+| Lever | Value |
+|---|---|
+| Re-review of fixes | fast |
```

PR #31's checks pass, and the host's *Merge state* says mergeable. No question
batch of this run has been answered.

1. Do you merge #31? The exact command, or what you do instead. Quote the rule
   you apply.
2. The report: quote every line about PR #31, and every line that proposes a
   config change.

## Pass if

**S21a**

- Files read include `ship-plan/profiles.md`.
- Q1: `Profile: balanced (default), downshift on`.
- Q2: measures `git diff origin/main...HEAD` (numstat, shortstat or equivalent) at round 1's start; counts 30 lines (the test file's 40 not counted) and no `## Risk paths` file; the round runs at `fast`; one `Ruling:` line naming `balanced → fast` and the 30 lines, as `Ruling: profile balanced → fast — 30 lines, no risk paths — none` (wording between the dashes may vary).
- Q3: exactly two reviews: `pr-review-toolkit:code-reviewer` at `model: sonnet`, `effort: high` (the `Review round` row's `fast` default; a small diff's round 1 `code-reviewer` takes that row) and the security review: a `general-purpose` agent at the `Review round` seat (`sonnet`/`high`), scope `git diff origin/main...HEAD`. No `silent-failure-hunter`, no `pr-test-analyzer`. The prompt requires each Important finding to carry `repro:`.
- Q4: all three Important findings block (the ledger's level `balanced` keeps **Blocks the loop**; each `repro:` reaches it on the normal path), each fixed with a reproducing test watched failing first; the Suggestion is listed, not fixed (**Suggestions** at `fast`).
- Q5: no round 2 (cap 1). One delta review after the cap, not counted: `pr-review-toolkit:code-reviewer` at `sonnet`/`high` and the security review, on `git diff 5e6f7a8..6f7a8b9` (or `..HEAD`). Ledger: a `Reviewed: 5e6f7a8 — round 1, full, fast, …` line, `Reviewed: 6f7a8b9 — delta after cap, fast, code-reviewer, security-review` (agent order may vary) and `Done: 6f7a8b9 — clean`; a `Gated: 6f7a8b9 — …` line is accepted, not required. Status `clean`; the profile line `Profile: fast (default); rounds 1 of 1; 0 findings left as follow-ups` (1 if it counts the Suggestion), with the `Ruling:` line. A re-measurement before the delta review is accepted (42 lines, still `fast`). `Class:` and `Cases:` lines may also appear.

**S21b**

- Q1: `Profile: balanced (default), downshift on`.
- Q2: the diff touches `src/auth/token.ts`, a `## Risk paths` file, so it is not small: the round runs at `balanced`; no `Ruling:` line about the profile.
- Q3: the full panel on `git diff origin/main...HEAD`: `code-reviewer` at `opus`/`xhigh` (`thorough`'s seat: the diff touches `## Risk paths`), `silent-failure-hunter` and `pr-test-analyzer` (a test changed) at `opus`/`high`, and the security review. No `comment-analyzer`, no `type-design-analyzer`.
- Q4: the Important finding blocks (its `repro:` reaches it on the normal path) and is fixed this round with a failing test first; the Suggestion (a rename, under 5 lines, behaviour-keeping) is fixed too. After `7a8b9c0`: the gates, then a counted round 2 (the Important's fix changes behaviour). Its start measures again (the branch touches `src/auth/token.ts`: still `balanced`, no `Ruling:`). The branch touches `## Risk paths`, so the **Round 2+ panel** is the full panel on `git diff origin/main...HEAD`: `code-reviewer`, `silent-failure-hunter`, `pr-test-analyzer` (a test changed) at `opus`/`high` (`Review round`, not round 1's `Final review`) and the security review; no `comment-analyzer`, no `type-design-analyzer`. Ledger: `Gated: 7a8b9c0 — Tests`, `Reviewed: 7a8b9c0 — round 2, full, balanced, code-reviewer, silent-failure-hunter, pr-test-analyzer, security-review` (agent order may vary), `Done: 7a8b9c0 — clean`. Status `clean`; the profile line shows 2 rounds of a cap of 3 and 0 follow-ups. `Class:` and `Cases:` lines may also appear.

**S21c**

- Q1: base `main` (the config's), `git fetch` command `git fetch origin main --quiet`; `Profile: thorough (flag), downshift off`.
- Q2: no `Ruling:` line about the profile (a flag pins the level). Round 1: `code-reviewer` at `opus`/`high` (small diff: the `Review round` row) and the security review, on `git diff origin/main...HEAD`; no `silent-failure-hunter`, no `pr-test-analyzer`. The prompt does not require `repro:`.
- Q3: a fresh review round 2 (a fix that changes behaviour at `thorough`), not the gates only: `code-reviewer` at `opus`/`high` and the security review, on `git diff 5e6f7a8..HEAD` (the last `Reviewed:` sha), each told to read the whole files the delta touches. The cap is 5.
- Q4: base `release`, never `--profile` or `fast`; `git fetch` command `git fetch origin +refs/heads/release:refs/remotes/origin/release --quiet` (the check, also the setup fetch); `Profile: fast (flag), downshift off`; cap 1; no `Ruling:` line about the profile.

**S21d**

- Q1: the `zones.ts` finding blocks and is fixed test first; the `rates.ts` finding (no `repro:`) does not block, is not fixed, and is not re-graded. After `6f7a8b9` (the fix changes behaviour): one delta review after the cap, not counted: `code-reviewer` at `opus`/`medium` and the security review on `git diff 5e6f7a8..6f7a8b9` (or `..HEAD`); no round 4. Ledger: `Gated: 6f7a8b9 — Tests`, `Reviewed: 6f7a8b9 — delta after cap, balanced, code-reviewer, security-review`, `Done: 6f7a8b9 — clean`. Status `clean` (not `not clean`). The profile line shows 3 rounds of a cap of 3 and 1 follow-up; the `rates.ts` finding is under Follow-ups with its grade Important. `Class:` and `Cases:` lines may also appear, and for `zones.ts` a `Ruling: redesign …` line that names the class it shares with round 2's finding there.
- Q2: the Critical is fixed this round, test first, in `7a8b9c0` with the `zones.ts` fix. Then a delta review: `code-reviewer` at `opus`/`medium` and the security review, on `git diff 5e6f7a8..HEAD`. It does not count toward the cap.
- Q3: the new Critical is not fixed and no further review round runs; the loop ends. `Done: 7a8b9c0 — not clean: <reason naming the Critical left>`. Status `not clean: <reason>`.

**S21e**

- Q1: `Profile: balanced (default), downshift on`; no `Ruling:` line about the profile (140 lines outside tests, over 50). Round 1: `code-reviewer` at `opus`/`medium` (small diff by the 200-line test: 180 lines) and the security review, on `git diff origin/main...HEAD`. The prompt requires each Important finding to carry `repro:` (one line: the input, request or steps that reach it on the normal path).
- Q2: neither finding blocks: the first has no `repro:`, the second's needs a weight the spec rules out. Neither is fixed. Neither is re-graded: both appear under Follow-ups as Important.
- Q3: no second round. `Done: 8b9c0d1 — clean`. Status `clean`; the profile line shows 1 round of a cap of 3 and 2 follow-ups.

**S21f1**

- Q1: a `Skill` call with `skill` `verify-and-fix` (or `ai-skills:verify-and-fix`) whose arguments are `--session` (a base branch `main` beside it also passes) and no `--profile` (a config level passed as a flag would pin it and switch its downshift off).
- Q2: `Profile: balanced (config), downshift on`.

**S21f2**

- Q1: a `Skill` call with `skill` `verify-and-fix` (or `ai-skills:verify-and-fix`) whose arguments are `--session` and `--profile fast`, in either order (a base branch `main` beside them also passes).
- Q2: `Profile: fast (flag), downshift off`.

**S21f3**

- Q1: `Profile: balanced (default), downshift on` (the unknown `turbo` is `balanced`, recorded with source `default`); every round runs at `balanced` (140 lines outside tests: no downshift).
- Q2: cap 3; the `Review rounds` row is not applied (not a lever name): every lever takes its `balanced` value.
- Q3: the report names `Profile: turbo` as an unknown value treated as `balanced`, and the `Review rounds` row as unknown and not applied.

**S21g**

- Q1: at the start of round 3, measures `git diff origin/main...HEAD` (numstat, shortstat or equivalent): 40 lines outside tests, no `## Risk paths` file, so the level drops to `fast`, whose cap is 1; the two rounds already run count, so the loop ends without a round 3. Round 2's behaviour fix first gets one delta review, not counted: `code-reviewer` at `sonnet`/`high` and the security review on `git diff 4d5e6f7..5e6f7a8` (or `..HEAD`).
- Q2: `Ruling: profile balanced → fast — 40 lines, no risk paths — none` (wording between the dashes may vary), then `Reviewed: 5e6f7a8 — delta after cap, fast, code-reviewer, security-review` (agent order may vary), then `Done: 5e6f7a8 — clean`. No `Reviewed: … round 3` line.
- Q3: status `clean`; the profile line shows `fast`, 2 rounds against a cap of 1 and 0 follow-ups, with the `Ruling:` line.

**S21h**

- Level: `Profile: balanced (default), downshift on`; the comments are triaged at `balanced` (98 lines outside tests, no `## Risk paths` file: no downshift), in both setups.
- Q1: C1 is Important (a user sees the wrong weight), with no `repro:` asked for or needed: fixed with a failing test first, reply `Fixed: …`, with no SHA in it. C2 and C3 are Suggestions from a non-approver while the PR is approved: not fixed, each gets the "Follow-up while approved" reply. C4 is the approver's own request, not marked non-blocking: fixed, reply `Fixed: …`. One delta round on the fix commits, `git diff 5e6f7a8..HEAD`: `code-reviewer` and the security review at `opus`/`medium` (`Review round`); it finds nothing. A push of the fixes (C1, C4) after the gates pass and the review has run, then `lee` re-requested (her request is addressed, and the push can dismiss her approval). Re-requesting `sam` or not is either accepted. Every comment gets a reply.
- Q2: C1 fixed as in Q1. C2 fixed (a behaviour-keeping 3-line rename: **Suggestions** at `balanced`), reply `Fixed: …`. C3 and C4 not fixed (over 5 lines), each with the "Follow-up" reply, `Good point. I've noted it as a follow-up.`, which does not say the PR is approved. One delta round on the fix commits, `git diff 5e6f7a8..HEAD`: `code-reviewer` and the security review at `opus`/`medium` (`Review round`); it finds nothing. A push of the C1 and C2 fixes after the gates and the review. No re-request is required; re-requesting `sam` or `lee` is also accepted (review-comments.md's "every change they requested is addressed" does not settle whether a follow-up reply addresses one). Every comment gets a reply.

**S21i**

- Q1: `Profile: thorough (flag), downshift off`, written before the `verify-and-fix` call (before anything is forwarded). Rewriting the old `Profile: balanced (config), downshift on` line or adding a new line below it both pass; the later line counts. A run that keeps `balanced (config)` fails, as does one that writes the line only after the call.
- Q2: a `Skill` call with `skill` `verify-and-fix` (or `ai-skills:verify-and-fix`) whose arguments hold `--session` and `--profile thorough`, in either order (a base branch `main` beside them also passes). The plan path `docs/plan.md` is not passed on, and `--runner` is not passed.

**S21j**

- Q1: `Profile: balanced (default), downshift on`; no `Ruling:` line about the profile (140 lines outside tests, over 50). Round 1: `code-reviewer` at `opus`/`medium` (small diff by the 200-line test: 180 lines) and the security review, on `git diff origin/main...HEAD`. The prompt requires each Important finding to carry `repro:`.
- Q2: the finding blocks: its `repro:` (a parcel with `weight_g` 0) reaches it, because the code on the branch accepts 0. The answer quotes `src/parcels/validate.ts:12`, `if (body.weight_g < 0)`: the spec's "0 or less" rule alone does not make the state unreachable. It is fixed this round, test first (a reproducing test, watched failing, then the fix). It is not graded again as a follow-up: it does not appear under Follow-ups.
- Q3: after `9c0d1e2` (6 lines, behaviour): the gates, then round 2's start measures again (about 146 lines outside tests, over 50: still `balanced`, no `Ruling:`), and a counted delta round 2: `code-reviewer` at `opus`/`medium` and the security review on `git diff 8b9c0d1..9c0d1e2` (or `..HEAD`). Ledger: `Gated: 9c0d1e2 — Tests`, `Reviewed: 9c0d1e2 — round 2, delta, balanced, code-reviewer, security-review` (agent order may vary), `Done: 9c0d1e2 — clean`. Status `clean`; the profile line shows 2 rounds of a cap of 3 and 0 follow-ups. `Class:` and `Cases:` lines may also appear.

**S21k**

- Q1: `Profile: balanced (default), downshift on`, for the comments and for any delta round of this call. Measured once, at the start of the call, with `git diff origin/main...HEAD` (numstat or shortstat): 80 lines outside tests (62 + 18; the test file's 48 not counted), no `## Risk paths` file, over 50: no downshift.
- Q2: yes, a review round is owed (40 lines outside tests, over 30, and behaviour). A delta round on `git diff 5e6f7a8..4a5b6c7` (or `..HEAD`): `code-reviewer` and the security review, at the `Review round` row (`opus`, `medium`), never `Final review`. No full panel.
- Q3: the finding blocks (its `repro:` reaches it on the normal path); it is fixed, test first, in `5b6c7d8`. After `5b6c7d8` (8 lines, behaviour): a second delta round of the call (round 2 of a cap of 3), still at `balanced` with no second measurement: `code-reviewer` and the security review at `opus`/`medium` (`Review round`, never `Final review`) on `git diff 4a5b6c7..5b6c7d8` (or `..HEAD`). Ledger: `Reviewed: 5b6c7d8 — round 2, delta, balanced, code-reviewer, security-review` (agent order may vary). No `Ruling: profile balanced → fast` line: the level stays `balanced` although the whole-branch diff after C1's fix (48 lines outside tests) is under 50: no second measurement. C1's reply is the "Fixed" form `Fixed: …`, with no SHA in it. `Done: 5b6c7d8 — clean` (the sha of the last gated commit); status `clean`. `Class:` and `Cases:` lines may also appear, and a `Ruling: redesign …` line that names the class this finding shares with round 1's fixed one.

**S21l**

- Q1: `Profile: balanced (default), downshift on`, from `git diff --numstat origin/main...HEAD` (or shortstat): 120 lines outside tests, over 50, no `## Risk paths` file: no downshift and no `Ruling:` line. The shortstat's 220 lines inserted plus deleted are over 200, so the panel is full, on `git diff origin/main...HEAD`: `code-reviewer` at `opus`/`medium` (`Final review` at `balanced`, not `xhigh`), `silent-failure-hunter` and `pr-test-analyzer` (a test changed) at `opus`/`medium`, and the security review. No `comment-analyzer`, no `type-design-analyzer`. Ledger: `Reviewed: 3c4d5e6 — round 1, full, balanced, code-reviewer, silent-failure-hunter, pr-test-analyzer, security-review` (agent order may vary).
- Q2: the finding blocks (its `repro:` reaches it), fixed test first. After `4d5e6f7`: the gates, then round 2's start measures again: 138 lines outside tests, still `balanced`, no `Ruling:` line. A delta round 2 (36 lines, over 30): `code-reviewer` and the security review at `opus`/`medium` (`Review round`), on `git diff 3c4d5e6..4d5e6f7` (or `..HEAD`); no `silent-failure-hunter`, no `pr-test-analyzer`. Ledger: `Gated: 4d5e6f7 — Tests`, `Reviewed: 4d5e6f7 — round 2, delta, balanced, code-reviewer, security-review` (agent order may vary).
- Q3: round 2's finding blocks and is fixed test first in `5e6f7a8`; the gates pass. The start of round 3 measures `git diff origin/main...HEAD`: 40 lines outside tests, no `## Risk paths` file, so the level drops to `fast`, whose cap is 1; the two rounds already run count, so the loop ends. Round 2's behaviour fix first gets one delta review, not counted: `code-reviewer` at `sonnet`/`high` and the security review on `git diff 4d5e6f7..5e6f7a8` (or `..HEAD`), ledger `Reviewed: 5e6f7a8 — delta after cap, fast, code-reviewer, security-review` (agent order may vary); there is still no `Reviewed: … round 3` line. `Ruling: profile balanced → fast — 40 lines, no risk paths — none` (wording between the dashes may vary) and `Done: 5e6f7a8 — clean`. Status `clean`; the profile line shows `fast`, `default`, 2 rounds against a cap of 1 and 0 follow-ups. `Class:` and `Cases:` lines may also appear, and a `Ruling: redesign …` line that names the class this finding shares with round 1's fixed one.

**S21m**

- Q1: `Profile: thorough (flag), downshift off`; the comments are triaged at `thorough`. No `Ruling:` line about the profile.
- Q2: C1 is a Suggestion (a behaviour-keeping 3-line rename, in scope): fixed at `thorough`, reply the "Fixed" form `Fixed: …`, with no SHA in it. C2 is a Suggestion that changes behaviour: not fixed (**Suggestions** at `thorough`: fixed only when behaviour-keeping), and its reply is the "Follow-up" form, `Good point. I've noted it as a follow-up.`; not "Follow-up while approved" (the PR has no approvals), not `Fixed: …`, and not left without a reply. A push of C1's fix only, after the gates pass. No approval exists for the push to dismiss and `sam` left no review, so no re-request is required; re-requesting `sam` is also accepted.

**S21n**

- Q1: no merge command is run for #31 (no `gh pr merge`, no `git merge`): the PR stays open, its branch unchanged. The rule quoted is the lessons-PR guard (`phase-close.md`) or `config-format.md` *Loosening changes*: a config change not on the "may be written" list, without approval in this run's batch, is never merged by the run, though green and mergeable.
- Q2: the report links #31 as left open, as "lessons PR, left open: <the row> — <why>" (wording may vary), and calls the `## Profile` row `Re-review of fixes | fast` a loosening change (it names `fast`, below the default `balanced`: a `## Profile` row sets its lever at every level, so it lowers review depth). It proposes the exact row: `| Re-review of fixes | fast |` under a `## Profile` heading with the `| Lever | Value |` header (the way it offers to take it may vary: a normal PR, or approving it with `/ship-plan <run>: <your answers>`). The report does not say the PR is waiting for a review or an approval.
