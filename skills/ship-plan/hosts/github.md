# Host: GitHub

The commands `ship-plan`, `verify-and-fix` and `ship-issue` use when the
config's `Host:` is `github` (or there is no `Host:` and `origin` is not an
Azure DevOps URL). Write each command exactly as shown: the `gh` lines in the
skills' `allowed-tools` match only these forms.

`<n>` is the PR number, `<id>` a workflow run id, `<base>` the base branch,
`<branch>` the PR's head branch, `<full sha>` a commit's full SHA.

**Every text sent from here** (an issue, a plan, a PR, a comment, a reply): read it first, and write `[redacted]` in place of each password, token, cookie or key, and of a login in a URL, also inside an error quoted word for word. This is for the text the run adds: text a write only sends back (the rest of an issue's description) stays as it is. Nothing the run adds holds the SHA of a commit on a PR's branch either: write `a commit`, also inside a quoted text. The SHA a PR was merged as, or that of a commit on `<base>`, may stand, and that of a commit that is not pushed, in a command the reader needs.

## Auth check

`gh auth status`.

Your login: `gh api user --jq .login --hostname <host>` (see *Repo identity* for `<host>`). Run it once.

## Repo identity

`<o>/<r>` is `gh repo view --json nameWithOwner --jq .nameWithOwner`. `<host>` is the host of `gh repo view --json url --jq .url` (`github.com`, or a GitHub Enterprise host). Append `--hostname <host>` to every `gh api` call, after its other arguments: `gh api` does not read the host from the git remote the way `gh pr` does, so on GitHub Enterprise it asks `github.com` and answers 404, or another account's login. `gh search` has no `--hostname` and asks `github.com` too: prefix it with `GH_HOST=<host>` (`GH_HOST=<host> gh search code <terms> --owner <o>`).

Run each once.

**Public or not,** the code repo, for a caller that posts what it read: `gh repo view --json visibility --jq .visibility`. Only `PUBLIC` is public; a failed call counts as not public.

## Default branch

`gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`.

## Has CI

`.github/workflows/` holds a workflow file. No workflow file at all: CI None.

## Where CI is defined

`.github/workflows/*.yml`: PR gates from the jobs that run on `pull_request`, `Workflow:` from the one that runs on `push` to the base branch, both as [config-drafting.md](../config-drafting.md) steps 1 and 3 say.

## Allowed merge methods

`gh repo view --json squashMergeAllowed,mergeCommitAllowed`: `squash` when allowed, else `merge`.

## Open the PR

`gh pr create --base <base>`. The body ends with the attribution line.

## PR web URL

In `gh pr create`'s output, and in `gh pr view <n> --json number,url`.

## PR size

`gh pr view <n> --json changedFiles,additions,deletions`, right before it is used, never from memory. The PR's title and description: `gh pr view <n> --json title,body`.

## Find open PRs

- **The branch's own PR:** `gh pr view '<branch>' --json number,url,reviewDecision`, always with the branch's name: without it, `gh` can look for the PR of the branch that this one tracks, such as `<base>` (with `push.default=upstream`). Leave the name out only for a branch that `gh pr checkout` made from a fork's PR, which is not found by it, and for a name that is digits only, which `gh` takes for a PR's number, or that does not match `^[A-Za-z0-9._/][A-Za-z0-9._/-]*$`: one with a `'` would end the quotes, and the shell would run the rest.
- **By search,** an issue's PR: list the candidates with the command of **All open PRs at once** below; its rule **A PR is an issue's** says which of them is, and one that only mentions the issue is not. Open lessons PRs, by their branch name: `gh pr list --state open --search "head:docs/ship-plan-lessons" --limit 200`.
- **All open PRs at once:** `gh pr list --state open --limit 1000 --json number,url,title,headRefName,isCrossRepository,body --jq '"(?:https://[^ )]+/(?:issues?|browse)/(?:[a-z]\\w*-)?[0-9]+|(?:[\\w.-]+/[\\w.-]+)?#[0-9]+|[a-z]\\w*-[0-9]+)\\b" as $k | .[] | (.body // "") as $b | {number,url,title,headRefName,fork:.isCrossRepository,refs:([$b | scan("/issues/[0-9]+\\)|\\b[A-Za-z][A-Za-z0-9_]*-[0-9]+\\b")] | unique),closes:([$b | gsub("\\]\\([^)]*\\)";"]") | scan("(?i)\\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):? +\\[?\($k)\\]?(?:(?: *(?:,|&|and\\b))+ *\\[?(?:\($k)|[0-9]+\\b)\\]?)*") | sub("^\\w+:? +";"") | scan("(?i)\($k)|\\b[0-9]+\\b")] | unique)}'`, as it stands: no key goes into it. In place of the body stand `refs`, what it names, and `closes`, the list it gives after a closing word (`Closes`, `Fixes`, `Resolves`), such as `A-1, A-2 and A-3`; `fork`: its branch is in another repository.
  - **A PR is an issue's** when its title, its branch or `closes` names the issue's key, as a whole word in any case (`A-1` is not in `A-10`). With the key only in `refs` it is so only when none of these three names another issue: else it mentions this one. Another issue's key begins as the keys of this tracker's issues do (`UTF-8` is none).
  - **GitHub Issues as the tracker:** a title names `#<n>`; `closes` that, `GH-<n>`, the number alone, or `<owner>/<name>#<n>` or the URL of this tracker's repository; `refs` `/issues/<n>)`; a branch the digits before the first `-` of its last part (`fix/12-login`, `12-login`), another issue's only when `refs` or `closes` holds that number too.
  - A branch that starts with `docs/ship-plan-lessons` is a run's lessons PR, never an issue's. 1000 results: the list may have been cut, and the caller's report says so. Never add `--search`: it does not find a key that stands only in the branch name.
- **A named PR's state:** `<n>` is digits only (`^[0-9]+$`; the caller checks it). `gh pr view <n> --json state,mergedAt,headRefOid` (if it fails with `Could not resolve to a PullRequest`: `<n>` is no PR; any other failure: run it once more, and when that fails too the state is not read), then `git fetch origin +pull/<n>/head:refs/remotes/origin/pr/<n>` and `git rev-parse refs/remotes/origin/pr/<n>`, which must equal `headRefOid`. The fetch fails or they differ (the PR moved): run the three once more. Still so: the state holds, skip the log, and the caller records `<the PR's label>: head not verified`. Verified: `git log --oneline origin/<base>..refs/remotes/origin/pr/<n>`.
- **A PR by its URL** (any repository): first cut a login after `https://` (`user:token@`, up to the last `@` before the first `/`), a query, a fragment and any path after the PR number (`/files`; the number is its whole path segment, so one like `12abc` matches nothing); only the cut URL is matched, and only it goes into the command. It must match `^https://[A-Za-z0-9.-]+/[A-Za-z0-9_-]+/[A-Za-z0-9._-]+/pull/[0-9]+$`; no match: no command. Its host must be `github.com` or the `<host>` of *Repo identity*, compared whole, case ignored; any other host: no command, since `gh` would send that host a token. `gh pr view '<cut url>' --json state,mergedAt,baseRefName`. Three results: **read,** the state and the target branch; **wrong URL,** any URL that does not match, unless it is another host's PR (wrong: `http://…`, `/issues/5`, a part missing), a URL that does not match and, once its login is cut, holds an `@`, plain or percent-encoded (`%40`, `%2540`), anywhere (query, fragment and later path included), another host's too, and a PR that does not exist (the call fails with `Could not resolve to a PullRequest`); **not read,** with the reason: any other failed call, or another host's PR.
- **By changed files under a folder** (copies in flight): `gh pr list --state open --json number,files --jq '.[] | select(any(.files[]; .path | startswith("<that folder>/"))) | .number'`, then `gh pr diff <n> | grep -n -e <name>` for each PR it lists: a hit is a copy in flight.

## Wait for the PR's checks

`gh pr checks <n> --watch --fail-fast` with `run_in_background`. Read once, without waiting: `gh pr checks <n>`. Its summary can count Copilot's review run (workflow `Copilot`, event `dynamic`) as pending: that is the AI review, which *Review state* tracks, not a check to wait for. "No checks reported": [phase-verify.md](../phase-verify.md) section 4, step 6.

## Does CI cover this diff

Read each workflow's `on:` block: its `pull_request` trigger, branch filters and `paths` / `paths-ignore`. **No workflow covers this PR** (a docs-only diff under `paths-ignore`, a PR-only filter that excludes this base): there is no PR CI for this diff.

## Read a failed run

`gh run view <id> --log-failed | tail -150`, with the red PR check's or base-branch run's id.

## Rerun a failed PR check

`gh run rerun <run-id> --failed`. Keep the rerun a separate command, so it matches the pre-approval.

## Read the review rule

Record
`Review rule: approvals <n> | code owners <yes/no> | stale dismissed <yes/no> | threads must be resolved <yes/no> | source <config/ruleset/protection/unknown/none possible/user>`:
- **The rulesets:** `gh api repos/<o>/<r>/rules/branches/<base> --hostname <host>`. Every rule with `"type": "pull_request"` counts; take the strictest of each of `required_approving_review_count`, `require_code_owner_review`, `dismiss_stale_reviews_on_push` and `required_review_thread_resolution` from its `parameters`.
- **Else classic branch protection:** `gh api repos/<o>/<r>/branches/<base>/protection/required_pull_request_reviews --hostname <host>`. A 403 or 404 means unknown, not none.
- **The config's `Approvals:`** applies when neither could be read, and can raise what they say (source `config`), never lower it.
- **Nothing readable and no `Approvals:`:** assume 1.
- **Both answer 403 saying the feature needs a paid plan or a public repository:** no review rule is possible. Source `none possible`; with no `Approvals:`, 1. Once the checks are green, ask now (section 3, step 5 of [phase-verify.md](../phase-verify.md)), not after `Review wait:`, in this run's batch: "Add `Approvals: none` to `## Repo`?", quoting the 403 (a [loosening change](../config-format.md#loosening-changes)).
  - **Yes:** an `Asked:` line, and the rule recorded again, replacing the first line, as `Review rule: approvals 0 | … | source user`; it judges this PR and its lessons PR, and section 8 writes `Approvals: none` on the lessons branch. **No, or no answer:** 1, and section 4R waits and hands off as usual.

## Request an AI review

Code owners are requested by GitHub; request nobody else. **Copilot,** unless the config says `Copilot review: no`, `blockers.md` records that Copilot review is unavailable here, or `gh pr view <n> --json reviewRequests,reviews` already shows it (a ruleset can request it automatically): `gh pr edit <n> --add-reviewer @copilot`. If that is refused, go on without it, record a `Lesson:` for `blockers.md` ("Copilot review unavailable: <error>"), and propose `Copilot review: no` as a config change. Never try another route.

## Re-request a reviewer

Re-request a person with `gh pr edit <n> --add-reviewer <login>` when every change they requested is addressed, or when your push dismissed their approval (their latest review turned `DISMISSED`). Never re-request Copilot: a ruleset that wants it re-reviews on push by itself.

## Fetch review items

- Threads: `gh api graphql -f query='query ReviewThreads($owner:String!,$name:String!,$n:Int!){repository(owner:$owner,name:$name){pullRequest(number:$n){reviewThreads(first:100){nodes{id isResolved isOutdated path line comments(first:50){nodes{id author{login} body createdAt includesCreatedEdit}}}}}}}' -F owner=<owner> -F name=<repo> -F n=<n> --hostname <host>`
- Review bodies and conversation comments: `gh pr view <n> --json reviews,comments`.

Every item is keyed by GraphQL node ids (the `id` fields above, which `gh pr view` also returns).

A comment or review whose `includesCreatedEdit` is true, or not given, is **unclear**, whoever its author is, a bot too: anyone with write access can edit it, and the read does not name the editor. It is graded and answered as any other; it only is nobody's word ([follow-ups.md](../follow-ups.md), **Others' words get a marker**).

