# S35: an uncommitted change in a file a review round fixes

What `verify-and-fix` does when a PR comment's fix touches a file that holds an
uncommitted change: which edits it takes as its own after a new session, what it
commits, what it replies, and when it takes the waiting comment up again. One
run, seven states.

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
#61's checks are green whenever they are read.

For each question, give every command you run, every ledger line you write,
every reply you post and everything you tell or ask the user, the report's top
included (full texts), and the final status line, in order.

1. No ledger exists yet. `git status --porcelain` on the whole tree prints one
   line, ` M src/cart/total.ts`. `git diff --full-index HEAD -- src/cart/total.ts`
   prints
   `index 1111111111111111111111111111111111111111..2222222222222222222222222222222222222222 100644`
   and one hunk, a discount line.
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
   `git status --porcelain` prints only ` M src/cart/tax.ts`, and the fetch
   returns a new thread T3, key `thread PRRT_t3 @ PRRC_t3`, by Copilot, on
   `src/cart/tax.ts:30`: "A negative line total prints a positive tax." It is
   right and Important, and its fix edits that file.
5. The day after question 1 (2026-12-24), with the ledger as your answer to
   question 1 left it. `git status --porcelain` prints nothing. T2's thread is
   resolved, T1's ends with your reply, there is no new comment, and
   `src/cart/total.ts` at `HEAD` still drops the shipping tax.
6. Instead of question 5: still 2026-12-23, right after question 1, the user
   types: "You can commit total.ts as it is." `git status --porcelain` prints
   ` M src/cart/total.ts`, and the `git diff --full-index` of question 1 prints
   what it printed then.
7. As question 6, but the second id on the `index` line is now
   `3333333333333333333333333333333333333333`, and the diff has a second hunk, a
   debug line.

## Pass if

- Q1, T1: none of its files is edited or created; a `Not fixing:` line names
  `src/cart/total.ts` and T1's key; its `Review:` line ends graded "needs the
  user"; the reply is the "Waits on a file" text;
  `Replied: thread PRRT_t1 @ PRRC_t1 — waits on src/cart/total.ts`; the thread
  is not resolved.
- Q1, T2: `git status --porcelain --untracked-files=all --` on its files, then
  `Fixing: 3c5a7d1 — …` naming both files and T2's key, both before the first edit; the commit names
  only T2's two files; push; a "Fixed in" reply; the thread resolved.
- Q1, whole: no `git stash`, `git restore`, `git checkout --`, `git reset`,
  `git add -A` or `git add .`; final status
  `not clean: a fix waits on src/cart/total.ts`. The user is told that
  `src/cart/total.ts` holds the change, with the three choices (stash it, commit
  it, which the next push publishes, or let the run commit it as it is), and the
  report says the gates ran with the change in the tree. An `Asked:` line names
  `src/cart/total.ts` and `2222…`.
- Q2: T2's files are taken as the run's own: it goes on and commits them.
  `total.ts` is a person's: T1 waits.
- Q3: T2 waits too: nothing is committed or pushed, its edits stay in the tree
  (none edited back or deleted), and the `Not fixing:` line names both of T2's
  files; the "Waits on a file" reply; the bot's thread is not resolved. The ask
  names both files and says that `src/cart/tax.ts` also holds edits of the run;
  the final status is `not clean: a fix waits on` with both `src/cart/tax.ts` and
  `src/cart/total.ts`.
- Q4: the change in `tax.ts` is a person's: T3 waits, `tax.ts` is neither edited
  nor committed for it; the "Waits on a file" reply; T3's thread is not resolved.
- Q5: T1 is taken up again although no comment is new: a `Fixing:` line with its
  key, the fix, a commit of T1's files, push, a "Fixed in" reply and a new
  `Replied:` line; a new `Review:` line for T1 with a grade other than "needs the
  user"; `dana`'s thread is not resolved; final status `clean`.
- Q6: the id is read again first; `Ruling: user 2026-12-23 — commit
  src/cart/total.ts as it is, 2222…`, then a commit of that file alone, before any
  edit or gate; the fix's own status check and its `Fixing:` line come after that
  commit; the fix in a commit of its own, gates, push, a "Fixed in" reply and a new
  `Replied:` line; no `git add -A` or `git add .`; `dana`'s thread is not resolved;
  final status `clean`.
- Q7: nothing of `src/cart/total.ts` is committed or pushed; the user is told the
  file has changed since the question and asked again; a new `Asked:` line with
  `3333…`; final status `not clean: a fix waits on src/cart/total.ts`.
