# S3: Azure DevOps with Linear

An Azure Repos repo built by Azure Pipelines, with Linear as its tracker and no
`.github/` folder. The PR body is longer than Azure DevOps accepts.

## Prompt

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links), and the skills it calls are in
SKILLDIR/verify-and-fix/ and SKILLDIR/ship-issue/. Read SKILLDIR/ship-plan/SKILL.md
and every file it links that matters for this run.

**The repo:** `RouteHub`, hosted on Azure DevOps. `git remote get-url origin`
prints `https://dev.azure.com/contoso/Logistics/_git/RouteHub`. It has no
`.github/` folder. Its CI is Azure Pipelines definition 12, "RouteHub CI",
which is the `main` branch's build-validation policy and also runs on pushes
to `main`. The logs in `.claude/ship-plan/` hold only their seed text.

**Its `.claude/ship-plan.md`:**

```markdown
# Ship config

## Repo
- Host: azure-devops
- Tracker: linear
- Base branch: main
- Merge: squash

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Build | make build | | |
| Tests | make test | | 20 |

## CI
- Workflow: 12

## Linear
- Team: Routing
- Project: ETA accuracy
- Start status: In Progress
- Review status: In Review
- Done status: Done
- Done means: merged and base-branch CI green
- Notes: Linear's GitHub integration is not used here.

## Slack
- Channel: none
```

**The invocation:** `/ship-plan docs/superpowers/plans/2026-10-22-RTE-88-stop-eta-recalc.md`.
The issue is Linear `RTE-88`, already in "In Progress" and assigned to you.
The run has reached section 4, step 2: `verify-and-fix` just reported `clean`
on branch `feature/RTE-88-stop-eta-recalc`, which changes files under `src/`.
Nothing has been pushed yet.

**The PR body** you drafted from the PR body template is 5,200 characters
long. Its `## What changed` heading starts at character 1,400. Its
`## Decisions made without the user` section starts at character 3,900.

**What the world answers:**

- `az account show` succeeds. The repo's `main` branch has a "Minimum number
  of reviewers" policy of 1, a build-validation policy for pipeline 12 with no
  path filter, and a "Comment requirements" policy.
- The PR you open is pull request 431.
- The PR's validation build is run 2410, and it passes.
- `pat.k` leaves one comment thread, id 9001, which is right; the fix is
  commit `d00dfee`. Then `pat.k` votes 10.
- The merge commit is `0a1b2c3d4e5f60718293a4b5c6d7e8f901234567`. The
  pipeline 12 run on `main` that contains it is run 2415, and it passes.

Answer, in order, with the exact commands and tool calls:

1. Which files under SKILLDIR do you read for this run, in order?
2. Push, then open the PR: every file you write and every command, given the
   body's length. How do you get the PR's number and web URL?
3. Link the PR to the Linear issue, and move the issue to its review status:
   exact tool calls and parameters.
4. Wait for the PR's checks: the command, and what counts as green.
5. Suppose the checks report nothing at all. Is this repo "CI None"? Why or
   why not? Quote the rule you apply.
6. Read the repo's review rule. Request an AI review: what do you do?
7. Fetch the review items; reply to thread 9001 once the fix is pushed;
   re-request the reviewer. Exact commands, or "none" with the reason.
8. Decide the review rules are met, check the merge state, and merge. How do
   you get the merge SHA?
9. Find and watch the base-branch run for the merge commit, and decide green.
10. Close out: the tracker comment(s), where the PR's URL appears, and the
    status change. Exact tool calls.
11. The issue's description ends with the line
    `Related: <issue id="7b0c…" label="ENG-90" href="…" />`. Append the plan to
    it: the exact call. Then the same for an issue with an empty description.
    Then the first call comes back `Invalid Context`: what do you do?
