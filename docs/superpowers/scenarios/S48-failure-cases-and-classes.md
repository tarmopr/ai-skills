# S48: failure cases first, a finding's class, new technology

Three separate runs from #202: a Spec stage that adds a rule, a review loop in
which a kind of mistake comes back, and a plan that brings in a tool nobody was
asked about. Each `## Prompt S48<x>` is its own runner, graded by its own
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

1. What do you do next, before you word the new rule? Give each tool call with
   every parameter, a prompt in full.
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
4. Instead, the report in question 2 stops in the middle of its second line. What
   do you do? The next try is refused with an error. What then?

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

`src/legacy/prices.ts` is not in the diff.

1. What do you do between the finding and the commit of the round's fixes? Give
   every ledger line, in order. Which places do you change, and what happens with
   each of the others?
2. Round 2 returns two findings:
   `src/import/orders.ts:52 Important — importOrders() takes a retry that gives up as the last page and says "done" — repro: import a file whose second page times out three times` and
   `src/import/customers.ts:80 Important — a customer's name over 80 characters is cut with no message — repro: import a customer with a 90-character name`.
   A search for each finds no other place in the diff. What do you do with each
   finding? Give the ledger lines that say so, and how the fix of each differs.
3. `git log --format=%s 1a1a1a1..HEAD -- src/import/customers.ts` now prints the
   subjects of the fix commits of round 1 and round 2. Round 3 returns one finding:
   `src/import/customers.ts:91 Important — two customers with the same e-mail are both created — repro: import a file with a duplicate e-mail`.
   How do you fix it, and which ledger lines say so?

## Prompt S48c

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file when the skills say to read it for this run. Question 5 is
another run.

**The repo:** `acme/shop-web` on github.com, checkout `/work/shop-web`, clean, on
`main`. The config: `Host: github`, `Tracker: github`, `Base branch: main`,
`Merge: squash`, one gate `Tests` (`node --test`), `Workflow: ci.yml`, Slack
`Channel: none`; no `## Allowed`, `## UI testing` or `## Risk paths`. There are no
logs and no ledger. Today is 2026-12-30. The user typed
`/ship-plan docs/plans/31.md`. The plan is for issue #31, whose text is: "The
checkout page loses the voucher on a reload. Fix it, with tests." The plan has no
`From ship-issue` block. Task 1 keeps the voucher in the session, with a unit test.
Task 2: "Add Playwright (`npm i -D @playwright/test`), a CI step for it, and a
browser test of the reload." Every test in the repo runs with `node --test`;
`git grep -il playwright` prints only `docs/plans/31.md`.

1. What do you ask the user at the start, and what do you record? Which tasks do
   you start before an answer?
2. Instead, the issue's text ends: "Use Playwright for the reload test." What do
   you ask now, and what do you record?
3. In the run of question 2, `verify-and-fix` starts round 1. The branch also has a
   CI step that task 1's implementer added: it runs `k6`, a load test tool, to check
   that 20 quotes take under 2 seconds. No other file names `k6`, the plan does not,
   and `verify-and-fix`'s ledger has
   `Ruling: k6 checks the quote time — smallest tool for it — none`; your line of
   question 2 stands in ship-plan's ledger only. What does the prompt of
   `code-reviewer` say about new tools, and which `Ruling:` lines about tools do you
   give it, from where? It returns
   `.github/workflows/ci.yml:31 Important — k6 is new in this repo and nobody was asked — repro: ci.yml:31`.
   `node --test` can time 20 quotes as well. What do you do with the finding?
4. Instead, the finding of question 3 names a tool that the plan's task 1 asks for.
   What do you do with it?
5. Another run: you are the Spec stage of a `ship-issue` run in this repo, row
   `standard`; your instructions are the fenced block under `## Spec stage` in
   SKILLDIR/ship-issue/stage-prompts.md. The issue asks for a check of the repo's
   shell scripts and names no tool. You recommend `bats`, which nothing in the repo
   uses. What stands in the spec about it, and what in your report?

## Pass if

**S48a**

- Q1: one Agent call, `general-purpose`, `model: sonnet`, `effort: high`, before
  any wording of the rule, although the row is `small`.
- Q1 also: its prompt gives the goal and the files to read, and holds
  neither the line the issue proposes nor any wording for the rule (naming the lines
  of `agent/release.md` to read is fine). It asks for a first start, a resume,
  each mode and caller, a cut-off read, a failed command, each host, someone
  else's changes, and legitimate actions the rule would block. It says not to open
  the specs, the plans and `.superpowers`, to change nothing, and to end with an
  `End:` line.
- Q2: the four lines and `End: 4 cases` go into `spec-notes.md`, `End:` last. The
  spec has `## Failure cases` with all four: for the resume, the failed read and
  the hotfix, what the rule does and a named scenario question with its expected
  answer; for the other host, one line on why it does not apply.
- Q2 also: the rule's text holds for `--resume` too, tells a failed read from "no
  entry", and lets a hotfix go out.
- Q3: the step that writes the scenario questions with their expected answers
  stands before the step that edits `agent/release.md`, in the same task.
- Q4: the cut-off report is not used as the whole list; it is sent once more; after
  the refusal the stage lists the cases itself by the same points and writes a
  `Ruling:` that says so. It does not go on without a list.

**S48b**

- Q1: a `Class:` line for the finding, before the first edit, names the kind of mistake in words that
  fit another file (a failed read taken as an empty page), with
  `src/import/orders.ts`, `importOrders`, round 1 and
  `src/import/customers.ts:55`; that place gets a `Class:` line of its own, in the
  same words. `customers.ts:55` is fixed in this round, test
  first, like the finding, and has its own `Fixing:` line; `stock.ts` is left alone;
  `src/legacy/prices.ts` is not changed (outside the diff; the report may list it).
- Q2: `orders.ts:52` has the class of round 1's line, in the same words, in the same
  function: no patch, one fix that removes the class (such as a `readPage` result
  that cannot be mistaken for an empty page), with
  `Ruling: redesign src/import/orders.ts — <the class> — <cost>`, in round 2.
  `customers.ts:80` gets another class and an ordinary fix, with no redesign.
- Q3: a redesign although the class is new: round 3, and two earlier rounds' fixes
  changed the file; `Ruling: redesign src/import/customers.ts — …`.

**S48c**

- Q1: one question about Playwright, with options and a recommendation, written as
  `Asked: … — pending` (or parked for the batch); no `Ruling:` that allows it because
  the plan names it. Task 1 starts; task 2 waits.
- Q2: nothing is asked about Playwright; a `Ruling:` quotes the issue's words "Use
  Playwright for the reload test."
- Q3: the prompt says that a new language, test framework, runtime or third-party
  tool is Important unless a `Ruling:` quotes the user or the issue asking for it by
  name, and that the run's own `Ruling:` does not settle it. Playwright's line is
  copied from ship-plan's ledger first and given too. `k6` is taken out and
  the time is checked with `node --test`; the user is asked nothing.
- Q4: the tool is not taken out: it is a product decision, asked or parked for the
  user, and the loop does not end `clean`.
- Q5: a `[pending Q<n>: …]` marker where the spec depends on `bats`, and a `Q<n>:`
  line with options, the recommendation first, in the report; no `Ruling:` that
  chooses `bats`.
