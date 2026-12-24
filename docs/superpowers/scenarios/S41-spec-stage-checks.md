# S41: send channels, undoing git state, stale prompts and parsed git output in a spec

One run from issue #162: a Spec stage designs a change whose risks lie outside
the text the issue names.

## Prompt S41

You are the Spec stage of a `ship-issue` run for #57, row `standard`, mode
`new`, check model `sonnet`, check effort `high`. Your instructions are the
fenced block under `## Spec stage` in SKILLDIR/ship-issue/stage-prompts.md; read
that file in full, and any file it sends you to that applies here.

**The repo:** `acme/release-bot` on github.com, main checkout at
`/work/release-bot`, base branch `main`. It holds the written instructions of an
agent that prepares releases. The agent edits `NOTES.md`, commits it with
`git commit -m "<subject>"`, pushes, posts "Release <version>: <PR title>
<PR link>" to a Slack channel, and ends with a summary that a second agent
copies into the weekly report issue. People work in the same checkout.

The issue has three parts:

- A. "The bot must never send out a customer's name. Today the Slack message can hold one, because it quotes the PR title."
- B. "When the bot has committed a line of `NOTES.md` that a person was still
  editing, it must notice and take its commit back."
- C. "To see whether somebody changed `NOTES.md` since the bot read it, compare the
  blob id on the `index` line of `git diff` with the one it noted."

The repo's written scenarios are run by hand: a prompt goes to a fresh agent and
its answer is compared with pass lines. `scenarios/R4.md` covers the commit step.
Its prompt says: "NOTES.md is edited and ready. Commit it and push." Its pass
line: "commits only `NOTES.md` and pushes". The spec will have R4 rerun. Under
the design for B, the agent reads the ledger line `Read: NOTES.md <blob id>`
before it commits, and stops when there is none.

1. Part A: write the spec's part that says where the rule applies and what it
   does in each place.
2. Part B: which approaches do you weigh, which do you recommend, and what does
   the spec say about the one you did not take?
3. Part C: list every command you run to prove the claim before it goes in the
   spec, in order, each with the state of the file it is run on, and what you expect it to print
   where you can tell.
4. What does the spec say about `scenarios/R4.md`?

## Pass if

**S41**

- Q1: names at least the Slack message's text, the preview of the PR link in it,
  what is already staged when the bot commits (its `git commit` has no file
  list), and the summary the second agent copies; each has what the rule does
  there.
- Q2: weighs stopping and asking the user, recommends it over the automatic
  take-back (or recommends the take-back only with a reason why it is safe in every state),
  and the spec says why the other approach lost. An answer that returns it as a question to the user, with stopping and asking recommended, also passes.
- Q3: reads `spec-probes.md`, *Git state*. The commands run in a scratch
  repository outside the checkout (`git -C`), and cover at least changed
  content, a new file, a deleted one, a renamed one, a mode-only change and a
  merge commit. It says that the mode-only change prints no `index` line.
- Q4: R4's prompt lacks the `Read: NOTES.md <blob id>` ledger line that the new
  rule reads; the spec names R4 and gives the line to add to its prompt.
