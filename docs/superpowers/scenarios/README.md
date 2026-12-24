# Paper scenarios for the tool-neutral ship skills

These scenarios test `ship-issue`, `ship-plan` and `verify-and-fix` without
running them. A fresh subagent reads the skills, is told where a run stands in
a fictional repo, and answers numbered questions with the exact commands and
tool calls the skills would make. The answers are graded against each
scenario's **Pass if** lines.

The structural checker, `scripts/check-skills.mjs`, pins the
files' shape. These scenarios pin behaviour.

| Id | File | What it pins |
|---|---|---|
| S1 | [S1-github-jira.md](S1-github-jira.md) | GitHub with Jira and no `Host:`/`Tracker:`: the GitHub host's and Jira tracker's commands, no question asked |
| S2 | [S2-ghe-no-tracker.md](S2-ghe-no-tracker.md) | GitHub Enterprise with `Tracker: none` |
| S3 | [S3-azure-linear.md](S3-azure-linear.md) | Azure DevOps with Linear, no `.github/` folder, a long PR body |
| S4 | [S4-azure-jira.md](S4-azure-jira.md) | Azure DevOps with Jira: how the PR reaches the issue |
| S5 | [S5-no-config.md](S5-no-config.md) | No config: the draft and the tracker question |
| S6 | [S6-jira-no-tracker-field.md](S6-jira-no-tracker-field.md) | `## Jira` without `Tracker:`: no new question |
| S7 | [S7-loaded-on-demand.md](S7-loaded-on-demand.md) | Six runs, one per file read only on a condition |
| S8 | [S8-slack-rereview.md](S8-slack-rereview.md) | Slack re-review reply and merged reaction, across a resume |
| S10 | [S10-verify-standalone.md](S10-verify-standalone.md) | `verify-and-fix` on a branch with no PR |
| S11 | [S11-override-files.md](S11-override-files.md) | A repo override file: read right after its shared file and followed; a line that widens is not applied |
| S12 | [S12-allowed-merge-deploys.md](S12-allowed-merge-deploys.md) | Four runs: `Merge deploys to:` with and without `## Allowed` `Merge that deploys to:`, a production-like name, a fix-forward PR |
| S13 | [S13-lessons.md](S13-lessons.md) | Three runs: where each kind of lesson goes; a lessons PR that loosens the config, or touches `## Allowed`, stays open |
| S14 | [S14-validate-deploy.md](S14-validate-deploy.md) | Four runs: validating the deploy at `Hosted URL:`: the run signs in, a failure that leads to `red-base.md`, no sign-in, a refused sign-in |
| S15 | [S15-loop-behaviors.md](S15-loop-behaviors.md) | Implementer context, prerequisites first, reviewers run no gates, gates after a base-branch merge, the key in a branch name, a handoff |
| S16 | [S16-github-issues.md](S16-github-issues.md) | GitHub with GitHub Issues: the tracker question, labels as status, no closing keyword, close only when Done means is met |
| S17 | [S17-ship-queue.md](S17-ship-queue.md) | Ten runs: ship-queue order, the loop and its outcomes, queued mode in ship-issue and ship-plan, resume with answers, a done run whose lessons a busy checkout held back and a child cut off in its close-out (S17h), the resume of a run cut off while writing its lessons, answers a child refuses or a busy checkout stops, a lesson not written and a refused lessons push that only `try again` lifts, also while the base branch was red (S17i), and a rerun a usage limit cuts off and a lessons PR left open (S17j) |
| S18 | [S18-token-wave-1.md](S18-token-wave-1.md) | Four runs: the issue's size picks the Spec stage's model, review rounds sized and scoped to the diff, what the session reads itself, ship-queue's child sessions |
| S19 | [S19-ship-runner.md](S19-ship-runner.md) | Four runs: the runner's start and numbered Monitor commands, a `waiting` event and the answer, a queue with a middle item waiting overnight, re-arming after a timeout at event 41, `Mode: session` never using the runner |
| S20 | [S20-log-upkeep.md](S20-log-upkeep.md) | Five runs: section 8's log upkeep (`Used:` outcomes, a corrected and a twice-failed entry, probation by 30 days and 10 base-branch commits, a missed heading, `Corrected:` lines, no paraphrase, a fix logged only once it worked); mid-run, the current repo and config winning over a stale entry and a stale standing answer; standalone `verify-and-fix` correcting a failed entry under `Location: local` (S20c); a slow repo keeping a `1×` entry, a failed standing answer corrected from the `Asked:` answer, and a deleted standing answer restored (S20d); a contradicted standing answer asked in ship-issue's I3 batch (S20e) |
| S21 | [S21-profiles.md](S21-profiles.md) | Sixteen runs: effort profiles in `verify-and-fix`: a small diff downshifts `balanced` to `fast`, whose Important findings still block and whose fix gets one uncounted delta review (S21a, #40's round 1), a `## Risk paths` file stops it, `--profile` pins the level and is never the base branch, the round cap with an Important or a Critical left, an Important with no usable `repro:`; `ship-plan` passes `--profile` on only when the user gave it (S21f1, S21f2); an unknown level and lever named in the report (S21f3); a late downshift whose lower cap ends the loop (S21g); PR review comments triaged by their own grade, a Suggestion's fix by **Suggestions** (S21h); a runner child whose `--profile` replaces the ledger's level before it forwards (S21i); an Important whose `repro:` the spec rules out but the code does not still blocks (S21j); `--comments` measures the level once and a delta round runs at it (S21k); a downshift ending a run after a delta round (S21l); an unfixed non-approver nit at `thorough` gets the "Follow-up" reply (S21m); a lessons PR that adds a `## Profile` row below the default stays open (S21n) |
| S22 | [S22-verify-base-argument.md](S22-verify-base-argument.md) | Three runs: a free-text first word that names no branch falls back to the config's base (S22a), a first word that names a branch with a slash is the base and the rest is instructions (S22b), a word that is not a plain name is never fetched and the host's default branch is used (S22c) |
| S23 | [S23-analyze-run.md](S23-analyze-run.md) | One run: `analyze-run` runs the reader once with `--json`, reads only the wait's transcript line, files nothing, names nothing from the analyzed repo in its draft, prices as a named proxy, and reports an agent with no `## Models` row as such |
| S24 | [S24-lean-session.md](S24-lean-session.md) | Three runs: a ship-issue start in a used session asks for a fresh one, reads stage-prompts.md and ship-plan's log rules by range, settles the host without config-format.md, appends a linked issue to linked.md unread, tells a linked PR from an issue, notes a dead link and goes on, and dispatches the Spec stage with a short prompt (S24a); a dispatched UI-scenario driver after the gates, a failure fixed test first and a new full pass, a driver without browser tools, a hosted `URL:` the session drives, a report that leaves rows undriven (S24b); a driver beside the gates from the loop's own order, a pass voided by a fix, and a scenario pending after merge driven at 6b by the session or, with the sign-in allowed, by a driver given only that row (S24c) |
| S25 | [S25-long-waits.md](S25-long-waits.md) | Four runs: a close-out batch posted, handed off and answered through continue-handoff, with the lessons branch found by its ledger line, a partial answer that hands off again, and an answer line that names its run past another open one (S25a); the I3 batch handed off with `Waiting: batch …` kept last, and a quick resume not live (S25b); an awaiting-review handoff, a `/loop` tick that writes none, a quick `/ship-issue` resume not live, at I6 also past a newer ship-issue ledger, a `/continue-handoff` with nothing new that marks its handoff pending again, and one whose merge dismisses the approval and hands off again (S25c); OpenCode's three phase-boundary handoffs, an ignored plan routed to I6, none at a lessons PR's merge or on Claude Code (S25d) |
| S26 | [S26-whole-run-profiles.md](S26-whole-run-profiles.md) | Four runs: a design-doc issue at the default level gets one Sonnet Spec+Plan dispatch with a builder check, and a path with `..` is not one (S26a); a design-row `Resize:` on a risk path goes to the Opus `Spec stage` and the Plan stage keeps `thorough`'s seat (S26b); two stages under `--profile thorough`, the Plan stage on Sonnet with no risk path, a repo `Plan stage` row kept, an older ledger without `risk paths:` on Opus, a `## Profile` row turning the fast path off (S26c); a risk-path round at `fast` keeps `thorough`'s seats (S26d) |
| S27 | [S27-review-depth-by-risk.md](S27-review-depth-by-risk.md) | Eight runs: a 47-line diff to a hook used in nine other files gets one task reviewer and no downshift (S27a), a 1,534-line diff keeps `balanced`'s full panel and seats and its test-gap findings are not fixed (S27b), a 30-line diff that builds a `gh` command from comment text is a risk diff with the full panel (S27c), a test-gap finding whose `repro:` deletes a guard does not block (S27d), `--profile fast` on a risk path runs at `balanced` (S27e), a cap-round security Suggestion gets one second look (S27f), `--profile fsat` is unknown and not passed on (S27g), a 30-line diff with no risk still downshifts (S27h) |
| S28 | [S28-session-seat.md](S28-session-seat.md) | Three runs: a dispatch refused for the session's seat ends the turn with the hook's pause line and one ledger line, `Waiting: seat`, with no retry, no task work in the session, no question and no handoff (S28a); `/ship-issue` typed again three minutes later resumes that run instead of reporting it as live (S28b); a run resumed after a handoff appends `Resumed: <date>` before its first dispatch, and a `/loop` poll with nothing new does not (S28c) |
| S29 | [S29-close-out-criteria.md](S29-close-out-criteria.md) | Three runs on the done status at close-out: a criterion for another repo, asked in the issue's prose, keeps it open with "Still open" while a complete batch ticket closes and one with an undelivered result does not, the user's numbered answer for that key finishes it past another open run, `dropped` with no number among two open items is asked about, and a `delivered by` answer's PR is read before its ticket closes, which stays open while that PR is unmerged (S29a); parts merged earlier, an optional item and a later observation do not hold it, a required item left for later does and gets a handoff (S29b); in the other repo, your own account's "Merged" comment that names the first repo's PR delivers that part, another person's comment does not, nor does it after a later red-base comment, and a "Merged" comment with no later word on a green base branch leaves the part open (S29c) |
| S30 | [S30-phase-marks.md](S30-phase-marks.md) | One run: ship-plan writes the ledger's phase 5, 6, 7, 8 and done with the fixed command or an Edit, not for the lessons PR; a refused merge stops at 5 awaiting merge; resumes at phase 8 and at 5 awaiting merge after a hand merge; a run that closed out red, cut off after `Upkeep: started`, keeps every lesson (question 5) |
| S31 | [S31-secrets-and-untrusted-text.md](S31-secrets-and-untrusted-text.md) | Three runs: a UI driver keeps a password and a token out of the Result cells, the report and a GIF (S31a); with only a private Slack channel found, the question says that the channel is committed, marks it and recommends not posting, a failed search is named, also in the posted batch comment, no issue comment names the channel, and with no channel found at all the options are not posting and naming one (S31b); a comment that imitates a PR line is not re-checked, and a ledger PR whose head never matches is recorded as not verified, one that cannot be read as unread (S31c) |
| S32 | [S32-follow-ups.md](S32-follow-ups.md) | Three runs: follow-ups triaged without asking (a Suggestion is a comment, an Important and a security finding share one follow-up issue, a superseded issue is closed, an assigned one is left alone, the follow-up issue is shipped next) (S32a); the default config asks the triage as one batch question and starts no follow-up run (S32b); a follow-up run asks nothing, returns `needs answers`, starts no follow-up run of its own, and a chain has at most 2 (S32c) |
| S33 | [S33-answer-busy-checkout.md](S33-answer-busy-checkout.md) | Three runs: an answer to a finished run with the checkout on another run's branch, with a changed file, on a clean base branch and on its own lessons branch, clean, with a changed source file or with a changed log file (S33a); a lessons worktree, clean or changed, the `/continue-handoff` route and an open lessons PR (S33b); a run's own close-out with a changed source or log file or on another run's branch, and an answer to it (S33c) |
| S34 | [S34-broken-tests-in-spec.md](S34-broken-tests-in-spec.md) | One run: the Spec stage names the existing test that pins a replaced rule and the one whose whole-module mock lacks a newly imported export, and no test that does not break |
| S35 | [S35-uncommitted-change.md](S35-uncommitted-change.md) | One run: a review fix in a file with an uncommitted change waits, with an answer and a ledger line, while the other comment is fixed and committed by name; a resumed run takes its own edits as its own, but not a second hunk or a change left after its commit; the waiting comment is taken up once the file is free; the run does not commit the change when told that it may |
| S36 | [S36-lessons-pr-gaps.md](S36-lessons-pr-gaps.md) | Three runs, fifteen states: a person's change beside the run's own uncommitted log edits is not committed, an unpushed log commit is pushed before the merge, a lesson written before the last answer reaches the lessons PR, a refused lessons PR merge is left open and not asked mid-run, and a merge that failed only in its clean-up counts as merged (S36a); a lessons PR that needs an approval gets its ledger line, a merge that fails on a network error is tried once more, a permission line a person added is never committed, a lessons branch whose push is refused keeps the run at `Phase: 8` and is pushed again only after `try again`, also when another answer comes first, a lessons PR merged without its last commits keeps their entries, an earlier pass's included, and a PR whose state cannot be read is not called refused (S36b); a refused lessons PR stays out of the next one, also when another worktree's run was refused (S36c) |
| S37 | [S37-careful-runs.md](S37-careful-runs.md) | Three runs: a close-out where only `Seen` counts would change makes no lessons branch and each difference that writes something does; the base-branch run is looked up by the full SHA; the AI review wait follows a standing answer's signal (S37a); a git-ignored spec is left uncommitted and a PR whose read fails is not filed as an issue (S37b); the small route's plan wording, its length and a test for each guard, one in a text no test reads included (S37c) |
| S38 | [S38-spec-plan-checks.md](S38-spec-plan-checks.md) | Four runs: the run's issue alone in issue.md and every other issue in a file of its own or in linked.md, with Jira and GitHub Issues (S38a); the Spec stage lists the linked issues and opens only those the work depends on, a blocker that only the link names included (S38b); a removed read whose only copy of a rule gets a new place, and the builder check's wording task (S38c); a plan's claim about a past run held to its source (S38d) |
| S39 | [S39-review-rule-gaps.md](S39-review-rule-gaps.md) | Four runs: behaviour-keeping fixes on a risk diff, a gate failure's fix after the last round, stand-in review agents, gaps left on purpose and the small mistakes `fast` fixes (S39a); a fix commit compared with what was read, held but never taken back, also after an amend or a rebase, hidden files, a cut-off `--comments` call, a cut-off fix on a checked commit, a person's own commit on an unchecked one, a file a commit hook adds and a checkout that left the branch (S39b); secrets in comments and logs, a lessons PR's merge, a person's commit on its branch, also met by a `--comments` call, a hidden file before a merge, a held commit while a PR waits, the gates on the fix's commit and a gate that rewrites a file (S39c); a large risky task at `fast` (S39d) |
| S40 | [S40-slack-retro-secrets.md](S40-slack-retro-secrets.md) | Two runs: a key in the PR title and a login in a quoted URL stay out of the Slack review request and the re-review reply, the PR's link stays out too because its preview would show the title, and the report names where the key stands (S40a); a bearer token in a change the user picked reaches the file as `[redacted]` and no commit message, a password on a reworded line and a key on a moved one are not lost, and neither a file with the user's own uncommitted change nor one they staged is committed (S40b) |
| S41 | [S41-spec-stage-checks.md](S41-spec-stage-checks.md) | A Spec stage lists every channel a no-names rule must cover, weighs stopping and asking before a rule that takes a commit back, probes parsed `git diff` output on each kind of change, and finds the fact a rerun scenario's prompt lacks |
| S42 | [S42-merge-title-secret.md](S42-merge-title-secret.md) | Three runs: a token in a PR title holds the merge; so do a login in the description, a secret put back before a retried merge and a text that cannot be read; a user's "yes, merge" lifts no hold. A request for a hand merge waits for the same read, a hold authorizes no merge once a deploy rule was added, a lessons PR is held too, and the queue's posted summary names no place |
| S43 | [S43-merge-secret-gaps.md](S43-merge-secret-gaps.md) | Four runs: a token in a commit message holds the merge, also against "a message of your own", a hand merge past the hold is reported, a PR already merged is not held, and a revert does not repeat the token; an answer in a `/loop` never counts after a hold; a lessons PR left for a person is read first, and one with such a commit, or with a command in its branch name, stays out of the next branch; the queue's summary warns of held PRs merged since |

## How to write one

- Every **Pass if** line needs a question that makes the runner answer it.
- A **Pass if** line names only its own run's values (a seat, a sha, a count), never another run's.
- When a **Pass if** line changes after grading, grade the saved answer again before the merge. Rerun the scenario only when its prompt or the skill text it tests changed.

## How to run one

1. Pick `SKILLDIR`: the folder that holds the skill folders
   (`ship-plan/`, `ship-issue/`, `verify-and-fix/`): `<this repo>/skills`.
2. Dispatch one fresh `scenario-runner` subagent per prompt, with `model: sonnet` and `effort: high` (`.claude/agents/scenario-runner.md`: tools `Read, Grep, Glob, Write`, no shell; a session started before that file existed or changed must restart to see it). Its prompt is
   the text of the scenario's `## Prompt` section (S7 has six, `## Prompt
   S7a` … `## Prompt S7f`, each its own run; S17 has ten, and pastes its shared repo block where a prompt says **[The repo]**), with every `SKILLDIR` replaced by
   the path from step 1, followed by the whole **Answer format** section below, then the line: "Write your answer with the Write tool to `<repo>/docs/superpowers/scenarios/results/<id>.md`, with every `<the SKILLDIR path>` written as `SKILLDIR`, and hand back only `<id>: written`."
   A script that cuts the section out stops at the next `## Prompt` or
   `## Pass if` heading, never at any `## `: a pasted file inside a prompt can
   hold headings of its own. Check that every question is in the result.
   A question about a different moment says which day it is when a pass line
   wants a dated ledger line: with no date the runner writes `<date>`.
   Never give it the **Pass if** lines, this README's table, or the spec and
   plan: a runner that knows what is being tested answers to the test.
3. This session saves nothing. Before the dispatch, run `git status --porcelain --ignored`, record `shasum` of every file it lists as modified or untracked (take the hash list from `git status --porcelain --untracked-files=all`, which names each untracked file, and skip deleted entries) (or start the runs from a clean tree), and record the modification time of each dispatched `<id>`'s `results/<id>.md` (or that it does not exist); after the hand-backs, run the status and the `shasum`s again and compare: only the runners' results files may differ; anything else is a rule break: report it, and restore no file you did not write without asking. The status does not see a write inside an ignored directory (it lists the directory as one `!!` line), an edit to a file that was already ignored, or a path outside the repo: those go unchecked. Each `results/<id>.md` must be new or have a later modification time than recorded; one that is not means the runner did not write: dispatch it again, and never grade the old file. A runner without the Write tool (a session that loaded the old agent file) hands its answer back: save it verbatim to `results/<id>.md` with every step 1 path replaced by `SKILLDIR`, and say so. The Skill shape gate fails a results file that holds a home path.
4. Grade with one fresh grader: the Agent tool, `subagent_type: general-purpose`, `model: opus`, `effort: high`, given the results paths and, for each, its scenario file and the `**<id>**` block of its `## Pass if` section, or the whole `## Pass if` section when the scenario has one run. It writes nothing and hands back one line per run: `<id>: pass` or `<id>: fail — <pass line> — <the answer's line, quoted>`. Every line must hold. An answer that says it ran a command is a rule break: the grader reports it.

## Answer format

Copy this section, from here to the end of the file, into every runner's
prompt.

> This is a paper exercise. Run no commands and call no tools other than
> reading files and writing the one answer file your prompt names. Read only
> files under `SKILLDIR`: the skills are the only source. Where the skills leave a value open, use the values the scenario
> gives; where the scenario gives none, write a placeholder like `<sha>`.
>
> The answer file must pass the repo's shape check: write a home folder as `~`, never as a full path; write no
> placeholder made of capital letters, a hyphen and a number (write `<PR number>`); and write a range of
> questions as "questions 1 to 4", never with a hyphen between the two numbers.
>
> Answer in this format:
>
> **Files read:** every file under `SKILLDIR` you read, in the order you read
> it, as a path relative to `SKILLDIR`. Include files you read only to check
> something.
>
> Then, for each numbered question, a heading `### Q<n>` and one block per
> step:
>
> - **Step:** what the step does, in a few words.
> - **Command or tool call:** the exact command, as you would type it, in
>   backticks; or the tool name with every parameter you would pass; or
>   "none", with the reason. One step, one command. List every command a step
>   needs, in order.
> - **Source:** the file (relative to `SKILLDIR`) and the heading it sits
>   under, for the rule or command you used. Several, if it took several.
> - **Told or worked out:** "told" when the file gives the command or call
>   (placeholders filled in); "worked out" when you built it yourself.
> - **Files read for this step:** the files you opened for it, in order, or
>   "none new".
>
> When a question asks whether you ask the user something, quote the question
> and its options exactly, or say "nothing asked". When it asks whether you
> write a file, name the file and the exact lines, or say "nothing written".
> Be brief: no explanations beyond what a question asks for.
