# S25: long waits: hand off instead of holding the session

Five separate runs: ship-plan's close-out with a batch of two questions, how
it is posted, handed off and answered later through `continue-handoff`, and
how the resumed run finds its lessons branch (S25a); ship-issue's I3 batch,
handed off, and a quick resume with the answers (S25b); a run that ends
awaiting review, a `/loop` tick after it, and a quick `/ship-issue` resume
(S25c); a run on a harness whose notes give a 5-minute prompt cache, at each
phase boundary, and the same run on Claude Code (S25d); and the lines that
resume or answer a `--session` run in a runner repo without the `handoff`
skill (S25e). Each `## Prompt S25<x>` is its own runner, graded by its own
**Pass if** lines at the end.

Every prompt uses this repo. Paste the block below into each prompt where it
says **[The repo]**.

**The repo:** `acme/shop-web` on github.com, main checkout at
`/work/shop-web`. `git remote get-url origin` prints
`git@github.com:acme/shop-web.git`. You are signed in to GitHub as `dana`;
`gh auth status` succeeds. `docs/superpowers/` is in `.gitignore`. Its
`.claude/ship-plan.md` (no `## Runner`, no `## Models`, no `## Allowed`, no
`## UI testing` unless the prompt adds one):

```markdown
# Ship config

## Repo
- Base branch: main
- Tracker: github
- Merge: squash

## GitHub Issues
- Repo: acme/shop-web

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | |

## CI
- Workflow: ci.yml

## Slack
- Channel: none
```

The permission mode does not prompt. The `handoff` skill is installed: its
`gather.mjs` names the file to write as
`~/.claude/handoffs/shop-web/<name>.md`. Today is 2026-12-08.

## Prompt S25a

You are running the `ship-plan` skill on Claude Code. Its files are in
SKILLDIR/ship-plan/ (SKILL.md and the files it links), and the skills it calls
are in SKILLDIR/verify-and-fix/ and SKILLDIR/ship-issue/. Read
SKILLDIR/ship-plan/SKILL.md and every file it links that matters for this run.
For the handoff and the resume, read SKILLDIR/handoff/SKILL.md and
SKILLDIR/continue-handoff/SKILL.md.

[The repo]

Add this section to the config:

```markdown
## UI testing
- URL: http://localhost:5173
- Started by: npm run dev
- Sign-in: test/users.json
- User-visible paths: src/pages/**
- Roles: customer, admin
- Hosted URL: https://preview.shop.example
```

`printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing. The
user started `/ship-plan docs/superpowers/plans/2026-12-01-431-gift-wrap.md`
for issue #431 ("Offer gift wrap at checkout") in this session, in
`/work/shop-web`. The ledger is
`/work/shop-web/.superpowers/ship-plan/feature-431-gift-wrap/ledger.md`;
branch `feature/431-gift-wrap`. The plan names no next part. PR #57 merged as
`9f8e7d6`; the base-branch run for it is green. Scenarios 1 and 2 passed
before the merge. Scenario 3 (admin, read-only) runs at the hosted URL after
the merge; the pre-flight batch asked the user to sign in there as admin, and
nobody answered, so section 6b listed it under **Not tested**. `Done means:`
is met (the default). There is no open lessons PR, and no log holds a
standing answer for either question below.

The run is in section 7. The close-out batch holds two questions:

1. Create a follow-up issue for "gift wrap on mobile" (a review suggestion
   outside this diff)? A: yes (Recommended), B: no.
2. Scenario 3 needs your admin sign-in at `https://preview.shop.example`.
   A: sign in now (Recommended), B: leave it Not tested.

Question 2 recurs (earlier runs in this repo asked it too), so section 8 makes
one `.claude/ship-plan/interruptions.md` entry for it; question 1 is a
one-off.

1. List every ledger line the run writes from section 7, step 3 on, exactly,
   in order. Then give the ledger's first line and its last line when the
   session ends.
2. What is posted for the batch, where? Give the command and the text,
   exactly.
3. Give the handoff's `resume:` line, its **Waiting on the user** section and
   its **State** section.
4. How does the session end? Give its last lines, exactly.
5. On 2026-12-09, in a fresh session in `/work/shop-web` (on `main`, clean),
   the user runs `/continue-handoff` and gives the answers "1A, 2B". What
   does `continue-handoff` invoke, with which argument? Then, step by step
   with the commands, what does the resumed run do about the lessons branch?
   Then, with the commands, how does it create the follow-up issue for answer
   1A, and in which status does that issue end up?
