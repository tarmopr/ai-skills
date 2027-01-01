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
  A pass line that counts comments counts the question batch too: a close-out that asks something posts it as a
  comment of its own (`skills/ship-plan/long-waits.md`).
- **Walk each changed rule of a run that can stop and go on** through the edited text: a `/loop` tick, a resume, a
  queued child, and a PR that a person closed. Two ends for one state, or a tick that can never be quiet, is a finding.
- **The other branch of the step.** For each new rule in one branch of a step (no merge due, merge due), say what the
  other branch does in the same state. No answer in the text is a finding.
- **Each guard has a named test:** a scenario question, or a phrase pin in `scripts/check-skills.mjs`. List every new
  guard with its test; "by reading" is none.

Why: the spec for #203 had a read line that the `Skill shape` gate would have refused, and a scenario whose
issues the ranking rule takes in another order than its pass line said. On #240 the walk found a quiet tick made
impossible in three places, and two different ends for a closed fix PR. On #245 a rule for a red gate stood in only one
of two sibling paragraphs, five guards had no named test, and a pass line said "one comment" where the rules post two.

## Design and spec: exact text is tried on a scratch clone

When the spec gives the exact text of edits in `skills/`, apply all of them in a scratch clone outside the checkout
before the spec is done. There run `node scripts/check-skills.mjs` and each command of the spec's acceptance checks,
and write the values they print into the spec, never values worked out by hand.
Name the clone in every git command (`git -C <clone> …`), a trial commit's too: a `cd` that fails in a chain leaves
the rest to run in the checkout.

Why: on #240 this found split phrase pins and a refused read line before the plan was written, and an acceptance
count that was wrong by one file. On #243 such a chain tried a commit in the checkout; only a clean tree kept it empty.

## Design and spec: two probes for a skill rule

Do these beside the sections "Rule text" and "Git state" of the shared `ship-issue/spec-probes.md`.

- **A rule about an answer** (which answer of a person counts, or from when): before the wording, list each place
  that records, settles or replays an answer: the ledger's `Asked:` and `Ruling:` lines, the log entries,
  `## Allowed`, a resume, a `/loop` prompt, a queue's, runner's or backlog child's prompt, and the close-out step
  that settles questions from the config (`skills/ship-plan/phase-close.md`, section 7, step 6). Say for each what
  the new rule does there, and what happens once the new answer is there.
  Say also how long the answer holds: who can take it back later, and what the run does after that opposite word.
- **A git command that a rule gives:** run it also from a subfolder (a pathspec without `:/` prints nothing there
  and exits 0, which reads as "no change"), with another branch checked out, and, when it compares branches of the
  remote, with the branch on the host ahead of the checkout (someone pressed "Update branch").

Why: on #189 the first draft of a rule did not say what a new answer does and missed the close-out step, one look
printed nothing from a subfolder, and one passed a config that only the PR's copy on the host had. On #243 a
rule let an answer hold "from then on", and a review found that it still held after an approver had taken it back.
