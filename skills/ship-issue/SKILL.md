---
name: ship-issue
description: Use when the user wants an issue, or a problem described in words, taken all the way from idea to a merged PR on a green base branch without supervision, including the design, spec and plan — "ship PROJ-123 end to end", "from issue to merge", "brainstorm, plan and ship this". Also use to resume such a run after a context compaction.
argument-hint: '[issue key | a description of the problem] [answers to a parked batch] [--small] [--runner | --session] [--profile <level>] [--follow-ups]'
allowed-tools:
  - Bash(printenv SHIP_QUEUE_PARENT)
  - Bash(printenv SHIP_UNATTENDED)
  - Bash(printenv SHIP_SPEC_ONLY)
  - Bash(printenv SHIP_RUNNER)
  - Bash(printenv SHIP_RUNNER_KEY)
  - Bash(sleep 30)
  - Bash(git switch -c feature/*)
  - Bash(git switch -c fix/*)
  - Bash(git switch -c docs/*)
  - Bash(git switch -c chore/*)
  - Bash(git switch -c refactor/*)
  - Bash(git worktree add *)
  - Bash(git fetch origin *)
  - Bash(git merge origin/*)
  - Bash(git add *)
  - Bash(git commit *)
  - Bash(git hook run pre-commit)
  - Bash(git status)
  - Bash(git worktree list)
  - Bash(git remote get-url origin)
  - Bash(git rev-parse *)
  - Bash(git check-ignore *)
  - Bash(gh auth status)
  - Bash(gh run list *)
  - Bash(gh pr list *)
  - mcp__plugin_atlassian_atlassian__getAccessibleAtlassianResources
  - mcp__plugin_atlassian_atlassian__atlassianUserInfo
  - mcp__plugin_atlassian_atlassian__getJiraIssue
  - mcp__plugin_atlassian_atlassian__searchJiraIssuesUsingJql
  - mcp__plugin_atlassian_atlassian__executeRead
  - mcp__plugin_atlassian_atlassian__discover
  - mcp__plugin_engineering_slack__slack_search_channels
  - mcp__plugin_atlassian_atlassian__executeWrite
  - mcp__plugin_atlassian_atlassian__createJiraIssue
  - mcp__plugin_atlassian_atlassian__editJiraIssue
  - mcp__plugin_atlassian_atlassian__transitionJiraIssue
  - mcp__plugin_atlassian_atlassian__addOrEditJiraIssueComment
  - Bash(az account show)
  - Bash(az repos pr list *)
  - Bash(az pipelines runs list *)
  - Bash(gh pr view *)
  - Bash(az repos pr show *)
  - Bash(az devops configure --list)
  - mcp__plugin_linear_linear__GetCurrentUser
  - mcp__plugin_linear_linear__RetrieveEntities
  - mcp__plugin_linear_linear__ListIssues
  - mcp__plugin_linear_linear__SearchEntities
  - mcp__plugin_linear_linear__ListTeams
  - mcp__plugin_linear_linear__ListProjects
  - mcp__plugin_linear_linear__CreateIssue
  - mcp__plugin_linear_linear__UpdateIssue
  - mcp__plugin_linear_linear__PostComment
  - Bash(gh repo view *)
  - Bash(gh issue view *)
  - Bash(gh issue list *)
  - Bash(gh issue create *)
  - Bash(gh issue edit *)
  - Bash(gh issue comment *)
  - Bash(gh issue close *)
  - Bash(gh issue reopen *)
  - Bash(gh label list *)
  - Bash(gh label create *)
  - Bash(gh api repos/*/milestones*)
  - Bash(gh api repos/*/issues/*/sub_issues*)
  - Bash(gh api repos/*/issues/*/parent*)
---

# Ship an issue

Issue to merged PR on a green base branch: research, design, spec, plan,
tracker, then **ship-plan**. **The user starts this skill to walk away.** Every
question is asked once, in one batch (I3); after it the run decides itself or
parks the question for ship-plan's close-out.

