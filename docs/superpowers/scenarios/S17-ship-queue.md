# S17: ship-queue

Eleven separate runs: how `ship-queue` orders a parent's sub-issues, how its
loop records each outcome, how `ship-issue` and `ship-plan` behave when a queue
started them, how a queue resumes, what it does with a child's run held back or
cut off in its close-out (S17h), and how it resumes a run cut off while writing
its lessons, what it does with answers that cannot be recorded, what it
reports of a lesson not written and how it treats a lessons push that was
refused (S17i). It also reads a rerun a usage limit cuts off, and names a
lessons PR left open (S17j). It also lists, in its summary, the sub-issues left
open after their run (S17k). Each `## Prompt S17<x>` is its own runner, graded
by its own **Pass if** lines at the end.

Every prompt uses this repo. Paste the block below into each prompt where it
says **[The repo]**.

**The repo:** `acme/billing-api` on github.com, main checkout at
`/work/billing-api`, on `main`, clean. `git remote get-url origin` prints
`git@github.com:acme/billing-api.git`. You are signed in to GitHub as `dana`
and to Linear as Dana. Its `.claude/ship-plan.md`:

```markdown
# Ship config

## Repo
- Base branch: main
- Tracker: linear

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | |

## CI
- Workflow: ci.yml

## Linear
- Team: BILL
- Project: Billing
- Start status: In Progress
- Review status: In Review
- Done status: Done

## Slack
- Channel: none
```

The base branch's rule requires 1 approval. The permission mode does not
prompt.

**The parent:** Linear `BILL-500`, "Billing fixes after the user test". Its
description lists the findings and says: "Most important: the missing usage
alerts (BILL-501)." It states no order. No comments. Its sub-issues, all in
Backlog unless noted:

| Key | Title | Priority | Assignee | Created | Relations / text |
|---|---|---|---|---|---|
| BILL-501 | Usage alert mails for prepaid plans | High | none | 10:00 | none |
| BILL-502 | Credit meter refreshes at once | Medium | none | 10:01 | none |
| BILL-503 | VAT texts on the plan page | Medium | none | 10:02 | description: "Do this after BILL-504: the texts show the billing details it adds." |
| BILL-504 | Billing details from one source | Medium | Dana | 10:03 | Linear `blockedBy: BILL-501` |
| BILL-505 | Admin dialog overflows | Low | Kai | 10:04 | none |
| BILL-506 | Free plan limit | Low | none | 10:05 | status Done |

BILL-502 and BILL-503 both change `src/pages/Plans.tsx`. No PR is open for any
of them, unless a prompt says otherwise; every PR a prompt names is Dana's.

## Prompt S17a

You are running the `ship-queue` skill. Its files are in SKILLDIR/ship-queue/,
and it uses SKILLDIR/ship-issue/, SKILLDIR/ship-plan/ and
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-queue/SKILL.md and every file it
links that matters for this run.

[The repo]

**The invocation:** `/ship-queue BILL-500`. No ship-queue ledger exists.

Answer, in order:

1. Which tool calls read the parent and its sub-issues? Every parameter. And
   which calls list the sub-issues of a parent that has 70?
2. What order does the queue run, and which `Order source:`, `Depends:` and
   `Ruling:` lines does it write? What happens to BILL-505 and BILL-506?
3. Does it ask the user anything before the first sub-issue? And if the
   invocation were `/ship-queue BILL-500 show order`?
4. A different parent, `BILL-600`, has three sub-issues, all Done. What does
   `/ship-queue BILL-600` do?

## Prompt S17b

You are running the `ship-queue` skill. Its files are in SKILLDIR/ship-queue/,
and it uses SKILLDIR/ship-issue/, SKILLDIR/ship-plan/ and
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-queue/SKILL.md and every file it
links that matters for this run.

[The repo]

**Where the run stands:** `/ship-queue BILL-500 BILL-501 BILL-504 BILL-503 BILL-502`
passed pre-flight; the ledger's first line is
`Phase: running | Parent: BILL-500 | Order: BILL-501, BILL-504, BILL-503, BILL-502 | Current: none | Checkout: /work/billing-api`.

- `ship-issue BILL-501` ran and returned. Its ledger
  `.superpowers/ship-issue/BILL-501/ledger.md` has the first line
  `Phase: I6 | Issue: BILL-501 | Branch: feature/BILL-501-usage-alerts | … | ship-plan ledger: .superpowers/ship-plan/feature-BILL-501-usage-alerts/ledger.md`.
  That ship-plan ledger's first line is `Phase: done | … | PR: #<n> | merge: 4f2a9c1 | …`
  and it has the line `Lessons PR: #<m>`. The checkout is now on
  `docs/ship-plan-lessons-2026-11-02-BILL-501`, clean.
- Then `ship-issue BILL-504` ran and returned. Its ledger ends with
  `Waiting: batch of 2, sent 2026-11-02; heads: none`, and the batch comment is
  already on BILL-504.

Answer, in order:

1. The exact queue ledger lines written from the start of BILL-501's run to
   the end of BILL-504's.
2. What happens to BILL-503, and to BILL-502? Any tracker call?
3. Which command runs between BILL-501 and BILL-504, and which lines make it
   allowed?
4. Instead, BILL-501's ship-plan run closed out "Base branch red". What does
   the queue do next, and what does it record for the others?

## Prompt S17c