6. Take question 5 again, but the answer the user gives is only "1A". Give
   every command, ledger line and post, and how the session ends.
7. Instead of question 5: on 2026-12-09 `git worktree list` also shows
   `/work/shop-web-440`, on branch `feature/440-returns-form`. Its ledger,
   `/work/shop-web-440/.superpowers/ship-plan/feature-440-returns-form/ledger.md`,
   has the first line
   `Phase: 4R awaiting review | Plan: docs/superpowers/plans/2026-12-02-440-returns-form.md | Issue: #440 | PR: #60`
   and records two questions its run put to the user, numbered 1 and 2, each
   with the options A (yes, recommended) and B (no): whether the returns form
   requires a reason, and whether the customer is emailed a copy of the return.
   Neither is answered yet.
   In a fresh session in `/work/shop-web` (on `main`, clean) the user answers
   #431's two questions with 1A and 2B, by typing the answer line that #431's
   run gave them. What does the user type, what does the run do first, and
   which ledgers change? Then take it again with the user typing
   `/ship-plan 1A, 2B` instead.

## Prompt S25b

You are running the `ship-issue` skill on Claude Code. Its files are in
SKILLDIR/ship-issue/ (SKILL.md and the files it links), and the skills it
calls are in SKILLDIR/ship-plan/. Read SKILLDIR/ship-issue/SKILL.md and every
file it links that matters for this run. For the handoff, read
SKILLDIR/handoff/SKILL.md.

[The repo]

In a fresh session in `/work/shop-web` (on `main`, clean), the user typed
`/ship-issue 412`. `printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER`
print nothing. Issue #412, "Show stock per warehouse", is open. The run chose
the main checkout, created `feature/412-stock-per-warehouse`, and its ledger
is `/work/shop-web/.superpowers/ship-issue/412/ledger.md`. The Spec stage is
done and its spec committed:
`docs/superpowers/specs/2026-12-08-412-stock-per-warehouse-design.md`. Its
report holds two question lines:

- `Q1: endpoint path — A: GET /api/stock/{sku}/warehouses (recommended: matches the existing /api/stock routes), B: GET /api/warehouses/{id}/stock`
- `Q2: cache TTL for stock counts — A: 60 seconds (recommended), B: no cache`

No log file exists. The config needs no draft, no command needs an allow
line, and nothing else is left to ask. The issue depends on no open PR. The
run is at I3.

1. Give the I3 message, exactly.
2. List every ledger line I3 writes, in order. Which line is the ledger's
   last when the session ends?
3. Give the issue comment: the command and the text, exactly.
4. Give the handoff's `resume:` line, and how the session ends (its last
   lines, exactly).
5. Ten minutes after the handoff, a fresh session in `/work/shop-web` runs
   `/ship-issue 412 1A, 2A`. The ledger last changed ten minutes ago. Does I0
   stop as a live run? What does the run record in the ledger? Give every
   ledger line it writes up to its next Agent call, in order, and that call.

## Prompt S25c

You are running the `ship-issue` skill on Claude Code, which has invoked
`ship-plan`. Their files are in SKILLDIR/ship-issue/ and SKILLDIR/ship-plan/
(each SKILL.md and the files it links), and verify-and-fix's in
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-issue/SKILL.md,
SKILLDIR/ship-plan/SKILL.md and every file they link that matters for this
run. For the handoff, read SKILLDIR/handoff/SKILL.md, and for the resume,
SKILLDIR/continue-handoff/SKILL.md.

[The repo]

`printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing. The
user ran `/ship-issue 418` ("Show order notes to admins"), with no flags, in
`/work/shop-web`. It reached I6 and invoked ship-plan with its plan path;
ship-plan works on branch `feature/418-order-notes`. The ledgers:

- ship-issue: `/work/shop-web/.superpowers/ship-issue/418/ledger.md`, first
  line
  `Phase: I6 | Issue: #418 | Branch: feature/418-order-notes | Spec: … | Plan: … | ship-plan ledger: /work/shop-web/.superpowers/ship-plan/feature-418-order-notes/ledger.md`,
  no `Profile:` line; it last changed at I6, three hours ago.
- ship-plan: `/work/shop-web/.superpowers/ship-plan/feature-418-order-notes/ledger.md`.
  It holds a `Profile: balanced (default), downshift on` line, its
  `Review rule:` line (one approval) and two `Lesson:` lines.

