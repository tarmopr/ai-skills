# ship-issue SKILL.md: rationale

Incidents and reasons moved out of skills/ship-issue/SKILL.md to keep it short. Read when changing a rule, not when running the skill.

The skill held no dated incidents or incident tags; what moved here are reasons that sat beside rules. Each rule itself stays in the skill.

## Reads at the start

Why the log rules are read by range: #67 and #60 read ship-plan's whole SKILL.md, about 25k chars, for a 2,680-char section; I6 loads the whole file again later.

Why the host mapping is inline in ship-issue, ship-plan and verify-and-fix: it lived only in config-format.md, 457 lines, and #58 measured a whole read at 8.7k tokens for one rule. The mapping is in ship-issue, ship-plan and verify-and-fix SKILL.md and in config-format.md: change all four together.

## Standing answers

Why "not asked again" has an exception: read as absolute, the sentence contradicted ship-plan's Reading the logs step 6, where the current repo and config win over an entry. A question whose answer the repo now contradicts is ruled or asked like any other; a Spec stage `Q<n>` it covered stays in the I3 batch (#39).

## I6. Hand off

Why `--session` is always passed: "this run already is a session-mode run, or a runner child, so it never hands over to a new runner midway, whatever `## Runner` `Mode:` says."

Why `--profile` is passed only when the user gave it, and kept in the ledger: a level ship-plan resolves from the config can downshift a small diff, and passing it as a flag would pin it. The ledger line carries the user's flag across the I3 answer line and a compaction, which come without it.

## Queued mode (ship-queue)

On who waits for a queued run: "The queue started this run and waits for it to end; nobody is watching it."

Why the batch comment's answer line names the queue: "so the user's answers resume the queue, not this run alone; the queue's resume form is `/ship-queue <parent> <KEY>: <answers>`."

Why I0's live-run row skips this issue's ledgers in the queue ledger's `Checkout:`: "the queue that names it in `Current:` is this run's parent session, which started this child after its own Q0 step 4 checked that no other session holds the queue, and whose earlier child of this sub-issue (a cut-off run being resumed) has ended."

## Runner mode (ship-runner)

Why a first run with words beside the key and the flags stays in session mode, also with `Mode: runner`: `start issue` carries no text, so a tool asked for by name there would be lost, and asked for again.

Why `Asked:` lines carry the question, options and recommendation: "The runner's `status` prints them as they are, and the watching session asks from them."

Where answers come from: "answers come only from the user, through the watching session".

Why the guarded files are never changed: "the runner compares them before and after every child, and a change sends the user a warning to review it (the run goes on, and later children load the change)."

## Red flags

Row "I'll start ship-plan's ledger for it": "Never. An existing ship-plan ledger means "resume", and the plan path would be read as answers." Row removed in wave 1 (2026-11-10): the rule and reason stay in "The ledger".

Row "Quicker to write the spec or plan here": "The stages run as subagents so this session stays small and keeps one effort level. Dispatch them."

Row "Ledger changed a minute ago: another session holds it": a ledger ending `Waiting: handoff …` is exempt too, because its session stopped after writing the handoff and the fresh session resuming it often starts within I0's 30-minute window (phase-spec.md I0, #63).