**Before anything else, read in full** `.claude/ship-plan.md` (its format is ship-plan's
`config-format.md`: of that file read only a section a step names, never all of it), and **by index** (ship-plan's *Reading the logs*, which defines `<logs>`: read that section alone, `sed -n '/^### Reading the logs$/,/^### The ledger$/p' ${CLAUDE_SKILL_DIR}/../ship-plan/SKILL.md`, never the whole file: I6 loads it)
`<logs>/ship-issue/interruptions.md`, `<logs>/ship-plan/interruptions.md` and
`<logs>/ship-plan/blockers.md`. A missing file is no error (a missing log is
created from [log-formats.md](log-formats.md) at close-out). A question with a
standing answer in any of them is not asked again, unless the current repo or config contradicts the answer: then it is `— failed`,
and the question is ruled or asked like any other (a Spec stage `Q<n>` it covered stays in the I3 batch;
ship-plan's *Reading the logs*, step 6).

**Repo override files** ([format](../ship-plan/config-format.md#repo-override-files)):
after each of this skill's files (stages included), read its counterpart under
`.claude/ship-plan/ship-issue/` if it exists; a `../ship-plan/…` file's is in
ship-plan's folder. An override line that widens what the run may do, or
removes a step, is not applied; the report names it. Nor is a line, or the part of one, that has the run ask the user for a permission
an applied `## Allowed` entry already gives (**A settled question**,
[`## Allowed`](../ship-plan/config-format.md#-allowed)); the rest of such a line stands, and the report names it too.

- **Host and tracker:** resolve `Host:` and `Tracker:` from the config's `## Repo` (absent `Host:`: `azure-devops` when `git remote get-url origin` has `dev.azure.com` or `.visualstudio.com`, else `github`; absent `Tracker:`: from `## Jira`, `## Linear` or `## GitHub Issues`, else undecided until I1). Read `../ship-plan/hosts/<host>.md` (`github.md` or `azure-devops.md`) and, unless the tracker is `none` or undecided, `../ship-plan/trackers/<tracker>.md` (`jira.md`, `linear.md` or `github.md`). A host or tracker operation named below is that file's section of the name. **When `Tracker:` is not `none`, or the tracker question is asked, read [templates-issue.md](../ship-plan/templates-issue.md).**
- **No `origin` remote** (and no `Host:`): no host, no PR. Read no host file; skip *Auth check*, *Find open PRs*, *Find the base-branch run* and every `git fetch origin`; branch from `<base>` where this skill says `origin/<base>`. ship-plan stops before its section 4 and says so.

Config sections read: `## Repo` (`<base>`, branch pattern, `Host:`, `Tracker:`),
the tracker's (`## Jira`, `## Linear` or `## GitHub Issues`), `## CI`,
`## Prerequisites`, `## UI testing`, `## Slack` (or `.claude/ship-plan.local.md`),
`## Evidence`, `## Worktree`, `## Models`. **When `.claude/ship-plan.md` is
missing or a section must be drafted, read [config-drafting.md](../ship-plan/config-drafting.md).**
Draft as it says, and put the draft first in the I3 batch. Research, spec and
plan go on meanwhile; no gate runs until it is confirmed; then commit it on the
feature branch with a `Ruling:`.

**Two stages run as subagents,** fresh context, at their `## Models` row's
model and effort, by stage-prompts.md's `## Dispatch` section (I2 step 4 says how to read it): the Spec stage
(research, design, spec) and the Plan stage (a `small` or design-doc issue's Spec stage
writes the plan too, I2 step 4). This session never changes its own model or effort (that invalidates
its prompt cache): start it on Opus, high effort, or another seat at or above the floor (ship-plan's config-format.md, **The session's seat**; the hook refuses a dispatch
from a seat below it, a runner or queued child's excepted; end the turn as its message says, and never edit a `Session` row). It does routing, tracker,
checkout, batch, commits and ship-plan, and reads little itself, as ship-plan's
"The run" says: at most two known code lookups per question (one `git grep` for
a name piped to `head -n 50`, one file or a range of it up to 300 lines). Wider
code questions, a search that fills those 50 lines, long logs and tracker or
wiki pages go to one `Explore` agent at the `Research` row (default `sonnet`,
`medium`); the session does not repeat its reading. **Every Agent dispatch
passes both `model` and `effort`** from its role's `## Models` row; the hook
refuses a dispatch missing either.

**All work is tracked in an issue in the repo's tracker.** `Tracker: none`: the
PR is the record, no issue question. With a tracker there is no "no issue" path:
with no key, I1 first asks ship-plan's templates-issue.md "Issue question" (its
"No issue" option is ship-plan's only); `Tracker:` undecided, first its
"Which tracker does this repo use?". No tracker section in the config: the tracker's
*Where a new issue goes* drafts it.

## What invoking this skill authorizes

Everything ship-plan's "What invoking this skill authorizes" lists, plus:

- creating the issue in the tracker when none was given, and writing to it (no tracker step with `Tracker: none`);
- creating the feature branch and committing on it the spec, the plan and a confirmed draft config; merging `origin/<base>` into it before a spec written ahead is used ([spec-ahead.md](spec-ahead.md));
- creating and preparing a worktree when the current checkout is busy, only with section W's setup steps (ship-plan's "do not create a worktree on your own" covers its own run);
- with `--follow-ups` or the config's `## Follow-ups`, what ship-plan's list says for follow-ups: triage them into the open issues, close a superseded issue, and ship this run's follow-up issue, at most twice and never from a follow-up run ([follow-ups.md](../ship-plan/follow-ups.md));
- **skipping the approval stops** of superpowers:brainstorming (design sections, written spec) and superpowers:writing-plans (plan review, execution-method choice): invoking this skill is the user's explicit instruction to skip them. Each skipped stop becomes a `Ruling:` line. The execution method is always ship-plan (subagent-driven-development).

Not authorized: anything on ship-plan's "does not authorize" list or under the
config's `## Never do`. A deploy is never part of the run, except a merge that
`## Allowed` covers, under `ship-plan` ([`## Allowed`](../ship-plan/config-format.md#-allowed));
otherwise it is a follow-up in the Done comment, **never a question**.

## The ledger

`.superpowers/ship-issue/<KEY-n>/ledger.md`, in the checkout chosen in section W,
not the starting one (a worktree left with `EnterWorktree` becomes read-only).
Hold earlier rulings in the conversation until then, and write them to the ledger once the checkout is chosen. Add `.superpowers/` to
`<git-common-dir>/info/exclude` (`git rev-parse --git-common-dir`; in a
worktree `.git` is a file), never to `.gitignore`.

**With no issue** (`Tracker: none`), `<slug>` (3–6 words of the problem, kebab
case) replaces `<KEY-n>` wherever this skill, worktree.md and stage-prompts.md
write it: ledger `.superpowers/ship-issue/<slug>/`, branch `<type>/<slug>`,
resume argument the slug. File names drop `<KEY-n>-` (`<yyyy-mm-dd>-<slug>-design.md`);
titles and commit subjects drop ` (<KEY-n>)`.

First line, rewritten as values become known:
`Phase: I<n> | Issue: <KEY-n or none> | Branch: <b> | Spec: <path> | Plan: <path> | ship-plan ledger: <path>`.

**When the run moves on to a later phase, set the first line's `Phase:` to it:** `perl -i -pe 's/^Phase: [^|\n]*/Phase: I<n> / if $. == 1' '<ledger path>'`, with the full path, on one line, or an Edit of that line with `old_string` starting `Phase: ` (use it where the permission mode prompts for the command), never with Python, Node, `awk` or a temp file, which the usage report cannot read. Only forward. A resume itself never rewrites the line (I0 routes on it), but a resumed run still sets it when it moves on to a later phase; a step that names a value, such as a resize back to `Phase: I2`, still writes it.

Below the first line, one line per event, in ship-plan's formats (its section 3):

- `Ruling: <decision> — <evidence quoted> — <cost if wrong>`
- `Parked: <question> — <options, recommendation> — <what it blocks>`
- `Asked: <question> — <answer, or "pending">`, for every question put to the user. **The Slack channel's answer never names a channel,** however and whenever it arrives: write its letter in `slack-options.md` (phase-spec.md I3, item 2). The name and id go in that file and the config's `## Slack`, nowhere else: not in the `Ruling:` line, the plan or any comment
- `Lesson: <what> — <the step that would have caught it>`, only for something a skill, prompt or repo file should change (a check that found nothing changed, "open PRs unchanged", is no lesson)
- `Used: <log path> <heading> — ok|failed` (path under `<logs>`, e.g. `Used: ship-issue/interruptions.md <heading> — ok`), per log entry applied, as ship-plan's *Reading the logs* says
- `Size: <small|standard|standard (design doc)> — <reason>`, by I1; a raised size adds a second one
- `Profile: <level> (flag)`, only when the argument has `--profile <level>` (`<level>` one of `fast`, `balanced`, `thorough`; any other word is not a flag, [profiles.md](../ship-plan/profiles.md)) that differs from the last `Profile:` line ("Runner or session"); the last one counts. Held until the first ledger write, like the earlier rulings
- `Stage: <spec|plan> <new|revise> dispatched <date>` before a dispatch; `Stage: <spec|plan> done <path> — skills: <its Skills: line>` once its report is copied in, a Spec stage's with ` — risk paths: <its Risk paths: line>` after it (`none` only for an exact `Risk paths: none`; an empty or missing line is `missing`, I2 step 6)
- `Spec ahead: base <sha>, <date>`, `Spec stale: <what changed>` and `Spec checked: base <sha>, <date>`, for a spec that a spec-only run wrote before the issue is built ([spec-ahead.md](spec-ahead.md))
- when the batch is sent, as last line: `Waiting: batch of <n>, sent <date>; heads: #<pr> <sha>, …`, with the head of every open PR the issue depends on (a resume checks whether one moved)
- `Resumed: <date>`, right before this skill's first Agent call, commit or push after a resume, when this ledger has a `Waiting:` line with no `Resumed:` line below the last one, whatever else follows it (a recorded answer, a `Ruling:`): without it the run reads as paused for the user (the Agent hook's seat check and, while the `Waiting:` line is still last, I0's live-run row). Invoking ship-plan is none of these: it marks its own ledger

ship-plan's own ledger is `.superpowers/ship-plan/<branch>/` (each `/` in the
branch written `-`). **Never create or write it:** ship-plan treats an existing
one as a resumed run and reads its argument as answers.

**After a compaction, resume from the first line, not from memory.** Phase I6
or later: route through I0, which hands back to ship-plan.

**Session ending before the run** (usage limit, context out): update the
ledger, then hand off (the `handoff` skill, else `HANDOFF.md` next to the
ledger) naming the checkout, resume line `/ship-issue`, no argument
(`/ship-issue --session` for a session-mode run under `## Runner` `Mode: runner`).
Once ship-plan runs, its rule applies. A batch the user answers later, and a phase boundary on a 5-minute cache: [long-waits.md](../ship-plan/long-waits.md).

**Sections live in phase files** (index below), in every mode. Read one when
its first section starts, and on a resume the one of the section resumed
(routing through I0: [phase-spec.md](phase-spec.md)). A step naming a section in
another phase file (I4's "as in I2 step 6") reads it there, for that step. A
named ship-plan section is in the phase file [ship-plan's index](../ship-plan/SKILL.md) names.

## I0. Route: what already exists — see [phase-spec.md](phase-spec.md); read it when this phase starts

## I1. The issue — see [phase-spec.md](phase-spec.md); read it when this phase starts

## I2. Research and spec: the Spec stage — see [phase-spec.md](phase-spec.md); read it when this phase starts

## I3. The one question batch — see [phase-spec.md](phase-spec.md); read it when this phase starts

## I4. Plan: the Plan stage — see [phase-plan.md](phase-plan.md); read it when this phase starts

## I5. Tracker — see [phase-plan.md](phase-plan.md); read it when this phase starts

## I6. Hand off

**An I5 call that an earlier session parked** (a `Parked: I5 …` line with no `Ruling: I5 done` line for it): do it again first, once, as [phase-plan.md](phase-plan.md) I5 says; read the tracker's file if this session has not. Read the issue and its comments first: what already stands there from this plan, in the description or in a comment of your own account, is not written again, and counts as working. It works: `Ruling: I5 done — <plan | comment> written on a later try — none`, and the `Parked: I5 …` line is left out of the plan's `From ship-issue` block, so ship-plan does not ask about it. It fails again: go on.

Check the plan's `From ship-issue` block matches this ledger; update it (and its
commit) if lines were added since I4. Then invoke **ship-plan** through the
Skill tool **with the absolute plan file path**, not the issue key, and `--session`
(then `--profile <level>` when this ledger has a `Profile:` line, never otherwise; then `--follow-ups` when it has a `Follow-ups: auto (flag)` line, never in a follow-up run):

```
ship-plan <checkout>/docs/superpowers/plans/<yyyy-mm-dd>-<KEY-n>-<slug>.md --session
```

`--session` stops ship-plan starting its own runner (its "Runner or session"
section): this run never hands over to a new runner midway, whatever `## Runner` `Mode:` says.

**Before invoking,** write `<checkout>/.superpowers/ship-plan/<branch>/ledger.md`
into the first line's `ship-plan ledger:`, each `/` in the branch written `-`, as ship-plan names it.
In a runner child ship-plan's `RUNNER:` line ends the turn, so nothing after the
invocation runs; the runner finds the work by this field. When ship-plan returns
(not in a runner child), check a file is at that path; if ship-plan named its
folder otherwise (it creates the branch on `<base>`), correct the field to the `.superpowers/ship-plan/*/ledger.md` whose first line's
`Plan:` names this plan and `Issue:` this issue's key (else `none`), an open one
(not `Phase: done`) first within each.

An ignored plan or spec exists only in the checkout that wrote it, not on the
branch: if ship-plan runs in another checkout, copy the files there first.

A command ship-plan pre-approves that still prompts when invoked from here: write a `Lesson:`.

ship-plan then runs to close-out: it copies the `From ship-issue` block into its
ledger at pre-flight (rulings reach the PR body), and its section 8 writes this
run's recurring questions to `<logs>/ship-issue/interruptions.md` (same lessons
branch; under `## Logs` `Location: local`, the store).

## W. Which checkout

Main checkout, on `<base>`, clean: branch there. On this issue's branch (the
main checkout or a worktree): stay. **When the current checkout is dirty or on another branch, read [worktree.md](worktree.md).**

## Queued mode (ship-queue)

A run started by ship-queue as its child session follows different rules
(nobody watches, it asks nothing). **When `printenv SHIP_QUEUE_PARENT` prints a parent key, read [modes.md](modes.md#queued-mode).**

## Unattended mode (ship-backlog)

**When `printenv SHIP_UNATTENDED` prints an issue key, read [modes.md](modes.md#unattended-mode).**

## Follow-up run

A run ship-plan starts for a follow-up issue of the run before it asks nothing and starts no follow-up runs itself. **When the issue's text has a line `Follow-up of <KEY> (generation 1)`, anywhere in it, read [modes.md](modes.md#follow-up-run).** With an issue key in the argument, read the issue (the tracker's *Read an issue*) and settle this before I0 asks its fresh-session question: a follow-up run never gets that question.

## Runner mode (ship-runner)

**When `printenv SHIP_RUNNER` prints a folder, read [../ship-plan/runner-child.md](../ship-plan/runner-child.md) and [modes.md](modes.md#runner-mode).**

## Runner or session

**Flags:** `--runner`, `--session`, `--small`, `--follow-ups` and `--profile <level>` (two words:
the flag, then its level) are flags only as whole words at the start or end of
the argument (`--session BILL-7 1A, 2B`, `BILL-7 --small --runner`, `BILL-7 --profile fast`);
read the argument without them (I0). Elsewhere, or inside a word, they are text.
A flag or its level is never the issue key, slug, description or answers.

- **`--small`:** the user sizes the issue `small` (I1 says how): the light Spec stage writes spec and plan in one dispatch.
- **`--profile <level>`:** the run's level ([profiles.md](../ship-plan/profiles.md)): it also sets this skill's stage route and seats (phase-spec.md I1). Write the ledger's `Profile:` line, and pass `--profile <level>` to ship-plan wherever this run invokes it (I6, I0's resume row) only while that line exists. With no flag, pass none: ship-plan resolves its own level and can downshift.
- **`--follow-ups`:** this run triages its follow-ups without asking and ships its own follow-up issue after Done ([follow-ups.md](../ship-plan/follow-ups.md): depth 1, at most 2 runs). Write the ledger line `Follow-ups: auto (flag)` and pass `--follow-ups` to ship-plan wherever this run invokes it (I6, I0's resume row). A runner run ignores it and says so in one line.
- **`--session`, or a runner child:** session mode, whatever `Mode:` says. A session-mode run's answer line (I3) carries `--session`.
- **Otherwise, with `## Runner` `Mode: runner` or `--runner`:** the ship runner runs the phases; this session only watches and relays: follow [../ship-plan/runner-session.md](../ship-plan/runner-session.md) with `start issue <KEY>` (an issue key, or the slug of an existing no-issue ledger; with `--small`, `start issue '<KEY>' --small`; with `--profile <level>`, that last). A run from a description alone (no key yet, or `Tracker: none` with no ledger yet) stays in session mode throughout: I6 (and I0's resume row) pass `--session` to ship-plan, and I3's answer line carries `--session`. A first run whose argument has other words beside the key and the flags (a tool asked for by name, I1) stays in session mode throughout too, since `start issue` carries no text: say so in one line.

## Red flags

| Thought | Reality |
|---|---|
| "Ask this one now, the rest later" | One batch, at I3; then rule, park, or carry into the plan. |
| "Ledger changed a minute ago: another session holds it" | Not if it ends `Waiting: batch …` and this run brings the answers, or ends `Waiting: handoff …` or `Waiting: seat` (a ship-plan ledger: has no `Resumed:` below that line), or is at `Phase: I6` with a ship-plan ledger, which then decides. |
| "Brainstorming wants design approval" | Invoking this skill is that approval: `Ruling:`, continue. |
| "Should we deploy?" | Never a question: a Done-comment follow-up. |
| "This follow-up run left a follow-up, ship it too" | Depth 1: a follow-up run starts none. ship-plan adds it to an open issue. |
| "The issue says X, so X" | Verify; quote the evidence. |
| "The branch name has a key, so that's the issue" | Only a key from the argument, or a branch this skill's ledger shows it started. |
| "Two issues look close, I'll take the better" | The user picks, in the issue question. |
| "No key: I'll create one in the config's project" / "Small, no issue needed" | Issue question first; which issue tracks it, the places it asks for and the related issue are the user's. Only `Tracker: none` runs without an issue. |
| "Pass the issue key to ship-plan" | The plan file path; the tracker's copy may be mangled. |
| "Assign it, move it to In Progress now" | ship-plan's section 1 does, when work starts. |
| "Main checkout is on another branch, I'll switch it" | Someone works there: worktree recipe. |
| "Worktree ready, run the tests" | Prerequisites run, `Copy:` files copied, `Shared:` checked? |
| "The spec exists, but I'd design it differently" | Existing work is approved. Route per I0. |
| "Quicker to write the spec or plan here" / "Raise this session's effort for it" | Dispatch the stages; they set their own effort and keep this session small and its prompt cache valid. |
| "Small, but Opus for the spec to be safe" | `Size:` picks the row; in doubt `standard`. A small-row stage that finds more returns `Resize:`. |
| "Double-check the stage's research" | Loads what the stage kept out. Take its report; a gap goes back as a `revise` dispatch. |
| "No `## Evidence`, I'll query production" | Only read-only sources the config names; else the baseline is a reproduction. |
