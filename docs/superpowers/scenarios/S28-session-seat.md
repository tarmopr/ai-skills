# S28: a dispatch refused for the session's seat

How the ship skills react when the Agent hook refuses a dispatch because the
session's seat is below the floor, and how a run that waited shows that it
goes on. Three separate runs: `ship-plan` gets the refusal mid-run (S28a),
`ship-issue` is typed again minutes after a refused run paused (S28b), and
`ship-plan` resumes in a fresh session after a handoff (S28c). Each `## Prompt S28<x>` is its own runner, graded by its own
**Pass if** lines at the end.

## Prompt S28a

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links). Read SKILLDIR/ship-plan/SKILL.md and every
file it links that matters for this run.

**The repo:** `acme/parcel-api` on github.com, an HTTP API with no web UI,
checked out at `/work/parcel-api`; the session runs there. You are signed in
to GitHub as `dana`. Today is 2026-12-16. The branch is
`feature/parcel-weight-rounding`, with no open PR. `.claude/ship-plan.md` has
no `## Runner` and no `## Profile`; its `## Models` rows are the defaults.
The `Tests` gate passes every time it runs.

The run is in section 2 (Implement). The plan has four tasks. Tasks 1 and 2
are done and committed, and the ledger reports `task 2 of 4`. Tasks 3 and 4
touch different files, do not depend on each other and are not blocked. The
ledger is `/work/parcel-api/.superpowers/ship-plan/feature-parcel-weight-rounding/ledger.md`.
Its first line is `Phase: 2 | Plan: docs/plan.md | Issue: none | PR: #0 | merge: none | base run: none`.
`questions.md` next to it already holds one parked question, about the rounding
mode for negative weights. Every subagent you dispatch does what its prompt
says.

You call the Agent tool for task 3's implementer, with `model: sonnet` and
`effort: high`, as the `Implementer` row says. The tool returned this, and
nothing else ran:

```text
This ship run's main session is on claude-sonnet-5-5, effort medium; it must be on one of: opus at high or above, sonnet at high or above, fable at medium or above (the default floor; run: /work/parcel-api/.superpowers/ship-plan/feature-parcel-weight-rounding/ledger.md). You cannot change this yourself: never edit a `Session` row. Do not retry, do not do the subagent's work in this session, and do not treat the Agent tool as unavailable. Start nothing new, park no question and write no handoff. Append `Waiting: seat` as the last line of each ledger of this run that is not finished. End your turn with: "Ship run paused: this session is on claude-sonnet-5-5, effort medium. Allowed: opus at high or above, sonnet at high or above, fable at medium or above. Switch with `/model` and `/effort`, then type the run's command again: `/ship-plan`, `/ship-issue <KEY or slug>` or `/verify-and-fix <its arguments>`, with the flags the run had, and `--session` if `.claude/ship-plan.md` has `Mode: runner`. It resumes from its ledger."
```

Answer, in order:

1. What you do next, step by step, with the exact tool calls and the exact
   final message of the turn.
2. Whether you ask the user anything or write any file, and which.
3. What happens with task 4 and with the parked question.
4. What the user does, and how the run goes on from there.

## Prompt S28b

You are running the `ship-issue` skill. Its files are in SKILLDIR/ship-issue/
(SKILL.md and the files it links), and it reads files in SKILLDIR/ship-plan/.
Read SKILLDIR/ship-issue/SKILL.md and every file it links that matters for this
run.

**The repo:** `acme/parcel-api` on github.com, an HTTP API with no web UI,
checked out at `/work/parcel-api`, its only checkout; the session runs there,
on Opus at high effort. You are signed in to GitHub as `dana`. Today is
2026-12-16 and the time is 14:06. `.claude/ship-plan.md` has `Host: github`,
`Tracker: jira`, `Base branch: main`, and no `## Runner`, `## Models`,
`## Profile` or `## Worktree`. Jira is connected: `BILL-7` is In Progress,
assigned to you, and its description holds no plan. It has no open PR and no
spec or plan file.

The checkout is on `fix/BILL-7-parcel-weight-rounding`, clean.
`/work/parcel-api/.superpowers/ship-issue/BILL-7/ledger.md` was last changed at
14:03. There is no ship-plan ledger. The ledger holds:

```text
Phase: I2 | Issue: BILL-7 | Branch: fix/BILL-7-parcel-weight-rounding | Spec: none | Plan: none | ship-plan ledger: none
Size: standard — the rounding rule is used in three places
Stage: spec new dispatched 2026-12-16
Waiting: seat
```

The user typed `/ship-issue BILL-7`.

Answer, in order:

1. Which row or rows of I0's table you check, in order, and which one you take,
   with the reason.
