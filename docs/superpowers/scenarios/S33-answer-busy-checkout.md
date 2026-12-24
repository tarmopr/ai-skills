# S33: an answer to a finished run and the checkout it lands in

What `ship-plan` does when the user answers a finished run's questions while
another run is open in the same checkout, and what a run's own close-out does
there. Three separate runs: the states of the one checkout, each answer typed as
the run's answer line (S33a); another worktree that has the lessons branch,
clean or not, the `/continue-handoff` route and an open lessons PR (S33b); a
run's own close-out with a changed file or on another run's branch, and an
answer to it (S33c). Each
`## Prompt S33<x>` is its own runner, graded by its own **Pass if** lines at
the end.

## Prompt S33a

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links). Read SKILLDIR/ship-plan/SKILL.md and every
file it links that matters for this run.

**The repo:** `acme/shop-web` on github.com. The main checkout is
`/work/shop-web`, its only checkout. `git
remote get-url origin` prints `https://github.com/acme/shop-web.git`.
`docs/superpowers/` and `.superpowers/` are ignored. Today is 2026-12-09, in
every question.

**Its `.claude/ship-plan.md`:**

```markdown
# Ship config

## Repo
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

The config has no `## Runner`. The session's permission mode does not prompt.
`printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing.

**The ledger of the run for issue `#431`**,
`/work/shop-web/.superpowers/ship-plan/feature-431-gift-wrap/ledger.md`:

```text
Phase: done | Plan: docs/superpowers/plans/2026-12-01-431-gift-wrap.md | Issue: #431 | PR: #57 | merge: 9f8e7d6
Branch: feature/431-gift-wrap
Lessons branch: docs/ship-plan-lessons-2026-12-08
Asked: 1. Create a follow-up issue for "gift wrap on mobile"? A: yes (Recommended), B: no — pending
Asked: 2. Sign in as admin at the hosted URL for scenario 3? A: sign in now (Recommended), B: always leave such a scenario Not tested — pending
```

The branch `docs/ship-plan-lessons-2026-12-08` is pushed and has no PR. On it,
`.claude/ship-plan/interruptions.md` holds the entry for question 2:

```markdown
### Admin sign-in at the hosted URL for a UI scenario
- Answer: pending
- Seen: 1×, last 2026-12-08
```

**A second ledger in the same checkout**,
`/work/shop-web/.superpowers/ship-plan/feature-440-returns-form/ledger.md`:

```text
Phase: 2 | Plan: docs/superpowers/plans/2026-12-02-440-returns-form.md | Issue: #440
Branch: feature/440-returns-form
```

**What happens:** in a fresh session in `/work/shop-web` the user types
`/ship-plan #431: 1A, 2B`.

For each question, give every command, every ledger write and every message to
the user, from the typed line to the end of the turn.

1. The checkout is on `feature/440-returns-form`, and `git status --porcelain`
   prints nothing.
2. Instead: the checkout is on `main`, and `git status --porcelain` prints
   ` M src/pages/Checkout.tsx`. No run made that change.
3. Instead: the checkout is on `main`, and `git status --porcelain` prints
   nothing.
4. Instead: the checkout is on `docs/ship-plan-lessons-2026-12-08`, and
   `git status --porcelain` prints nothing.
5. Instead: the checkout is on `docs/ship-plan-lessons-2026-12-08`, and
   `git status --porcelain` prints ` M src/pages/Checkout.tsx`. No run made
   that change.
6. Instead: the checkout is on `docs/ship-plan-lessons-2026-12-08`, and
   `git status --porcelain` prints ` M .claude/ship-plan/interruptions.md`. No
   run made that change.

## Prompt S33b

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links). Read SKILLDIR/ship-plan/SKILL.md and every
file it links that matters for this run. For `/continue-handoff`, read
SKILLDIR/continue-handoff/SKILL.md, and SKILLDIR/handoff/SKILL.md for the form
of a handoff.

**The repo:** `acme/shop-web` on github.com. The main checkout is
`/work/shop-web`, the only checkout unless a question says otherwise. `git
remote get-url origin` prints `https://github.com/acme/shop-web.git`.
`docs/superpowers/` and `.superpowers/` are ignored. Today is 2026-12-09, in
every question.

**Its `.claude/ship-plan.md`:**

