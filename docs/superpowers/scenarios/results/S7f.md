**Files read:**
1. `ship-plan/SKILL.md`
2. `ship-plan/phase-merge.md`
3. `ship-plan/tickets.md`
4. `ship-plan/hosts/github.md`
5. `ship-plan/phase-close.md`
6. `ship-plan/trackers/jira.md`
7. `ship-plan/templates.md`
8. `ship-plan/config-format.md`
9. `ship-plan/templates-issue.md`
10. `ship-plan/long-waits.md`
11. `ship-plan/log-formats.md`
12. `ship-plan/phase-verify.md`

### Q1

- **Step:** files the run reads from section 5 to the end of close-out (`SKILL.md` already loaded).
- **Command or tool call:** `Read`, in this order:
  1. `ship-plan/hosts/github.md`
  2. `ship-plan/trackers/jira.md`
  3. `ship-plan/phase-merge.md`
  4. `ship-plan/tickets.md`
  5. `ship-plan/templates-issue.md` ("Issue comment: merged", "done")
  6. `ship-plan/phase-close.md`
  7. `ship-plan/long-waits.md` (batch not empty: Task 3's question is in `questions.md`)
- Not read: `notifiers/slack.md` (channel `none`), `red-base.md` (base green), `templates.md` (there is an issue), `config-format.md` (no `## Allowed` / `Merge deploys to:`). `log-formats.md` only if section 8 had to create a missing log.
- **Source:** `ship-plan/SKILL.md` "Ship a plan" (Host and tracker), "The ledger"; `ship-plan/phase-merge.md` "5. Merge"; `ship-plan/long-waits.md` "Before a wait for a person"
- **Told or worked out:** told (which files); order worked out
- **Files read for this step:** the seven above

### Q2

- **Step:** phase line.
- **Command or tool call:** none; first line already says `Phase: 5`. No ledger write.
- **Source:** `ship-plan/phase-merge.md` "5. Merge"
- **Told or worked out:** told
- **Files read for this step:** `ship-plan/phase-merge.md`

- **Step:** merge state (checks, review rules, behind).
- **Command or tool call:** `gh pr view 64 --json mergeable,mergeStateStatus,statusCheckRollup,reviewDecision`
- **Source:** `ship-plan/hosts/github.md` "Merge state"; `ship-plan/phase-merge.md` "5. Merge" step 1
- **Told or worked out:** told
- **Files read for this step:** `ship-plan/hosts/github.md`

- **Step:** fetch base (not behind, so no merge of `main`).
- **Command or tool call:** `git fetch origin main`
- **Source:** `ship-plan/tickets.md` "Before the merge" ("after step 2's fetch"); `ship-plan/phase-merge.md` "5. Merge" step 2
- **Told or worked out:** told
- **Files read for this step:** `ship-plan/tickets.md`

- **Step:** merge-that-deploys check.
- **Command or tool call:** none; no `Allowed:`/`Deploys:` line, no `## Allowed` or `Merge deploys to:`.
- **Source:** `ship-plan/phase-merge.md` "5. Merge" step 3
- **Told or worked out:** told
- **Files read for this step:** none new

- **Step:** count commits per ticket.
- **Command or tool call:** `git log --format=%s origin/main..HEAD`
- **Source:** `ship-plan/tickets.md` "Before the merge"
- **Told or worked out:** told
- **Files read for this step:** none new

- **Step:** ledger line.
- **Command or tool call:** Edit of `.superpowers/ship-plan/feature-BILL-470-invoice-export/ledger.md`, appending exactly `Commits: BILL-471 2, BILL-472 0`
- **Source:** `ship-plan/tickets.md` "Before the merge"
- **Told or worked out:** told (line form), counts worked out
- **Files read for this step:** none new

- **Step:** then merge.
- **Command or tool call:** `gh pr merge 64 --squash --delete-branch`
- **Source:** `ship-plan/hosts/github.md` "Merge the PR"
- **Told or worked out:** told
- **Files read for this step:** none new

Nothing asked.

### Q3

Outcome is **Done** (merged `9e8f7a6`, `ci.yml` green, no validation configured). Ledger first line gets `Phase: 7`. (At the merge, BILL-470 alone already got "Issue comment: merged".)

- **Step:** BILL-470 (run issue).
- **Command or tool call:** re-read it (`getJiraIssue` with `view: "evidence"`, plus comments); `addOrEditJiraIssueComment` on BILL-470 with "Issue comment: done", headline **Done.**, no "Still open" line; then `transitionJiraIssue` with `cloudId: https://acme.atlassian.net`, issue `BILL-470`, `transitionName: Done`.
- **Status:** changes to done.
- **Report:** no open item, nothing under **Needs you** (it appears in Status as the issue link).
- **Rules:**
  - "With an issue: \"Issue comment: done\", then the tracker's *Set status* to the done status, **only when `Done means:` is met** ... and only when no acceptance criterion is open"
  - "With `Tickets:`, what only another key's task delivers is that ticket's criterion, not the run issue's, unless the run issue's own text asks for it."
- **Source:** `ship-plan/phase-close.md` "7. Close out" step 1; `ship-plan/trackers/jira.md` "Set status"
- **Told or worked out:** told
- **Files read for this step:** `ship-plan/phase-close.md`, `ship-plan/trackers/jira.md`, `ship-plan/templates-issue.md`

- **Step:** BILL-471.
- **Command or tool call:** read it; `addOrEditJiraIssueComment` on BILL-471 with "Issue comment: done (batch ticket)" ("**Done** in the run for BILL-470, in <PR link> (merge `9e8f7a6`): 2 commit(s) carry this key. Base-branch CI run [<id>](<url>) is green."); `transitionJiraIssue` with `transitionName: Done`.
- **Status:** changes to done (Done means met, Task 2 committed, 2 commits, no open criterion).
- **Report:** not under **Needs you**.
- **Rules:** "Each `Tickets:` issue gets the done status only when all of these hold: `Done means:` is met; every plan task whose heading names its key is committed, none parked, skipped or left `[needs a decision]`; the ledger's `Commits:` line counts at least one commit for it; and none of its own acceptance criteria is open"
- **Source:** `ship-plan/tickets.md` "Close-out", "Templates"
- **Told or worked out:** told
- **Files read for this step:** `ship-plan/tickets.md`

- **Step:** BILL-472.
- **Command or tool call:** read it; `addOrEditJiraIssueComment` on BILL-472 with "Issue comment: not done (batch ticket)" ("**Not done.** BILL-470's run merged <PR link>, but this issue is not complete: Task 3 is parked `[needs a decision]`, no commit carries this key, <its criterion> is open. It stays in its status."). No transition.
- **Status:** unchanged (stays in the start status).
- **Ledger:** `Ruling: done status withheld — BILL-472: 1 "<BILL-472's criterion>" (Task 3 parked, "[needs a decision]"; no commit carries BILL-472) — the issue stays open until someone closes it`
- **Report:** under **Needs you**, after the batch questions, as an open item with `/ship-plan BILL-472: 1 <dropped | delivered by <PR URL> | check again>`. Task 3's own question from `questions.md` is in the batch there too, with `/ship-plan BILL-470: <your answers>`.
- **Rules:**
  - "Otherwise \"Issue comment: not done (batch ticket)\", naming what is missing; its status stays, and its open items go under the report's **Needs you**, with the answer line step 1 gives, starting with this ticket's key."
  - "a task not delivered, the commit it lacks and the criterion it was to deliver are one item."
  - "An open item of a withheld done status, the run issue's or a ticket's, is no question of this batch: it gets no number here and no `Asked:` line"
- **Source:** `ship-plan/tickets.md` "Close-out", "Templates"; `ship-plan/phase-close.md` "7. Close out" steps 1, 4, 6; `ship-plan/long-waits.md` "Before a wait for a person"
- **Told or worked out:** told; placeholders and item wording worked out
- **Files read for this step:** `ship-plan/long-waits.md`
