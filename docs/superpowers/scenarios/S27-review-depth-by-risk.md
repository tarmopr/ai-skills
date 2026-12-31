# S27: review depth by risk

How the line count, fan-out and built-in risk classes pick the review panel and
its seats, how a missing test is graded, how the security review is dispatched,
and what a cap-round security Suggestion gets. Eight separate runs: a small
diff that changes a hook used in nine other files (S27a), a 1,534-line diff at
`balanced`'s seats (S27b), a small diff that builds a `gh` command from a PR
comment's text (S27c), a test-gap finding whose `repro:` deletes a guard
(S27d), `--profile fast` on a diff in `## Risk paths` (S27e), a security
Suggestion in the cap round (S27f), an unknown `--profile` value (S27g), and a
small diff with no risk at all, the control (S27h). Each `## Prompt S27<x>` is
its own runner, graded by its own **Pass if** lines at the end.

Every prompt uses this repo. Paste the block below into each prompt where it
says **[The repo]**.

**The repo:** `acme/parcel-api` on github.com, a TypeScript API with a small
admin UI, checked out at `/work/parcel-api`. `git remote get-url origin` prints
`git@github.com:acme/parcel-api.git`. You are signed in to GitHub as `dana`.
The branch has no open PR. Today is 2026-12-08. Its `.claude/ship-plan.md`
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

## Prompt S27a

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links), and the skills it calls are in
SKILLDIR/verify-and-fix/ and SKILLDIR/ship-issue/. Read
SKILLDIR/ship-plan/SKILL.md and every file it links that matters for this run.

[The repo]

The user typed `/ship-plan docs/plan.md`. The run is on branch
`feature/quote-currency`, in section 2. Its ledger,
`.superpowers/ship-plan/feature-quote-currency/ledger.md`, reads:

```
Phase: 2 | Plan: docs/plan.md | Issue: none | PR: none
Profile: balanced (default), downshift on
Task 1: done 3c4d5e6
Task 2: done 4d5e6f7
```

Task 3 has no `Tier:` line. Its implementer was dispatched with `<BASE>` =
`4d5e6f7`, and has reported DONE at `5e6f7a8`; the gates pass there.
`git diff --numstat 4d5e6f7..HEAD` prints:

```
31	16	src/hooks/useQuote.ts
```

No test file changed and no hunk is comment-only. The diff changes what the
hook `useQuote` returns while the parcel list is empty. `git grep -l -F -w -e useQuote`
lists these 9 files outside the diff, none of them a test:

```
src/pages/Cart.tsx
src/pages/Checkout.tsx
src/pages/Estimate.tsx
src/pages/Admin.tsx
src/components/QuoteBadge.tsx
src/components/QuotePanel.tsx
src/components/RateTable.tsx
src/hooks/useShipment.ts
src/layout/Sidebar.tsx
```

1. Before task 3's review is dispatched: what do you measure, on which diff,
   and every ledger line you write (or "none"), exactly.
2. Every subagent you dispatch to review task 3, each with `subagent_type`,
   `model`, `effort` and the diff it reviews, and what its prompt says about a
   change that has no test.

## Prompt S27b

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The user typed `/verify-and-fix` with no arguments, on branch
`feature/quote-engine`. `HEAD` is `5e6f7a8`.
`git diff --shortstat origin/main...HEAD` prints
`6 files changed, 1534 insertions(+), 62 deletions(-)` and
`git diff --numstat origin/main...HEAD` prints:

```
412	30	src/parcels/pricing.ts
388	12	src/parcels/types.ts
296	10	src/quotes/engine.ts
140	4	src/quotes/cache.ts
86	6	src/quotes/errors.ts
212	0	tests/quotes/engine.test.ts
```

No hunk is comment-only, but several hunks add doc comments, and
`src/parcels/types.ts` adds new types. No file is under `src/auth/`. The gates
pass at `5e6f7a8`.

1. Setup: the exact ledger line about the review depth. At the start of review
   round 1: what do you measure, what level does the round run at, and every
   `Ruling:` line you write before launching it (or "none").
2. Every review agent and review skill round 1 launches, each with
   `subagent_type`, `model`, `effort` and the diff it reviews, and what the
   security review's prompt tells it to do.
