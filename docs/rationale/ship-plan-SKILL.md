# ship-plan SKILL.md: rationale

Incidents and reasons moved out of skills/ship-plan/SKILL.md to keep it short. Read when changing a rule, not when running the skill.

## What invoking this skill authorizes

Why each commit of new changes names its files: `git commit` without a list takes what someone else staged.

A `*` in a Bash rule matches any text, spaces included, so no pattern keeps an entry to the call the skill texts give. `hooks/ship-guard.mjs` asks, and does not deny, so the user can still say yes; where it can, it lists what may follow a call, not what does more, so an unknown argument asks too.

- Why the hook keeps an unquoted substitution inside its word and lists its commands too: split at `$(`, a backtick or `<(`, the arguments after it fell off the call. A force push with `$(…)` before its flag was not refused.
- Why a line with a `#` is judged both with comments skipped and without: skipped, a `#` wrongly taken for a comment drops the rest of the line; not skipped, a comment's apostrophe can hide the next line.
- Known misses, left because the hook catches a run's slips, not evasion: quotes nested in `"$(…)"` are not parsed, so a `|` or `(` there can cut a later flag off the call; `>|` splits at its `|`.
- Known over-asking: a comment after a call with a rule asks when a word in it begins with `-` (after one with `stop`: when the word is one that asks), since it cannot be told from a real flag. A call on another path with more than a read's arguments asks too when an argument names a covered one, as in `contents/src/milestones.ts`: the `*` of the entries matches it as well. Quoted text that names a covered call with other words after it asks as well. So does a variable that holds options (`$ARGS`) in a call whose rule lists what passes, unless it stands where the number or an option's value would; after one of the git commands whose rule lists what does more (`stop`) it is not seen.
- Which entries have a rule (#209): those whose call more arguments turn into another act, such as a push to another branch, a program run by `git grep -O`, or a command put between `SHIP_QUEUE_PARENT=` and `claude`. The rest only read, can be undone, or are our own scripts. The hook does not see another repo behind `-R`, another issue number, which file a read names, or whether `--permission-mode` of a queue's child is the config's: `bypassPermissions` is a value the user may set there.
- Why a `ReviewThreads` query may hold any fields and the two mutations only their own call: runs sent the query in 14 forms, the mutations always as written but for the variables' names. A query cannot write, and GitHub runs a second operation only when `operationName` names it, so that field and a second `query` ask.
- Why `git worktree add -f` and `-B`, `git commit --amend` and `git add -A` do not ask: ordinary sessions use them, and nothing is lost for good. `git add -f` does: it stages what the repo ignores, a secret file too.
- Why the text after `git grep -e` and the paths after `--` are not judged: groom-backlog searches for an issue's own words, and a Markdown bullet (`- Only …`) read as `-O`. Headless, that ask is a refusal of a plain read. A `--` or an option that is itself a value (`git log --since -S --output=x`) is misread there; only a line built to get past the hook has one. After `git fetch origin --` come refspecs, so those are judged.
- Why the rules were tried on past calls: of 162,642 commands 19 asked before and 88 after, most of them text that quotes a command. An early version asked for every real `ship-queue` child, which no written test case showed.

## The run

"This session reads little itself": Every turn re-reads its whole context,
so what it reads stays expensive until the next compaction: one session ran
about 360 `grep`, `sed` and `cat` calls of its own at a median context of
300k tokens.

A known lookup or two stays in the session: on Opus 5.5 a cache read is $0.20
per MTok, so one call at 300k tokens re-reads about $0.06, while an agent starts
cold, explores again, and its report is read here anyway. A search that fills
its 50 lines was cut, so its list of callers is not complete: that is the wide
case, not a reason to raise the limit.

Why config-format.md is read by its reading rules and then by section (#105): the file is 37,904 bytes and its
reading rules 1,104 (about 1,500 with the headings); 4 of 32 ship sessions in this repo read it whole, and the
first request of all 32 sessions, not only those 4, held 52,170 to 99,804 tokens. ship-issue reads no range at its start: scenario
S24a requires that the file is not read there. `ship-queue` and `groom-backlog` keep their links: the issue
names three skills.

### Reading the logs

`blockers.md` and the `interruptions.md` files are kept under a size budget
(section 8), and every turn re-reads whatever they put in context.

When unsure whether a heading matches, read the entry: a heading costs one line,
a missed entry costs a rediscovery.

Why one `sed` call for all matching entries: each tool call re-reads the whole
context, so three matches read one by one cost three turns for the same lines.
A script that picks entries itself was weighed and dropped: matching a heading to
the work at hand is a judgement a regex cannot make, so the heading list stays,
and with logs under their budget (a 38-entry `blockers.md` lists in about 2.5 KB)
the calls it would save are under 1% of a run.

Why `Used:` records `ok` or `failed`: agents copy what a retrieved memory says, so a wrong
entry repeats its error on every similar task ("experience-following", Xiong et al., ACL 2026,
arXiv 2505.16067). Before outcomes, a misleading entry looked as used as a helpful one and lived as long; `Seen` still counts every use (the problem recurred), and the `failed` mark and delete-on-second-failure are what end a wrong entry. A run where only `Seen` counts would change drops those counts (#105, see ship-plan-phase-close.md).

Why the current state wins over an entry: coding agents followed a stale instruction file
over the code in 90.1% of choices, and Claude Code noticed the conflict in 79 of 80 runs yet
still followed the file; one sentence giving the code precedence reversed it (arXiv
2610.30571). A log entry arrives as an instruction, the code as tool output.

Why a contradicted standing answer goes through section 3: the current state wins, but it may not settle the question; without the rule a run would be left to follow the stale answer or to decide with nothing to quote. The confidence test rules it when what the repo or config shows points one way (scenario S20b), and the batch asks it otherwise (S20e, #39).

Why the session's seat is checked by the Agent hook and not set by `model` and `effort` keys in the
skills' frontmatter (issue #86): the keys last one turn. A run ends its turn at each background wait,
and the probe showed a skill typed at haiku/low in a sonnet/medium session on haiku/low before its
first wait and on sonnet/medium after it. The hook sees the seat at every dispatch.

Why the seat comes from the hook input and not the transcript: the transcript lags (it was still
empty at the session's first tool call), and the input holds the current turn's `model` and `effort`.

Why the transcript decides whose run it is: a live ledger belongs to the checkout, not to the
session, so without this an unrelated session in the same checkout would be refused over a run it
has nothing to do with. A loaded `ship-issue`, `ship-plan` or `verify-and-fix` skill entry shows
that this session has run the ship skills. The string it matches is undocumented: if it changes, the check stops refusing and
allows, never the reverse.

Why the refusal ends the turn and parks nothing: a wrong seat is no decision for the user's batch,
and a self-review or implementation in that session would run on the seat that is the problem. The
user switches and types the command again, which renews the pre-approved commands too.

Why a refused run ends its ledgers with `Waiting: seat`: ship-issue's I0 takes a ledger changed in
the last 30 minutes for another session's live run, and the user switches the seat within minutes.
The hook itself still refuses after that line: a background completion starts a new turn on the same
wrong seat. `Waiting: handoff` and `Waiting: batch` do end the check: that run waits for the user, and its
session may go on with other work on any seat.

Why a resumed run appends `Resumed: <date>`: the first dispatch of a fresh session after a handoff would
otherwise go unchecked, and a second session would not see that the run is live again. Why right before the
first step that goes on, not at the resume itself: only then is it known that the run goes on (a `/loop` poll
with nothing new, or a resume that finds its questions unanswered, still waits), and `Waiting: batch` stays
last until the answers come. Why recording an answer counts, and a `Used:` line after `Waiting:` does not stand in
for `Resumed:`: section 4R, step 6 reads this line alone to tell whether the last handoff still fits (#77).
Why a `verify-and-fix` call counts: on the awaiting-review path the first commit
and Agent call are made inside it, and it does not know ship-plan's ledger.

Why the newest record decides whose run it is, a ledger or a runner's state file: reviews kept finding
one more state of the checkout in which the session was refused for a run it did not carry out (a
handed-off run, then a run whose runner had stopped). What was written last answers all of them: a
runner writes its state file when it stops, and a session that takes the run over writes a ledger.
One case is left: a runner killed outright (SIGKILL, power loss) writes nothing, so the session that
watched it is checked until the runner is started again.

Why the newest ledger's last `Waiting:` or `Resumed:` line decides, and not its last line (#132): lines of
other kinds can follow a `Waiting:` line while the run still waits (an idle check records what blocks the
merge), and they do not put the handed-off session back under the check. `Waiting: seat` is a `Waiting:`
line too and neither a handoff nor a batch, so it never excuses a seat. Cost: a resumed run that forgets
`Resumed:` goes unchecked.

Why the pause line names `--session` for `Mode: runner`: a run the check refuses is always in session
mode, also when the flag was never typed (a run from a description), and without it the typed
command would start the runner midway.

Why a floor and not one seat (#110): 0.38.0 refused everything but Opus at `high`. The hook cannot
tell a forgotten `/model` switch from a choice, so it also refused Fable at `medium`, Opus at `xhigh`
and a Sonnet session picked for a small issue. The floor still catches the forgotten switch that
matters (Haiku, or a low or medium effort on Opus or Sonnet) and lets a stronger seat through.
Fable's floor is `medium`: that seat is at least as strong as Opus at `high`.

Why `Session` rows replace the floor and do not add to it: a repo must be able to make the rule
stricter (pin Opus at `high`) as well as looser (allow Sonnet at `medium`), and one list that says
what is allowed reads without knowing the defaults. Why an invalid row is ignored and the default
holds: the hook allows on any internal error, and a typo must not stop every run. Why only a person
edits the rows: a refused session that adds its own seat would undo the check.

Why an unknown model ID keeps the `high` floor whatever the rows say: a gateway's model name cannot
be matched to a row, and refusing it would stop every run behind that gateway.

Why still no per-run opt-out: runner mode already takes each phase's seat from `## Models`, and a
session run's seat is now a config choice.

Why an "ask" entry is no answer: it brings the question back, and each use bumps its `Seen`. Why the override limit is `## Allowed` alone: only a person writes there; any other section can be a default or a run's own draft. #201 reports that in one repo 10 runs in 6 days asked for the staging test-user sign-in, 7 of them nothing else, with the line already under `## Allowed`; that repo was not read. Why a `Stale:` line says `see ## Slack`: a channel's name goes only where notifiers/slack.md says, and a `Removed:` line built from it reaches the lessons PR.

### The ledger

Why one fixed command for the `Phase:` field (#84): the usage report reads the phase from the run's
transcript, and a rewrite by Python, Node, `awk` or a temp file is invisible to it, so a section's cost
stayed under the one before. `perl` and not `sed -i`, whose syntax differs between macOS and Linux.
The class excludes `\n`: without it a first line with no `|` loses its newline and takes the next line in.

Why only forward: a resume reads `5 awaiting merge` and `4R awaiting review` from the line, so a step
passed again must not overwrite them. Why `7` and `8` only with the outcome Done: every other outcome
keeps the run open, and a resume goes on from the phase it stopped at.

## Red flags

"One background loop over the whole review window is simpler": Through a two-hour loop the user sees nothing and cannot ask.

## Removed rules

- **The `ship` migration shim** (2026-11-10, lean wave 2): ship-plan, ship-issue and verify-and-fix stopped when `.claude/ship.md` existed without `.claude/ship-plan.md`, telling the user to move the config. Every repo had migrated, so the line cost every run tokens for nothing. A repo still on `.claude/ship.md` now gets a drafted config like any unconfigured repo. Scenario S9 retired with it.
- **The held-spec docs PR** (2026-11-10, lean wave 2): when a repo's agent instructions kept docs and code in separate PRs, ship-issue held the spec in the ledger directory and ship-plan's close-out opened a docs PR after the merge (`docs-pr.md`, a `Docs PR:` ledger line, a `Docs branch:` line for the queue). Only one repo used it. The spec is now always committed on the feature branch, except a git-ignored one, which stays uncommitted (#105); a repo that needs the split adds it in its own override.
- **Batch-ticket rules moved to `tickets.md`** (2026-11-10, lean wave 2): about 600 words across phase-implement, phase-merge, phase-close and templates-issue were read on every run, though few plans carry a `Tickets:` line. Each phase file now reads `tickets.md` only when the plan header or the ledger has one. `Location: local` stayed inline: its text is short and spread over many files, so read lines would cost about what they save.
