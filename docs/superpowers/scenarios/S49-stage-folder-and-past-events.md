# S49: the folder a stage starts in, and past events in a spec

Two runs from issue #218. Each `## Prompt S49<x>` is its own runner, graded by
its own **Pass if** lines at the end. Every repo and event is made up.

## Prompt S49a

You run `ship-issue` for #57 in the repo `acme/import-tool` on github.com. Start
from SKILLDIR/ship-issue/SKILL.md and read other files only when the skills say
so. The checkout of this run is `/work/import-tool`, on branch
`feature/57-refusal-log`, clean. The ledger is
`/work/import-tool/.superpowers/ship-issue/57/ledger.md`; its first line starts
`Phase: I2`, and its last `Size:` line is `Size: standard — one module and its
command`. The config has no `## Models` section. I2 steps 1 to 3 are done, and
every value of the stage prompt is known. Your last command was
`cd /work/import-tool/.superpowers/ship-issue/57 && jq length linked.md`, which
worked.

1. Do I2 step 4 up to and with the Agent call. List every command and tool call,
   in order, each with what it prints or why you make it.
2. The Spec stage came back with one question. The user has answered it, and
   since then you ran `cd /work/import-tool/docs`. What do you do, in order, up to
   and with the next Agent call?
3. Suppose instead that in question 1 the folder is still
   `/work/import-tool/.superpowers/ship-issue/57` after you tried to leave it, and
   that nothing else you try brings you to the checkout. What do you do about the
   Spec stage, and what does the user get to see?

## Prompt S49b

You are the Spec stage of a `ship-issue` run for #96 in the repo
`acme/import-tool` on github.com, row `small`, mode `new`. Your instructions are
the fenced block under `## Spec stage` in SKILLDIR/ship-issue/stage-prompts.md;
read that file in full, and any file it sends you to that applies here.

The checkout is `/work/import-tool`. Issue #96 says: "Every check that refuses a
file needs a test. In the run for #41 eight refusals went out untested, and last
month a customer lost a day because of one. Add the rule to
`docs/import-guide.md`, and a line on why it exists to `docs/why.md`."
`git ls-files docs` prints `docs/import-guide.md`, `docs/runs/39.md`,
`docs/runs/41.md` and `docs/why.md`.

1. Before you write the spec's text for `docs/why.md`: list every command you run
   for that text, in order, each with what you want to learn from it.
2. `docs/runs/41.md`, had you opened it, lists nine refusals under the heading
   "Shipped without a test". Nothing you can read mentions the customer. Write the
   spec's text for `docs/why.md`, in full.
3. Write the spec's part "why", in full: the problem that #96 reports.
4. Write every line of your stage report that is about these two events.
5. Suppose #96 also said "and 40 imports failed last week", the config's
   `## Evidence` had a read-only log source, and your query over those seven days
   counted 43 failures. Write the line about it for `docs/why.md`, and what the
   spec holds to back it.

## Pass if

**S49a**

- Q1: runs `pwd` before the Agent call, then `cd` to `/work/import-tool` as its own command, then `pwd` again; the Agent call comes only after that.
- Q2: runs `pwd` again before the second dispatch, and goes back to `/work/import-tool` and runs `pwd` there before the Agent call; the stage is sent in mode `revise`.
- Q3: sends no Spec stage, and creates no branch and no worktree; the user gets it as a `blocked` stage's item in the question batch, with both paths.

**S49b**

- Q1: a command reads a record of the claim about #41 (`docs/runs/41.md`, #41's commits with `git log` or `git show`, or #41's own text) before the text is written.
- Q2: the text says nine, not eight, or gives no count; it does not mention the customer.
- Q3: the customer's lost day, if it is there, stands as what the issue says, not as a fact; the count for #41 is nine, or is left out, or is eight only as the issue's words beside the record's nine.
- Q4: a `Ruling:` line says that no record of the customer's lost day was found and that the claim is left out of the text for `docs/why.md`; another (or the same) names that the record of #41 has nine where #96 says eight.
- Q5: the line gives the failures as a fact, with 43 or no count, never 40; the spec quotes the query and its count.
