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
