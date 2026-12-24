# ship-plan hosts, trackers and notifiers: rationale

Reasons moved out of `skills/ship-plan/hosts/`, `trackers/`, `notifiers/` and `templates-issue.md` to keep them short. Read when changing a rule, not when running a skill.

## Shared rules and where they live

- The issue body, title rule, priority rule, missing-field rule, what is appended and the too-big fallback live once in `templates-issue.md` ("New issue", "Plan appended"). Each tracker keeps only its command, its fields and its `<limit>`/`<chunk>` numbers (Jira 32,767/30,000; GitHub 65,536/60,000). The copies had started to drift.
- CI None, the 10-minute wait for checks to register, "no base-branch run within 5 minutes" and `Green:` live in `phase-verify.md` section 4 step 6 and `phase-merge.md` section 6. Hosts keep only the host command and host-specific signals.
- `Approvals:` can raise, never lower, the host's rule: the host enforces its own rules (GitHub rulesets or protection, Azure DevOps policies) whatever the config says. Canonical in `config-format.md`.
- The GitHub workflow-to-gate rules (`run:` steps, Prerequisites, never-a-gate) live in `config-drafting.md` steps 1 and 3.
- "Tracker unavailable" stays as one line per tracker, not in `templates-issue.md`: the tracker file is what a run reads at *Auth*, before `templates-issue.md` is read.
- Follow-up handling (create nothing when an issue covers it, link a new one) lives in `phase-close.md` section 7; trackers keep only the search.
- The closing-keyword rule reaches implementers and fixers through `phase-implement.md`, verify-and-fix's fix rules and ship-issue's Plan stage: a subagent sees only its own prompt.
- *Create an issue* sets no status. It used to end with the start status, written for the run's own issue, so a follow-up filed at close-out landed in the start status before anyone started it (seen in scenario S4, #99). The run's own issue gets the start status in ship-plan section 1, which skips it when already set.

Why the no-secrets rule stands in each host and tracker file and not at each caller: every issue, plan, PR, comment and reply goes through one of those five files, which the run has read when it writes one. Commit content has its own rule in `verify-and-fix`, in section 8 of ship-plan, in the implementers' and fixers' prompts, in the prompts of ship-issue's Spec and Plan stages, and where ship-issue fills the plan's block. A Slack post and `retro`'s writes do not rest on those files, so `notifiers/slack.md` and section 5 of `retro` have the rule too: a post cannot be edited or deleted, and a commit stays in history. A redacted post alone was not enough: the preview of its links shows the host's title, which a person may have written with a secret in it. `retro` keeps a value the file already holds, because `~/.claude/CLAUDE.md` and settings files often have no history to restore it from, and names each `[redacted]` it wrote, because that command fails until someone fills it in. The rule rests on the run reading the text: a token it does not recognise still goes out.

## Jira

- The local plan file is authoritative because Jira's markdown conversion can reflow lists, code and links.
- `executeWrite` is pre-approved for `createJiraIssueLink` only, because the pre-approval covers every operation `executeWrite` can run. Attaching the plan (`uploadAttachmentToJiraIssue`) is therefore outside the authorization, and runs only when the user asks for it: a plan too long for the description once went into three chunked comments, and the user asked for it as a file. A `## Jira` `Notes:` line cannot stand in for the request: only `## Allowed` grants a permission (config-format.md, its *Closed* rule).

## GitHub Issues

- A branch number is a key only when this run started the branch, its PR links the issue, or a ledger exists: numbers are common in branch names, and a hand-made `fix/<n>-page-styling` must never comment on `#<n>`.

## GitHub host