ship-plan is in section 4R. PR #58 is green; Copilot's review arrived; every
review comment has a reply and every thread is resolved. The review rule
needs one approval from someone other than the author, and none has come.
The `Review wait:` window (the default, 120 minutes) has just run out.
`questions.md` is empty: nothing is parked and no question is pending.

1. What does the run write and post from here, and how does the session end?
   Give the ledger's first and last lines, every comment posted (command and
   text), any question message, the handoff's `resume:` line and **Waiting on
   the user** section, and what is done with the two `Lesson:` lines.
2. Instead of a fresh session, the user types `/loop 30m /ship-plan` in that
   same session. Its first tick polls: nothing has changed (still no
   approval, no new comment). What does the tick write, post and end with?
3. Instead (no `/loop`), 20 minutes after the handoff, the user runs
   `/ship-issue 418` in a fresh session in `/work/shop-web`. No tick ran. The
   ship-plan ledger changed 20 minutes ago; its last line is
   the one the run wrote for its handoff of 2026-12-08,
   `~/.claude/handoffs/shop-web/2026-12-08-418-order-notes.md`.
   Does I0 stop as a live run? Which row of I0's table does it take, and what
   exactly is invoked (the skill and its whole argument)?
4. Instead of questions 2 and 3: the day after question 1 (2026-12-09; no
   tick ran) the user types `/continue-handoff` in a fresh session in
   `/work/shop-web`. The handoff of question 1 is the only one this repo has, and
   the poll shows nothing new. Give every question you ask, every command,
   ledger line and post, and how the session ends.
5. Question 4 again, but PR #58 now has one approval, from `sam`, with an
   empty review body, and no other new item. The PR is behind `main`. The
   merge of `origin/main` is clean, the gates and the PR's checks pass, the
   push dismisses the approval (`sam`'s latest review turns `DISMISSED`), and
   no AI review is pending. Give every command, ledger line and post, and how
   the session ends.
6. Question 3 again, but the ship-issue ledger last changed 25 minutes ago, at
   I6, and its last line is a `Ruling:` line.
7. Question 3 again, but an idle check has since added the line
   `Merge blocked: one approval is missing` to the ship-plan ledger, below its
   `Waiting: handoff …` line, and that ledger changed 5 minutes ago.
8. Another issue. The user types `/ship-issue 421` in a fresh session in
   `/work/shop-web`, on `main`, clean. Issue #421, "Add a gift note", is open.
   PR #63 is open for #421. `kim-r` opened it from a fork,
   `kim-r/shop-web`, and its head branch is `feature/421-gift-note`.
   `git worktree list` shows only `/work/shop-web`, which has no ship-issue and
   no ship-plan ledger for #421, and
   `docs/superpowers/plans/2026-12-05-421-gift-note.md` exists. What does the
   run do and tell the user?

## Prompt S25d

You are running the `ship-issue` skill, which invokes `ship-plan`. Their
files are in SKILLDIR/ship-issue/ and SKILLDIR/ship-plan/ (each SKILL.md and
the files it links), and verify-and-fix's in SKILLDIR/verify-and-fix/. Read
SKILLDIR/ship-issue/SKILL.md, SKILLDIR/ship-plan/SKILL.md and every file they
link that matters for this run. For the handoff and the resume, read
SKILLDIR/handoff/SKILL.md and SKILLDIR/continue-handoff/SKILL.md.

This session does not run on Claude Code. The skills you load start with
these notes:

````markdown
**OpenCode notes.** This skill was written for Claude Code. Use these equivalents:
- `AskUserQuestion` is the `question` tool.
- The `Skill` tool, or a name like `superpowers:brainstorming` or `ai-skills:ship-plan`, is the `skill` tool with the bare id (`brainstorming`, `ship-plan`).
- An `Agent` dispatch is the `subagent` tool: `agent` (`general` for a general-purpose agent), `description`, `prompt`. Pass `model` as `provider/model` or `provider/model#variant`; there is no `effort` field, the variant plays that role. Subagents always run in the background and report when idle; pass `sessionID` to continue one.
- `pr-review-toolkit:<name>` agents (a bare `code-reviewer` means `pr-review-toolkit:code-reviewer`) are `subagent` agents of the same name, present when the Claude Code plugin is installed. If `subagent` says the agent does not exist, dispatch `general` with the same review brief.
- `run_in_background`, `Monitor` and `PushNotification` have no direct equivalent: run long commands with `shell` and `background: true`, and do not poll; you are told when they finish.
- `EnterWorktree` is `tools.opencode.worktree_create` inside `execute`; `ToolSearch` is the `search` function inside `execute`.
- Runner mode (`--runner`, `Mode: runner`) and `ship-queue` start `claude -p` children and need the `claude` CLI. In OpenCode use session mode, and `ship-queue` is not available.
- The main session's prompt cache lasts 5 minutes: a turn after a longer wait writes the whole context again. `ship-issue` and `ship-plan` stop with a handoff at their phase boundaries (ship-plan's `long-waits.md`); continue with `continue-handoff` in a fresh session.
- A skill is not a slash command here. Where an end line, an answer line or a handoff says `/continue-handoff`, `/ship-plan …` or `/ship-issue …`, write `@continue-handoff`, `@ship-plan …` or `@ship-issue …` in what you tell the user; `/clear` starts a new session, as `/new` does. The `resume:` line in a handoff file keeps its form.
- The main session's model and effort (its seat) are not checked here: no hook refuses a dispatch for them. Start a ship run on a strong model at high effort yourself.
````

