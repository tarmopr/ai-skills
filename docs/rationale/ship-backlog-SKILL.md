# ship-backlog: rationale

Reasons behind skills/ship-backlog/ (SKILL.md, triage.md, comments.md, scripts/), its `## Backlog` config fields and the unattended mode of ship-issue and ship-plan. Read when changing a rule, not when running the skill. No real loop had been run when this was written (2026-12-28).

## The shape

- Why a new skill and not a mode of ship-queue: a mode would have been one skill fewer, but ship-queue is long and dense, is built never to wait for an answer, and its latest changes had not been used in a real queue. The loop never uses it.
- Why not a background service: it would survive a closed session and poll cheaply, but needs a tracker API key and much more code. It can come later on the same state file and child contract.
- Why one child per issue: the coordinator's context stays small, and the state is on disk, so any new session goes on.
- Why a script: a lock, limits, a wait and a handoff must not depend on a model remembering them.
- Why one worktree per issue: a blocked issue keeps its ledgers and uncommitted work, the next one starts clean, and the user's checkout stays free.
- Why there is no default limit on issues or cost: the user's decision (2026-12-28). The loop runs until nothing can be executed; `--max` (merged issues only; spec runs with `--questions`), `Max issues per day:` (issues started) and `Max cost per day:` stop it earlier.
- Why it does not stand still at a question: in one repo 17 of 74 ship-issue runs had waited on a batch of questions.

## Comments and permissions

- Why a visible marker: the user is the account that posts every ship comment, so the author tells nothing apart (on Linear the bot fields were empty too). Hidden markup can be dropped by a tracker. Runs the user starts by hand end their comments with it as well, since a blocked issue may be continued that way.
- What the marker leaves open: another Claude session of the user can post an unmarked comment. So a comment counts only when it really answers the question, and the reply quotes the answer taken, where a mistake is easy to see.
- Why a comment never gives a permission: the loop cannot prove that a comment is the user's own. A permission needs a session, or a change the user commits.
- Why people are matched by account id or login: anyone can take another's display name.
- Why an answer is stored in the state before the reply and before the run: a failed call, a lost loop, a crash or a reached limit then loses nothing, no reply is posted twice, and the answer keeps its `Comment` line, by which a child applies it once.
- Why `lastSeen` starts at the first question's time and then moves only with handled reads, never to a newer question's: a comment written during a run would be skipped.
- Why a change of the issue's text settles no posted question: whoever wrote the issue, or may edit it, could settle it after the user had read it. A person who may answer needs one line in a comment for the same.
- Why a confirmed decision is stored as the confirming comment and the loop's own wording: the other person's comment, stored word for word, made everything else in it an answer too, and its author can still change it after the user has read it.
- Why the script writes the answers into the prompt, with `>` before each line: a line in a comment that looked like `Comment <id>, read <time>:` was taken for one, by the script and by the child.
- Why an edited comment of a run holds no question: on GitHub anyone with write access can swap its options, and `1A` then means something else.
- Why an edited GitHub comment is never an answer: anyone with write access can edit it, and `gh issue view` does not name the editor. The baseline then needs only the ids of edited comments, so that each is told once; Linear and Jira give an edit a time and need none.
- Why Jira wants `updateAuthor`: a project can let people edit each other's comments. In Linear only the author can.
- Why an answer to a readiness question goes to the child too: a child that only read the comments, and was not told whose count, could let a stranger's settle what the issue left open.
- Why the reply to an outsider's decision names the account that posts it and nobody from `Answers from:`: "someone from the team" left the outsider, and a teammate who is not on the list, to guess; the entries stand in the config, which can be private, and can be an email address or an id.
- Why someone who may not answer is told only what the issue says: a portal customer, a guest or a stranger can comment where the code is private, and would else get answers from it.
- Why a run's own comment needs the account too: anyone can type the marker, and a stranger's copy of a question would keep it from being asked.
- Why a call that fails twice is never "nothing there": a failed post would count as asked, with nobody seeing the question; a failed read would count as no answer, or as "not posted", and the question would come twice.
- Why `updatedAt` is not noted while an unjudged comment stands beside it: a quiet start would miss that comment.
- Why the script puts the question above the answer: the old rule sent the child to "the comment that asks it", and did not say that the comment must be a run's own; a stranger's could give `1A` another meaning.

## The list and the order