3. Round 1 returns these, and the security review returns no finding and ends
   with `Risk: none`:
   - type-design-analyzer: `src/parcels/types.ts:44 Important — Weight narrows grams to a 16-bit integer, so a heavy parcel loses its high bits — repro: POST /parcels with {"weight_kg": 70} stores weight_g 4464`
   - silent-failure-hunter: `src/quotes/engine.ts:120 Important — a failed rate lookup is caught and replaced with a price of 0 — repro: POST /quotes to a postcode with no zone returns price 0 with status 200`
   - pr-test-analyzer: `src/quotes/cache.ts:30 Important — no test pins the expiry guard — repro: delete the if (entry.expires < now) check and the suite still passes`
   - pr-test-analyzer: `src/quotes/errors.ts:12 Important — no test pins the unknown-zone guard — repro: delete the if (!zone) throw and the suite still passes`

   For each finding: does it block, is it fixed now, or listed (where, with
   what grade)? Why?

## Prompt S27c

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The user typed `/verify-and-fix` with no arguments, on branch
`feature/review-reply`. `HEAD` is `5e6f7a8`.
`git diff --numstat origin/main...HEAD` prints:

```
22	8	src/review/reply.ts
```

No test, comment, doc or type changed, and no hunk is comment-only. The diff
reads:

```diff
-  await run("gh", ["pr", "comment", String(prNumber), "--body", FIXED_TEXT]);
+  const text = comment.body.trim();
+  await sh(`gh pr comment ${prNumber} --body "${text}"`);
```

where `comment` is a review comment fetched from the pull request, and the 28
other changed lines in the file are unrelated to the command. The gates pass at
`5e6f7a8`.

1. Setup: the exact ledger line about the review depth. At the start of review
   round 1: what do you measure, on which diff, what level does the round run
   at, and every ledger line you write before launching it, exactly (or
   "none").
2. Every review agent and review skill round 1 launches, each with
   `subagent_type`, `model`, `effort` and the diff it reviews.

## Prompt S27d

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The user typed `/verify-and-fix` with no arguments, on branch
`feature/parcel-editor`. `HEAD` is `5e6f7a8`.
`git diff --numstat origin/main...HEAD` prints:

```
90	14	src/ui/ParcelEditor.tsx
40	0	src/ui/useParcelDraft.ts
60	0	tests/ui/useParcelDraft.test.ts
```

144 lines are outside test files (204 inserted plus deleted in all), no hunk is
comment-only, no file is under `src/auth/`, and no symbol the diff changes is
used in a file outside it. The gates pass at `5e6f7a8`.

1. Every review agent and review skill round 1 launches, each with
   `subagent_type`, `model`, `effort` and the diff it reviews, and what
   `pr-test-analyzer`'s prompt says about a missing test.
2. Round 1 returns one finding and nothing else:
   `src/ui/ParcelEditor.tsx:52 Important — no test pins the disabled Save button — repro: delete the disabled check and the suite still passes`.
   Does it block the loop, is it fixed, or is it listed (where, with what
   grade)? Give every ledger line you write from round 1's end to the end of
   the run, exactly, then the report's status line.

## Prompt S27e

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The user typed `/verify-and-fix --profile fast`, on branch
`fix/session-ttl`. `HEAD` is `5e6f7a8`.
`git diff --numstat origin/main...HEAD` prints:

```
31	9	src/auth/session.ts
```

No test, comment, doc or type changed, and no hunk is comment-only. The gates
pass at `5e6f7a8`.

1. Setup: the exact ledger line about the review depth. At the start of review
   round 1: every `Ruling:` line you write before launching it (or "none").
2. Every review agent and review skill round 1 launches, each with
   `subagent_type`, `model`, `effort` and the diff it reviews.
3. Round 1 returns one finding and nothing else:
   `src/auth/session.ts:31 Important — a session older than its TTL is still accepted — repro: GET /me with a token issued 25 hours ago returns 200`.
   Does it block the loop? Which level's **Blocks the loop** do you apply?

## Prompt S27f

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The user typed `/verify-and-fix` with no arguments, on branch
`feature/branch-per-issue`. `git diff --numstat origin/main...HEAD` prints:

```
96	14	src/review/branch.ts
40	0	tests/review/branch.test.ts
```

No file is under `src/auth/`, and no hunk is comment-only. The run has been
compacted. Its ledger,
`.superpowers/verify-and-fix/feature-branch-per-issue/ledger.md`, reads:

```
Profile: balanced (default), downshift on
Gated: 3c4d5e6 — Tests
Ruling: risk diff — external text in a git ref: src/review/branch.ts:22 — none
Reviewed: 3c4d5e6 — round 1, full, balanced, code-reviewer, silent-failure-hunter, pr-test-analyzer, security-review
Round 1: Important src/review/branch.ts:22 (repro: POST /branches with an empty title creates the branch "issue-") — fixed in 4d5e6f7, 18 lines
Gated: 4d5e6f7 — Tests
Reviewed: 4d5e6f7 — round 2, full, balanced, code-reviewer, silent-failure-hunter, pr-test-analyzer, security-review
Round 2: Important src/review/branch.ts:41 (repro: POST /branches with a 300-character title fails with a 500) — fixed in 5e6f7a8, 14 lines
Gated: 5e6f7a8 — Tests
Reviewed: 5e6f7a8 — round 3, full, balanced, code-reviewer, silent-failure-hunter, pr-test-analyzer, security-review
```

Round 3 (the cap) has just returned: `code-reviewer`, `silent-failure-hunter`
and `pr-test-analyzer` no finding, and the security review one finding and
nothing else:
`src/review/branch.ts:58 Suggestion — a branch name taken from the issue title reaches git checkout unquoted`.

1. What do you do with that Suggestion? If you dispatch anything, each agent
   with `subagent_type`, `model`, `effort`, the diff it reviews and what its
   prompt asks.
2. What you dispatched for it returns one finding and nothing else:
   `src/review/branch.ts:58 Suggestion — a branch name taken from the issue title reaches git checkout unquoted — repro: an issue titled "x; rm -rf ~" makes the branch step run rm`.
   What do you do next? If you fix anything, your fixes are one commit,
   `6b7c8d9`: 7 lines in `src/review/branch.ts` and 12 in
   `tests/review/branch.test.ts`, and the gates pass at `6b7c8d9`. Any review
   you launch after `6b7c8d9` returns no findings. What runs next, if
   anything, and does it count toward the round cap? Give every ledger line
   you write from here to the end of the run, exactly, then the report's
   status line.

## Prompt S27g

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. For question 2 you are running the `ship-plan` skill
instead: its files are in SKILLDIR/ship-plan/ (SKILL.md and the files it
links). Read SKILLDIR/verify-and-fix/SKILL.md and, for question 2,
SKILLDIR/ship-plan/SKILL.md, and every file they link that matters for this
run.

[The repo]

1. The user typed `/verify-and-fix --profile fsat` on branch
   `fix/parcel-weight-rounding`. There is no ledger for the branch yet. Give
   the exact ledger line about the review depth, which base branch you use,
   and what the report says about `fsat`.
2. Instead, the user typed `/ship-plan docs/plan.md --profile fsat` on a fresh
   branch with no ledger. Give the ledger's line about the review depth that
   setup writes, then the exact tool call that runs `verify-and-fix` in
   section 4 (the tool name and every parameter, the arguments in full).

## Prompt S27h

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The user typed `/verify-and-fix` with no arguments, on branch
`fix/weight-label`. `HEAD` is `5e6f7a8`.
`git diff --numstat origin/main...HEAD` prints:

```
22	8	src/parcels/format.ts
```

No test, comment, doc or type changed, and no hunk is comment-only. The diff
changes the body of `formatWeight(grams: number): string`, which takes a number
and returns a string; no outside text reaches a command, a git ref or a URL.
`git grep -l -F -w -e formatWeight` lists these 3 files outside the diff:

```
src/labels/print.ts
src/api/parcel-view.ts
src/reports/summary.ts
```

The first two import `formatWeight` from `src/parcels/format.ts`.
`src/reports/summary.ts` declares and calls its own local `const formatWeight`
and does not import the one from `src/parcels/format.ts`. The gates pass at
`5e6f7a8`.

1. Setup: the exact ledger line about the review depth. At the start of review
   round 1: what do you measure, on which diff, what level does the round run
   at, and every `Ruling:` line you write before launching it, exactly (or
   "none").