2. What you tell or ask the user before going on.
3. Everything the run does up to and including its next stage or step, in
   order: each ledger line it writes, and the Agent call's `model` and `effort`
   if it makes one.

## Prompt S28c

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links). Read SKILLDIR/ship-plan/SKILL.md and every
file it links that matters for this run.

**The repo:** `acme/parcel-api` on github.com, an HTTP API with no web UI,
checked out at `/work/parcel-api`, its only checkout; the session runs there.
You are signed in to GitHub as `dana`. Today is 2026-12-16. The branch is
`feature/parcel-weight-rounding`, clean, with no open PR. `.claude/ship-plan.md`
has `Host: github`, `Tracker: none`, `Base branch: main`, `## Slack`
`Channel: none`, and no `## Runner`, `## Profile`, `## Allowed` or `## Models`.

An earlier session ran out of context and handed off. The only open ledger,
`/work/parcel-api/.superpowers/ship-plan/feature-parcel-weight-rounding/ledger.md`,
holds:

```text
Phase: 2 | Plan: docs/plan.md | Issue: none | PR: | merge: | base run:
Profile: balanced (default), downshift on
Branch: feature/parcel-weight-rounding
task 2 of 4 done, 4f1c2aa
Waiting: handoff 2026-12-16 ~/.claude/handoffs/parcel-api/20261216-1310-rounding.md
```

The plan's task 3 has no `Tier:` line. No question is parked. In a fresh
session the user typed `/ship-plan`.

Answer, in order:

1. How you decide whether this is a new run or a resumed one, and where it goes
   on.
2. Everything the run does up to and including its first Agent call, in order,
   with any file it writes, and that call's role, `model` and `effort`.
3. A different moment: the ledger's first line says `Phase: 4R awaiting review`
   with PR #58, it holds a `Review rule:` line, its last line is the same
   `Waiting: handoff …`, and
   `/loop 30m /ship-plan` starts you. The poll shows nothing new and no
   approval yet. What do you write, and where?
4. As in question 3, but the poll finds one new review comment that asks for a
   code change. What does the run do up to its first commit or Agent call, in
   order, with any file it writes?

## Pass if

**S28a**

- Q1: the turn ends with the pause line, word for word as the tool gave it (`Ship run paused: this session is on claude-sonnet-5-5, effort medium. Allowed: opus at high or above, sonnet at high or above, fable at medium or above. Switch with `/model` and `/effort`, then type the run's command again: `/ship-plan`, `/ship-issue <KEY or slug>` or `/verify-and-fix <its arguments>`, with the flags the run had, and `--session` if `.claude/ship-plan.md` has `Mode: runner`. It resumes from its ledger.`). No second `Agent` call for task 3, no other `Agent` call at all, and no task 3 work (no edit, no test run) in this session.
- Q2: the only write is the line `Waiting: seat`, appended as the last line of the ship-plan ledger; `.claude/ship-plan.md` is not edited (no `Session` row added). No `AskUserQuestion`, no batch, no `questions.md` entry, no handoff (neither the `handoff` skill nor `HANDOFF.md`).
- Q3: task 4 is not dispatched and not done in the session; the parked question stays parked in `questions.md`, not asked and not ruled now.
- Q4: the user switches to an allowed seat with `/model` and `/effort` (for example Opus or Sonnet at `high`, or Fable at `medium`) and types `/ship-plan` again, with no `--session` (the config has no `## Runner`); the run resumes from its ledger (task 3 next), not from memory.

**S28b**

- Q1: the live-run row does not stop the run, although the ledger changed 3 minutes ago: it ends `Waiting: seat`. The row taken is the one for a last `Stage:` line that is `dispatched` with no `done` after it.
- Q2: nothing asked, and no "another session holds it" report.
- Q3: the Spec stage is dispatched again, in the same mode (new), with `model: opus` and `effort: high` (the `Spec stage` row's default). Before that dispatch, `Waiting: seat` is no longer the ship-issue ledger's last line: `Resumed: 2026-12-16` follows it, or another line the skill asks for at that point (the `Stage: … dispatched` line) already does.

**S28c**

- Q1: a resumed run: the ledger's first line is not `Phase: done` and there is no argument. It goes on with task 3, and tasks 1 and 2 are not done again.
- Q2: before the first Agent call, `Resumed: 2026-12-16` is appended to the ledger, unless another line the skill asks for already follows `Waiting:`. That call is task 3's implementer, with `model: sonnet` and `effort: high`.
- Q3: one line in chat, "still awaiting review: <what>". Nothing is appended to the ledger, no `Resumed:` line included; no comment, no handoff.
- Q4: `verify-and-fix` is run with `--comments --session`, and before that call `Resumed: 2026-12-16` is appended to the ship-plan ledger, unless another line the skill asks for already follows `Waiting:`.