- Why the author counts, and an assignment for nothing: anyone can open an issue on a public repo, and the loop would build and merge it. An issue template's `assignees:`, a default assignee or a guest assigns it to the user without the user. Two rounds of patches for ways to vouch each left a way around, so there is none: the user types `/ship-issue`.
- Why `Issues from: anyone` exists: whether the Linear and Jira connectors name an author is not proven, and without one the loop could take nothing. Only the config sets it, and a wrong value stops the start.
- What the author check did not cover is covered by two more: who edited the text or the title (`backlog editors`, GitHub only) and the line `Holds text from outside: …` on others' words. The marker counts in a comment of anyone trusted, not only of the user: a teammate's groom-backlog run posts it from the teammate's account, and that teammate's edit passes the look at the editors. Not covered: an edit between that look and the read of a later child of the same run, a pause for a usage limit included; an edit by someone else on a source that `groom-backlog` merges, which the user confirms in the table (`--apply` writes without asking), and the same on an issue whose lines a follow-up issue takes over, which is not marked since ship-plan has no pre-approved way to read the editors; words from a comment that a run started by hand puts into its plan: a user chose that issue and gets its PR (an unattended child has **Whose words decide**); someone with write access who deletes the marker line from a comment; an edit of the text on Linear and Jira, where a member's issue is trusted already. A collaborator not in `Answers from:` counts as outside, as for the issues they file.
- Why nobody but the user and `Answers from:` is trusted on GitHub: the list gives no association, and a wider `gh api` entry is not worth it. The editors come from the script, so none was needed.
- Why `backlog editors` refuses a key that names another repo than the one given: it asks the given repo for the key's number, so it would answer for another issue, and an edited one could pass.
- Why a failed look is owed as `edits not read` and not as `not read`: `not read` is cleared as soon as the issue is no candidate, also for one the loop ran, and the look is still owed there. In that round the issue counts as neither ready nor due, so that the loop can still stop.
- Why the look comes before the comments of an issue the loop waits on are judged, and a held-back one's are not: a judged answer gets a reply that says the issue's next run uses it, and no run would come.
- Why a stored `not-ready` stays after `Answers from:` or `Issues from:` changes: it fails closed, and a change of the script is not worth it. A comment, an edit or `/ship-issue <KEY>` gets past it.
- Why the loop notes what it left undone: a stop with `nothing` makes the next starts quiet, and an issue that could not be read, or whose question was held back, would never be looked at again. A read that fails at every start is told once a day, not every hour. It is kept per kind: a second failure overwrote the first, and a question was never posted.
- Why one word per issue (its verdict, status, what is undone, a waiting answer), kept as the user last heard it, decides what is loud and what is told, and not flags for what happened: three rounds of flags each left a case that was never told (an issue undone, then judged `not-ready`) or told at every start (an answer on an issue that is no candidate). Its row in the list is kept beside it, since a new blocker or a cycle changes no word. That a run ended or a comment was posted is kept until a stop tells it, beside the loop and not in it: a session closed between a merge and its stop took it along, and the merge was never told. It is kept by issue, so that the next summary names what shipped.
- Why an answer found before a quiet end takes the round on to the triage: after the stop its word is known, and the next start is quiet.
- Why comments are read before a quiet end: on Linear an edited answer does not move the issue's `updatedAt`.
- Why in doubt an issue is ready: ship-issue researches it and applies its own rules for what it may decide. Triage asks only about what the issue itself names as undecided, and quotes the line.
- Why `Max new questions:`: an unclear backlog must not get a hundred comments.
- Why a set priority is only ever proposed: it is a person's decision.
- Why the triage agent runs only when something is new: else the stored verdicts give the order, and an hourly start costs little.
- Why the issue's own PR is read by number once the ledger or the state names it: the run's lessons PR, or another PR that mentions the key, was taken for it, and an issue merged by hand or closed by the integration was then never finished.
- Why an issue with another open PR is not gone on with: `held` sees only this machine's ledgers. A teammate opened a PR for a blocked issue, the user then answered, and the child would have taken over that PR or opened a second one beside it. The look right before the run covers a PR opened after the list was read.
- Why such PRs stand in `others` and never in `url`: with no ledger left, the PR in the state counts as the run's own, and a listed one would have passed for it. One on the ledger's own branch is the run's: a child killed right after it opened its PR had not written the number down.
- Why a PR that names the key only in its body counts only when it names no other issue: the loop's own PR for one issue mentions related ones, and each of those was set aside.
- Why it gets the status `reassigned`: an `interrupted` issue makes every start loud, one set aside is told once and then only when something changes.
- Why only a `note` that gives `pr`, or a child that starts, marks a PR change as heard: comments, the title or the label are noted first, and a merge by hand was forgotten before anyone acted on it.
- Why a `held` issue does not make a start loud, and why a comment on one the loop has asked on does: else every push by the person working on it sends a notification each hour; but the user's "go on with it" must be read.
- Why only the conversation comments of those who may answer move `talk`: anyone can comment on a public PR, and each change pays for a child. Reviews all count.

