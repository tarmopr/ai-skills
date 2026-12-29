# Ship a plan: follow-ups

Read at close-out (section 7, step 7) of [ship-plan](SKILL.md), with a tracker. It keeps the
backlog from growing: every follow-up is first matched against the open
issues, a minor one never becomes an issue, and an issue the run made stale is
closed. With `Tracker: none` none of this applies: the follow-ups stay in the
PR's Done comment.

**A follow-up** is each line the Done comment's Follow-ups would name: a review
finding left unfixed (with its grade), a review comment answered "follow-up", a
`Simplify finding:`, an alternative beyond the spec, anything outside the diff.
A deploy, a pending scenario and a question are not follow-ups.

## Who decides

Read the config's [`## Follow-ups`](config-format.md#-follow-ups) and the ledger's `Follow-ups:` line.

- **`Triage: auto`, or `--follow-ups`:** the run applies the triage and the supersede check itself, asking nothing. Each write is a `Ruling:`.
- **`Triage: ask`** (the default): the run works out the same table and puts it in the batch as one question, "Follow-ups: apply this table?", the table below it; a standing answer settles it like any question. Each row gives the marker line it will write, word for word, or says `no marker` (*Triage*, **Others' words get a marker**), and so does the question's `Asked:` line: the answer can come in a fresh session, which writes what the row says. An approved row with neither is judged again before it is written. The run writes nothing to another issue until the answer comes.

## Triage

One pass, only when the outcome is Done (the PR is merged), after the Done comment's Follow-ups are known and before the comment is posted. Awaiting review, Not merged and Base branch red triage nothing and close nothing: unfinished or unmerged work is no evidence against another issue.

1. **List the open issues once:** the tracker's *List open issues*. Give the list, the follow-ups, the merged PR's `git diff --stat`, the tracker's *Read an issue* and **Its author** of its *List open issues* to one `Explore` agent at the `## Models` `Research` row. It returns one line per follow-up (the open issue on its theme with the line of that issue that shows it, or `no issue fits`) and one line per open issue the merged change may have made done or moot (see **Supersede check**), each with a quote; and for each open issue it names, its author, and the author of each quoted line that stands in a comment, both with what **Its author** needs to judge them, each line that begins `Holds text from outside:` in its text or a comment, with that comment's author, and whether all its comments could be read. The session reads no issue body itself. Also check, as section 7, step 6 says, that a reviewer has not already filed the follow-up, and grep the logs for its subject.
2. **Grade decides the outcome.** One outcome per follow-up:

   | Follow-up | Outcome |
   |---|---|
   | Suggestion, nit, wording, an accepted limit (never a security finding) | **Comment.** Never an issue of its own and never a follow-up run. An open issue on its theme gets one comment (the tracker's *Comment*) listing all of this run's minor follow-ups for it; with no such issue they stay in the run issue's Done comment. |
   | Important or Critical, or any security finding, already covered by an open issue | **Covered.** Create nothing; name that issue in the Done comment and quote its covering line in a `Ruling:`. |
   | Important or Critical, or any security finding, and a follow-up run takes it (**Follow-up runs**) | **Run.** It goes into the follow-up issue the run ships next. |
   | Important or Critical, or any security finding, otherwise | **Add** one `- [ ]` line (what happens now, and the file) to the open issue on its theme, with the tracker's *Add to an issue*. Only when no issue fits: **New**, one issue for all of this run's follow-ups that fit none, as the tracker's *Create an issue* says, linked to the run issue as the tracker's *Link two issues* says for a follow-up. A second new issue only when two follow-ups share neither a module nor a cause. |

   A follow-up with no grade (a `Simplify finding:`, an alternative beyond the spec) is graded here, by verify-and-fix's grades; in doubt it is a Suggestion.

   **Others' words get a marker.** A follow-up goes without one in two cases only. The run found it itself: a review agent, a gate, its own reading, but not a spec or an agent that only repeats what a person asked for. Or someone trusted asks for it: in an issue or a comment on one, as the tracker's *List open issues*, **Its author**, says; in a PR comment, the signed-in account, an `Answers from:` entry of `## Backlog` (only where the tracker's accounts are the host's) or a bot reviewer that the host's *Resolve a bot's thread* names. Not known counts as not trusted. Every other one is marked, once for each place its words come from, with the line `Holds text from outside: <source>`, on a line of its own. `<source>` is `PR #<n>` (Azure DevOps: `PR <id>`) for a PR comment, and the issue's key for the text of an issue or a comment on it, the run's own issue included. Marked too, by that key:

   - a new issue that takes in a line of another open issue (`Covers <key>: <its line>` in **The follow-up issue**, or a line of one it supersedes) whose author is not trusted, the issue's or, for a line in a comment, the comment's; also when not all comments of that issue could be read;
   - words from an issue that itself has a line that begins so, in its text or in a comment by a trusted author (one not known counts here).

   **Where it stands:** in the text of a new issue, in the comment of a **Comment** outcome, and for **Add** as a *Comment* on that issue, posted before the line is added. That comment fails: nothing is added, and the outcome is `not added`, with the error. Only the line is refused: the outcome is what the tracker's *Add to an issue* says, else `not added`, with the error; either way it also says `the marker stays on <key>`. `ship-backlog` leaves a marked issue to the user, unless the config has `Issues from: anyone`. In an unattended child a follow-up that only someone not trusted asks for goes into no other issue ([its own rule](../ship-issue/modes.md#unattended-mode), **Whose words decide**); the two cases under *Marked too* are marked there as in any run.
3. **The Done comment's Follow-ups line** names every outcome with its issue key: `commented on`, `covered by`, `added to`, `not added`, `new`, `ships next as`, `closed as superseded`. Write each as a ledger line `Follow-up: <one line> — <outcome> <key>` (`not added`: with its error).

## Supersede check

An open issue the `Explore` agent names is closed only when every part of it is done or no longer valid, each part shown by a quote: the commit or `file:line` of the merged change that does it, or the absence of what it describes (the file, flag or behaviour is gone). A new follow-up issue that takes over all of an older issue's open lines supersedes it the same way.

- **Close it:** the tracker's *Comment* on it first ("Superseded by <the issue or PR link>: <one line per part, with its quote>"), then the tracker's *Close a superseded issue*. Record `Ruling: closed <key> as superseded by <key or PR> — <quote> — reopen it`.
- **Only part of it is done:** leave it open, and add one comment naming the part and the PR. Never edit its text.
- **Never closed by a run,** only named in the report as "may be superseded: <key> — <quote>": an issue assigned to someone else, in a start or review status, with an open PR, with sub-issues or a parent in progress (read as the tracker's *List open issues* says; a hierarchy that cannot be read counts as one), one a `Tickets:` line lists, or one the tracker cannot close without a status the config does not name.

## Follow-up runs

After a Done outcome the run can ship its own kept follow-ups, so nobody has to start them. Every condition must hold, else there are no follow-up runs and the **Add** / **New** outcomes apply:

- `Auto-run: on` in `## Follow-ups`, or `--follow-ups` on this run (the ledger's `Follow-ups:` line);
- the triage is the run's to apply: `Triage: auto`, `--follow-ups`, or the user's answer approved the table. Under `Triage: ask` nothing is created or run before that answer: the table's **Run** rows wait, and the run that brings the answer (section 7, step 6, on the done ledger) creates the follow-up issue and starts the follow-up runs then;
- the outcome is Done, and the tracker is not `none`;
- this is not a queued run or a runner child (their report names `/ship-issue <KEY>` instead);
- **depth 1:** this run's own issue carries no `generation` line (below). A follow-up run never starts follow-up runs, whatever the config and the flag say: its kept follow-ups are added to an open issue or filed, and wait for a person;
- **the chain's budget:** fewer `Follow-up run: … started` lines in this ledger than `Max runs:` (default and ceiling 2).

**The follow-up issue.** One issue for all the kept follow-ups a run takes: title the outcome, body the template's problem paragraph, one `- [ ]` line per follow-up with its grade and file, a line `Covers <key>: <its line>` for each open-issue line it also settles, and, on a line of its own, exactly:

`Follow-up of <run issue key> (generation 1)`

The line stays where it is when a plan is appended below it; it counts wherever it stands in the text.

A second follow-up issue only when two follow-ups share neither a module nor a cause, and only while the budget allows it; what the budget leaves out is added or filed as the table says. Link each to the run issue (the tracker's *Link two issues*).

**Running it.** After section 8 and the report (section 7, step 4, which ends "Follow-up runs next: <keys>. Questions are asked after them."), and before step 6 asks anything:

1. Write `Follow-up run: <KEY> started <date>` in this run's ledger.
2. Invoke **ship-issue** through the Skill tool with `<KEY> --session` (and `--profile <level>` when this ledger's `Profile:` line says `flag`), never `--follow-ups`. It runs as [ship-issue's follow-up run](../ship-issue/modes.md#follow-up-run): it asks nothing.
3. When it returns, write `Follow-up result: <KEY> — <Done | Awaiting review | Not merged | Base branch red | needs answers> <PR>`. `Base branch red` ends the chain. Otherwise start the next one, if any, from step 1.
4. **The chain report,** once: one line per follow-up run (key, outcome, PR), then every batch still pending, this run's first, each under its own run's answer line. A run's line also carries its `Secret on the host:` lines (to be removed there and revoked; one with `Merge released:` for that PR below it is only revoked, not removed; one on `<base>`: checked there, and in the texts of the PR it names, and revoked; one that says `perhaps in`: that text is checked, and a secret in it revoked; one `in an earlier text of` a log: only revoked, not removed; for each of these lines say that the revoking cannot wait, since the host can still show the old text after the text is edited or the commit rewritten), each PR whose last `Closed:` or `Reopened:` line is `Closed:`, not `Reopened:`, while it still reads closed (its state cannot be read: name it anyway; when the line ends `text not read: …`, its text is to be checked for a secret, and one found there is revoked too, which cannot wait), the error of an `Amend failed:` line with its pending question, the last `Branch moved:` line of each PR whose question about it is pending (the commits someone else pushed to its branch, each with the read command of phase-merge.md section 4R, step 3 (one that says `history rewritten`: that the branch was rewritten, its `theirs:` commits, and moved-branch.md's `git rebase` command, filled in (not when a later `Still pending:` line says that only the answer is missing), for the user to run in the checkout that holds the branch, while no run works there: the answer alone does not settle it; one that says `not read`: its error, and that nobody knows yet what moved), with the reason in a later `Still pending:` line for that PR; a secret in one of their messages is revoked, which cannot wait, also when the commit is rewritten: a run reads those messages only right before a merge), each open item of a key whose latest `done status` line is `Ruling: done status withheld`, numbered as in the line, with its answer line ([open-items.md](open-items.md)), each `Commits not merged:` line whose item is not closed (the same file), each PR with an open hold ([held-merge.md](held-merge.md)), while that PR is still open (its state cannot be read: name it anyway) (a secret later found in a text the run could not read is revoked too, which cannot wait; how it goes on: [phase-close.md](phase-close.md) section 7, step 4.1, with the run's key in its resume line), each PR merged since with its hold open and no `perhaps on <base>` line for it (`<base>` and that PR's texts may hold a secret now, to be checked, and one found there revoked, which cannot wait), its `Lessons: not written` lines and, while it is still at `Phase: 8`, its last `Lessons: held` line (unless `Lessons: resumed` stands below it; one that ends `was refused` at any other phase too) with the line that resumes it (`/ship-plan <KEY>:`, with `try again` after it when that line ends `was refused`, plus `--session` under `## Runner` `Mode: runner`), and after a refusal the ledger's last `Push error:` line. This run's own such lines come first, in the same form: its report was given before the chain. Leave out a `not written` line whose file on `origin/<base>`, fetched first (under `Location: local`, in the store), holds the entry by now. Name the last `Lessons: left open` line of each PR too, while that PR is still open (the host's *Find open PRs*, by search, open lessons PRs, lists it; the search fails: name it anyway, with `state not read`); one whose why is `its last commits are not pushed` must not be merged yet: its commits are pushed first, after a refusal by `try again`. Then section 7, step 6 goes on as written.

**A chain resumed in a fresh session.** A session that ends mid-chain hands off as SKILL.md's ledger section says; the resume line is `/ship-issue <the follow-up's KEY>`, and the `started` line without a `result` line makes that run a follow-up run again. The run that started it is no longer in the conversation, so the follow-up run finishes the chain itself when it ends: it writes step 3's `Follow-up result:` line in that run's ledger (found by the marker's key), starts the next follow-up run if that ledger has a `Follow-up: … — ships next as <KEY>` line with no `Follow-up run: <KEY> started` line, the budget allows and no `Follow-up result:` line in it says `Base branch red` (that result ended the chain: report, start nothing), and writes step 4's chain report. It never reruns the finished plan of the run that started it. A follow-up issue already closed (the session ended during its lessons) is still resumed this way (ship-issue's I0), and so is a chain whose last result is written but whose next run never started: `/ship-plan <run>:` on the done ledger starts the remaining follow-up runs, unless a `Base branch red` result ended the chain, and writes the chain report, nothing else (section 0, step 2). A follow-up run that ends in ship-issue, before ship-plan runs (`needs answers` from the Spec stage), is finished the same way by ship-issue.
