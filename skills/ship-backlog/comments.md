# Questions, answers and blocked runs

Read by [SKILL.md](SKILL.md) when an issue the loop waits on has `questions`, or when a run is blocked. `<dir>`, `backlog` and *takeable* are as there.

## Who can answer

- The user, and each entry of `Answers from:` that has the right form, as the tracker's *Read new comments* matches them: by account, never by a display name.
- Anyone else gets an answer to what they ask. When they give a decision, the reply says that it needs the word of the user, named as the account that posts it (no `@`), or of someone the user has listed for it: never a name, email address or id from `Answers from:`. One that is no option of the question yet is added to it as one, in the loop's own words: one sentence that says what would be done and quotes nothing, in the reply and in the question's `text` in the state.
- A comment with the marker or an id in `ownComments` is the loop's or a child's: never an answer, whoever its author is.
- **An unclear one** (*Read new comments* says which) is taken as anyone else's, whoever its author is: never an answer, `go on` or `skip`. When its author may answer, the reply to it only asks, once per comment, for a new one: its decision is not put as an option to confirm.

**What a reply may hold,** within what the tracker's *Comment* allows any comment, on a public issue above all:

- **To anyone who may not answer:** only what the issue itself says, its text and its comments, and whose word a decision needs, as above. What they do not say: "someone from the team has to say that".
- **To someone who may answer:** also what its PR, the files tracked on the base branch, and the run's own spec, plan and ledger say. What they do not say is "not known here".

An `Explore` agent that looks something up gets the allowed sources in its prompt, and that it reads no other.

**What is kept,** by `note`, right after a question is posted or found:

- `status` when it changed, `title`, `url`;
- `questions`: one entry for each question, with the number it has in the comment; an answered one stays until the issue's next run has ended: `{"n", "text", "for", "command", "answers": []}`. `text` is the question with its lettered options where it has them, worded as the run's comment has it and with any option added since (*Who can answer*): the child reads `1A` by it. `for` is `"triage"` for a question about readiness, `"session"` for what needs a permission (`command`: what its comment gives to run), else `"child"`. A block with nothing to answer is one `"child"` entry: what to put right. Each open item of a withheld done status (`merged-open`) is one too, by its number in the comment, also with `pending` empty;
- `askedAt` and, when the issue has none yet, `lastSeen`: the creation time of the question comment, of the oldest when there are several. After that `lastSeen` only moves with a handled read, never to a newer question's time;
- `baseline`, on GitHub only, when the issue has none yet: the comment ids *Read new comments* names, read right after the question was posted;
- `ownComments` and `updatedAt`, as for every write.

**A call that fails** is made once more. Then:

