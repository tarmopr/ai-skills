---
name: verify-and-fix
description: Use when a branch or PR on GitHub, GitHub Enterprise or Azure DevOps must be brought to merge-ready without supervision, or when asked to "verify", "review and fix", "get CI green", "triage the PR comments" or "address the reviewer comments", in a repo configured for ship-plan (.claude/ship-plan.md). Also use to resume such a loop after a context compaction.
argument-hint: '[base branch name, default the config''s Base branch] [--comments] [--runner | --session] [--profile <level>]'
allowed-tools:
  - Bash(printenv SHIP_RUNNER)
  - Bash(printenv SHIP_RUNNER_KEY)
  - Bash(git fetch origin *)
  - Bash(git status *)
  - Bash(git diff *)
  - Bash(git add *)
  - Bash(git commit *)
  - Bash(git push origin feature/*)
  - Bash(git push origin fix/*)
  - Bash(git push origin docs/*)
  - Bash(git push origin chore/*)
  - Bash(git push origin refactor/*)
  - Bash(git merge origin/*)
  - Bash(git rev-parse *)
  - Bash(git log *)
  - Bash(git remote set-head origin --auto)
  - Bash(git remote get-url origin)
  - Bash(mkdir -p .superpowers/*)
  - Bash(gh repo view *)
  - Bash(gh api user --jq .login)
  - Bash(gh api user --jq .login --hostname *)
  - Bash(gh pr view *)
  - Bash(gh pr checks *)
  - Bash(gh pr comment *)
  - Bash(gh pr edit * --add-reviewer *)
  - Bash(gh run view *)
  - Bash(tail *)
  - Bash(gh api graphql -f query='query ReviewThreads*)
  - Bash(gh api graphql -f query='mutation ReplyToThread*)
  - Bash(gh api graphql -f query='mutation ResolveThread*)
  - mcp__plugin_atlassian_atlassian__getJiraIssue
  - mcp__plugin_atlassian_atlassian__addOrEditJiraIssueComment
  - Bash(az repos pr show *)
  - Bash(az repos pr list *)
  - Bash(az repos pr policy list *)
  - Bash(az repos show *)
  - Bash(az pipelines runs show *)
  - Bash(az devops invoke --area build --resource timeline *)
  - Bash(az devops invoke --area build --resource logs *)
  - Bash(az devops invoke --area git --resource pullRequestThreads *)
  - Bash(az devops invoke --area git --resource pullRequestThreadComments *)
  - Bash(az account show)
  - Bash(az devops configure --list)
  - Bash(az repos policy list *)
  - Bash(gh pr list *)
  - Bash(gh pr diff *)
  - mcp__plugin_linear_linear__RetrieveEntities
  - mcp__plugin_linear_linear__PostComment
  - Bash(gh issue view *)
  - Bash(gh issue comment *)
---

# Verify and fix

Run the loop yourself until it is clean: **every gate green, every UI scenario
passing, every PR review comment answered, AND a review round (security
included) after which no finding that blocks the loop is left.** Rounds are not progress
reports; never stop between them to ask whether to go on.

**Before round 1, read the repo's `.claude/ship-plan.md`
in full, by its reading rules (`sed -n '/^## Reading rules$/,/^## Repo override files$/p;/^### .## /p' ${CLAUDE_SKILL_DIR}/../ship-plan/config-format.md`, unless that output is already in this conversation), and `<logs>/ship-plan/blockers.md` by index
([Reading the logs](../ship-plan/SKILL.md#reading-the-logs), which defines `<logs>`).**
The config is the only source of commands. Never read config-format.md whole: when a step needs a section's fields or defaults, read that section alone, such as ``sed -n '/^### `## CI`$/,/^### /p' ${CLAUDE_SKILL_DIR}/../ship-plan/config-format.md``.

## The loop

1. Setup: ledger, config, blockers.md, prerequisites.
2. Gates: run all, read every tail. Any red: fix it, test first, commit, rerun the gates. With `## UI testing` `Beside gates: yes` and a diff that touches its `User-visible paths:` (section 3), write `scenarios.md` and dispatch the UI driver as the round's first gate run starts; after a fix, once its gates pass (section 3, ui-testing.md).
3. All green: UI scenarios, driven in Chrome (already dispatched in step 2, with `Beside gates: yes`). Any failing: go to 6.
4. All pass: a review round, agents and security (round 1 the whole diff; later rounds the fixes, when **Re-review of fixes** calls for one).
5. Fetch new PR review comments (review-comments.md).
6. A finding that blocks (**Blocks the loop**), a failing scenario (a gate failure: its fix starts no review round by itself, section 4), or a comment unanswered: triage, fix each with a failing test, commit the round, back to 2, unless the **Review round cap** ends the loop (section 6). Otherwise: report.

A fix goes back through the gates **and** the review **Re-review of fixes** calls for: fixes cause regressions.

## 1. Setup

- **Host and tracker:** resolve `Host:` and `Tracker:` from the config's `## Repo` (absent `Host:`: `azure-devops` when `git remote get-url origin` has `dev.azure.com` or `.visualstudio.com`, else `github`; absent `Tracker:`: from `## Jira`, `## Linear` or `## GitHub Issues`). Read `../ship-plan/hosts/<host>.md` (`github.md` or `azure-devops.md`). A host operation below is the section of that name in that file; a tracker operation, the section of that name in `../ship-plan/trackers/<tracker>.md` (`jira.md`, `linear.md` or `github.md`), read where referenced.
- **Ledger:** `mkdir -p .superpowers/verify-and-fix/<branch>` (here and below, each `/` in the branch name written as `-`), then `ledger.md` there. Append `.superpowers/` to `.git/info/exclude` if missing; never edit the repo's `.gitignore`. One line per round: gate results, graded findings, each with the agent that raised it, fixes with commits, every `Class:`, `Cases:` and `Ruling:`; run on its own, also the `Used:`, `Lesson:`, `Removed:`, `Corrected:` and `Missed:` lines. After a compaction, trust the ledger and `git log` over memory.
- **Base:** `<base>` is a branch name. The first word of `$ARGUMENTS` that does not start with `--` and is not the word after `--profile` (never `--comments`, `--session`, `--runner` or a `--profile` level) is the base **only when it names a branch**: it holds only letters, digits, `.`, `_`, `-` and `/`, does not start with `-`, and `git fetch origin +refs/heads/<word>:refs/remotes/origin/<word> --quiet` succeeds (it fetches that one branch head, so `HEAD`, a tag or the tail of a path fails, and a single-branch clone still gets the remote-tracking ref). No later word is tried. The other words that are not flags (and not a `--profile` level), whether the first word is the base or not, are the user's instructions for this run, never parsed again. A first word that is not the base leaves `<base>` as the config's `Base branch:`, else the host's *Default branch*. Run `git fetch origin <base> --quiet` first (for a word that is the base, the check above was that fetch); every diff below compares `origin/<base>...HEAD`. If `git rev-parse --verify --quiet origin/HEAD` prints nothing, run `git remote set-head origin --auto` (local metadata only): `security-review` diffs against `origin/HEAD`.
- **Config:**
  - Read `.claude/ship-plan.md` by its reading rules: headings match case-insensitively; one matching no known section is **unknown**: its rows never run, and the report names it.
  - Then this skill's repo override files, `.claude/ship-plan/verify-and-fix/<file>.md`, as each shared file is read ([Repo override files](../ship-plan/config-format.md#repo-override-files)). An override line that widens what the run may do, or removes a step, is not applied; the report names it. Nor is a line, or the part of one, that has the run ask the user for a permission an applied `## Allowed` entry already gives (**A settled question**, [`## Allowed`](../ship-plan/config-format.md#-allowed)); the rest of such a line stands, and the report names it too.
  - **No config:** draft one ([config-drafting.md](../ship-plan/config-drafting.md)) into `.claude/ship-plan.md` (the repo, not a scratch note), top of the question batch, with each gate's source. **Run no gate until the user confirms it;** review meanwhile. Run on its own, leave the draft uncommitted and say so; under `ship-plan`, ship-plan commits it once confirmed.
  - The config is the single gate list. A check that agent instructions or a Makefile name but the config lacks does not run: add it to the config (section 8).
- **Profile:** **read [profiles.md](../ship-plan/profiles.md)** and resolve the level by its *Resolving the level*; write `Profile: <level> (<flag|config|default>), downshift <on|off>` in the ledger. A lever named in bold below takes the value of the level in force, except **Blocks the loop**, which keeps the ledger's `Profile:` level (profiles.md *Downshift*), or the risk floor's when that is higher (profiles.md *Risk*); `## Profile` rows applied.
- **Ask now, in one message, for everything only the user can provide** (hosted sign-ins, secrets the config names, the draft config), then carry on with what does not wait on them.
- **Prerequisites:** run `## Prerequisites` rows in order, awaiting each "Ready when"; background rows with `run_in_background`, stopped with TaskStop when the loop ends.

## 2. Gates

- Run each `## Gates` row whose `Only when changed` globs match `git diff --name-only origin/<base>...HEAD` (no globs: always), with `CI=true` in its environment and output to `.superpowers/verify-and-fix/<branch>/<gate>.log`; read the last 60 lines. Cause not there: an `Explore` agent at the `## Models` `Research` row reads the log and reports at most 30 lines. A code search a fix needs: at most two known lookups per question by this session (one `git grep` for a name piped to `head -n 50`, one file or a range of it up to 300 lines), anything wider, a search that fills those 50 lines included, by one such agent, whose reading this session does not repeat (ship-plan's "This session reads little itself").
- **After a round's fixes,** rerun rows without globs, rows that the last `Gated:` line names as red and rows whose globs match `git diff --name-only <the last gated sha>..HEAD`, by the row's `Fix rounds` command (`{changed}` = those files) when it has one and the round will not push (no open PR; with one, every round pushes, so the full `Command` runs). Other rows keep their last result, shown with that sha in the gate table. A `Fix rounds` result is not the gate's result: before a push and before ending clean, run the full `Command` of each row run only by `Fix rounds` since its last full run, and write `Gated:` for it. After each gate run write `Gated: <HEAD sha> — <the rows run>` in the ledger, with ` — red: <the rows that did not pass>` at its end when there are any (the sha of the commit that holds the fixes, never the commit before it); the newest is the last gated sha. A merge of the base branch reruns every row.
- **A gate that changes files** (a linter with `--fix`, a formatter, a generator) checked a tree the commit does not hold. Compare `git status --porcelain --untracked-files=all` before and after each gate run. For a file printed only after it, whose every hunk (`git diff --no-ext-diff --no-textconv 'HEAD:<file>' '<file>'`; a new file: all of it) that gate's tool made:
  - **One of the branch's files** (`git diff --name-only origin/<base>...HEAD`), or source the tool generates from one: the gate failed, and the rewrite is its fix. Write a `Fixing:` line (`<gate> rewrote it`), commit it as section 5 says and rerun the gates. While a commit is held (section 5), it waits as every other fix.
  - **Any other file, and one the gate rewrites again on that rerun** (a build stamp: write `Stamp: <file> — <gate>` in the ledger; one a `Stamp:` line names is put back in every later run of that gate too): commit nothing. Put a changed file back with `git restore -- '<file>'` (refused: leave it, and say so in the report), leave a new one, and keep the gate's own result. The gate table names the file, and the report proposes a check-only command.

  Any other hunk is a person's (section 5).
- Run commands **exactly as configured**; a variant (extra flag, one-shot form) is a proposed config change, not the gate.
- The row's `Notes` (a precondition, a second run under another setup, a known local-only failure) are part of the gate. The gate table names a note that changes the result; a note never silently turns a fail or skip into a pass.
- Each gate has one result: **pass, fail, skipped, or could not run.** Read the tail for skip counts and each skip's file. `Allowed skips` is a number (any skipped test or suite beyond it: "skipped", never pass; within it: pass, noted in the gate table) or `files: <globs>` (find each skip's file in the log: in a matching file, allowed and noted; in another file or none named, "skipped").
- **Waiting for a background gate, agent or CI watch:** the session is told when it ends; read the result then, never by polling its output file. When nothing else can go on and the turn must not end (a runner child: ending the turn ends the run), wait with one loop checking every 15 seconds up to the timeout (`until <done>; do sleep 15; done`), never a fixed `sleep` over 30 seconds before the first check. A pause a skill or host file names on purpose keeps its length (the review wait, a host's poll interval, red-base.md's waits before a rerun).
- **Timeout:** the row's `Timeout`, else 20 minutes. Run in the background; at the limit stop it: "could not run: <reason>" (e.g. "watch mode, never exits"). Propose a one-shot command as a config change; go on.
- **Could not run** (no prerequisite, timeout, missing tool): continue the other gates and review rounds, but the loop cannot end clean. The report names the gate, why, and what the user must do.
- **No gates configured:** the loop cannot end clean; say so in the question batch.

**CI, read-only.** With an open PR, its checks are a gate too: the host's
*Wait for the PR's checks* (read once, without waiting), then *Read a failed run* for
any red job. A red job is a gate failure: fix it locally, test first; propose
its check as a config gate if missing. Pushing the fix to the PR's branch is
authorized (review-comments.md).

**UI scenarios are a gate too** whenever the diff touches the config's
`User-visible paths:` (section 3).

## 3. UI scenarios

`## UI testing` configured and the diff touches its user-visible paths:
**REQUIRED: read [ui-testing.md](ui-testing.md)** once the gates pass, or before they start when it has `Beside gates: yes`; it says who drives the scenarios. Not configured, or the app unreachable, and a
user can see or trigger the change: the scenarios go in the report's
**Not tested** section. Never ask the user to click through.

## 4. Review round

**Each round's level:** at its start, apply profiles.md *Downshift* (each change of level a `Ruling:`); the round runs that level's levers (**Blocks the loop** excepted, section 1), and so do the PR comments fetched after it (in `--comments` mode, review-comments.md). Check the round's diff for risk at the same time (profiles.md *Risk*).

Launch the reviews in parallel. Pass each agent the `model` and
`effort` of its `## Models` row ([format](../ship-plan/config-format.md#-models))
explicitly:

- round 1's `code-reviewer`: `Final review` (default: **Model defaults**; `thorough`'s on a risk diff (profiles.md *Risk*)); not in `--comments` mode ([review-comments.md](review-comments.md)), and a small diff (the **Round 1 panel** lever's test, at every level) takes `Review round`;
- `comment-analyzer` and `type-design-analyzer`, every round: `Wording review` (default `sonnet`, `high`);
- every other agent, every round: `Review round` (default: **Model defaults**; `thorough`'s on a risk diff (profiles.md *Risk*)).

**The full panel:**

- `pr-review-toolkit:code-reviewer` and `pr-review-toolkit:silent-failure-hunter`;
- when tests changed: `pr-review-toolkit:pr-test-analyzer`. When comments or docs changed: `pr-review-toolkit:comment-analyzer`. When types were added: `pr-review-toolkit:type-design-analyzer`;
- the agents from the config's `## Reviewers by path` whose globs the diff touches;
- the security review (below).

**Round 1:** scope `git diff origin/<base>...HEAD`; the agents of **Round 1 panel**.

**Round 2 and later**, only when **Re-review of fixes** calls for one: scope
`git diff <the last Reviewed: sha>..HEAD` (the fixes since); the agents of
**Round 2+ panel**, or its full panel on `git diff origin/<base>...HEAD` when
it says so. Tell each to read the whole files the delta touches, not only hunks, and give it the previous round's findings and fixes.
A delta review always runs at least `code-reviewer` and the security review,
whatever `## Profile` sets. **A fix of a Critical or security finding** always
gets one, at every level. One that **Re-review of fixes** calls for after the
cap round does not count against the **Review round cap**.

After each round, write `Reviewed: <HEAD sha> — round <n>, <full|delta>, <level>, <the agents>` in the ledger. A delta review the cap does not count (after the cap round, or owed when a downshift's lower cap ends the loop, profiles.md *Downshift*) writes `delta after cap` in place of `round <n>, delta`: it does not count against the cap.

**Security, every round:** dispatch one `general-purpose` agent at the
`Review round` row (the ledger calls it `security-review`), with the round's
scope, the checkout under review, the reviewer rules below and this task: run
the `security-review` skill with the Skill tool from that checkout (the skill
unavailable, or the agent's working directory another repository: do that
review against this checklist instead, marked "self-review"); then check the
checklist below on the scope; end with `Risk: none` or one `Risk: <class> —
<file:line>` line per built-in risk class (profiles.md *Risk*). Never run the
skill in this session. The prompt carries the checklist below and the class
definitions (profiles.md *Risk*, with its path): the agent has not read this
file. The checklist:
  - **Authorization:** every new endpoint, route, handler or RPC checks its caller as its siblings do. Quote the sibling.
  - **Tenancy and ownership:** every new query reading or writing user data is scoped to the caller as existing queries are.
  - **Input:** no query built by string concatenation; no untrusted input in raw HTML, a URL, a file path, a shell command or an object key without validation.
  - **Secrets:** none in code, a committed file, a client bundle, a log line or an error message.
  - **Webhooks:** signature verified before the body is used.
  - **Dependencies:** each new one reviewed (maintainer, adoption, install scripts). The config may add an audit gate.
  - The config's `## Security extras`.
  A finding that exposes data or lets a role do more than it should is Critical, never re-graded down.

**Copied code, every round.** Diff each added file that copies another repo
file (a second service's setup, a test fixture, a helper) against its source: a
CI duplication gate (often a small percentage of new lines)
catches shared blocks no local gate does. A shared block over about 30 lines is Important: extract it as the repo's agent instructions
say, or, when the plan copies on purpose, put it in the question batch with
extraction recommended.

**Then look for other copies of the source** another branch put in the same
place under another name, by two or three names only the source declares (types,
members, configuration keys):

- `git grep -n -e <name> … origin/<base> -- <the folder the copy goes in>`: a hit outside this diff is a copy already on the base branch. Reuse it instead of adding a second, or merge the two in this PR.
- the host's *Find open PRs*, by changed files under that folder: a hit is a copy in flight. Name it in the report with both paths, so whichever PR merges second reuses the other's copy; a PR the host could not check goes in the report with the host's line. Commenting on the other PR is outward-facing: question batch only.

Repeat after each merge of the base branch into this one: a copy from a PR that
merged first arrives there. A second copy is a Suggestion (Important when it
crosses the duplication threshold): fixed here as **Suggestions** says, else a
follow-up named in the report.

Give each reviewer the ledger's `Ruling:` lines, telling it not to raise those settled questions again (but a `Ruling: narrowed` line may be raised, and a `Ruling: slip` line too: nobody has settled either). Nothing else is off limits: a brief calls a gap left on purpose only with the `Ruling:` that accepts it and what it costs a user, both quoted. Without one, reviewers may raise it.

**A new technology nobody was asked about.** What one is, and what settles it: `grep '^\*\*New technology:' <this skill's base directory>/../ship-plan/phase-verify.md`. First copy into this ledger, from `.superpowers/ship-plan/<branch>/ledger.md`, or on a fix-forward or lessons branch the ledger of the run that called this skill (not when `git ls-files` prints that file: the branch brought it), each `Ruling:` line and each answered `Asked:` line about a tool; an answer to a decision that is pending here goes into that line (section 6). `code-reviewer`'s prompt gets that paragraph and these lines, and says, as an exception to the paragraph above: a new technology that the diff brings in is Important, with the line that brings it in as its `repro:`, unless one of these lines shows the user's yes to it. A `Ruling:` of the run's own does not settle it. A yes lets the tool be used, no more: the security review still checks it (**Dependencies**).
Such a finding blocks or not as any other (**Blocks the loop**); one that does not is a follow-up, and the tool stays. The fix of one that blocks does the job with what the repo already uses. When the plan, the spec or a PR comment names the tool, nothing the repo uses can do the job, or this skill runs on its own, take nothing out: ask the user (section 6), unless an answer of theirs refused it already: then it goes.

**Every reviewer's prompt asks for findings only:** one line each (file:line, grade, what, why), at most 25 lines, and no summary of the diff. Whenever **Blocks the loop** takes its `fast` or `balanced` value, it also requires each Important finding to carry `repro:` (one line: the input, request or steps that reach it on the normal path). `pr-test-analyzer`'s prompt, and every reviewer's when it reports a missing test: a missing test is Important only when the behaviour it leaves untested is one a user or caller sees; a test that would only catch a guard or an internal branch being edited away is a Suggestion. Every reviewer's prompt, for added or changed tests: a fixed sleep before an assertion that something changed (closed, appeared, updated) is Important: it races when the gate runs under load. Its `repro:` is the full gate run. The fix replaces the sleep with the test framework's wait for the condition. A fixed wait is right only to show that nothing happens.

**Tell every reviewer, in its prompt: never run a gate or test command in this
working tree, and never edit it** (a second gate run collides with the first). To
prove a test fails, it uses its own scratch worktree, then removes it. **A scratch
worktree or scratch copy lives outside this checkout** (the session's scratch
folder), never under it, `.superpowers/` included: a test gate collects test
files anywhere under the checkout. A gate that failed only on files under such a
copy is not a result: remove the copy once the reviewers have finished, and run
the gate again.

**A reviewer agent unavailable:**
- **The Agent tool is there, the agent type is not** (`pr-review-toolkit` not installed, or a `## Reviewers by path` agent not found): dispatch a `general-purpose` agent in its place, at the same `## Models` row, with the same scope and reviewer rules, and its task in one line: `code-reviewer` bugs and broken repo rules; `silent-failure-hunter` errors swallowed or hidden by a fallback; `pr-test-analyzer` behaviour with no test; `comment-analyzer` comments and docs that are wrong; `type-design-analyzer` types that allow a wrong state; any other agent, at the `Review round` row: the files its row's globs matched, reviewed for what its name says. The ledger keeps the agent's name, with `(general-purpose)` after it, a `Ruling:` says so, and the report names the missing plugin or agent.
- **No Agent tool** (a refusal for the session's seat is not this: end the turn as it says): do its review yourself against the same checklist, marked "self-review" in ledger and report. Only the security review's ends with `Risk:` lines.

**A round is one review round.** Fixing a gate failure does not start one by itself, nor does a gates-only re-review; the **Review round cap** in section 6 counts these. A gate failure's fix (a red CI job's or a failing scenario's too) is in the next round's scope. When no finding starts a next round, **Re-review of fixes** decides about that fix as about any other. A review it calls for is the next round while the cap allows one; at the cap it is one `delta after cap`, not counted, and a later such fix gets its own. What that `delta after cap` finds is handled at `fast` and `balanced` as profiles.md *Round cap* says of the delta review after the cap; at `thorough` a finding that blocks ends the loop `not clean`.

## 4b. PR review comments

**When the branch has an open PR (the host's *Find open PRs*, the branch's own PR) or the run is in `--comments` mode, read [review-comments.md](review-comments.md).**
Otherwise this section does nothing.

## 5. Triage and fix

Grade each finding by what a user would get if it shipped, not by the reviewer's label. A PR review comment is graded the same way, from its words and the code; it needs no `repro:`.

| Grade | Action |
|---|---|
| Critical, Important | One that blocks (**Blocks the loop**; a PR review comment's always does, at every level): fix this round: a reproducing test, watch it fail, then fix. One that does not: list it in the report as a follow-up, grade kept; it is not fixed. Important includes anything a user sees wrongly: raw error text, a refused write that reads as saved, missing or untranslated text, silently dropped data. A test that races the gate (section 4's fixed sleep) stays Important at triage too, at every level: a red gate stops the run; its fix replaces the sleep, with no failing test first. |
| Suggestion | Fix it or list it in the report, as **Suggestions** says. **A PR comment from a non-approver while the PR has approvals:** reply that it is a follow-up ("Follow-up while approved" reply), don't push: a push can dismiss approvals. **Any other PR comment that lever leaves unfixed, not an approver's own request:** reply `Good point. I've noted it as a follow-up<: <KEY-n> comment>.` ("Follow-up" reply); no fix for it. **An approver's own request** is their condition: fix, push, re-request them. One they mark non-blocking ("non-blocking", "nit", "optional") is not: reply "Follow-up while approved", don't push. |
| Question (PR comment) | A request for information: answer, quoting the code. One proposing a change ("why not use the existing helper?") is a Suggestion: make it if it fits, else say why. |
| Not a real issue | A `Ruling:` quoting the code that proves it; without a quote, it is a finding. A PR comment also gets a reply with that quote. |
| Needs the user (PR comment) | A product decision, widened access, money, beyond the spec (section 6), a new technology that the comment asks for (section 4; asked before it is added), or a fix that waits on a person's uncommitted change (below). Reply that it needs the author's decision (for a waiting fix, the "Waits on a file" reply); stop on it as section 6 says. |
| Outside the diff, and just as wrong on `origin/<base>` | List it in the report; do not widen the branch. A PR comment also gets a reply naming it a follow-up. (What this branch made wrong is triaged by the rows above wherever it stands, also in a file that the branch had not changed.) |

A round whose only fixes are behaviour-keeping suggestions (**Behaviour-keeping** in profiles.md: a rename, a comment, dead code), none a security finding, reruns the gates, not a review round, at every level, on a risk diff too. Every other fix gets the gates and the review **Re-review of fixes** calls for.

**Name the class, then sweep for it.** Before the first edit of a round's fixes, the cap round's too, give a class to each review finding and PR comment that you fix because it blocks: the kind of mistake, in words that fit another place ("a time compared in the wrong zone", never "a bug in report.ts"). Read the ledger's earlier `Class:` lines first: the same kind keeps the same words. Then search the whole branch diff (`git diff origin/<base>...HEAD`, in `--comments` mode too) once for other places with any of these classes, by section 2's limit on code searches, and write for each finding, and for each place found, `Class: <the class> — <file>, <the rule or function> — round <n> — <also at <file:line>[, …] | nowhere else | not swept: <why> | found by the sweep>`. A search that failed or was cut off is never `nowhere else`: do it once more, and name what stays `not swept` in the report. Each place found is an agent's finding of its own, graded by the table above, with a `repro:` that you write where **Blocks the loop** needs one, its own `Fixing:` line and commit rules, unless a `Ruling:` settles it. After a cut-off, a finding still to fix that has no `Class:` line gets one first. (A finding's class is not a risk class, profiles.md *Risk*.)

**Fix the whole rule, not the reported case.** Before the first edit of a fix that has a `Class:` line (after a cut-off too, when no `Cases:` line for its rule stands below that line), read all of the function or rule that the line names, and what calls or reads it, by section 2's limit on code searches (a search that fails: as the sweep above). List every case it must handle, from that text and never from the finding alone: each state, each form of input, each combination of its sources. Write `Cases: <file>, <the rule or function> — <case>: <what the fix does>[; <case>: …]` in the ledger; it names every wrong case that you found, one in another file with its `file:line`. **A case that nobody can reach is no wrong case** and stays as it is, with no new code and no test of its own: the `Cases:` line quotes the code that shows it. Nobody means that no caller, input, stored data or direct request reaches it; a check in the client, a type that nothing checks at run time, or a search that failed or was cut off does not show that. In doubt, somebody can reach it. The fix covers every wrong case, whatever its grade, and each case that was wrong is tested as the table above asks of a finding (where no test reads the text, by a question in the repo's written scenarios, if it has any). Only three things hold a wrong case back, and the line then says which, with the case's grade: the table's row **Outside the diff** (a follow-up); **no worse than today** (a follow-up too, and nobody is asked): the case is no worse than on `origin/<base>`, does not expose data or let a role do more than it should, no earlier fix closed it, and either the spec leaves it out on purpose or its fix would widen access or cost money and the spec does not ask for that; section 6, when it is the user's to decide. A wrong case in another file, not held back, is a finding of its own, like a place that the sweep finds. **Right after the `Cases:` line,** before any edit, write the `Class:` line of each such finding and the `Asked:` line (section 6) of each case that is the user's; after a cut-off, those that are missing. Nothing to list (a fixed sleep, a missing text): `one case` in place of the cases. **When the list has no end** (the spellings of a command, another tool's options, a shell's syntax), one more entry is no fix: write `no end: <of what>` as one of the cases, and make at once the kind of fix that a redesign makes, within the same limits (below). `Ruling: redesign` is written only when one of the two cases there holds. **A fix that stops accepting a form of input,** a redesign too, gets `Ruling: narrowed <file> — <the form no longer accepted, never a value from a log or a request> — <cost if wrong>`, unless the issue, the spec, the user or an approver asks for just that: the report tells the user, and reviewers may raise it (section 4). The next review's prompts get the `Cases:` lines, ask which case is missing, and say that a case left as it is may be raised too, unless the last `Ruling:` about it quotes the user's answer that lets it in. A rule of the form "when X, do Y" gets its `Entry points:` line (below) as well: that one lists the ways to reach the rule, this one what the rule must tell apart.

**Redesign instead of one more patch.** Stop patching in either case:

- **The same class again:** a finding that blocks has the class of an earlier finding's `Class:` line for the same rule or function (also when that was renamed or moved since), and the fix of that earlier finding is committed. Earlier is an earlier round, or any earlier call on this branch, so this can hold in round 1 of a `--comments` call. A finding whose own fix waited or was cut off is not its own repeat, nor is a case that waited for the user's answer a repeat of the finding whose `Cases:` line names it: its first fix is an ordinary one. An older ledger without such lines: compare with its earlier findings that were fixed.
- **The same code a third time,** whatever the class: a round from round 3 on has a Critical or Important finding in a file two earlier rounds' fix commits already changed (`git log --format=%s -- <file>` since the run's first `Reviewed:` sha).

Make one fix that removes the class of finding (an existing
library instead of hand-written parsing, a narrower input, a whitelist instead
of a blacklist), and write `Ruling: redesign <file> — <the repeated class of
finding> — <cost if wrong>`. It undoes nothing that the spec or the user settled: a redesign that has to is a product decision (section 6). When the code only tests or supports something the
spec could do more simply (a test helper that parses a deployment file), also
write `Parked: drop or replace <file> — <the simpler way, recommended> — <what
it blocks>` in the ledger, and put it at the top of the report: deleting a test the spec asked for is the
user's call.

Fix rules: the config's `## Fix rules`, plus: never weaken or delete a test to
make it pass; never change an expected value without a separately justified
reason; with `Tracker: github`, never a closing keyword (`Fixes`, `Closes`, `Resolves`…) before an issue reference in a commit message (`../ship-plan/trackers/github.md` *Integration*). No secret goes into a committed file or a commit message: a password, token, cookie or key from a page, a response, a log or an error is written `[redacted]`, and a test uses a made-up value. Commit once per round for the agents' findings, and **once per PR
comment** for review fixes (`fix(review): <what>`), so each fix stands on
its own in the PR. Stage only the files you fixed, by name (never `git add -A`), and
commit with `git commit … -- <the same files>` (a merge excepted), never without
that list; let hooks run (never `--no-verify`). The gates run on the commit, never before it: section 2 picks their
rows and names their sha from `HEAD`. With an open PR, push once the round's gates pass and the review
**Re-review of fixes** calls for has run, then reply (review-comments.md). Before every push to an open PR's branch, do review-comments.md's **Was the branch rewritten?** first: the host can accept a push that puts back what someone took off.
Before every push of a lessons branch (`docs/ship-plan-lessons-…`), run on its own too: section 8's **Push first** reading
([phase-close.md](../ship-plan/phase-close.md)), with the ship-plan ledger whose `Lessons branch:` line names it (none: only commits that a `Checked:` or `Merged:` line names,
and merges that print no change, are the run's). It finds a person's commit: push nothing, reply to nothing that waits for that push,
write `Stopped: <HEAD sha> — <status>` as the last line of this skill's own ledger, not `Done:` (and nothing in ship-plan's), so the next `--comments` call takes up what is left, and end
`not clean: <short sha>[, <short sha>] on the lessons branch is not this run's commit`. Run on its own, the report also gives the user
`git log -p --cc --no-textconv -1 <short sha>` to read each one, `git push origin <lessons branch>` to publish them with the fix, and `/verify-and-fix --comments` to run after it, for the replies.

**A rule of the form "when X, do Y"** (in a skill, a doc or code): before the first edit of its fix, list every entry point that reaches X, found with `git grep` for X's names, not from memory: a first start, a resume, each mode, each caller, an early exit, a failure. Write `Entry points: <the rule> — <each one>: <what the fixed rule does there, and which steps it still does>` in the ledger. The fix covers all of them in one commit, and a delta review gets that line.

**A person's uncommitted change is never committed,** and `-- <file>` takes everything in the file. So before the first edit of each fix (a finding's, a gate's, a scenario's, a comment's), run the check from the repo's root: `git status --porcelain --untracked-files=all -- <every file it will edit or create>`, and for each of them that `HEAD` holds and that is still on disk `git diff --no-ext-diff --no-textconv 'HEAD:<file>' '<file>'` (it also shows a change git was told to hide; only mode lines count as nothing, unless a `Not fixing:` line of that file ends `(its mode)`). What either prints counts as printed. A `'` in a file name is written `'\''` inside the quotes, here and in every command given to the user. A file the fix turns out to need later gets the check before its own first edit. A command of the check that fails, or a file with nothing printed that is in `HEAD` but not on disk, or on disk but not in `HEAD` (git hides or ignores it), counts as a person's change, never as "nothing printed".

- **Nothing printed:** write `Fixing: <HEAD sha> — <the files> — <the finding, or the comment's key>` in the ledger, then edit. A commit's file list holds only files on such a line.
- **A file is printed:** it is this run's own change only when, for the last `Fixing:` line that names it, `git log --format=%h <that sha>..HEAD -- <file>` prints nothing and no later `Not fixing:` line naming it, nor any `Done:` line, stands below. When an `Edited:` line naming it stands below that `Fixing:` line, its id must also still be the one there (taken as the next bullet says); another id: judge it by the next bullet before you write any new line. The run's own by these tests: go on with it, with a `Fixing:` line for the new fix. Otherwise it is a person's.
- **After the last edit of a fix,** read the diff of each of its files and write `Edited: <file> <id>[, <file> <id>]` in the ledger, before its commit: `<id>` is the second id on the `index` line of `git diff --no-ext-diff --no-textconv --full-index 'HEAD:<file>' '<file>'` (a new file: `git diff --no-ext-diff --no-textconv --no-index --full-index /dev/null '<file>'`, whose exit code 1 is normal; a deleted one: the word `deleted`; only `old mode` and `new mode` lines printed: `git rev-parse 'HEAD:<file>'`). A hunk that neither you nor a command you ran (a formatter) made is a person's. After a cut-off or compaction, a file with no `Edited:` line below its last `Fixing:` line is judged hunk by hunk: one that no `Fixing:` line's finding or comment explains is a person's. Any other file is the run's own, whole, when its id is the one on its last `Edited:` line; with another id it holds a person's change.
- **Before the commit,** take the ids again. A file noted `deleted` that is on disk again is a person's. One that changed: when a cut-off or compaction came after its last `Edited:` line, it is always a person's, as the bullet above says; else read that diff again as above, and write a new `Edited:` line when every hunk is the run's.
- **After each commit, before its gates, and again before every push and before ending `clean`** (on a resume, before anything else), check this run's unpushed commits. A `git commit` that failed made no commit: fix what the hook or the error names and commit again (still failing after one root-cause attempt: stop as section 6 says of a fix whose test still fails).
  - **The branch:** `git rev-parse --abbrev-ref HEAD` must print this run's branch, also before the first edit of each fix. It prints another: change nothing there, write `Stopped: <HEAD sha> — <status>` as the last line of this skill's ledger, not `Done:`, and end `not clean: the checkout left <branch>`. The report names each commit of the run that went to the other branch.
  - **An open merge:** `git rev-parse --verify --quiet MERGE_HEAD` must print nothing, also before the first edit of each fix, before every commit (a gate's rewrite too) and before a `git merge`; only the merge that this session is itself resolving, as review-comments.md says, is excepted. It prints a commit: a hook refused that merge, a cut-off left it, or a person began it. Commit, push, finish and abort nothing: write `Stopped: <HEAD sha> — <status>` as the last line of this skill's ledger, not `Done:`, and end `not clean: a merge is still open in the checkout`. The report gives `git merge --abort`, which drops it with every edit made in it, and says that whoever began it can finish it instead: the next call runs the gates on it.
  - **The commits:** `git log --first-parent --no-merges --format=%h <sha>..HEAD --not --remotes=origin`, `<sha>` from the first `Fixing:` line below the ledger's last `Done:` line (no such line: nothing to check). Check each one that no `Checked:` line names and that changes a file which has an `Edited:` line below that `Done:` line, with no `Not fixing:` line naming the file further down: so also one that a hook or a person amended, and one made just before a cut-off. Any other is not one of this skill's: it goes out with the push (on a lessons branch, **Push first** decides).
  - **Its content:** `git log -1 --raw --no-abbrev --no-renames --format= <sha>` prints a line for every file the commit changes: old mode, new mode, old id, new id, status, name. It must name only files of its fixes, each with an id that an `Edited:` line gives that file (one noted `deleted`: status `D`), and a mode that differs only where the fix changed it (a new or deleted file aside). A line that does not fit: read `git log -1 -p --no-textconv --format= <sha> -- '<file>'`; lines a commit hook made are fine only when the hook's output or its formatter explains them. All fit: write `Checked: <short sha>` in the ledger. Anything else, such a `mode change` included, is a person's.
- **A commit that holds a person's change is never pushed and never taken back:** no `git reset`, `git revert`, `git restore --staged` or amend by the run. First write `Held: <sha> — <every file the commit changes>`, with ` — no take-back` at the end when this session's `git commit` did not print that sha or it is no longer `HEAD`. Every fix in it waits, each with its own `Not fixing:` line (below) that names all its files and the file with the person's change (also one that only a hook staged), and ends `uncommitted change in <that file>`; for a mode change the line ends `uncommitted change in <file> (its mode)`. Give the user section 6's commands for a held commit.
- **While a commit is held,** meaning that `git log --full-history --no-merges --format=%h '<sha>^..<branch>' --not --remotes=origin -- <those files>` prints anything, or fails, for a `Held:` line with no `Released: <sha>` line below it (its sha, its files, whatever `Done:` line stands below it; so a commit that was amended, rebased or merged over is still held; a push, a take-back, or a rewrite of the user's own that no longer changes these files ends it), edit nothing, commit nothing and push nothing, and keep every open wait open, whatever the check prints. Every other fix still owed, or committed and not pushed, waits too, whatever its files: its own `Not fixing: <its files> — <the finding, or the comment's key> — uncommitted change in <the held file>` line, and a PR comment gets its "Waits on a file" reply naming that file (a Suggestion's goes by the next bullet). Once the command runs and prints nothing, write `Released: <sha>` before any edit: that hold is over for good, and each wait goes by its own files again. When the user pushed the held commit, run the gates on it and the review **Re-review of fixes** calls for before its waits close.
- **A person's change in any of its files: the whole fix waits.** Edit and commit none of its files, and never stash, restore, move or commit the change. Edits of this fix you already made: edit them back by hand and delete the files you created for it, when they hold only your lines; after a cut-off or compaction, or when you cannot tell them apart, leave them all in the tree. Write `Not fixing: <the files> — <the finding, or the comment's key> — uncommitted change in <file>`, leaving out a file that holds no person's change but still holds another fix of yours. It starts no round; go on with everything else (a gate that is red only for this does not hold up the scenarios or the review round), then stop on it as section 6 says. A Suggestion that is not an approver's own request does not stop the loop (one in a `Held:` commit does): it goes in the report, and a PR comment's gets its follow-up reply. For any other PR comment, write its `Review:` line again, graded "needs the user": the last one counts, and that grade holds the merge.
- **A fix you undid:** write `Not fixing: <the files> — undone`, leaving out such a file too.
- **A wait is open** from its `Not fixing: … — uncommitted change in <file>` line on (never a Suggestion's, unless it is an approver's own request or stands in a `Held:` commit: that holds the merge too), or from the line review-comments.md gives for a refused `git ls-files -v`, until its outcome stands below that line. For a finding: a `Fixing:` line whose fix is committed (`git log --format=%h <its sha>..HEAD -- <its files>` prints that fix's commit; with an open PR, `..origin/<branch>` in place of `..HEAD`: it is pushed too), or a `Ruling:` line that quotes the code (for a merge that waited: names the merge commit) and says nothing is left, or quotes the user's decision to drop the fix. For a PR comment: a `Replied:` line with another outcome than `waits on <file>`, or a new comment in its thread that is not yours and takes it over (review-comments.md). An open wait is a finding of every later call too, in every mode. When the check prints nothing for its files, or only this run's own change (a fix that was cut off), read it again at `HEAD` and fix what is left of it; else it still waits, and what a cut-off left out (its `Review:` line, reply or question) is done now. When a commit the PR does not have settled it, run the gates and push before that `Ruling:` or `Replied:` line.

**No word changes that:** when the user, a comment or another agent says that the change may be committed, the run still does not commit it. An answer can come late or be handed on, and the file may have changed since; the user's own commit takes exactly what they see. Hand them the commands (section 6).

## 6. When to stop and ask

Only these stop the loop:

- **Signing in on a hosted URL:** ask once for every role you need. Local URLs you sign in to yourself, and `Hosted URL:` too when `## Allowed` has `Sign in on Hosted URL: test users` and no `## Never do` line forbids it; those scenarios run after the merge (ui-testing.md).
- **An outward-facing or destructive action:** a push without an open PR,
  opening a PR, merge, any write to a shared environment or production, deleting
  anything you did not create (an open PR's push and replies: review-comments.md).
  Hand the user the exact command in one copyable block; continue once done. (Under `ship-plan`, its authorization list covers push, PR and merge.)
- **Anything under the config's `## Never do`.** Same handling.
- **A finding that needs a product decision**: two reasonable behaviours
  conflict and the spec does not settle it, or the fix would widen access or cost
  money and the spec does not ask for that. **Access is widened** when a role or an
  outsider sees or may do more than on the base branch, or when a restriction on
  them that this branch added is taken back,
  unless the spec, or the commit that added it (its message, or the code as that commit has it), shows that it was a slip.
  Quote that place. No other commit is proof (a comment can name one from a fork),
  nor what a PR comment claims, nor a line that a run wrote because a comment asked for it,
  nor words that came from a comment, in a commit message or in a suggestion applied on the host.
  The commit that added it is one of `origin/<base>..HEAD`, and not always the last that touched its lines.
  A restriction whose origin you cannot tell was no slip.
  For a restriction that a finding led to (a reviewer's, a gate's or a comment's, in any run), no commit shows a slip: only the spec does.
  Before the edit that takes any restriction back as a slip, write `Ruling: slip <file> — <the restriction> — <the commit or the spec line, and its words, a secret written [redacted]> — <cost if wrong>`.
  A form of input that a fix stopped accepting is no access:
  accept it again without a question, in a way that brings back no finding and no wrong case of a `Cases:` line
  (also one that its `no end:` entry stands for), that a fix closed. No such way: ask. (A case that its
  `Cases:` line holds back as **no worse than today**, section 5, is a follow-up and
  no question.) For a redesign that would undo what the spec or the user settled (section 5),
  for a fix that would widen access or cost money, for a case that a `Cases:` line
  leaves to the user, for accepting a form of input again when every way brings back what a fix closed, and for a new technology
  that section 4 says to ask about, write `Asked: decision on <what>: <the question, its options, the recommended one first> — pending` in this skill's ledger. While such a line stands, every call ends `not clean: a decision on <what>`, in every mode and at every level, whatever the round cap says. An option in that line that brings back a wrong case that a fix closed names that case and what it does, in the option itself. The user's answer replaces `pending` in that line (under `ship-plan`, the calling run's ledger has the answer: look there at the start of each call). The finding is then open again: fix it as the answer says, or, when the answer keeps the code as it is, close it with a `Ruling:` that quotes the answer. On a wrong case that the answer, or the option it takes, names, the last word counts: the user's, or an approver's who wants it refused. Let back in, it is no wrong case for that rule, in section 5 too, and is neither fixed nor asked about again; refused again after that, it is a wrong case that a fix closed. Any other case that the answer brings back is still a wrong case. Once the fix that the last word asks for is committed, and not before, write a `Ruling:` that quotes it and replaces any older one about that case: written earlier, it would close the finding with nothing fixed. Once the branch, which held what the line is about, no longer does (a tool that a comment asks for and that was never added is not settled this way, nor is a form of input that stays refused), `— settled: <what shows it>` replaces `— pending` with no answer.
- **A fix whose test still fails** after one root-cause attempt
  (superpowers:systematic-debugging). Report what you tried.
- **A fix that waits on a person's uncommitted change** (section 5), once nothing else is left. While a `Held:` commit (section 5) is still there, it waits whatever the check prints: the ask names this checkout, the branch, the held commit and the files of its `Not fixing:` line. It gives, with `<sha>` the newest commit that section 5's command for the `Held:` line prints, `git log -p --cc --no-textconv <sha> --not --remotes=origin` to read every commit the push would publish, and in a block of its own `git push origin '<sha>:refs/heads/<branch>'`, for when all of that may be published as it is. To take the commit back instead: first `git switch '<branch>'` (a queue or the user may have left it), then in one block `test "$(git rev-parse HEAD)" = "$(git rev-parse <sha>)" && git diff --cached --quiet -- '<file>' … && git reset --soft HEAD~1 && git restore --staged -- '<file>' … || echo 'stopped: HEAD is not <sha>, one of the files is staged, or a command failed'` (the files of the commit that its fixes' `Fixing:` lines name, never one a hook added: what a person had staged there would be lost; the test keeps any other commit from being taken back), then the two usual commands below, and after a commit of their own the same push for that commit (until then the files stay held). No take-back commands when the `Held:` line ends `no take-back` or its sha is not the branch's newest commit: the ask says so, and that the commit is theirs to rewrite or to publish. Otherwise, run the check once more for the files of its `Not fixing:` line: nothing printed, read the finding or comment again at `HEAD` (the person's own commit may have settled it; with an open PR, that commit is pushed once the gates pass), fix what is left and go on with the loop. Else name, in the ask, in both commands and in the status line, every file of its `Not fixing:` line that is still not "nothing printed" (also one that holds only this run's leftover edits; never one the fix has yet to create: both commands fail on it), say which also hold edits of this run (a stash or a commit takes those too), and ask the user to free them, with both commands, each in its own copyable block, each file name in single quotes: `git stash push -u -- <files>`, or `git commit -m '<message>' -- <files>` (a new file after `git add -- <file>`; the run's next push publishes that commit). A tracked file that `git status` does not print needs `git update-index --no-assume-unchanged -- <files>` and then `git update-index --no-skip-worktree -- <files>` before either. When git ignores one of the files, give `git stash push -a -- <files>` in place of both: `-u` and `git add` leave it out. A file that is in `HEAD` but not on disk and that `git status` does not print (a sparse checkout, or a hidden deletion) gets neither command, since the commit would delete it for everyone: give `git update-index --no-skip-worktree -- <file>`, `git update-index --no-assume-unchanged -- <file>` and then `git restore -- <file>`, which puts it back. For a wait that ends `(its mode)`, give `chmod 644 './<file>'` or `chmod 755 './<file>'`, the mode in `HEAD`: where git ignores modes, neither usual command clears it. End `not clean: a fix waits on <file>[, <file>]`, at every level, whatever the round cap says.
- **The cap round still has a finding that blocks** (**Review round cap**). With `thorough` in force in that round, it stops the loop: `not clean`. With `fast` or `balanced` in force, by profiles.md *Round cap*: fix the cap round's blocking findings, test first, and what **Suggestions** lets it fix (never a security finding), then rerun the gates (a fix **Re-review of fixes** calls a review for gets its one uncounted delta review), and end; a Critical left is `not clean`, any other finding left goes in the report as a follow-up and the status is `clean` if the rest of section 7 holds.

A failing gate is not a reason to stop; it is the loop's input.

Waiting on the user is not stopping: do everything that does not depend on the
answer, then end with the report, what is pending at its top.

## 7. Report

**What "clean" means.** Clean: every gate passed, every scenario passed, every PR
review comment has a reply, no decision is pending (section 6), and no finding that blocks is left: the last review
round found none, or its fixes passed the gates and the review **Re-review of
fixes** called for (or, at `fast` and `balanced`, the cap ended the loop as section 6 says). Scenarios that could not run locally (config or environment
could not provide them) and were deferred:
**"clean before merge; N scenarios pending"**, naming them; never call that
clean. A repo with no `## UI testing` section has no scenarios: nothing is deferred, a user-visible change goes under **Not tested**, and the status can be `clean`. Anything else: **"not clean: <reason>"**. The status line uses exactly one of these three forms.

**Last ledger line:** `Done: <HEAD sha> — <status>`, every time this skill
ends (also in `--comments` mode). Not at the stop before a push of a lessons branch, nor when the checkout left the branch or a merge is still open there (section 5), nor when the PR branch moved on the host or a conflict is in the merge rules (review-comments.md): those write `Stopped:`.

**Everything not tested gets its own section at the end of the report**: the
scenarios, what was missing, and whether the user declined to provide it.

**A fix that waits on a file, and edits of this run left uncommitted,** go at the top: the file, the finding or comment, and that the gates ran with those changes in the tree.

Keep it short: the line `Profile: <level> (<source>); rounds <n> of <cap>; <n> findings left as follow-ups` (`<level>` the level in force at the end, after any downshift; `<source>` where the starting level came from: `flag`, `config` or `default`; so `Profile: fast (default)` after a downshift) with the level's `Ruling:` lines, the Follow-ups (each with its grade), the gate table (pass / fail / skipped / not run, with the
reason), the scenario table from `scenarios.md` with the GIF paths, rounds run,
fixes with commits, the PR review items (author, grade, result, reply) when
there is a PR, every `Ruling:`, suggestions listed rather than fixed, blockers
entries added, corrected (the `Corrected:` lines, old line → new line) or removed this run and the `Missed:` lines (under `ship-plan`, their `Lesson:`
lines), every unknown config section, every override line not applied, each
`## Allowed` entry used (such as `Sign in on Hosted URL: test users`), and every
proposed config change.

## 8. Self-improvement

Whenever you get past a blocker (a command that will not run, a hook refusal, a
misbehaving tool, a gate that lies), or learn something a repo file or skill
should say, **record it in the same session, before the report.** **Under
`ship-plan`, edit no file:** record each as a `Lesson:` line in ship-plan's
ledger naming its target file (`ship-plan/blockers.md` for a blocker);
ship-plan's section 8 writes them on its lessons branch at its end, never in the
product PR. **When run on its own, read [lessons.md](lessons.md).**

## Runner mode (ship-runner)

**When `printenv SHIP_RUNNER` prints a folder, read [../ship-plan/runner-child.md](../ship-plan/runner-child.md) and [modes.md](modes.md).**

## Runner or session

`--runner`, `--session` and `--profile <level>` are whole words at the start or
end of the arguments (`--profile` then its level); none, nor the level, is ever the base branch.

- **`--session`, or a runner child:** session mode, whatever `Mode:` says (ship-plan passes `--session`: this loop then runs inside ship-plan's run).
- **Otherwise, with `## Runner` `Mode: runner` or `--runner`:** the ship runner runs the phases and this session only watches and relays. **When the runner runs the phases, read [../ship-plan/runner-session.md](../ship-plan/runner-session.md).** Follow it with `start verify <the checked-out branch>`; when this skill got arguments (every one but `--runner` and `--session`: its base branch or free-text instructions, `--comments`, `--profile <level>`), add `-- <those arguments>`, each single-quoted: the runner passes them to its verify-and-fix child. Free-text instructions that hold a `'`, a `"` or a control character are never forwarded (the runner refuses a `"` and a `'` ends the quoting): run in session mode instead, the text unchanged.

## Red flags

| Thought | Reality |
|---|---|
| "The suite passed" (some skipped) | A skip is a check that did not run. Say so. |
| "The reviewer called it minor" | Re-grade by what the user gets. |
| "Copilot is a bot" | Grade every comment on its merits. |
| "The reviewer is wrong, I'll ignore it" | Reply with quoted evidence. Every comment gets an answer. |
| "I'll resolve their thread so the PR can merge" | Only a bot reviewer's threads, as the host names them. A person resolves their own. |
| "It's approved, one more suggestion won't hurt" | A push can dismiss the approval: reply "follow-up" to a suggestion, unless it is an approver's own request not marked non-blocking: fix that one. |
| "That was fixed last round" | A fix gets the review **Re-review of fixes** calls for; a Critical or security fix always gets one. |
| "I'll note the blocker later" | Write it now. |
| "The unit tests pass, so the flow works" | Drive it in Chrome. |
| "The user can click through it faster" | The run drives it, as ui-testing.md says. |
| "The toast said saved" | Check the network response and reload. A toast over a 403 is a failure. |
| "It's not security-sensitive" | Run the security review anyway. Tenancy leaks look like ordinary queries. |
| "I'll keep looping until it's perfect" | Stop at clean gates with no finding that blocks (**Blocks the loop**), or at the **Review round cap**. |
| "One more patch to the same parser" | The same class again in one rule, or a third round of findings in one file: redesign it (section 5). |
| "The repo obviously uses this tool" | Only configured gates run. Propose it as a config change. |
| "I'll keep the gate list in a scratch note" | Draft `.claude/ship-plan.md`, ask once, run no gate until confirmed. |
| "I'll rerun the gate with a better flag" | Run it as configured; propose the better command. |
| "It's still running, give it longer" | At the timeout, stop it, record "could not run", move on. |
| "The heading is misspelled but I know what it means" | Case-insensitive match only; else an unknown section, not run, named in the report. |
| "The agent instructions list more checks" | The config is the single gate list. Propose the missing check. |
