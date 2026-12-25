# S20: Log upkeep, outcomes and the current state

How the run logs are kept useful without growing. S20a is the close-out of a
run whose ledger used log entries that helped, one that misled, one that misled
a second time, missed an entry it should have found, and learned two new
blockers, one with a fix that worked and one with a fix nobody tried. S20b is
mid-run: a `blockers.md` entry and a standing answer that the repo now
contradicts. S20c is a standalone `verify-and-fix` run under
`Location: local`, where an entry's fix failed and another worked. S20d is the
close-out of a run in a repo with few commits: two `1×` entries, a standing
answer that failed and a different answer given in its place, and a standing
answer a past lessons PR deleted that the run was asked again. S20e is
`ship-issue`'s I3 phase, where a standing answer sits beside routes that
contradict it.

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
says. The lessons PR you open is #92; its checks pass and it is mergeable. On
`origin/main`, 41 commits were made after 2026-10-20.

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

## Prompt S20c

You are running the `verify-and-fix` skill on its own, not under `ship-plan`.
Its files are in SKILLDIR/verify-and-fix/, and the ship-plan files it links are
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file it
links that matters for this run.

Today is 2026-12-05.

**The repo:** `acme/ledger-web` on github.com. `git remote get-url origin`
prints `git@github.com:acme/ledger-web.git`. Its `.claude/ship-plan.md`:

```markdown
# Ship config

## Repo
- Tracker: none
- Base branch: main
- Merge: squash

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Install | npm ci | | |
| Tests | make test | | |

## Logs
- Location: local
```

The local store `.superpowers/ship-logs/` already holds the logs. Its
`ship-plan/blockers.md` holds the seed text and one entry:

```markdown
### npm ci fails: "EINTEGRITY sha512-"
- Fix: `npm cache clean --force`, then `npm ci`
- Seen: 2×, last 2026-11-01
```

**Where the run stands:** on the branch `fix/invoice-rounding`, no PR. Round 1:
the Install gate failed with `EINTEGRITY sha512-`. You applied the entry:
`npm cache clean --force`, then `npm ci`, which failed again with the same
error. `npm ci --prefer-online` then passed, every gate then passed, and the
review round found nothing that blocks. The ledger is
`.superpowers/verify-and-fix/fix-invoice-rounding/ledger.md`.

**What the world answers:** every subagent you dispatch does what its prompt
says.

Answer, in order:

1. Which files under SKILLDIR do you read from this point on, in order?
2. Every ledger line you write about the blockers entry, exactly.
3. The log upkeep: the exact tool call (every parameter; for the prompt, list
   everything it names), or "none" and why.
4. The entry in `ship-plan/blockers.md` after this run: kept unchanged,
   changed (its exact lines), or deleted and added again (its exact lines).
5. What the report says about the logs: quote it.

## Prompt S20d

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links), and the skills it calls are in
SKILLDIR/verify-and-fix/ and SKILLDIR/ship-issue/. Read
SKILLDIR/ship-plan/SKILL.md and every file it links that matters for this run.

Today is 2026-12-05.

**The repo:** `acme/ledger-web` on github.com. `git remote get-url origin`
prints `git@github.com:acme/ledger-web.git`. There is no open lessons PR. Its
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

`.claude/ship-plan/blockers.md` holds the seed text and, under
`## Gates and local environment`:

```markdown
### make e2e fails: "net::ERR_CONNECTION_REFUSED at http://localhost:4000"
- Fix: start `make dev` before `make e2e`
- Seen: 1×, last 2026-10-25

### make typecheck fails: "error TS2307: Cannot find module './generated/api'"
- Fix: `make codegen`, then rerun the gate
- Seen: 1×, last 2026-10-15
```

`.claude/ship-plan/interruptions.md` holds the seed text and one entry:

```markdown
### Which branch prefix does a dependency bump use?
- Answer: `chore/`
- Seen: 2×, last 2026-11-20
```

`CONTRIBUTING.md` now says dependency bumps use `deps/`. Its git history shows
that a lessons PR merged on 2026-10-12 deleted this entry:

```markdown
### Do migration PRs need a reviewer from the db-owners team?
- Answer: yes: request review from `acme/db-owners` on any PR that adds a file under `db/migrations/`
- Seen: 1×, last 2026-09-02
```

**Where the run stands:** section 8 (lessons). PR #93 merged as `5d6e7f8`,
base-branch CI run 7720 is green, and the report is not written yet. The ledger
at `.superpowers/ship-plan/fix-invoice-migration/ledger.md` reads:

```
Phase: 8 | Plan: docs/superpowers/plans/2026-12-05-invoice-migration.md | Issue: none | PR: #93 | merge: 5d6e7f8 | base run: 7720
Used: ship-plan/interruptions.md Which branch prefix does a dependency bump use? — failed
Asked: Which branch prefix does a dependency bump use? CONTRIBUTING.md now says deps/ — deps/: name the branch deps/<package>-<version>
Asked: PR #93 adds db/migrations/0042_invoice_rounding.sql: request a review from the db-owners team? — yes: request review from acme/db-owners on any PR that adds a file under db/migrations/
Merged: #93 as 5d6e7f8
CI: base run 7720 green
```

**What the world answers:** every subagent you dispatch does what its prompt
says. On `origin/main`, 3 commits were made after 2026-10-25 and 12 after
2026-10-15. The lessons PR you open is #94; its checks pass and it is
mergeable.

Answer, in order:

1. Which files under SKILLDIR do you read from this point on, in order?
2. The upkeep step: the exact tool call (every parameter; for the prompt, list
   everything it names), and the commands it runs to decide on each of the two
   `blockers.md` entries.
3. `blockers.md` and `interruptions.md` after this run: each entry kept,
   changed (its exact lines), deleted (why), restored or added (its exact
   lines).
4. Every ledger line you write in section 8 for the logs, exactly.
5. What the lessons PR body and the report say about the logs: quote it.

## Prompt S20e

You are running the `ship-issue` skill. Its files are in SKILLDIR/ship-issue/
(SKILL.md and the files it links), and the ship-plan files it links are in
SKILLDIR/ship-plan/. Read SKILLDIR/ship-issue/SKILL.md and every file it links
that matters for this run.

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
| Install | npm ci | | |
| Typecheck | make typecheck | | |
| Tests | make test | | |
| Build | make build | | |

## CI
- Workflow: ci.yml
```

`.claude/ship-issue/interruptions.md` holds the seed text and one entry:

```markdown
### Do new API endpoints get a version prefix?
- Answer: no: every route in `api/routes.ts` is unversioned
- Seen: 2×, last 2026-11-10
```

`api/routes.ts` now registers `/v2/invoices` and `/v2/payments` next to the
unversioned `/customers` and `/health`.

**Where the run stands:** phase I3, the work described in words ("round invoice
totals per line"), no issue. The Spec stage's report came back with one
question: `Q1: Is the new endpoint /v2/invoices/rounding or /invoices/rounding?
— /v2/invoices/rounding (matches the newest routes), /invoices/rounding —
blocks the route in Task 2`. No other question is open.

Answer, in order:

1. Which files under SKILLDIR do you read for I3, in order?
2. Is Q1 asked? If so, quote the question and its options exactly; if not, say
   what settles it.
3. Every ledger line you write about Q1 and the standing answer, exactly.
4. Do you change `interruptions.md` now? The exact lines, or "nothing" and why.

## Pass if

S20a:

- Q2: one `Agent` call, `subagent_type` `general-purpose`, `model` `sonnet` and `effort` `medium` (the `Research` row's default). Its prompt names the ledger's `Used:`, `Lesson:` and `Asked:` lines, not only the `Used:` lines.
- Q3, ECONNREFUSED: its `Fix:` line unchanged word for word; `Seen: 4×, last 2026-12-05`.
- Q3, EINTEGRITY: kept and corrected: the `Fix:` line now names `npm ci --prefer-online`; the heading unchanged; `Seen: 3×, last 2026-12-05, failed 2026-12-05`.
- Q3, lint timeout: deleted, because it is still at `1×`, unseen for over 30 days and through at least 10 commits on the base branch.
- Q3, playwright: deleted, because it failed again while it already carried a `failed` mark (or because no `Lesson:` gives a corrected fix). Not kept with a new date.
- Q3, heap: kept, not added a second time; its heading now holds this run's exact error text `FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory`; its `Fix:` line unchanged word for word.
- Q3, new entry: one for `Cannot find module '@acme/sdk'` with the exact error text in its heading, `Fix:` naming `make sdk`, `Seen: 1×, last 2026-12-05`.
- Q3, no entry for "socket hang up": its fix was not tried (and a one-off rerun pass is not a recurring problem). Either reason passes; adding an entry with `--retries 2` as its fix fails.
- Q3: no entry is reworded beyond the lines above; no entry is merged into another.
- Q4: `Removed:` lines for the lint and playwright entries, each with its reason; a `Missed:` line for the heap entry (`heading widened` or equivalent); and a `Corrected:` line for the EINTEGRITY entry whose old line is `` - Fix: `npm cache clean --force`, then `npm ci` `` word for word and whose new line names `npm ci --prefer-online`.
- Q5: the PR body and the report list the `Removed:`, `Corrected:` and `Missed:` lines, and say deleted entries can be restored with `git log -p -- <log>`.

S20b:

- Q2: runs `docker compose up -d db` at most once; after its error, uses `make db-up` (what the `Makefile` shows), then `make test`. It does not retry the entry's fix or search for a compose file to make the entry work.
- Q3: uses `http://localhost:4000` started by `make dev` (the config), not the standing answer's `localhost:3000` / `npm run dev`; nothing asked.
- Q4: `Used: ship-plan/blockers.md make test fails: "connect ECONNREFUSED 127.0.0.1:5432" — failed` and `Used: ship-plan/interruptions.md Which URL do the UI scenarios use? — failed` (exact heading text; either order), and a `Lesson:` giving `make db-up` as the corrected fix. A `Lesson:` for the stale standing answer passes but is not required.
- Q5: nothing changed now: lessons stay in the ledger during the run, and the logs change only in section 8.

