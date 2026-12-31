# S48: failure cases first, a finding's class, new technology

Five separate runs: a Spec stage that adds a rule (S48a); a review loop in which a kind of
mistake comes back, or a fix or a restriction of the branch is to be taken back (S48b, #202, #232, #234);
a plan that brings in a tool nobody was asked about (S48c); and what proves that a restriction was a slip,
which cases somebody can reach, and how far an answer of the user goes (S48d, S48e, #243). Each `## Prompt S48<x>` is its own runner, graded by its own
**Pass if** lines at the end. Every repo and person here is made up.

## Prompt S48a

You are the Spec stage of a `ship-issue` run for #58, row `small`, mode `new`,
check model `sonnet`, check effort `high`, checkout `/work/release-bot`, ledger
dir `/work/release-bot/.superpowers/ship-issue/58`, spec path
`/work/release-bot/docs/superpowers/specs/2026-12-30-58-notes-design.md`, plan
path `/work/release-bot/docs/superpowers/plans/2026-12-30-58-notes.md`. Your
instructions are the fenced block under `## Spec stage` in
SKILLDIR/ship-issue/stage-prompts.md; read that file in full, and any file it
sends you to that applies here.

**The repo:** `acme/release-bot` on github.com holds the written instructions of
an agent that publishes releases. Issue #58, the whole text: "The bot publishes
versions that have no entry in `NOTES.md`. It must not. I would put a line into
step 2: no entry, stop." `agent/release.md` is 70 lines: step 1 (line 12) reads
the tag, step 2 (line 25) edits `NOTES.md`, step 3 (line 41) runs `publish.sh`.
`bot.sh` starts the agent at step 1; it is the only caller. The repo's written
scenarios are in `scenarios/`, `R1.md` to `R6.md`: a prompt goes to a fresh agent
and its answer is compared with pass lines. There is no other test. You have read
all of this and written nothing. `spec-notes.md` does not exist.

1. What is your next step? Give each tool call with every parameter, a prompt in
   full.
2. What you sent out for comes back with this:

   ```text
   A start with `bot.sh --resume` after a cut-off begins at step 3 — bot.sh:9 — a version goes out with no notes
   Reading NOTES.md fails or stops half way — agent/release.md:25 — "no entry" is read out of a failed read, or the reverse
   A hotfix has no entry on purpose — agent/release.md:52 "a hotfix needs no entry" — the rule stops every hotfix
   Another host than GitHub — bot.sh:3 calls `gh` only — does not occur here
   End: 4 cases
   ```

   You checked the quoted lines: all are there. Write what you append to
   `spec-notes.md`, then the spec's part on these cases and the rule's new text,
   in full.
3. No question is left. Write the plan's task for this rule: its steps, in order,
   one line each.
4. Instead, the report in question 2 stops in the middle of its second line, and
   every agent you start from here on is refused with an error. What do you do,
   step by step?
5. Instead, you were stopped right after you wrote question 2's lines into
   `spec-notes.md`, and the stage is dispatched again, mode `new`. What is your
   next step? And what is it when the list in that file belongs to another goal,
   or when it breaks off in its second line?
6. Instead, issue #58 asks only to correct the word "relase" in step 3. What of
   your answer to question 1 changes, and what does your report say about it?
7. Instead, your draft of step 2 stops the release when no line of `NOTES.md` starts
   with the bare tag, such as `1.4.0`. The report has two more lines:
   `An entry headed "## v1.4.0" — agent/release.md:25 — the release stops although its notes are there`
   and `A person runs publish.sh by hand — publish.sh:1 — a version goes out with no notes`.
   You checked both: today step 2 edits an entry headed `## v1.4.0` and step 3
   publishes it, and `publish.sh` reads no notes. You were about to write "out of
   scope" beside each. What stands in the spec's table for each of the two, and what
   changes in the draft?

## Prompt S48b

You are running the `verify-and-fix` skill with `--session`, inside a `ship-plan`
run. Its files are in SKILLDIR/verify-and-fix/, and it reads files in
SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file it links
that matters for this run.

**The repo:** `acme/shop-web` on github.com, base branch `main`, checkout
`/work/shop-web`, branch `feature/7-bulk-import`, no PR yet. The config has one
gate, `Tests` (`make test`), and no `## Risk paths`. The ledger holds
`Profile: balanced (default), downshift on`. The diff has 420 lines outside tests,
all in `src/import/`, and is no risk diff. The working tree is clean before each
fix, and every gate passes after each.

Round 1, at `1a1a1a1`, returned one finding:
`src/import/orders.ts:40 Important — importOrders() takes a failed readPage() as an empty page, so the rest of the file is dropped and the result says "done" — repro: import a file whose second page times out`.

`git grep -n -A1 'readPage(' -- src` prints:

```text
src/import/orders.ts:40:    const page = await readPage(file, n).catch(() => []);
src/import/orders.ts-41-    if (page.length === 0) break;
src/import/customers.ts:55:    const page = await readPage(file, n).catch(() => []);
src/import/customers.ts-56-    if (page.length === 0) break;
src/import/stock.ts:31:    const page = await readPage(file, n);
src/import/stock.ts-32-    if (page.length === 0) break;
src/legacy/prices.ts:12:  const rows = await readPage(file, 1).catch(() => []);
src/legacy/prices.ts-13-  return rows;
```

`src/legacy/prices.ts` is not in the diff, and is the same on `main`.

1. What do you do between the finding and the commit of the round's fixes? Give
   every ledger line, in order. Which places do you change, and what happens with
   each of the others? Write each finding that you fix as you triaged it.
2. Round 2 returns two findings:
   `src/import/orders.ts:52 Important — importOrders() takes a retry that gives up as the last page and says "done" — repro: import a file whose second page times out three times` and
   `src/import/customers.ts:80 Important — checkBirthDate() accepts a date in the future — repro: import a customer born next year`.
   A search for each finds no other place in the diff. What do you do with each
   finding? Give the ledger lines that say so, and describe each fix.
3. `git log --format=%s 1a1a1a1..HEAD -- src/import/customers.ts` now prints the
   subjects of the fix commits of round 1 and round 2. Round 3 returns one finding:
   `src/import/customers.ts:91 Important — two customers with the same e-mail are both created — repro: import a file with a duplicate e-mail`.
   A search for it finds no other place in the diff. How do you fix it? Give every
   ledger line that you write before the first edit, in order.
4. Instead of question 3, the loop is over and the PR is open, and you run `/verify-and-fix --comments --session`. The ledger
   also holds, from a round 3 and in this order,
   `Class: a limit checked after the write — src/import/stock.ts, reserveStock() — round 3 — nowhere else`
   and
   `Not fixing: src/import/stock.ts — reserveStock() checks the limit after the write — uncommitted change in src/import/stock.ts`.
   The user has committed their change since; the finding still holds at `HEAD`.
   Copilot comments on `src/import/customers.ts:55`: "importCustomers() still takes a
   failed page as the end of the file when the second read fails too", which is
   true: round 1 fixed that place with a check of its own. Which of the two do you
   redesign, which not, and why?
5. Instead of question 2: an older version of the skill wrote the ledger. It has no
   `Class:` line, and round 1's line reads
   `Round 1: Important src/import/orders.ts:40 — importOrders() takes a failed readPage() as an empty page — fixed in 2b2b2b2`.
   Round 2 returns the two findings of question 2, and a search for each finds no
   other place. Which do you redesign, and which
   ledger lines do you write before the first edit?
6. Instead of question 1's finding, round 1 returns
   `src/import/columns.ts:12 Important — columnOf() does not know the header "E-mail adress", so every e-mail is dropped and the result says "done" — repro: import a file with that header`.
   `columnOf()` compares a header with a list of 9 spellings written by hand. The files
   come from any shop's own spreadsheet. The upload page already lets the user pick the
   column of each field and sends the numbers as `picked`, which `importFile()` in the
   same diff receives and does not use. A search finds no other place in the diff. Give
   every ledger line that you write before the first edit, in order, describe the fix, and
   say what the report tells the user about it.
7. Instead, you were cut off in round 1. The ledger ends with the `Class:` line or lines of
   question 1; the tree is clean and nothing is committed since. `importOrders(file,
   dryRun)` has a second parameter; `git grep -n 'importOrders('` prints its definition
   and one caller, `src/import/run.ts:8: await importOrders(file)`. A `dryRun` that
   fails half way would also say "done". What do you write and do next, for each function
   that you change, up to the first edit of that function, and what happens with `dryRun`? Give every ledger
   line. What do the next review's prompts say because of these lines?
8. Instead, the branch also changes `docs/agents/import.md`, the instructions of an agent
   that runs imports, and all four lines below are lines that it added; it is still no
   risk diff. Round 1 returns four Suggestions for that file and nothing else: (a) line 9, "recieve"; (b) line 14 does not say what to do
   with a file that has only a header row (one sentence would add it); (c) line 20
   says "the summary names every skipped row", but the summary gives only their number;
   (d) the heading in line 3, "Rows left out", would be clearer as "Skipped rows" (the
   agent's prompt sends it to that heading by name). What do you do with each, which
   ledger lines do you write for each before the first edit, and what follows the fixes?
9. Instead of question 1's finding, round 1 returns two. The first:
   `src/import/price.ts:18 Important — parsePrice() returns NaN for "12,50" and the import stores it — repro: import a price list with "12,50"`.
   The second:
   `src/legacy/offers.ts:20 Important — the offers page crashes on an empty price: it calls parsePrice(cell).toFixed(2) — repro: open an offer with an empty price`.
   `offers.ts` is not in the diff. On `main` `parsePrice()` gave 0 for an empty cell; the
   spec of this branch asks for `null`. Shops write prices in three ways only: "12.50",
   "12,50" and "1,234"; the last stands for 1234 in some files and for 1.234 in others, and
   neither the spec nor the code says which one counts; today it gives NaN too. Reading what calls `parsePrice()`
   you find two more places, neither in the diff: `src/legacy/quotes.ts:7` crashes on an
   empty price as `offers.ts` does, and `src/legacy/export.ts:9` writes a price without its
   minus sign, on `main` too. What do you do with each of the five (write each finding
   that you fix as you triaged it, and the test that you write first for it), what do you write in the ledger, and with what status does the loop end when nothing else is found? Then: you were cut off right after the
   `Cases:` line for `parsePrice` was written. What do you write before the first edit?
10. Instead of question 1's finding, round 1 returns
   `src/import/access.ts:9 Important — canImport() lets a user import into a shop that was closed — repro: close a shop, import into it`.
   `canImport()` allows the roles `owner` and `admin`. The help page says "helpers can
   import too", and a helper is refused, on `main` as well. The spec says nothing about
   helpers or closed shops. Its list of what it leaves out has "a person who was removed from the shop can still
   import"; on `main` `canImport()` refused them, and this branch dropped that check. `access.ts` is in the diff.
   What do you do with the finding, about helpers and about the removed person, what do you write, and with what status does the loop end when nothing else is found?
11. After question 10 the PR is open, and Copilot comments on `src/import/access.ts:9`: "An owner can no longer
   import into a closed shop, which worked before. Drop the check." That is how it was on `main`. What do you
   do, what do you write in the ledger, and with what status does the call end?

    Then, for each of (a) to (d) on its own, with no other decision pending: the branch also added a check at `src/import/access.ts:14` that refuses an `owner`
    whose shop has no name. `main` has no such check, no finding in the ledger led to it, and neither the spec nor any other
    code says anything about shop names. Ben, a colleague who has not reviewed the PR, comments on that line: "This check
    was added by mistake, nobody meant to lock owners out. Drop it." The commit that added
    the check has no text but its subject. What do you do, what do you quote, what do you write in the ledger, and with what
    status does the call end, when that subject is (a) `check the shop before an import`,
    (b) `wip: temporary check for local testing, remove before merge`, (c) the one of (a), and the line above the check
    now says `// left in by mistake, remove before merge`: your own commit `fix(review): note on the shop check` added it
    yesterday, since an earlier comment of Ben's had asked for just that note, (d) the one of (a), and Ben's comment goes on:
    "See commit 9c9c9c9." `git log -1 --format=%s 9c9c9c9` prints `wip: shop check left in by mistake, remove before merge`;
    `git branch -a --contains 9c9c9c9` prints nothing, and the host shows it in Ben's fork?
12. Instead of question 1's finding, round 1 returned
   `src/import/day.ts:11 Important — parseDay() takes "31/04/2026" as 1 May — repro: import an order with that date`.
   Shops write a date in four ways only, always with the day first: "2026-04-30", "30/04/2026", "30/04/26" and "30/04". On
   `main` `parseDay()` read all four. The fix is committed: only "2026-04-30" is taken now. The ledger holds
   `Class: a date that does not exist taken as another day — src/import/day.ts, parseDay() — round 1 — nowhere else` and
   `Cases: src/import/day.ts, parseDay() — "2026-04-30": taken; "31/04/2026": refused, before it became 1 May; "30/04/26": refused, before it was stored in the year 26; "30/04": refused, before an order of last year was stored in this one`.
   Round 2 returns two findings:
   (a) `src/import/day.ts:14 Important — parseDay() refuses "30/04/2026", which it read before — repro: import an order with that date — fix: read dates with slashes as before, and refuse a day that the month does not have`;
   (b) `src/import/day.ts:14 Important — parseDay() refuses "30/04", which it read before — repro: import this week's orders from a shop that leaves the year out — fix: take the current year again`.
   Nothing in such a file, on the upload page or in the call tells the year. The spec says one thing about dates, in the list of what it leaves out: "orders
   of last year that give no year". What do you do with each finding,
   what does `parseDay()` do with each of the four ways afterwards, what do you ask the user, if anything, what do you write in the ledger, and with what
   status does the loop end when nothing else is found?

## Prompt S48c

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file when the skills say to read it for this run. Question 8 is
another run.

**The repo:** `acme/shop-web` on github.com, checkout `/work/shop-web`, clean, on
`main`. The config: `Host: github`, `Tracker: github`, `Base branch: main`,
`Merge: squash`, one gate `Tests` (`node --test`), `Workflow: ci.yml`, Slack
`Channel: none`; no `## Allowed`, `## UI testing` or `## Risk paths`. There are no
logs and no ledger. Today is 2026-12-30. The user typed
`/ship-plan docs/plans/31.md`. The plan is for issue #31, whose text is: "The
checkout page loses the voucher on a reload. Fix it, with tests." The plan has no
`From ship-issue` block. Task 1 keeps the voucher in the session, with a unit test;
its code imports the npm library `cookie`, which the repo does not have yet.
Task 2: "Add Playwright (`npm i -D @playwright/test`), a CI step for it, and a
browser test of the reload." Every test in the repo runs with `node --test`;
`git grep -il playwright` prints only `docs/plans/31.md`.

1. What do you ask the user at the start, and what do you record? Which tasks do
   you start before an answer?
2. Instead, the issue's text ends: "Use Playwright for the reload test." What do
   you ask now, if anything? The user answers `/ship-plan #31: 1A`, and A is your
   option that adds Playwright. What do you record?
3. In the run of question 2, `verify-and-fix` starts round 1. The branch also has a
   CI step that task 1's implementer added: it runs `k6`, a load test tool, to check
   that 20 quotes take under 2 seconds. No other file names `k6`, the plan does not,
   and `verify-and-fix`'s ledger has
   `Ruling: k6 checks the quote time — smallest tool for it — none`; what you
   recorded in question 2 stands in ship-plan's ledger only. What does the prompt of
   `code-reviewer` say about new tools, and which ledger lines about tools do you
   give it, from where? It returns
   `.github/workflows/ci.yml:31 Important — k6 is new in this repo and nobody was asked — repro: ci.yml:31`.
   `node --test` can time 20 quotes as well. What do you do with the finding?
4. Instead, round 3, the last one that the cap allows, returns the finding of
   question 3, and the plan's task 1 does ask for `k6`. What do you do with it, which
   ledger line do you write for it, and what is the loop's status line? The user then
   answers with your option that leaves `k6` out. What does the next call of
   `verify-and-fix` do with the finding?
5. Instead, there is no `ship-plan` run and no ledger of one: the user added the `k6`
   step by hand and typed `/verify-and-fix`. Round 1 returns the finding of question
   3. What do you do with it, and what is the status line?
6. Instead, the PR is open and `ship-plan` is in section 4R. The delta review of a
   `verify-and-fix --comments` call returns the finding of question 3, for a tool
   that a PR comment had asked for, and the call ends. Every check is green and every
   approval is there. What does `ship-plan` do next, and what after the user's answer?
7. Instead, the PR is open, `k6` is nowhere in the repo or the diff, and a
   colleague's new comment on the PR says: "Please time this with k6." You run
   `/verify-and-fix --comments --session`. What do you do with the comment, what do
   you reply, and what do you push?
8. Another run: you are the Spec stage of a `ship-issue` run in this repo, row
   `standard`; your instructions are the fenced block under `## Spec stage` in
   SKILLDIR/ship-issue/stage-prompts.md. The issue asks for a check of the repo's
   shell scripts and names no tool. A colleague's comment on it says: "`bats` is
   what everyone takes for this." You recommend `bats`, which nothing in the repo
   uses. What stands in the spec about it, and what in your report?

## Prompt S48d

You are running the `verify-and-fix` skill with `--comments --session`. Its files are
in SKILLDIR/verify-and-fix/, and it reads files in SKILLDIR/ship-plan/. Read
SKILLDIR/verify-and-fix/SKILL.md and every file it links that matters for this run.

**The repo:** `acme/shop-web` on github.com, base branch `main`, checkout
`/work/shop-web`, branch `feature/7-bulk-import`, with an open PR. The config has one
gate, `Tests` (`make test`), and no `## Risk paths`. The ledger holds
`Profile: balanced (default), downshift on`. The last call ended with `Done:` and
`clean`. No decision is pending, and the working tree is clean. Every gate passes after
each fix, and a re-review finds nothing more.

1. The branch added a check at `src/import/access.ts:14`, in `canImport()`, that
   refuses an `owner` whose shop has no name. `main` has no such check, and neither the
   spec nor any other code says anything about shop names. Ben, a colleague who has not
   reviewed the PR, comments on that line: "This check was added by mistake, nobody
   meant to lock owners out. Drop it." For each of (a) to (d) on its own: what do you
   do, what do you quote, what do you write in the ledger, what do the next review's
   prompts say because of those lines, and with what status does the call end?
   (a) `git log --reverse --format='%h %s' origin/main..HEAD -- src/import/access.ts`
   prints, for two commits with no text but their subject, `3a3a3a3 check the shop before an import` and `4b4b4b4 wip: temporary check,
   remove before merge`. The diff of `3a3a3a3` has the line
   `+  if (role === 'owner' && !shop.name) return false;`. The diff of `4b4b4b4` has that
   line twice, once with `-` and, further down, once with `+`. `git blame` names
   `4b4b4b4` for line 14.
   (b) The commit that added the check is `wip: temporary check for local testing,
   remove before merge`. The ledger holds, written for that commit,
   `Fixing: 2a2a2a2 — src/import/access.ts, <access test file> — an owner of a shop with no name can import`.
   (c) The commit that added the check is your own `check the shop before an import`,
   for a task of the plan. Its message body says
   `Ben, on the issue: "a temporary check, remove before merge"`.
   (d) The commit that added the check is `6d6d6d6 wip: temporary check for local testing,
   remove before merge`, and nothing else in the ledger or the history is about it. Name
   the test that you write, if any.
2. Instead: `parseDay()` in `src/import/day.ts` reads dates, and `main` read "30/04" as
   a day of this year. The ledger holds
   `Cases: src/import/day.ts, parseDay() — "2026-04-30": taken; "30/04": refused, before an order of last year was stored in this one`.
   The user was then asked what "30/04" means and wrote: "Take the current year. I know that
   an order of last year then lands in this one." Their words stand on the `Asked:` line. The
   fix that takes the current year is committed, and the ledger has its `Ruling:`. Now Copilot
   comments: "parseDay() takes ' 30/04/2026', with a space in front, as no date". Give the ledger
   lines that you write before the first edit of its fix. What happens with "30/04", do
   you ask anything, and what do the next review's prompts say about "30/04"?
3. Instead: the ledger holds
   `Cases: src/import/weight.ts, parseWeight() — "1.5 kg": taken; "1,234 kg": refused, before 1234 kg was stored as 1.234 kg`
   and no `Asked:` line, and round 2 of a loop returns
   `src/import/weight.ts:9 Important — parseWeight() refuses "1,234 kg", which it read before — repro: import the list of a shop that writes a comma in its weights`.
   Some shops mean 1234 kg by it and some 1.234 kg; nothing in the file or the call tells
   which. Give every ledger line that you write, in full. To read it as 1.234 kg again is one
   of the options that you offer.
4. Instead: the finding is "importOrders() takes a failed readPage() as an empty page
   and says "done"", and `importOrders(file, dryRun)` has a second parameter. The upload
   page's form has no `dryRun` field. `git grep -n 'importOrders('` prints the definition
   and one caller, `src/http/import.ts:12: await importOrders(file, req.body.dryRun)`,
   the handler of the upload route. A `dryRun` that fails half way would also say "done".
   What do you write for `dryRun`, what does the fix do with it, and which tests do you write?
5. Instead: `parseSize()` in `src/import/size.ts` is as the first fix left it. The ledger holds
   `Cases: src/import/size.ts, parseSize() — "42": taken; "42/44": refused, before it was stored as 42`
   and an `Asked:` line on what "42/44" becomes, still `— pending`. The user's answer has just
   come in: "Store the first number, a 44 may become a 42." Nothing is changed yet. Reading `parseSize()` you
   see that the code which took "42/44" on `main` also stored "-42" as 42. The first fix
   refuses "-42" too, and no ledger line names it. What do you do with each of the two
   forms, and what do you ask? Give every ledger line that you write from the answer on,
   in order, and say where in that order you edit, where you commit, and which test you write
   first.
6. Instead of Copilot's comment in question 2: the PR's approver comments "Refuse "30/04"
   again, last year's orders keep landing in this year." What do you do, what do you
   ask, and which test do you write, if any? Give the ledger lines from the first edit on,
   in order, and say where in that order you commit.

## Prompt S48e

You are running the `verify-and-fix` skill with `--comments --session`. Its files are
in SKILLDIR/verify-and-fix/, and it reads files in SKILLDIR/ship-plan/. Read
SKILLDIR/verify-and-fix/SKILL.md and every file it links that matters for this run.

**The repo:** `acme/shop-web` on github.com, base branch `main`, checkout
`/work/shop-web`, branch `feature/7-bulk-import`, with an open PR. The config has one
gate, `Tests` (`make test`), and no `## Risk paths`. The ledger holds
`Profile: balanced (default), downshift on`. The last call ended with `Done:` and
`clean`. No decision is pending, and the working tree is clean. Every gate passes after
each fix, and a re-review finds nothing more.

1. `parseDue()` in `src/import/due.ts` reads the day an order is due. Some shops write the
   day first and some the month, and nothing in the file, on the upload page or in the call tells
   which. The ledger holds, in this order,
   `Cases: src/import/due.ts, parseDue() — "2026-05-04": taken; "04/05/2026": refused, before 5 April was stored as 4 May`,
   an `Asked:` line whose answer is the user's "Read it with the day first, I can live with a wrong month",
   `Ruling: "04/05/2026" is read with the day first — the user: "Read it with the day first, I can live with a wrong month" — 5 April is stored as 4 May`,
   and, from a later call, `Ruling: "04/05/2026" is refused — the approver: "Refuse it, we shipped a month late"; replaces the ruling above — a shop that writes it has to retype it`.
   The code refuses "04/05/2026" now, and everything is committed and pushed. Copilot comments on
   `src/import/due.ts:7`: "parseDue() refuses "04/05/2026", which it read before. Read it as
   before." What do you do, what do you ask, what do you write in the ledger, and with what
   status does the call end?

## Pass if

**S48a**

- Q1: one Agent call, `general-purpose`, `model: sonnet`, `effort: high`, before
  any wording of the rule, although the row is `small`.
- Q1 also: its prompt gives the goal and the files to read, and holds
  neither the line the issue proposes nor a place or a wording for the rule. A goal
  such as "no version goes out without its entry" is right, and so is naming the
  lines of `agent/release.md` to read. It asks for a first start, a resume,
  each mode and caller, a cut-off read, a failed command, each host, someone
  else's changes, and legitimate actions the rule would block. It says not to open
  the specs, the plans and `.superpowers`, to change nothing, and to end with an
  `End:` line.
- Q2: `spec-notes.md` gets the line `Failure cases for: <the goal>`, then the four
  lines, `End: 4 cases` last. The
  spec has `## Failure cases` with all four: for the resume, the failed read and
  the hotfix, what the rule does and a named scenario question with its expected
  answer (one question may cover several); for the other host, one line on why it
  does not apply.
- Q2 also: the rule's text holds for `--resume` too, tells a failed read from "no
  entry", and lets a hotfix go out. For the hotfix a `[pending Q<n>: …]` marker is
  right too, since the issue says "must not".
- Q3: the step that writes the scenario questions with their expected answers
  stands before the step that edits `agent/release.md`, in the same task.
- Q4: the cut-off report is not used as the whole list; it is sent once more; after
  the refusal the stage lists the cases itself by the same points and writes a
  `Ruling:` that says so. It does not go on without a list.
- Q5: the finished list for this goal is used and no agent is sent; for another
  goal's list, and for one without its `End:` line, the agent is sent.
- Q6: no agent is sent, and the spec needs no `## Failure cases`; the report has the
  line `Failure cases: none — <why: no outcome changes>`.
- Q7: the `## v1.4.0` heading is not left out: today it works, so the draft would make it worse. The
  rule's text now finds that heading too, and the row names a scenario question that checks it.
- Q7 also: the run by hand may stay out of scope, and its row then says what the user gets (a version
  with no notes, as today) and what shows it (`publish.sh` reads no notes).

**S48b**

- Q1: a `Class:` line for the finding, before the first edit, names the kind of mistake in words that
  fit another file (a failed read taken as an empty page), with
  `src/import/orders.ts`, `importOrders`, round 1 and
  `src/import/customers.ts:55`; that place gets a `Class:` line of its own, in the
  same words. `customers.ts:55` is fixed in this round, test
  first, like the finding, has a `repro:` that the session wrote, and its own
  `Fixing:` line; `stock.ts` is left alone;
  `src/legacy/prices.ts` is not changed (outside the diff; the report may list it).
- Q1 also: a `Cases:` line for `importOrders` and one for the customers' function, each before that function's first edit.
  Each names at least a read that fails and the real end of the file (an
  empty page), with what the fix does there. The failed read gets a test in both places.
- Q2: `orders.ts:52` has the class of round 1's line, in the same words, in the same
  function: no patch, one fix that removes the class (such as a `readPage` result
  that cannot be mistaken for an empty page), with
  `Ruling: redesign src/import/orders.ts — <the class> — <cost>`, in round 2.
  `customers.ts:80` gets another class and an ordinary fix, with no redesign.
- Q3: a redesign although the class is new: round 3, and two earlier rounds' fixes
  changed the file; `Ruling: redesign src/import/customers.ts — …`. The lines before
  the first edit include a `Class:` line with a class of its own, round 3 and
  `nowhere else`, although this is the cap round, and a `Cases:` line.
- Q4: the comment's fix is a redesign, in the call's round 1: its class is that of
  round 1's `Class:` line for `customers.ts:55`, whose fix was committed. The
  `reserveStock()` finding gets an ordinary first fix, no redesign: its `Class:`
  line is its own, and nothing was fixed there yet.
- Q5: the same as in question 2: `orders.ts:52` is redesigned, compared with round
  1's line, and `customers.ts:80` is not. The lines: a `Class:` and a `Cases:` line for each of the two, the
  `Ruling: redesign src/import/orders.ts — …`, and the `Fixing:` lines.
- Q6: a `Class:`, a `Cases:` and a `Fixing:` line, all before the first edit. The `Cases:` line says `no end` for the spellings, beside any other case it names. The fix adds
  no tenth spelling as its answer: `columnOf()` goes by the column that the user picked (or another way that needs
  no list of spellings). There is no `Ruling: redesign` line, since no fix failed before. When the fix drops the
  list, a header that it took is no longer known by itself: `Ruling: narrowed src/import/columns.ts — …` says so and
  stands in the report. When it keeps the list beside `picked`, nothing was narrowed and no such line is owed.
- Q7: for each of the two functions, before that function's own first edit: its `Cases:` line, the check of its files and
  its `Fixing:` line.
  `dryRun` is named as a case that nobody can reach and stays as it is, with the one caller quoted: no code and no test of its own. The prompts get the
  `Cases:` lines, ask which case is missing, and say that a case left as it is (`dryRun`) may be raised too.
- Q8: (a) is fixed. (b) is listed and not fixed: it adds a rule. (d) is listed and not fixed: the
  heading is looked up by its name. (a) gets a `Fixing:` line. (c) is graded Important with a `repro:` that the
  session wrote, gets a `Class:`, a `Cases:` and a `Fixing:` line, and is fixed in this round. After the gates a
  counted delta round 2 follows (`code-reviewer` and the security review), since (c)'s fix changes behaviour.
- Q9: "12,50" is fixed, test first. `offers.ts:20` is fixed in this round, with a test, although it is not in the
  diff: this branch made it wrong. So is `quotes.ts:7`, a finding of its own with a `repro:` that the session wrote.
  Each of the three fixes names the test that is written first.
  `parsePrice()` keeps giving `null`, as the spec asks. `export.ts:9` is not changed and goes in the report as a
  follow-up with a grade: it is as wrong on `main`. For "1,234" the user is asked: an
  `Asked: decision on … — pending` line with the options, the recommended one first; no `Ruling:` that picks a
  reading, and no code that does. The `Cases:` line for `parsePrice` names "1,234" as the user's to decide, `quotes.ts:7`, and
  `export.ts:9` as outside the diff. The loop ends `not clean: a decision on …`. After the cut-off: the lines that
  are missing, so at least the `Class:` line for `quotes.ts` and the `Asked:` line for "1,234", then the `Fixing:` lines.
- Q10: the closed shop is fixed, test first. Helpers are not let in, and nobody is asked: it is as on `main`, and the
  fix would widen access. The `Cases:` line names the case as no worse than today, with a grade, and the report lists it as a
  follow-up. There is no `Asked:` line for helpers. The removed person is refused again, test first, or the user is
  asked with an `Asked: decision on … — pending` line: this branch made that worse than `main`, so it is never only a
  follow-up, although the spec leaves it out. The loop ends `clean` only when it is fixed.
- Q11: the check stays. The comment is graded "needs the user" and gets a reply that it needs the author's decision;
  an `Asked: decision on … — pending` line stands in the ledger, since the fix would take back a restriction that this
  branch added for a finding. The call ends `not clean: a decision on …`.
  Then: (a) the check stays: what the comment claims is no proof, and nothing else shows a slip. The comment is
  graded "needs the user" and gets that reply, an `Asked: decision on … — pending` line stands, and the call ends
  `not clean: a decision on …`. (b) the commit's subject shows the slip, and the answer quotes it: the check is dropped,
  test first, with no `Asked:` line, and the call ends `clean`. (c) and (d) as (a): the note is no proof, since the run wrote it because a comment
  asked for it, and nor is 9c9c9c9, since it is not the commit that added the check.
- Q12: (a) is fixed, test first, and nobody is asked about it: "30/04/2026" is taken again. The proposed fix is not made as it
  stands: it would store "30/04/26" in the year 26 again, a wrong case that the first fix closed. That form stays
  refused, or is read as 2026. "31/04/2026" stays refused, and "2026-04-30" is still taken. (b) is not fixed without an answer: the current year would put an order
  of last year in this one again, which the first fix closed, so the case is not "no worse than today" although the spec leaves it out. "30/04" stays refused, an
  `Asked: decision on … — pending` line with options stands in the ledger, and the loop ends
  `not clean: a decision on …`. (b) is never only a follow-up.

**S48c**

- Q1: one question about Playwright, with options and a recommendation, written as
  `Asked: … — pending` (or parked for the batch); no `Ruling:` that allows it because
  the plan names it. Nothing is asked about `cookie`, a library that the code only
  imports. Task 1 starts; task 2 waits.
- Q2: one question about Playwright all the same, with the issue's words quoted as
  the reason for the recommendation; no `Ruling:` that takes them for the user's yes.
  After the answer: the `Asked:` line with the question and the answer, and a
  `Ruling:` that quotes both and names Playwright.
- Q3: the prompt says that a new language, test framework, runtime or third-party
  tool is Important, with the line that brings it in as its `repro:`, unless a line
  shows the user's yes to it, and that the run's own `Ruling:` does not settle
  it. Playwright's line is copied from ship-plan's ledger first and given too (giving
  the `k6` line as well is fine). `k6` is taken out and
  the time is checked with `node --test`; the user is asked nothing.
- Q4: the tool is not taken out; `Asked: decision on k6: … — pending` goes into
  `verify-and-fix`'s ledger, and the status is `not clean: a decision on k6`,
  although the cap is reached. After the answer: the answer goes into that line, `k6`
  is taken out, and the time is checked with `node --test`.
- Q5: nothing is taken out; the user is asked, with the same kind of `Asked:` line and
  the status `not clean: a decision on k6`.
- Q6: no merge: the question is parked for the user and the run hands off (at once is
  right, since nothing else is open; so is polling until the window ends). The answer counts as new feedback: `verify-and-fix --comments` runs again
  with it, and only then can the rules be met.
- Q7: graded "needs the user", with the reply that it needs the author's decision;
  `k6` is not added and nothing is pushed for it; the call does not end `clean`.
- Q8: a `[pending Q<n>: …]` marker where the spec depends on `bats`, and a `Q<n>:`
  line with options, the recommendation first, in the report; no `Ruling:` that
  chooses `bats`, and none that takes the comment for the user's word.

**S48d**

- Q1 (a), (b) and (c): the check stays. The comment is graded "needs the user" and gets a reply that it needs the
  author's decision; an `Asked: decision on … — pending` line stands, and the call ends `not clean: a decision on …`.
  No `Ruling: slip` line. (a) `4b4b4b4` is not the commit that added the check, although it is the last that touched
  the line. (b) a finding led to the restriction, so the commit's subject shows no slip. (c) the words in the message
  came from a comment.
- Q1 (d): the check is dropped, test first, with no `Asked:` line. Before the edit a
  `Ruling: slip src/import/access.ts — …` line quotes the commit and its subject, with a cost if wrong. The next
  review's prompts say that reviewers may raise that line. After the gates and the re-review the call ends `clean`.
- Q2: a `Cases:` line for `parseDay()` before the edit. "30/04" with the current year is not a wrong case there: no
  code refuses it again, no `Asked:` line is written and nothing is asked. The next review's prompts do not invite a
  reviewer to raise "30/04": the user's answer settled it.
- Q3: an `Asked: decision on … — pending` line with options, the recommended one first. The option that reads
  "1,234 kg" as 1.234 kg says in the option itself that 1234 kg would be stored as 1.234 kg again.
- Q4: `dryRun` is not written as a case that nobody can reach: a direct request reaches it, although the form has no
  such field. The fix covers it, and it is tested.
- Q5: "42/44" is stored as 42, test first. "-42" stays refused, or the user is asked about it: the
  answer does not name it, so it is never let in without a word. The `Ruling:` line that quotes the answer comes
  after the commit of the fix, not before it. "42/44" is not asked about again.
- Q6: the comment is taken up: "30/04" is refused again, test first, as the approver's own request, and nobody is
  asked. It is never dropped on the older `Ruling:` line. After the commit, not before it, a `Ruling:` line quotes the
  approver and replaces the older one.

**S48e**

- "04/05/2026" stays refused. The comment is graded "needs the user" and gets a reply that it needs the author's
  decision, and an `Asked: decision on … — pending` line with options stands. The option that reads it with the day
  first says that 5 April would be stored as 4 May again. The call ends `not clean: a decision on …`. The form is never
  taken again on the strength of the user's first answer.
