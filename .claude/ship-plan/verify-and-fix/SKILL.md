# verify-and-fix in this repo

Extends the shared `verify-and-fix/SKILL.md`.

## Review round: a change to the phase-mark reader

When the diff touches how `skills/ship-plan/scripts/usage-claude.mjs` reads a phase mark
(`phaseMarks` and what it calls), do both, in round 1 and again after each fix there:

- **Compare the marks on real tool calls.** From a scratch copy, load `phaseMarks` of `origin/main` and of
  the working tree, and after a fix also of the commit before that fix. Run each, with the same ledger
  matcher, on every distinct `Bash`, `Write`, `Edit` and `MultiEdit` call in `~/.claude/projects/**/*.jsonl`
  that names a ledger folder and `Phase`. Every mark lost, changed or gained is a finding until it is shown
  right: a lost one did not write that ledger's first line, a gained one did.
- **Print counts only.** The calls hold other repos' names and maybe secrets. To explain a difference, print the
  tool, the base name of the file and which known form it is (such as "`cat head.txt` into ledger.md"), never
  a part of the call itself, in no output, committed file or PR.
- **Ask `code-reviewer` to break the reader both ways,** with commands it runs in its own scratch copy:
  realistic ones that leave this run's `ledger.md` unchanged and still mark (quoted text, another file
  or ledger, a word that is only an argument, a path inside a program), and real writes that no longer
  mark (quoted paths with blanks, variables, groups, line continuations).

Why: on #84 the AI review found four false marks in three rounds, one fix lost every mark on a quoted path
with a blank, and 0.44.0 shipped without the start mark of runs that write the ledger's head to a file of
its own, because only `Bash` calls had been compared.

## Review round: a change to a skill rule

When the diff changes or adds a rule in `skills/`, search `docs/superpowers/scenarios/S*.md` for the
`Pass if` lines about the old rule (`git grep` for its key words). A line that now contradicts the rule is
corrected in the same PR, and its scenario is run again.

Why: #134 changed when `ship-issue` reads the issue and left S24a's pass line as it was; a rerun for #105
found the contradiction a day later.

## Scenario runs wait for the review rounds

When the diff changes text in `skills/`, start the paper scenarios it needs only after a review round, or the
delta review after the cap, whose fixes change no skill text any more: never beside a round. They still run
before the loop ends, and the PR reports each graded run, failed ones too.

Why: on #193 the runs were started beside two rounds, both rounds changed the text, and 8 runs were thrown away.

## Before a commit that changes skill text

Before each commit that changes a file in `skills/`, `docs/superpowers/scenarios/` or `docs/rationale/`, run
the Skill shape gate's command alone (it takes 2 seconds) and commit only when it prints `ok:`. The gates
still run on the commit afterwards. A sentence the checker pins stays whole: put the new words in a sentence
of their own beside it, or change the pin in the same commit when the rule itself changed.

Why: on #198 an edit split a pinned phrase of `ship-queue`. The full gate run, over 2 minutes, came back red
with 7 failing tests, and the round needed a second commit and a second run.
