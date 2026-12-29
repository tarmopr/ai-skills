# Long waits: hand off instead of holding the session

Read by [ship-issue](../ship-issue/SKILL.md) and [ship-plan](SKILL.md) where a step points here. Everything in the pointing skill's SKILL.md applies.

The provider caches the main session's context for a while: one hour on Claude Code, 5 minutes on a harness whose notes at the top of the skill say so. A turn that starts after a longer pause writes the whole context to the cache again. So the run never holds a question open on a large context: it records everything, hands off and stops, and the answer, or the next phase, runs in a small fresh session.

Not in a queued run or a runner child: their modes.md rules apply (they ask nothing and write no handoff of their own).

## Before a wait for a person

The points: ship-issue's I3 batch, and a question found after it that blocks the spec or plan; ship-plan's mid-run batch (section 3, step 5), and its close-out (section 7, step 6) whenever the batch is not empty, the outcome is not Done (Awaiting review, Not merged, Base branch red, with or without a question), or section 8 was held back (the ledger's last `Lessons: held` line has no `Lessons: resumed` below it).

Not a point: a resumed run that ends with "still awaiting review: <what>" or "still awaiting merge: <what>" (section 4R, step 6; section 5, step 3; also each `/loop 30m /ship-plan` tick). It ends before section 7, writes no handoff and no `Waiting: handoff` line; the handoff the first close-out wrote still holds, and `continue-handoff`, when it started the run, marks it pending again. A run that has gone on since that handoff does not end so: section 4R, step 6. Not a point either, a close-out that is only held back again: with an empty batch and the outcome Done, a run that has not gone on since its last handoff (that same test) writes no new one.

In this order. With no question (the run waits only for a reviewer, a merge, a green base branch, or a checkout or push to be put right), skip steps 1–3.

1. **Ask without blocking: never `AskUserQuestion` here.** One numbered message: each question numbered `1.`, `2.`, …, its options lettered `A`, `B`, …, the recommended one first and marked "(Recommended)"; a question that needs free text says so and has no letters. It says that answers are written `1A, 2B` (or the text, for a free-text question), and ends with the skill's answer line, `<your answers>` never filled in, not even with the recommended option, because the user copies the line: ship-issue `/ship-issue <KEY-n> <your answers>`, ship-plan `/ship-plan <run>: <your answers>`, each with `--session` where the skill's own answer line has it (`## Runner` `Mode: runner`). At close-out the message is the report's **Needs you** part. An open item of a withheld done status, the run issue's or a ticket's, is no question of this batch: it gets no number here and no `Asked:` line, and step 3 leaves it out. The report's **Needs you** lists it after the questions with its own answer line, `/ship-plan <KEY-n>: <item> …`; the issue's own comment names it.
2. **Ledger:** one `Asked: <the question, its options, the recommendation first> — pending` line per question, numbered as in the message. ship-issue then writes its `Waiting: batch …` line, as its ledger section says.
3. **Post the batch** as one comment, numbered as in the message and ending with the answer line: the tracker's *Comment*; no issue, the host's *PR comment*; no PR either, nowhere (the message is the record). ship-issue's Slack item goes in as its I3 writes it, never with a channel's name, also when it is asked again after a partial answer.
4. **Carry on** with everything the answers do not block, as the skill says.
5. **Hand off:** the `handoff` skill, else `HANDOFF.md` next to the ledger. `resume:` is the answer line with `<your answers>` left in place; with no question, the skill's session-end resume line (`/ship-plan <run>:` or `/ship-issue`, in the `--session` form where its ledger section gives one). **Waiting on the user:** the numbered questions, or what the run waits for. Held lessons are named there too: what to free or put right, and after a refused push the `/ship-plan <run>: try again` line to type then (in SKILL.md's answer-line form), never in `resume:`, with the ledger's path in place of the `Push error:` text. **Pointers:** the run's ledgers. **State** names the run's checkout (the ledger's, a worktree included): the resume runs there. An answer line (it names the run) or a ship-plan resume may also run in another checkout of the same repo that `git worktree list` shows, since the ledgers are not committed; ship-issue's resume with no argument (`/ship-issue`) runs only there, since I0 takes the key from the current branch only when the ledger is in that checkout. Then the ledger's last line: ship-issue's `Waiting: batch …` stays last (the runner and ship-queue read it); otherwise append `Waiting: handoff <date> <handoff path>`.
6. **End** with the handoff skill's block and one more line: "Or, after `/clear` in `<checkout>`, answer directly: `<the answer line>`." (with no question: "resume directly: `<the resume line>`"). Then stop. With `HANDOFF.md` instead, end with: "Answer in a fresh session in `<checkout>` (`/clear` first): `<the answer line>`; the state is in `<HANDOFF.md path>`." (with no question: "Resume in a fresh session …: `<the resume line>`; …"). No `/continue-handoff` then.

A partial answer: each answered question becomes `Asked: … — <answer>` (not one about a moved PR branch whose answer does not count, [moved-branch.md](moved-branch.md)); the others keep `— pending` and their numbers, and go in the batch of the next wait, but first settle those that an `## Allowed` line now answers (ship-plan: section 7, step 6; ship-issue: I3, item 4). A `Phase: done` ledger has no next wait, nor has a ledger that an answer set back to `Phase: 8` (ship-plan section 0, step 2): once the answers are applied, ask the rest again before ending, by steps 1, 5 and 6 (no second comment: the first one still asks them).

## Phase boundaries on a 5-minute cache

Only when the harness notes at the top of the skill say the main session's prompt cache lasts 5 minutes. At each boundary below: rewrite the ledger's first-line `Phase:` to the table's value (other fields kept), write the handoff as step 5 says for no question, append `Waiting: handoff <date> <handoff path>` as the ledger's last line, end as step 6 says for no question.

| Boundary | Where | `Phase:` | Resume |
|---|---|---|---|
| After the Plan stage | ship-issue, once I5 is done (or skipped, with no issue), before I6 | `Phase: I6` | `/ship-issue` |
| Before the verify loop | ship-plan, once section 2b ends (skipped included), before section 4 | `Phase: 3` | `/ship-plan <run>:` |
| After merge | ship-plan, after section 5 step 7 for the run's own PR (not a lessons, fix-forward or revert PR), before section 6 | `Phase: 6` | `/ship-plan <run>:` |

Each resume line takes the `--session` form its ledger section gives. The resumed run goes on from the ledger's first line, past the boundary it starts from.
