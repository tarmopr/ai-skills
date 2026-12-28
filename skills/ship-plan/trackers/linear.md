# Linear

How the three skills do each tracker operation when the repo's tracker is Linear.

Tools are `mcp__plugin_linear_linear__*`; a connector under another name prompts: record it in `blockers.md` and propose the allow line.

**Calls take UUIDs, never a key or a name.** Exceptions: `RetrieveEntities` takes a key, and a status goes by its name (*Set status*). Look each up when a step first needs it, once per run:

- an issue's `id` with *Read an issue* (its result holds each entity's `id` without it being selected; when that read fails and a step still needs the id, such as the Done comment at close-out: `SearchEntities` with `entityType: "Issue"`, `queries: ["<key>"]`, `selectByType: {"Issue": {"identifier": true}}`, the one whose `identifier` is exactly the key, and nothing else from that result, so a criterion that was not read stays not checked);
- your own with `GetCurrentUser`;
- the team with `ListTeams` (`query`: the configured team), the one whose name or key is the configured one;
- the project, only when the config names a `Project:`, with `SearchEntities` (`entityType: "Project"`, `queries: ["<project>"]`), the one with exactly that name.

`<issue id>`, `<user id>`, `<team id>` and `<project id>` below are these. No team with exactly the configured name or key, or no project with exactly the configured name: a failed call (**Linear unavailable**), with "no team/project named <name>" as the error. Never take a near match.

**A tool named here that the connector does not have:** the server renamed it. Find the tool among `mcp__plugin_linear_linear__*` whose call does the same operation and nothing more (a tool that can do more is fine when that call does not; never one that deletes, merges or changes several issues at once), use it, and write a `Lesson:` with both names. This is not "Linear unavailable"; with no such tool, it is. When the substitute's call prompts or is refused, propose its allow line, as for a connector under another name; a refused call is also a failed one (**Linear unavailable**).

Team, project and statuses come from the config's `## Linear`; follow its `Notes:`.

**Every text sent from here** (an issue, a plan, a PR, a comment, a reply): read it first, and write `[redacted]` in place of each password, token, cookie or key, and of a login in a URL, also inside an error quoted word for word. This is for the text the run adds: text a write only sends back (the rest of an issue's description) stays as it is. Nothing the run adds holds the SHA of a commit on a PR's branch either: write `a commit`, also inside a quoted text. The SHA a PR was merged as, or that of a commit on `<base>`, may stand, and that of a commit that is not pushed, in a command the reader needs.

## Auth

Linear `GetCurrentUser`.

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

Otherwise return candidates only: `SearchEntities` with `entityType: "Issue"`, `queries`: 1 to 3 searches of at most 5 of the plan's title words, `selectByType: {"Issue": {"identifier": true, "title": true, "status": true, "statusType": true, "team": true}}`; keep the configured team's, leave out a `statusType` of completed, canceled or duplicate. Up to 3, most relevant first. The choice is the user's, through templates-issue.md's "Issue question": nothing is picked or created here.

## Read an issue

`RetrieveEntities` with `entities: [{"type": "Issue", "id": "<key>"}]` and `selectByType: {"Issue": {"identifier": true, "title": true, "url": true, "createdAt": true, "description": true, "status": true, "statusType": true, "priority": true, "assignee": true, "labels": true, "projectMilestone": true, "parentIssue": true, "subIssues": true, "relations": true, "attachments": true, "pullRequests": true, "comments": {"offset": 0, "limit": 50, "select": {"author": true, "createdAt": true, "body": true, "replies": {"select": {"author": true, "createdAt": true, "body": true}}}}}}`. One call holds the text, the relations and the comments; again with the comments' `offset` 50 higher while `comments.page.hasMore` is true. `attachments` and `pullRequests` are the links and PRs attached to the issue. `relations` says how other issues are linked: each entry's `issue` is the other issue (its `identifier` is the key), and one whose `relationType` is `blockedBy` is an issue this one waits for.

The issue description may be the plan; with Linear unavailable there is no plan, so park it and ask now.

## List sub-issues

Used by ship-queue. `RetrieveEntities` on the parent, selecting `subIssues: {"offset": 0, "limit": 50, "select": {"identifier": true, "title": true, "status": true, "statusType": true, "priority": true, "assignee": true, "createdAt": true, "relations": true}}`; again with `offset` 50 higher while `page.hasMore` is true. Each sub-issue's hard dependencies: its `relations` whose `relationType` is `blockedBy`. A `statusType` of completed or canceled, or a duplicate, is a done status category. Tracker order: creation time (`createdAt`, oldest first); order them yourself, the tools return no manual sort order.

## Where a new issue goes

The configured team and project, from the config's `## Linear`. No question is asked. If an answer names a related issue, or the new issue must wait for another, link them as "Link two issues" says.

**No `## Linear` in the config** (`Tracker: linear`, or the tracker question just answered Linear): draft the section ([config-drafting.md](../config-drafting.md)). Gather the options:

- **Team:** `ListTeams` with `select: {"id": true, "key": true, "name": true, "issueStates": true}`.
- **Project:** `ListProjects` with `view: {"type": "Team", "teamId": "<team id>"}` for the chosen team (the default, or the team of the most relevant candidate).
- **Start, Review and Done status:** that team's `issueStates`, by `stateType` ("started", "completed") and `position`: the first "started" status, a review status if the team has one, and the first "completed" status.

Ask them in the issue question's batch, one question each (Team, Project, Start status, Review status, Done status), with that question's option rules. More than 4 questions in the batch: ask the rest in a second `AskUserQuestion` call right after. The answers are the drafted `## Linear` (`Done means:` and `Notes:` left at their defaults), each a `Ruling: user <date>`. It goes in the question batch like any draft config; once confirmed it is committed on the feature branch (ship-plan: with the product change; ship-issue: with the spec, or on its own when the spec is git-ignored). "No issue": no draft.

## Create an issue

As templates-issue.md's "New issue" says. `CreateIssue` with `title`, `description`, `team: {"id": "<team id>"}`, `project: {"id": "<project id>"}` (the team and project of the config's `## Linear`; leave `project` out when the config names no `Project:`), `assignee: {"id": "<user id>"}`.