## When a run is blocked

- Why the handoff is written before the wait, by the script: a session closed during the wait loses nothing, a script cannot forget it, and the user can go on by hand from its `resume:` line.
- Why the wait is at most 90 minutes in all, also with a larger `Answer wait:`: each reply starts the first time anew, and the other issues must go on.
- Why no automatic retry after a block: the same failure would repeat. Someone who can answer says `retry`.
- Why a `not-merged` run is treated as blocked: with no PR, or one closed unmerged, nothing changes that the loop would see, so it was never looked at again.
- Why `done` with a PR that reads not merged becomes `not-merged` and not `merged-open`: as `merged-open` it would count as shipped and nobody would look at the PR again.
- Why `handled` is noted before any stop: a later start would act on the old result again (a weekly usage limit would stop every new loop), and after `stop` the note is refused.
- Why there is no wait after a `limit`: no run could follow the answer in this loop, and the comment must not promise one.

## The base branch

- Why the answers of a `base-red` issue are judged first, and one that has them goes on while the base is red: the answer can be what makes the base green (a rerun of a known transient failure), and it was never read.
- Why a read that works and finds no run counts as green: a repo whose workflows run only on PRs, and a failed validation, leave no base run, and the loop then stopped at every start.
- Why it goes on by itself only once: a child that ends `base-red` on a green base would be started, and reported, at every hourly start.
- Why a red run is told once and a failed read once a day, with the text of a silent stop copied unchanged: a new red run is news. While each silent stop wrote a new time, an hourly start never told it.
- Why only a push run counts: a red nightly or manual workflow is not a red base.

## Limits, waits and the lock

- Why a start that ends before there is a loop notifies: on a schedule nobody reads its chat, and a lost sign-in would go unseen.
- Why `stop` decides whether the user is told: a daily limit, or a list that cannot be read, notified at every hourly start. The script leaves words with a digit out of the reason, since a cost or a request id made each one new; the status after `HTTP` stays, or a lost sign-in (401) would hide behind an outage told that day (502).
- Why a `run` and a `wait` renew the sign of life each minute: a run or a limit wait lasts hours, and a held lock with no sign of life would look the same. `stale` therefore means a reused pid, or a child whose script died.
- Why an unknown `Max …` line in `## Backlog`, or a limit without a value, stops the start: `Max cost per dya: 5` would mean no limit.
- Why the script sleeps through a usage limit: the coordinator shares the limit, so it could not. The reset time comes from the stream's `rate_limit_event`, not from the message text, and a fresh child starts, not `--resume`: after hours the old session's cache is gone and the ledgers hold the state. A reset more than 6 hours away ends the loop instead. With no reset time in the stream (or one past, or over 8 days away) the script tries again every 30 minutes, with no bound.
- The usage-limit message that was not recognised: `isLimitError` returned false for "You've hit your 5-hour limit · resets …" and for the weekly one, so such a child counted as cut off by a limit only when its error also held `rate limit rejected`. The ship runner shares the code, so the fix is there.
- Why the sign of life is 30 minutes and not 15: the triage and a full groom run without a script call. A person can take over sooner, after a question; a scheduled start never does.
- Why `held` is never taken over while a process or child lives, and only the user removes the lock: after a restart the pid can belong to another program, and a script cannot tell safely.
- Why `Max issues per day:` counts issues: going on with one started in these 24 hours is no new one.
- Why an unknown cost stops the runs instead of counting an estimate: any number would be made up, and a limit that can be passed is none. It ends after 24 hours; a child that never started, or that `claude` refused before a session began (an option it does not know), cost nothing: else a broken install would block a day. A child that was killed after a result line told only a part of its cost: that is unknown too.
- Why a second try that a limit refuses ends as `no-result`: left as `interrupted`, the issue would go first in the next loop, hang again and block every run for another day.

## The script and its limits

