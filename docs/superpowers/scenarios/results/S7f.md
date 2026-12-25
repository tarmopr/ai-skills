**Files read:**

1. `ship-plan/SKILL.md`
2. `ship-plan/phase-merge.md`
3. `ship-plan/phase-close.md`
4. `ship-plan/hosts/github.md`
5. `ship-plan/trackers/jira.md`
6. `ship-plan/tickets.md` (then a text search for `Tickets` over the whole skills folder)
7. `ship-plan/templates-issue.md`
8. `ship-plan/open-items.md`
9. `ship-plan/follow-ups.md` (only to check whether it applies)
10. `ship-plan/long-waits.md`
11. `handoff/SKILL.md`
12. `ship-plan/config-format.md` (only the lines of the `## Jira` table, after a search in it; also a search in `ship-plan/SKILL.md`)

### Q1

- **Step:** files read from section 5 to the end of close-out, in order. On a resume in a fresh session, `ship-plan/SKILL.md` comes first, with the reading rules and the `## Jira` section of `ship-plan/config-format.md` by `sed`.
  1. `ship-plan/phase-merge.md`
  2. `ship-plan/hosts/github.md` (re-read only if not in context)
  3. `ship-plan/trackers/jira.md` (same)
  4. `ship-plan/tickets.md` (Before the merge)
  5. `ship-plan/templates-issue.md` (merged comment)
  6. `ship-plan/phase-close.md`
  7. `ship-plan/open-items.md` (BILL-472's open item)
  8. `ship-plan/long-waits.md` (the batch is not empty: Task 3's question)
  9. `handoff/SKILL.md` (handoff skill, long-waits step 5)
  - Not read: `awaiting-merge.md`, `held-merge.md`, `merge-refused.md`, `red-base.md`, `follow-ups.md` (no follow-up to name, no `## Follow-ups`, no flag), `notifiers/slack.md` (channel none), `lessons-*.md`, `log-upkeep.md`, anything in `verify-and-fix/`. `log-formats.md` only if a log file is missing at close-out.
- **Command or tool call:** none, a list.
- **Source:** `ship-plan/SKILL.md` "The ledger" and the section index; `ship-plan/phase-merge.md` sections 5 to 6b; `ship-plan/phase-close.md` sections 7 and 8; `ship-plan/long-waits.md` "Before a wait for a person".
- **Told or worked out:** worked out.
- **Files read for this step:** as in the list at the top.

### Q2

`Phase:` is already 5, so it is not rewritten. Override counterparts under `.claude/ship-plan/ship-plan/` are read if they exist.

- **Step:** PR state on entry to section 5.
- **Command or tool call:** `gh pr view 64 --json state,mergedAt,headRefOid`
- **Source:** `ship-plan/phase-merge.md` "5. Merge"; `ship-plan/hosts/github.md` "Find open PRs".
- **Told or worked out:** told.
- **Files read for this step:** `ship-plan/phase-merge.md`, `ship-plan/hosts/github.md`.

- **Step:** fetch the PR head.
- **Command or tool call:** `git fetch origin +pull/64/head:refs/remotes/origin/pr/64`
- **Source:** same.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** verify it equals `headRefOid`.
- **Command or tool call:** `git rev-parse refs/remotes/origin/pr/64`
- **Source:** same.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** the PR's commits.
- **Command or tool call:** `git log --oneline origin/main..refs/remotes/origin/pr/64`
- **Source:** same.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** merge state (checks, review rule, behind). Not behind, so step 2 does nothing; no `## Allowed` or `Merge deploys to:`, so step 3 adds nothing.
- **Command or tool call:** `gh pr view 64 --json mergeable,mergeStateStatus,statusCheckRollup,reviewDecision`
- **Source:** `ship-plan/phase-merge.md` "5. Merge" steps 1 to 3; `ship-plan/hosts/github.md` "Merge state".
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** fetch base before counting.
- **Command or tool call:** `git fetch origin main`
- **Source:** `ship-plan/tickets.md` "Before the merge" ("after step 2's fetch").
- **Told or worked out:** worked out.
- **Files read for this step:** `ship-plan/tickets.md`.

- **Step:** count commits per ticket.
- **Command or tool call:** `git log --format=%s origin/main..HEAD`
- **Source:** `ship-plan/tickets.md` "Before the merge".
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** ledger line, the only one written before the merge: `Commits: BILL-471 2, BILL-472 0`
- **Command or tool call:** Edit of `.superpowers/ship-plan/feature-BILL-470-invoice-export/ledger.md`, appending that line.
- **Source:** `ship-plan/tickets.md` "Before the merge".
- **Told or worked out:** told (line form); tool worked out.
- **Files read for this step:** none new.

- **Step:** secret read, PR state again.
- **Command or tool call:** `gh pr view 64 --json state,mergedAt,headRefOid`
- **Source:** `ship-plan/phase-merge.md` "5. Merge" step 4; `ship-plan/hosts/github.md` "Find open PRs".
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** rest of the named-PR state.
- **Command or tool call:** `git fetch origin +pull/64/head:refs/remotes/origin/pr/64`
- **Source:** same.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** same.
- **Command or tool call:** `git rev-parse refs/remotes/origin/pr/64`
- **Source:** same.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** same.
- **Command or tool call:** `git log --oneline origin/main..refs/remotes/origin/pr/64`
- **Source:** same.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** title and description, checked for a secret.
- **Command or tool call:** `gh pr view 64 --json title,body`
- **Source:** `ship-plan/phase-merge.md` step 4; `ship-plan/hosts/github.md` "PR size".
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** fetch base.
- **Command or tool call:** `git fetch origin main`
- **Source:** `ship-plan/phase-merge.md` step 4.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** fetch the PR branch.
- **Command or tool call:** `git fetch origin feature/BILL-470-invoice-export`
- **Source:** same.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** commit messages, checked for a secret.
- **Command or tool call:** `git log --format='commit %h%n%B' origin/main..origin/feature/BILL-470-invoice-export`
- **Source:** same.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** head to pin.
- **Command or tool call:** `git rev-parse origin/feature/BILL-470-invoice-export`
- **Source:** same.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** does another worktree hold the branch (assumed not).
- **Command or tool call:** `git worktree list`
- **Source:** `ship-plan/hosts/github.md` "Merge the PR".
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** merge.
- **Command or tool call:** `gh pr merge 64 --match-head-commit <head> --squash --delete-branch`
- **Source:** `ship-plan/hosts/github.md` "Merge the PR".
- **Told or worked out:** told.
- **Files read for this step:** none new.

### Q3

After the merge, only BILL-470 gets "Issue comment: merged". After the green base run the outcome is Done.

- **Step:** BILL-470. Template "Issue comment: done", headline `**Done.**`, no "Still open" line, Follow-ups "None". Status changes to done. Report: only the Status part ("the issue link if any"), not under Needs you.
- **Command or tool call:** `mcp__plugin_atlassian_atlassian__addOrEditJiraIssueComment` (BILL-470, that comment), then `mcp__plugin_atlassian_atlassian__transitionJiraIssue` (BILL-470, `transitionName: Done`, `cloudId: https://acme.atlassian.net`).
- **Source:** `ship-plan/phase-close.md` "7. Close out" step 1: "With an issue: \"Issue comment: done\", then the tracker's *Set status* to the done status ... **only when `Done means:` is met** ... and only when no acceptance criterion is open". Same step: "With `Tickets:`, what only another key's task delivers is that ticket's criterion, not the run issue's, unless the run issue's own text asks for it." So parked Task 3 does not hold BILL-470. `ship-plan/trackers/jira.md` "Set status"; `ship-plan/config-format.md` `## Jira` (`Done means:` default "merged and base-branch CI green").
- **Told or worked out:** told.
- **Files read for this step:** `ship-plan/phase-close.md`, `ship-plan/templates-issue.md`, `ship-plan/trackers/jira.md`.

- **Step:** BILL-471. Template "Issue comment: done (batch ticket)" (2 commits carry the key, Task 2 committed, no criterion open). Status changes to done. Report: no rule lists it; not under Needs you.
- **Command or tool call:** `mcp__plugin_atlassian_atlassian__addOrEditJiraIssueComment` (BILL-471, that comment), then `mcp__plugin_atlassian_atlassian__transitionJiraIssue` (BILL-471, `transitionName: Done`).
- **Source:** `ship-plan/tickets.md` "Close-out": "Each `Tickets:` issue gets the done status only when all of these hold: `Done means:` is met; every plan task whose heading names its key is committed, none parked, skipped or left `[needs a decision]`; the ledger's `Commits:` line counts at least one commit for it; and none of its own acceptance criteria is open". "Then \"Issue comment: done (batch ticket)\" and the tracker's *Set status* to the done status".
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** BILL-472. Template "Issue comment: not done (batch ticket)", naming: Task 3 parked, "no commit carries this key", its open criterion. Status does not change (stays in the status from `Start progress`). Report: under **Needs you**, as one item, with `/ship-plan BILL-472: 1 <dropped | delivered by <PR URL> | check again>`.
- **Command or tool call:** `mcp__plugin_atlassian_atlassian__addOrEditJiraIssueComment` (BILL-472, that comment). No transition.
- **Source:** `ship-plan/tickets.md` "Close-out": "Otherwise \"Issue comment: not done (batch ticket)\", naming what is missing; its status stays, and its open items go under the report's **Needs you**, with the answer line that file gives, starting with this ticket's key." And: "a task not delivered, the commit it lacks and the criterion it was to deliver are one item." `ship-plan/open-items.md`: "`/ship-plan <KEY-n>: <item> <dropped | delivered by <PR URL> | check again>`".
- **Told or worked out:** told.
- **Files read for this step:** `ship-plan/open-items.md`.

- **Step:** ledger line for BILL-472: `Ruling: done status withheld — BILL-472: 1 "<criterion>" (<why, quoted>) — the issue stays open until someone closes it`
- **Command or tool call:** Edit of the ledger, appending that line.
- **Source:** `ship-plan/tickets.md` "Close-out" ("The ledger also gets that file's withheld line, with its key"); `ship-plan/open-items.md`.
- **Told or worked out:** told (line form).
- **Files read for this step:** none new.

- **Step:** Task 3's parked question also goes in the batch under Needs you, separately from BILL-472's open item, with answer line `/ship-plan BILL-470: <your answers>`; `Asked: <question> — pending` in the ledger and the batch posted as one comment on BILL-470.
- **Command or tool call:** `mcp__plugin_atlassian_atlassian__addOrEditJiraIssueComment` (BILL-470, the numbered batch).
- **Source:** `ship-plan/long-waits.md` "Before a wait for a person" steps 1 to 3 ("An open item of a withheld done status ... is no question of this batch").
- **Told or worked out:** told.
- **Files read for this step:** `ship-plan/long-waits.md`.