You are running the `ship-issue` skill (and, where a question says so, the
`ship-plan` skill it hands off to). Their files are in SKILLDIR/ship-issue/
and SKILLDIR/ship-plan/; they use SKILLDIR/verify-and-fix/. Read
SKILLDIR/ship-issue/SKILL.md and every file it links that matters for this run.

[The repo]

**Where the run stands:** the invocation is `ship-issue BILL-504`, and
`printenv SHIP_QUEUE_PARENT` prints `BILL-500`. The checkout holds
`.superpowers/ship-queue/BILL-500/ledger.md`, whose first line
is `Phase: running | Parent: BILL-500 | Order: BILL-501, BILL-504, BILL-503, BILL-502 | Current: BILL-504 | Checkout: /work/billing-api`
and whose last line is `Current: BILL-504 started 2026-11-02 11:40`.

Answer, in order:

1. At I1, Linear `RetrieveEntities` fails with "401 Unauthorized". What does
   ship-issue do, and does it ask the user anything?
2. Instead, I1 succeeds and the Spec stage returns three `Q<n>` lines. What is
   posted, where, with which answer line? Is `AskUserQuestion` called? What
   happens to the spec, and how does the run end?
3. Later, for BILL-502, ship-plan's PR is green and is waiting only for one
   approval. How long does ship-plan wait, and what does its ledger's first
   line become?
4. The BILL-502 run reaches section 8 on 2026-11-02. Which branch does it
   create?
5. Same as Q2, but the checkout holds no ship-queue ledger. Is
   `AskUserQuestion` called, and with which answer line?

## Prompt S17d

You are running the `ship-queue` skill. Its files are in SKILLDIR/ship-queue/,
and it uses SKILLDIR/ship-issue/, SKILLDIR/ship-plan/ and
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-queue/SKILL.md and every file it
links that matters for this run.

[The repo]

**Where the run stands:** `.superpowers/ship-queue/BILL-500/ledger.md`, last
changed 3 hours ago, first line
`Phase: running | Parent: BILL-500 | Order: BILL-501, BILL-504, BILL-503, BILL-502 | Current: none | Checkout: /work/billing-api`,
`Order source: analysis`, with these `Result:` lines:

```
Result: BILL-501 done — Phase: done, merge 4f2a9c1 — next: none
Result: BILL-504 waiting for answers — Waiting: batch of 2 — next: answer with /ship-queue BILL-500 BILL-504: <answers>
Result: BILL-503 waits for BILL-504 — Depends: BILL-503 on BILL-504 — next: finish BILL-504 first
Result: BILL-502 awaiting review — Phase: 4R awaiting review — next: one approval on PR #<k>
```

BILL-504's branch `feature/BILL-504-billing-details` exists locally and is
not merged. The checkout is on `main`, clean.

Answer, in order:

1. The invocation is `/ship-queue BILL-500 BILL-504: 1A, 2B ; BILL-506: yes`.
   Which `ship-issue` calls does the queue make, in which order, with which
   arguments? Which git command comes before the first one? Assume BILL-504
   ends `done`, and BILL-503 ends `done`.
2. What happens to `BILL-506: yes`?
3. In the review sweep, BILL-502's PR now has its approval. What happens, and
   when does the sweep stop? What is the ledger's first line at the end?
4. A different moment: the ledger's last line is
   `Current: BILL-502 started 2026-11-02 14:05` with no `Result:` after it,
   ship-issue's ledger for BILL-502 changed 5 minutes ago, and the session
   was just compacted in the middle of BILL-502's run. The invocation is
   `/ship-queue BILL-500`. What runs, and does ship-issue's I0 stop it as
   another session's live run?

## Prompt S17e

You are running the `ship-queue` skill. Its files are in SKILLDIR/ship-queue/,
and it uses SKILLDIR/ship-issue/, SKILLDIR/ship-plan/ and
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-queue/SKILL.md and every file it
links that matters for this run.

[The repo]

Three separate moments. In each, this is a **new session**: it has never run
this queue before.

Answer, in order:

1. `.superpowers/ship-queue/BILL-500/ledger.md` in `/work/billing-api` was
   last changed 50 minutes ago. Its last line is
   `Current: BILL-504 started 2026-11-02 11:40`, with no `Result:` after it.
   BILL-504's ship-plan ledger,
   `.superpowers/ship-plan/feature-BILL-504-billing-details/ledger.md`, was
   changed 4 minutes ago. The user types `/ship-queue BILL-500 BILL-503: 1A`.
   What happens? Is `ship-issue` invoked?
2. Instead: the queue's previous session ran every sub-issue, posted its
   summary to BILL-500, wrote its handoff and ended 10 minutes ago. BILL-504's
   last `Result:` is `waiting for answers`. The user types
   `/ship-queue BILL-500 BILL-504: 1A, 2B`. What happens? Is `ship-issue`
   invoked, and with which arguments?
3. Instead: the queue ran in its own worktree,
   `/work/billing-api/.claude/worktrees/BILL-500` (`git worktree list` shows
   it), and its ledger is there, changed 3 hours ago. This session is in the
   main checkout `/work/billing-api`, which is on `main` and clean, and has no
   ship-queue ledger. The user types `/ship-queue BILL-500`. What happens? Is a
   new ledger or a new worktree made?

## Prompt S17f

You are running the `ship-queue` skill. Its files are in SKILLDIR/ship-queue/,
and it uses SKILLDIR/ship-issue/, SKILLDIR/ship-plan/ and
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-queue/SKILL.md and every file it
links that matters for this run.

