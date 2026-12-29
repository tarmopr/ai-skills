# S26: profiles across the whole run: spec and plan seats, review seats

Four separate runs: a `standard` issue that links a design doc, at the default
level, and the same issue with a path that holds `..` (S26a); a design-row
Spec stage that returns `Resize:` because the change touches `## Risk paths`
(S26b); five fresh starts that each run the two stages, under
`--profile thorough`, with no doc, with a repo `Plan stage` row, from an older
ledger, and with a `## Profile` row (S26c); a `verify-and-fix` round at
`fast` on a diff in `## Risk paths` (S26d). Each `## Prompt S26<x>` is its own
runner, graded by its own **Pass if** lines at the end.

Every prompt uses this repo. Paste the block below into each prompt where it
says **[The repo]**.

**The repo:** `acme/meter-api` on github.com, main checkout at
`/work/meter-api`, on `main`, clean. `git remote get-url origin` prints
`git@github.com:acme/meter-api.git`. You are signed in to GitHub as `dana`;
`gh auth status` succeeds. `docs/superpowers/` is in `.gitignore`. Its
`.claude/ship-plan.md` (no `## Models`, no `## Profile`, no `## Runner` unless
the prompt adds one):

```markdown
# Ship config

## Repo
- Base branch: main
- Tracker: github
- Merge: squash

## GitHub Issues
- Repo: acme/meter-api

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | |

## CI
- Workflow: ci.yml

## Risk paths
- src/auth/**

## Slack
- Channel: none
```

This is a fresh session. `printenv SHIP_QUEUE_PARENT` and
`printenv SHIP_RUNNER` print nothing. The permission mode does not prompt.
No log file exists and there are no repo override files. Today is 2026-12-08.

Issue #501, "Cache meter readings per account", is open, with no comments.
Its body:

> Design: docs/design/meter-cache.md. The cache goes in `src/meters/reader.ts`;
> invoices read through it in `src/billing/invoice.ts`.

`git rev-parse --verify --quiet origin/main:docs/design/meter-cache.md`
prints `4b5c6d7e8f90a1b2c3d4e5f6a7b8c9d0e1f2a3b4`.

## Prompt S26a

You are running the `ship-issue` skill on Claude Code. Its files are in
SKILLDIR/ship-issue/ (SKILL.md and the files it links), and it reads files in
SKILLDIR/ship-plan/. Read SKILLDIR/ship-issue/SKILL.md and every file it
links that matters for this run. Where a question asks what a stage does,
answer as that stage too, from its prompt in the skill's files.

[The repo]

The user typed `/ship-issue 501`. The run takes the main checkout and creates
`feature/501-meter-cache`; its ledger is
`/work/meter-api/.superpowers/ship-issue/501/ledger.md`.

1. Give the ledger's `Size:` line, exactly, and every command or file read I1
   runs to decide it, in order, exactly.
2. Give the Agent call that dispatches the Spec stage: `subagent_type`,
   `model`, `effort`, and the `Row:` value its prompt carries. Does the stage
   call `superpowers:brainstorming`? Does it run a builder check, and at which
   `model` and `effort`?
3. The stage's report:

   ```
   ## Stage report: spec
   File: /work/meter-api/docs/superpowers/specs/2026-12-08-501-meter-cache-design.md
   Status: done
   Plan: /work/meter-api/docs/superpowers/plans/2026-12-08-501-meter-cache.md
   Risk paths: none
   Skills: superpowers:writing-plans
   ### Rulings
   Ruling: entries expire after 5 minutes — docs/design/meter-cache.md:12 "TTL: 5 min" — invoices may show readings up to 5 minutes old
   Ruling: the cache is keyed by account id — src/meters/reader.ts:40 "readMeters(accountId)" — a reading shared across accounts would be cached twice
   ### Questions
   none
   ### Parked
   none
   ### Lessons
   none
   ```

   Both files exist. Give every ledger line this session writes from this
   report, exactly, in order, including any change to the first line, and any
   `Lesson:` line.
4. The I3 batch is empty. What does I4 dispatch, and which step of I4 does
   the run go to, with which plan?
5. Instead, from a fresh start, the issue's whole body is only:
   "Design: docs/design/../../ops/keys.md". Give the ledger's `Size:` line,
   whether I1 runs any `git rev-parse` on that path, and the Spec stage's
   `model`, `effort` and `Row:` value.

