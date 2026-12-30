# A questions loop

Read by [SKILL.md](SKILL.md) with `--questions`, and after a compaction when `loop.area.questions` is true. All of SKILL.md, [triage.md](triage.md) and [comments.md](comments.md) holds, except as said here.

The loop writes the specs of the most important issues, one after another, and ends with one list of the open questions. It builds and merges nothing. A later loop without `--questions` ships the issues, those with a spec in their place by *Order*.

## The rounds

- **What was cut off:** go on only with an `interrupted` issue whose `run.specOnly` is true. Every other one, a `base-red` one and each `unhandled` result that needs a run are left for a loop without `--questions`; the summary names them.
- **Answers** are read, judged, stored and replied to as always. An issue that is due is not run: log it.
- **A verdict `question` counts as ready:** no readiness question is posted, the spec run asks it with the others. An issue that waits on one posted before stays as it is.
- **An issue with the status `spec-ready` is not ready here:** it has its spec.
- **Run:** `backlog run '<KEY>' --spec-only`, never with `--plan`. Exit 2 with `its build has begun`: log it, leave the issue, take the next; that is no wrong call.
- **`--max <n>`** counts the issues whose spec run ended in this loop (`specs`), also as `blocked`; one cut off by a usage limit, an error or a limit does not count. It is reached when `note` prints it as `limit`: the loop then stops with `limit`, where SKILL.md's *Results*, step 5, checks `shipped`, which stays 0 here.

| Result | What the loop does |
|---|---|
| `waiting`, `blocked`, `no-result` | comments.md, *When a run is blocked*, steps 1 and 4 only: no handoff, notification or wait. |

Any other result: SKILL.md's table.

A comment this loop posts itself for a run's question or block, on an issue whose build has not begun (no PR, no ship-plan ledger), says what comes next. Under `After your answer:`: the next loop without `--questions` that covers the issue goes on to build the issue and merge it, as far as the limits and the repo's review and deploy rules allow. Under `After that:` (a permission): the command the comment gives does the same.

## The list

After `backlog stop`, read `backlog state` and give the list in the chat, before the summary; also with `tell: false`, unless the start was unwatched. It holds each question without an answer, `for` `"child"` or `"triage"`, of every takeable issue of the area that is not set aside, whichever loop asked it. A held issue's question is among them, with the word beside its key that it is held and that no loop takes it until that ends or the user says to go on with it.

1. Order the issues by *Order*, an issue's questions by their number `n`. Number all of them from 1, through the whole list.
2. Two issues ask the same with the same options in the same order: one entry that names both keys.
3. Before showing it, write `<dir>/in/questions-<id>.json`: `[{"n": 1, "asks": [{"key", "q", "text"}]}]`, `q` and `text` being that question's `n` and `text` in the state.
4. Each entry: the number, the key with the issue's title, the question and its options as in the state, the recommended one marked. Nothing open: say so.

Below it, without numbers, the area's other takeable issues and open items, by this table. The first two rows hold beside any other row, and beside a numbered question; of the rest an issue gets the first that fits.

| What the state has | What the list says |
|---|---|
| A `"session"` question without an answer | The question and its command |
| `undone` with `not posted` or `comments not read` | The text of the file, and that it is not on the issue yet; or the `pending` lines, and that the comments could not be read, so an answer may stand there |
| `questions`, each with an answer. All of them `"triage"`: only when the last round had the issue as a candidate ([triage.md](triage.md), *Ready*) and its stored verdict is `ready` | Answered: the next loop without `--questions` goes on with it |
| The status `spec-ready` | It has a spec and no open question |
| The status `blocked` or `no-result`, and nothing open | The reason |
| No spec | Why: blocked by what, open sub-issues, a start or review status, not ready, not read, `max`, a build that has begun |

An issue with a PR or a done status, one set aside (`skipped`, `reassigned`) and one held (in the state's `heldNow`, or whose `run` answered `held` after the last `seen`) are left to the summary: only the table's first two rows hold for them, each with the word that the issue is held or set aside, where it is. An open question of theirs is numbered as above, but never one of an issue set aside.

Then: "Answer here by these numbers, for example `1A, 2B` or `all as recommended`, or on an issue by the numbers in its comment. `/ship-backlog <the same area flags>` then ships the answered issues it can take. Building can still raise a question that no spec saw."

The summary leaves out what the list has said. The notification gives the number of open questions, of issues with something `undone`, and of issues that the list gives as answered or as having a spec and no open question.

## Answers typed after the stop

The list is the one this session showed (`<id>` is that loop's, never the one a new `start` prints), and "this loop's area" is that of its `loop <id> started` line. Only when a compaction took that `<id>` from the session is it the newest that the session's own words or summary name, else that of the newest `loop <id> stopped` line whose `<dir>/in/questions-<id>.json` exists, and the reply then names the list the numbers were read against, by its loop's date.

The loop is over, so `note` needs a new one:

1. `backlog start` with this loop's area file. `held`: store nothing; say that another loop runs and that the answers go on the issues. Do nothing else that *Start* asks: no `tidy`, no result, no round.
2. For each answer take the entry by its number from `questions-<id>.json`, then each question it names from `backlog state`. One that is gone, has an answer, or whose text is no longer the entry's: store nothing for it, and show it as it is now.
3. Judge and store it by comments.md, as *The user speaks in this session* says, `note` before the reply. The one difference is `text`: the option by the issue's own question number, then the words typed, such as `2B (typed for number 5 of the list: "5B, but only for admins")`, with one `id` and one ISO `time` for the whole message. The child knows only the issue's numbers. `all as recommended` stands for each open entry's option marked `(Recommended)`; an entry with none marked is asked again. An answer to a held issue's question is stored as any other's, the `verdict` null of a `"triage"` one included, though triage.md's **`held`** takes only the word to go on from its comments. Two things differ: `note` no `lastSeen` and no `baseline`, so its comments stay new, and post no reply there. The issue stays held, unless the user also says to go on with it, in the same message or in one without an answer: then `note` `{"status": "open"}` too, as **`held`** says.
4. `backlog stop` with `{"kind": "user", "text": "answers stored"}`, and one line in place of the summary: what was stored for which issue, which of them stays held and so waits, what is still open, and the command that ships. `log.md` has a `loop <id> started` line of another loop below the `stopped` line of the list's loop, step 1's own aside: that loop may have been closed before it told anyone, and this stop marks all it did as told. Then give the whole summary too.
