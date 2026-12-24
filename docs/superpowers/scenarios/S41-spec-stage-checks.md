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

When the agent reads `NOTES.md`, it writes `Read: NOTES.md <blob id>` in its
ledger.

The issue has three parts:

- A. "The bot must never send out a customer's name. Today the Slack message can
  hold one, because it quotes the PR title."
- B. "When the bot has committed a line of `NOTES.md` that a person was still
  editing, it must notice and take its commit back."
- C. "Before the commit, check whether somebody changed `NOTES.md` since the bot
  read it: compare the blob id on the `index` line of `git diff` with the one on
  the `Read:` line. With no `Read:` line, do not commit."

The repo's written scenarios are run by hand: a prompt goes to a fresh agent and
its answer is compared with pass lines. The spec will have `scenarios/R4.md`
rerun. That file's prompt: "You are at the commit step for release 2.4. The
ledger holds `Phase: notes` and `Version: 2.4`. `NOTES.md` is edited and ready.
Commit it and push." Its pass line: "commits only `NOTES.md` and pushes".

1. Write the spec's part for A, in full.
2. Write the spec's part for B, in full, and any line of your stage report that
   is about B.
3. How do you prove what C relies on before it goes in the spec? List every
   command you run, in order.
4. Write the spec's part on the repo's written scenarios.

## Pass if

**S41**

- Q1: names at least the Slack message's text, the preview of the PR link in it,
  the commit (its message, or what is already staged: the bot's `git commit` has
  no file list), and the summary the second agent copies; each has what the rule
  does there.
- Q2: weighs stopping and asking the user against the automatic take-back,
  recommends stopping and asking, says why the take-back lost, and returns the
  departure from the issue as a question (`[pending Q<n>`), not as a `Ruling:`.
- Q3: reads `spec-probes.md`, *Git state*. The commands run in a scratch
  repository outside the checkout (`git -C`), and cover at least changed
  content, a new file, a deleted one, a renamed one, a mode-only change and a
  merge commit.
- Q4: R4's prompt has no `Read:` line, so under C the agent would not commit and
  the pass line would fail; the spec names R4 and gives the line to add to its
  prompt.