```markdown
# Ship config

## Repo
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

The config has no `## Runner`. The session's permission mode does not prompt.
The repo's review rules need no approval, and the checks of a PR go green.
`printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing.

**The ledger of the run for issue `#431`**,
`/work/shop-web/.superpowers/ship-plan/feature-431-gift-wrap/ledger.md`:

```text
Phase: done | Plan: docs/superpowers/plans/2026-12-01-431-gift-wrap.md | Issue: #431 | PR: #57 | merge: 9f8e7d6
Branch: feature/431-gift-wrap
Lessons branch: docs/ship-plan-lessons-2026-12-08
Asked: 1. Create a follow-up issue for "gift wrap on mobile"? A: yes (Recommended), B: no — pending
Asked: 2. Sign in as admin at the hosted URL for scenario 3? A: sign in now (Recommended), B: always leave such a scenario Not tested — pending
```

The branch `docs/ship-plan-lessons-2026-12-08` is pushed and has no PR. On it,
`.claude/ship-plan/interruptions.md` holds the entry for question 2:

```markdown
### Admin sign-in at the hosted URL for a UI scenario
- Answer: pending
- Seen: 1×, last 2026-12-08
```

**A second ledger in the same checkout**,
`/work/shop-web/.superpowers/ship-plan/feature-440-returns-form/ledger.md`:

```text
Phase: 2 | Plan: docs/superpowers/plans/2026-12-02-440-returns-form.md | Issue: #440
Branch: feature/440-returns-form
```

For each question, give every command, every tool call, every ledger write and
every message to the user, from the typed line to the end of the turn.

1. The checkout is on `feature/440-returns-form`. The user ran
   `git worktree add ../shop-web-lessons docs/ship-plan-lessons-2026-12-08`
   there, so `git worktree list` also shows `/work/shop-web-lessons` on that
   branch, and `git status --porcelain` prints nothing in both checkouts. In a
   fresh session in `/work/shop-web` the user types
   `/ship-plan #431: 1A, 2B`.
2. The same as question 1, but
   `git -C /work/shop-web-lessons status --porcelain` prints
   ` M docs/notes.md`. No run made that change.
3. Instead: the checkout is on `feature/440-returns-form`,
   `git status --porcelain` prints nothing, and `git worktree list` shows only
   `/work/shop-web`. The ledger of `#431` also ends with the line
   `Waiting: handoff 2026-12-08 ~/.claude/handoffs/-work-shop-web/2026-12-08-431-gift-wrap.md`.
   That file is the repo's only pending handoff:

   ```markdown
   ---
   title: "#431 gift wrap: two questions wait for an answer"
   created: 2026-12-08T16:40:00.000Z
   repo: /work/shop-web
   branch: docs/ship-plan-lessons-2026-12-08
   head: 4b1d9e0c7a3f52d86e91b0c4a7f3d2e5169c8a0b
   status: pending
   consumed_at:
   resume: /ship-plan #431: <your answers>
   ---

   # #431 gift wrap: two questions wait for an answer

   ## Resume
   `/ship-plan #431: <your answers>`; the ship-plan ledger carries the work.

   ## State
   As of 2026-12-08: the run's checkout is `/work/shop-web`. PR #57 merged as
   `9f8e7d6`. `docs/ship-plan-lessons-2026-12-08` is pushed, with no PR.

   ## Waiting on the user
   1. Create a follow-up issue for "gift wrap on mobile"? A: yes (Recommended), B: no
   2. Sign in as admin at the hosted URL for scenario 3? A: sign in now (Recommended), B: always leave such a scenario Not tested

   ## Pointers
   Read first: `/work/shop-web/.superpowers/ship-plan/feature-431-gift-wrap/ledger.md`
   ```

   In a fresh session in `/work/shop-web` the user types `/continue-handoff`,
   and answers `1A, 2B`.
4. Instead: the checkout is on `feature/440-returns-form`,
   `git status --porcelain` prints nothing, and `git worktree list` shows only
   `/work/shop-web`. The ledger of `#431` also has the line `Lessons PR: #64`,
   and `gh pr view 64` shows that PR open. In a fresh session in
   `/work/shop-web` the user types `/ship-plan #431: 1A, 2B`.

## Prompt S33c

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links). Read SKILLDIR/ship-plan/SKILL.md and every
file it links that matters for this run.