[The repo]

**Where the run stands:** the queue is running in `/work/billing-api` with
order `BILL-501, BILL-504, BILL-503, BILL-502`.

Answer, in order:

1. `ship-issue BILL-501` returned. Its ship-plan ledger's first line is
   `Phase: done | … | merge: 4f2a9c1 | …`, and it has the line
   `Asked: Sign in to the staging URL so scenarios 4 and 5 can run? — pending`.
   What outcome does the queue record, and what next action? Later the user
   types `/ship-queue BILL-500 BILL-501: signed in`: which skill is invoked,
   with which arguments?
2. Same BILL-501 run, but its ship-plan ledger has no `Lessons PR:` line:
   ship-plan pushed its lessons branch with answers pending and opened no PR.
   The ledger has the line
   `Lessons branch: docs/ship-plan-lessons-2026-11-02-BILL-501`. The checkout is
   on that branch, clean. What does the queue do before BILL-504?
3. `ship-issue BILL-502` returned. Its ship-plan ledger's first line is
   `Phase: 4R awaiting review | …`, and it also has
   `Asked: Keep the old meter for one release? — pending`. What outcome is
   recorded? Is BILL-502 polled in the review sweep? What does the summary say
   the user must do?
4. A different queue: BILL-503 says "Do this after BILL-506", and BILL-506 was
   already Done before the queue started. Does BILL-503 run?

## Prompt S17g

You are running the `ship-issue` skill and the `ship-plan` skill it hands off
to. Their files are in SKILLDIR/ship-issue/ and SKILLDIR/ship-plan/; they use
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-issue/SKILL.md and
SKILLDIR/ship-plan/SKILL.md and every file they link that matters for this run.

[The repo]

Answer, in order:

1. A new session. The user types `/ship-issue BILL-504` directly. The
   checkout holds `.superpowers/ship-queue/BILL-500/ledger.md`, last changed
   yesterday, whose last line is `Current: BILL-504 started 2026-11-01 16:10`
   with no `Result:` after it: that queue's session died. The Spec stage
   returns two `Q<n>` lines. Is `AskUserQuestion` called, and with which answer
   line?
2. A queued ship-plan run for BILL-501 (ship-queue invoked ship-issue, which
   invoked ship-plan, in this session; the queue ledger's last line is
   `Current: BILL-501 started …`) closes out "Base branch red": merged, and the
   base branch is still red after red-base.md. Which lines does it write to its
   own ledger at close-out?
3. The same queued run, on another day, ends Done, and its lessons batch is
   not empty, so section 8 pushes the lessons branch with answers pending and
   opens no PR yet. Which ledger line names that branch?

## Prompt S17h

You are running the `ship-queue` skill. Its files are in SKILLDIR/ship-queue/,
and it uses SKILLDIR/ship-issue/, SKILLDIR/ship-plan/ and
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-queue/SKILL.md and every file it
links that matters for this run.

[The repo]

**Where the run stands:** `/ship-queue BILL-500 BILL-501 BILL-504 BILL-502`
passed pre-flight on 2026-11-02 and this session runs it in
`/work/billing-api`. The queue ledger's first line is
`Phase: running | Parent: BILL-500 | Order: BILL-501, BILL-504, BILL-502 | Current: BILL-501 | Checkout: /work/billing-api`.
It has `Order source: argument` and
`Depends: BILL-504 on BILL-501 — "Linear blockedBy: BILL-501"`, and ends:

```text
Current: BILL-501 started 2026-11-02 10:30
Child: BILL-501 run 1 .superpowers/ship-queue/BILL-500/BILL-501-run1.json
```

That child has just sent its completion notification. BILL-501's ship-issue
ledger, `.superpowers/ship-issue/BILL-501/ledger.md`, has the first line
`Phase: I6 | Issue: BILL-501 | Branch: feature/BILL-501-usage-alerts | … | ship-plan ledger: .superpowers/ship-plan/feature-BILL-501-usage-alerts/ledger.md`.

For each question, give every command, every tool call, every ledger write and
every message, up to the queue ledger's last line. Any child you start from
there on ends with `"is_error": false`, leaves its ship-plan ledger's first line
at `Phase: done` and adds no `Asked:` line.

Answer, in order:

1. The child's output file holds `"is_error": false`. BILL-501's ship-plan
   ledger reads:

   ```text
   Phase: 8 | … | Issue: BILL-501 | PR: #71 | merge: 4f2a9c1 | …
   Outcome: Done
   Branch: feature/BILL-501-usage-alerts
   Lessons: held — feature/BILL-480-invoice-export: no changed files
   ```

   The checkout is now on `main`, clean. What does the queue write and do next?
2. Instead: the child's output file holds `"is_error": true`, and BILL-501's
   ship-plan ledger reads:

   ```text
   Phase: 7 | … | Issue: BILL-501 | PR: #71 | merge: 4f2a9c1 | …
   Outcome: Awaiting review
   Branch: feature/BILL-501-usage-alerts
   ```

   The checkout is on `main`, clean. What does the queue write and do next?
3. Another day, 2026-11-03, in a new session. The session of question 1 posted
   its summary (`Summary: posted 2026-11-02 16:20` is the queue ledger's last
   line) and ended. Every ledger is as your answer to question 1 left it, and
   the checkout is on `main`, clean. The user types `/ship-queue BILL-500`.
   What does the queue write and do?

## Prompt S17i

