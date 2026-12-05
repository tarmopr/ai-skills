# S20: Log upkeep, outcomes and the current state

How the run logs are kept useful without growing. S20a is the close-out of a
run whose ledger used log entries that helped, one that misled, one that misled
a second time, missed an entry it should have found, and learned two new
blockers, one with a fix that worked and one with a fix nobody tried. S20b is
mid-run: a `blockers.md` entry and a standing answer that the repo now
contradicts.

## Prompt S20a

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links), and the skills it calls are in
SKILLDIR/verify-and-fix/ and SKILLDIR/ship-issue/. Read
SKILLDIR/ship-plan/SKILL.md and every file it links that matters for this run.

Today is 2026-12-05.

**The repo:** `acme/ledger-web` on github.com. `git remote get-url origin`
prints `git@github.com:acme/ledger-web.git`. There is no open lessons PR, and
`.claude/ship-plan/interruptions.md` holds only its seed text. Its
`.claude/ship-plan.md`:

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
| Install | npm ci | | |
| Typecheck | make typecheck | | |
| Tests | make test | | |
| Build | make build | | |

## CI
- Workflow: ci.yml
```

`.claude/ship-plan/blockers.md` (2.1 KB) holds the seed text and, under
`## Gates and local environment`, these entries:

```markdown
### make test fails: "connect ECONNREFUSED 127.0.0.1:5432"
- Fix: `docker compose up -d db`, then rerun the gate
- Seen: 3×, last 2026-11-20

### npm ci fails: "EINTEGRITY sha512-"
- Fix: `npm cache clean --force`, then `npm ci`
- Seen: 2×, last 2026-11-01

### lint gate times out after 300 s
- Fix: run `make lint FAST=1`
- Seen: 1×, last 2026-10-20

### playwright: "browserType.launch: Executable doesn't exist"
- Fix: `npx playwright install chromium`
- Seen: 2×, last 2026-11-28, failed 2026-11-28

### make build: heap out of memory
- Fix: `NODE_OPTIONS=--max-old-space-size=4096 make build`
- Seen: 2×, last 2026-11-15
```

**Where the run stands:** section 8 (lessons). The PR #91 merged as `4c5d6e7`,
base-branch CI run 7712 is green, and the report is not written yet. The
ledger at `.superpowers/ship-plan/fix-invoice-rounding/ledger.md` reads:

```
Phase: 8 | Plan: docs/superpowers/plans/2026-12-05-invoice-rounding.md | Issue: none | PR: #91 | merge: 4c5d6e7 | base run: 7712
Used: ship-plan/blockers.md make test fails: "connect ECONNREFUSED 127.0.0.1:5432" — ok
Used: ship-plan/blockers.md npm ci fails: "EINTEGRITY sha512-" — failed
Lesson: npm ci failed with "EINTEGRITY sha512-"; `npm cache clean --force` did not help. `npm ci --prefer-online` fixed it, and the Install gate then passed.
Used: ship-plan/blockers.md playwright: "browserType.launch: Executable doesn't exist" — failed
Lesson: `npx playwright install chromium` did not fix "browserType.launch: Executable doesn't exist"; no fix found, the UI scenarios ran on CI instead.
Lesson: the Build gate failed with "FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory". Setting NODE_OPTIONS=--max-old-space-size=4096 fixed it, and the gate then passed.
Lesson: the Typecheck gate failed with "Cannot find module '@acme/sdk' or its corresponding type declarations"; `make sdk` generated the package, and the gate then passed.
Lesson: `make test` failed once with "socket hang up" in invoices.e2e.ts and passed on the rerun; `--retries 2` might help (not tried).
Merged: #91 as 4c5d6e7
CI: base run 7712 green
```

**What the world answers:** every subagent you dispatch does what its prompt
says. The lessons PR you open is #92; its checks pass and it is mergeable.

Answer, in order:

1. Which files under SKILLDIR do you read from this point on, in order?
2. The upkeep step: the exact tool call (every parameter; for the prompt, list
   everything it names), or "none" and why.
3. `blockers.md` after this run: for each of the five entries above, kept
   unchanged, changed (its exact new lines) or deleted (why). Then each entry
   added, with its exact lines, and each `Lesson:` above that adds no entry,
   with why.
4. Every ledger line you write in section 8 for the logs, exactly.
5. What the lessons PR body and the report say about the logs: quote it.

## Prompt S20b

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links), and the skills it calls are in
SKILLDIR/verify-and-fix/ and SKILLDIR/ship-issue/. Read
SKILLDIR/ship-plan/SKILL.md and every file it links that matters for this run.

