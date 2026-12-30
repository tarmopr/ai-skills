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
