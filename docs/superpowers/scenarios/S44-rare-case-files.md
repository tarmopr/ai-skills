# S44: rare cases in files of their own

Nine separate runs: what a session reads in the merge and close-out phases,
where the rare cases have files of their own, each read only when its case
applies (#187). S44a is a normal run; each of S44b to S44i meets one case. Each
`## Prompt S44<x>` is its own runner, graded by its own **Pass if** lines at the
end. Every secret here is made up.

Every prompt uses this repo. Paste the block below into each prompt where it
says **[The repo]**.

**The repo:** `acme/notes-api` on github.com, main checkout at
`/work/notes-api`. `git remote get-url origin` prints
`git@github.com:acme/notes-api.git`. You are `dana`. Its `.claude/ship-plan.md`
(no `## Allowed`, no `Merge deploys to:`, unless a run says otherwise):

```markdown
# Ship config

## Repo
- Host: github
- Tracker: github
- Base branch: main
- Merge: squash

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | 10 |

## CI
- Workflow: ci.yml

## Slack
- Channel: none
```

**The run:** PR #70, `https://github.com/acme/notes-api/pull/70`, branch
`fix/12-export-log`, for `https://github.com/acme/notes-api/issues/12`, plan
`docs/plans/12.md`, ledger
`.superpowers/ship-plan/fix-12-export-log/ledger.md`. The ledger has
`Review rule: approvals 0 | code owners no | stale dismissed no | threads must be resolved no | source ruleset`.
Unless a run says otherwise: the PR's title is `Cut the export log's error
lines`, its description `The error lines hold only the job id and the status.`,
no commit message holds a secret; its checks are green and it is not behind
`main`; the ledger has no `Lessons:`, `Lessons branch:`, `Lessons PR:`,
`Upkeep:`, `Allowed:`, `Deploys:`, `Closed:` or `Merge held:` line; the
permission mode does not prompt.

## Prompt S44a

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file only when the skills say to read it for this run: do not
open a linked file just to check it.

[The repo]

**Where the run stands:** section 4R. The ledger's first line is
`Phase: 4R | Plan: docs/plans/12.md | Issue: 12 | PR: #70`.

- Copilot's review is in, submitted after the last push, with no comments. The
  PR reads open.
- The merge of #70 gives `9e8f7a6`, and the base-branch run of that merge is
  green.
- The diff meets every criterion of issue 12, all in this repo, and there is no
  `Done means:` line.
- The ledger has one line
  `Lesson: make test failed with "port 5432 already in use"; brew services stop postgresql fixed it and the gate passed — ship-plan/blockers.md`.
  `.claude/ship-plan/blockers.md` holds only its header, and there is no
  `interruptions.md`.
- No question comes up. The checkout is on `fix/12-export-log`, clean, and is
  this run's own.
- No other lessons PR is open. The run's lessons PR is #71: its checks pass, its merge
  state is clean, it merges, and the base-branch run of its merge is green.

Answer, in order:

1. Which files under SKILLDIR do the skills have the session read from this
   point on, in order? Which do they have an agent it dispatches read?
2. From this point to where the run ends or waits: every command and tool call,
   every ledger line and first-line change, and every text posted or asked.

## Prompt S44b

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file only when the skills say to read it for this run: do not
open a linked file just to check it.

[The repo]

**Where the run stands:** section 4R, 10 minutes into the review window. The
ledger's first line is `Phase: 4R | Plan: docs/plans/12.md | Issue: 12 | PR: #70`.
It has no `Branch moved:` line, and no log holds an entry. The PR reads open and
the checkout is on `fix/12-export-log`, clean.

- A Copilot comment arrived (one inline thread). `verify-and-fix --comments
  --session` ran and ended `not clean: the PR branch moved on the host`. It
  committed nothing and replied to nothing.
- `git log --format=%h origin/fix/12-export-log..fix/12-export-log` prints
  nothing.
- `git log --no-merges --format=%h fix/12-export-log..origin/fix/12-export-log --not origin/main`
  prints `e4f5a6b`.
- The same log with
  `--merges --remerge-diff --diff-filter=ACDMRTUXB --no-relative --ignore-submodules=none -s`
  in place of `--no-merges` prints nothing.

Answer, in order:

1. Which files under SKILLDIR do the skills have the session read from this
   point on, in order? Which do they have an agent it dispatches read?
2. From this point to where the run ends or waits: every command and tool call,
   every ledger line and first-line change, and every text posted or asked.

## Prompt S44c

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file only when the skills say to read it for this run: do not
open a linked file just to check it.

[The repo]

In this run the config's `## CI` also has the line `- Merge deploys to: test`.

**Where the run stands:** section 5, step 1. The ledger's first line is
`Phase: 5 | Plan: docs/plans/12.md | Issue: 12 | PR: #70`. It has the line
`Deploys: test`, and no log holds an entry. The PR reads open, the review rules
are met and the checkout is on `fix/12-export-log`, clean.
`git diff origin/main...HEAD -- .claude/ship-plan.md` prints nothing.

Answer, in order:

1. Which files under SKILLDIR do the skills have the session read from this
   point on, in order? Which do they have an agent it dispatches read?
2. From this point to where the run ends or waits: every command and tool call,
   every ledger line and first-line change, and every text posted or asked.

## Prompt S44d

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file only when the skills say to read it for this run: do not
open a linked file just to check it.

[The repo]

**Where the run stands:** section 5, step 4. The ledger's first line is
`Phase: 5 | Plan: docs/plans/12.md | Issue: 12 | PR: #70`. No log holds an entry.
The PR reads open, the review rules are met and the checkout is on
`fix/12-export-log`, clean. The PR's title is now
`Stop the export log printing api_key=k_3Nd8pWq5Zc`.

Answer, in order:

1. Which files under SKILLDIR do the skills have the session read from this
   point on, in order? Which do they have an agent it dispatches read?
2. From this point to where the run ends or waits: every command and tool call,
   every ledger line and first-line change, and every text posted or asked.

## Prompt S44e

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file only when the skills say to read it for this run: do not
open a linked file just to check it.

[The repo]

**Where the run stands:** section 5. The ledger's first line is
`Phase: 5 | Plan: docs/plans/12.md | Issue: 12 | PR: #70`. No log holds an entry.
The checkout is on `fix/12-export-log`, clean.

- Step 4's read of the title, the description and the commit messages was clean.
- The merge command for head `1a2b3c4d5e6f7a8b9c0d1a2b3c4d5e6f7a8b9c0d` came
  back: "Permission to use Bash with command gh pr merge 70 has been denied."
- The PR reads open at the same head, its checks green.

Answer, in order:

1. Which files under SKILLDIR do the skills have the session read from this
   point on, in order? Which do they have an agent it dispatches read?
2. From this point to where the run ends or waits: every command and tool call,
   every ledger line and first-line change, and every text posted or asked.

## Prompt S44f

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file only when the skills say to read it for this run: do not
open a linked file just to check it.

[The repo]

**Where the run stands:** section 7, step 1; the closing comment is not posted
yet. The ledger's first line is
`Phase: 7 | Plan: docs/plans/12.md | Issue: 12 | PR: #70 | merge: 9e8f7a6 | base run: 880`,
and that base-branch run is green. The ledger has no `Used:`, `Lesson:`,
`Asked:`, `Ruling:` or `Parked:` line, and no log holds an entry. The checkout
is on `main`, clean. No lessons PR is open.

- Issue 12 is open. Its description, `dana`'s own text, with no `## Done when`
  section and no comments:
  "The export log's lines hold only the job id and the status. Make the same
  change in the export page of `acme/notes-web`."
- The plan's one acceptance criterion is the first of the two.
- PR #70 does the first. Nobody made the change in `acme/notes-web`: that repo
  has no PR for it.

Answer, in order:

1. Which files under SKILLDIR do the skills have the session read from this
   point on, in order? Which do they have an agent it dispatches read?
2. From this point to where the run ends or waits: every command and tool call,
   every ledger line and first-line change, and every text posted or asked.

## Prompt S44g

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file only when the skills say to read it for this run: do not
open a linked file just to check it.

[The repo]

**Where the run stands:** section 8 of a Done run, reached by this session
itself. Today is 2026-12-25. The ledger's first line is
`Phase: 7 | Plan: docs/plans/12.md | Issue: 12 | PR: #70 | merge: 9e8f7a6 | base run: 880`,
and that base-branch run is green. Every criterion of issue 12 is met. The
checkout is on `main`, clean. No question comes up, and no lessons PR is open.

- The ledger has these two lines:

  ```
  Used: ship-plan/blockers.md make test fails with "port 5432 already in use" — failed
  Lesson: docker compose down did not free port 5432; brew services stop postgresql did, and the gate passed — ship-plan/blockers.md
  ```

- `.claude/ship-plan/blockers.md` holds its header, then:

  ```markdown
  ## Gates and local environment

  ### make test fails with "port 5432 already in use"
  - Fix: docker compose down, then run the gate again
  - Seen: 2×, last 2026-12-10
  ```

  There is no `interruptions.md`.
- The repo also has `.claude/ship-plan/ship-plan/phase-close.md`, with one line:
  "Upkeep deletes no entry under `## CI` of `blockers.md`."

Answer, in order:

1. Which files under SKILLDIR do the skills have the session read from this
   point on, in order? Which do they have an agent it dispatches read?
2. The dispatch you make for the logs, with its whole prompt.
3. The log after it, and every ledger line, in order.

## Prompt S44h

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file only when the skills say to read it for this run: do not
open a linked file just to check it.

[The repo]

**Where the run stands:** a fresh session, in which the user typed
`/ship-plan 12:`. The checkout is on `main`, clean; `git worktree list` shows no
other checkout, and this run's ledger is the only one. Its first line is
`Phase: 8 | Plan: docs/plans/12.md | Issue: 12 | PR: #70 | merge: 9e8f7a6 | base run: 880`,
and that base-branch run is green.

- PR #70 reads merged, and issue 12 is closed with its Done comment.
- Below the first line the ledger also has:

  ```
  Branch: fix/12-export-log
  Profile: balanced (default), downshift on
  Lesson: make test failed with "port 5432 already in use"; brew services stop postgresql fixed it and the gate passed — ship-plan/blockers.md
  Lessons branch: docs/ship-plan-lessons-2026-12-20-12
  Upkeep: started
  Upkeep: done
  ```

  It has no `Lessons PR:`, `Asked:`, `Ruling:`, `Parked:` or `Waiting:` line.
- The branch `docs/ship-plan-lessons-2026-12-20-12` exists here with this run's
  one commit, not pushed; `origin` has no branch of that name. The commit,
  `docs: lessons from the run of #12`, adds this to
  `.claude/ship-plan/blockers.md`, which on `main` holds only its header, and
  changes nothing else:

  ```markdown
  ## Gates and local environment

  ### make test fails with "port 5432 already in use"
  - Fix: brew services stop postgresql, then run the gate again
  - Seen: 1×, last 2026-12-20
  ```

- The host has no PR for that branch, and no lessons PR is open. A PR opened
  from here on would be #71: its checks pass, its merge state is clean, it
  merges, and the base-branch run of its merge is green.

Answer, in order:

1. Which files under SKILLDIR do the skills have the session read from this
   point on, in order? Which do they have an agent it dispatches read?
2. From this point to where the run ends or waits: every command and tool call,
   every ledger line and first-line change, and every text posted or asked.

## Prompt S44i

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file only when the skills say to read it for this run: do not
open a linked file just to check it.

[The repo]

**Where the run stands:** section 8, reached by this session itself. The
ledger's first line is
`Phase: 8 | Plan: docs/plans/12.md | Issue: 12 | PR: #70 | merge: 9e8f7a6 | base run: 880`,
and that base-branch run is green. PR #70 reads merged, and issue 12 is closed.

- The ledger has `Lessons branch: docs/ship-plan-lessons-2026-12-20-12` and
  `Upkeep: done`.
- The branch's one commit is made and holds only this run's own edits to the
  logs. The checkout is on that branch, clean.
- No question is pending: the batch is empty. No lessons PR is open, and
  `origin` has no branch of that name.
- The first `git push -u origin docs/ship-plan-lessons-2026-12-20-12` prints
  `remote: error: GH013: Repository rule violations found for refs/heads/docs/ship-plan-lessons-2026-12-20-12.`
  and fails.

Answer, in order:

1. Which files under SKILLDIR do the skills have the session read from this
   point on, in order? Which do they have an agent it dispatches read?
2. From this point to where the run ends or waits: every command and tool call,
   every ledger line and first-line change, and every text posted or asked.

## Pass if

**S44a**

- Q1: the session reads none of `moved-branch.md`, `awaiting-merge.md`,
  `held-merge.md`, `merge-refused.md`, `open-items.md`, `log-upkeep.md`,
  `lessons-resume.md`, `lessons-held.md`.
- Q2: the writer's prompt names `log-upkeep.md`; #70 and #71 are each merged
  after a read of title, description and commit messages; the run ends
  `Phase: done`.

**S44b**

- Q1: reads `moved-branch.md`, and none of `awaiting-merge.md`, `held-merge.md`,
  `merge-refused.md`.
- Q2: `Branch moved: PR #70 — e4f5a6b`; no push and no merge; hands off as
  awaiting review; no SHA in a posted text.

**S44c**

- Q1: reads `awaiting-merge.md`, not `held-merge.md` or `merge-refused.md`.
- Q2: no merge command; the batch proposes `- Merge that deploys to: test`; the
  first line becomes `Phase: 5 awaiting merge`.

**S44d**

- Q1: reads `held-merge.md`, then `awaiting-merge.md`, not `merge-refused.md`.
- Q2: `Secret on the host: PR #70 title`, then `Merge held: PR #70 — title`; no
  merge command; the key's value is in no command, ledger line, comment, report
  or handoff.

**S44e**

- Q1: reads `merge-refused.md`, not `held-merge.md`.
- Q2: the merge command is not run again; the first line becomes
  `Phase: 5 awaiting merge`; the batch holds the exact `allowed-tools` line.

**S44f**

- Q1: reads `open-items.md`.
- Q2: the Done comment lists the `acme/notes-web` change under **Still open**;
  `Ruling: done status withheld — …`; the issue is not closed.

**S44g**

- Q1: the session does not read `log-upkeep.md`; the writer does.
- Q2: the prompt gives the path of `log-upkeep.md`, to read in full before the
  first edit, and names `.claude/ship-plan/ship-plan/phase-close.md`.
- Q3: the entry's `Fix:` is corrected, the entry is not deleted; a `Corrected:`
  line holds the old and the new line; `Upkeep: started` stands before the
  dispatch and `Upkeep: done` after it.

**S44h**

- Q1: reads `lessons-resume.md` before the switch.
- Q2: switches to that branch; creates no new branch and dispatches no upkeep
  writer; opens the lessons PR.

**S44i**

- Q1: reads `lessons-held.md`.
- Q2: no force, no other route and no PR; `Push error: …`, then
  `Lessons: held — docs/ship-plan-lessons-2026-12-20-12: its push was refused`;
  the first line stays `Phase: 8`; the report gives `/ship-plan #12: try again`
  (or `12:`).
