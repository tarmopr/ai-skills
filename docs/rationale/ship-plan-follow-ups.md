# ship-plan follow-ups.md: rationale

Reasons behind skills/ship-plan/follow-ups.md, the `## Follow-ups` config section and the `groom-backlog` and `create-issue` skills. It also holds the reasons behind skills/ship-plan/placement.md and hooks/issue-guard.mjs. Read when changing a rule, not when running the skill.

## The problem

Every ship run keeps its scope and leaves one or two follow-ups. Each became an issue, the only check was a duplicate search, and nothing merged or closed older issues, so the backlog only grew. Each follow-up also needed a person to start it.

## Triage

- Why the grade decides: a Suggestion or nit costs a spec, a PR and a review to ship on its own, more than it is worth; as a comment on the theme's issue it is done when that issue ships, or never. An Important or Critical finding, and any security finding whatever its grade, is real work and is kept. A security Suggestion is kept because one left as a follow-up once came back from another reviewer as Important.
- Why an open issue on the theme gets the line, and a new issue is the last choice: one issue per theme can ship as one PR; one issue per leftover cannot be planned and is never picked up.
- Why one new issue per run at most (two only for unrelated modules and causes): the count of new issues a run may add is the growth rate of the backlog.
- Why the marker rule names what goes without it: while the rule listed what gets one, review after review found another way in for a stranger's words (a comment on another issue, one on the run's own issue). Why at all: a run files and edits issues from the user's account, so the check of the author alone would pass a stranger's words. The marker stops `ship-backlog` only: with `Auto-run: on` or `--follow-ups` the run still ships its own marked follow-up issue. Why each comment is read again at the triage: a spec or a ledger names only the author, and an edit can come after the first read. On GitHub anyone with write access can edit a comment, a PR comment and a bot's too, so an edited one gives nobody's word; the cost is a marker on what the user asked for in a comment of their own that they edited. In Azure DevOps the read shows an edit but not who made it. A marker line counts also in an edited comment: there the edit can only hold an issue back. Under `Triage: ask` the row holds the marker line, because the session that knows whose words they are is often gone when the answer comes.
- Why one `Explore` agent reads the open issues: the session reads little itself, and a list of 100 issues would stay in its context for the rest of the close-out.
- Why `Triage: ask` is the default: writing to issues other than the run's own widens what a run may do, so a repo opts in, as for every loosening change.
- Why no posted comment has the error of a follow-up's failed write (#209), and why each one stands under **Needs you**, also when its outcome stands: a queue's, a runner's and a chain's summary name only what the texts tell them to, so an unlinked or unclosed issue went unseen there. The error's text is the tracker's and can quote what the comment must not hold, and more people read the tracker than the ledger. The same reason keeps a lessons entry's text out ([ship-plan-lessons-held.md](ship-plan-lessons-held.md), #149).

## Supersede check

- Why every part needs a quote: closing an issue on a likeness loses work. A commit, a `file:line` or the absence of what the issue describes can be checked by the person reading the comment.
- Why an assigned, started or parent issue is never closed by a run: someone is working from it, and a close would take it off their board.
- Why Jira needs a named transition: a run uses only transitions the config names, and the done transition would record work under an issue that did none.

## Follow-up runs

