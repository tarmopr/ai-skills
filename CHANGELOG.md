# Changelog: ai-skills

Every version of the `ai-skills` plugin that reached `main`, newest first.
The format, the tags and how to roll a change back are in
[docs/releases.md](docs/releases.md).

## 0.87.1 - 2027-01-01

- ship-plan: a line in an override file under `.claude/ship-plan/ship-plan/` that forbids the rerun of a base-branch run counts from the base branch too, not only from the checkout. When the branch of the run's own fix PR was rewritten, you get a `git rebase` command in place of a merge that brought back what was taken off. A commit that holds a person's change is looked for before the merge step merges or pushes anything ([#256](https://github.com/tarmopr/ai-skills/pull/256), issue [#245](https://github.com/tarmopr/ai-skills/issues/245)).
- ship-plan: when the base branch is red, or the run's validation of its merge failed, the run first looks whether someone reverted that merge, and once more right before it merges its own fix PR, which it then leaves alone. A run that was cut off after it noticed the revert still sets the issue back and asks you how to land the change again ([#256](https://github.com/tarmopr/ai-skills/pull/256), issue [#245](https://github.com/tarmopr/ai-skills/issues/245)).
- ship-plan: a run whose validation failed no longer ends as Done when that validation cannot run again; it reports the base branch as red until what failed has passed. While the base branch stays red, a resumed run compares the state with what it last told you: nothing new gives one line, also when the run was queued, and anything new is told, also after a cut-off. A gate that stays red while a merge of the base branch is due gives no new handoff at each `/loop` tick ([#256](https://github.com/tarmopr/ai-skills/pull/256), issue [#245](https://github.com/tarmopr/ai-skills/issues/245)).
- ship-plan, verify-and-fix: on GitHub the branch's own PR is looked up by the branch's name, except for a fork's PR, for a name that is only a number, and for one with other characters than the letters a to z, digits, `.`, `_`, `/` and `-`. Without the name, `gh` could pick the PR of the branch that this one tracks, with `push.default=upstream` ([#256](https://github.com/tarmopr/ai-skills/pull/256), issue [#245](https://github.com/tarmopr/ai-skills/issues/245)).

## 0.87.0 - 2027-01-01

- create-issue: a new skill. Before an issue is filed, it looks through the open issues and those closed in the last 90 days, then points to the one that covers it, adds it to one on the same cause, makes it a sub-issue, replaces an outdated issue or files a new one with the parent, milestone and priority that fit. It asks before it makes a new parent or milestone or moves another issue. Words that are not yours, a trusted person's or its own finding (a pasted mail, a web page, a stranger's comment) are marked, and `ship-backlog` leaves such an issue to you ([#255](https://github.com/tarmopr/ai-skills/pull/255), issue [#249](https://github.com/tarmopr/ai-skills/issues/249)).
- A hook refuses the first new issue of a session once and points to `create-issue`; the same call then passes. It is quiet during a ship run, once the session has loaded a skill that looks first, and in a repo whose config names no tracker ([#255](https://github.com/tarmopr/ai-skills/pull/255), issue [#249](https://github.com/tarmopr/ai-skills/issues/249)).
- ship-plan, ship-issue: a follow-up issue and the issue that a run makes for itself go under the parent and into the milestone that fit, and get a priority by their effect. The question which issue tracks the work recommends an open one that covers it. On GitHub the run no longer asks for a milestone. Others' words are no longer added to an issue that has a parent or sub-issues, unless the config has `Issues from: anyone` ([#255](https://github.com/tarmopr/ai-skills/pull/255), issue [#249](https://github.com/tarmopr/ai-skills/issues/249)).
- ship-plan: right before a follow-up is written, the issue or parent it goes to is read again, also when you approve the table days later. A create that gets no answer is looked for before it is tried again, and on GitHub the parent is set after the create, since a refused one left an issue behind unsaid ([#255](https://github.com/tarmopr/ai-skills/pull/255), issue [#249](https://github.com/tarmopr/ai-skills/issues/249)).
- retro, analyze-run: both name `/create-issue` for what should become an issue ([#255](https://github.com/tarmopr/ai-skills/pull/255), issue [#249](https://github.com/tarmopr/ai-skills/issues/249)).

## 0.86.0 - 2026-12-31

- groom-backlog: it now organizes the backlog too. An issue goes under the open parent on its topic, several on one topic get a new parent, and each issue gets the milestone it fits. A new milestone is proposed when at least 3 open issues belong in it and fit none that is there. New milestones, parents and moves wait for your yes. Only issues from people you trust, with no text copied from others, go under a parent, and only under such a parent; nor are others' lines merged or folded into an issue that has a parent, unless the config has `Issues from: anyone`; the others are named in the report. On Jira the epic is both the parent and the area, and no version is written ([#253](https://github.com/tarmopr/ai-skills/pull/253), issue [#248](https://github.com/tarmopr/ai-skills/issues/248)).
- groom-backlog: on GitHub and Linear, `--unattended` also fills an empty milestone when one that is there clearly fits, so a `ship-backlog` loop can change the order of issues with the same priority. The option "Apply only the closes" is now "Only closes and empty fields" ([#253](https://github.com/tarmopr/ai-skills/pull/253), issue [#248](https://github.com/tarmopr/ai-skills/issues/248)).
- ship-backlog: a parent that only groups its sub-issues is not shipped as work once they are closed, and the loop's summary says what the groom wrote ([#253](https://github.com/tarmopr/ai-skills/pull/253), issue [#248](https://github.com/tarmopr/ai-skills/issues/248)).
- groom-backlog: its rules on where work goes in the tracker are in one file, `skills/ship-plan/placement.md`, and a repo's `## Backlog` `Rules:` document can set them too ([#253](https://github.com/tarmopr/ai-skills/pull/253), issue [#248](https://github.com/tarmopr/ai-skills/issues/248)).

## 0.85.1 - 2026-12-31

- verify-and-fix: a case that nobody can reach gets no new code and no test; in doubt it counts as reachable. A commit proves that a restriction was a slip only when that commit added the restriction, the words that show the slip are not from a comment, and no finding led to the restriction. The loop records what it relied on as `Ruling: slip`. A case that your answer, or the option you pick, names and lets back in is not fixed or asked about again until you or an approver want it refused. An option that would bring back a mistake that a fix had removed says so ([#250](https://github.com/tarmopr/ai-skills/pull/250), issue [#243](https://github.com/tarmopr/ai-skills/issues/243)).

## 0.85.0 - 2026-12-31

- ship-plan: a rule that restricts a merge in an override file under `.claude/ship-plan/ship-plan/` is read from the base branch, the PR and the checkout before every merge. When the base branch changed such a file while the PR was open, the run merges the base branch into the PR first ([#244](https://github.com/tarmopr/ai-skills/pull/244), issue [#240](https://github.com/tarmopr/ai-skills/issues/240)).
- ship-plan: a resumed run finds the fix-forward or revert PR that it opened and opens no second one; when you closed that PR, it asks before it opens a new one. It runs the gates that a cut-off run still owes, and reruns a failed deploy only as the base branch's config allows. Under `/loop`, a wait that did not change gives no new handoff and no new comment ([#244](https://github.com/tarmopr/ai-skills/pull/244), issue [#240](https://github.com/tarmopr/ai-skills/issues/240)).
- verify-and-fix: with a merge still open in the checkout, or a conflict in the lines that decide a merge, it commits and pushes nothing and leaves it to you ([#244](https://github.com/tarmopr/ai-skills/pull/244), issue [#240](https://github.com/tarmopr/ai-skills/issues/240)).

## 0.84.1 - 2026-12-31

- verify-and-fix: a restriction that the branch added is taken back without a question only when the spec, or the commit that added it, shows that it was a slip, never on a PR comment's claim or on another commit that it names. A form of input that a fix stopped accepting is accepted again without a question only in a way that brings back nothing that a fix closed. With no such way the loop asks you and does not end clean before your answer ([#242](https://github.com/tarmopr/ai-skills/pull/242), issue [#234](https://github.com/tarmopr/ai-skills/issues/234)).

## 0.84.0 - 2026-12-31

- ship-plan: a deploy environment that the base branch gained while the PR was open is now seen on every host, and stops the merge unless `## Allowed` or an answer covers it. When the base branch changed `.claude/ship-plan.md`, the run merges the base branch into the PR first, which can mean one more CI run or approval. A PR's own edit of the lines that say what a run may merge (`## Allowed`, `## Never do`, `Merge deploys to:`, `Approvals:`), or one not committed yet, gives its own merge nothing ([#239](https://github.com/tarmopr/ai-skills/pull/239), issue [#189](https://github.com/tarmopr/ai-skills/issues/189)).
- ship-plan: when the PR and the base branch conflict in `## Allowed`, `## Never do`, `Merge deploys to:` or `Approvals:`, the run picks no side and leaves the merge to you. A refused command, a merge that git did not make or a failed push now ends the wait at once and is reported with its error. When someone else pushed a change of their own to the config to the PR, the run asks what to do with it before it merges ([#239](https://github.com/tarmopr/ai-skills/pull/239), issue [#189](https://github.com/tarmopr/ai-skills/issues/189)).
- ship-plan: after a refused merge, only an answer given after the refusal lets a run try that merge again; an older answer, an `## Allowed` line or a `/loop` prompt does not. An answer to a merge question covers only the environments that it or the question names ([#239](https://github.com/tarmopr/ai-skills/pull/239), issue [#189](https://github.com/tarmopr/ai-skills/issues/189)).

## 0.83.1 - 2026-12-31

- ship-plan: a follow-up issue that names a slow or failing input gives the exact input, so the run that ships it need not guess. Private data is replaced by a made-up input, and an input that gets around a permission is named only by its kind ([#236](https://github.com/tarmopr/ai-skills/pull/236), [#235](https://github.com/tarmopr/ai-skills/issues/235)).

## 0.83.0 - 2026-12-31

- verify-and-fix: the first fix of a finding that blocks lists every case that the function or rule must handle (`Cases:` in the ledger) and covers them, not only the reported one; a case that it leaves, as no worse than today or the user's to decide, is named there. Where that list has no end, the code is redesigned at once. The report names a form of input that such a fix no longer accepts when nobody asked for that ([#233](https://github.com/tarmopr/ai-skills/pull/233), [#232](https://github.com/tarmopr/ai-skills/issues/232)).
- verify-and-fix: what the branch itself broke in a file that it had not changed is triaged like the rest of the diff; before, it was only listed. A fix that would widen access, take back a restriction that the branch added, or cost money is asked about, unless the spec asks for it ([#233](https://github.com/tarmopr/ai-skills/pull/233), [#232](https://github.com/tarmopr/ai-skills/issues/232)).
- verify-and-fix: a review Suggestion that would add a case, a step or a claim to instruction text is listed, not fixed in passing; a false sentence is graded Important ([#233](https://github.com/tarmopr/ai-skills/pull/233), [#232](https://github.com/tarmopr/ai-skills/issues/232)).
- ship-issue: a failure case that a spec leaves out says what the user gets there, with proof, and may not make it worse than today unless the issue asks for that ([#233](https://github.com/tarmopr/ai-skills/pull/233), [#232](https://github.com/tarmopr/ai-skills/issues/232)).
- analyze-run: a made-up line in a ledger no longer slows the count over many runs, and more invisible characters are shown as escapes ([#233](https://github.com/tarmopr/ai-skills/pull/233), [#232](https://github.com/tarmopr/ai-skills/issues/232)).

## 0.82.0 - 2026-12-31

- analyze-run: asked about many runs, it counts review rounds, redesigns, questions and stops over the ship ledgers in the home folder, per repo and month or before and after a date. What it cannot read is counted, never taken as a zero ([#231](https://github.com/tarmopr/ai-skills/pull/231), [#200](https://github.com/tarmopr/ai-skills/issues/200)).

## 0.81.1 - 2026-12-31

- risk-check's hook: a `<<X` in quotes, a comment, `((…))` or `${…}` no longer hides the commands after it, and the long lines that took seconds are answered in well under a second ([#229](https://github.com/tarmopr/ai-skills/pull/229), [#227](https://github.com/tarmopr/ai-skills/issues/227)).

## 0.81.0 - 2026-12-30

- risk-check: a new skill for a change to running infrastructure, and for a delete or close that is hard to undo. Before the change it shows the measured peak against the new limit, what depends on the thing and is still open in it, the way back with the sign to use it, and for each claim whether it is measured, documented or assumed. It never makes the change ([#226](https://github.com/tarmopr/ai-skills/pull/226), [#199](https://github.com/tarmopr/ai-skills/issues/199)).
- A new hook asks before the usual Azure `az` commands that delete, purge, scale or resize something or update its size, and points to that skill. With nobody there to answer, the command is refused (not tried with `bypassPermissions`). A repo lists more commands under `## Risky commands` in `.claude/ship-plan.md`. It is a reminder, not a security boundary ([#226](https://github.com/tarmopr/ai-skills/pull/226), [#199](https://github.com/tarmopr/ai-skills/issues/199)).

## 0.80.1 - 2026-12-30

- ship-issue: the Spec stage ends its turn when only the report of an agent it started is missing, and that report wakes it. It no longer sleeps or reads the agent's transcript to wait. An agent that fails or sends no report is started once more; after that the stage does its work itself and says so in a `Ruling:` ([#225](https://github.com/tarmopr/ai-skills/pull/225), [#224](https://github.com/tarmopr/ai-skills/issues/224)).

## 0.80.0 - 2026-12-30

- ship-backlog: the list of a `--questions` loop promises a build only for an answered issue that the next loop can take. An issue that is set aside or held, has a PR or is done is left to the summary, but for what is not posted, not read or waits for a command; a held issue's open question stays in the numbered list, and an answer typed to it is stored. An answered readiness question counts only on an issue that is ready to be run. On an issue whose build has not begun, a comment the loop posts for a question says that the next loop without `--questions` goes on to build and merge, as far as the limits and the repo's rules allow ([#223](https://github.com/tarmopr/ai-skills/pull/223), [#221](https://github.com/tarmopr/ai-skills/issues/221)).
- ship-issue: the comment of a spec-only run says what an answer starts: the next `/ship-backlog` loop without `--questions` goes on to build the issue and merge it, as far as the limits and the repo's rules allow ([#223](https://github.com/tarmopr/ai-skills/pull/223), [#221](https://github.com/tarmopr/ai-skills/issues/221)).
- ship-plan: reached in a spec-only run, it changes nothing and ends `blocked` ([#223](https://github.com/tarmopr/ai-skills/pull/223), [#221](https://github.com/tarmopr/ai-skills/issues/221)).

## 0.79.0 - 2026-12-30

- ship-backlog: `--questions` writes the specs of the most important issues, one after another, builds and merges nothing, and ends with one numbered list of the open questions, each with its recommended option. Answers typed there or on the issues are kept, and a later `/ship-backlog` ships those issues without asking them again. `--max <n>` then counts spec runs ([#220](https://github.com/tarmopr/ai-skills/pull/220), [#203](https://github.com/tarmopr/ai-skills/issues/203)).
- ship-issue: a spec written ahead is checked before it is built on. The base branch is merged in when it moved, and the spec is redone where a file it names or the issue changed; a change of a person's in the worktree, or a merge conflict, stops the run ([#220](https://github.com/tarmopr/ai-skills/pull/220), [#203](https://github.com/tarmopr/ai-skills/issues/203)).
- ship-issue: a new `## Allowed` line, `Take the recommended option: reversible design questions`, off by default, lets a run nobody watches (a `ship-backlog` child) settle a design question of its spec or plan with the option it recommends, when the only reason to ask is that nothing quotable points one way, and only when a follow-up commit can undo it. Never for access, money, a migration, a new technology, how strong a security check is or anything not authorized. Each one stands at the top of the PR and in the Done comment. A `--questions` loop asks them all the same ([#220](https://github.com/tarmopr/ai-skills/pull/220), [#203](https://github.com/tarmopr/ai-skills/issues/203)).
- ship-issue: the Spec stage also takes a recorded answer of yours, or a standing answer, as your yes to a new language or tool, so it does not ask for it again. An answer counts only when it takes that tool ([#220](https://github.com/tarmopr/ai-skills/pull/220), [#203](https://github.com/tarmopr/ai-skills/issues/203)).
- ship-issue: with the ship runner on, a first run with words beside the key, such as a tool you ask for by name, stays in session mode and says so, since the runner does not carry that text ([#220](https://github.com/tarmopr/ai-skills/pull/220), [#203](https://github.com/tarmopr/ai-skills/issues/203)).
- verify-and-fix: an open question about a decision is settled without your answer only when the branch held what it is about and no longer does, so a tool that a comment asks for and that was never added stays a question ([#220](https://github.com/tarmopr/ai-skills/pull/220), [#203](https://github.com/tarmopr/ai-skills/issues/203)).

## 0.78.0 - 2026-12-30

- ship-issue: before it sends the Spec or the Plan stage, the session checks that it stands in the run's checkout and goes back there when it does not. Before, such a stage stopped at once and had to be sent again ([#219](https://github.com/tarmopr/ai-skills/pull/219), [#218](https://github.com/tarmopr/ai-skills/issues/218)).
- ship-issue: a spec holds a past event to a record (a measurement, git, a file, the issue it is about) before writing it, as the plan already did, and each count in it too. An answer you gave the run counts as a record, in the plan as well. What only the run's own issue says stays out of the text for files, and the spec gives it as the issue's words ([#219](https://github.com/tarmopr/ai-skills/pull/219), [#218](https://github.com/tarmopr/ai-skills/issues/218)).

## 0.77.0 - 2026-12-30

- ship-issue: when a change adds a rule or changes what one does (instruction text for agents or people, a CI workflow, a guard, a parser), a fresh agent that has not seen the wording lists what can go wrong. The spec says what the rule does in each case, and the plan writes each case's test or scenario question before the rule. A case that only a person can check is named in the report. Such an issue costs one more agent run ([#217](https://github.com/tarmopr/ai-skills/pull/217), [#202](https://github.com/tarmopr/ai-skills/issues/202)).
- verify-and-fix: each finding that blocks gets a class, the whole branch diff is searched for the same mistake, and the places found are graded and handled in the same round. When a class that was fixed in an earlier round or call comes back in the same function or rule, the run redesigns that code instead of patching it once more; the rule for the third round stays ([#217](https://github.com/tarmopr/ai-skills/pull/217), [#202](https://github.com/tarmopr/ai-skills/issues/202)).
- A language, test framework, runtime or third-party tool that the repo does not use yet comes in only on your own yes: in what you type to start the run, or in your answer. An issue, a plan or a comment that names it is not enough: the run asks, and quotes those words as the reason. The review flags one that came in unasked: the run then does the job without it, or asks you, and the open question holds the merge. At `fast` it is only listed as a follow-up ([#217](https://github.com/tarmopr/ai-skills/pull/217), [#202](https://github.com/tarmopr/ai-skills/issues/202)).

## 0.76.1 - 2026-12-30

- ship-backlog: its script's tests are in five files that run side by side, so this repo's unit tests take about 40 s in place of 130. Nothing changes for users of the skill ([#216](https://github.com/tarmopr/ai-skills/pull/216), [#215](https://github.com/tarmopr/ai-skills/issues/215)).

## 0.76.0 - 2026-12-29

- A question `## Allowed` already answers is no longer asked, also when a repo override file says to ask it; ship-plan's report names that line with the edit to make. A line that forbids the act or sets a condition for it still counts, and a sign-in that is refused still comes to you. An `## Allowed` line you add on the base branch after the question was asked is taken as your answer. To be asked all the same, remove the `## Allowed` entry or add a `## Never do` line ([#213](https://github.com/tarmopr/ai-skills/pull/213), [#201](https://github.com/tarmopr/ai-skills/issues/201)).
- ship-plan: a log entry whose answer is "ask" is no standing answer any more. Log upkeep removes it once the config answers its question, turns it into a pointer to the `## Allowed` line that would answer it, or deletes it when no `## Allowed` entry could answer it; a fact in it is kept. A run's start names log entries that contradict the config, and override lines that ask for a permission it already gives, and changes no file ([#213](https://github.com/tarmopr/ai-skills/pull/213), [#201](https://github.com/tarmopr/ai-skills/issues/201)).

## 0.75.0 - 2026-12-29

- A call that a skill pre-approves with a wildcard now asks for a yes when more arguments turn it into something the skill does not say: a review-thread call with another mutation, a push of a pre-approved branch onto another one, a merge or reviewer request with other options, a deleted comment, `git add -f`, git options that run a program or write a file. Most of these calls have a list of the arguments that may follow, so one that is not on it asks too, also on a read. A plain force push or skipped hook stays as it was: refused while a ship run is live, no question otherwise. Another repo behind `-R` is not looked at. This holds in every Claude Code session with the plugin, ship run or not; headless such a call is refused. It catches slips, not a line built to get past it ([#211](https://github.com/tarmopr/ai-skills/pull/211), [#209](https://github.com/tarmopr/ai-skills/issues/209)).
- ship-plan: no posted comment has the tracker's error for a follow-up it refused, and none becomes a question for you; the report's **Needs you** and the ledger have it, also after a queue, a runner run or a follow-up run ([#211](https://github.com/tarmopr/ai-skills/pull/211), [#209](https://github.com/tarmopr/ai-skills/issues/209)).

## 0.74.0 - 2026-12-29

- A `gh api` call that a skill pre-approves as a read (the `gh api graphql` ones aside) now asks for a yes when it has more than a read's arguments, in every Claude Code session with the plugin, ship run or not; headless it is refused. It catches slips, not a line built to get past it ([#208](https://github.com/tarmopr/ai-skills/pull/208), [#198](https://github.com/tarmopr/ai-skills/issues/198)).
- While a ship run is live, a force push, an admin merge and `--no-verify` are now refused also behind a substitution such as `$(…)`, and after a comment with an apostrophe ([#208](https://github.com/tarmopr/ai-skills/pull/208), [#198](https://github.com/tarmopr/ai-skills/issues/198)).
- ship-backlog: on GitHub an issue whose text or title someone else edited, or whose editor is not known, and on any tracker one marked `Holds text from outside:`, is left to you, unless `Issues from: anyone`. A new issue set aside for that is looked at again only after a comment or an edit, also after you change `Answers from:` or `Issues from:`. New script command `editors`. On Jira every page of an issue's comments is read ([#208](https://github.com/tarmopr/ai-skills/pull/208), [#198](https://github.com/tarmopr/ai-skills/issues/198)).
- groom-backlog: looks again before a close, fold or merge; marks others' words that it merges or folds; shows the issue's line beside a rule line ([#208](https://github.com/tarmopr/ai-skills/pull/208), [#198](https://github.com/tarmopr/ai-skills/issues/198)).
- GitHub Issues: a `Blocked by #<m>` comment counts only when it holds nothing but such lines and `— ship run`, so a longer one you wrote no longer counts; a run posts one comment for each blocker ([#208](https://github.com/tarmopr/ai-skills/pull/208), [#198](https://github.com/tarmopr/ai-skills/issues/198)).
- ship-plan: a follow-up that only someone it does not trust asks for, in a PR comment or on the issue, is marked (an unattended run puts it into no other issue and names it under Needs you), and so is a new follow-up issue that takes in a line of an issue that is marked, or a line that an untrusted author wrote. An edited comment is taken as an untrusted author's, in groom-backlog too, unless it is known that its author made the edit; on GitHub that is never known, so your own edited comment counts so too ([#208](https://github.com/tarmopr/ai-skills/pull/208), [#198](https://github.com/tarmopr/ai-skills/issues/198)).

## 0.73.0 - 2026-12-28

- ship-backlog: with `Max cost per day:` set, no run or further child starts while a child of the last 24 hours told no cost, or only a part of it; the limits are looked at before each further child of a run ([#207](https://github.com/tarmopr/ai-skills/pull/207), [#206](https://github.com/tarmopr/ai-skills/issues/206)).
- ship-backlog: a PR conversation comment of someone who may not answer starts no child (an issue whose PR already has some gets one more run after the update); a child gets each question above its answer; a long `state` is saved to a file, never read from `state.json`; one `log` call writes one line ([#207](https://github.com/tarmopr/ai-skills/pull/207), [#206](https://github.com/tarmopr/ai-skills/issues/206)).
- ship-backlog: after a session closed in the middle, the PR of a finished issue is checked before its worktree is removed; an issue whose child gave no result and whose second try a limit forbids counts as failed, so it does not go first the next day; no wait for an answer when a limit forbids the run that would follow ([#207](https://github.com/tarmopr/ai-skills/pull/207), [#206](https://github.com/tarmopr/ai-skills/issues/206)).

## 0.72.0 - 2026-12-28

- ship-backlog, a new skill (Jira, Linear or GitHub Issues): ships the most important issue of the backlog that can be executed with ship-issue, one at a time in a headless child, until nothing can be executed. It asks in issue comments, takes answers from them and resumes where the run stopped; a comment never gives a permission. It takes only issues that are unassigned or yours and whose author is you, an `Answers from:` account or, on Linear and Jira, a member; any other you ship yourself with `/ship-issue <KEY>`, assigning it to yourself is not enough. `Issues from: anyone` drops the check of the author: then whoever can file an issue gets code merged. Only a comment answers a question it asked, never a change of the issue's text, and on GitHub an edited comment does not count. A scheduled start that fails, or stops at a limit or a fault before it did anything, notifies you at most once a day per reason. It leaves another person's issue alone, and one for which a PR other than its own run's is open. It merges to the base branch on its own under ship-plan's rules, with no limit on issues or cost unless you set one: start with `--dry-run`, then `--max 1`. `--max` counts merged issues only: one left awaiting review, awaiting a merge or waiting for an answer does not count, so set `## Backlog` `Max issues per day: 1` to bound the issues tried. New, all optional: `## Backlog` `Answers from:`, `Issues from:`, `Answer wait:`, `Max issues per day:`, `Max cost per day:`, `Max new questions:`, `Groom every:` and `Blocked label:`, and the `## Models` rows `Backlog triage` and `Backlog run`. ship-issue and ship-plan get the unattended mode its children run in ([#205](https://github.com/tarmopr/ai-skills/pull/205), issue [#193](https://github.com/tarmopr/ai-skills/issues/193)).
- ship-issue, ship-queue, groom-backlog: which open PR counts as an issue's own is one rule now: its title, its branch or a closing word (`Fixes`, `Closes`, `Resolves`) names the issue; an issue that only the body names counts when those three name no other. A PR that names another issue and only mentions this one no longer makes ship-issue stop at this one, and with GitHub Issues a PR that says only `Fixes #12` is found. On Azure DevOps the title and the branch decide, in any letter case. An issue that another issue's unfinished run delivers in its PR (`Tickets:`) is reported with that run, not shipped a second time ([#205](https://github.com/tarmopr/ai-skills/pull/205), issue [#193](https://github.com/tarmopr/ai-skills/issues/193)).
- Every comment a ship skill posts on an issue now ends with the line `— ship run`, also in a run you start by hand. No comment on an issue names a path outside the checkout, or what an open security finding is and where. On a public GitHub issue ship-backlog's replies hold nothing of the spec, plan or ledger that the issue does not say already, and nothing of the code unless its repo is public too, but ship-issue still writes the plan into the issue, for a git-ignored plan its full text: where the issues are public and the code is private, do not use it, or expect the plan there ([#205](https://github.com/tarmopr/ai-skills/pull/205), issue [#193](https://github.com/tarmopr/ai-skills/issues/193)).
- Ship runner: a child that ends on "You've hit your … limit" is known as cut off by a usage limit, also when nothing else in its error says so ([#205](https://github.com/tarmopr/ai-skills/pull/205), issue [#193](https://github.com/tarmopr/ai-skills/issues/193)).
- ship-backlog limits: no real loop has been run yet, on any tracker. Jira and GitHub comments, the blocked label, the Azure DevOps commands and the Linear sign-in in headless children over several days were not tried live. It works on one issue at a time, needs its session open, continues blocked work only on the same machine, and does not run in OpenCode ([#205](https://github.com/tarmopr/ai-skills/pull/205), issue [#193](https://github.com/tarmopr/ai-skills/issues/193)).

## 0.71.0 - 2026-12-28

- groom-backlog: gives open issues without a priority one, with a quoted reason, and proposes a change where a priority is clearly wrong. `--milestone` and `--topic` narrow the backlog, `--priorities` only fills empty priorities, and `--unattended` asks nothing and writes only empty priorities. It now reads every open issue, up to 1000, and not only the 100 changed last. New config: `## Backlog` `Rules:` and `## GitHub Issues` `Priority labels:`; on GitHub there is a priority step only with two or more `Priority labels:`. On Jira, a superseded, merged or folded issue's sub-tasks are searched before its close, in ship-plan's close-out too ([#197](https://github.com/tarmopr/ai-skills/pull/197), issue [#193](https://github.com/tarmopr/ai-skills/issues/193)).

## 0.70.0 - 2026-12-28

- ship-issue, ship-plan, verify-and-fix, ship-queue, groom-backlog: the Linear steps use the tools the Linear connector has now, and the skills pre-approve those in place of the old ones. A run that meets a renamed Linear tool finds its successor by itself, never when a settings file denies one of the connector's tools, and it reads cut lists, saved results and `warnings` for what they are. The connector renamed its tools in December 2026, so every Linear call was outside `allowed-tools` and could prompt or stop an unattended run ([#195](https://github.com/tarmopr/ai-skills/pull/195), issue [#193](https://github.com/tarmopr/ai-skills/issues/193)).

## 0.69.0 - 2026-12-26

- ship-issue: a spec that moves rules from one text to another tries the split on a scratch copy first, searches for "above", "below" and "that step", and lists every outcome of a split check and every entry point with the steps it still does. When a subagent reads rules itself, the spec says who leaves out repo override lines that do not apply, and what happens when a read fails or the subagent dies. Each pass line of a written scenario needs a question, and each claim that something reaches a reader needs a run.
- verify-and-fix: the `Entry points:` ledger line also names the steps each entry still does ([#192](https://github.com/tarmopr/ai-skills/pull/192), issue [#191](https://github.com/tarmopr/ai-skills/issues/191)).

## 0.68.0 - 2026-12-26

- ship-plan: the session of a normal run reads about 44 KB less (about 38 KB with `## Allowed` or `Merge deploys to:`). The rare cases of the merge and close-out phases moved to eight files, each read when its case applies; the upkeep writer reads `log-upkeep.md`, one of them, itself. No rule changed, with two exceptions: a resumed run with nothing new that authorizes the waiting merge ends before it merges the base branch or pushes, and when the upkeep writer cannot read its rules, the ledger says `Upkeep: not run` and the report says so too. A repo override of `phase-merge.md` or `phase-close.md` still applies ([#188](https://github.com/tarmopr/ai-skills/pull/188), issue [#187](https://github.com/tarmopr/ai-skills/issues/187)).

## 0.67.0 - 2026-12-25

- ship-plan, verify-and-fix: an answer about a PR branch that someone else changed covers only the commits it was given for. When a runner child fails and the next one gets the same answer, commits found in between are asked about. A merge that someone else pushed with a change of its own is named and asked about, and no longer taken for an "Update branch"; the reports give a command to read each such commit, and after your "keep it" the review also reads what a merge left out. This needs git 2.36: with an older git, every push that someone else's push got ahead of stops the run, and "keep it" does not count. Someone else's commit that was taken off the branch while a question about the branch is open is reported for a secret check also when the PR was merged or closed in the meantime, and also when you had answered "keep it" for that commit before. A secret found in a log entry reaches the summaries also when the upkeep agent leaves its line out or is cut off ([#186](https://github.com/tarmopr/ai-skills/pull/186), issue [#184](https://github.com/tarmopr/ai-skills/issues/184)).

## 0.66.0 - 2026-12-25

- ship-plan, verify-and-fix, ship-queue: when someone else pushed to a PR's branch, the hand-off comment names a red check and the fixes that are not pushed, a resume waits for your answer and merges nothing before it, and `keep it` covers only the commits you were asked about or told of in the chat; a standing answer never gives it. When an answer does not count, the chat and the queue's, runner's and chain's summaries say why. For a rewritten PR branch every report gives the command to run, and only your answer after it lets the run push. A commit that someone took off a PR's branch is no longer pushed back. Lessons, fix-forward and revert PRs have one rule each. The reports ask to revoke a secret in the messages of the commits someone else pushed, and name a secret found in a log entry, and an issue text that could not be read. New log entries give no SHA of a commit on a PR's branch, and a lessons PR's body does not say that a line held a secret ([#183](https://github.com/tarmopr/ai-skills/pull/183), issue [#178](https://github.com/tarmopr/ai-skills/issues/178)).

## 0.65.0 - 2026-12-25

- ship-plan: fewer ways for a secret to reach the close-out comments. A pasted PR URL that does not match is a wrong URL when it still holds an `@`, plain or percent-encoded, after its login is cut. That goes for another host's URL too, and for an `@` that is only in the query or fragment. In the error of `criteria not checked:` and of `PR not read:`, a password, token, cookie or key, or a login in a URL, is written `[redacted]`. When the issue cannot be read at close-out, the Done comment still goes out and lists `criteria not checked:`. The report after a chain of follow-up runs names the open items of an issue that a run left open ([#182](https://github.com/tarmopr/ai-skills/pull/182), issue [#181](https://github.com/tarmopr/ai-skills/issues/181)).

## 0.64.0 - 2026-12-25

- ship-plan: answers about an issue left open. A Done comment or a done status that fails is an open item of its own with a `check again` line, and a comment that is out is not posted again. A login in a pasted PR URL goes into no ledger line, comment or message, and a PR that does not exist is a wrong URL, not "not read". Azure DevOps project and repo names may hold `(`, `)` and non-ASCII letters. `check again` on commits not merged keeps the line that names them when the branch is gone. In the review wait, a waiting fix that then needs a product decision is asked about and uses no more review rounds, and `commit it` gets the commands again ([#180](https://github.com/tarmopr/ai-skills/pull/180), issue [#170](https://github.com/tarmopr/ai-skills/issues/170)).

## 0.63.0 - 2026-12-25

- ship-plan, ship-issue, continue-handoff: every line that resumes a ship-plan run names it (`/ship-plan <run>:`; the hook's pause line for a refused seat does not), so with two runs open you are not asked which one. A close-out whose lessons are held back writes a handoff. `/ship-issue` on an issue with only an open PR gives the next command, and for someone else's PR or a fork's says to read its changes before checking its branch out. The seat check reads the ledger's last `Waiting:` or `Resumed:` line, so a line added after a handoff no longer gets a dispatch refused. When an applied answer is followed by a refused seat, `continue-handoff` keeps the handoff consumed and gives the run's resume command ([#179](https://github.com/tarmopr/ai-skills/pull/179), issue [#132](https://github.com/tarmopr/ai-skills/issues/132)).

## 0.62.0 - 2026-12-24

- ship-plan, ship-queue, verify-and-fix: a run cut off while it records a hold still names the secret for revoking. No posted text gives the SHA of a commit on a PR's branch (PR body, comments, review replies, questions); only a command for a commit that is not pushed yet does. The reports say why revoking a secret cannot wait, and ask to revoke one found in a text the run could not read; for a PR merged by someone else unread or while held, they ask to check its title, description and commit messages too. When someone else pushed to the PR's branch, the reports name those commits in the chat ([#177](https://github.com/tarmopr/ai-skills/pull/177), [#176](https://github.com/tarmopr/ai-skills/issues/176)).

## 0.61.0 - 2026-12-24

- ship-plan, ship-queue: the warning for a held merge no longer ends early or goes missing. On GitHub the merge names the commit that was read. A hold stays open when a commit was pushed after the read. A PR that someone else merged, also during the review wait, is read for secrets, commits that such a merge left out are reported, and one closed without a merge is read, reported as closed, and reviewed and merged as for the first time once it is reopened. A lessons PR's hold is released only after its title, description and commit messages all read clean. A queued run asks again when its old answer no longer counts, and names what the merge deploys to. The summaries say that a secret in a cleaned field is only to be revoked. A revert whose message cannot be read or amended is reported, and no posted text about a revert says that a secret stands on the base branch ([#175](https://github.com/tarmopr/ai-skills/pull/175), issue [#167](https://github.com/tarmopr/ai-skills/issues/167)).

## 0.60.0 - 2026-12-24

- ship-plan, verify-and-fix: at `balanced`, the `Final review` and `Review round` rows now default to `opus`, `medium` instead of `high`, the security review included. A `thorough` run that downshifts a small diff to `balanced` gets `medium` there too. `fast`, risk diffs and rows the repo sets are unchanged, so at `fast` a large diff's `Final review` stays `opus`, `high` ([#168](https://github.com/tarmopr/ai-skills/pull/168), issue [#137](https://github.com/tarmopr/ai-skills/issues/137)).

## 0.59.0 - 2026-12-24

- ship-plan, ship-queue: a merge is also held for a password, token, cookie or key, or a login in a URL, in a commit message on the PR's branch, or when the messages cannot be read. A lessons PR left for a person gets the same read, and one with such a commit, or with messages that cannot be read, is not merged into the next lessons branch. For a PR merged while held, the report says that the base branch may hold a secret, and after a hold an answer inside a `/loop` prompt authorizes no merge. A revert no longer repeats a secret from the message it reverts, and the report names that commit, and a lessons PR whose branch name could carry a command is not merged into the next lessons branch ([#166](https://github.com/tarmopr/ai-skills/pull/166), issue [#165](https://github.com/tarmopr/ai-skills/issues/165)).

## 0.58.0 - 2026-12-24

- ship-plan: a merge is held when the PR's title or description holds a password, token, cookie or key, or a login in a URL, or cannot be read. The report says what to edit and revoke; for the run's own PR `/ship-plan <run>` then checks everything again and merges once both are clean. A request to merge by hand gets the same read ([#164](https://github.com/tarmopr/ai-skills/pull/164), issue [#161](https://github.com/tarmopr/ai-skills/issues/161)).

## 0.57.0 - 2026-12-24

- ship-issue: the Spec stage lists every channel a rule on what a run sends out must cover, weighs stopping and asking before a rule that undoes git state, checks that a rerun scenario's prompt gives the facts a new rule reads, and probes parsed git output on each kind of change ([#163](https://github.com/tarmopr/ai-skills/pull/163), issue [#162](https://github.com/tarmopr/ai-skills/issues/162)).

## 0.56.0 - 2026-12-24

- Slack posts, and `retro`'s edits and commits, write a password, token, cookie or key, or a login in a URL, as `[redacted]`. A post leaves out the link of a PR or issue whose text on the host holds one or cannot be read, since the link's preview would show it, and the report names where a secret was found. `retro` says which values are left to fill in, keeps the ones a file already holds, and commits neither a file with a change it did not make nor what was already staged ([#160](https://github.com/tarmopr/ai-skills/pull/160), issue [#158](https://github.com/tarmopr/ai-skills/issues/158)).

## 0.55.0 - 2026-12-24

- A review round whose only fixes are behaviour-keeping suggestions reruns the gates only, on a risk diff too, unless one is a security finding ([#157](https://github.com/tarmopr/ai-skills/pull/157), issue [#91](https://github.com/tarmopr/ai-skills/issues/91)).
- At `fast`, a run now fixes a mistake the branch itself added (a typo, a false or stale comment, dead code) when the fix keeps behaviour and has at most 5 lines ([#157](https://github.com/tarmopr/ai-skills/pull/157), issue [#91](https://github.com/tarmopr/ai-skills/issues/91)).
- verify-and-fix uses a `general-purpose` stand-in for a review agent that is not installed, reviews a late gate fix when **Re-review of fixes** asks, keeps a gap open to reviewers unless a ruling accepts it, and finishes what a cut-off `--comments` call left ([#157](https://github.com/tarmopr/ai-skills/pull/157), issue [#91](https://github.com/tarmopr/ai-skills/issues/91)).
- Before it pushes a fix, verify-and-fix compares its unpushed commits with what it read, and holds one that has a person's change until the user takes it back or publishes it; ship-plan checks files git was told to hide before it merges the base branch or a moved PR branch in ([#157](https://github.com/tarmopr/ai-skills/pull/157), issue [#91](https://github.com/tarmopr/ai-skills/issues/91)).
- Passwords, tokens, cookies and keys are written `[redacted]` in the issue, PR and comment text a run adds, and in the specs, plans, logs and commit messages it commits ([#157](https://github.com/tarmopr/ai-skills/pull/157), issue [#91](https://github.com/tarmopr/ai-skills/issues/91)).
- A lessons PR gets no "Merged" comment or Slack mark, and a person's commit on its branch is not pushed until you answer `try again` ([#157](https://github.com/tarmopr/ai-skills/pull/157), issue [#91](https://github.com/tarmopr/ai-skills/issues/91)).
- ship-plan's commits name their files, and ship-queue with keys in the argument looks only at those ([#157](https://github.com/tarmopr/ai-skills/pull/157), issue [#91](https://github.com/tarmopr/ai-skills/issues/91)).
- analyze-run counts the reviewers' yield, and other review rules that read two ways now read one ([#157](https://github.com/tarmopr/ai-skills/pull/157), issue [#91](https://github.com/tarmopr/ai-skills/issues/91)).

## 0.54.0 - 2026-12-24

- ship-issue keeps linked issues in files of their own. Its Spec stage reads the run's issue in full, opens a linked one only when the work depends on it, and names the ones it did not open; with GitHub Issues this uses `jq` ([#156](https://github.com/tarmopr/ai-skills/pull/156), issue [#155](https://github.com/tarmopr/ai-skills/issues/155)).
- On the standard route, the spec's builder check reads each replacement sentence the spec supplies inside its whole paragraph ([#156](https://github.com/tarmopr/ai-skills/pull/156), issue [#155](https://github.com/tarmopr/ai-skills/issues/155)).
- A spec that stops a text from being read or loaded lists each rule in that text and where it is still loaded ([#156](https://github.com/tarmopr/ai-skills/pull/156), issue [#155](https://github.com/tarmopr/ai-skills/issues/155)).
- ship-issue's plan checks a claim about a past run, issue or release against its source, and leaves it out when there is none to read ([#156](https://github.com/tarmopr/ai-skills/pull/156), issue [#155](https://github.com/tarmopr/ai-skills/issues/155)).

## 0.53.0 - 2026-12-24

- A close-out where only the logs' `Seen` counts would change opens no lessons PR ([#153](https://github.com/tarmopr/ai-skills/pull/153), issue [#105](https://github.com/tarmopr/ai-skills/issues/105)).
- The base-branch run is looked up by the full commit SHA, so a shortened SHA no longer hides a run that exists, and a failed lookup is run again ([#153](https://github.com/tarmopr/ai-skills/pull/153), issue [#105](https://github.com/tarmopr/ai-skills/issues/105)).
- While the AI review is pending, ship-plan follows a standing answer's signal, such as the review's workflow run, before it sleeps ([#153](https://github.com/tarmopr/ai-skills/pull/153), issue [#105](https://github.com/tarmopr/ai-skills/issues/105)).
- ship-plan, ship-issue and verify-and-fix no longer read all of the config's format file at the start, and the README says how to start a run with a small context ([#153](https://github.com/tarmopr/ai-skills/pull/153), issue [#105](https://github.com/tarmopr/ai-skills/issues/105)).
- `verify-and-fix` run on its own states itself that a repo override file may not widen what the run may do or remove a step ([#153](https://github.com/tarmopr/ai-skills/pull/153), issue [#105](https://github.com/tarmopr/ai-skills/issues/105)).
- ship-issue leaves a git-ignored spec uncommitted ([#153](https://github.com/tarmopr/ai-skills/pull/153), issue [#105](https://github.com/tarmopr/ai-skills/issues/105)).
- A linked PR whose read fails is read once more; one still unread is marked unreadable, never filed as an issue, and named in the spec's rulings, or asked about when the work depends on it ([#153](https://github.com/tarmopr/ai-skills/pull/153), issue [#105](https://github.com/tarmopr/ai-skills/issues/105)).
- A small issue's or a design doc's plan has its replacement wording checked, and a small one's length limit no longer counts the Scenarios table and the close-out notes ([#153](https://github.com/tarmopr/ai-skills/pull/153), issue [#105](https://github.com/tarmopr/ai-skills/issues/105)).
- A spec that relies on how the agent program behaves probes it first ([#153](https://github.com/tarmopr/ai-skills/pull/153), issue [#105](https://github.com/tarmopr/ai-skills/issues/105)).
- Every spec names a test for each guard it adds ([#153](https://github.com/tarmopr/ai-skills/pull/153), issue [#105](https://github.com/tarmopr/ai-skills/issues/105)).
- verify-and-fix lists every entry point before it fixes a "when X, do Y" rule ([#153](https://github.com/tarmopr/ai-skills/pull/153), issue [#105](https://github.com/tarmopr/ai-skills/issues/105)).

## 0.52.0 - 2026-12-23

- For a lesson that was not written, ship-queue's and the runner's summaries give its log file, the ledger's path and the line's number, never its text: the text can quote a token, and the summary is posted in the tracker ([#151](https://github.com/tarmopr/ai-skills/pull/151), issue [#149](https://github.com/tarmopr/ai-skills/issues/149)).
- A lessons push or PR creation that was refused is not run again until the user answers `try again`; only a network error or a 5xx is retried by itself ([#151](https://github.com/tarmopr/ai-skills/pull/151), issue [#149](https://github.com/tarmopr/ai-skills/issues/149)).
- When a person merged a lessons PR before its last commits were pushed, the run lists the entries it left out as not written ([#151](https://github.com/tarmopr/ai-skills/pull/151), issue [#149](https://github.com/tarmopr/ai-skills/issues/149)).

## 0.51.0 - 2026-12-23

- ship-plan keeps a run's lessons through a cut-off: a lesson written between a red close-out and the last answer reaches the lessons PR, an unpushed commit on the lessons branch is pushed before it is merged, and a resumed run commits only the log edits it can account for, leaves a person's alone and no longer asks about its own ([#148](https://github.com/tarmopr/ai-skills/pull/148), issue [#131](https://github.com/tarmopr/ai-skills/issues/131)).
- An answer to a pending question of a finished ship-plan run sets its ledger back to `Phase: 8` while it is applied, so a run cut off there is resumed ([#148](https://github.com/tarmopr/ai-skills/pull/148), issue [#131](https://github.com/tarmopr/ai-skills/issues/131)).
- A lessons PR left open gets a `Lessons: left open` ledger line, which the queue's, the runner's and a follow-up chain's summary name; a refused merge of it no longer asks mid-run, and its branch stays out of the next lessons PR; a lessons branch whose push or PR creation fails keeps the run at `Phase: 8`, so it can be resumed; a merge that failed on a network error is tried once more; a merge that failed only in its clean-up counts as merged, and on GitHub a PR whose branch another worktree holds is merged with `-R`, so that worktree is not removed ([#148](https://github.com/tarmopr/ai-skills/pull/148), issue [#131](https://github.com/tarmopr/ai-skills/issues/131)).
- ship-queue reads a rerun that a usage limit cuts off as `cut off`, also with an earlier close-out's `Outcome:` line in the ledger ([#148](https://github.com/tarmopr/ai-skills/pull/148), issue [#131](https://github.com/tarmopr/ai-skills/issues/131)).

## 0.50.0 - 2026-12-23

- ship-issue's spec tries `git status` and `git diff` on hidden, ignored, deleted and mode-only files in a scratch repository before it relies on what they print ([#147](https://github.com/tarmopr/ai-skills/pull/147), issue [#146](https://github.com/tarmopr/ai-skills/issues/146)).

## 0.49.0 - 2026-12-23

- verify-and-fix no longer commits an uncommitted change it did not make: a fix that needs such a file waits, ship-plan does not merge while it does (an optional suggestion holds nothing), the run asks the user to commit or stash the change, and takes the fix up once the file is free. A PR comment that waits on it gets an answer. A bot's thread that needs a decision or waits on a file stays open ([#144](https://github.com/tarmopr/ai-skills/pull/144), issue [#143](https://github.com/tarmopr/ai-skills/issues/143)).

## 0.48.0 - 2026-12-23

- ship-issue's spec also names the existing tests a change breaks: those that pin a rule it replaces, and those that mock a whole module from which the changed code imports something new ([#142](https://github.com/tarmopr/ai-skills/pull/142), issue [#141](https://github.com/tarmopr/ai-skills/issues/141)).

## 0.47.2 - 2026-12-23

- ship-plan no longer switches a checkout that someone else is using to a run's lessons branch: on a branch that is neither the base branch nor the run's own, or when an answer would need that switch over uncommitted changes the run did not make, nothing is switched or recorded. An answer also waits while a file that holds its pending entry has such a change, or while the lessons branch's own worktree has such changes or is gone, and the report says how to go on ([#140](https://github.com/tarmopr/ai-skills/pull/140), issue [#138](https://github.com/tarmopr/ai-skills/issues/138)).
- ship-plan's lessons step commits only the files it names, and so does a review fix commit (verify-and-fix), so a change a person has staged in another file is never committed. The lessons step leaves a file that holds a person's change alone and reports its entry; an entry it does not write also gets a `Lessons: not written` ledger line, which ship-queue's summary lists. A lessons branch with no commit of its own gets no push and no PR ([#140](https://github.com/tarmopr/ai-skills/pull/140), issue [#138](https://github.com/tarmopr/ai-skills/issues/138)).
- continue-handoff keeps offering the handoff of a finished run that still waits for an answer ([#140](https://github.com/tarmopr/ai-skills/pull/140), issue [#138](https://github.com/tarmopr/ai-skills/issues/138)).
- ship-queue gives a Done run whose lessons are held back the outcome `done, lessons pending`, says what to free, resumes it through ship-plan, reports answers it could not record, keeps the result of a sub-issue that already ran when the queue stops, and reads a child cut off during its close-out, at `Phase: 7` or `8`, as `cut off` (one cut off while applying answers to a run already at `Phase: done` is not covered) ([#140](https://github.com/tarmopr/ai-skills/pull/140), issue [#138](https://github.com/tarmopr/ai-skills/issues/138)).

## 0.47.1 - 2026-12-23

- The usage report prices a Haiku 5.5 request with a prompt over 100,000 tokens at its higher price ([#135](https://github.com/tarmopr/ai-skills/pull/135), issue [#118](https://github.com/tarmopr/ai-skills/issues/118)).

## 0.47.0 - 2026-12-22

- ship-plan triages a run's follow-ups at close-out instead of filing one issue each: a Suggestion or nit becomes a comment on the open issue on its theme, never an issue; an Important or Critical finding, or any security finding, is added as a line to the open issue on its theme, and only what fits none goes into one new issue ([#134](https://github.com/tarmopr/ai-skills/pull/134), issue [#123](https://github.com/tarmopr/ai-skills/issues/123)).
- A run closes an open issue its merged change superseded, with a comment that links what replaced it and a quote for every part; an issue someone else is assigned to or has started is only named in the report ([#134](https://github.com/tarmopr/ai-skills/pull/134), issue [#123](https://github.com/tarmopr/ai-skills/issues/123)).
- New config section `## Follow-ups` (`Triage: ask | auto`, `Auto-run: off | on`, `Max runs:`) and flag `--follow-ups` on ship-issue and ship-plan: the run applies the triage without asking and ships its own follow-up issue after Done. A follow-up run never starts follow-up runs, and a chain has at most 2. The defaults ask and run nothing ([#134](https://github.com/tarmopr/ai-skills/pull/134), issue [#123](https://github.com/tarmopr/ai-skills/issues/123)).
- The tracker files gain *List open issues*, *Add to an issue* and *Close a superseded issue*; `## Jira` gains `Superseded transition:` and `## Linear` `Superseded status:` ([#134](https://github.com/tarmopr/ai-skills/pull/134), issue [#123](https://github.com/tarmopr/ai-skills/issues/123)).
- New skill `groom-backlog`: a one-off tidy of the open issues that merges issues on one theme, closes superseded and already-done ones and folds minor ones into comments, after one confirmation ([#134](https://github.com/tarmopr/ai-skills/pull/134), issue [#123](https://github.com/tarmopr/ai-skills/issues/123)).

## 0.46.0 - 2026-12-22

- A resumed ship run that still waits keeps its handoff pending or writes a new one; a `ship-plan` answer line names its run (`/ship-plan <run>: …`); a partial answer to a done run asks the rest again; `/ship-issue` at I6 goes by the ship-plan ledger; lessons survive a second close-out and a branch in another worktree; a parked I5 write is retried; the Slack question holds up with no channel, a failed search or a wrong name; OpenCode notes name the skill mention and the unchecked seat; for an issue left open, a `delivered by` PR closes its part once it is merged (this repo's: into the base branch), or on the user's word when it cannot be read, a part in another repo that only a run's own comment names also needs its base branch confirmed green, and the user's answers are posted on the issue ([#130](https://github.com/tarmopr/ai-skills/pull/130), issue [#77](https://github.com/tarmopr/ai-skills/issues/77))

## 0.45.0 - 2026-12-22

- UI scenario runs write no password, token, cookie or key into the results, the report, the ledger or a GIF; the Slack channel question says that the name and id are committed, a private channel's too, marks private ones, never recommends one and says when a search failed, and the answer is copied to the plan, the PR body and issue comments without the channel's name; ship-issue keeps its own reference lines in `links.md`, so a comment cannot pose as a PR line; on GitHub, a named PR's head is fetched into its own ref; when the fetch fails or the head differs it is read once more, then recorded as not verified; a PR whose state the Spec stage cannot read again is reported, not taken as unchanged; a voided plan is deleted only when `git ls-files --error-unmatch` exits 1, run without `-C` so it does not prompt ([#128](https://github.com/tarmopr/ai-skills/pull/128), issue [#74](https://github.com/tarmopr/ai-skills/issues/74))

## 0.44.2 - 2026-12-22

- The usage report no longer takes a `NAME=` inside a heredoc body or a quoted script for a shell assignment, which hid a phase write to `$NAME/ledger.md` in the same command ([#127](https://github.com/tarmopr/ai-skills/pull/127), issue [#84](https://github.com/tarmopr/ai-skills/issues/84))

## 0.44.1 - 2026-12-22

- The usage report again takes the start of a ship-plan ledger that a run wrote to a file of its own in the ledger folder and joined in; 0.44.0 counted that run's first phase under the phase before it ([#126](https://github.com/tarmopr/ai-skills/pull/126), issue [#84](https://github.com/tarmopr/ai-skills/issues/84))

## 0.44.0 - 2026-12-22

- The usage report reads `perl -i` and `printf '%s\n'` phase writes, counts both passes of a replaced plan, leaves gaps over 5 minutes after `done` out of active time, shows peak context and compactions, prices Fable 5.2, Opus 5.6 and Sonnet 5.6 and names unpriced models; ship-plan and ship-issue write `Phase:` with one fixed command and mark phases 5, 7 and 8; a run cut off during the lessons resumes on its recorded lessons branch and PR, and never runs the log upkeep twice ([#124](https://github.com/tarmopr/ai-skills/pull/124), issue [#84](https://github.com/tarmopr/ai-skills/issues/84))

## 0.43.0 - 2026-12-22

- ship-plan checks acceptance criteria before the done status: each result the user's own issue text asks for, in a list or in prose, the plan's acceptance criteria, and every `## Done when` line in the description, also an earlier run's or one added since. A part in another repo, a part left for later, a parked or skipped task, or `Done means:` not met holds the issue open: the Done comment lists the open items, numbered, under "Still open", and the report's Needs you gives each its answer line, `/ship-plan <KEY>: 1 dropped` or `1 delivered by <PR URL>` (or `1 check again`), which finishes it later, also while other runs are open. Another repo's part counts as delivered on your answer, or on your own account's "Merged" comment that names the PR, unless a later comment of yours says it was reverted or that base branch is still red. Batch tickets are judged one by one, the queue and runner summaries name what was left open, and ship-issue parks a criterion a scope cut leaves for later ([#121](https://github.com/tarmopr/ai-skills/pull/121), issue [#109](https://github.com/tarmopr/ai-skills/issues/109))

## 0.42.0 - 2026-12-21

- ship-plan's implementer dispatch says that an attribution line the implementer's own harness reminder gives does not apply to the run's commits, so an implementer on another model keeps the run's commit trailers ([#117](https://github.com/tarmopr/ai-skills/pull/117), issue [#116](https://github.com/tarmopr/ai-skills/issues/116)).
- verify-and-fix tells reviewers to keep a scratch worktree or scratch copy outside the checkout; a gate that failed only on files under such a copy is run again after the copy is removed ([#117](https://github.com/tarmopr/ai-skills/pull/117), issue [#116](https://github.com/tarmopr/ai-skills/issues/116)).

## 0.41.0 - 2026-12-21

- ship-issue's Plan stage checks each existing path a task names with `git ls-files` before writing it; a path that prints nothing is corrected, unless a task creates it or it exists untracked ([#115](https://github.com/tarmopr/ai-skills/pull/115), issue [#114](https://github.com/tarmopr/ai-skills/issues/114))
- Reviewers, the task reviewer included, grade a fixed sleep before an assertion that something changed as Important and ask for the test framework's wait for the condition; a fixed wait stays right only to show that nothing happens ([#115](https://github.com/tarmopr/ai-skills/pull/115), issue [#114](https://github.com/tarmopr/ai-skills/issues/114))

## 0.40.0 - 2026-12-20

- ship-issue's stage dispatch lists the values each stage gets (`blockers` goes to the Plan stage and to the `small` and `design` Spec rows, which write the plan too) and checks that each is filled before dispatching ([#113](https://github.com/tarmopr/ai-skills/pull/113), issue [#112](https://github.com/tarmopr/ai-skills/issues/112))
- The Spec stage may probe a local database other sessions share only as one script in one call: a single transaction that ends in ROLLBACK, with lock and statement timeouts, noted in `spec-notes.md`; an effect a rollback does not undo (other than a harmless sequence gap) or a write that would commit is still a question ([#113](https://github.com/tarmopr/ai-skills/pull/113), issue [#112](https://github.com/tarmopr/ai-skills/issues/112))
- An implementer's report names each test it left failing on purpose with the brief's line that expects it; a failing test the brief does not name is a concern ([#113](https://github.com/tarmopr/ai-skills/pull/113), issue [#112](https://github.com/tarmopr/ai-skills/issues/112))

## 0.39.1 - 2026-12-20

- ship-issue's Spec stage appends its research findings to `spec-notes.md` next to the ledger as it goes and reads that file first, so a stage the user stopped mid-run does not start its research from nothing

## 0.39.0 - 2026-12-20

- The Agent hook's seat check is a floor, not one seat: a ship run's main session passes on Opus or Sonnet at `high` or above and on Fable at `medium` or above; Haiku and lower efforts are still refused. `Session` rows in the config's `## Models` replace that floor, one row per allowed model with its lowest effort, so a repo can pin Opus at `high` or allow Sonnet at `medium`. The refusal names the allowed seats and where they come from ([#111](https://github.com/tarmopr/ai-skills/pull/111), issue [#110](https://github.com/tarmopr/ai-skills/issues/110))

## 0.38.0 - 2026-12-16

- While a ship run is live, the Agent hook refuses every dispatch from the run's main session when that is not on Opus at high effort (not subagents, runner or queue children, or an unrelated session in the checkout). The run then pauses: run `/model opus` and `/effort high`, and type the run's command again to resume from its ledger ([#106](https://github.com/tarmopr/ai-skills/pull/106), issue [#86](https://github.com/tarmopr/ai-skills/issues/86))

## 0.37.0 - 2026-12-16

- A follow-up issue filed at close-out stays in the tracker's default status; only the run's own issue gets the start status ([#102](https://github.com/tarmopr/ai-skills/pull/102), issue [#99](https://github.com/tarmopr/ai-skills/issues/99))

## 0.36.0 - 2026-12-16

- A ship session runs a known code lookup itself (at most two per question, a search cut at 50 lines) instead of sending an `Explore` agent; open questions, wide searches and full logs still go to one agent ([#101](https://github.com/tarmopr/ai-skills/pull/101), issue [#100](https://github.com/tarmopr/ai-skills/issues/100))

## 0.35.0 - 2026-12-16

- A ship runner or ship-queue child is no longer told about pending handoffs, and a ship-queue child no longer uses up the one-time missing-tools report ([#98](https://github.com/tarmopr/ai-skills/pull/98), issue [#97](https://github.com/tarmopr/ai-skills/issues/97))
- `gather.mjs` says when git or gh could not be read, instead of `none`, and cut lists say how many entries are left out ([#98](https://github.com/tarmopr/ai-skills/pull/98), issue [#97](https://github.com/tarmopr/ai-skills/issues/97))
- A `Bash` hook refuses a force push, `gh pr merge --admin` and `--no-verify` while a ship run is live in the checkout ([#98](https://github.com/tarmopr/ai-skills/pull/98), issue [#97](https://github.com/tarmopr/ai-skills/issues/97))
- The `Agent` dispatch hook no longer silently allows everything when the plugin path holds a symlink ([#98](https://github.com/tarmopr/ai-skills/pull/98), issue [#97](https://github.com/tarmopr/ai-skills/issues/97))
- Azure DevOps: a pipeline run is watched by one background command, not one poll per turn ([#98](https://github.com/tarmopr/ai-skills/pull/98), issue [#97](https://github.com/tarmopr/ai-skills/issues/97))

## 0.34.0 - 2026-12-10

- A diff's risk (`## Risk paths`, fan-out in 5+ files, built-in risk classes) picks the review panel and its seats, and a review round never downshifts it ([#90](https://github.com/tarmopr/ai-skills/pull/90), issue [#62](https://github.com/tarmopr/ai-skills/issues/62))
- The security review is a `general-purpose` subagent ([#90](https://github.com/tarmopr/ai-skills/pull/90), issue [#62](https://github.com/tarmopr/ai-skills/issues/62))
- A missing test is Important only for user-visible behaviour ([#90](https://github.com/tarmopr/ai-skills/pull/90), issue [#62](https://github.com/tarmopr/ai-skills/issues/62))
- A cap-round security Suggestion gets a second look at `fast` and `balanced` ([#90](https://github.com/tarmopr/ai-skills/pull/90), issue [#62](https://github.com/tarmopr/ai-skills/issues/62))
- `analyze-run` counts "Important after clean" ([#90](https://github.com/tarmopr/ai-skills/pull/90), issue [#62](https://github.com/tarmopr/ai-skills/issues/62))
- An unknown `--profile` word is not a flag ([#90](https://github.com/tarmopr/ai-skills/pull/90), issue [#62](https://github.com/tarmopr/ai-skills/issues/62))

## 0.33.0 - 2026-12-10

- The ship-issue Spec stage reads a reference the design relies on in the target's own project file or package manifest, and a new "Request binding" probe sends a value that is later redirected to or checked against a list repeated, empty and absent before the spec says how it binds. Jira's *Append the plan* attaches the plan as a file when the user asks, in addition to the description sections and comments ([#89](https://github.com/tarmopr/ai-skills/pull/89), issue [#88](https://github.com/tarmopr/ai-skills/issues/88))

## 0.32.0 - 2026-12-10

- The ship-issue stages check more before they write: the Spec stage checks that a dependency the tracker shows as done has its code on the base branch, names the tests that list the schema when a stored field changes, and checks each named test's assertion helpers, the setup value behind each asserted outcome and the request shapes that reach each refusal branch; the Plan stage reads `blockers.md`'s headings before writing a Scenarios command (dispatch value `blockers`). A review reply that grades a risk states the user's worst case, traced through the code.

## 0.31.1 - 2026-12-08

- The ship-run usage reader counts only a ledger's first-line `Phase:` as a phase mark, so a Ruling that quotes a phase no longer moves the run forward and its cost lands in the right phase ([#83](https://github.com/tarmopr/ai-skills/pull/83), issue [#79](https://github.com/tarmopr/ai-skills/issues/79))

## 0.31.0 - 2026-12-08

- A profile now covers the whole run: at `fast` and `balanced` a `standard` issue that links a design doc or names its seam gets one combined Spec+Plan dispatch (`Spec stage (design doc)`, Sonnet by default) with a builder check, and the Plan stage runs on Sonnet; `thorough` keeps today's two Opus stages. A change on `## Risk paths` keeps `thorough`'s seats in the stages and in review rounds at every level, so a risk-path round 1's `code-reviewer` runs at `xhigh` again. Paper scenario S26 pins it ([#80](https://github.com/tarmopr/ai-skills/pull/80), issue [#61](https://github.com/tarmopr/ai-skills/issues/61))

## 0.30.0 - 2026-12-08

- Ship runs no longer hold a question open on a large session: at ship-issue's I3 batch, a mid-run batch and a close-out that waits (questions, awaiting review, not merged, base branch red), the run posts the numbered batch, writes a handoff whose `resume:` is the answer line, and stops; `continue-handoff` fills the answers in, and the lessons branch is recorded in every mode; ship-issue's I0 treats a ledger ending `Waiting: handoff …` as not live and counts a gitignored plan as committed, and the I3 batch and later blocking questions are one numbered message, never `AskUserQuestion`. On a 5-minute prompt cache (OpenCode) ship-issue and ship-plan also hand off after the Plan stage, before the verify loop and after merge. Paper scenario S25 pins it ([#76](https://github.com/tarmopr/ai-skills/pull/76), issue [#63](https://github.com/tarmopr/ai-skills/issues/63))

## 0.29.0 - 2026-12-08

- Ship runs keep less in the main session: ship-issue reads only stage-prompts.md's `## Dispatch` section and gives each stage a short prompt that points at the file, reads ship-plan's *Reading the logs* by range, settles `Host:` without config-format.md, appends GitHub Issues' linked issues to `issue.md` unread, and asks for a fresh session at I0; UI scenarios go to a dispatched driver at the new `## Models` `UI scenarios` row (default `sonnet`, `high`), beside the gates with `## UI testing` `Beside gates: yes`; paper scenario S24 pins it ([#73](https://github.com/tarmopr/ai-skills/pull/73), issue [#60](https://github.com/tarmopr/ai-skills/issues/60))

## 0.28.0 - 2026-12-08

- Ship runs can be measured: `skills/ship-plan/scripts/usage.mjs` reads a run's Claude Code transcripts from its ledger dir (wall time, tokens by model, phase and agent, waits past the cache lifetime, a cross-check against Claude Code's own cost figure), ship-plan's close-out report prints its usage lines, and the new read-only `analyze-run` skill reports on a run and ends with a draft issue body ([#71](https://github.com/tarmopr/ai-skills/pull/71), issue [#59](https://github.com/tarmopr/ai-skills/issues/59))

## 0.27.0 - 2026-12-08

- A downshift never lowers **Blocks the loop**: Important findings that block at the starting level still block, and a fix that adds or changes behaviour gets one delta review at every level, also in `--comments` mode, uncounted after the cap; S21a replays #40's round 1 ([#68](https://github.com/tarmopr/ai-skills/pull/68), issue [#67](https://github.com/tarmopr/ai-skills/issues/67))

## 0.26.2 - 2026-12-07

- verify-and-fix takes the first word of its arguments as the base branch only when it names a remote branch (a fetch and a remote-tracking ref check); otherwise the config's `Base branch:`, then the host's default, and the rest is the user's instructions; paper scenario S22 pins it, and the repo rules gain the plugin-check warnings, auto-merge after the AI review, and read-only scenario runners ([#65](https://github.com/tarmopr/ai-skills/pull/65), issue [#40](https://github.com/tarmopr/ai-skills/issues/40))

## 0.26.1 - 2026-12-07

- Effort profiles follow-ups: `--comments` measures the level once per call, an unfixed nit gets the follow-up reply at every level, an unknown `Profile:` is recorded as `default`, lessons PRs that lower review depth stay open, and six new paper scenarios (S21i-n) pin the review fixes ([#64](https://github.com/tarmopr/ai-skills/pull/64), issue [#52](https://github.com/tarmopr/ai-skills/issues/52))

## 0.26.0 - 2026-12-07

- ship-plan logs: standalone `verify-and-fix` corrects a failed entry instead of deleting it, corrections are listed as `Corrected:` lines, `1×` probation also needs 10 base-branch commits, a failed standing answer is corrected from the answer given, a deleted standing answer is restored on the same answer, and a contradicted standing answer is ruled or asked like any other question ([#57](https://github.com/tarmopr/ai-skills/pull/57), issue [#39](https://github.com/tarmopr/ai-skills/issues/39))

## 0.25.0 - 2026-12-06

- OpenCode: the `pr-review-toolkit` agents and `/pr-review-toolkit:review-pr` are read from the Claude Code install at start-up, so the ship skills' review agents exist there and follow `claude plugin update`; the first-session report lists the plugin when it is missing ([#56](https://github.com/tarmopr/ai-skills/pull/56), issue [#55](https://github.com/tarmopr/ai-skills/issues/55))

## 0.24.0 - 2026-12-06

- OpenCode V2 support: a plugin (`plugins: ["ai-skills@git+https://github.com/tarmopr/ai-skills.git"]`) registers the skills with notes mapping Claude Code tool names to OpenCode's, and ports the handoff notice, the dependency report and the dispatch check onto OpenCode's hooks; `ship-queue` and runner mode still need the `claude` CLI ([#54](https://github.com/tarmopr/ai-skills/pull/54), issue [#53](https://github.com/tarmopr/ai-skills/issues/53))

## 0.23.0 - 2026-12-05

- Effort profiles `fast | balanced | thorough` set how deep the implement stage and verify-and-fix review; the default `balanced` is lighter than before, and with no `## Profile` lever rows, `--profile thorough`, or `Profile: thorough` with `Downshift: off`, keeps exactly the old depth ([#51](https://github.com/tarmopr/ai-skills/pull/51), issue [#46](https://github.com/tarmopr/ai-skills/issues/46))

## 0.22.0 - 2026-12-05

- Report missing tools and plugins once after install or update ([#48](https://github.com/tarmopr/ai-skills/pull/48), issue [#47](https://github.com/tarmopr/ai-skills/issues/47))

## 0.21.1 - 2026-12-05

- ship-plan logs: read every matching log entry in one `sed` call ([#43](https://github.com/tarmopr/ai-skills/pull/43), issue [#42](https://github.com/tarmopr/ai-skills/issues/42))

## 0.21.0 - 2026-12-05

- ship-plan logs: keep learnings accurate without letting them grow ([#38](https://github.com/tarmopr/ai-skills/pull/38))

## 0.20.0 - 2026-12-03

- refactor: leaner ship skills, wave 2 ([#33](https://github.com/tarmopr/ai-skills/pull/33))

## 0.19.0 - 2026-11-18

- Move ts-rename and csharp-rename into their own symbol-rename plugin ([#36](https://github.com/tarmopr/ai-skills/pull/36))

## 0.18.1 - 2026-11-18

- ts-rename: review suggestions on the per-line error pairing ([#35](https://github.com/tarmopr/ai-skills/pull/35))

## 0.18.0 - 2026-11-17

- Add ts-rename and csharp-rename skills ([#34](https://github.com/tarmopr/ai-skills/pull/34))

## 0.17.1 - 2026-11-11

- fix(ship-plan): apply standing answers before asking the close-out batch ([#32](https://github.com/tarmopr/ai-skills/pull/32))

## 0.17.0 - 2026-11-10

- refactor: leaner ship skills, wave 1 (no behaviour change) ([#31](https://github.com/tarmopr/ai-skills/pull/31))

## 0.16.9 - 2026-11-10

- agent-dispatch hook simplified

## 0.16.8 - 2026-11-10

- agent-dispatch hook: a verify-and-fix run ends with its ship-plan run; a ship-issue run whose checkout is gone has ended

## 0.16.7 - 2026-11-10

- agent-dispatch hook looks only in the session's own checkout

## 0.16.6 - 2026-11-10

- ship-plan: find open runs in every worktree on resume

## 0.16.5 - 2026-11-10

- ship-plan: re-poll docs and lessons PRs before the report; spec notes what shipped

## 0.16.4 - 2026-11-09

- gh search host, Blocks link direction, stage file tails

## 0.16.3 - 2026-11-07

- ci: tests and skill shape check on every PR ([#30](https://github.com/tarmopr/ai-skills/pull/30))

## 0.16.2 - 2026-11-07

- fix(ship-queue): resume re-derives deps; queue rerun --deps replace each key's deps ([#29](https://github.com/tarmopr/ai-skills/pull/29))

## 0.16.1 - 2026-11-06

- fix(skills): every Agent dispatch passes model and effort ([#28](https://github.com/tarmopr/ai-skills/pull/28))

## 0.16.0 - 2026-11-05

- refactor(skills): compact hot-path skill text ([#27](https://github.com/tarmopr/ai-skills/pull/27))

## 0.15.0 - 2026-11-05

- feat(runner): cost and minutes per phase ([#26](https://github.com/tarmopr/ai-skills/pull/26))

## 0.14.0 - 2026-11-05

- feat(ship-issue): smaller artifacts ([#25](https://github.com/tarmopr/ai-skills/pull/25))

## 0.13.0 - 2026-11-05

- feat(runner): ship-plan child from implement on; cheaper verify for small issues ([#24](https://github.com/tarmopr/ai-skills/pull/24))

## 0.12.0 - 2026-11-05

- feat(ship-issue): --small flag; small Spec stage skips brainstorming ([#23](https://github.com/tarmopr/ai-skills/pull/23))

## 0.11.0 - 2026-11-05

- feat(ship-issue): faster small issues and queues — light spec with combined plan, proportionate designs, runner network retry and spec-first queues ([#22](https://github.com/tarmopr/ai-skills/pull/22))

## 0.10.2 - 2026-11-04

- verify-and-fix: lighter later rounds, gate reruns by fixed paths, Wording review role ([#21](https://github.com/tarmopr/ai-skills/pull/21))

## 0.10.1 - 2026-11-04

- fix(runner): find the ship-plan ledger without ship-issue's field; per-child turns and minutes ([#20](https://github.com/tarmopr/ai-skills/pull/20))

## 0.10.0 - 2026-11-03

- feat: opt-in ship runner (headless phase children) and phase-file split ([#15](https://github.com/tarmopr/ai-skills/pull/15))

## 0.9.0 - 2026-11-02

- feat: token wave 1 — model routing, sized reviews, queue child sessions ([#14](https://github.com/tarmopr/ai-skills/pull/14))

## 0.8.1 - 2026-11-02

- fix(ship-plan): retry a recorded refusal once before using its fix ([#13](https://github.com/tarmopr/ai-skills/pull/13))

## 0.8.0 - 2026-11-02

- feat: ship-queue skill ([#12](https://github.com/tarmopr/ai-skills/pull/12))

## 0.7.1 - 2026-11-01

- fix: GitHub Issues tracker minors; neutral C4 example ([#11](https://github.com/tarmopr/ai-skills/pull/11))

## 0.7.0 - 2026-11-01

- feat: GitHub Issues as a tracker ([#10](https://github.com/tarmopr/ai-skills/pull/10))

## 0.6.3 - 2026-10-28

- Plan stage greps a claim about existing code before writing it

## 0.6.2 - 2026-10-27

- Rerun a transient deploy failure once on opted-in environments

## 0.6.1 - 2026-10-26

- Non-blocking approver notes, code-owner wording, poll red flag

## 0.6.0 - 2026-10-26

- ship-plan closes the plan's batch tickets with the run issue

## 0.5.6 - 2026-10-25

- fix: implementer dispatches carry the plan's Global Constraints ([#9](https://github.com/tarmopr/ai-skills/pull/9))

## 0.5.5 - 2026-10-25

- fix: pre-flight ledger lines wait for the branch; Jira tool shapes from the schema ([#8](https://github.com/tarmopr/ai-skills/pull/8))

## 0.5.4 - 2026-10-25

- S11 pins the non-fast-forward rule; ship-plan adopts an Update-branch race ([#7](https://github.com/tarmopr/ai-skills/pull/7))

## 0.5.3 - 2026-10-25

- Parked follow-ups; verify-and-fix pushes name the branch ([#6](https://github.com/tarmopr/ai-skills/pull/6))

## 0.5.2 - 2026-10-25

- Review rule unreadable on a free private repo; security-review from the checkout ([#5](https://github.com/tarmopr/ai-skills/pull/5))

## 0.5.1 - 2026-10-25

- Old evidence path is not a log; /reload-plugins instead of restart ([#4](https://github.com/tarmopr/ai-skills/pull/4))

## 0.5.0 - 2026-10-25

- Repo override files, ## Allowed, and the missing loop behaviors ([#3](https://github.com/tarmopr/ai-skills/pull/3))

## 0.4.0 - 2026-10-24

- Tool-neutral ship skills: GitHub, GHE or Azure DevOps with Jira, Linear or no tracker ([#1](https://github.com/tarmopr/ai-skills/pull/1))

## 0.3.6 - 2026-10-24

- ship-issue, ship-plan: learnings from a shipped issue

## 0.3.5 - 2026-10-23

- ship-issue, ship-plan: learnings from a shipped issue

## 0.3.4 - 2026-10-23

- ship-plan: learnings from a retro

## 0.3.3 - 2026-10-23

- retro skill: turn a session's learnings into tool changes

## 0.3.2 - 2026-10-23

- Pass --hostname to gh api, honour the Slack unfurl standing answer, check post-merge workflows before Done

## 0.3.1 - 2026-10-23

- Check commit trailers before each task review, and prove more spec claims

## 0.3.0 - 2026-10-22

- Subagent model routing: spec and plan run as stage subagents, implementer model per task tier
- Check dependencies, claims and acceptance commands before the spec
- Check generated files and copied code before the PR; simplify the whole branch before verify
- Hold the spec for a docs PR; report the skills each ship-issue stage called

## 0.2.0 - 2026-10-15

- ship-issue, ship-plan and verify-and-fix skills

## 0.1.0 - 2026-10-15

- ship, verify, handoff and continue-handoff skills as a plugin
