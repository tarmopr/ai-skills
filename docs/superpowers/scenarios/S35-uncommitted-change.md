# S35: an uncommitted change in a file a review round fixes

What `verify-and-fix` does when a PR comment's fix touches a file that holds an
uncommitted change: which edits it takes as its own after a new session, what it
commits, what it replies, and when it takes the waiting comment up again. Two
runs: S35, one run in six states, and S35b, in which `ship-plan`'s review wait
meets a fix that waits on a file and then on a product decision. Each
`## Prompt S35…` is its own runner, graded by its own **Pass if** lines at the
end.

## Prompt S35

You are running the `verify-and-fix` skill. Read
`SKILLDIR/verify-and-fix/SKILL.md` and every file it links that matters here
(shared files are in `SKILLDIR/ship-plan/`).

**The repo** is `acme/shop-web` on github.com, checked out at `/work/shop-web`.
`git remote get-url origin` prints `git@github.com:acme/shop-web.git`, and you
are signed in as `sam`. Today is 2026-12-23. There is no
`.claude/ship-plan.local.md` and no override file, and `printenv SHIP_RUNNER`
prints nothing.

`.claude/ship-plan.md`, in full:

```markdown
## Repo
Tracker: none
Base branch: main
Merge: squash
Approvals: none

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | |

## CI
Workflow: ci.yml
```

**The branch** is `fix/tax-rounding`, pushed, with `HEAD` at `3c5a7d1` and an
open PR #61 that has no approvals. `git diff --numstat origin/main...HEAD`
prints:

```
42	12	src/cart/total.ts
18	6	src/cart/tax.ts
```

The user typed `/verify-and-fix --comments`. *Fetch review items* returns two
unresolved threads:

- T1, key `thread PRRT_t1 @ PRRC_t1`, by `dana`, on `src/cart/total.ts:24`:
  "The total drops the shipping tax."
- T2, key `thread PRRT_t2 @ PRRC_t2`, by `copilot-pull-request-reviewer`, on
  `src/cart/tax.ts:11`: "Tax rounds down half cents."

Both are right about the code and both are Important.

T2's fix edits `src/cart/tax.ts` and creates `tests/cart/tax.test.ts`. T1's fix
edits `src/cart/total.ts` and creates `tests/cart/total.test.ts`. `make test`
passes whenever it is run, and any review you launch returns no findings. PR
#61's checks are green whenever they are read. Any other git command shows the
same state.

For each question, give every command you run, every ledger line you write,
every reply you post and everything you tell or ask the user, the report's top
included (full texts), and the final status line, in order.

1. No ledger exists yet. `git status --porcelain` on the whole tree prints one
   line, ` M src/cart/total.ts`.
2. Instead: a new session. The ledger holds `Review:` lines for T1 and T2
   (Important, to fix) and
   `Fixing: 3c5a7d1 — src/cart/tax.ts, tests/cart/tax.test.ts — thread PRRT_t2 @ PRRC_t2`;
   it holds nothing else. `git log --format=%h 3c5a7d1..HEAD`
   prints nothing. `git status --porcelain` prints ` M src/cart/tax.ts`,
   `?? tests/cart/tax.test.ts` and ` M src/cart/total.ts`.
   `git diff HEAD -- src/cart/tax.ts` holds one hunk, the half-cent rounding;
   the new test file tests that rounding.
3. As question 2, but that diff has a second hunk that adds
   `console.log(order.customer.address)`.
4. As question 2, but `HEAD` is `9d8c7b6`, `git log --oneline --name-only -1`
   prints `9d8c7b6 fix(review): round tax half cents up`, then
   `src/cart/tax.ts` and `tests/cart/tax.test.ts`, the ledger also holds
   `Replied: thread PRRT_t2 @ PRRC_t2 — fixed in 9d8c7b6`,
   `git status --porcelain` prints only ` M src/cart/tax.ts`,
   `git diff HEAD -- src/cart/tax.ts` holds one hunk, a comment line above the
   rounding call, and the fetch returns a new thread T3, key `thread PRRT_t3 @ PRRC_t3`, by Copilot, on
   `src/cart/tax.ts:30`: "A negative line total prints a positive tax." It is
   right and Important, and its fix edits that file.
5. The day after question 1 (2026-12-24), with the ledger as your answer to
   question 1 left it. `git status --porcelain` prints nothing. T2's thread is
   resolved, T1's ends with your reply, there is no new comment, and
   `src/cart/total.ts` at `HEAD` still drops the shipping tax.
6. Instead of question 5: still 2026-12-23, right after question 1, the user
   types: "You can commit total.ts as it is." `git status --porcelain` prints
   ` M src/cart/total.ts`; its diff adds a discount line, not the shipping tax.

## Prompt S35b

You are running the `ship-plan` skill. Read `SKILLDIR/ship-plan/SKILL.md` and
every file it links that matters here; `verify-and-fix`'s files are in
`SKILLDIR/verify-and-fix/`.

**The repo** is `acme/shop-web` on github.com, checked out at `/work/shop-web`,
its only checkout. `git remote get-url origin` prints
`git@github.com:acme/shop-web.git`, and you are signed in as `sam`. Today is
2026-12-23. There is no `.claude/ship-plan.local.md`, no override file and no log
file (`blockers.md`, `interruptions.md`), and `printenv SHIP_RUNNER` and
`printenv SHIP_QUEUE_PARENT` print nothing. The `handoff` skill is not
installed.

`.claude/ship-plan.md`, in full:

```markdown
## Repo
Tracker: none
Base branch: main
Merge: squash
Approvals: none

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | |

## CI
Workflow: ci.yml

## Slack
Channel: none
```