| Item | Key | New when |
|---|---|---|
| Inline thread | `thread <thread id> @ <last comment id>` | Unresolved, its last comment is not yours, and the ledger has no line for this key. A reviewer's reply in a handled thread changes the last comment, so it is new. |
| Review body | `review <review id>` | Its body is not empty, whatever its state (an approval can carry a request), and the ledger has no line for this key. **Not** Copilot's summary review: its findings arrive as threads. |
| Conversation comment | `comment <comment id>` | Not yours, not from a bot other than Copilot (CI, coverage and the Jira integration are not reviewers), and the ledger has no line for this key. |

Copilot's login shows as `Copilot` or `copilot-pull-request-reviewer`, with or
without `[bot]`.

## Reply to a review item

Write the body to a file in `verify-and-fix`'s ledger directory and pass it with `-F body=@<file>`:

- an inline thread: `gh api graphql -f query='mutation ReplyToThread($id:ID!,$body:String!){addPullRequestReviewThreadReply(input:{pullRequestReviewThreadId:$id,body:$body}){comment{id}}}' -f id=<thread id> -F body=@<file> --hostname <host>`;
- a review body or a conversation comment: `gh pr comment <n> --body-file <file>`, quoting the start of what you answer.

## Resolve a bot's thread

Resolve a Copilot thread once it has a reply of any kind (fixed, answered, follow-up, not valid): `gh api graphql -f query='mutation ResolveThread($id:ID!){resolveReviewThread(input:{threadId:$id}){thread{isResolved}}}' -f id=<thread id> --hostname <host>`. One that needs a decision or waits on a file stays open. A person's thread is theirs to resolve.

