---
name: groom-backlog
description: Use when the user wants the open issues of a repo's tracker tidied — "groom the backlog", "tidy the issues", "merge related issues", "close stale issues" — to merge issues on one theme, close the ones later work superseded or already did, and fold minor ones into comments, with one confirmation before anything is written. Jira, Linear or GitHub Issues.
argument-hint: '[a label, project or search to narrow the issues] [--apply]'
allowed-tools:
  - Bash(git remote get-url origin)
  - Bash(git log *)
  - Bash(git grep *)
  - Bash(gh auth status)
  - Bash(gh repo view *)
  - Bash(gh issue list *)
  - Bash(gh issue view *)
  - Bash(gh issue edit *)
  - Bash(gh issue comment *)
  - Bash(gh issue close *)
  - Bash(gh label list *)
  - Bash(gh pr list *)
  - Bash(gh api repos/*/issues/*/sub_issues*)
  - Bash(gh api repos/*/issues/*/parent*)
  - Bash(gh api repos/*/milestones*)
  - Bash(az repos pr list *)
  - mcp__plugin_atlassian_atlassian__getAccessibleAtlassianResources
  - mcp__plugin_atlassian_atlassian__atlassianUserInfo
  - mcp__plugin_atlassian_atlassian__getJiraIssue
  - mcp__plugin_atlassian_atlassian__searchJiraIssuesUsingJql
  - mcp__plugin_atlassian_atlassian__discover
  - mcp__plugin_atlassian_atlassian__executeRead
  - mcp__plugin_atlassian_atlassian__executeWrite
  - mcp__plugin_atlassian_atlassian__editJiraIssue
  - mcp__plugin_atlassian_atlassian__transitionJiraIssue
  - mcp__plugin_atlassian_atlassian__addOrEditJiraIssueComment
  - mcp__plugin_linear_linear__GetCurrentUser
  - mcp__plugin_linear_linear__RetrieveEntities
  - mcp__plugin_linear_linear__SearchEntities
  - mcp__plugin_linear_linear__ListIssues
  - mcp__plugin_linear_linear__ListTeams
  - mcp__plugin_linear_linear__ListProjects
  - mcp__plugin_linear_linear__UpdateIssue
  - mcp__plugin_linear_linear__PostComment
---

# Groom the backlog

A one-off tidy of a repo's open issues, so the backlog holds fewer, larger
issues that can each be shipped whole. ship-plan's close-out keeps new
follow-ups from spreading ([follow-ups.md](../ship-plan/follow-ups.md)); this
skill does the same for the issues already there. It creates no issue and ships nothing.

**First, read `.claude/ship-plan.md`** (format: ship-plan's
[config-format.md](../ship-plan/config-format.md)): `## Repo` `Tracker:`, the
`Host:`, the tracker's section and `## Never do`. Then read
`../ship-plan/trackers/<tracker>.md` and `../ship-plan/hosts/<host>.md`; a tracker or host operation named below is the
section of that name in those files. `Tracker: none`, no config or no tracker section:
say so in one line and stop.

## Rules

- **Nothing is written before the user confirms the table** (section 3), unless the argument ends with `--apply`.
- **Never touched,** only listed as "left alone" with the reason: an issue assigned to someone other than the user, in a start or review status, with an open PR (the host's *Find open PRs*, by search for its key), with sub-issues or a parent in progress (the hierarchy read the tracker's *List open issues* gives; one that cannot be read leaves the issue alone), or one a live ship run holds (a `.superpowers/*/*/ledger.md` naming it, not `Phase: done`).
- **No text is lost.** A merge copies every open line of the source into the target, word for word (a secret `[redacted]`); a closed issue keeps its text and gets a comment that links where its content went.
- **Every close has a quote:** the commit, `file:line` or issue line that shows the issue is done, moot or covered. No quote, no close.
- **Only the tracker's own operations,** as its file writes them; a status or transition the config does not name is never used. Under Jira with no `Superseded transition:`, a close becomes "comment and link only", and the report proposes the config line.
- The user's argument narrows the list (a label, a project, a search); it never widens what may be written.

## 1. Read the backlog

The tracker's *List open issues*. Give the list to `Explore` agents (one per 25
issues, in parallel), each dispatched with both `model` and `effort` from the
config's `## Models` `Research` row (default `sonnet`, `medium`): the Agent hook
refuses a dispatch missing either while a ship run is live in the checkout. The agents read each issue with the tracker's *Read an issue*
and return, per issue, at most 4 lines: its theme (module or cause), its open
lines, whether the code still shows the problem (one `git grep` or `git log`
quote), and its grade: `minor` when every open line is a suggestion, a nit or
wording and none is a security finding; else `kept`. A security finding is `kept`, whatever its grade. The session reads no issue body itself.

## 2. Decide

One outcome per issue; the first that fits:

| Outcome | When | What is written |
|---|---|---|
| **Close: done or moot** | Every open line is done on the base branch, or what it describes is gone | Comment with the quotes, then the tracker's *Close a superseded issue* |
| **Close: superseded** | Another open issue covers every open line | Comment naming that issue and the covering lines, then *Close a superseded issue* |
| **Fold** | `minor`, and an open issue on its theme exists | Its lines become one comment on that issue (the tracker's *Comment*); then comment and close as for a merge |
| **Merge** | `kept`, and it shares a module or a cause with another open issue, and the two could ship as one PR | Each open line goes to the target with the tracker's *Add to an issue*; then comment "Merged into <target>" and *Close a superseded issue*. The target is the older issue, unless the other has more open lines |
| **Keep** | Anything else, and every `minor` issue with no theme issue to fold into | Nothing |

**Every group keeps one open issue.** Pick the target of each superseded, folded or merged issue first; a target's own outcome is Keep, and no row may name a target that another row closes. Two issues that cover each other: the older one stays open.

A merged issue must stay shippable as one PR: stop adding to a target that
would hold more than about 8 open lines or more than one module, and keep the rest apart.

## 3. Confirm

Show one table: issue, title, outcome, target, the quote. Below it, the
counts: open before, open after. Then ask once, with `AskUserQuestion`:
"Apply this grooming?" Options: "Apply all (Recommended)", "Apply only the
closes", "Let me pick" (the user names the rows), "Apply nothing". With
`--apply`, show the table and go on without asking.

## 4. Apply and report

Apply the confirmed rows, one issue at a time: the writes to the target
first, then the comment on the source, then its close. A write the tracker
refuses is recorded with its exact error and not retried another way; its
source stays open.

Report: the table with each row's result, the issues left alone and why, open
before and after, and one line on how to undo ("reopen the issue; its text and
the comment naming its target are intact").

## Red flags

| Thought | Reality |
|---|---|
| "These two look alike, merge them" | Only with a shared module or cause, shown by a quoted line of each. |
| "Old, so stale" | Age closes nothing. The code or another issue must show it. |
| "Tidy the wording while moving the lines" | Word for word. |
| "It is assigned, but clearly abandoned" | Left alone; the report names it. |
| "One big issue for everything" | A target must ship as one PR: about 8 lines, one module. |