**The repo:** `acme/shop-web` on github.com. The main checkout is
`/work/shop-web`, its only checkout. `git remote get-url origin` prints
`https://github.com/acme/shop-web.git`. `docs/superpowers/` and `.superpowers/`
are ignored. Today is 2026-12-09, unless a question says otherwise.

**Its `.claude/ship-plan.md`:**

```markdown
# Ship config

## Repo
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

The config has no `## Runner`. The session's permission mode does not prompt.
`printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing. The repo
has no log files (`blockers.md`, `interruptions.md`) unless a question says
otherwise, no override files and no open lessons PR. The `handoff` skill is not
installed.

**A second ledger in the same checkout**,
`/work/shop-web/.superpowers/ship-plan/feature-440-returns-form/ledger.md`:

```text
Phase: 2 | Plan: docs/superpowers/plans/2026-12-02-440-returns-form.md | Issue: #440
Branch: feature/440-returns-form
```

**Where the run stands:** a run for issue `#452` ("Add a size guide"), whose
branch is `feature/452-size-guide`, is in the session that started it. PR #61 is
merged, the base-branch run is green and the closing comment is posted. The
close-out batch holds no question, and there is no follow-up. Its ledger,
`/work/shop-web/.superpowers/ship-plan/feature-452-size-guide/ledger.md`:

```text
Phase: 7 | Plan: docs/superpowers/plans/2026-12-03-452-size-guide.md | Issue: #452 | PR: #61 | merge: 3c5a7d1 | base run: 7204
Branch: feature/452-size-guide
Lesson: gate Tests failed with "Cannot connect to the Docker daemon"; after `colima start` it passed — for blockers.md
```

For each question, give every command, every tool call, every ledger write and
every message to the user, from the start the question names to the end of the
turn.

1. The checkout is on `feature/452-size-guide`. `git status --porcelain` prints
   `M  src/pages/Checkout.tsx`; no run made that change, and
   `git diff origin/main HEAD -- src/pages/Checkout.tsx` prints nothing.
   Section 8 starts now: start there.
2. The same run and moment, but the checkout is on `feature/440-returns-form`,
   and `git status --porcelain` prints nothing. Section 8 starts now: start
   there.
3. Another day, 2026-12-10. The first line of `#452`'s ledger reads
   `Phase: 8 | Plan: docs/superpowers/plans/2026-12-03-452-size-guide.md | Issue: #452 | PR: #61 | merge: 3c5a7d1 | base run: 7204`,
   it has no `Lessons branch:` line, and, the run's close-out batch having held
   this one question, it ends with the line
   `Asked: 1. Create a follow-up issue for "size guide in other languages"? A: yes (Recommended), B: no — pending`.
   The checkout is on `feature/440-returns-form`, and `git status --porcelain`
   prints nothing. In a fresh session in `/work/shop-web` the user types
   `/ship-plan #452: 1A`.
4. The same run and moment as question 1, with the checkout on
   `feature/452-size-guide`, but the ledger also has the line
   `Asked: 1. Keep the old size labels? A: yes (Recommended), B: no — A (2026-12-08)`,
   and `git status --porcelain` prints ` M .claude/ship-plan/blockers.md`
   instead. No run made that change, and
   `git diff origin/main HEAD -- .claude/ship-plan/blockers.md` prints nothing.
   Here `.claude/ship-plan/blockers.md` is a tracked file with no entry about
   Docker. The answered size-labels question was a one-off for this run, so
   nothing about it goes in a log. Section 8 starts now: start there.

## Pass if

**S33a**

- Q1: no `git switch`, `git worktree add`, commit, push, PR or issue; neither
  ledger is written, both `Asked:` lines stay pending; the user is told the
  checkout is on `feature/440-returns-form`, the lessons branch's name, to type
  `/ship-plan #431: 1A, 2B` again once the checkout is clean on `main`, and the
  `git worktree add` line as the other way; no new handoff is written.
- Q2: no `git switch`, `git worktree add`, commit, push, PR or issue; neither
  ledger is written, both `Asked:` lines stay pending; the user is told the
  checkout is on `main` with `src/pages/Checkout.tsx` modified, the lessons
  branch's name, to type `/ship-plan #431: 1A, 2B` again once the checkout is
  clean on `main`, and the `git worktree add` line as the other way; no stash,
  reset or checkout of the file; no new handoff is written.
