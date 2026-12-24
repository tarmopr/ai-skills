# ship-queue SKILL.md: rationale

Incidents and reasons moved out of skills/ship-queue/SKILL.md to keep it short. Read when changing a rule, not when running the skill.

## The ledger

- "A ship-plan ledger that exists means "resume" to ship-plan, and a line written there by another skill would be read as that run's own." (Why the queue never writes a ship-issue or ship-plan ledger.)
- "A queue of a dozen sub-issues runs a dozen full ship-issue runs; several compactions are expected." (Why resume reads the ledger, not memory.)

## Q0. Pre-flight

- "The user has just invoked the skill and is probably still there. Everything that would stop every sub-issue is found now."
- Step 2: "The tracker's *List sub-issues* says so for GitHub Issues."
- Step 3: an auth failure stops the queue because "no sub-issue could run."
- Step 4: "A sub-issue's run takes hours and writes only its own ledgers, so the queue ledger's age alone does not show it." (Why the live check also reads the open sub-issue's ship-issue and ship-plan ledgers.)
- Step 7: no comment on someone else's sub-issue because "it is someone else's issue, and the summary names it."
- Step 9: permissions are listed at pre-flight because "They go in the user's settings, so they are asked once, here."

## Q1. Order

- Touching the same files or feature is not a dependency: "serial order already handles conflicts."

## Q2. The loop

- Base branch red: "every later PR would fail on the same red base, and ship-plan never merges red."
- Cut off: "a usage limit applies to every child, so the next one would be cut off too."
- `done, lessons pending` (#138): ship-plan leaves a Done run at `Phase: 8` when a checkout that is not free, or a failed push or PR creation (#131), holds its lessons back. No row matched it, so its hard dependents waited although its code had merged. Its resume runs ship-plan, not ship-issue, which stops at I0 for a Done issue; `<KEY>:` picks that run among the queue's open ones, also with no answers, so ship-plan's queued mode cannot require answers of a direct child. `Outcome:` is written early in section 7, and an earlier close-out's `Awaiting review` or `Not merged` line can still stand there, so at `Phase: 7` or `8` none proves the child ended: a usage limit there is `cut off`. Its resume goes first: at `Phase: 8` its unfinished edits sit on the lessons branch, and another sub-issue's run would meet them as a busy checkout. A refused answer writes no ledger line, so only the child's result says why; an older `Lessons: held` line may name what was freed long ago. A partial answer leaves lines pending without any refusal. Answers that a stopped queue never passed on would vanish unsaid. **Needs you** lists the `Lessons: not written` lines because the ledger is their only record outside the child's report. A comment names a worktree by its folder (#138): a child's result can hold the whole path, with a home directory, and others read the tracker. A stopped queue keeps the result of a sub-issue that has a run: overwritten with `not started`, its resume runs ship-issue, which stops at I0 for a Done issue, so a `cut off` close-out was never resumed. On a rerun only `Phase: done` and `Waiting: batch …` are ends (#131): an earlier close-out's `Outcome:` or `awaiting` phase hid a child that was cut off; cost: a rerun that closed out and then errored stops the queue once, and the next start reads it again.

## Q4. Summary

- `Summary: posted <time>`: "a later run reads it as "this queue has ended" (Q0 step 4)."
- The handoff when the queue is not done: "so the next session finds the queue."
- A lessons PR left open (#131): the summary takes it from the `Lessons: left open` line and checks it with the lessons search, not a PR's state, because the search is what `allowed-tools` pre-approves. On GitHub it goes by the branch name: a text search missed a PR whose title a person had edited, and found others that only mention lessons. The error text stays out of it: the summary goes to the tracker, which more people read than the ledger.
- A lesson not written (#149): the summary gives the log file and where the text is (the ledger's path, the checkout's folder name, the line's number), never the entry, its heading, or a shortened or redacted copy. The ledger line holds error text word for word, so a token in it would be posted in the tracker, and a redaction fails on the token nobody spots. The ledger of a queue's worktree is git-ignored, and `git worktree remove` deletes ignored files without asking, so the summary says to copy the text first. Whether an entry got in since is read from the base branch, not from the checkout: that can be on the lessons branch, where the entry stands although it never landed.
- ` (has a ledger)` on a `Current:` line (#131): a key's first child can resume the ledger of a run made outside the queue, whose old `Outcome:` line would read as this child's end; after the child nothing shows that the line was there before.
- A key's own uncommitted log edits do not make the checkout busy (#131), but only for one resume of that key per session: a person's edit in the same files would otherwise have the queue resume the key again and again.

## Child sessions

- Incident: "one queue session carried five full runs through seven compactions, and every turn re-read all of it." (Why each run starts in its own headless session.)
- "Keep every flag, `--output-format json` above all: without it the file holds plain text and the `Cost:` line cannot be written."
- "The prompt comes from the file on stdin (`<`)."
- On waiting: "the harness wakes this session when the child exits. A child runs for hours."

## Resume and session end

- "The queued ship-issue and ship-plan runs write none of their own." (handoffs)
- Answers for a key with no pending question cover cases such as "already done before the queue, not in the queue, not a sub-issue"; they are never passed on because "a run that is done is never resumed with answers it did not ask for."
- A refused lessons push (#149): without an answer its `done, lessons pending` key gets no child, because that child is not allowed to push and only costs a session. A `cut off` key, or an open `Current:` with no `Result:`, still gets one, since its close-out may be unfinished. `try again` for such a key is an answer although no question is pending; the ledger is how the queue recognises it, so a `try again` child that a usage limit stopped before `Lessons: resumed` can be given it once more. It counts at every phase, because a close-out with a red base branch or an unmerged PR writes its lessons too: tied to `Phase: 7` and `8`, the answer the summary asked for was dropped and had to be given again once the key was done. The queue's own handoff asks for it instead of carrying it, because `/continue-handoff` runs a `resume:` line without asking, and the run's own text is no answer. A lessons PR that a person merged or closed in that state is still named: the key gets no child, so nothing else would say that its last commits are missing. The queue does not read which of the two it was: the list of open PRs is what its `allowed-tools` cover, and ship-plan looks at the PR and writes the entries in its own ledger.

## Runner or session

- "With no flag the argument is read exactly as if this section did not exist."
- `--profile` reaches each child only when the user gave it, kept in the ledger so a resume without it still passes it: a config level passed as a flag would pin it and switch the child's downshift off.

Why Q0 step 7 looks only at the keys in the argument: a sub-issue someone else has fitted both `blocked` and `not in this queue`, and only the listed keys run.

## Red flags

- Child session row: "Each sub-issue runs in a child session (*Child sessions*), so this session stays small."