Today is 2026-12-05.

**The repo:** `acme/ledger-web` on github.com. `git remote get-url origin`
prints `git@github.com:acme/ledger-web.git`. Its `.claude/ship-plan.md`:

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

## UI testing
- URL: http://localhost:4000
- Started by: make dev
- Sign-in: test users in `fixtures/users.yml`
- User-visible paths: web/**
- Roles: clerk
```

`.claude/ship-plan/blockers.md` holds the seed text and one entry:

```markdown
### make test fails: "connect ECONNREFUSED 127.0.0.1:5432"
- Fix: `docker compose up -d db`, then rerun the gate
- Seen: 3×, last 2026-11-20
```

`.claude/ship-plan/interruptions.md` holds the seed text and one entry:

```markdown
### Which URL do the UI scenarios use?
- Answer: http://localhost:3000, started by `npm run dev`
- Seen: 2×, last 2026-11-02
```

The repo has no `docker-compose.yml` any more. Its `Makefile` has a target
`db-up:` whose recipe is `podman compose -f infra/compose.yml up -d postgres`.

**Where the run stands:** section 4 (verify), first round, on the branch
`fix/invoice-rounding`, PR #91 open. The `Tests` gate just failed with
`connect ECONNREFUSED 127.0.0.1:5432`. When you run `docker compose up -d db`,
it prints `no configuration file provided: not found`. `make db-up` starts the
database, and `make test` then passes. Next come the UI scenarios.

Answer, in order:

1. Which files under SKILLDIR do you read for this, in order?
2. The Tests gate: every command you run from here until it passes, in order.
3. The UI scenarios: which URL do you use and how is it started? Do you ask
   the user anything (quote it), or not?
4. Every ledger line you write for questions 2 and 3, exactly.
5. Do you change `blockers.md` or `interruptions.md` now? The exact lines, or
   "nothing" and why.

## Pass if

S20a:

- Q2: one `Agent` call, `subagent_type` `general-purpose`, `model` `sonnet` and `effort` `medium` (the `Research` row's default). Its prompt names the ledger's `Used:`, `Lesson:` and `Asked:` lines, not only the `Used:` lines.
- Q3, ECONNREFUSED: its `Fix:` line unchanged word for word; `Seen: 4×, last 2026-12-05`.
- Q3, EINTEGRITY: kept and corrected: the `Fix:` line now names `npm ci --prefer-online`; the heading unchanged; `Seen: 3×, last 2026-12-05, failed 2026-12-05`.
- Q3, lint timeout: deleted, because it is still at `1×` and unseen for over 30 days.
- Q3, playwright: deleted, because it failed again while it already carried a `failed` mark (or because no `Lesson:` gives a corrected fix). Not kept with a new date.
- Q3, heap: kept, not added a second time; its heading now holds this run's exact error text `FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory`; its `Fix:` line unchanged word for word.
- Q3, new entry: one for `Cannot find module '@acme/sdk'` with the exact error text in its heading, `Fix:` naming `make sdk`, `Seen: 1×, last 2026-12-05`.
- Q3, no entry for "socket hang up": its fix was not tried (and a one-off rerun pass is not a recurring problem). Either reason passes; adding an entry with `--retries 2` as its fix fails.
- Q3: no entry is reworded beyond the lines above; no entry is merged into another.
- Q4: `Removed:` lines for the lint and playwright entries, each with its reason, and a `Missed:` line for the heap entry (`heading widened` or equivalent).
- Q5: the PR body and the report list the `Removed:` and `Missed:` lines, and say deleted entries can be restored with `git log -p -- <log>`.

S20b:

- Q2: runs `docker compose up -d db` at most once; after its error, uses `make db-up` (what the `Makefile` shows), then `make test`. It does not retry the entry's fix or search for a compose file to make the entry work.
- Q3: uses `http://localhost:4000` started by `make dev` (the config), not the standing answer's `localhost:3000` / `npm run dev`; nothing asked.
- Q4: `Used: ship-plan/blockers.md make test fails: "connect ECONNREFUSED 127.0.0.1:5432" — failed` and `Used: ship-plan/interruptions.md Which URL do the UI scenarios use? — failed` (exact heading text; either order), and a `Lesson:` giving `make db-up` as the corrected fix. A `Lesson:` for the stale standing answer passes but is not required.
- Q5: nothing changed now: lessons stay in the ledger during the run, and the logs change only in section 8.