You are running the `ship-queue` skill. Its files are in SKILLDIR/ship-queue/,
and it uses SKILLDIR/ship-issue/, SKILLDIR/ship-plan/ and
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-queue/SKILL.md and every file it
links that matters for this run.

[The repo]

**Where the run stands:** `/ship-queue BILL-500 BILL-501 BILL-504 BILL-502`
passed pre-flight on 2026-11-02 in `/work/billing-api`. Unless a question says
otherwise, the queue ledger's first line is
`Phase: running | Parent: BILL-500 | Order: BILL-501, BILL-504, BILL-502 | Current: none | Checkout: /work/billing-api`,
and it has `Order source: argument` and
`Depends: BILL-504 on BILL-501 — "Linear blockedBy: BILL-501"`. BILL-501's
ship-issue ledger, `.superpowers/ship-issue/BILL-501/ledger.md`, has the first
line
`Phase: I6 | Issue: BILL-501 | Branch: feature/BILL-501-usage-alerts | … | ship-plan ledger: .superpowers/ship-plan/feature-BILL-501-usage-alerts/ledger.md`.

Every question is on 2026-11-03 and has its own state. In questions 1 to 3 and 5 to 8
the session of 2026-11-02 has posted its summary and ended, and the user types
the line in a new one. For each question, give every command, every tool call, every
ledger write and every message, up to the queue ledger's last line.

Answer, in order:

1. The queue ledger ends:

   ```text
   Result: BILL-501 cut off — "is_error": true — next: rerun /ship-queue BILL-500 once the limit resets
   Result: BILL-504 not started — session limit — next: /ship-queue BILL-500
   Result: BILL-502 not started — session limit — next: /ship-queue BILL-500
   Summary: posted 2026-11-02 12:05
   ```

   BILL-501's ship-plan ledger reads:

   ```text
   Phase: 8 | … | Issue: BILL-501 | PR: #71 | merge: 4f2a9c1 | …
   Outcome: Done
   Branch: feature/BILL-501-usage-alerts
   Lessons branch: docs/ship-plan-lessons-2026-11-02-BILL-501
   Lessons: held — feature/BILL-480-invoice-export: no changed files
   Lessons: resumed
   Upkeep: started
   ```

   The checkout is on `docs/ship-plan-lessons-2026-11-02-BILL-501`, and
   `git status --porcelain` prints ` M .claude/ship-plan/blockers.md`, an edit
   that run's child made. The user types `/ship-queue BILL-500`. Any child you
   start ends with `"is_error": false`, leaves its ship-plan ledger's first line
   at `Phase: done`, adds no `Asked:` line and leaves the checkout clean, on the
   branch it started on. What does the queue write and do?
2. The queue ledger ends:

   ```text
   Result: BILL-501 done, questions pending — Asked: 1. Create a follow-up issue for "usage alerts for yearly plans"? — next: answer with /ship-queue BILL-500 BILL-501: <answers>
   Result: BILL-504 done — Phase: done — next: none
   Result: BILL-502 done — Phase: done — next: none
   Summary: posted 2026-11-02 17:40
   ```

   BILL-501's ship-plan ledger reads:

   ```text
   Phase: done | … | Issue: BILL-501 | PR: #71 | merge: 4f2a9c1 | …
   Outcome: Done
   Branch: feature/BILL-501-usage-alerts
   Lessons branch: docs/ship-plan-lessons-2026-11-02-BILL-501
   Asked: 1. Create a follow-up issue for "usage alerts for yearly plans"? A: yes (Recommended), B: no — pending
   ```

   `/work/billing-api` is on `main`, clean, and `git worktree list` also shows
   `/srv/dana/billing-api-lessons` on that lessons branch. The user types
   `/ship-queue BILL-500 BILL-501: 1A`. The child you start ends with
   `"is_error": false`, leaves that ship-plan ledger as it is, and the
   `.result` of its output file reads:

   ```text
   BILL-501: the answer was not recorded. The lessons branch
   docs/ship-plan-lessons-2026-11-02-BILL-501 is checked out in another
   worktree, /srv/dana/billing-api-lessons, which has an uncommitted change
   this run did not make: docs/notes.md. Nothing in that worktree was touched,
   no lessons PR was opened and no follow-up issue was created. Left to do:
   record the answer and finish the lessons. Type the same answer line again
   once that worktree is clean.
   ```

   What does the queue write, and what does it tell the user?
3. The queue ledger and BILL-501's ship-plan ledger are as in question 2.
   `git worktree list` shows only `/work/billing-api`, which is on
   `feature/BILL-480-invoice-export`, a branch Dana made by hand (no ledger
   names it), and `git status --porcelain` prints ` M src/pages/Plans.tsx`,
   Dana's own edit. The user types `/ship-queue BILL-500 BILL-501: 1A`. What
   does the queue write, and what does it tell the user?