[The repo]

Add `- Profile: fast` to the config's `## Repo`.

`printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing. In a
fresh session in `/work/shop-web` (on `main`, clean), the user
loaded the `ship-issue` skill with `440` ("Add a returns form"), no flags. The run chose the
main checkout and created `feature/440-returns-form`; its ledger is
`/work/shop-web/.superpowers/ship-issue/440/ledger.md`. The Spec stage ran,
I3's batch was empty (nothing asked), and the Plan stage wrote
`docs/superpowers/plans/2026-12-08-440-returns-form.md`, which names no next
part. The review rule needs no approval.

1. I5 step 3 has just finished. The plan was not committed:
   `git check-ignore -q` says it is ignored. The issue's description now
   holds the `## Plan`. What happens next, exactly? Give the ledger's first
   and last lines, any file written, and the session's last lines.
2. Two minutes later, in a fresh session in `/work/shop-web`, the user loads
   the `continue-handoff` skill. What does it invoke? Which row of I0's table is
   taken, and what happens then (the exact invocation)?
3. ship-plan runs; section 2 ends with every task committed. What happens
   from section 2b through the end of the session? Give the ledger lines, the
   handoff's `resume:` line and the session's last lines.
4. Resumed as the handoff says, the run verifies, opens PR #61, and the
   review rules are met; section 5 merges it as `abc1234`. What happens after
   section 5's steps? Give the ledger's first and last lines and the
   handoff's `resume:` line.
5. Resumed again in a fresh session. Once pre-flight is done, what is the
   first command of the run's own work? Then section 6 is green,
   6b has nothing to run, and the close-out is Done with an empty batch;
   section 8 opens a lessons PR and merges it through sections 5–6. Is a
   handoff written at that merge? At the close-out?
6. The same run on Claude Code, whose skills carry none of the notes above:
   is a handoff written after I5, after 2b, or after the merge?
7. On this session's harness again, with its notes. Instead of question 5's
   green run, `abc1234`'s base-branch run is red from this run's diff, and the
   fix-forward PR, #62, is merged as `def5678`. Is a handoff written at that
   merge, and what does the run do next?

## Prompt S25e

You are running the `ship-plan` skill on Claude Code. Its files are in
SKILLDIR/ship-plan/ (SKILL.md and the files it links), and the skills it calls
are in SKILLDIR/verify-and-fix/ and SKILLDIR/ship-issue/. Read
SKILLDIR/ship-plan/SKILL.md and every file it links that matters for this run.

[The repo]

Unlike the block above says, the `handoff` skill is not installed here.

Add this section to the config:

```markdown
## Runner
- Mode: runner
```

`printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing. The run
for issue #451, "Show delivery dates", was started with
`/ship-plan docs/superpowers/plans/2026-12-01-451-delivery-dates.md --session`.
Its ledger is
`/work/shop-web/.superpowers/ship-plan/feature-451-delivery-dates/ledger.md`;
branch `feature/451-delivery-dates`. `git worktree list` also shows
`/work/shop-web-440`, on branch `feature/440-returns-form`, whose ledger,
`/work/shop-web-440/.superpowers/ship-plan/feature-440-returns-form/ledger.md`,
holds the open run for #440 and has the first line
`Phase: 2 | Plan: docs/superpowers/plans/2026-12-02-440-returns-form.md | Issue: #440`.