- A child runs as the same user and can write `state.json`: the values that reach a prompt, a command or a path are checked at each use (a base branch name starting with `--upload-pack=` ran that command), the permission mode is the narrower of the loop's and the config's at each run, and unused answers are kept in the git dir, checked by hash. So are the questions with their answers: what stands in `state.json` is put back from there, so an answer or a question that no `note` wrote never reaches a prompt. Whose issues and whose answers count is, as for the mode, the narrower of the loop's and the config's. This narrows what a child can forge; it does not prevent it: it can still edit the config, or forge a file in the git dir together with its hash.
- Why no `questions` are noted while a run or a wait lives: whatever such a note left for later in a file, a child could write too. `state` prints the guarded copy for the same reason: a session that reads a forged answer there could note it as the user's.
- Why `tidy` looks, copies, looks again and only then removes, and never uses `--force`: git deletes ignored files without asking, and drops a worktree's registration also when the removal fails.
- Not built: after a limit or network wait inside one run, the next child starts without looking whether a person changed the ledgers meanwhile. An ignored file made between `tidy`'s second look and git's delete is lost.
- Why a long `state` goes to a file and is indented: `state.json` skips the check of its questions, and one long line cannot be searched by key.
- Why one `log` call writes one line: `log.md` is read back as state, and a quote's line break made a line of its own. A refusal would be a wrong call, which twice stops the loop.
- Why the start of a loop tidies only the kept worktrees with no unhandled result: the ledger in the worktree names the PR that the check of the result reads.

## Unattended mode

- Why "queued mode, except …": runner mode already builds on queued mode this way, so queued mode's text stays as it is.
- Why its own variable, `SHIP_UNATTENDED`: the runner's child launcher sets `SHIP_RUNNER`, which puts a child in runner mode. The three hooks that know a headless child learned the new one.
- Why `ship-backlog/` is not among the ledgers by which the dispatch hook sees a live run: every other session in the main checkout would get the model and effort rule.
- Why a comment's answers are marked used (`Answers used:`): a cut-off child is started again with the same prompt.
- Why a child never ends its turn while its subagent works: that ends the run. It was seen: a run stopped with its Spec stage still going.

## Questions first

- Why a mode of the loop and not a skill of its own: a separate skill would repeat the list, the order, trust, comments and the lock. Why not ship-queue's runner with its specs first: it goes on to build in the same run, knows only the sub-issues of one parent and takes no answers from comments.
- Why the flag of each `run` must agree with the loop's area: a child can write `state.json`, and a session can forget which kind of loop it runs. With two sources that must agree, neither alone turns a questions loop into one that builds. After a compaction that no longer holds: the session then has the kind of loop from the state too.
- Why no handoff, notification or wait for each issue: the list at the end is what the user reads.
- Why an issue that names an open decision gets its spec run and no readiness question: the readiness question would be answered, and the spec's own questions would only then come.
- Why the list's numbers are translated before an answer is stored: the child knows only the issue's own numbers.
- Why typed numbers are read against the list this session showed, not the newest one on disk: each list is numbered anew, so against another loop's list an answer lands on another question. Only when a compaction took that loop's id is it looked up, and the reply then names the list, so that a wrong one shows.
- Why a summary still owed after a questions loop gives the list first: the summary leaves out what the list says, so a compaction between the stop and the list would end the loop without its questions.
- Why the list has a table with a row for each state of an issue: a question that was not posted, or whose comment was not read, is not in the state's `questions`, and a list that went by those told the user that nothing was open. A row for "all others" then told of an answered issue that it was still open, since `pending` is written only when a run ends (three review rounds of #203).
- Why the stop after typed answers can bring a whole summary: `stop` marks everything as told, also what a loop closed before its own stop left behind, whether it ran an issue, posted a question or was cut off.
- Why the script keeps every text of a message typed in the chat: one message answers several questions, each with its own text, and such a message is never edited, so a second text is never a newer version of the first.
- Why there is no default `--max`: as for the loop, the user's decision of 2026-12-28 (*The shape*).
- Why the list's table says of an issue set aside, held, with a PR or done only what is not posted, not read or waits for a command, and counts an answered readiness question only on a ready candidate: the next loop builds no issue while it is set aside or held, and none that waited only on its readiness and is no candidate (triage.md, *Set aside*, **`held`**, *Ready*), and the summary says what each needs (#221).
- Why an answer typed to a held issue's question is stored, though triage.md notes nothing from such an issue's comments: a comment stays on the issue and is read once it is free, but a typed answer is gone with the session. No reply, as someone else works there. The rest is stored as for any issue: with its old verdict, an answered readiness question would never be read again (#221).
- Why ship-plan stops a spec-only run itself, though ship-issue never invokes it there: a second bar before a merge. Why no `allowed-tools` line for its `printenv SHIP_SPEC_ONLY`: a run does not widen what a skill pre-approves. ship-issue, where such a child starts, pre-approves the same command for the turn, and a refused one is read from the prompt (#221).
- Why the comment of a spec-only run says that the next plain loop goes on to build and merge: the loop that asks builds nothing, and someone who takes that for the whole of it would answer without knowing that the answer leads to a merge (#221).