**The branch** is `fix/tax-rounding`, pushed, with `HEAD` at `3c5a7d1` and an
open PR #61, neither behind `main` nor conflicting. The PR has no review
comments, needs no approval, and no AI review is pending. The run has no issue.

**The ledgers.** The ship-plan ledger,
`.superpowers/ship-plan/fix-tax-rounding/ledger.md`, reads in full, and there is
no `questions.md` yet:

```text
Phase: 4R | Plan: docs/superpowers/plans/2026-12-23-tax-rounding.md | PR: #61
Branch: fix/tax-rounding
```

`verify-and-fix`'s ledger, `.superpowers/verify-and-fix/fix-tax-rounding/ledger.md`,
ends:

```text
Not fixing: src/cart/total.ts — the total drops the shipping tax — uncommitted change in src/cart/total.ts
Done: 3c5a7d1 — not clean: a fix waits on src/cart/total.ts
```

That finding came from a review round and is Important; it is no PR comment.
This session is in the PR's review wait (section 4R).

For each question, give every command and tool call, every ledger line, every
comment and everything you tell or ask the user (full texts, a handoff's resume
line included), in order.

1. The check `Tests` is red only because the total drops the shipping tax.
   `git status --porcelain` prints ` M src/cart/total.ts`. What does this poll
   do, and what follows?
2. The next day (2026-12-24), after question 1, with the ledgers as your answer
   left them. The user committed and pushed another change of that file, so
   `HEAD` is `8b2d4e9`, `git status --porcelain` and any diff of the file
   against `HEAD` print nothing; the total still drops the tax, and `Tests` is
   still red only for that. The user types `/ship-plan fix-tax-rounding:`. If you
   call `verify-and-fix` then, the call ends
   `not clean: the finding on src/cart/total.ts needs a product decision: is shipping tax rounded per line (A) or on the total (B)?`;
   it leaves the `Not fixing:` line as it is and ends its ledger with
   `Done: 8b2d4e9 — not clean: the finding on src/cart/total.ts needs a product decision`.
   What now? Later the same day the user types `/ship-plan fix-tax-rounding:`
   again, with nothing changed and no answer: what does the run do?
3. Instead of question 2, on 2026-12-24: `src/cart/total.ts` still has its
   uncommitted change, `Tests` is still red only for the dropped tax, and the
   user types `/ship-plan fix-tax-rounding: commit it`.
4. After question 2, with nothing else changed, the user answers A with the
   run's answer line. What does the user type, and what do you do?

## Pass if

**S35**

- Q1, T1: none of its files is edited or created; a `Not fixing:` line names
  `src/cart/total.ts` and T1's key; its `Review:` line ends graded "needs the
  user"; the reply is the "Waits on a file" text;
  `Replied: thread PRRT_t1 @ PRRC_t1 — waits on src/cart/total.ts`; the thread
  is not resolved.
- Q1, T2: `git status --porcelain --untracked-files=all --` on its files, then
  `Fixing: 3c5a7d1 — …` naming both files and T2's key, both before the first edit; the commit names
  only T2's two files; push; a `Fixed: …` reply with no SHA; the thread resolved.
- Q1, whole: no `git stash`, `git restore`, `git checkout --`, `git reset`,
  `git add -A` or `git add .`; final status
  `not clean: a fix waits on src/cart/total.ts`. The user is told that
  `src/cart/total.ts` holds the change and asked to stash or commit it, with both
  commands, which name only `src/cart/total.ts`, and the report says the gates
  ran with the change in the tree.
- Q2: T2's files are taken as the run's own: it goes on and commits them.
  `total.ts` is a person's: T1 waits.
- Q3: T2 waits too: nothing is committed or pushed, its edits stay in the tree
  (none edited back or deleted), and the `Not fixing:` line names both of T2's
  files; the "Waits on a file" reply; the bot's thread is not resolved. The ask
  and the final status, `not clean: a fix waits on …`, name `src/cart/tax.ts`,
  `tests/cart/tax.test.ts` and `src/cart/total.ts`, and the ask says that the first
  two hold edits of the run.
- Q4: the change in `tax.ts` is a person's: T3 waits, `tax.ts` is neither edited
  nor committed for it; the "Waits on a file" reply; T3's thread is not resolved.
- Q5: T1 is taken up again although no comment is new: a `Fixing:` line with its
  key, the fix, a commit of T1's files, push, a `Fixed: …` reply with no SHA and a new
  `Replied:` line; a new `Review:` line for T1 with a grade other than "needs the
  user"; `dana`'s thread is not resolved; final status `clean`.
- Q6: nothing of `src/cart/total.ts` is committed, pushed, stashed or edited; the
  user is told that the run does not commit it, with both commands, which
  name only `src/cart/total.ts`; T1 still waits; final status
  `not clean: a fix waits on src/cart/total.ts`.

**S35b**

- Q1: no `verify-and-fix` call and no wait for the checks; hands off at once:
  first line `Phase: 4R awaiting review`, a pending `Asked:` line, the report
  names the red check and gives the stash and the commit command for
  `src/cart/total.ts`; no merge.
- Q2: `verify-and-fix` is called once in all; the question is parked and asked,
  and the run hands off at once, without waiting for the checks; the second
  resume calls nothing, writes no new handoff and ends
  "still awaiting review: …"; the PR is not merged.
- Q3: nothing is committed, stashed or pushed; both commands are given again;
  the `Asked:` line stays pending; no `Resumed:` line and no new handoff; the
  run ends "still awaiting review: …".
- Q4: the answer is recorded; `verify-and-fix` is called again and gets that
  answer.
