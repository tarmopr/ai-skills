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
- Answer: read the `Copilot` workflow run for the PR head (`gh run list --workflow Copilot --branch <branch> --limit 1 --json status,headSha`). In progress: wait until it ends, within the 20-minute window. Completed, or none for this head: read the reviews and threads at once, never a fixed sleep. A completed run whose review is not on the head yet: read once more after 15 seconds (on #153 the review came 10 seconds after the run ended). A push starts a new run, unless Copilot still works on the commit before it: that run keeps the older `headSha`, but its review can be on the newest commit. So a real Copilot review on the head commit (`gh pr view <n> --json reviews --jq '.reviews[] | select((.author.login|test("copilot";"i")) and (.body|contains("unable to review")|not)) | .commit.oid'` prints its sha) ends the wait, whatever the run's `headSha` says. Read the threads again after each push. The user said so on 2026-12-07.
- Seen: 20×, last 2026-12-26

### How is Auto-fix turned on for a new PR?
- Answer: Auto-fix is the Claude Code command `/autofix-pr` (a cloud session that pushes fixes for CI failures and review comments). Never turn it on for a PR a ship run opened: section 4R already handles CI and review comments, and a second writer on the branch breaks the run's pushes and skips its gates and delta reviews. Use it only on a PR the run handed off as awaiting review. The user said so on 2026-12-08.
- Seen: 10×, last 2026-12-23

### Should the run file GitHub issues for the PR's follow-ups?
- Answer: never one issue that lists a run's leftovers. For each follow-up the PR body and Done comment name, find the open issue on its theme (`gh issue list --state open`) and add one `- [ ]` line to its body: what happens now, and the file. Fits none, and someone would ship it on its own: a new issue with `idea`, its `skill:` labels and a `P1` to `P3` label, linked with a `Follow-up of #<run issue>` comment. A wording nit or an accepted limit stays in the PR only. Name every issue touched on the run issue. The user said so on 2026-12-22 (#119).
- Seen: 18×, last 2026-12-26
