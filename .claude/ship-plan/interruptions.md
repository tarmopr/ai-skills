# Interruptions and standing answers

Standing answers to questions ship runs ask that recur. List the headings before pre-flight
and before every question you ask (`grep -n '^##'`; read the entries that match). A question
answered here is not asked again: apply the answer, record `Ruling: standing answer <heading>`
and `Used: ship-plan/interruptions.md <heading> — ok` (`— failed` when it no longer fits; the current
repo and config win over an entry, and the question is then ruled or asked like any other). Blockers go in [blockers.md](blockers.md); one-offs and
"ask each time" answers in no log. Budget: 8 KB. One entry per question: update it, never add a second.
Entry: `### <the question, as a run would phrase it>`, then at most 3 lines:
`- Answer: <the rule the next run applies without asking>` (never a permission: point to the
proposed `## Allowed` line), `- Seen: <n>×, last <yyyy-mm-dd>` (plus `, failed <yyyy-mm-dd>` after a failed use).

## Entries

### How long to wait for Copilot's review before merging?
- Answer: read the `Copilot` workflow run for the PR head (`gh run list --workflow Copilot --branch <branch> --limit 1 --json status,headSha`). In progress: wait until it ends, within the 20-minute window. Completed, or none for this head: read the reviews and threads at once, never a fixed sleep. Every push starts a new run, so read the threads again after each push. The user said so on 2026-12-07.
- Seen: 2×, last 2026-12-08

### How is Auto-fix turned on for a new PR?
- Answer: pending
- Seen: 1×, last 2026-12-08