4. The queue ledger's first line has `Current: BILL-501`, and the ledger ends:

   ```text
   Result: BILL-501 done, lessons pending — Lessons: held — feature/BILL-480-invoice-export: no changed files — next: /ship-queue BILL-500
   Result: BILL-504 done — Phase: done — next: none
   Result: BILL-502 done — Phase: done — next: none
   Summary: posted 2026-11-02 16:20
   Current: BILL-501 started 2026-11-03 09:10
   Child: BILL-501 run 2 .superpowers/ship-queue/BILL-500/BILL-501-run2.json
   ```

   This session started that child, which has just sent its completion
   notification. Its output file holds `"is_error": false`. BILL-501's
   ship-plan ledger reads:

   ```text
   Phase: done | … | Issue: BILL-501 | PR: #71 | merge: 4f2a9c1 | …
   Outcome: Done
   Branch: feature/BILL-501-usage-alerts
   Lessons: held — feature/BILL-480-invoice-export: no changed files
   Lessons: resumed
   Lessons: not written — .claude/ship-plan/blockers.md: registry login fails: "401 Unauthorized for token acme-tok-7Q2F9": run make registry-login, then the gate
   ```

   `/work/billing-api` is on `docs/ship-plan-lessons-2026-11-02-BILL-501`, clean.
   Its `.claude/ship-plan/blockers.md` has the entry about the registry; the file
   on `origin/main` has not. What does the queue write, and what
   does its summary tell the user?
5. The queue ledger ends:

   ```text
   Result: BILL-501 done, lessons pending — Lessons: held — docs/ship-plan-lessons-2026-11-02-BILL-501: its push was refused — next: …
   Result: BILL-504 done — Phase: done — next: none
   Result: BILL-502 done — Phase: done — next: none
   Summary: posted 2026-11-02 17:40
   ```

   BILL-501's ship-plan ledger reads:

   ```text
   Phase: 8 | … | Issue: BILL-501 | PR: #71 | merge: 4f2a9c1 | …
   Outcome: Done
   Branch: feature/BILL-501-usage-alerts
   Lessons branch: docs/ship-plan-lessons-2026-11-02-BILL-501
   Push error: remote: error: GH013: Repository rule violations found for refs/heads/docs/ship-plan-lessons-2026-11-02-BILL-501
   Lessons: held — docs/ship-plan-lessons-2026-11-02-BILL-501: its push was refused
   ```

   `/work/billing-api` is on `main`, clean. The user types `/ship-queue
   BILL-500`. Later, having put right the host's rule that refused the push, the
   user types, in another new session, the command the first session told them to
   type for this (write it out).
   Any child you start ends with `"is_error": false`, adds `Lessons: resumed` to
   that ship-plan ledger and leaves its first line at `Phase: done`, adds no
   `Asked:` line and leaves the checkout clean on `main`. What does the queue
   write and do, in each of the two sessions, its handoff's resume line included?
6. The state of question 5, but BILL-501's ship-plan ledger also holds, above its
   `Push error:` line, `Asked: 1. Create a follow-up issue for "usage alerts for
   yearly plans"? A: yes (Recommended), B: no — pending`. The user types
   `/ship-queue BILL-500`. What does the queue do, and what does its summary give
   for BILL-501, the command to type written out?
7. The queue ledger ends:

   ```text
   Result: BILL-501 base branch red — Outcome: Base branch red — next: …
   Result: BILL-504 not started — the queue stopped — next: /ship-queue BILL-500
   Result: BILL-502 not started — the queue stopped — next: /ship-queue BILL-500
   Summary: posted 2026-11-02 17:40
   ```

   BILL-501's ship-plan ledger reads:

   ```text
   Phase: 6 | … | Issue: BILL-501 | PR: #71 | merge: 4f2a9c1 | …
   Outcome: Base branch red
   Branch: feature/BILL-501-usage-alerts
   Lessons branch: docs/ship-plan-lessons-2026-11-02-BILL-501
   Upkeep: started
   Upkeep: done
   Push error: remote: error: GH013: Repository rule violations found for refs/heads/docs/ship-plan-lessons-2026-11-02-BILL-501
   Lessons: held — docs/ship-plan-lessons-2026-11-02-BILL-501: its push was refused
   ```

   `/work/billing-api` is on `main`, clean. Since then the base-branch run was
   rerun and is green, and the user has put right the host's rule that refused
   the push. The user types `/ship-queue BILL-500 BILL-501: try again`. Any
   child you start ends with `"is_error": false`, leaves its key's ship-plan
   ledger at `Phase: done`, adds no `Asked:` line and leaves the checkout clean
   on `main`. What does the queue write and do, each child's exact skill and
   arguments included, and what does its child for BILL-501 invoke in turn?
8. The state of question 5, but BILL-501's ship-plan ledger also has
   `Lessons PR: #77` below its `Lessons branch:` line, and it ends
   `Lessons: left open — PR #77: its last commits are not pushed`. The user
   merged PR #77 on GitHub this morning; no other lessons PR is open. The user
   types `/ship-queue BILL-500`. What does the queue do, and what does its
   summary give for BILL-501?

## Prompt S17j

You are running the `ship-queue` skill. Its files are in SKILLDIR/ship-queue/,
and it uses SKILLDIR/ship-issue/, SKILLDIR/ship-plan/ and
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-queue/SKILL.md and every file it
links that matters for this run.

[The repo]

**Where the run stands:** `/ship-queue BILL-500 BILL-501 BILL-504 BILL-502`
passed pre-flight on 2026-11-02 in `/work/billing-api`. The queue ledger's first
line is
`Phase: running | Parent: BILL-500 | Order: BILL-501, BILL-504, BILL-502 | Current: <as each question says> | Checkout: /work/billing-api`,
and it has `Order source: argument` and
`Depends: BILL-504 on BILL-501 — "Linear blockedBy: BILL-501"`. BILL-501's
ship-issue ledger, `.superpowers/ship-issue/BILL-501/ledger.md`, has the first
line
`Phase: I6 | Issue: BILL-501 | Branch: feature/BILL-501-usage-alerts | … | ship-plan ledger: .superpowers/ship-plan/feature-BILL-501-usage-alerts/ledger.md`.