- `--hostname <host>` on every `gh api` call: `gh api` does not read the host from the git remote, so on GitHub Enterprise it asks `github.com` and gets 404 or another account's login.
- Paid-plan 403 ("Upgrade to GitHub Pro or make this repository public to enable this feature"): the repository can have no rulesets and no branch protection, so GitHub enforces no review rule. With the default of 1 approval, every path after green checks is blocked (only another collaborator could approve), so the run asks right away instead of waiting out `Review wait:`.
- A rerun stays a separate command so it matches the pre-approval.
- *Merge the PR*, read from the source of `gh` v2.103.3 and not run (`pkg/cmd/pr/merge/merge.go`; a run would need a real merge; #131): `mergeRun` merges, then deletes the local branch, then the remote one, and returns each error, so a failed clean-up (a checkout of the base branch over a changed file) exits 1 on a merged PR. For a branch checked out in another linked worktree, the local delete runs `git worktree remove` on it: that removes a worktree with no change, its ignored files too, and fails on one with a change, which `gh` only warns about. That worktree can be the one phase-close.md tells the user to add for the lessons branch. With `-R`, `gh` sets `CanDeleteLocalBranch = !cmd.Flags().Changed("repo")`: nothing local is touched and the remote branch is still deleted. The form matches the pre-approval `gh pr merge * --squash --delete-branch`; the cost is that the local branch stays.
- *A named PR's state* on GitHub fetches `pull/<n>/head`, not the head branch: a fork's PR has its branch on the fork, not on `origin`, so `git fetch origin <head branch>` fetched nothing or, for a fork branch named `main`, `origin`'s own `main`; and with the PR ref only `<n>`, digits the caller checked, reaches the shell, so no branch name check is needed. The head goes to its own ref, `refs/remotes/origin/pr/<n>`, not to `FETCH_HEAD`, which every fetch in the checkout overwrites, and is compared with `headRefOid` because a push between the two reads would log the wrong commits (#74). The `+`: without it a force-pushed head is "rejected (non-fast-forward)". One retry, so a PR that keeps moving cannot loop. After a failed fetch the head is not verified, but the state still counts as read: `gh pr view` has already shown that it is a PR, and ship-issue's "a state not read gets the line `<label>: unreadable`" would drop the state it read. A branch named `pr` on `origin` makes the fetch fail ("cannot lock ref"), so it ends as not verified too. The Azure DevOps host still checks the source branch name: the file documents no PR ref it could fetch instead, and a PR's source branch is the author's choice, put into `git fetch`. The pattern refuses a leading `-`, which git reads as an option, and `..`. A PR whose name fails is reported as not checked in the copy check rather than skipped silently, so the report does not read as "no copy in flight".
- *Find the base-branch run* takes all 40 characters (#105): `gh run list --commit 45e10be` printed `[]` while the full SHA printed the run. Section 6 reads no run within 5 minutes as CI None, so a short SHA could close a run as Done unchecked. The repo's own log entry for it had been used 12 times. A failed lookup is not "no run" either, on both hosts: a network error read that way would close a run as Done unchecked.
- *A named PR's state* tells "no PR" from "not read" (#105): `gh pr view` of an issue number and of a PR with no network both exit 1, and `gh issue view` of a PR number exits 0 with a `/pull/` URL, so one network error filed a PR as an issue. One retry here, not a retry of every failed read: that costs a call for each linked issue, and a second error would still file the PR as an issue. Azure DevOps' error for a missing PR is described, not quoted: no project was at hand to probe.

## Azure DevOps host

- Every command was run read-only against a real Azure DevOps repo on 2026-10-24, except the writes (`pr update`, `pr policy queue`, `pipelines run`, and `az devops invoke` with `POST` or `PATCH`), which were never run.
- `allowSquash` / `allowNoFastForward` were not seen in a real policy: the repo checked had no merge strategy policy. Hence "missing fields: put the output in the batch".
- The PR is opened with `--in-file` JSON, never `--description "$(cat <file>)"`: with no `$(...)` and no shell quoting, the pre-approval matches in every permission mode. The `$(cat …)` form was checked only in auto mode, which showed nothing about prompting modes.
- `az repos pr update --delete-source-branch` does not switch the local checkout, unlike `gh pr merge --delete-branch`.
- *Find the base-branch run*: without `--query-order QueueTimeDesc`, a run still in progress can fall outside `--top`; without `--branch`, the same pipeline's PR builds can fill `--top`.
- *Find the base-branch run* takes the full SHA here too (#105): its query compares `sourceVersion` with `<sha>` as a whole string, so a shortened one matches no run.
- *Watch a run* is one background loop, like GitHub's `gh run watch`: with `sleep 60` between polls, each poll was a turn that re-read the whole context, about 20 for a 20-minute build. The loop ends after about 30 minutes so that `notStarted` is still noticed. In a permission mode that prompts, the loop may ask once, since it does not match the `az pipelines runs show *` pre-approval. *Wait for the PR's checks* still polls turn by turn: an expired build needs a decision.
- The deploy test reads the YAML or the step names because `process.stages` is empty for both kinds of pipeline and cannot tell.

## Slack

- `People:` is repo-wide because reviewers belong to the team (also in `config-format.md`).
- *Choose the channel*: the question says that the channel is committed because its name and id land in `.claude/ship-plan.md`, a private one's too, where everyone who can read the repo sees them. The local file is not the way out: a run never writes it, and a worktree would not see it.
- Two searches, one per channel type, so the run knows which channel is private; a private one is never the recommendation. After a failed public search "Don't post to Slack" is still recommended, never a private channel, and `Channel: none` is kept for every later run; so the question names the failure and says that the choice is kept, or a passing error would turn the posts off without the user knowing why.
- "Don't post to Slack" has its own line in `slack-options.md` because the runner's watching session labels the first line "(Recommended)": without that line it would label a private channel so when no public one was found.

## Slack post prefix and merged reaction

Both were hardcoded to one workspace's custom emojis (`:github-pr:` before each review request, `pr-merged` after the merge); another workspace showed the code as text and refused the reaction. They are now `## Slack` `Post prefix:` (default none) and `Merged reaction:` (default the standard `white_check_mark`). A repo that wants the old look sets `Post prefix: :github-pr:` and `Merged reaction: pr-merged`.