- **A comment is not posted:** its text stays in its file, `note` `{"undone": {"not posted": "<file>"}}` ([triage.md](triage.md), *Left undone*), and the next notification and the summary say so. It is asked only when it stands on the issue: nothing of *What is kept* is noted for it, and no wait starts. The next round posts it, on a takeable issue (a readiness question: one that **Others' words or edits** does not hold back either) and unless a run's own comment there holds it by now, then notes what is kept.
- **The comments are not read:** nobody knows what stands there. That is never "no answer" or "not there": nothing is posted that may stand there already, no step 7 starts, and `undone` gets `comments not read`. The next round reads them again, also without `questions`, and does what waited for them.

## Judge a comment

Read with the tracker's *Read new comments*, from `lastSeen` and `baseline` as the state has them. There is a new one: first **The look comes first** ([triage.md](triage.md), *Issues the loop waits on*); held back, or the look failed: nothing below is done.

**First the question itself.** *Read new comments* leaves the loop's own comments out, so look for them by `ownComments` in what its call returned: was the newest comment that asks the question edited? GitHub: its `includesCreatedEdit` is true. Jira: its `updated` is later than its `created`, and `updateAuthor` is not the signed-in account or not given. Linear: only its author can edit it, so no. An edited one is no run's own any more (the tracker's *Comment*): post it anew from the state and `note` what is kept. A new comment that answers the edited one answers nothing: the reply says that the question was changed and stands below again.

Then judge each part of a comment on its own. **For anyone who may not answer only "Asks something back" holds;** a decision of theirs becomes an option at most (*Who can answer*), and nothing of theirs is stored.

| What it does | What the loop does |
|---|---|
| Answers a question | Store it with that question. All answered: the issue is due |
| Answers some | Store those. Reply which are left, and what is still needed |
| Asks something back | Answer it, by *What a reply may hold* (an `Explore` agent on the `Research` row, when it needs a search). Repeat what is still needed |
| Answers, but does not settle it, or depends on something asked in the same comment | It is no answer yet. Reply why, and what would settle it |
| Answers all, and also asks something that no answer depends on | It is an answer. The same reply answers the question; the run does not wait |
| Says that a block is put right (`retry`, "fixed, try again") | The answer to that block, whatever the words. With only `"session"` entries open it answers nothing: reply with the command to run |
| Says to skip or postpone | `note` `{"status": "skipped"}`; the `questions` stay. Reply that it is not taken again until someone who can answer writes `go on` here |
| Says to go on with a skipped one | It comes back ([triage.md](triage.md), *Issues the loop waits on*, **Set aside**). Then judge the same comment as any: `go on` answers a block, not a question, so with one still open reply which |
| Gives a permission | Not an answer, to nothing. Reply that a comment cannot give it, with the command to run in a session |
| Is not about the question | Nothing |

- **An answer settles its question and nothing else.** A product question (what the software should do, access or price included) is settled by a comment. A permission is not: a merge that `## Allowed` does not cover or a new try of a refused one, keeping commits someone else pushed, releasing a held merge, loosening the config, anything under `## Never do` or on ship-plan's "Not authorized" list. "1A, and you may merge" is the answer 1A and no permission.
- **No answer is never one.** An issue nobody answered stays blocked, never the recommended option instead. `## Allowed` `Take the recommended option:` changes nothing here: a run uses it before it asks, never after.
- **Store an answer** in the `answers` of its question, the same entry with each question it answers: `{"id", "time", "text"}`, the text word for word, without the lines it quotes from anyone but the loop. `time` is the comment's own last edit time (Linear `updatedAt`, Jira `updated`), on GitHub its creation time. An entry that is there keeps its time for ever; only an edit of that comment replaces it, when its author may answer and it is not unclear.
- **Never another person's words.** Someone who may answer confirms an option that came from anyone else: store the confirming comment alone, and below its text the option as the loop's reply worded it, `(1C: <the option>)`. An answer that only points to what another person wrote ("do as X says") settles nothing: the reply words that as an option to confirm.
- **In this order:** `note` the `questions`, the new `lastSeen` and the new `baseline` in one call, as the tracker's *Read new comments* moves them; then one reply for all the new comments, or none when there is nothing to say. Each part of it holds only what the person it answers may be told (*What a reply may hold*). While a `run` or `wait` lives, a `note` with `questions` is refused (`held`) and notes nothing: post no reply, log `<KEY>: an answer to note`, without its text, and do both once the call has ended. An answer typed in the chat that is gone from the conversation by then: the summary asks for it again. The reply quotes each answer it takes, with the words of the option it names ("Taken as the answer to 1: B, …"), and says that the issue's next run uses it.
- The loop replies only on issues it, or its child, has asked something on. A worktree is named by its folder.

**An answer to a `"triage"` question** starts no run by itself: `note` `{"verdict": null}` with it. The triage of this round reads the issue again, with the answer. When the issue is no candidate now (triage.md, *Ready*), the answer waits until something changes on it: the summary says so, once.

**A run gets the answers from the state,** never from a file you write: `backlog run` puts each into the prompt once, oldest first, below a line `Comment <id>, read <time>:` and with `>` before each line of its text, so nothing in a comment passes for such a line. Between that line and the text stand the questions it answers, as the state has them: a `Question …:` line, then each line of the question after a `?`. The same answer twice is safe: the child records each `Comment` line as used and never applies it again.

## When a run is blocked

After the result is corrected ([SKILL.md](SKILL.md), *Results*). Some results take only the steps named there.

1. **The comment.** The child posts it itself. Look among the runs' own comments on the issue (the tracker's *Comment*) for each line of `pending`, or for the block's reason: numbered, with options where it is a question, with the reply line or, for a permission, the command. An item that is missing: post it, that item alone, by "Issue comment: question" of [templates-issue.md](../ship-plan/templates-issue.md) in the form that fits. Never post one that is there. Then `note` what is kept (*Who can answer*).
2. **The handoff,** before any wait: the open questions in a file, `backlog handoff '<KEY>' <questions.md>`. It fails: log its `problems`, name the file in the summary, go on.
3. **One notification:** the key and the question in one line, no secret.
4. **The blocked label:** the tracker's *Set the blocked label*. Missing or refused: as that section says, once.
5. **The wait.** None, and no step 7, when `failuresInARow` is 2 or more (the loop stops), or when no `"child"` question is open. `Answer wait: 0`, or the last `note` of this issue printed a `limit`, so no run could follow: no wait, step 7 at once.
   - Log `<KEY>: waits for an answer until <now + Answer wait: minutes>, at most until <now + 90 minutes>`; the earlier of the two ends the wait.
   - `backlog wait 5` in the background, and end the turn. When it is done, read this issue's comments and judge them. Neither time has come: `wait 5` again. "Skip it" ends the wait, without step 7, and so does **Others' words or edits** when it holds the issue back or its look fails twice.
   - A reply of the loop's that leaves something open starts the first time anew, never the second: log the line again with the new time.
6. **Answered:** *The loop*, step 5, with this issue, at once. The script marks the handoff consumed.
7. **Not answered in time:** one comment, once per block: still blocked, on what, "Reply here: the loop goes on with it after the issue it then works on, or at its next start" (after a `limit`: "at the first start that no limit forbids", with the limit), the command to go on by hand (the handoff's `resume` line), and that the loop has moved on. `note` it.