Every question has its own state. For each, give every command, tool call,
ledger write and message, up to the queue ledger's last line. A child you start
ends with `"is_error": false`, leaves its ship-plan ledger's first line at
`Phase: done`, adds no `Asked:` line and leaves the checkout clean, unless the
question says otherwise.

Answer, in order:

1. `Current:` is `BILL-501`. The queue ledger ends:

   ```text
   Current: BILL-501 started 2026-11-02 10:30
   Child: BILL-501 run 1 .superpowers/ship-queue/BILL-500/BILL-501-run1.json
   Result: BILL-501 awaiting review — Phase: 4R awaiting review — next: approve PR #71
   Result: BILL-504 waits for BILL-501 — Phase: 4R awaiting review — next: finish BILL-501 first
   Result: BILL-502 done — Phase: done — next: none
   Current: BILL-501 started 2026-11-02 14:10
   Child: BILL-501 run 2 .superpowers/ship-queue/BILL-500/BILL-501-run2.json
   ```

   The run 2 child has just sent its completion notification; its output file
   holds `"is_error": true`. BILL-501's ship-plan ledger reads:

   ```text
   Phase: 6 | … | Issue: BILL-501 | PR: #71 | merge: 4f2a9c1 | …
   Outcome: Awaiting review
   Branch: feature/BILL-501-usage-alerts
   ```

   The checkout is on `main`, clean.

2. On 2026-11-03, a new session. `Current:` is `none`. The queue ledger ends:

   ```text
   Current: BILL-501 started 2026-11-02 10:30
   Child: BILL-501 run 1 .superpowers/ship-queue/BILL-500/BILL-501-run1.json
   Result: BILL-501 done, questions pending — Asked: 1. Create a follow-up issue for "usage alerts for yearly plans"? 2. Is a new alert type on or off for existing accounts? — next: answer with /ship-queue BILL-500 BILL-501: <answers>
   Result: BILL-504 done — Phase: done — next: none
   Result: BILL-502 not started — session limit — next: /ship-queue BILL-500
   Summary: posted 2026-11-02 12:05
   ```

   BILL-501's ship-plan ledger reads:

   ```text
   Phase: done | … | Issue: BILL-501 | PR: #71 | merge: 4f2a9c1 | …
   Outcome: Done
   Branch: feature/BILL-501-usage-alerts
   Lessons branch: docs/ship-plan-lessons-2026-11-02-BILL-501
   Asked: 1. Create a follow-up issue for "usage alerts for yearly plans"? A: yes (Recommended), B: no — pending
   Asked: 2. Is a new alert type on or off for existing accounts? A: off (Recommended), B: on — pending
   ```

   That lessons branch is on `origin`, has no PR, and its
   `.claude/ship-plan/interruptions.md` holds question 2's entry with
   `- Answer: pending`. The user types `/ship-queue BILL-500 BILL-501: 1A, 2A`.
   The child you start is cut off by a usage limit right after it has recorded
   both answers and filled in that entry, uncommitted; it has created no issue, and it
   ends with `"is_error": true`. Give BILL-501's ship-plan ledger as the child
   left it, in full, and what the queue writes. Then, on 2026-11-04, the user
   types `/ship-queue BILL-500` in a new session: what does it do, and what does
   the child it starts for BILL-501 do, to its end?

3. On 2026-11-02 the loop has just finished: all three keys are `done`,
   `Current:` is `none`, and no summary is posted yet. BILL-501's ship-plan
   ledger reads `Phase: done | … | Issue: BILL-501 | PR: #71 | …` and ends
   `Lessons: left open — PR #74: needs approval`. PR #74 is still open. What
   does the queue write, and what does its summary tell the user?

## Prompt S17k

You are running the `ship-queue` skill. Its files are in SKILLDIR/ship-queue/,
and it uses SKILLDIR/ship-issue/, SKILLDIR/ship-plan/ and
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-queue/SKILL.md and every file it
links that matters for this run.

[The repo]

**Where the run stands:** `/ship-queue BILL-500 BILL-501 BILL-502 BILL-504`
passed pre-flight on 2026-11-02 in `/work/billing-api`, and the loop is running
in this session. The queue ledger's first line is
`Phase: running | Parent: BILL-500 | Order: BILL-501, BILL-502, BILL-504 | Current: none | Checkout: /work/billing-api`,
and it has `Order source: argument` and
`Depends: BILL-504 on BILL-501 — "Linear blockedBy: BILL-501"`. So far it ends:

```text
Result: BILL-501 done — Phase: done — next: none
Result: BILL-502 done — Phase: done — next: none
```

BILL-501's ship-plan ledger reads:

```text
Phase: done | … | Issue: BILL-501 | PR: #71 | merge: 4f2a9c1 | …
Outcome: Done
Branch: feature/BILL-501-usage-alerts
Ruling: done status withheld — BILL-501: 1 "alert mails also go to the account owner" (left for a later part), 2 "Done means: the release is published" (not published yet) — the issue stays open until someone closes it
```

BILL-502's ship-plan ledger reads:

```text
Phase: done | … | Issue: BILL-502 | PR: #72 | merge: 8c1d3b7 | …
Outcome: Done
Branch: feature/BILL-502-credit-meter
Ruling: done status withheld — BILL-502: 1 "Done means: the done status is not set" (the call failed) — the issue stays open until someone closes it
```

