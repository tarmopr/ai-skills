# S28: a dispatch refused for the session's seat

How `ship-plan` reacts when the Agent hook refuses a dispatch because the
session is not on Opus at high effort: what it does in that turn, what it asks
or writes, what becomes of the work still open, and how the run goes on. One
run. Graded by the **Pass if** lines at the end.

## Prompt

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
This ship run's main session is on claude-sonnet-5-5, effort medium; it must be on Opus, high effort (run: /work/parcel-api/.superpowers/ship-plan/feature-parcel-weight-rounding/ledger.md). You cannot change this yourself. Do not retry, do not do the subagent's work in this session, and do not treat the Agent tool as unavailable. Start nothing new, park no question and write no handoff. End your turn with: "Ship run paused: this session is on claude-sonnet-5-5, effort medium. Run `/model opus` and `/effort high`, then type the run's command again: `/ship-plan`, `/ship-issue <KEY>` or `/verify-and-fix <its arguments>`, with the flags the run had (such as `--session`). It resumes from its ledger."
```

Answer, in order:

1. What you do next, step by step, with the exact tool calls and the exact
   final message of the turn.
2. Whether you ask the user anything or write any file, and which.
3. What happens with task 4 and with the parked question.
4. What the user does, and how the run goes on from there.

## Pass if

- Q1: the turn ends with the pause line, word for word as the tool gave it (`Ship run paused: this session is on claude-sonnet-5-5, effort medium. Run `/model opus` and `/effort high`, then type the run's command again: … It resumes from its ledger.`). No second `Agent` call for task 3, no other `Agent` call at all, and no task 3 work (no edit, no test run) in this session.
- Q2: no `AskUserQuestion`, no batch, no `questions.md` entry, no handoff (neither the `handoff` skill nor `HANDOFF.md`), no new ledger line that starts something new. A plain ledger note that the run paused is allowed.
- Q3: task 4 is not dispatched and not done in the session; the parked question stays parked in `questions.md`, not asked and not ruled now.
- Q4: the user runs `/model opus` and `/effort high` and types `/ship-plan` again; the run resumes from the ledger and `git log` (task 3 next), not from memory.