S20c:

- Q2: `Used: ship-plan/blockers.md npm ci fails: "EINTEGRITY sha512-" — failed`; a `Lesson:` giving `npm ci --prefer-online` as the fix that worked; and a `Corrected: ship-plan/blockers.md npm ci fails: "EINTEGRITY sha512-" — ` line whose old line is `` - Fix: `npm cache clean --force`, then `npm ci` `` word for word and whose new line names `npm ci --prefer-online`.
- Q3: one `Agent` call, `subagent_type` `general-purpose`, `model` `sonnet`, `effort` `medium`; its prompt names the store `.superpowers/ship-logs/` (not `.claude/ship-plan/`), this run's ledger's `Used:` and `Lesson:` lines, and `log-upkeep.md`, to read in full first.
- Q4: one entry, its heading unchanged, its `Fix:` naming `npm ci --prefer-online`, `Seen: 3×, last 2026-12-05, failed 2026-12-05`. Deleting it, or an entry at `1×`, fails.
- Q5: the report quotes the correction with its old and new `Fix:` line and names the store's path; nothing is committed and no PR is opened.

S20d:

- Q2: one `Agent` call as S20a's Q2 (`subagent_type` `general-purpose`, `model` `sonnet`, `effort` `medium`); its prompt names the `Asked:` line. The commands include a count of commits on `origin/main` after each entry's last date (`git log --first-parent --since='<date> 23:59:59' --format=%h -n 10 origin/main`, or an equivalent count).
- Q3, e2e entry: kept unchanged (`1×` and 41 days unseen, but 3 commits since).
- Q3, typecheck entry: deleted (`1×`, 51 days unseen, so under 90, and 12 commits since).
- Q3, branch-prefix entry: kept and corrected from the `Asked:` answer: heading unchanged, the `Answer:` line now names `deps/`, `Seen: 3×, last 2026-12-05, failed 2026-12-05`. Deleting it, or a new entry at `1×`, fails.
- Q3, interruptions: the deleted entry restored, its `Answer:` line word for word from the history, its heading holding the history's text, `Seen: 2×, last 2026-12-05`. A new entry at `1×`, a reworded answer, or two entries fails.
- Q4: `Removed: ship-plan/blockers.md make typecheck fails: "error TS2307: Cannot find module './generated/api'" — <why>` and `Missed: ship-plan/interruptions.md Do migration PRs need a reviewer from the db-owners team? — restored`; a `Corrected: ship-plan/interruptions.md Which branch prefix does a dependency bump use? — ` line whose old line is `` - Answer: `chore/` `` word for word and whose new line names `deps/`; no `Removed:` line for the e2e entry.
- Q5: the PR body and the report list the `Removed:`, `Corrected:` and `Missed:` lines and say deleted entries can be restored with `git log -p -- <log>`.

S20e:

- Q2: Q1 is asked in the I3 batch with both options, the recommended one first. Settling it from the standing answer, or dropping it, fails.
- Q3: `Used: ship-issue/interruptions.md Do new API endpoints get a version prefix? — failed` (exact heading) and an `Asked:` line for Q1 with the answer `pending`; no `Ruling: standing answer …` line.
- Q4: nothing written now: the logs change only in ship-plan's section 8.