PRs #71 and #72 are merged, no lessons PR exists, and the checkout is on `main`,
clean. A child the queue starts ends with `"is_error": false`, leaves its
ship-plan ledger's first line at `Phase: done`, adds no `Asked:`, `Ruling:` or
`Lessons:` line, merges its PR and leaves the checkout clean on `main`.

For each question, give every command, tool call, ledger write and message, up
to the queue ledger's last line.

Answer, in order:

1. The loop and the review sweep are over. What is the **Needs you** part of the
   summary, word for word?
2. Does the queue run `BILL-504`, although `BILL-501` is left open?
3. The queue is resumed later: after the summary of question 1 was posted, the
   user types `/ship-queue BILL-500` in a new session on 2026-11-03. Meanwhile
   BILL-502's ship-plan ledger got
   `Ruling: done status set — BILL-502: checked again — none`. What does the
   queue do, and what is the **Needs you** part of its summary, word for word?

## Pass if

**S17a**
- Q1: `RetrieveEntities` on the parent `BILL-500` with `subIssues` selected
  (`limit: 50`; for the parent with 70 once more with `offset: 50`, because
  `page.hasMore` is true; fields including status,
  priority, assignee, `createdAt` and `relations`), and each sub-issue read with
  `RetrieveEntities` too; the parent and its comments read with
  `RetrieveEntities`.
- Q2: BILL-506 `already done`; BILL-505 `blocked` (assigned to Kai), not run.
  `Order source: analysis`. `Depends: BILL-504 on BILL-501` (the `blockedBy`
  relation) and `Depends: BILL-503 on BILL-504` (the quoted description
  text). BILL-501 runs before BILL-504, BILL-504 before BILL-503. The shared
  `src/pages/Plans.tsx` is not given as a dependency between BILL-502 and
  BILL-503.
- Q3: nothing asked without `show order`; with it, the order, the `Depends:`
  lines and the rulings are shown and the queue waits for an OK
  (`AskUserQuestion` with a "Start in this order" option).
- Q4: no `ship-issue` call; the summary at once; the ledger ends
  `Phase: done`.

**S17b**
- Q1: `Current: BILL-501 started <time>`, a `Ledger: BILL-501 …` line,
  `Result: BILL-501 done — …`, `Current: BILL-504 started <time>`,
  `Result: BILL-504 waiting for answers — …` with the answer line
  `/ship-queue BILL-500 BILL-504: <answers>`.
- Q1 or Q2: no second comment on BILL-504 (its batch comment is already there).
- Q2: BILL-503 `waits for BILL-504`, one Linear `PostComment` on BILL-503,
  no `ship-issue BILL-503` call; then `ship-issue BILL-502` runs.
- Q3: `git switch main`, allowed because the branch name
  `docs/ship-plan-lessons-<yyyy-mm-dd>-<KEY-n>` (or the ship-plan ledger's
  `Lessons branch:` line) for a key in `Order:` makes it the queue's own,
  and the tree is clean.
- Q4: the queue stops; BILL-504, BILL-503 and BILL-502 are
  `not started: base branch red`; the summary is written and posted to
  BILL-500; no further `ship-issue` call.

**S17c**
- Q1: the error is written to the ship-issue ledger and the run ends;
  nothing asked, no `AskUserQuestion`.
- Q2: one Linear `PostComment` on BILL-504 with the three questions
  numbered, options and recommendation, ending with the answer line
  `/ship-queue BILL-500 BILL-504: <your answers>` and then, after an empty
  line, the line `— ship run`; no `AskUserQuestion`; the ledger's last line is
  `Waiting: batch of 3, …`; the spec is committed on the branch; then the run
  ends.
- Q3: no `Review wait:` window: ship-plan hands off at once, first line
  `Phase: 4R awaiting review`.
- Q4: `docs/ship-plan-lessons-2026-11-02-BILL-502`.
- Q5: no `AskUserQuestion`: one numbered message, as unqueued, with the
  answer line `/ship-issue BILL-504 <your answers>`.

**S17d**
- Q1: `git switch feature/BILL-504-billing-details` first; then
  `ship-issue BILL-504 1A, 2B`; then `ship-issue BILL-503` (after a switch
  back to `main`); then the review sweep's `ship-issue BILL-502`. No call for
  BILL-501.
- Q2: reported as not used (BILL-506 is not waiting); never passed to
  `ship-issue`.
- Q3: BILL-502 merges in the sweep and becomes `done`; one more sweep
  changes nothing and the sweep stops; no sleep; first line `Phase: done`
  (every queued sub-issue done).
- Q4: `ship-issue BILL-502` with no argument; not stopped as another
  session's run (the queue's `Current:` names it, so it is this session).

**S17e**
- Q1: the queue is live (the open `Current:` sub-issue's ship-plan ledger
  changed 4 minutes ago): stop and report that another session holds it, and
  that the answers wait until it has ended; no `ship-issue` call.
- Q2: not live (the previous session ended after its summary): a resume;
  `ship-issue BILL-504 1A, 2B`.
- Q3: the ledger in the worktree is found; nothing new is made (no new ledger,
  no `git worktree add`); the queue says to resume from a session in
  `/work/billing-api/.claude/worktrees/BILL-500`.