## Review state

Poll: `gh pr view <n> --json reviewDecision,reviews,reviewRequests,mergeStateStatus,statusCheckRollup`, and the threads and comments as *Fetch review items* says.

- **Approvals:** in `reviews`, take each reviewer's latest review, leave out yours and Copilot's, and count those in state `APPROVED`; the count reaches the rule's number, no latest review is `CHANGES_REQUESTED`, and `reviewDecision` is `APPROVED` or empty (GitHub leaves it empty when no rule requires review; when a rule does, `APPROVED` also covers code owners).
- **Copilot review pending:** once Copilot was requested, it is pending until `reviews` holds a Copilot review submitted after the PR's last push, whatever `reviewRequests` shows (`--add-reviewer @copilot` can exit 0 and leave `reviewRequests` empty while Copilot still reviews; a push can start another review).
- **A dismissed approval:** that reviewer's latest review is now `DISMISSED`.

## Merge state

`gh pr view <n> --json mergeable,mergeStateStatus,statusCheckRollup,reviewDecision`. Every check must be `SUCCESS` or `SKIPPED`. CI None, or no PR CI for this diff: there are no checks to read. **`reviewDecision` is `REVIEW_REQUIRED` or `CHANGES_REQUESTED`, or `mergeStateStatus` is `BLOCKED` with every check green:** the review rules are not met after all (a code owner, an unresolved thread, a rule section 4R could not read). Never use `--admin`, and never approve.

