**Files read:** (relative to `SKILLDIR`)

1. `ship-plan/SKILL.md`
2. `ship-plan/phase-merge.md`
3. `ship-plan/phase-close.md`
4. `ship-plan/hosts/github.md`
5. `ship-plan/trackers/jira.md`
6. `ship-plan/tickets.md`
7. `ship-plan/templates-issue.md`
8. `ship-plan/long-waits.md`
9. `ship-plan/log-formats.md` (checked only)
10. `ship-plan/config-format.md` (checked only)
11. `ship-plan/phase-verify.md` (checked only)
12. `handoff/SKILL.md`

### Q1

Run's reading order from here to the end of close-out:

1. `ship-plan/SKILL.md` (resume)
2. `ship-plan/hosts/github.md`
3. `ship-plan/trackers/jira.md`
4. `ship-plan/phase-merge.md` (ledger `Phase: 5`)
5. `ship-plan/tickets.md` (section 5, step 4)
6. `ship-plan/templates-issue.md` (section 5, step 6)
7. `ship-plan/phase-close.md` (section 7)
8. `handoff/SKILL.md` (section 7, step 2: BILL-472's part is left for later)
9. `ship-plan/long-waits.md` (section 7, step 6: batch not empty)

Not read: `notifiers/slack.md` (channel `none`), `red-base.md` (base green). `log-formats.md` only if section 8 has to create a missing log.

- **Step:** pick the files.
- **Command or tool call:** none; file reads only.
- **Source:** `ship-plan/SKILL.md` "Host and tracker", "The sections live in phase files"; `ship-plan/phase-merge.md` "5. Merge"; `ship-plan/phase-close.md` "7. Close out"; `ship-plan/long-waits.md` "Before a wait for a person".
- **Told or worked out:** told (the order is worked out from the step order).
- **Files read for this step:** as listed above.

### Q2

- **Step:** merge state; all checks pass, review rules still met.
- **Command or tool call:** `gh pr view 64 --json mergeable,mergeStateStatus,statusCheckRollup,reviewDecision`
- **Source:** `ship-plan/hosts/github.md` "Merge state"; `ship-plan/phase-merge.md` "5. Merge", step 1.
- **Told or worked out:** told.
- **Files read for this step:** `ship-plan/phase-merge.md`, `ship-plan/hosts/github.md`.

- **Step:** fetch base (PR not behind, so no merge of `main`).
- **Command or tool call:** `git fetch origin main`
- **Source:** `ship-plan/phase-merge.md` "5. Merge", step 2; `ship-plan/tickets.md` "Before the merge" ("after step 2's fetch").
- **Told or worked out:** told.
- **Files read for this step:** `ship-plan/tickets.md`.

- **Step:** deploying-merge check.
- **Command or tool call:** none; no `Allowed:`/`Deploys:` ledger line, no `## Allowed` or `Merge deploys to:`.
- **Source:** `ship-plan/phase-merge.md` "5. Merge", step 3.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** count commits per ticket.
- **Command or tool call:** `git log --format=%s origin/main..HEAD`
- **Source:** `ship-plan/tickets.md` "Before the merge".
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** ledger line (the only one written before the merge).
- **Command or tool call:** append to `.superpowers/ship-plan/feature-BILL-470-invoice-export/ledger.md`: `Commits: BILL-471 2, BILL-472 0`
- **Source:** `ship-plan/tickets.md` "Before the merge".
- **Told or worked out:** worked out (counts filled into the given form).
- **Files read for this step:** none new.

- **Step:** merge (then record the SHA).
- **Command or tool call:** `gh pr merge 64 --squash --delete-branch`
- **Source:** `ship-plan/hosts/github.md` "Merge the PR".
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** get merge SHA; first ledger line gets `merge: 9e8f7a6`.
- **Command or tool call:** `gh pr view 64 --json mergeCommit --jq .mergeCommit.oid`
- **Source:** `ship-plan/hosts/github.md` "Merge the PR"; `ship-plan/SKILL.md` "The ledger".
- **Told or worked out:** told.
- **Files read for this step:** none new.

### Q3

Summary:

| Issue | Template | Status |
|---|---|---|
| BILL-470 | "Issue comment: done" (headline **Done.**) | `Done` transition |
| BILL-471 | "Issue comment: done (batch ticket)" | `Done` transition |
| BILL-472 | "Issue comment: not done (batch ticket)" | unchanged; goes in batch |

Rules quoted:

- BILL-470 (`phase-close.md` section 7, step 1): "With an issue: \"Issue comment: done\", then the tracker's *Set status* to the done status, **only when `Done means:` is met** ... and only when no acceptance criterion is open". And: "With `Tickets:`, what only another key's task delivers is that ticket's criterion, not the run issue's, unless the run issue's own text asks for it." So BILL-472's parked task does not hold BILL-470. `Done means:` default is merged and base CI green: met.
- BILL-471 and BILL-472 (`tickets.md` "Close-out"): "Each `Tickets:` issue gets the done status only when all of these hold: `Done means:` is met; every plan task whose heading names its key is committed, none parked, skipped or left `[needs a decision]`; the ledger's `Commits:` line counts at least one commit for it; and none of its own acceptance criteria is open". And: "Otherwise \"Issue comment: not done (batch ticket)\", naming what is missing; its status stays, and it goes in the question batch."
  - BILL-471: Task 2 committed, 2 commits, its description asks nothing more: all hold.
  - BILL-472: Task 3 `[needs a decision]`, 0 commits (the fixtures commit carries BILL-471): fails.

- **Step:** re-read BILL-470 for its criteria (same for BILL-471, BILL-472).
- **Command or tool call:** `mcp__plugin_atlassian_atlassian__getJiraIssue` with `cloudId: "https://acme.atlassian.net"`, `issueIdOrKey: "BILL-470"`, `view: "evidence"`
- **Source:** `ship-plan/phase-close.md` "7. Close out"; `ship-plan/trackers/jira.md` "Read an issue".
- **Told or worked out:** told (`issueIdOrKey` name worked out).
- **Files read for this step:** `ship-plan/phase-close.md`, `ship-plan/trackers/jira.md`.

- **Step:** its comments.
- **Command or tool call:** `mcp__plugin_atlassian_atlassian__executeRead` with `listJiraIssueComments` for BILL-470 (same for the other two); input shape `<from tool schema>`
- **Source:** `ship-plan/trackers/jira.md` "Read an issue".
- **Told or worked out:** told (input shape left to the schema).
- **Files read for this step:** none new.

- **Step:** BILL-470 done comment.
- **Command or tool call:** `mcp__plugin_atlassian_atlassian__addOrEditJiraIssueComment` with `cloudId: "https://acme.atlassian.net"`, `issueIdOrKey: "BILL-470"`, `commentBody:` "**Done.** Base-branch CI run [<id>](<url>) is green.\n\n- After-merge checks: None configured.\n- Pending: None.\n- Follow-ups: <suggestions, or None>." (no "Still open" line)
- **Source:** `ship-plan/templates-issue.md` "Issue comment: done"; `ship-plan/trackers/jira.md` "Comment".
- **Told or worked out:** told (parameter names worked out).
- **Files read for this step:** `ship-plan/templates-issue.md`.

- **Step:** BILL-470 status.
- **Command or tool call:** `mcp__plugin_atlassian_atlassian__transitionJiraIssue` with `cloudId: "https://acme.atlassian.net"`, `issueIdOrKey: "BILL-470"`, `transitionName: "Done"`
- **Source:** `ship-plan/trackers/jira.md` "Set status".
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** BILL-471 comment.
- **Command or tool call:** `mcp__plugin_atlassian_atlassian__addOrEditJiraIssueComment` with `cloudId: "https://acme.atlassian.net"`, `issueIdOrKey: "BILL-471"`, `commentBody:` "**Done** in the run for BILL-470, in [#64](https://github.com/acme/billing-api/pull/64) (merge `9e8f7a6`): 2 commit(s) carry this key. Base-branch CI run [<id>](<url>) is green."
- **Source:** `ship-plan/tickets.md` "Templates".
- **Told or worked out:** told.
- **Files read for this step:** `ship-plan/tickets.md`.

- **Step:** BILL-471 status.
- **Command or tool call:** `mcp__plugin_atlassian_atlassian__transitionJiraIssue` with `cloudId: "https://acme.atlassian.net"`, `issueIdOrKey: "BILL-471"`, `transitionName: "Done"`
- **Source:** `ship-plan/trackers/jira.md` "Set status"; `ship-plan/tickets.md` "Close-out".
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** BILL-472 comment; no transition.
- **Command or tool call:** `mcp__plugin_atlassian_atlassian__addOrEditJiraIssueComment` with `cloudId: "https://acme.atlassian.net"`, `issueIdOrKey: "BILL-472"`, `commentBody:` "**Not done.** BILL-470's run merged [#64](https://github.com/acme/billing-api/pull/64), but this issue is not complete: Task 3 (Export fixtures for credit notes) is parked, `[needs a decision]`; no commit carries this key. It stays in its status."
- **Source:** `ship-plan/tickets.md` "Templates", "Close-out".
- **Told or worked out:** told (missing items filled in).
- **Files read for this step:** none new.

- **Step:** withheld line in the ledger.
- **Command or tool call:** append: `Ruling: done status withheld — BILL-472: 1 "<BILL-472's criterion>" (task 3 "[needs a decision]", not committed; no commit carries BILL-472) — the issue stays open until someone closes it`
- **Source:** `ship-plan/tickets.md` "Close-out"; `ship-plan/phase-close.md` "7. Close out".
- **Told or worked out:** worked out from the given form.
- **Files read for this step:** none new.

- **Step:** BILL-472 goes in the question batch with its answer line (with the parked Task 3 question).
- **Command or tool call:** none here; report's **Needs you**: `/ship-plan BILL-472: 1 <dropped | delivered by <PR URL> | check again>`
- **Source:** `ship-plan/phase-close.md` "7. Close out"; `ship-plan/long-waits.md` "Before a wait for a person".
- **Told or worked out:** told.
- **Files read for this step:** `ship-plan/long-waits.md`.