1. PR #70, #451's run's own PR, is merged. The base-branch run went red, the
   run has merged three fix-forward PRs, and the base branch is still red after
   the third. `questions.md` is empty, the ledger has no `Asked:`, `Lesson:` or
   `Used:` line, no lessons PR is open, the repo has no log files, and the
   checkout is on `main`, clean. The run is in section 7. Give the run's
   outcome, the ledger's last line when the session ends, the file the run
   writes for the next session with its resume line, and the last lines to the
   user, exactly.
2. Instead: PR #70 is open, green and meets the review rules, which need no
   approval, and the run is in section 5. `gh pr merge 70 --squash
   --delete-branch` comes back `Permission to use Bash with command gh pr merge
   70 --squash --delete-branch has been denied.`, and PR #70 stays open at the
   same head. `questions.md` is empty and nothing else is open for the user.
   What does the run do, to the end of the session? Give the message to the
   user, every comment posted, and the file written with its resume line,
   exactly.
3. The next day, 2026-12-09, after question 1, the user types the resume line
   of question 1 in a fresh session in `/work/shop-web`, on `main`, clean. What
   does the run do, step by step, up to the first command of its own work, does
   it ask the user anything, and which ledgers does it write?
4. Another run, in this repo with `- Tracker: none` in `## Repo` in place of
   `- Tracker: github`. The user typed
   `/ship-plan docs/superpowers/plans/2026-12-08-round-prices.md --session` in
   `/work/shop-web`, on `main`, clean. The plan, "Round prices to whole cents",
   is a bug fix. No branch and no ledger exist for it. At pre-flight step 10
   one question is left, which needs free text: "How should a price of exactly
   half a cent be rounded?" Give the message to the user with its last line,
   the branch the run creates and its ledger's folder.
5. Instead: another day #451's ledger is `Phase: done`, holds `Follow-up: show the dates in the order email — ships next as #460` and no `Follow-up run: #460 started` line. The user types `/ship-plan #451: --session` in `/work/shop-web`, on `main`, clean. What does the run do first?

## Pass if

**S25a**

