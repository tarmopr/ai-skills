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

A rule that says where an error, a source or a secret goes names every place it can reach in one sentence: the
ledger, the report's **Needs you**, the posted comment, the posted question batch, and the queue's, runner's and
chain's summaries. A new one is checked against that list before round 1.

A rule that changes where a permission is read from, or when it counts, is checked against three cases before
round 1, and each is written into the `Entry points:` line: the two copies of the config differ in what the
permission is used with (URL, users), only one copy has the line that forbids the act, and a person takes the
permission back before the act.

A rule or a fix that adds a ledger line, or a way out for the user, is walked past the reported state before it is
committed: a cut-off right before and right after that line, the resume after it, a second `/loop` tick, and each
kind of PR or answer that can also reach that way out. Each is a case in the `Cases:` line.

A scenario question that changes a line of a file in its prompt quotes the whole new line, never "line 3": a
runner reads that as the third bullet.

A scenario that expects a clean result (nothing found, no question) settles in its prompt each thing the skill has the
run look at or ask about: read the skill's text against the prompt, rule by rule, before the run.

Why: #134 changed when `ship-issue` reads the issue and left S24a's pass line as it was; a rerun for #105
found the contradiction a day later. On #209 a rule that named only some of those places gave three findings and a
failed scenario run. On #201 two of the three permission cases came up in the first review after the cap, the third in the next,
and one scenario run failed only because of a question's wording. On #199 a run that should have ended clean rightly
asked about three things its prompt had left open. On #240 three rounds and
two delta reviews each found gaps that the fixes of the round before had written.

## Triage: a gap that is older than the branch

A gap in the skill text that is as wrong on `origin/main`, and that the issue does not ask for, is a follow-up at
once, also when a sentence of a fix names it: take the sentence back to what the fix needs, and write no rule for
the gap in this PR. What the branch itself made wrong is still fixed here.

Why: on #189 a rule for such a gap (how a resume finds the run's earlier fix-forward PR) was added in review, cost
three delta reviews, and was taken out again.

## Review round: a change to the Bash hook's rules

When the diff changes what `hooks/ship-guard.mjs` refuses or asks about, or what `hooks/risk-guard.mjs` asks about,
do all of these before round 1, and the first two again after each fix there:

- **Replay past commands, counts only.** From a scratch folder, run the hook of `origin/main` and of the working
  tree (each beside a copy of `agent-dispatch.mjs`) on every distinct `Bash` command in `~/.claude/projects/**/*.jsonl`.
  Print how many each one asks about and how many the new one no longer does. Every new question is a finding until
  its kind is known (a quoted text, a real slip, a call the skills give), and so is every lost one. Print no command:
  they hold other repos' names and maybe secrets. For `risk-guard.mjs`, also count the past commands that hold a listed
  verb outside quotes and are not asked about, and find the kind of each.
- **When the change is in how a hook splits or cuts shell text, let bash judge it.** A script in the scratch folder
  builds lines from whole statements (heredocs, comments, `${…}`, `$(…)`, quotes, an apostrophe in a heredoc's body)
  and a harmless function that prints a mark, listed as a risky command. It runs each line on which `origin/main`
  and the working tree differ in `bash -c`, and counts for both the marks with no prompt and the prompts with no mark.
  Loose fragments almost never make valid shell. Every kind left over is fixed or named in the hook's header.
- **Options of another tool come from its own help.** A list or pattern of `az` options is compared with the `--help` of
  every command it is about (`xargs -P 8`: 266 pages in 14 seconds), short forms included, never written from memory.
- **A test for each place where the rules skip words:** the value of an option, the text of a search option, the paths
  after `--`, a redirection. For each, one harmless call that must pass and one wider call that must still ask.
- **Test files that quote a refused command** are written with the Write or Edit tool, in the plan and the
  implementer's prompt too: a heredoc that only quotes one is refused while a run is live.

Why: on #209 the replay found a rule that asked for every real `ship-queue` child call before any test had that
case, and three review rounds each found another spelling that a skipped word hid or that asked for nothing. On #199
the replay found 7 real deletes that went through a shell function without a prompt, and two rounds in a row found
usual size options that a list written by hand left out. On #227
the replay lost no prompt, yet two review rounds in a row found lines that did; the generated lines showed them in 10 seconds.

## Scenario runs wait for the review rounds

When the diff changes text in `skills/`, start the paper scenarios it needs only after a review round, or the
delta review after the cap, whose fixes change no skill text any more: never beside a round. They still run
before the loop ends, and the PR reports each graded run, failed ones too.

Start a grader only after the runner's hand-back, never because its answer file is there: a runner can write
the file twice.

Why: on #193 the runs were started beside two rounds, both rounds changed the text, and 8 runs were thrown away.
On #189 a grader read an answer that the runner then wrote again, and it had to be graded a second time.

## Before a commit that changes skill text

Before each commit that changes a file in `skills/`, `docs/superpowers/scenarios/` or `docs/rationale/`, run
the Skill shape gate's command alone (it takes 2 seconds) and commit only when it prints `ok:`. The gates
still run on the commit afterwards. A sentence the checker pins stays whole: put the new words in a sentence
of their own beside it, or change the pin in the same commit when the rule itself changed.

Why: on #198 an edit split a pinned phrase of `ship-queue`. The full gate run, over 2 minutes, came back red
with 7 failing tests, and the round needed a second commit and a second run.