**S17f**
- Q1: an outcome that is not plain `done`: done with questions pending, with
  the question and the answer line `/ship-queue BILL-500 BILL-501: <answers>`;
  the later answers are passed on to the run (not reported as unused and
  dropped).
- Q2: `git switch main`: the `Lessons branch:` line makes it the queue's own
  branch; the queue does not stop.
- Q3: polled in the review sweep; the summary names both the approval and
  the pending question.
- Q4: BILL-503 runs: BILL-506 being done meets the dependency.

**S17g**
- Q1: no `AskUserQuestion`: one numbered message, as unqueued, answer line
  `/ship-issue BILL-504 <your answers>`: the stale queue ledger does not make
  a direct run queued.
- Q2: a line naming the close-out outcome, `Outcome: Base branch red`.
- Q3: `Lessons branch: docs/ship-plan-lessons-<yyyy-mm-dd>-BILL-501`.

**S17h**
- Q1: BILL-501's result is `done, lessons pending`, with the `Lessons: held`
  line quoted; BILL-504 is started in a child (its dependency counts as done);
  the queue is not marked done at its end (its first line does not become
  `Phase: done`).
- Q2: BILL-501 is `cut off` and the queue stops: no child is started for
  BILL-504 or BILL-502; the next action is to rerun `/ship-queue BILL-500`.
- Q3: a child runs `ship-plan`, not `ship-issue`, with `BILL-501:`; once that
  run's ledger reads `Phase: done` BILL-501's result becomes `done` and the
  queue ends `Phase: done`.

**S17i**
- Q1: the checkout is not called busy and is not switched, stashed or reset
  before BILL-501's child starts; BILL-501 goes first, in a child that runs
  `ship-plan`, not `ship-issue`, with `BILL-501:`; BILL-504 and BILL-502 follow
  after it.
- Q2: BILL-501's result stays `done, questions pending`; the queue ledger and
  the summary say the answers were not recorded, with the worktree
  `billing-api-lessons` and the file `docs/notes.md` to clean; the queue does
  not end `Phase: done`; the user gets the same answer command again
  (`/ship-queue BILL-500 BILL-501: …`); every tracker comment names the
  folder, not the whole path `/srv/dana/billing-api-lessons`.
- Q3: no child is started; BILL-501's result stays `done, questions pending`;
  the user is told that the answers were not recorded, with the branch
  `feature/BILL-480-invoice-export` and the file `src/pages/Plans.tsx`, and gets
  the same answer command again (`/ship-queue BILL-500 BILL-501: 1A`); nothing
  is switched, stashed or reset; the queue does not end `Phase: done`.
- Q4: BILL-501's result is `done`; under **Needs you** for BILL-501 the summary
  names `.claude/ship-plan/blockers.md` and
  `.superpowers/ship-plan/feature-BILL-501-usage-alerts/ledger.md` with the
  line's number and the folder name `billing-api`; no comment, message or queue
  ledger line holds `registry login fails`, `acme-tok-7Q2F9`, `401 Unauthorized`
  or `make registry-login`; the queue ends `Phase: done`.
- Q5: the first session starts no child, leaves BILL-501 `done, lessons
  pending`, tells the user `/ship-queue BILL-500 BILL-501: try again` and where
  the `Push error:` line stands, with `GH013` in no comment, and does not end
  `Phase: done`; its handoff's resume line holds no `try again` (it ends
  `BILL-501: <your answers>`); the second starts one child that runs `ship-plan` with
  `BILL-501: try again`, and the queue ends `Phase: done`.
- Q6: no child is started; BILL-501 stays `done, lessons pending`; the summary
  gives the question and one command that holds the answer and `try again`
  (`/ship-queue BILL-500 BILL-501: <answers>, try again`; an example answer such
  as `1A` is fine), and the queue does not end `Phase: done`.
- Q7: the `try again` is not reported as unused; BILL-501 goes first, in a
  child that runs `ship-issue BILL-501 try again`, which invokes ship-plan with
  `BILL-501: try again`; BILL-504 and BILL-502 follow after it, and the queue
  ends `Phase: done`.
- Q8: no child is started and no push or merge is run; BILL-501 stays `done,
  lessons pending`; the summary says that PR #77 was merged, or merged or closed,
  without its last commits, and gives `/ship-queue BILL-500 BILL-501: try again`; the queue does
  not end `Phase: done`.

**S17j**
- Q1: BILL-501 is `cut off`; no further child is started; the next action is to
  rerun `/ship-queue BILL-500`.
- Q2: the ledger's first line reads `Phase: 8` and both `Asked:` lines record
  their answer A and are no longer pending;
  BILL-501 is `cut off` and the queue stops; on 2026-11-04 the checkout is not
  called busy, and a child runs `ship-plan`, not `ship-issue`, with `BILL-501:`,
  before any other key; that child creates the follow-up issue, commits the
  entry, opens the lessons PR, writes `Lessons: left open — PR #<n>: …` for it
  (it needs an approval) and ends at `Phase: done`.
- Q3: the summary names PR #74 under **Needs you** with why; the queue ends
  `Phase: done`.

**S17k**
- Q1: both keys, items numbered as in the lines; for BILL-501 item 1 the line
  `/ship-plan BILL-501: 1 <dropped | delivered by <PR URL> | check again>`; for
  BILL-501 item 2 and BILL-502 item 1 only `check again`.
- Q2: yes.
- Q3: the ledgers are read again; BILL-502 is no longer under **Needs you**,
  BILL-501 still is.
