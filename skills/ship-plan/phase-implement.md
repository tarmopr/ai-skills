# Ship a plan: implement phase

Sections 0, 1, 2 and 2b of [ship-plan](SKILL.md). Everything in SKILL.md applies here.

## 0. Pre-flight

**The ledger's folder** is named after the branch section 1 will use, which is
known once step 5 has settled the issue (or, on a branch already there for this
plan, at once). Until then, keep pre-flight's ledger lines in hand, and write
them, under the first line, as soon as the name is known. A resume (step 2)
reads ledgers that already exist, so it needs none of them.
With no issue, step 10's answer line names the run by that folder name, and
section 1 then creates the branch with exactly the name it was taken from.

**Under `## Logs` `Location: local`,** when the store holds no log, copy the
tracked logs into it now, as [`## Logs`](config-format.md#-logs) says.

**The profile.** Read [profiles.md](profiles.md) and resolve the level once, by
its *Resolving the level*: one ledger line `Profile: <level> (<flag|config|default>), downshift <on|off>`.
On a resume the ledger's `Profile:` line holds (none: resolve it now); a
`--profile <level>` in the resume's argument that differs from it replaces it with a new line. A lever
named in bold in sections 2 and 2b takes the value of the level in force, `## Profile`
rows applied. Implementers are never told the profile.

1. **Config.** **When the config is missing or a section must be drafted, read [config-drafting.md](config-drafting.md).** Draft the config, or the section, as that file says; the draft goes at the top of the batch. Implementation proceeds; `verify-and-fix` runs no gate until the user confirms the draft. An existing config is read by its reading rules: every unknown config section goes at the top of the batch, and a near-miss of `Never do`, `Fix rules` or `Security extras` is applied anyway and flagged.
2. **Resume or start.** List `.superpowers/ship-plan/*/ledger.md` in every checkout that `git worktree list` prints, not only the current one. An open run in another checkout is worked on from the checkout that holds its branch (`git -C <path>`, `gh … -R <host>/<owner>/<repo>`), never by switching the current checkout to that branch. A ledger whose first line is not `Phase: done` is an open run. If the argument (read without a `--runner`, `--session`, `--follow-ups` or `--profile <level>` flag at its start or end, SKILL.md's "Runner or session") is not a plan path or an issue key that starts a new run, and an open run exists, this is a resumed run and the argument (if any) is answers, for the run that *An answer names its run* below picks: apply them to the parked questions, record each (never a `/loop` prompt's answer to a merge of a PR with a `Merge held:` line or a `Reopened:` line, or with a `Merge refused:` line: [awaiting-merge.md](awaiting-merge.md); nor a `/loop` prompt's answer about a closed fix-forward or revert PR: [red-base.md](red-base.md); nor the part of an answer that tells the run to commit a change a fix waits on: section 4R, step 3; nor an answer about a moved PR branch that does not count: [moved-branch.md](moved-branch.md)), switch to that ledger's branch (its `Branch:` line; with none, the head branch of the PR its first line names) if the checkout is on the base branch and clean (otherwise put it in the batch, except for an answer to a failed amend with the checkout on that revert branch, [red-base.md](red-base.md); and if its PR is already merged, the branch is gone: stay on the base branch; a clean checkout on the branch of the ledger's last `Fix branch:` line stays there, with no question), and continue from its first line. **The checkout is on that ledger's own `Lessons branch:`** (a close-out stopped or was cut off there): no question about the branch. At `Phase: 7` or `8`, stay there and go on: section 8 handles its edits. At an earlier phase, do section 8's **Edits found on a resume** ([phase-close.md](phase-close.md)) first; when `git status --porcelain` then prints nothing, go on as from a clean checkout on the base branch (the code PR merged: `git switch <base>`, in a linked worktree `git switch --detach origin/<base>`). What is left goes in the batch, as above. Several open runs, and no argument that picks one: ask which one. **An answer names its run.** An argument that starts `<run>:` (SKILL.md's answer line; also the key of a `Tickets:` issue whose done status is withheld) is for that run's ledger, whatever other runs are open, and touches no other: the ledger, open or done, whose pending `Asked:` lines it answers, or for `<item> <dropped | delivered by <PR URL> | check again>` (also with no `<item>`) whose withheld done status it answers (a pasted PR URL goes into no ledger line before [open-items.md](open-items.md) has cut it). More than one fits: ask which. None has anything to answer: an open run of that name is resumed with the text as its argument; with no open one, say so and stop. **Nothing after the colon** (flags aside) is no answer: the open run of that name is resumed as with no argument, and nobody is asked which run; with no open one, a `Phase: done` ledger of that name with an unfinished follow-up chain (the second exception below) is resumed for that. With neither, say so and stop; when a `Phase: done` ledger of that name still waits for answers, first settle what section 7, step 6 settles by an `## Allowed` line, applied like answers (below); then name each question still pending, and each open item of a withheld done status, with its answer line. **Answers that name no run** go to the only ledger, open or done, that has a pending `Asked:` line they fit, or, only for the `<item> <dropped | …>` form, a withheld done status; several: ask which, giving each one's `/ship-plan <run>:` form; none: the open run, as above. **Answers to pending `Asked:` lines of a ledger that has a `Lessons branch:` line, or is at `Phase: 8` or `Phase: done`** (not under `## Logs` `Location: local`, where section 8 makes no branch) need section 8's free-checkout check ([phase-close.md](phase-close.md)) first, unless its lessons PR is merged or closed: with a `Lessons PR:` line (below the last `Lessons: new pass`, if there is one), read that PR's state first (the host's *Find open PRs*, a named PR's state). Where `git worktree list` shows the lessons branch in another worktree (section 8 works there), that worktree must instead exist and hold no uncommitted change this run did not make. When the check fails, either way, record and apply none of them, and end with section 8's report for that case. When it passes, or is not needed, and the ledger is `Phase: done` (under `Location: local` too), set the first line to `Phase: 8` before recording the first answer: a run cut off from here on is open again, so `/ship-plan`, the queue or the runner finishes it. **A run that is done is never resumed, and its plan is never shipped again**: step 3 skips any plan named in a `Phase: done` ledger. One exception, for answers only: a `Phase: done` ledger whose batch is unanswered (an `Asked: … — pending` line), or whose done status is withheld (a key's latest `done status` line is `Ruling: done status withheld`), takes an argument that is answers. Several such ledgers that the argument does not tell apart: ask which one. Apply the answers to its parked items as section 7, step 6 and section 8 say (run the **Not tested** scenarios once the user has signed in, merge a lessons PR the batch asked about, run section 7, step 1's criteria check again for an answer about an open item), then end again as done, `Phase: done` written again, also when a question stays pending (not when section 8 left its work undone: section 7, step 5). It never re-runs the plan. **A second exception, for an unfinished follow-up chain:** a `Phase: done` ledger with a `Follow-up: … — ships next as <KEY>` line and no `Follow-up run: <KEY> started` line, or a `started` line with no `Follow-up result:` after it, is resumed with no argument, or with its `<run>:` alone, for that alone: read [follow-ups.md](follow-ups.md) and do its *A chain resumed in a fresh session*.
3. **Resolve the plan.** A path; or an issue key (the tracker's *Read an issue*: the issue description may be the plan; with the tracker unavailable there is no plan, so park it and ask now). No argument and no open run: stop with "Nothing to resume. Name the plan to ship." Never pick a plan on your own. **A plan written by `ship-issue`** has a `From ship-issue` block in its close-out notes: copy its `Ruling:`, `Parked:`, `Asked:`, `Lesson:` and `Used:` lines into the ledger now, so they reach the PR body, the questions and section 8.
4. **Check tools and auth, in parallel:** the host's *Auth check*; the tracker's *Auth*, unless the tracker is `none`; `git fetch origin <base> --quiet`, then `git status --porcelain`. A dirty working tree that is not yours goes in the batch; never stash or discard it. **The tracker unavailable** (not connected, or the call fails), now or later in the run: as the tracker's *Auth* says, park it with the exact error, continue with no issue (the PR body carries the plan), and say so in the report. Never retry it through another route.
5. **The issue.**
   - **`Tracker:` undecided** (no `Tracker:`, no `## Jira`, no `## Linear`, no `## GitHub Issues`): ask "Which tracker does this repo use?" ([templates-issue.md](templates-issue.md)) **now, and wait for the answer**, before the issue question. Write it as `Tracker: <jira, linear, github or none>` in the config's `## Repo`, with the tracker's section drafted from the issue question (the tracker's *Where a new issue goes*), as the feature branch's first commit once section 1 has created it (with `## Slack` when step 6 asked too). A drafted config gets it inside the draft instead. Then read `trackers/<tracker>.md`, unless the answer is `none`.
   - **`Tracker: none`:** there is no issue. The run takes the no-issue path (section 1).
   - **Otherwise take the key,** stopping at the first hit: the argument; the plan's header, "Source:" line or `From ship-issue` block; the current branch name, if this run started that branch (the tracker's *Issue keys*). No key: ask the "Issue question" ([templates-issue.md](templates-issue.md)) **now, and wait for the answer** before anything that depends on it (the branch name does). It offers "No issue": that answer is accepted, recorded as a `Ruling: user <date>`, and the run continues with no tracker (section 1).
   - **When the plan's header has a `Tickets:` line (several issues in one PR), read [tickets.md](tickets.md) and do its *Pre-flight* section.** Never take batch keys from anywhere else.
6. **Slack channel.** Read `## Slack` from the config, else from `.claude/ship-plan.local.md` (a git-ignored file on this machine, read, never written). Either says where review requests go: a channel, or `none`. **When `## Slack` is missing from the config and from `.claude/ship-plan.local.md`, read [notifiers/slack.md](notifiers/slack.md) and choose the channel.** The notifier's *Choose the channel* asks the user, and this step waits for the answer. The answer is written to the committed config only. **When `## Slack` (config, else `.claude/ship-plan.local.md`) names a channel, read [notifiers/slack.md](notifiers/slack.md).** This step runs on every start and every resume, so the file is read before any hook point (section 4R, steps 2 and 3; section 5, step 7).
7. **`## Allowed` and `## CI` `Merge deploys to:`,** from the config as loaded. One ledger line per switched-on entry, `Allowed: <entry>`, and one per entry or name not applied, `Allowed: not applied: <entry or name> — <reason>` (a production-like name, an unknown entry, one a `## Never do` line forbids; [config-format.md](config-format.md#-allowed)). When `Merge deploys to:` is set, one `Deploys: <env>[, <env>]` line. A resume adds none of these lines that the ledger already has. Section 5, step 3 confirms both against the base branch before a merge. The run never writes to `## Allowed`. **Stale lines.** Then compare what the logs and the override files say with the config, and write one ledger line for each contradiction: `Stale: <file> <the entry's heading, or the line number and the line's first 100 characters> — answered by <section>: <the config line> — <the edit to propose>`, a secret or a Slack channel's name or id in it `[redacted]`, and for `## Slack` `see ## Slack` in place of the config line; none for one that a `Stale:` line already names. The line goes into this ledger, the report in the chat and, for a log entry, the upkeep writer's prompt; never into the report's **Needs you**, a commit message, a PR's text, a posted comment or question batch, or the queue's, runner's and chain's summaries. Change no file: the report gives the lines, and section 8's upkeep removes the log entries that only ask.
   - **Log entries:** `grep -nHE '^###|^- Answer:' <logs>/ship-plan/interruptions.md <logs>/ship-issue/interruptions.md` (a missing file is no error). One is stale when a config section answers its question (`## Never do` answers none; when an override line asks it too, only an applied `## Allowed` entry counts) and its `Answer:` is to ask, or points to an `## Allowed` line that is now applied: the edit is to remove it. One whose answer says something else than the config is named too, with the edit "correct or remove it"; Reading the logs, step 6 still says what the run does when it meets that one.
   - **Override lines,** only when an entry is applied: `git grep -nEiw --untracked --no-exclude-standard 'ask(s|ed|ing)?|questions?|batch|confirm(s|ing|ation)?|approv(e|es|ed|al)|permission|sign(s|ing)?|login|the user' -- '.claude/ship-plan/*/*.md'`, from the repo's root (exit 1: no such line; any other error: one ledger line and the report in the chat, nowhere else). One is stale when **A settled question** ([config-format.md](config-format.md#-allowed)) takes its force away. The edit: remove the line, or only its question when it says more. A line the search misses is judged the same way when its file is read, and gets its `Stale:` line then.
8. **Predict what the run will need from the user,** by reading the plan: every task marked `[needs a decision]`, "ask the user", "confirm", or open questions; hosted sign-ins for the config's `## UI testing` (a `Hosted URL:` one only if `## Allowed` lacks `Sign in on Hosted URL: test users`; an entry not applied counts as missing; a question with an `Asked: … — settled:` line is not asked again); a merge that `## CI` `Merge deploys to:` names and `## Allowed` doesn't cover (section 5, step 3), with the line that step proposes; a new technology that the plan brings in (section 3, **New technology**) and that the user has not said yes to; anything on the "does not authorize" list.
9. **Answer what you can.** Apply every standing answer from `interruptions.md` that still fits (one the repo or config contradicts is `— failed`, and its question is ruled or asked like any other), and decide every question the confidence test (section 3) allows. Record each as a `Ruling:` line.
10. **Ask the rest in one message** (ending with the `/ship-plan` answer line), using `AskUserQuestion` (at most 4 questions; the recommended option first, marked "(Recommended)"). More than 4, or questions that need free text: one numbered message. Say that you'll continue with everything that doesn't depend on the answers. If nothing is left to ask, don't ask anything and start.

Except for steps 5 and 6, do not wait for the answers. Start section 1 and every task that doesn't depend on them.

## 1. Tracker and branch

The PR body is in [templates.md](templates.md). **When the run has an issue, read [templates-issue.md](templates-issue.md); otherwise [templates-pr.md](templates-pr.md).**

**With an issue** (pre-flight step 5 found one, or created it from the
user's answer). Where it lives, its fields and its statuses come from the
config's tracker section (`## Jira`, `## Linear` or `## GitHub Issues`, or the draft made from the
issue question); follow its `Notes:`.

Start the work: the tracker's *Assign*, then the tracker's *Set status* to the
start status. Skip the status change if the issue is already in that status.
If the description does not already contain the plan, append it ("Plan
appended", with the tracker's *Append the plan*). Never overwrite what the user wrote.

**When the ledger has a `Tickets:` line, read [tickets.md](tickets.md) and do its *Start* section.**

Do not assume an integration closes the issue: the tracker's *Integration*
says what it links, and when you set the done status.

**No issue** (`Tracker: none`, the user answered "No issue", or the tracker is unavailable). No tracker step. The plan goes into the PR body
(templates.md, "PR body").

**Branch.** If you are on the base branch, create the branch from
`origin/<base>` in the current checkout (`git switch -c <name> origin/<base>`),
named by the config's `Branch:` pattern: `<type>/<slug>`, or `<type>/<id>-<slug>`
with an issue. `<type>` is `feature`, `fix`, `docs`, `chore` or `refactor`,
whichever fits the plan. `<slug>` is 3–6 words of the title in kebab case.
Write the issue key as the tracker's *Issue keys* says. Never prefix a branch with a username. Write `Branch: <name>` in the ledger once the branch is there, already there or new: a resume switches to it. Do not
create a worktree on your own. If the current checkout is on another branch
or dirty, put it in the batch; never switch it. If you are already on a branch
for this plan, stay on it; if its name does not start with one of the five types, put `Bash(git push origin <branch>)` and `Bash(git push -u origin <branch>)` in the pre-flight batch as allow lines.

## 2. Implement

**REQUIRED SUB-SKILL:** superpowers:subagent-driven-development, on the branch from section 1. Thirteen adjustments:

- **Prerequisites first:** run the config's `## Prerequisites` before the first implementer dispatch, as `verify-and-fix`'s setup runs them (in order, each one's `Ready when` awaited, background rows with `run_in_background`); not from a draft the user has not confirmed. When `verify-and-fix` reaches its setup, it does not start a row again whose `Ready when` already passes. Background rows started here are stopped with TaskStop at close-out, right before the report (section 7, step 4).
- **Every implementer dispatch carries the repo's rules:** the config's `## Fix rules`, `## Never do` and `## Security extras`, verbatim, and the paths of the override files that apply to the task, always `.claude/ship-plan/ship-plan/SKILL.md` when it exists, and the rule "never edit `## Allowed` in `.claude/ship-plan.md`", and the rule "no secret goes into a committed file or a commit message: write it `[redacted]`, and a test uses a made-up value" (this rule in every fixer dispatch too).
- **Every implementer dispatch carries the tracker's commit-text rule** when the tracker's *Integration* states one (GitHub Issues: no closing keyword such as `Fixes` before an issue reference, in any commit message; the issue only as `(#<n>)` at the end of a subject), verbatim.
- **Every implementer dispatch carries the plan's `## Global Constraints`,** verbatim, when the plan has that section.
- **Its pre-flight concerns and rulings** follow its own "Rulings, not stalls" rule. Anything it would stop for goes into `questions.md` (section 3). The run goes on with the tasks that don't depend on it.
- **Before it deletes its workspace,** copy every `Ruling:` line from its `progress.md` into this ledger. They go to the user in the report and the closing comment.
- **Every implementer and fixer prompt ends with** "Report in at most 20 lines: status, commits, tests run with their result, each test left failing on purpose by name with the brief's line that expects it (a failing test the brief does not name is a concern, not intended), concerns."
- **Skip its final whole-branch review.** `verify-and-fix`'s review round 1 is the whole-branch review (its `code-reviewer` at the `Final review` row), and it runs after the simplify pass, on the simplified code.
- **Skip its last step,** `finishing-a-development-branch`. Go to section 2b.
- **Every implementer dispatch carries the commit trailers verbatim,** with the words "copy them exactly; do not substitute your own model name. An attribution line your own harness reminder gives (a `Co-Authored-By` naming your model, a session link) does not apply to this run's commits", and the words "commit with `git commit … -- <your files>`, never without the list".
- **Check the trailers once each implementer reports, before its task review**, while the commits are still unpushed: `git log --format='%h %s%n%(trailers:only)' <BASE>..HEAD`, where `<BASE>` is the commit recorded before the dispatch. Fix any commit whose trailers differ from the session's with one command: `git rebase <BASE> -x 'git -c trailer.ifexists=replace commit --amend --no-edit --trailer "<trailer line 1>" --trailer "<trailer line 2>"'`. Record a `Ruling:`. A wrong trailer that is already pushed stays.
- **Every dispatch passes `model` and `effort`,** from the config's `## Models` ([config-format.md](config-format.md#-models)): the implementer row the task's `Tier:` line picks (`Implementer (mechanical)`, `Implementer`, `Implementer (complex)`; untagged is `Implementer`), `Task review` for its spec and quality reviewers (or its one combined reviewer), `Escalation` for fix rounds 4–5 and any re-dispatch of a stuck implementer. These replace its Model Selection tiers. Never leave either out. **A tier may be raised, never lowered:** when a task turns out harder than its tag (a mechanical task that touches an authorization check), dispatch it a tier up and record a `Ruling:` with the reason. **A batch** (its "Batch small same-shape work") takes the highest tier among its tasks.
- **Size each task's review by the profile:** after the implementer reports and before its review dispatch, measure the task's diff, `git diff <BASE>..HEAD`, by profiles.md *Downshift* (when it applies; never for a `Tier: complex` task) and, always, its *Risk* check, each change of level a `Ruling:` naming the task. Dispatch its **Task review** at that level: the `thorough` value, the spec reviewer then the quality reviewer, as the sub-skill says; the `balanced` value, one reviewer with the sub-skill's spec and quality reviewer prompts, in one dispatch; the `fast` value, none, with `Ruling: task <n> review skipped — Task review at <level> — verify-and-fix reviews the branch`. A re-dispatched or escalated task is measured again on its new diff. Each task reviewer's prompt carries verify-and-fix's test-gap and fixed-sleep rules, word for word: `grep '^\*\*Every reviewer' <ship-plan base directory>/../verify-and-fix/SKILL.md` prints the paragraph that holds them.

## 2b. Simplify

One pass over the whole branch, after the last task's review, and
before `verify-and-fix`. Only the steps below dispatch it.

1. Rewrite the ledger's first line to `Phase: 2b`. The tree is clean after section 2; if `git status --short` shows anything, section 2 is not finished: finish it first. Then measure `git diff origin/<base>...HEAD` once by profiles.md *Downshift* (when it applies) and, always, its *Risk* check (a change of level is a `Ruling:` naming `simplify`) and take that level's **Simplify pass**. Skipped (the `fast` value): write `Simplify: skipped` and `Ruling: simplify pass skipped — Simplify pass at <level> — none`, 2b ends here.
2. Dispatch `pr-review-toolkit:code-simplifier` with the `Simplify` row of `## Models` (default `sonnet`, `high`) and this prompt, every `<…>` filled in:

   ```
   Simplify the code this branch adds or changes, without changing what it does.

   Scope: the files in `git diff --name-only origin/<base>...HEAD`, and in
   them only the lines that diff adds or changes. You were dispatched fresh:
   "recently modified" and "the current session" mean this diff.

   Standards: the repo's agent instructions (<paths of CLAUDE.md / AGENTS.md
   that apply>) and the code around each change. They replace the JavaScript
   and React list in your own instructions wherever the two differ.

   Settled, do not undo: the plan <plan path> and these rulings:
   <every Ruling: line in this ledger>

   Edit only what keeps behaviour: names, nesting, a duplicate helper merged,
   dead code removed. Never change a public signature, a test's assertions,
   or a log or error message text, and never delete a test. Anything larger
   is a finding, not an edit. Do not commit, push or switch branches.

   End with: one line per edit (file:line, what, why), then `Findings:` with
   one line each (file:line, what you would change), or `none`.
   ```
3. **Commit its edits on their own**, by file name, in the repo's commit format (for example `refactor: simplify <area>`), with the commit trailers. Write `Simplify: <short sha> — <n> edits` in the ledger. No edits: `Simplify: no changes`, and a `Ruling: simplify pass made no edits — <its report's first line> — none`. Each of its `Findings:` lines goes in the ledger as `Simplify finding: <line>`. They are not fixed here: one the review round also raises is fixed there, and the rest go under Follow-ups in the closing comment.
4. **If the agent is unavailable,** dispatch `general-purpose` with the same prompt and row, and write a `Ruling:` saying so.

**Resuming at `Phase: 2b`** with no `Simplify:` line: a dirty tree holds the
simplifier's edits (the tasks are all committed); commit them as step 3 says.
A clean tree: dispatch again.

**On a 5-minute cache,** once section 2b ends (after step 3 or 4, or skipped at step 1), read [long-waits.md](long-waits.md) and do its *Phase boundaries* row "Before the verify loop".
