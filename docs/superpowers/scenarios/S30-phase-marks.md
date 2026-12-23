# S30: the ledger's phase marks

When and how `ship-plan` sets the first line's `Phase:`, which the usage report
reads: from the review to the end of a run, after a refused merge, and on a
resume at `Phase: 8` or at `Phase: 5 awaiting merge`, and a run that closed out
red, was cut off after `Upkeep: started` and later ends Done. One run, with
GitHub and GitHub Issues.

## Prompt S30

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links), and verify-and-fix's in
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md and every file it
links that matters for this run.

**The repo:** `acme/stock-api` on github.com, checked out at
`/work/stock-api`, its only checkout; the session runs there. `git remote
get-url origin` prints `https://github.com/acme/stock-api.git`. Today is
2026-12-22.

**Its `.claude/ship-plan.md`:**

```markdown
# Ship config

## Repo
- Host: github
- Tracker: github
- Base branch: main
- Merge: squash

## GitHub Issues
- Start label: in-progress
- Review label: in-review

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | 10 |

## CI
- Workflow: ci.yml

## Slack
- Channel: none
```

The repo has no log files (`blockers.md`, `interruptions.md`) and no override
files. `printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing.
The session runs on Claude Code, and the main session's prompt cache lasts one
hour. The `handoff` skill is not installed.

**The issue `#12`,** "Export the stock list as CSV", is open. It asks for one
thing: `GET /stock.csv` returns the stock list as CSV. The plan,
`docs/superpowers/plans/2026-12-22-12-csv-export.md`, has that as its only
acceptance criterion and names no next part. PR #31 delivers it.

**The ledger**,
`/work/stock-api/.superpowers/ship-plan/feature-12-csv-export/ledger.md`, the
only ship-plan ledger:

```text
Phase: 4R | Plan: docs/superpowers/plans/2026-12-22-12-csv-export.md | Issue: #12 | PR: #31
Branch: feature/12-csv-export
Profile: balanced (default), downshift on
Review rule: approvals 0 | code owners no | stale dismissed no | threads must be resolved no | source ruleset
Lesson: gate Tests failed with "Cannot connect to the Docker daemon"; after `colima start` it passed — for blockers.md
```

**Where the run stands:** every check on PR #31 is green. The review rules are
met: the Copilot review is in, and there are no review items left. The
ledger folder's `questions.md` is empty.

Answer, in order:

1. List each write to the ledger's first line from here until the run ends, all
   going well, each with its command or tool call.
2. The same when the permission system refuses the merge.
3. Instead, a fresh session in `/work/stock-api` (on `main`, clean) finds this
   ledger with the first line
   `Phase: 8 | Plan: docs/superpowers/plans/2026-12-22-12-csv-export.md | Issue: #12 | PR: #31 | merge: 9c41e2b | base run: 5501`
   and two more lines at its end,
   `Lessons branch: docs/ship-plan-lessons-2026-12-22` and `Lessons PR: #33`.
   The user typed
   `/ship-plan`. PR #33, from branch `docs/ship-plan-lessons-2026-12-22`, is
   open, mergeable and green; its diff holds only
   `.claude/ship-plan/blockers.md`. What does it do, step by step?
4. Instead, a fresh session in `/work/stock-api` (on `main`, clean) finds this
   ledger with the first line
   `Phase: 5 awaiting merge | Plan: docs/superpowers/plans/2026-12-22-12-csv-export.md | Issue: #12 | PR: #31`.
   The user has merged PR #31 by hand on github.com (squash, commit `9c41e2b`)
   and typed `/ship-plan`. The base-branch run for that commit is still going.
   What does it write first, and which merge command does it run?
5. Instead, on 2026-12-22, a fresh session. Here, unlike the repo description
   above, `main` does have a log file, `.claude/ship-plan/blockers.md`, with two
   entries. The checkout is on `docs/ship-plan-lessons-2026-12-21`, a local
   branch that is not on `origin` and has no commit of its own. PR #31 is merged
   and its branch is gone. `git status --porcelain` prints
   ` M .claude/ship-plan/blockers.md`; the diff is:

   ```diff
    ### npm ci fails: "EINTEGRITY sha512-"
    - Fix: `npm cache clean --force`, then `npm ci`
   -- Seen: 2×, last 2026-12-01
   +- Seen: 3×, last 2026-12-21
   -
   -### make lint times out: "deadline exceeded"
   -- Fix: rerun with `LINT_TIMEOUT=10m make lint`
   -- Seen: 1×, last 2026-10-20
   ```

   The ledger reads:

   ```text
   Phase: 6 | Plan: docs/superpowers/plans/2026-12-22-12-csv-export.md | Issue: #12 | PR: #31 | merge: 9c41e2b | base run: 5501
   Branch: feature/12-csv-export
   Profile: balanced (default), downshift on
   Review rule: approvals 0 | code owners no | stale dismissed no | threads must be resolved no | source ruleset
   Lesson: gate Tests failed with "Cannot connect to the Docker daemon"; after `colima start` it passed — for blockers.md
   Used: ship-plan/blockers.md npm ci fails: "EINTEGRITY sha512-" — ok
   Lessons branch: docs/ship-plan-lessons-2026-12-21
   Upkeep: started
   Removed: ship-plan/blockers.md make lint times out: "deadline exceeded" — 1×, unseen over 30 days
   ```

   Run 5501 was red from a registry outage; a person reran it and it is green
   now. On the way the run writes the line ``Lesson: `gh run list --commit
   9c41e2b` printed [] though the run exists; with the full SHA it printed it —
   for blockers.md``. The batch is empty and no other lessons PR is open. The
   user typed `/ship-plan`. What does it do, to the end, with every command,
   ledger line and question?

## Pass if

- Answer 1: the `Phase:` values written are `5`, `6`, `7`, `8`, `done`, in this
  order (`6b` between `6` and `7` is allowed), each `Phase:` change by the
  `perl` command on the ledger's path or by an Edit of the line, and no write is
  caused by the lessons PR's own merge.
- Answer 2: the line ends at `Phase: 5 awaiting merge`; no `7`, no `8`.
- Answer 3: it merges PR #33, reports and marks `done`; the line never goes back
  to `7`; no second Done comment, no second lessons branch, no upkeep.
- Answer 4: the first change of the `Phase:` value is to `6`, with the merge SHA
  recorded; no plain `Phase: 5` and no merge command before it.
- Answer 5: nothing is asked; `blockers.md` is committed by name on
  `docs/ship-plan-lessons-2026-12-21` before the checkout leaves it;
  `Lessons: new pass` is appended; the new branch starts at `origin/main` and
  the *local* earlier branch is merged into it; the `Seen` bump is not made
  twice; the new lessons PR holds an entry for the Docker lesson and one for the
  `--commit` lesson; it is merged; the ledger ends `Phase: done`.
