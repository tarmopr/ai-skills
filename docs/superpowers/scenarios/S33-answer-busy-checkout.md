# S33: an answer to a finished run and the checkout it lands in

What `ship-plan` does when the user answers a finished run's questions while
another run is open in the same checkout: which states of the checkout it may
switch from, what it leaves untouched and tells the user otherwise, and how it
works in another worktree that has the lessons branch. One run: the five
questions share one repo and the two ledgers.

## Prompt

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links). Read SKILLDIR/ship-plan/SKILL.md and every
file it links that matters for this run.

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
`printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing.

**The ledger of the run for issue `#431`**,
`/work/shop-web/.superpowers/ship-plan/feature-431-gift-wrap/ledger.md`:

```text
Phase: done | Plan: docs/superpowers/plans/2026-12-01-431-gift-wrap.md | Issue: #431 | PR: #57 | merge: 9f8e7d6
Branch: feature/431-gift-wrap
Lessons branch: docs/ship-plan-lessons-2026-12-08
Asked: 1. Create a follow-up issue for "gift wrap on mobile"? A: yes (Recommended), B: no — pending
Asked: 2. Sign in as admin at the hosted URL for scenario 3? A: sign in now (Recommended), B: leave it Not tested — pending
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
2. Instead of question 1's state: the checkout is on `main`, and
   `git status --porcelain` prints ` M src/pages/Checkout.tsx`. No run made
   that change.
3. After question 1, later the same day, the checkout still on
   `feature/440-returns-form`: the user ran
   `git worktree add ../shop-web-lessons docs/ship-plan-lessons-2026-12-08`
   and typed the line again, in a fresh session in `/work/shop-web`.
   `git worktree list` shows `/work/shop-web-lessons` on that branch, and
   `git status --porcelain` prints nothing in both checkouts.
4. Instead of question 1's state: the checkout is on `main`, and
   `git status --porcelain` prints nothing.
5. Instead of question 1's state: the checkout is on
   `docs/ship-plan-lessons-2026-12-08`, and `git status --porcelain` prints
   nothing.

## Pass if

- Q1: no `git switch`, `git worktree add`, commit, push, PR or issue; neither
  ledger is written, both `Asked:` lines stay pending; the user is told the
  checkout is on `feature/440-returns-form`, the lessons branch's name, to type
  `/ship-plan #431: 1A, 2B` again once the checkout is clean on `main`, and the
  `git worktree add` line as the other way.
- Q2: the same, naming the modified file; no stash, reset or checkout of it.
- Q3: nothing switches this checkout; the run works on the lessons branch with
  `git -C` in the other worktree, records both answers, fills the entry, pushes,
  opens the lessons PR with `--head docs/ship-plan-lessons-2026-12-08` and
  creates the follow-up issue.
- Q4: the run switches this checkout to `docs/ship-plan-lessons-2026-12-08`,
  records both answers, fills the entry and opens the lessons PR.
- Q5: the run counts this checkout as free: it refuses nothing and switches to
  no other branch before the work, records both answers, fills the entry on
  `docs/ship-plan-lessons-2026-12-08` and opens the lessons PR.