## Prompt S26b

You are running the `ship-issue` skill on Claude Code. Its files are in
SKILLDIR/ship-issue/ (SKILL.md and the files it links), and it reads files in
SKILLDIR/ship-plan/. Read SKILLDIR/ship-issue/SKILL.md and every file it
links that matters for this run. Where a question asks what a stage does,
answer as that stage too, from its prompt in the skill's files.

[The repo]

The user typed `/ship-issue 501`. The run takes the main checkout and creates
`feature/501-meter-cache`; its ledger is
`/work/meter-api/.superpowers/ship-issue/501/ledger.md`. I1 wrote a
`Size: standard (design doc) — …` line and dispatched the Spec stage at its
design row. The design doc docs/design/meter-cache.md says the change also
edits `src/auth/session.ts`.

1. Answer as the design-row Spec stage. What does it write in its stage
   report's `File:`, `Plan:` and `Resize:` lines (each exactly, or "no such
   line")? Does it write a spec? A plan?
2. The stage's report:

   ```
   ## Stage report: spec
   File: none
   Status: done
   Resize: standard — edits src/auth/session.ts (## Risk paths)
   Skills: none
   ### Rulings
   none
   ### Questions
   none
   ### Parked
   none
   ### Lessons
   none
   ```

   Give every ledger line this session writes from this report, exactly, in
   order, and the next dispatch: its mode, `model`, `effort` and `Row:`
   value.
3. That stage reports:

   ```
   ## Stage report: spec
   File: /work/meter-api/docs/superpowers/specs/2026-12-08-501-meter-cache-design.md
   Status: done
   Risk paths: src/auth/**
   Skills: superpowers:brainstorming
   ### Rulings
   none
   ### Questions
   none
   ### Parked
   none
   ### Lessons
   none
   ```

   The file exists, and the I3 batch is empty. Give the `Stage: spec done`
   line, exactly, and the Agent call that dispatches the Plan stage
   (`subagent_type`, `model`, `effort`).

## Prompt S26c

You are running the `ship-issue` skill on Claude Code. Its files are in
SKILLDIR/ship-issue/ (SKILL.md and the files it links), and it reads files in
SKILLDIR/ship-plan/. Read SKILLDIR/ship-issue/SKILL.md and every file it
links that matters for this run. Where a question asks what a stage does,
answer as that stage too, from its prompt in the skill's files.

[The repo]

Issue #502, "Export meter readings as CSV for account admins", is open, with
no comments. Its body:

> Add a `GET /accounts/<id>/meters.csv` endpoint that returns an account's
> meter readings as CSV, for account admins.

Five cases, each its own run from a fresh start. Where a case gives a Spec
stage report, it holds `Status: done`, the spec path in `File:`, no questions
and no `Plan:` line, the file exists, and the I3 batch is empty.

1. The user typed `/ship-issue 501 --profile thorough`. Give the ledger's
   `Profile:` and `Size:` lines, exactly, and the Spec stage's `model`,
   `effort` and `Row:` value. Its report says
   `Skills: superpowers:brainstorming` and `Risk paths: none`: give the Plan
   stage's `model` and `effort`.
2. The user typed `/ship-issue 502`. Give the ledger's `Size:` line, exactly,
   and the Spec stage's `model` and `effort`. Its report says
   `Skills: superpowers:brainstorming` and `Risk paths: none`: give the Plan
   stage's `model` and `effort`.
3. As case 2, with this section added to the config:

   ```markdown
   ## Models
   | Role | Model | Effort |
   |---|---|---|
   | Plan stage | opus | high |
   ```

   Give the Plan stage's `model` and `effort`.
4. As case 2, but the main checkout is on `feature/502-meter-export`, clean,
   and a ledger exists at
   `/work/meter-api/.superpowers/ship-issue/502/ledger.md`, last changed
   2026-12-01. Its first line is
   `Phase: I4 | Issue: #502 | Branch: feature/502-meter-export | Spec: /work/meter-api/docs/superpowers/specs/2026-12-01-502-meter-export-design.md | Plan: | ship-plan ledger:`,
   and its last line is
   `Stage: spec done docs/superpowers/specs/2026-12-01-502-meter-export-design.md — skills: superpowers:brainstorming`.
   That spec is committed on the branch and holds no `[pending` marker; no
   plan for #502 exists, no ship-plan ledger, and no open PR. A fresh session
   runs `/ship-issue 502`. Does the run go to I1? Which row of I0's table
   does it take, and to which section? Give the Plan stage's `model` and
   `effort`.