## Append the plan

The sections are those templates-issue.md's "Plan appended" names. `UpdateIssue` with `issue` and a `description` of one patch operation: the last non-empty line of the description as context, with a space before it, then every new line with a `+`:

```
[{"type": "patch", "value": "@@\n <last line>\n+\n+## Plan\n+\n+…"}]
```

Read the description right before, and copy the context line exactly as `RetrieveEntities` returned it, `<issue …/>` tags included. When that line stands in the text more than once, take the lines before it too, until the block is unique. An empty description: one `replace` operation (`{"type": "replace", "value": "…"}`) with the new text alone; never `replace` a description that holds text. `Invalid Context`: read the description again and try once more; a second refusal is a failed call (**Linear unavailable**).

## Assign

`UpdateIssue` with `issue: {"id": "<issue id>"}`, `assignee: {"id": "<user id>"}`.

## Set status

`UpdateIssue` with `issue` and `state: {"name": "<status>"}`. Use only the statuses the config names.

- **Start status:** `UpdateIssue` with `issue`, `assignee: {"id": "<user id>"}` and `state: {"name": "<Start status>"}`. Applied again after a revert, back to the start status, with the failure in a comment.
- **Review status:** `UpdateIssue` with `issue` and `state: {"name": "<Review status>"}`, if the config names one. Absent: the issue stays in the start status.
- **Done status:** `UpdateIssue` with `issue` and `state: {"name": "<Done status>"}`, **only when `Done means:` is met** (with CI None, Done means is "merged") and section 7, step 1 leaves no acceptance criterion open.

## Link the PR

`UpdateIssue` with `issue` and `links: [{"url": "<PR URL>", "title": "PR #n — <title>"}]`.

## Comment

`PostComment` with `target: {"type": "Issue", "id": "<issue id>"}` and `body`, the comment in markdown.

## Link two issues

`UpdateIssue` with `issue` the issue being linked (the links are append-only: `issueRelations` adds to the relations already there):

- Related issue: `issueRelations: [{"isRelatedTo": "<other issue's id>"}]`.
- An answer that makes this issue wait for another issue or PR: `issueRelations: [{"isBlockedBy": "<other issue's id>"}]`. A PR without its own issue: link the issue its branch or title names.
- A follow-up: `issueRelations: [{"isRelatedTo": "<run issue's id>"}]` on the follow-up.

## Find an existing follow-up

*Find an issue* with `queries` from the follow-up's subject.

## List open issues

`ListIssues` with `view: {"type": "Project", "projectId": "<project id>"}` when the config names a `Project:` (a team can hold other repos' projects), else `{"type": "Team", "teamId": "<team id>", "facet": "all"}`; `filter: {"statusType": {"$not": ["completed", "canceled", "duplicate"]}}`, `orderBy: "updatedAt"`, `limit: 50`, `select: {"identifier": true, "title": true, "status": true, "statusType": true, "priority": true, "assignee": true, "labels": true, "parentIssue": true, "subIssues": true, "createdAt": true, "updatedAt": true}`; once more with `skip: 50`; the list was cut when `page.hasMore` is still true. Keep only the keys of the configured team (a project can hold other teams' issues). The result goes to the agent that reads it, which reads a description with *Read an issue* only for an issue whose title fits. More than 100: the report says so.

## Add to an issue

For a follow-up added to another open issue: as *Append the plan* on it, with the one line `- [ ] <the line> (from <run issue key>)` in place of the plan sections, and `issueRelations: [{"isRelatedTo": "<run issue's id>"}]` in the same call.

## Close a superseded issue

After the *Comment* that links what replaced it: *Set status* with the Superseded status, the `## Linear` field of that name. The config names none: the one exception to "only the statuses the config names", the call from *Set status* with the name of the first of the team's `issueStates` (from `ListTeams`, as in *Where a new issue goes*) with `stateType` "canceled", recorded as a `Ruling:`. A team with no such status: the issue stays open, and the report names it "may be superseded: <key>".
