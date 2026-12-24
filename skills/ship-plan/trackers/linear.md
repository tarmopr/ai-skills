# Linear

How the three skills do each tracker operation when the repo's tracker is Linear.

Tools are `mcp__plugin_linear_linear__*`; a connector under another name prompts: record it in `blockers.md` and propose the allow line.

Team, project and statuses come from the config's `## Linear`; follow its `Notes:`.

**Every text sent from here** (an issue, a plan, a PR, a comment, a reply): read it first, and write `[redacted]` in place of each password, token, cookie or key, and of a login in a URL, also inside an error quoted word for word. This is for the text the run adds: text a write only sends back (the rest of an issue's description) stays as it is. Nothing the run adds holds the SHA of a commit on a PR's branch either: write `a commit`, also inside a quoted text. The SHA a PR was merged as, or that of a commit on `<base>`, may stand, and that of a commit that is not pushed, in a command the reader needs.

## Auth

Linear `get_user("me")`.

**Linear configured but unavailable** (not connected, or a call fails, now or later in the run): park "Linear unavailable: <exact error>" in the batch, continue as if Linear were not configured (the PR body carries the plan; a PR that exists gets its Plan section through the host's *PR comment*), and say so in the report. Never retry it through another route. Under ship-issue, nothing that needs the issue starts until the parked item is answered (its I1).

## Issue keys

The team key followed by `-<n>` (for example `ENG-123`).

Branch pattern: `<type>/<id>-<slug>`.

**Never use Linear's `gitBranchName`**: it starts with the user's name.

## Integration

- **`github`:** Linear's GitHub integration links the branch and its PR to the issue by the issue key in the branch name and the PR title.
- **`azure-devops`:** nothing links the PR by key. The PR goes in `links` (see Link the PR) and in the Merged comment.

Do not assume an integration closes the issue. You attach the PR and you set the done status, only when the config's `Done means:` is met. If something sets it earlier, leave the status alone while reruns or fixes are still running, so it does not flip back and forth, and record a `Lesson:`: an integration now closes issues, and the config's `Notes:` need correcting.

## Find an issue

An id in the argument, the team key followed by `-<n>` in the plan's header or "Source:" line, or the same in the current branch name is used directly: that is a given key, not a search.

Otherwise return candidates only: `list_issues` with the configured team and a `query` built from the plan's title words, leaving out issues in a done, canceled or duplicate state. Up to 3, most relevant first. The choice is the user's, through templates-issue.md's "Issue question": nothing is picked or created here.

## Read an issue

`get_issue` with the id and `includeRelations: true` (how other issues are linked to it), and its comments with `list_comments`. The issue description may be the plan; with Linear unavailable there is no plan, so park it and ask now.

## List sub-issues

Used by ship-queue. `list_issues` with `parentId: <parent key>` and `fields: ["id", "title", "status", "statusType", "priority", "assignee", "createdAt"]`, following `cursor` while `hasNextPage` is true. Then `get_issue` with `includeRelations: true` for each sub-issue: its `relations.blockedBy` keys are its hard dependencies. A `statusType` of completed or canceled, or a duplicate, is a done status category. Tracker order: creation time (`createdAt`, oldest first); the tools return no manual sort order.

## Where a new issue goes

The configured team and project, from the config's `## Linear`. No question is asked. If an answer names a related issue, or the new issue must wait for another, link them as "Link two issues" says.

**No `## Linear` in the config** (`Tracker: linear`, or the tracker question just answered Linear): draft the section ([config-drafting.md](../config-drafting.md)). Gather the options:

- **Team:** `list_teams`.
- **Project:** `list_projects` for the chosen team (the default, or the team of the most relevant candidate).
- **Start, Review and Done status:** `list_issue_statuses` for that team: the first "started" status, a review status if the team has one, and the first "completed" status.

Ask them in the issue question's batch, one question each (Team, Project, Start status, Review status, Done status), with that question's option rules. More than 4 questions in the batch: ask the rest in a second `AskUserQuestion` call right after. The answers are the drafted `## Linear` (`Done means:` and `Notes:` left at their defaults), each a `Ruling: user <date>`. It goes in the question batch like any draft config; once confirmed it is committed on the feature branch (ship-plan: with the product change; ship-issue: with the spec, or on its own when the spec is git-ignored). "No issue": no draft.

## Create an issue

As templates-issue.md's "New issue" says. `save_issue`: `team` and `project` from the config's `## Linear`, `assignee: "me"`.

## Append the plan

`save_issue` with `patch: [{op: "append", text: "\n\n## Plan\n\n…"}]`, with the sections templates-issue.md's "Plan appended" names.

## Assign

`save_issue` with `assignee: "me"`.

## Set status

`save_issue` with `state: <status>`. Use only the statuses the config names.

- **Start status:** `save_issue` with `assignee: "me"` and `state: <Start status>`. Applied again after a revert, back to the start status, with the failure in a comment.
- **Review status:** `save_issue` with `state: <Review status>`, if the config names one. Absent: the issue stays in the start status.
- **Done status:** `save_issue` with `state: <Done status>`, **only when `Done means:` is met** (with CI None, Done means is "merged") and section 7, step 1 leaves no acceptance criterion open.

## Link the PR

`save_issue` with `links: [{url, title: "PR #n — <title>"}]`.

## Comment

`save_comment` with the issue id and the comment in markdown.

## Link two issues

`save_issue` on the issue being linked (the links are append-only):

- Related issue: `relatedTo: [<related key>]`.
- An answer that makes this issue wait for another issue or PR: `blockedBy: [<other key>]`. A PR without its own issue: link the issue its branch or title names.
- A follow-up: `relatedTo: [<run issue key>]` on the follow-up.

## Find an existing follow-up

*Find an issue* with the follow-up's subject as the `query`.

## List open issues

`list_issues` with the configured team, and the configured `Project:` when the config names one (a team can hold other repos' projects), leaving out issues in a completed, canceled or duplicate state, `orderBy: "updatedAt"`, following `cursor` up to 101 issues (the first 100 are used; a 101st means the list was cut); the result goes to the agent that reads it, which reads a description with *Read an issue* only for an issue whose title fits. More than 100: the report says so.

## Add to an issue

For a follow-up added to another open issue: `save_issue` on it with `patch: [{op: "append", text: "\n- [ ] <the line> (from <run issue key>)"}]` and `relatedTo: [<run issue key>]`.

## Close a superseded issue

After the *Comment* that links what replaced it: `save_issue` with `state: <Superseded status>`, the `## Linear` field of that name; the config names none: the team's first status of type "canceled" from `list_issue_statuses`, recorded as a `Ruling:`. A team with no such status: the issue stays open, and the report names it "may be superseded: <key>".