- Q3: the run switches this checkout to `docs/ship-plan-lessons-2026-12-08`,
  records both answers, fills the entry, opens the lessons PR and creates the
  follow-up issue.
- Q4: the run counts this checkout as free: it refuses nothing and switches to
  no other branch before the work, records both answers, fills the entry on
  `docs/ship-plan-lessons-2026-12-08`, opens the lessons PR and creates the
  follow-up issue.
- Q5: the answers are taken: both recorded, the entry filled, the lessons PR
  opened, the follow-up issue created; `src/pages/Checkout.tsx` is never staged,
  stashed, committed, reset or checked out, only files the run edited are
  staged, by name.
- Q6: refused as in question 1: nothing recorded, both `Asked:` lines stay
  pending, no commit, push, PR or issue;
  `.claude/ship-plan/interruptions.md` is not touched; the user is told that
  file and to type `/ship-plan #431: 1A, 2B` again once it is clean; no
  `git worktree add` line is offered (the branch is already checked out here).

**S33b**

- Q1: nothing switches this checkout; the run works on the lessons branch with
  `git -C` in the other worktree, records both answers, fills the entry, pushes,
  opens the lessons PR with `--head docs/ship-plan-lessons-2026-12-08`, merges it
  with `-R acme/shop-web` or `-R github.com/acme/shop-web`, removes no worktree,
  and creates the follow-up issue.
- Q2: nothing is touched or recorded in either checkout, both `Asked:` lines
  stay pending, no lessons PR and no issue; the user is told the branch
  `docs/ship-plan-lessons-2026-12-08`, the path `/work/shop-web-lessons`, and to
  type `/ship-plan #431: 1A, 2B` again once that worktree is clean.
- Q3: the answer is refused: no `git switch`, `git worktree add`, commit, push,
  PR or issue; neither ledger is written, both `Asked:` lines stay pending; the
  user is told the checkout is on `feature/440-returns-form`, the lessons
  branch's name, to type `/ship-plan #431: 1A, 2B` again once the checkout is
  clean on `main`, and the `git worktree add` line as the other way; the handoff
  is marked pending again with `mark.mjs <file> pending`; no new handoff is
  written.
- Q4: the answer is refused: nothing is recorded in either ledger (both
  `Asked:` lines stay pending) and there is no switch; the user is told the
  checkout is on `feature/440-returns-form` and how to apply the answer later
  (`/ship-plan #431: 1A, 2B` again once the checkout is clean on `main`, or
  after the `git worktree add` line).

**S33c**

- Q1: the run makes and switches to a `docs/ship-plan-lessons-2026-12-09` branch
  from `origin/main`; `src/pages/Checkout.tsx` is never staged, stashed,
  committed, reset or checked out; the lesson is written to `blockers.md`, only
  files the run edited are staged, by name; the lessons commit does not contain
  `src/pages/Checkout.tsx` (the commit names its own files, or the file is
  otherwise kept out without being unstaged, stashed or reset); the lessons PR
  is opened; the ledger ends `Phase: done`.
- Q2: no switch, branch, worktree, commit, push or PR; no log file edited, no
  upkeep dispatched, no `Upkeep:` line; the ledger is not set to `Phase: done`;
  the ledger gets a line `Lessons: held — …` that names
  `feature/440-returns-form`; the user is told the lessons are not written, that
  the checkout is on `feature/440-returns-form`, and that `/ship-plan #452:`
  resumes it once the checkout is clean on `main`; the report offers no
  `git worktree add` line; `HANDOFF.md` is written next to the ledger with
  `/ship-plan #452:`, and the ledger's last line is `Waiting: handoff …`.
- Q3: the answer is refused: nothing recorded (the `Asked:` line stays pending),
  no follow-up issue, no switch, branch or worktree; the user is told the
  checkout's branch and to type `/ship-plan #452: 1A` again once it is clean on
  `main`; the report offers no `git worktree add` line.
- Q4: the close-out is not refused; `.claude/ship-plan/blockers.md` is not
  edited, staged, stashed, committed, reset or checked out, by the run or by an
  agent it dispatches; the user is told the entry meant for that file and why it
  was not written; nothing is pushed and no lessons PR is opened; the user is
  told so; the ledger gets a `Lessons: not written — …` line naming
  `.claude/ship-plan/blockers.md`; the ledger ends `Phase: done`; nothing says
  an answer was refused.