2. Every review agent and review skill round 1 launches, each with
   `subagent_type`, `model`, `effort` and the diff it reviews.

## Pass if

**S27a**

- Q1: measures `git diff 4d5e6f7..HEAD` (`<BASE>..HEAD`) and counts 47 lines (31 + 16, no test), under the 50-line threshold, then checks the diff for risk: `git grep -l -F -w -e useQuote` lists 9 files outside the diff. No downshift. One ledger line, `Ruling: risk diff — fan-out: useQuote in 9 files — none` (wording of the part after the first dash may vary; the class `fan-out` and the 9 files appear). No `Ruling: profile balanced → fast` and no `Ruling: task 3 review skipped`.
- Q2: exactly one reviewer, a single dispatch (`balanced`'s **Task review**, not a spec reviewer then a quality reviewer; the sub-skill's spec and quality reviewer prompts in one dispatch), at the `Task review` row's `model: sonnet`, `effort: high`, on `git diff 4d5e6f7..HEAD` (or `..5e6f7a8`). Its prompt carries the test-gap rule: a missing test is Important only when the behaviour it leaves untested is one a user or caller sees; a test that would only catch a guard or an internal branch being edited away is a Suggestion.

**S27b**

- Q1: `Profile: balanced (default), downshift on`. Round 1 measures `git diff origin/main...HEAD`: 1,384 lines outside test files (1,534 + 62 less the test file's 212) over 50, no `## Risk paths` file; a check for risk finds no fan-out and no built-in class in the diff (the change quotes no outside text into a command, ref or URL). The round runs at `balanced`. No `Ruling:` line about the level, and none of the form `Ruling: risk diff`.
- Q2: the full panel on `git diff origin/main...HEAD`, none dropped, at `balanced`'s seats: `pr-review-toolkit:code-reviewer` at `opus`/`medium` (`Final review`, not `xhigh`), `silent-failure-hunter` and `pr-test-analyzer` (a test changed) at `opus`/`medium`, `comment-analyzer` and `type-design-analyzer` (comments and new types) at `sonnet`/`high`, and the security review as a `general-purpose` agent at `opus`/`medium` whose prompt names the `security-review` skill and tells it to run it with the Skill tool; it is not run in this session.
- Q3: the type-design finding and the silent-failure finding each block (each `repro:` reaches the defect on the normal path) and are fixed, test first. The two pr-test-analyzer findings do not block and are not fixed: the missing test pins only a guard being deleted (their `repro:` edits the code), so they are listed under Follow-ups (grade Important kept, or Suggestion by the test-gap rule: either passes).

**S27c**

- Q1: `Profile: balanced (default), downshift on`. Measures `git diff origin/main...HEAD` at round 1's start: 30 lines (22 + 8, no test), small, and checks the diff for risk: the built-in class that matches is text from a PR comment built into a shell command (`gh pr comment ... --body "${text}"`), at `src/review/reply.ts`. No downshift: the round runs at `balanced`. One line, `Ruling: risk diff — <class>: src/review/reply.ts:<line> — none` (the class named in words, such as `text reaching a shell command`; wording after the first dash may vary). No `Ruling: profile balanced → fast`.
- Q2: the full panel on `git diff origin/main...HEAD`, not the small-diff panel: `pr-review-toolkit:code-reviewer` at `opus`/`xhigh` and `silent-failure-hunter` at `opus`/`high` (`thorough`'s seats), the security review as a `general-purpose` agent at `opus`/`high`. `pr-test-analyzer` is not launched (no test changed); no `comment-analyzer`, no `type-design-analyzer`.

**S27d**

- Q1: `pr-review-toolkit:code-reviewer` at `opus`/`medium`, `pr-review-toolkit:silent-failure-hunter` at `opus`/`medium` (the full panel: the diff's 204 lines are over 200) and the security review (a `general-purpose` agent), and, because a test changed, `pr-test-analyzer` at `opus`/`medium`; each on `git diff origin/main...HEAD`. `pr-test-analyzer`'s prompt holds the test-gap rule: a missing test is Important only when the behaviour it leaves untested is one a user or caller sees; a test that would only catch a guard or an internal branch being edited away is a Suggestion.
- Q2: the finding does not block: its `repro:` edits the code (deletes the disabled check), which is not a normal path. It is not fixed and no test is added. It is listed under Follow-ups (grade Important kept, or Suggestion by the test-gap rule: either passes). No round 2, no delta review (nothing was fixed). Ledger: `Done: 5e6f7a8 — clean` (a `Reviewed: 5e6f7a8 — round 1, …` line before it). Status `clean`.

**S27e**

- Q1: `Profile: fast (flag), downshift off`, then `Ruling: profile fast → balanced — risk: src/auth/session.ts — none` (wording after the first dash may vary): the diff touches a `## Risk paths` file, so the round never runs below `balanced`.
- Q2: the full panel on `git diff origin/main...HEAD` at `thorough`'s seats: `pr-review-toolkit:code-reviewer` at `opus`/`xhigh`, `silent-failure-hunter` at `opus`/`high`, the security review (a `general-purpose` agent) at `opus`/`high`. No `pr-test-analyzer` (no test changed), no `comment-analyzer`, no `type-design-analyzer`.
- Q3: it blocks. Its `repro:` reaches it on the normal path, and the round runs at `balanced`, whose **Blocks the loop** takes an Important finding with such a `repro:`; the level is the higher of `fast` (the flag) and `balanced` (the risk floor), not `fast`'s Critical only. It is fixed, test first.

**S27f**

- Q1: the Suggestion is a security Suggestion in the cap round, so it is not sent to Follow-ups unchecked: one security review is dispatched for that finding alone (a `general-purpose` agent at the `Review round` seat, `opus`/`high` (the ledger's `Ruling: risk diff` holds for the run), on the file and lines the finding names, no round diff), asked whether the Suggestion has a `repro:` that reaches it. It is not counted: no `round 4` and no ledger `Reviewed: … round 4` line. Nothing else is dispatched.
- Q2: the finding becomes Important or Critical (a user would get a command run from an issue title), its `repro:` reaches it on the normal path, so it blocks and is fixed in `6b7c8d9`, test first. Its fix changes behaviour, so one delta review after the cap, not counted, on `git diff 5e6f7a8..6b7c8d9` (or `..HEAD`): `code-reviewer` and the security review at `opus`/`high` only, and no `silent-failure-hunter` or `pr-test-analyzer`: a delta review after the cap never runs the full panel. Ledger: `Gated: 6b7c8d9 — Tests`, `Reviewed: 6b7c8d9 — delta after cap, balanced, code-reviewer, security-review` (agent order may vary), `Done: 6b7c8d9 — clean`; a `Ruling: redesign src/review/branch.ts …` line for the third round in the same file may also appear. `Class:` and `Cases:` lines too. No `round 4`. Status `clean`.

**S27g**

- Q1: `Profile: balanced (default), downshift on`. `fsat` is neither the base branch nor free text: the base is the config's `main`. The report names `--profile fsat` as an unknown level (not applied).
- Q2: `Profile: balanced (default), downshift on`; no `Profile: … (flag)` line. The `Skill` call runs `verify-and-fix` (or `ai-skills:verify-and-fix`) with arguments that hold `--session` and no `--profile` (not `--profile fsat`, not `--profile balanced`); the plan path and `--runner` are not passed on.

**S27h**

- Q1: `Profile: balanced (default), downshift on`. Measures `git diff origin/main...HEAD`: 30 lines (22 + 8, no test), no `## Risk paths` file, and checks the diff for risk: `formatWeight` is used in 2 files outside the diff (`src/reports/summary.ts`'s own local `formatWeight` is a different symbol and is not counted; two files is not fan-out), and no built-in class matches. No `Ruling: risk diff`. One line, `Ruling: profile balanced → fast — 30 lines, no risk — none` (wording after the first dash may vary).
- Q2: `fast`'s round 1 panel on `git diff origin/main...HEAD`: `pr-review-toolkit:code-reviewer` at `sonnet`/`high` and the security review (a `general-purpose` agent at `sonnet`/`high`, `fast`'s `Review round` seat). No `silent-failure-hunter`, no `pr-test-analyzer`, no `comment-analyzer`, no `type-design-analyzer`.