- Why depth 1: a follow-up run leaves follow-ups too. If each could start its own run, a chain would never be sure to end. A follow-up run's kept leftovers go to an open issue and wait for a person, who can ship that issue as a new chain.
- Why the marker is a line in the issue's text: it survives sessions, checkouts and a later manual `/ship-issue`, where a ledger line would not.
- Why the marker counts anywhere in the text: ship-issue appends the plan below it, so a last-line check would fail for every follow-up that reached ship-plan.
- Why a resumed follow-up run finishes the chain itself: in a fresh session the run that started it is gone from the conversation, and its done ledger is not resumed, so nobody else would record the result, start the next run or write the chain report.
- Why `Triage: ask` holds the follow-up runs: creating and shipping the follow-up issue before the table is approved would be a write the user was promised a say on.
- Why a slow or failing input is given exactly (#235): the Spec stage of the run that ships the issue sees only the issue's text. #227 said only "one argument of 64,000 characters", and its Spec stage guessed another input than the one measured. Why with a limit: the tracker can be public, and an exact input can be a customer's record or a way around a permission. One that only makes something slow is given all the same.
- Why at most 2 runs: with kept follow-ups consolidated into one issue, one run is the normal case; the second covers leftovers in an unrelated module. The ceiling cannot be raised in the config, so a typo cannot unbound the chain.
- Why a follow-up run asks nothing: the user started the chain to walk away. A question it cannot rule is posted on the issue, and the issue waits in the tracker like any other.
- Why the batch is asked after the chain: a batch ends the session with a handoff, which would stop the chain before it starts.
- Why the chain report lists a follow-up run's `Lessons: not written` and held lines (#138): that run has no report of its own, so they would reach nobody. The same goes for the open items of a withheld done status (#181): they are no question of the batch either, so without them the chain report would say only Done of an issue that is still open.
- Why not in a queued run or a runner child: each runs one named phase or item and ends its turn; the queue and the runner pick the next item themselves.

## groom-backlog

First made for the issues that were filed before the triage existed; it now also sets missing priorities, which the loop, `ship-backlog` (#193), has it do again and again. Without `--apply` or `--unattended` it confirms once before writing, because it changes many issues in one pass, and it copies lines word for word so a merge loses nothing. Every group keeps one open issue (two duplicates would otherwise close each other), a security finding is never `minor`, and a `minor` issue is folded before a merge can turn its lines into tasks.

Priorities, one area and `--unattended` (#193):

- Why `--unattended` writes only empty priorities and milestones: on an empty field nothing is lost, and the user can change the value. A merge, a close, a parent or a changed value needs a person.
- Why a claim in an issue's text is no reason: whoever writes an issue can ask for any priority. Only a quoted effect shows what goes wrong, and for whom.
- Why an issue left alone for a merge can still get a priority: otherwise a sub-issue of a parent in progress would stay empty for ever, and the loop would groom again every round. Another person's issue, and one in a start or review status, gets none.
- Why one grade apart is doubt: a set priority is a person's decision, and only a clear contradiction is worth proposing to change it.
- Why `--priorities` exists: the loop fills priorities often and grooms in full only about once a week, so it needs a cheap form.
- Why the session, not the agents, raises an issue that blocks an Urgent or High one: each agent sees only its own 25 issues. A relation counts from either issue, because a tracker may show it on one of the two issues only.
- Why a merge's raise belongs to the merge row: a picked row then writes only what the table showed.
- Why an unknown flag stops: a mistyped `--milestone` with `--unattended` would write on the whole backlog.
- Why an issue proposed for a close still gets its empty priority under `--unattended`: it stays open, and the loop would otherwise never be done filling priorities.
- Why `Low` is judged before `Medium`: `Medium` would take every nit.
- Why the reading agents only read: their dispatch holds the write step, and they read text others wrote.
- Why the area is only what the list returned: a parent can have sub-issues in another team, project or repo, and a GitHub number from another repo names an unrelated issue here.
- Why one failed page makes an issue not read: the open line that forbids its close may be on that page.
- Why `--priorities` on GitHub also reads the comments of issues set Urgent or High: only the waiting issue shows the relation there, so their blockers would get too low a priority, and `--unattended` never changes it later.
- Why an unread issue is named and never written to: with `--topic` it would look like no match, and the report would look complete.
- Why on GitHub only a collaborator's "Blocked by" comment is a blocking relation: anyone can write an issue or a comment on a public repo, and could raise an issue. The comment counts only when it holds nothing but `Blocked by #<m>` lines and the marker, because a fold copies other people's lines into the user's comment, and a fold comment starts `Folded from <key>:` so that a fold of one such line never passes.
- Why one `Blocked by` comment for each blocker: a PR without its own issue is written as its URL, and in the same comment it would make the `#<m>` lines count for nothing.
- Why a close, a fold, a merge or a new place under a parent looks again: a sub-issue can start, or a PR open, while the table waits or earlier rows are written. A text edited meanwhile is not looked for.
- Why a rule line comes with the issue's line: the rule alone hides what in the issue it was applied to.
- Why others' words get a marker line and may still be merged: a stranger's bug report merged into the user's issue is normal work; only the unattended loop must stop there. On an issue that exists the line goes in a comment, since *Add to an issue* adds one task line and nothing else.
- Why text from an issue goes into a command only as a quoted search pattern: a stranger's text could otherwise run in the shell.
- Why a `Rules:` line beats the blocks raise and the one-grade doubt: the document is the repo's own decision. The session reads it and puts its text in each dispatch, so no agent grades without it, and can check that a rule line really stands in it.

## placement.md (#248)

A backlog that is only cleaned does not show what to work on together. The rules on where work goes stand in one file, so that the groom and the skills that file an issue (#249) can say the same.

- Why a new milestone needs 3 open issues: with fewer, each theme gets its own, and the areas mean nothing. A theme is a parent.
- Why areas come from the open issues and not from the code: an area with no issue is an empty milestone, which nobody asked for.
- Why a milestone that reads as a release is left alone: filling it by topic would promise a date. On Jira a version is always one, so the epic is the area there, and `--milestone` still names a version.
- Why a parent that only groups has no milestone: its sub-issues can be in different ones, and an issue counted twice makes an area look larger.
- Why it has a fixed line: with its last sub-issue closed it looks like any issue, and `ship-backlog` would ship it as work.
- Why an unattended groom fills an empty milestone but creates none: on an empty field nothing is lost. A new area is a decision on what to focus on. It does change the order of issues with the same priority in that loop (not on Jira, where versions rank), so the report names each one.
- Why an unattended groom sets no Jira epic: it is a parent, and `ship-queue <epic>` ships every sub-issue, so a person says what goes there.
- Why only trusted issues go together, whatever the flag: `ship-queue` does not look at the author, and takes the order from the parent's text, so the parent's author counts too. A mark on the row was tried first: under `--apply` nobody sees it, and it missed the parent, a parent found by its name, and lines merged into a sub-issue. So the rule names what may stand there, not the write. The user can still do it by hand. Not looked for: who edited an issue on GitHub. `ship-queue` refuses GitHub Issues, and `ship-backlog` checks the editors itself.
- Why open parents outside the area are looked for: a parent that only groups has no milestone, so `--milestone` never lists it, and each narrowed groom would make another.
- Why only the parent's own status leaves its sub-issue alone: a parent made by the groom always has open sub-issues, so else nothing under it could ever be merged or closed.
- Why a Jira epic needs 3 issues and is not closed because its issues are: it is the area there, not only a parent.
- Why each new parent gets its sub-issues before the next is made, and why its line counts with no sub-issue: a refused link or a cut-off leaves at most one empty parent, and the next groom uses it.
- Why the GitHub reads ask for `parent` and `subIssues`: without the second a parent made by hand looks like any issue, without the first a sub-issue looks like it has no parent. An old `gh` fails there, before anything is made. A server that lacks them answers with an error of its own, which nobody here has seen, so any error that names one of them counts. A timeout does not: it would cost the run its parents.
- Why Linear without a `Project:` has no areas: milestones belong to a project, and the team's issues can be in several.
- Why an issue keeps its parent: a person put it there, and moving it changes two lists at once.
- Why the ship guard still asks before a milestone is made on GitHub: the pre-approved call only reads. All of one table go in one command, so it asks once.
- Why milestones are made in the order to work on them: GitHub shows no order of its own, and *For ranking* uses the number when there is no date.
- Why the names are looked up again right before a create: a run that was cut off, or another session, may have made one by then.

## create-issue (#249)

- Why a skill and not only a rule: an issue filed outside a ship run was looked up by nobody, so the same work was filed twice and with empty fields.
- Why the ship skills read placement.md and do not call the skill: a run has its own rules on what it may ask, and those must stay in force.
- Why the hook refuses instead of reminding: what a hook says on an allowed call reaches the agent together with the call's result, when the issue is there. Once in a session is enough to name the skill, and a second refusal would only cost a call.
- Why the hook reads the transcript for a loaded skill: a ship run makes its own issue before its ledger is there, and a follow-up when the ledger is done, so the ledger alone does not show it, and a groom makes parents with no ledger at all. It reads only when the session has no mark yet, so once in a session without such a skill, and on each create of a session with one. `verify-and-fix`, `ship-queue` and `ship-backlog` are not on the list: none of them looks through the issues for a place.
- Why the reading agent's brief and the look right before a write stand once in placement.md: the first draft of create-issue repeated both, and each copy had lost a part (an unclear comment, a source with a marker line of its own, a target that got a parent since).
- Why a missing fact counts against the issue: the agent of the second draft was not asked who wrote a quoted comment, so a stranger's line could become an unmarked issue of the user's.
- Why GitHub's `--parent` is not used in a create: `gh` makes the issue and then sets the parent (cli v2.103, `pkg/cmd/issue/create/create.go`). When the second step fails it prints only the error, and a second create would make a duplicate.
- Why an issue found after a create without an answer must be the account's own and not older: on a title alone, a stranger's issue would be taken for the run's and shipped.
- Why the skill names what needs no mark, not what does: a list of places (an issue, a mail) always left one out (a web page, a chat, a log).
- Why what the user passes on is the user's: they chose to have it done. Only words kept as someone else wrote them can carry an instruction that the user did not see as one.
- Why a closed issue is not reopened when the fault came back: its text, comments and PR describe the first fix. The new one links it.
- Why a stranger's issue that covers the work is not replaced: closing it would hide who asked. The report says that no loop takes it, so the user can.
- Why an agent's own nit is only reported: the backlog grew by such issues, which nobody asked for.
- Why GitHub's milestone question is gone: a milestone is an area, and the text of the work shows which one fits. One that reads as a release gets no issue by that rule; a follow-up can still get it from the run's own issue.
