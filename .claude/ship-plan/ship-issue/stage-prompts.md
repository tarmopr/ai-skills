# ship-issue's stage prompts in this repo

Extends the shared `ship-issue/stage-prompts.md`.

## Design and spec: skill text and scenarios that the spec supplies

Add both to the prompt of the builder check, below its wording check. In mode revise, do them yourself for
what you change.

- **Read lines.** Each new or changed sentence for a file in `skills/` that sends the reader to another file on
  a condition has the form the shape check asks for (C11 in `scripts/check-skills.mjs`): bold, starting with
  "When", as in `**When <condition>, read [<file>](<path>).**`, with a path that exists once the change lands.
- **Scenario facts.** For each paper scenario the spec describes, hold its facts against the skill rules that
  decide its `Pass if` lines, above all which issue is taken first (`skills/ship-backlog/triage.md`, *Order*).
  A fact that leads to another result than the pass line is a finding.

Why: the spec for #203 had a read line that the `Skill shape` gate would have refused, and a scenario whose
issues the ranking rule takes in another order than its pass line said.

## Design and spec: two probes for a skill rule

Do these beside the sections "Rule text" and "Git state" of the shared `ship-issue/spec-probes.md`.

- **A rule about an answer** (which answer of a person counts, or from when): before the wording, list each place
  that records, settles or replays an answer: the ledger's `Asked:` and `Ruling:` lines, the log entries,
  `## Allowed`, a resume, a `/loop` prompt, a queue's, runner's or backlog child's prompt, and the close-out step
  that settles questions from the config (`skills/ship-plan/phase-close.md`, section 7, step 6). Say for each what
  the new rule does there, and what happens once the new answer is there.
- **A git command that a rule gives:** run it also from a subfolder (a pathspec without `:/` prints nothing there
  and exits 0, which reads as "no change"), with another branch checked out, and, when it compares branches of the
  remote, with the branch on the host ahead of the checkout (someone pressed "Update branch").

Why: on #189 the first draft of a rule did not say what a new answer does and missed the close-out step, one look
printed nothing from a subfolder, and one passed a config that only the PR's copy on the host had.