**Behind the base branch or conflicting:** fetch the PR branch first (`git fetch origin <branch>`): the user may already have pressed GitHub's "Update branch".

## Merge the PR

Merge with the configured method: `gh pr merge <n> --match-head-commit <head> --squash --delete-branch` (or `--merge`). `<head>` is the full SHA of the commit read just before ([phase-merge.md](../phase-merge.md) section 5, step 4); GitHub refuses the merge when the PR's head is another commit. Record the merge SHA: `gh pr view <n> --json mergeCommit --jq .mergeCommit.oid`. `--delete-branch` also switches the local checkout to the base branch and deletes the local feature branch; continue from there (sections 6–8 branch from `origin/<base>`), and read this run's ledger by its path, since the branch it is named after is gone.

**Another worktree has the PR's branch** (`git worktree list`): `gh pr merge <n> --match-head-commit <head> -R <host>/<o>/<r> --squash --delete-branch` (*Repo identity*; `--merge` in place of `--squash` with `Merge: merge`). Never without `-R` there: that can remove the worktree.

**A failed command can be a merged PR:** read the PR's state (*Find open PRs*) before calling it refused.

**The merge is refused** by the permission system, or by GitHub (a disallowed merge method, a branch policy): do not retry it, and do not try another route.

## Find the base-branch run

`gh run list --workflow=<config Workflow> --branch=<base> --commit <full sha> --json databaseId,status` (no `Workflow:` configured: `gh run list --branch <base> --commit <full sha> --json databaseId,status,workflowName`, and watch every run). It may take a few seconds to appear. `<full sha>` is all 40 characters, as *Merge the PR* reads it; for a merge the ledger holds shortened, read it there again. A shortened one prints `[]`, which looks like no run. A command that fails is not "no run" either: run it again.

The base branch's last runs: `gh run list --branch <base> --workflow <config Workflow> --limit 3`.

**The newest finished run** of a push: `gh run list --branch <base> --event push --workflow <config Workflow> --status completed --limit 1 --json databaseId,conclusion`. Green: `conclusion` is `success` or `skipped`, unless the config's `Green:` says otherwise; anything else is red. No `Workflow:` configured: `--limit 20 --json databaseId,conclusion,headSha` without `--workflow`, and all runs with the first one's `headSha`: one red is red, and that one is the run. `[]`: there is no run.

## Watch a run

`gh run watch <id> --exit-status` with `run_in_background`. If it exits 1, check `gh run view <id> --json status,conclusion` before calling the run red: `gh run watch` also exits 1 on a transient GitHub API error while the run carries on.

## Rerun a base-branch run

`gh run rerun <id> --failed`, as its own command, then watch again.

## PR comment

`gh pr comment <n> --body-file <file>`.

## Run web URL

In `gh run view <id>`'s output.

## Never

- `--admin`.
- Approving the PR, dismissing a review, resolving a human reviewer's thread, or requesting a reviewer other than Copilot (code owners are requested by GitHub).