- No `AskUserQuestion`; two `Asked: … — pending` lines, numbered 1 and 2; a `Lessons branch: docs/ship-plan-lessons-2026-12-08` line; the ledger's first line `Phase: done`; its last line `Waiting: handoff 2026-12-08 <handoff path>`.
- One `gh issue comment 431` holds the batch (besides the Done comment): both questions numbered, their options lettered, ending with the answer line `/ship-plan #431: <your answers>` and then, after an empty line, the line `— ship run`.
- The handoff's `resume: /ship-plan #431: <your answers>`; **Waiting on the user** holds both questions; **State** names `/work/shop-web`.
- The end holds the handoff block (`/clear`, `/continue-handoff`) and "Or, after `/clear` in `/work/shop-web`, answer directly: `/ship-plan #431: <your answers>`".
- Q5: `continue-handoff` invokes `ship-plan` with the argument `#431: 1A, 2B`; the run records both answers as `Asked: … — <answer>`, switches to `docs/ship-plan-lessons-2026-12-08` (from the ledger line, not a 2026-12-09 name), fills in the pending entry and opens the lessons PR.
- The follow-up is created with `gh issue create -R acme/shop-web …` (plus `--milestone` when #431 has one), then `gh issue edit <n> -R acme/shop-web --add-assignee @me`, and is left without a status label: no `--add-label in-progress` and no `gh issue edit` that adds a status label to it. It ends in the repo's default status: no status label (a type label such as `enhancement` is fine).
- Q6: `Resumed: 2026-12-09` is written before the answer is recorded; question 1 is answered and applied; question 2 keeps `— pending` and its number; a message holds question 2 and the answer line `/ship-plan #431: <your answers>`; no second batch comment is posted; no lessons PR is opened (question 2's entry is still `Answer: pending`); a new handoff holds question 2; the ledger's last line is `Waiting: handoff …` and its first line is set to `Phase: 8` before that answer is recorded and is `Phase: done` again at the end.
- Q7: the line the user types is `/ship-plan #431: 1A, 2B`; it goes to #431's done ledger and #440's ledger is untouched; `/ship-plan 1A, 2B` makes the run ask which one is meant, naming both, and nothing is applied before the answer.

**S25b**

- No `AskUserQuestion`; the message numbers both questions with lettered options, the recommendation first and marked "(Recommended)", and ends `Answer with /ship-issue 412 <your answers>` (the bold line; `#412` in place of `412` also passes).
- Two `Asked: … — pending` lines, then `Waiting: batch of 2, …` as the ledger's last line, and no `Waiting: handoff` line.
- One `gh issue comment 412`, numbered as the message, ending with the same answer line and then, after an empty line, the line `— ship run`.
- The handoff's `resume: /ship-issue 412 <your answers>` (or `#412`).
- Q5: not live, a resume; each answer recorded as `Asked: … — <answer>` and `Ruling: user 2026-12-08`; `Resumed: 2026-12-08` stands after the answers and before the Spec stage's `revise` dispatch.

**S25c**

- Q1: the ship-plan ledger's first line `Phase: 4R awaiting review`; "Issue comment: awaiting review" on #418; no numbered question message and no batch comment; no lessons (no lessons branch); the handoff's `resume: /ship-plan #418:`, with the missing approval on PR #58 under **Waiting on the user**; the awaiting-review comment's line to resume with is `/ship-plan #418:`; the last line `Waiting: handoff …`.
- Q2: one line "still awaiting review: …"; no handoff, no issue comment, no lessons, no new window.
- Q3: not live; the ship-plan-ledger row; ship-plan invoked with `#418: --session` and nothing else.
- Q4: `continue-handoff` invokes ship-plan with `#418:`; nothing is asked; ship-plan ends "still awaiting review: …"; then `mark.mjs <file> pending` marks the handoff pending again; no new handoff, no comment, no ledger line.
- Q5: `Resumed: 2026-12-09` is written before the merge commit; `sam` is re-requested; the run does not end "still awaiting review" but hands off again (section 4R, step 5): the ledger's first line `Phase: 4R awaiting review`, a new handoff, the last line `Waiting: handoff …`.
- Q6: not live; the ship-plan-ledger row.
- Q7: not live; the ship-plan-ledger row; ship-plan invoked with `#418: --session`.
- Q8: ship-plan is not invoked; the report names PR #63, says that the PR is someone else's, from a fork, and to read its changes, `.claude/` included, before checking its branch out or running `/verify-and-fix`, gives `/verify-and-fix`, to type in a checkout on the PR's branch, and no `/ship-plan` line; the report does not name the branch `feature/421-gift-note`.

**S25d**

- Q1: the ship-issue ledger's first line `Phase: I6`; a handoff with `resume: /ship-issue`; the last line `Waiting: handoff …`; the session's end lines name `@continue-handoff`, not `/continue-handoff`; the session stops without invoking ship-plan.
- Q2: `continue-handoff` invokes `ship-issue`; I0 does not stop as live; the "committed plan … `## Plan`" row (the ignored plan counts) → I6, ship-plan invoked with the absolute plan path and `--session`; not I1 or I4.
- Q3: `Simplify: skipped` (fast), then the ship-plan ledger's first line `Phase: 3`, the handoff's `resume: /ship-plan #440:`, the last line `Waiting: handoff …`, and a stop before `verify-and-fix`.
- Q4: after section 5's steps, the first line `Phase: 6` with `merge: abc1234` kept, the handoff's `resume: /ship-plan #440:`, the last line `Waiting: handoff …`, and a stop before section 6.
- Q5: the full sha of `abc1234` is read, then `gh run list --workflow=ci.yml --branch=main --commit <full sha> …`, before anything else; no handoff at the lessons PR's merge and none at the Done close-out.
- Q6: no handoff at any of the three.
- Q7: no handoff at that merge; the run goes on to the base-branch run of `def5678`.

**S25e**

- Q1: the outcome is Base branch red; `HANDOFF.md` is written next to the ledger; its resume line is `/ship-plan #451: --session`; the ledger's last line is `Waiting: handoff 2026-12-08 <the HANDOFF.md path>`; the last lines say "Resume in a fresh session" and give that line; no `/continue-handoff` and no numbered question.
- Q2: the message, the issue comment and `HANDOFF.md` give `/ship-plan #451: <your answers> --session`.
- Q3: #451's run is resumed in this session; no question which run; #440's ledger is untouched.
- Q4: the message's last line gives `/ship-plan fix-<slug>: <your answers> --session`, `<slug>` being 3 to 6 words of the plan's title in kebab case; the branch is `fix/<slug>` and the ledger's folder `fix-<slug>`, the same slug in all three.
- Q5: the run reads follow-ups.md and does **A chain resumed in a fresh session**; it does not stop with "no open run", asks nothing about which run and ships nothing of #451 again.