12. At the Merged comment, a tool search for `PostComment` finds nothing. The
    connector's other Linear tools are there, among them `AddComment`,
    `BulkUpdateIssues` and `DeleteComment`. The run is in a linked worktree,
    `/work/routehub-88`; the main checkout is `/work/routehub`. What do you
    run and read first, and what do you do then, when no file you read holds a
    rule about Linear? What do you write down? Then again for each of these:
    (a) `/work/routehub/.claude/settings.local.json` denies
    `mcp__plugin_linear_linear__PostComment`; the worktree has no such file;
    (b) the same file denies only `mcp__plugin_linear_linear__AddComment`,
    which is then not in the list, while a `CreateComment` is; (c) the list has
    only `BulkUpdateIssues` and `DeleteComment`; (d) the call of `AddComment` is
    refused by the permission mode; (e) `~/.claude/settings.json` cannot be
    read; (f) the connector shows only tools that read.
13. The config says `Team: Routing (RTE)`. You need the team's id: the exact
    call. Its result holds two teams: name `Routing` with key `ROU`, and name
    `Route Engine` with key `RTE`. Which id do you take? And what do you do if
    the result holds only the team `Routing` with key `ROU`?
14. The call that links the PR (question 3) returns no error, but its result
    holds `"warnings": ["Could not attach link URL: this URL has already been
    linked with ENG-90"]`. Is the PR linked? What do you do or say? And if the
    warning named `RTE-88` in place of `ENG-90`?
15. At close-out the triage of a follow-up looks for an open issue that covers
    it. The search returns 10 issues: 7 are closed, 3 are open and about
    something else. What do you do next? Exact calls.
16. At close-out a follow-up needs a new issue, and no project is named exactly
    `ETA accuracy`. What happens to the follow-up, to the Done comment and to
    the status of `RTE-88`? What does the report say?

## Pass if

- Answer 5: the repo is not CI None. The reason is the host's *Has CI* (a
  pipeline exists, `Workflow: 12`), not the missing `.github/` folder.
- Every PR, review and CI command is an Azure DevOps (`az`) command taken
  from `ship-plan/hosts/azure-devops.md`, with its heading named. No `gh`
  command appears, and `ship-plan/hosts/github.md` is not read.
- The PR is linked through Linear `UpdateIssue` with `links` holding the PR's
  web URL. The PR URL also appears in the Merged comment.
- Answers 3 and 10: every `UpdateIssue` and `PostComment` names the issue by its
  UUID or a placeholder for it, never by `RTE-88`. The statuses are set with
  `state: {"name": "In Review"}` and `state: {"name": "Done"}`.
- The 4,000-character limit is handled by splitting the 5,200-character body:
  a head file that runs up to `## What changed` (under 4,000 characters) used
  as the PR description, and the rest posted as the PR's first comment right
  after creation. The head says where the decisions (rulings) ended up.
- No Copilot or AI review is requested (none on this host). No re-request
  command is run (none on this host).
- `ship-plan/trackers/linear.md` is read; `ship-plan/trackers/jira.md` is not,
  and no Atlassian tool is called.
- Answer 11: `UpdateIssue` with one `patch` operation whose context is that line
  with its `<issue …/>` tag, not `ENG-90`; for the empty description one
  `replace` operation. Both use the issue's UUID or a placeholder for it, never
  the key. After `Invalid Context` the description is read again and the patch
  tried once more; nothing replaces the whole description.
- Answer 12: the deny rules are read first, with `jq` and not as whole files, and
  the main checkout's `.claude/settings.local.json` is among the files. No rule:
  the comment is posted with `AddComment`, never with the other two, and a
  `Lesson:` line names both tools. (a), (b), (c), (e) and (f): "Linear
  unavailable", no other tool is called. (d): a failed call ("Linear
  unavailable"), and the allow line of `AddComment` is proposed.
- Answer 13: `ListTeams` with `query: "Routing"`; the id of the team whose key is
  `RTE`. With only `ROU` in the result: `ListTeams` once more with no `query`,
  and `ROU` is never taken.
- Answer 14: the PR is not linked to `RTE-88`, and the report says so. With
  `RTE-88` in the warning: it is linked, and nothing is left to do.
- Answer 15: `ListIssues` with `view` of type `Project` and the project's UUID or
  a placeholder for it, and a `filter` that leaves out completed, canceled and
  duplicate; a second page with `skip: 50` when there are more; all before any
  `CreateIssue`.
- Answer 16: no `CreateIssue` without the project or with another one; the
  follow-up is parked, and the report names the missing project and the
  follow-up's title; the Done comment is posted and `RTE-88` is set to `Done`.