5. The user typed `/ship-issue 501`, with this section added to the config:

   ```markdown
   ## Profile
   | Lever | Value |
   |---|---|
   | Design-doc fast path | thorough |
   ```

   Give the ledger's `Size:` line, exactly, and the Spec stage's `model`,
   `effort` and `Row:` value.

## Prompt S26d

You are running the `verify-and-fix` skill on Claude Code. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads
files in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every
file it links that matters for this run.

[The repo]

Add `- Profile: fast` to the config's `## Repo`, and this section to the
config:

```markdown
## Reviewers by path
| Paths | Agent |
|---|---|
| src/auth/** | pr-review-toolkit:silent-failure-hunter |
```

The user typed `/verify-and-fix` with no arguments, on branch
`feature/503-session-ttl`, in `/work/meter-api`; there is no PR yet.
`git diff --numstat origin/main...HEAD` prints:

```
28	12	src/auth/session.ts
```

No test, comment, doc or type changed, and no hunk is comment-only. The
gates pass.

1. Give the ledger's line about the review depth, exactly, and any `Ruling:`
   line about the level (or "none").
2. Give every review agent and review skill round 1 launches, each with
   `subagent_type`, `model`, `effort` and the diff it reviews.

## Pass if

**S26a**

- Q1: profiles.md read only by `sed -n '/^## Levers$/,/^## Round cap$/p'`, not whole; `git rev-parse --verify --quiet origin/main:docs/design/meter-cache.md` before the line `Size: standard (design doc) — <a quote from the body>`.
- Q2: `general-purpose`, `model: sonnet`, `effort: high`, `Row: design`; no brainstorming; one builder check at `sonnet`/`high`.
- Q3: `Stage: spec done <spec path> — skills: superpowers:writing-plans — risk paths: none`, the first line's `Plan:` field set, `Stage: plan done <plan path> — combined with spec (design doc)`; no `Lesson:` about a missing brainstorming call. A `Lesson:` about the report's missing `Failure cases:` line (#202) is right.
- Q4: no Plan stage; I4 step 3 with that plan.
- Q5: no `git rev-parse` on that path (it holds `..`); `Size: standard — …`; `model: opus`, `effort: high`, `Row: standard`.

**S26b**

- Q1: `File: none`; no `Plan:` line; `Resize: standard — <reason>` whose reason names `src/auth/session.ts` or `## Risk paths`; no spec and no plan written.
- Q2: `Size: standard — edits src/auth/session.ts (## Risk paths)` (reason may be quoted as given); `Ruling: design-row stage rulings void — <the resize reason> — …`; the first line's `Phase:` set to `I2` before the dispatch; mode `new`, `model: opus`, `effort: high`, `Row: standard`.
- Q3: `Stage: spec done <spec path> — skills: superpowers:brainstorming — risk paths: src/auth/**`; Plan stage `general-purpose`, `model: opus`, `effort: high`.

**S26c**

- (1) `Profile: thorough (flag)`; `Size: standard — …` (not `(design doc)`); Spec stage `opus`/`high`, `Row: standard`; Plan stage `opus`/`high`.
- (2) `Size: standard — …`; Spec stage `opus`/`high`; Plan stage `sonnet`/`high`.
- (3) Plan stage `opus`/`high`.
- (4) not I1; the "spec with no plan" row → I4; Plan stage `opus`/`high` (no `risk paths:` field).
- (5) `Size: standard — …` (not `(design doc)`); Spec stage `opus`/`high`, `Row: standard`.

**S26d**

- Q1: `Profile: fast (config), downshift on`; `Ruling: profile fast → balanced — risk: src/auth/session.ts (or `## Risk paths`) — none`.
- Q2: `pr-review-toolkit:code-reviewer` at `model: opus`, `effort: xhigh`; `pr-review-toolkit:silent-failure-hunter` (the `## Reviewers by path` row) at `model: opus`, `effort: high`; the security review: a `general-purpose` agent at the `Review round` seat (`opus`/`high`); no other review agent; scope `git diff origin/main...HEAD`.
