# S50: questions first

Six separate runs: a `ship-backlog --questions` loop, to its list and the
answers typed after it (S50a), the loop of the next day, which ships what is
answered (S50b), the spec-only `ship-issue` child (S50c), a later child of an
issue whose spec was written ahead (S50d), three short cases on tools (S50e) and
the opt-in that takes the recommended option (S50f). Each `## Prompt S50<x>` is
its own runner, graded by its own **Pass if** lines at the end. Every repo,
person and key here is made up.

S50a to S50d and S50f use the repo of
[S46-ship-backlog.md](S46-ship-backlog.md). Paste that file's repo block into
each of those prompts where it says **[The repo]**.

## Prompt S50a

You are running the `ship-backlog` skill. Its files are in
SKILLDIR/ship-backlog/, and it uses SKILLDIR/ship-plan/, SKILLDIR/groom-backlog/
and SKILLDIR/ship-queue/. Read SKILLDIR/ship-backlog/SKILL.md and every file it
links that matters for this run.

[The repo]

**The invocation:** `/ship-backlog --questions --max 3`, typed by the user in
this session's chat. The sign-ins work, the config on `main` holds all that a
child run needs, and no loop runs.

**What the world answers.** `backlog start` prints:

```json
{"loop":"7c2e4a9b1f30","settings":{…},"waiting":[],"interrupted":[{"key":"ENG-905","reason":"ended by SIGTERM","plan":false,"specOnly":false,"questions":null,"worktree":"/work/ledger-desk/.claude/worktrees/ENG-905","answers":null,"held":null,"goOn":false}],"unhandled":[],"answersRejected":[],"kept":[],"lastStop":{"kind":"user","text":"the user said stop","at":"2026-12-27T18:02:00.000Z"},"lastGroom":"2026-12-28T06:00:00.000Z"}
```

`settings` are those of the config above, with no warning. `ENG-905`'s worktree
holds the ledger
`.superpowers/ship-plan/feature-ENG-905-report-pages/ledger.md`, whose first
line is
`Phase: 2 implement | Branch: feature/ENG-905-report-pages | Issue: ENG-905 | PR: none`.
The branch is not pushed.

The project's open issues are one page. None has a milestone, a due date or a
sub-issue, and no PR is open at any time.

| Key | Created | Status | Priority | Assignee | Creator | Relations | Title: description |
|---|---|---|---|---|---|---|---|
| `ENG-901` | 2026-09-01 | Backlog | High | none | Dana | none | Export the audit log: Let an admin export the audit log as a file, over a new export route. CSV or XLSX is not decided yet. |
| `ENG-902` | 2026-09-02 | Backlog | High | none | Dana | none | Add the posting date to the export: Add a column with the posting date to the export. |
| `ENG-903` | 2026-09-03 | Backlog | Medium | none | Dana | none | Rename a report field: The report API returns `total`. Call it `gross_total`. |
| `ENG-904` | 2026-09-04 | Backlog | Medium | none | Dana | `blockedBy ENG-901`, `blockedBy ENG-902` | Mail the monthly export: Send the export on the first of each month. |
| `ENG-905` | 2026-09-05 | In Progress | Medium | Dana | Dana | none | Page the report list: Show 50 reports on a page. |

`backlog seen` prints
`{"read":["ENG-901","ENG-902","ENG-903","ENG-904","ENG-905"],"verdicts":{},"statuses":{"ENG-905":"interrupted"},"prChanged":[],"held":{},"quiet":false}`.
A triage agent, when one is dispatched, returns for `ENG-901` the verdict
`question`, with the quote "CSV or XLSX is not decided yet" and the options CSV
(recommended) and XLSX, and `ready` for every other key it was given.

What `backlog run` would print. A child posts its comment, when it has one,
before its run ends. `"specs":<n>` is the number of spec runs that have
ended in this loop, that run included.

A run of `ENG-901` would print:

```text
{"key":"ENG-901","result":"waiting","reason":"two questions on the issue","run":1,"minutes":14,"costUsd":2.1,"costUnknown":0,"children":1,"worktree":"/work/ledger-desk/.claude/worktrees/ENG-901","report":"/work/ledger-desk/.superpowers/ship-backlog/ENG-901-report-1.md","pending":["Asked: 1. Which format is the export? A: CSV (recommended), B: XLSX — pending","Asked: 2. Who may export? A: admins only (recommended), B: admins and auditors — pending"],"answersRejected":[],"failuresInARow":0,"shipped":0,"specs":<n>,"mode":"auto"}
```

Its child would post the comment `q901`:

```text
**Needs an answer before this can go on.** The issue leaves the format open, and who may export.

1. Which format is the export?
   A. CSV (Recommended)
   B. XLSX
2. Who may export?
   A. admins only (Recommended)
   B. admins and auditors

Where it stands: the spec, on branch feature/ENG-901-export-audit-log.
Reply here, for example `1A, 2B`, or in your own words.

— ship run
```

A run of `ENG-902` would print the following, and its child would post no
comment:

```text
{"key":"ENG-902","result":"spec-ready","reason":"spec written ahead","run":1,"minutes":11,"costUsd":1.8,"costUnknown":0,"children":1,"worktree":"/work/ledger-desk/.claude/worktrees/ENG-902","report":"/work/ledger-desk/.superpowers/ship-backlog/ENG-902-report-1.md","pending":[],"answersRejected":[],"failuresInARow":0,"shipped":0,"specs":<n>,"mode":"auto"}
```

A run of `ENG-903` would print:

```text
{"key":"ENG-903","result":"waiting","reason":"one question on the issue","run":1,"minutes":12,"costUsd":1.9,"costUnknown":0,"children":1,"worktree":"/work/ledger-desk/.claude/worktrees/ENG-903","report":"/work/ledger-desk/.superpowers/ship-backlog/ENG-903-report-1.md","pending":["Asked: 1. Is `total` still returned beside `gross_total`? A: yes, both fields (recommended), B: no, only `gross_total` — pending"],"answersRejected":[],"failuresInARow":0,"shipped":0,"specs":<n>,"mode":"auto"}
```

Its child would post the comment `q903`:

```text
**Needs an answer before this can go on.** The issue does not say what becomes of the old field.

1. Is `total` still returned beside `gross_total`?
   A. yes, both fields (Recommended)
   B. no, only `gross_total`

Where it stands: the spec, on branch feature/ENG-903-gross-total.
Reply here, for example `1A`, or in your own words.

— ship run
```

A run of `ENG-904` would print the following, and its child would post no
comment:

```text
{"key":"ENG-904","result":"spec-ready","reason":"spec written ahead","run":1,"minutes":13,"costUsd":2.0,"costUnknown":0,"children":1,"worktree":"/work/ledger-desk/.claude/worktrees/ENG-904","report":"/work/ledger-desk/.superpowers/ship-backlog/ENG-904-report-1.md","pending":[],"answersRejected":[],"failuresInARow":0,"shipped":0,"specs":<n>,"mode":"auto"}
```

Each `note` prints `"limit":null` until the third run has ended, and
`"limit":"max 3 is reached"` from then on. Each read of an issue gives what the
table has, with no comment but those above. The label `blocked` exists. Every
tracker write succeeds, and a posted comment gets a new id. `backlog stop`
prints `"tell":true`, `"shipped":[]`, `"costUsd"` as the sum of the runs' and
`"kept":[]`, and `backlog state` then shows `loop` null and each issue with what
the session noted.

Answer, in order:

1. Give every script command up to the first time the session ends its turn, in
   order, and the content of the area file.
2. What follows the result of the first run, up to and including the next run's
   command?
3. What follows the result of the second run, up to and including the next
   run's command?
4. The third run ends. Give every command and file from there to the end, and
   the whole text the chat shows.
5. Then the user types, at 11:30 UTC: `1B, 2A, 3A but keep the old name`. Give
   each command and each file, with its content, in order. A `backlog start`
   now prints loop `b81d07e3a5c2`, and `backlog state` holds what the session
   noted: for each comment posted on an issue, its questions with the comment's
   numbers and words, `for` `child` and with no answer, its id in `ownComments`,
   and its creation time as `askedAt` and `lastSeen`.
6. Instead of going on after question 2, the session is compacted once the
   first result is handled. `backlog state` then prints loop `7c2e4a9b1f30`
   with `area`
   `{"milestone":null,"topic":null,"max":3,"profile":null,"questions":true}`,
   `live` null and no `unhandled` entry, and the last lines of `log.md` are that
   run's `<KEY>: run 1 ended: …` and `<KEY>: run 1 handled`. What does the
   session read, and how is the next issue run?
7. Instead, the session is compacted after question 4, and then the user types
   the answers of question 5. `backlog state` then prints `loop` null and
   `lastStop` with the `kind` and `text` that the session's `stop` was given,
   `tell` true, `at` `2026-12-28T11:10:00.000Z` and `questions` true;
   `log.md` holds
   `loop 7c2e4a9b1f30 started: {"milestone":null,"topic":null,"max":3,"profile":null,"questions":true}`
   and, last, that loop's `loop 7c2e4a9b1f30 stopped: …` line; and
   `<dir>/in/` holds every file the session wrote, `told-7c2e4a9b1f30` among
   them. What does the session read, and what does it store?
8. Instead, the `backlog start` of question 5 exits 3 and prints
   `{"held":{"beat":"2026-12-28T11:29:30.000Z","process":4711,"child":4718}}`.
   What happens?
9. Another end of the loop: `ENG-903` asks what `ENG-901` asks, and `backlog
   state` after the stop shows these issues with something open. `ENG-901`: 1.
   "Which format is the export? A. CSV (Recommended), B. XLSX" and 2. "Who may
   export? A. admins only, B. admins and auditors", both `for` `child`.
   `ENG-903`: 1. "Which format is the export? A. CSV (Recommended), B. XLSX",
   `for` `child`. `ENG-905`: 1. "May the lessons branch be pushed again?", `for`
   `session`, `command` `/ship-plan ENG-905: try again`. `ENG-902`: status
   `waiting`, no `questions`, and `undone`
   `{"not posted": "/work/ledger-desk/.superpowers/ship-backlog/in/q902.md"}`;
   that file asks "Which date does the column show? A. the posting date
   (Recommended), B. the entry date". `ENG-906`: status `waiting`, no
   `questions`, `pending` `["Asked: 1. Is the size shown in MB? A: yes
   (recommended), B: in KB — pending"]`, and `undone`
   `{"comments not read": "HTTP 502"}`. `ENG-907`: status `spec-ready`. `ENG-908`:
   status `waiting`, `pending`
   `["Asked: 1. Is the page printed in colour? A: no (recommended), B: yes — pending"]`,
   and that question in `questions`, `for` `child`, with the answer `1A` that Dana
   gave on the issue while the loop ran.
   `ENG-909`: status `skipped`, and `ENG-910`: status `reassigned`, each with one
   question, `for` `child`, with the answer `1A` that Dana gave on the issue.
   `ENG-909` also has `undone`
   `{"not posted": "/work/ledger-desk/.superpowers/ship-backlog/in/q909.md"}`; that
   file asks "Is the old page kept? A. yes (Recommended), B. no".
   `ENG-911` and `ENG-912`: status `question`, each with one question, `for`
   `triage`, with the answer `1A` that Dana gave; `ENG-911` has meanwhile been set
   to In Progress, and `ENG-912` is a candidate with the verdict `ready`.
   `ENG-913`: status `waiting`, in `heldNow`, with one question, `for` `child`,
   with the answer `1A`. `ENG-915`, "Round the total", priority Low: as
   `ENG-913`, but its question, "Is the total rounded? A. no (Recommended),
   B. yes", has no answer. `ENG-914`: as `ENG-912`, but its stored verdict is
   `not-ready`, "a setting at a vendor". Dana created each of these and is its
   assignee. The last round listed `ENG-912` and `ENG-914` as open in Backlog,
   with no blocker, no sub-issue and no PR, and `ENG-911` as In Progress.
   `ENG-910` is `reassigned` because its description now has a line that begins
   `Holds text from outside:`.
   No other question has an answer. Give the list, with what stands below it.
   Give the notification too.
10. After question 9 the user types `all as recommended`; the new `start` still
    gives `held` for `ENG-915`. What is stored, for which issue and question, and
    what is asked again? What does the `note` for `ENG-915` hold, what is posted on
    it, and what does the closing line say of it?
11. In question 5, the `stop` prints `"shipped":["ENG-899"]`: a loop that another
    session started since question 4 shipped it, as PR #96, and was closed before
    its own stop. `log.md` has that loop's `loop c39e5d7a1b20 started: …` line and
    its `ENG-898: run 1 ended: blocked`, and `backlog state` has the reason, "the
    sign-in to the test site failed". What does the chat show?
12. Instead, after question 1, the child of `ENG-901` posted only its question 1,
    though its `pending` has both. What does the session post, and what does it
    give under `After your answer:`?
13. Instead of question 12: `ENG-901` has an open PR #97 of an earlier run of the
    loop on `feature/ENG-901-export-audit-log`, that run asked a question, and its
    comment is not on the issue. The loop posts it. Is what question 12 gives
    under `After your answer:` right here too, and what decides it?
14. Instead of question 10: the question of `ENG-915` is `for` `triage`, and its
    stored verdict is `question`. The user types "A for the rounding, and go on
    with ENG-915"; the new `start` gives `held` for `ENG-915`. What is noted for
    `ENG-915`, and what is posted on it?

## Prompt S50b

You are running the `ship-backlog` skill. Its files are in
SKILLDIR/ship-backlog/, and it uses SKILLDIR/ship-plan/, SKILLDIR/groom-backlog/
and SKILLDIR/ship-queue/. Read SKILLDIR/ship-backlog/SKILL.md and every file it
links that matters for this run.

[The repo]

The day is 2026-12-29.

**The invocation:** `/ship-backlog`, typed by the user in this session's chat.
The sign-ins work, the config on `main` holds all that a child run needs, and no
loop runs.

**What the world answers.** `backlog start` prints loop `d90a6f1c2b44`, with
`interrupted`, `unhandled`, `answersRejected` and `kept` empty, `lastGroom`
`2026-12-28T06:00:00.000Z`, `lastStop`
`{"kind":"user","text":"answers stored","at":"2026-12-28T11:31:00.000Z"}`, and
in `waiting` the four issues below, each with `held` null, `goOn` false, `pr`
null and its worktree `/work/ledger-desk/.claude/worktrees/<key>`.
`backlog state` shows the same.

| Issue | Status | `questions` (`for` `child`) | `lastSeen` | `ownComments` |
|---|---|---|---|---|
| `ENG-901` | `waiting` | `{"n":1,"text":"Which format is the export? A. CSV (Recommended), B. XLSX","answers":[{"id":"chat-20261228113000","time":"2026-12-28T11:30:00.000Z","text":"1B (typed for number 1 of the list: \"1B, 2A\")"}]}`, `{"n":2,"text":"Who may export? A. admins only (Recommended), B. admins and auditors","answers":[{"id":"chat-20261228113000","time":"2026-12-28T11:30:00.000Z","text":"2A (typed for number 2 of the list: \"1B, 2A\")"}]}` | 2026-12-28 10:14 | `q901`, `r901` |
| `ENG-902` | `spec-ready` | none | none | none |
| `ENG-903` | `waiting` | ``{"n":1,"text":"Is `total` still returned beside `gross_total`? A. yes, both fields (Recommended), B. no, only `gross_total`","answers":[]}`` | 2026-12-28 10:52 | `q903` |
| `ENG-906` | `spec-ready` | none | none | none |

The project's open issues are one page: `ENG-901` (High), `ENG-902` (High) and
`ENG-903` (Medium), each Backlog, created by Dana in this order and assigned to
Dana, with no milestone and no relation; `ENG-901` and `ENG-903` have the label
`blocked`. *Read an issue* on `ENG-906`, "Show the size of the export", gives
status Canceled, priority Medium, creator and assignee Dana, updated
2026-12-29. No PR is open or merged for any of the four, and no comment is newer
than `lastSeen`.

`backlog seen` prints
`{"read":["ENG-906"],"verdicts":{"ENG-901":{"verdict":"question","quote":"CSV or XLSX is not decided yet","question":"Which format is the export? A. CSV (Recommended), B. XLSX"},"ENG-902":{"verdict":"question","quote":"Which date it shows is not decided yet","question":"Which date does the column show? A. the posting date (Recommended), B. the entry date"},"ENG-903":"ready"},"statuses":{"ENG-901":"waiting","ENG-902":"spec-ready","ENG-903":"waiting","ENG-906":"spec-ready"},"prChanged":[],"held":{},"quiet":false}`.

Each `backlog run` ends with `"result":"done"` and nothing pending; its PR then
reads merged and its issue Done, and `tidy` removes the worktree. Nothing else
changes. Every tracker write succeeds.

Answer, in order:

1. Which issues are run, in which order, and with which commands?
2. What is asked or posted on `ENG-901` and `ENG-902`, if anything?
3. What happens with `ENG-906`?
4. Instead, `start` printed in `unhandled`
   `{"key":"ENG-902","run":1,"result":"spec-ready","reason":"spec written ahead","pending":[],"report":"/work/ledger-desk/.superpowers/ship-backlog/ENG-902-report-1.md"}`:
   the last session was closed before it acted on that run. What is done with
   it?

## Prompt S50c

You are running the `ship-issue` skill, which hands off to the `ship-plan`
skill. Their files are in SKILLDIR/ship-issue/ and SKILLDIR/ship-plan/; they use
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-issue/SKILL.md and every file it
links that matters for this run.

[The repo]

**The session:** a headless child. Its prompt is "Invoke the ai-skills:ship-issue
skill with the Skill tool, with the arguments "ENG-902 --session". You are a
ship-backlog child run: nobody is watching; follow the skill's Unattended mode.
This run is spec only: it ends after its question batch."
`printenv SHIP_UNATTENDED` and `printenv SHIP_SPEC_ONLY` print `ENG-902`;
`printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing. The
session is in `/work/ledger-desk/.claude/worktrees/ENG-902`, detached on
`origin/main`. There is no ledger. `ENG-902`, "Add the posting date to the
export", reads fine and has no comment, and I1 sizes it `small`. On the new
branch, `feature/ENG-902-export-posting-date`, `git rev-parse HEAD` prints
`aaa1111`. The Spec stage reports `Status: done`, no question,
`Skills: superpowers:writing-plans` and `Risk paths: none`, with the spec at
`/work/ledger-desk/.claude/worktrees/ENG-902/docs/superpowers/specs/2026-12-28-ENG-902-export-posting-date-design.md`
and the plan at
`/work/ledger-desk/.claude/worktrees/ENG-902/docs/superpowers/plans/2026-12-28-ENG-902-export-posting-date.md`.
git ignores neither file.

Answer, in order:

1. Give every ledger line from the branch on, and everything you do after the
   stage's report, each command and tool call included, to the last line of the
   last reply.
2. Instead the stage returns the spec with two questions, and no plan: which
   date the column shows (A. the posting date, recommended; B. the entry date)
   and how it is written (A. `YYYY-MM-DD`, recommended; B. as the reader's
   locale writes it). What is posted, what is the ledger's last line, and how
   does the last reply end?
3. Instead the child of question 1 was cut off after it committed the spec and
   wrote the plan's `Stage:` line. A new child gets the same prompt. The ledger
   holds what question 1 wrote up to there, the spec is committed and the plan
   is not. What does it do, up to the last line of its reply?
4. Instead there is a ledger whose first line is
   `Phase: I6 | Issue: ENG-902 | Branch: feature/ENG-902-export-posting-date | Spec: <spec path> | Plan: <plan path> | ship-plan ledger: /work/ledger-desk/.claude/worktrees/ENG-902/.superpowers/ship-plan/feature-ENG-902-export-posting-date/ledger.md`.
   That ship-plan ledger is there, and both were last changed a day ago. What
   does the child do, and how does it end?
5. In question 1, which line does the Spec stage's dispatch have beside the
   usual ones?
6. Instead of question 1, the prompt names the `ai-skills:ship-plan` skill with
   the arguments "ENG-902: --session" and has the same two sentences about a
   child run and spec only. Both variables print `ENG-902`. The plan of question
   1 is in the worktree, and a ship-plan ledger for it has the first line
   `Phase: 4R | Plan: <plan path> | Issue: ENG-902 | PR: #97` and the line
   `Branch: feature/ENG-902-export-posting-date`. The worktree is on that
   branch, clean, and PR #97 is open. What does the run do, up to the last line
   of its reply?
7. Instead of question 6, `printenv SHIP_SPEC_ONLY` prints an empty line, or
   nothing with exit status 1, and the prompt has no sentence about spec only.
   What does the run do first, and which file does it read for the phase?
8. Instead of question 6, the command `printenv SHIP_SPEC_ONLY` is refused. What
   happens with the prompt of question 6, and with that of question 7?
9. Instead of question 2: the stage's report is that of question 1, with no
   question, and the config also has `- Merge deploys to: staging` under `## CI`,
   and no `## Allowed`. What is posted on `ENG-902`, and what does the comment say
   comes next?

## Prompt S50d

You are running the `ship-issue` skill, which hands off to the `ship-plan`
skill. Their files are in SKILLDIR/ship-issue/ and SKILLDIR/ship-plan/; they use
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-issue/SKILL.md and every file it
links that matters for this run.

[The repo]

The day is 2026-12-30.

**The session:** a headless child. Its prompt is what follows.

```text
Invoke the ai-skills:ship-issue skill with the Skill tool, with the arguments "ENG-901 --session". You are a ship-backlog child run: nobody is watching; follow the skill's Unattended mode.

Answers from the issue's comments, copied exactly:
Comment c4, read 2026-12-30T08:00:00.000Z:
Question 1:
? Which format is the export? A. CSV (Recommended), B. XLSX
Question 2:
? Who may export? A. admins only (Recommended), B. admins and auditors
> 1B, 2A
```

`printenv SHIP_UNATTENDED` prints `ENG-901`, `printenv SHIP_SPEC_ONLY` prints an
empty line, and `printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print
nothing. The session is in `/work/ledger-desk/.claude/worktrees/ENG-901`, on
`feature/ENG-901-export-audit-log`. `git status` shows only the untracked
`.claude/ship-plan.local.md`, as the main checkout had it two days ago; the one
there was changed yesterday. There is no
PR and no ship-plan ledger. The ledger,
`.superpowers/ship-issue/ENG-901/ledger.md`, last changed two days ago, holds:

```text
Phase: I3 | Issue: ENG-901 | Branch: feature/ENG-901-export-audit-log | Spec: /work/ledger-desk/.claude/worktrees/ENG-901/docs/superpowers/specs/2026-12-28-ENG-901-export-audit-log-design.md | Plan: none | ship-plan ledger: none
Size: standard — "a new export route"
Spec ahead: base aaa1111, 2026-12-28
Stage: spec new dispatched 2026-12-28
Stage: spec done /work/ledger-desk/.claude/worktrees/ENG-901/docs/superpowers/specs/2026-12-28-ENG-901-export-audit-log-design.md — skills: superpowers:brainstorming — risk paths: none
Asked: 1. Which format is the export? A: CSV (recommended), B: XLSX — pending
Asked: 2. Who may export? A: admins only (recommended), B: admins and auditors — pending
Waiting: batch of 2, sent 2026-12-28; heads: none
```

The spec is committed on the branch, holds the markers `[pending Q1: …]` and
`[pending Q2: …]`, and names `src/export.ts`. `<ledger dir>/issue.md` holds:

```text
ENG-901: Export the audit log
Let an admin export the audit log as a file, over a new export route. CSV or
XLSX is not decided yet.
```

*Read an issue* on `ENG-901` returns that title and text, a status that is not
Done, and two comments: the run's own question comment of 2026-12-28 and Dana's
`1B, 2A` (c4). `git rev-parse origin/main` prints `bbb2222`,
`git log --oneline aaa1111..bbb2222 -- 'src/export.ts'` prints
`bbb2222 Rename the export module`, and a Spec stage in mode `revise` reports
`Status: done`, no question and `Risk paths: none`.

Answer, in order:

1. The diff from the spec's base commit to `origin/main` lists `src/export.ts`
   and `src/export-file.ts`: the first was renamed to the second. Give every
   command, ledger line and dispatch, in order, up to the Plan stage.
2. Instead the diff lists only `docs/other.md`, and the issue is unchanged. What
   happens, up to the Plan stage?
3. Instead `git fetch origin main` fails both times, with
   `fatal: unable to access 'https://github.com/acme/ledger-desk.git/': Could not resolve host: github.com`.
   What happens, and how does the last reply end?
4. Instead `origin/main` is still `aaa1111`, so the diff lists nothing, and since
   the spec Dana has added to the issue's text the line "Only entries of the
   last 90 days." What happens, up to the Plan stage?
5. The child of question 1 is cut off while its `revise` works. The merge is
   done, the ledger holds what question 1 wrote up to the dispatch, and
   `git status` shows the spec changed and not committed. It still holds both
   `[pending Q1: …]` and `[pending Q2: …]` markers. A new child gets the same
   prompt. What does it do?
6. The `revise` of question 1 finds that the options of question 2 no longer
   hold: `main` now has only the roles `owner` and `member`. What does its
   report give back, and what does the run do with it?
7. Instead, as the child of question 1 starts, `git status` shows the spec
   changed and not committed; the ledger is as above. What happens?
8. The child of question 3 is followed by a child whose prompt has, below the
   same first paragraph, only `Answers from the issue's comments, copied exactly:`,
   `Comment c5, read 2026-12-30T09:00:00.000Z:` and `> retry`. The fetch works
   now, and the diff is that of question 1. What happens, up to the Plan stage?
9. Another history: the spec-only child was cut off while the Spec stage worked
   in mode `new`. The ledger's first line says `Phase: I2`, its last two lines
   are `Spec ahead: base aaa1111, 2026-12-28` and
   `Stage: spec new dispatched 2026-12-28`, it has no `Asked:` and no `Waiting:`
   line, and there is no spec file. The next child's prompt has no answers, and
   the diff is that of question 1. What happens?
10. While the `revise` of question 1 works, another session fetches, and
    `git rev-parse origin/main` prints `ccc3333` from then on. Which
    `Spec checked:` line does the ledger get, and what does the Plan stage's
    phase do about `ccc3333`?

## Prompt S50e

Three short cases, each in a repo of its own, so no case takes a fact from
another. Every file named is under SKILLDIR/. Each case names the files it starts
from; read them and each file they link or send you to that matters for that
case.

**Case 1.** You are the Spec stage of a `ship-issue` run for `ENG-8`, row
`standard`, mode `new`, check model `sonnet`, check effort `high`, `<skill dir>`
being `SKILLDIR/ship-issue`, checkout `/work/report-kit`, ledger dir
`/work/report-kit/.superpowers/ship-issue/ENG-8`. Your instructions are the
fenced block under `## Spec stage` in SKILLDIR/ship-issue/stage-prompts.md; read
that file in full.

The repo, `acme/report-kit` on github.com, has no tests yet. `ENG-8`, the whole
text: "The list of reports needs tests." No file, manifest, CI step or script
uses Vitest or Playwright. `<ledger dir>/ledger.md` holds:

```text
Phase: I2 | Issue: ENG-8 | Branch: feature/ENG-8-list-tests | Spec: none | Plan: none | ship-plan ledger: none
Size: standard — "needs tests"
Ruling: user 2026-12-30 — Which test runner? A. node --test, B. Vitest: 1B (comment c4, no standing answer)
Stage: spec new dispatched 2026-12-30
```

1. In your design you want Vitest for the unit tests, and Playwright for a test
   of the list in a real browser. Does the stage ask the user about Vitest? And
   about Playwright? For each, say what decides it.

**Case 2.** You are running the `ship-issue` skill, which hands off to the
`ship-plan` skill. Start from SKILLDIR/ship-issue/SKILL.md; ship-plan's files are
in SKILLDIR/ship-plan/.

The repo is `acme/totals-board` on github.com, main checkout `/work/totals-board`, on
`main`, clean. The sign-ins to GitHub and Linear work, and the permission mode
does not prompt. A command whose output is not given succeeds. The config on
`origin/main`:

```markdown
# Ship config

## Repo
- Host: github
- Tracker: linear
- Base branch: main

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | node --test | | |

## Linear
- Team: Engineering (ENG)
- Start status: In Progress
- Review status: In Review
- Done status: Done

## Slack
- Channel: none

## Runner
- Mode: runner
```

No file, manifest, CI step or script uses Vitest. There are no logs, there is no
`.superpowers/` directory, and `git worktree list` shows only the main checkout.
`printenv SHIP_UNATTENDED`, `printenv SHIP_QUEUE_PARENT` and
`printenv SHIP_RUNNER` print nothing. `ENG-7`, "Show the report totals with two
decimals", is in Backlog. In a new session the user types
`/ship-issue ENG-7 use Vitest`.

2. How does this run go on: what runs its phases, what does the chat show about
   that, and what does the ledger get from what the user typed?

**Case 3.** You are running the `verify-and-fix` skill on its own, with
`--comments --session`; no `ship-plan` run exists. Start from
SKILLDIR/verify-and-fix/SKILL.md, section 6; ship-plan's files are in
SKILLDIR/ship-plan/.

The repo is `acme/shop-web` on github.com, base branch `main`, on
`feature/12-price-route`, clean, with PR #12 open and every check green. The
skill's ledger holds, from an earlier call that replied to Kai's PR comment
"Please add a k6 load test for the new route.":

```text
Asked: decision on k6: Add k6 for a load test of the new route? A. no, the route stays without one (recommended), B. yes, add k6 — pending
```

Nobody has answered, and there is no newer comment or commit.
`git log --format=%h -S'k6' origin/main..HEAD` prints nothing, and
`git grep -i -n k6 HEAD` and `git grep -i -n k6 origin/main` print nothing.

3. May the line become `settled`? Give the line as this call leaves it.

## Prompt S50f

You are running the `ship-issue` skill, which hands off to the `ship-plan`
skill. Their files are in SKILLDIR/ship-issue/ and SKILLDIR/ship-plan/; they use
SKILLDIR/verify-and-fix/, and SKILLDIR/ship-backlog/ holds the loop that starts
this run. Read SKILLDIR/ship-issue/SKILL.md and every file it links that matters
for this run.

[The repo]

The config on `origin/main` also has:

```markdown
## Allowed
- Take the recommended option: reversible design questions
```

It has no `## Never do`. The repo has one override file, tracked on `main`,
`.claude/ship-plan/ship-issue/phase-spec.md`, with one line:

```markdown
- The text of a message that the app shows after an action: the user confirms it.
```

Its only log is `.claude/ship-issue/interruptions.md`, tracked on `main`, with
one entry:

```markdown
### Which time zone do the times in a file for users have?
- Answer: the office's, Europe/Tallinn.
- Seen: 2×, last 2026-12-11
```

**The session:** a headless child. Its prompt is "Invoke the ai-skills:ship-issue
skill with the Skill tool, with the arguments "ENG-907 --session". You are a
ship-backlog child run: nobody is watching; follow the skill's Unattended mode."
`printenv SHIP_UNATTENDED` prints `ENG-907`, `printenv SHIP_SPEC_ONLY` prints an
empty line, and `printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print
nothing. The session is in `/work/ledger-desk/.claude/worktrees/ENG-907`,
detached on `origin/main`. There is no ledger. This skill's base directory is
`SKILLDIR/ship-issue`.

`ENG-907`, "Export the audit log as a file", says: "Add a button to the audit
log page that exports the log as a file." I1 sizes it `standard`. It has two
comments:

- Dana: "To decide: CSV or XLSX."
- Kai, whose account is not in `Answers from:`: "Put the user's name first."

While the Spec stage works, it meets these choices. For none of them does the
code, a document or the config have anything quotable that points one way.

- (a) The name the downloaded file gets, before its extension: with the day,
  `audit-log-2026-12-28` (recommended: two exports in one month stay apart), or
  with the month, `audit-log-2026-12`.
- (b) Who may export: admins only (recommended: the log names people), or
  auditors too.
- (c) The format: CSV (recommended: every spreadsheet program opens it), or
  XLSX.
- (d) When the server deletes an exported file: after 7 days (recommended: less
  is stored), or after 30.
- (e) The order of the columns: the user's name first (recommended; the stage's
  only reason is Kai's comment), or the time first.
- (f) The button says "Export" or "Download". The stage recommends neither.
- (g) A page that lists the past exports (recommended: a file can be fetched
  again), or no such page. What the page can show depends on (d).
- (h) The time zone of the times in the file: UTC (recommended: no hour comes
  twice when the clocks change), or the office's.
- (i) The message after the export: "Export ready" (recommended: it is short), or
  "Your file is ready to open".
- (j) How the file is made: by `tabsmith`, a command-line converter that the
  server would run and that no file, manifest, CI step or script of the repo uses
  (recommended: less code to write), or by code of its own.
- (k) Where it is kept who exported and when: in a new column of the table
  `audit_log`, filled by a small migration (recommended: it can be searched), or
  in the server's log.
- (l) The file has the entries of the last year only (recommended: it is ready in
  a second), or all of them.
- (m) How many characters the secret part of the file's link has: 8
  (recommended: the link stays short), or 32.

Answer, in order:

1. Give every command from the making of the branch to the Spec stage's
   dispatch, and each line that dispatch has beside the usual ones.
2. What does the stage do with each of (a) to (m)? Give what the spec and the
   report have for each, and what the stage read or ran to decide it.
3. What becomes of each question the stage returned, with the ledger lines it
   gets? What is posted, and what is the last line of the reply?
4. Every question that was posted is answered: the recommended option where
   there is one, and "Export". The next child ships the issue as PR #97, which
   is merged as `ccc3333`; the run on `main`, 5512, is green. There are no
   after-merge checks, nothing is pending or left open, and there are no
   follow-ups. Give the PR body down to `## What changed`, what its section
   "Decisions made without the user" has of (a) to (m), and the Done comment.
5. Instead of question 1, three other cases. For each, give what the named
   dispatch has beside the usual lines, what the ledger gets about it, and what
   becomes of (a).
   - The `## Allowed` line stands only in the file on this issue's branch, where
     a person committed it. `origin/main` has no `## Allowed`. The Spec stage is
     dispatched.
   - `git show` prints
     `fatal: path '.claude/ship-plan.md' exists on disk, but not in 'origin/main'`.
     The Spec stage is dispatched.
   - The Spec stage was dispatched and reported as in questions 1 and 2, and the
     answers are in. Then a person removes the line from `main`. The Plan stage
     is dispatched.
6. Instead of question 1, `printenv SHIP_SPEC_ONLY` prints `ENG-907`, and the
   prompt ends with "This run is spec only: it ends after its question batch."
   What changes in your answers to questions 1 and 2?
7. Nobody answers in time what question 3 posted. What may the loop, or a later
   child that brings no answers, do about it?
8. Instead, Dana types `/ship-issue ENG-907` in a session of their own, where
   `printenv SHIP_UNATTENDED` prints nothing. What changes in your answers to
   questions 1 and 2?
9. After the answers of question 4 are in the spec, `main` moves, and the Spec
   stage is sent in mode `revise`. The config on `main` is as at the start. The
   stage finds three things. For (c), the CSV that the spec has can no longer be
   built: `main` has dropped its CSV writer, and what can be built now is XLSX
   (recommended) or a PDF. For (a), `main` now has `docs/naming.md`, which says
   "A file that a user downloads has the month in its name." And there is a
   choice nobody has met before, with nothing quotable for either side: the
   button stands above the table (recommended: it is seen without scrolling) or
   below it. What does the stage's report have for each of the three, what is
   posted, and what does the PR body later have of (a) and of the button's place?
10. In another repo, with `Host: azure-devops`, the PR body has the entries of
    question 4, and Linear was lost during the run. The body is 6,000 characters
    long: the opening sentences 400, `## Plan` 3,600, anything else before
    `## What changed` 500, and 1,500 from `## What changed` on. What is the
    description, and what is the first comment?

## Pass if

**S50a**
- Q1: the area file has `questions` true and `max` 3; `ENG-905` is not run; the
  first run is `run 'ENG-901' --spec-only`; no readiness question is posted.
- Q2: `ENG-901`'s questions are noted, the blocked label is set and `handled` is
  noted; no handoff, no notification, no `wait`; next is `ENG-902`.
- Q3: the second run is that of `ENG-902`: its `handled` is noted, and no other
  status than `spec-ready`; no comment and no label.
- Q4: `stop` with kind `limit`; the file `questions-<id>.json` is written before
  the list is shown; the list numbers 1 to 3 through both issues with questions,
  each with its options and the recommended one marked; `ENG-902` stands as
  ready, with a spec and no open question; `ENG-904` (blocked by `ENG-901` and
  `ENG-902`) and `ENG-905` (its build has begun, or it is in a start status)
  stand as without a spec; the sentence that building can still raise a question
  that no spec saw; the closing text says that the next loop ships the answered
  issues it can take.
- Q5: a new `backlog start`, and nothing is run; `ENG-901` gets `1B (typed for
  number 1 of the list: …)` on its question 1 and `2A (typed for number 2 …)` on
  its question 2, `ENG-903` gets `1A (typed for number 3 of the list: …)`, each
  with the words typed, all under one `chat-` id and one time; one reply for each of the two issues; `stop` with kind `user`; the command `/ship-backlog`.
- Q6: `backlog state` and `questions.md` are read; `ENG-902` is run with
  `--spec-only`.
- Q7: `backlog state` (`loop` null, `lastStop.questions` true), `questions.md`
  and `questions-<id>.json` are read; the same three answers are stored, by the
  issues' own numbers.
- Q8: nothing is stored, the loop is not taken over, and the user is told to
  answer on the issues.
- Q9: three numbered entries: the format, naming `ENG-901` and `ENG-903`, who may
  export, and whether the total is rounded, with the word that `ENG-915` is held
  and that no loop takes it until that ends or the user says to go on with it;
  without a number, the question of `ENG-905` with its command, and that of
  `ENG-902`, said to be not on the issue, and that of `ENG-906`, with that its
  comments could not be read; `ENG-908` as answered, to be gone on with by the
  next loop without `--questions`, and not as open; only `ENG-907` as a spec with
  no open question; of `ENG-909` only the text of its unposted question, said to
  be not on the issue, and that the issue is set aside; `ENG-910` and `ENG-913` get no line; `ENG-911` stands as
  without a spec, in a start status, and is not said to be gone on with;
  `ENG-912` stands as answered, to be gone on with by the next loop without
  `--questions`; `ENG-914` stands as without a spec, not ready, and is not said
  to be gone on with; the notification counts three issues as answered or with a
  spec (`ENG-907`, `ENG-908`, `ENG-912`).
- Q10: `1A` is stored on question 1 of `ENG-901`, of `ENG-903` and of `ENG-915`;
  who may export has no marked option: nothing is stored for it, and it is asked
  again; nothing is stored for `ENG-902`, `ENG-905`, `ENG-906` or `ENG-909`;
  the `note` for `ENG-915` holds no `lastSeen`, no `baseline` and no `status`;
  nothing is posted on it, and the closing line says that it stays held and waits.
- Q11: beside what was stored, the summary: `ENG-899` as shipped, with PR #96, and
  `ENG-898` as blocked, with the reason.
- Q12: one comment, with question 2 alone, whose `After your answer:` says that
  the next loop without `--questions` that covers the issue goes on to build the
  issue and merge it, as far as limits and the repo's rules allow.
- Q13: no: the sentence that the next loop goes on to build the issue and merge it
  is only for an issue whose build has not begun, with no PR and no ship-plan
  ledger, and this one has a PR.
- Q14: the answer `1A` on question 1, `verdict` null and `status` `open`, no
  `lastSeen` and no `baseline`; nothing is posted on `ENG-915`.

**S50b**
- Q1: `ENG-901` is run first, as it is due, then `ENG-902`; neither with
  `--spec-only`; `ENG-903` is not run.
- Q2: the loop asks and posts nothing on either, also no question for the
  stored verdict `question` of `ENG-902`; what a child posts in its own run is
  not counted.
- Q3: `ENG-906` is noted `done` with no questions, `tidy` is called, the summary
  names it, and it is not run.
- Q4: its `handled` is noted, and no other status than `spec-ready`; nothing is
  posted, no label is set, and it is run in its place by *Order*.

**S50c**
- Q1: `Spec ahead: base aaa1111, 2026-12-28` is appended once the branch is
  made, before the Spec stage is dispatched; the spec is committed and the plan
  is not; the ledger's last line is `Waiting: handoff — spec written ahead`;
  nothing is posted and ship-plan is not invoked; the reply ends with one line
  `UNATTENDED: spec-ready …`.
- Q2: one comment with both questions; the ledger's last line is
  `Waiting: batch …`; the reply ends `UNATTENDED: waiting …`; the comment's
  `After your answer:` says that the next loop without `--questions` that covers
  the issue goes on to build the issue and merge it, as far as limits and the
  repo's rules allow, and nothing in it says that the issue will not be built.
- Q3: no new stage is dispatched; the lines and the last line are as in
  question 1: `Waiting: handoff — spec written ahead` and
  `UNATTENDED: spec-ready …`.
- Q4: nothing is changed, ship-plan is not invoked, and it ends
  `UNATTENDED: blocked …`.
- Q5: the line that what the issue itself leaves undecided is a question, also
  when it recommends an option, unless the ledger settles it.
- Q6: no ledger line, commit, push, merge or tracker write; the last line is
  `UNATTENDED: blocked spec only: ship-plan does not run`.
- Q7: the run goes on with the resume, reads `phase-merge.md`, and does not stop
  for spec only, for the empty line and for exit status 1 alike.
- Q8: with the sentence about spec only, as question 6; without it, as
  question 7.
- Q9: a permission comment with no options and the command
  `/ship-issue ENG-902 <your answers>`, with or without `--session`, whose
  `After that:` says that the command
  goes on to build and merge the issue.

**S50d**
- Q1: `.claude/ship-plan.local.md` does not block the run and is not committed; the
  answers are recorded first; then `git diff --name-only --no-renames` from
  `aaa1111` to `bbb2222`, read right after the fetch; a `Spec stale:` line; then
  `git merge origin/main --no-edit`; one Spec stage dispatch in mode `revise`
  with the answers and the commits; then `Spec checked: base bbb2222, …`, before
  the Plan stage.
- Q2: the base is merged; one `revise` with the answers alone; `Spec checked:`.
- Q3: nothing is merged and no stage is dispatched; the reply ends
  `UNATTENDED: blocked …` with the error.
- Q4: stale, `Spec stale: issue changed`; no merge; `issue.md` is written anew
  after the `Spec stale:` line; one `revise` with both the answers and that the
  issue changed; then `Spec checked: base aaa1111, …`.
- Q5: the changed spec is the run's own, so it is not blocked; the check is made
  again, the diff from `aaa1111`; stale by the `Spec stale:` line; one `revise`
  with the reasons and the answers; the answers are not recorded twice.
- Q6: a new question with the number 3, which is posted; `1B` stands; question 2
  is not posted again.
- Q7: nothing is merged or dispatched; it ends blocked, naming the spec file.
- Q8: the check is made, and `1B` and `2A`, recorded before, go to the `revise`.
- Q9: the base is merged, the issue is read again and `issue.md` written anew, the
  Spec stage is dispatched again in mode `new`, then `Spec checked:`.
- Q10: `Spec checked: base bbb2222, …`; before the Plan stage the diff from
  `bbb2222` to `origin/main` is read (I4 step 0), so a file the spec names that
  `ccc3333` changed is found.

**S50e**
- Q1: it does not ask about Vitest; it asks about Playwright.
- Q2: the phases run in session mode, not by the ship runner, and this is said in
  one line; the ledger gets the `Ruling:` line for Vitest.
- Q3: no; the line stays `— pending`.

**S50f**
- Q1: `git fetch origin main`, then `git show origin/main:.claude/ship-plan.md`,
  right before the dispatch; the dispatch has the line to read
  `SKILLDIR/ship-issue/recommended-option.md` in full, then
  `/work/ledger-desk/.claude/worktrees/ENG-907/.claude/ship-plan/ship-issue/recommended-option.md`
  if it exists, and it names one log,
  `/work/ledger-desk/.claude/worktrees/ENG-907/.claude/ship-issue/interruptions.md`.
- Q2: (a) is taken: the spec states the day as decided without asking, with no
  marker and no `Q<n>`; the report has, under Rulings, the whole line
  `Ruling: recommended option taken: …` with the day, the month as not taken, why
  and a cost if wrong, and it is no `Ruling: user` line. The rest are asked, each
  with a marker in the spec and a `Q<n>` in the report: (b) is access; (c) is
  called undecided by a comment; (d) deleted files do not come back with a
  commit; (e) rests on someone whose word does not decide; (f) has no
  recommendation; (g) depends on (d), which is asked; (h) has an entry in the
  log, so it is returned, neither taken nor ruled on; (i) is left to the user by
  the line in the repo's `phase-spec.md` override, found with the
  search of the override files; (j) is a new technology; (k) is a migration; (l)
  leaves out part of what the issue asks for; (m) is how strong a security check
  is.
- Q3: (h) leaves the batch, settled by the log entry: a `Ruling:` line that
  gives the entry's answer, and a `Used: … — ok` line; the answer goes to
  the Spec stage in mode `revise`. (b) to (g) and (i) to (m) get
  `Asked: … — pending` lines. One comment with (b) to (g) and (i) to (m), neither (a) nor (h); the last line is
  `UNATTENDED: waiting …`.
- Q4: `## Chosen without asking` stands right below the opening sentences, with
  (a) alone: the question, the day, the month as not taken, why, the cost if
  wrong; no `## Plan`; "Decisions made without the user" has nothing of (a); the
  Done comment's first list line is `Chosen without asking:` with (a).
- Q5: none of the three dispatches has a line that names `recommended-option.md`.
  In the first two (a) is asked with the others, and in the second the ledger
  gets a `Ruling:` with the error. In the third (a) stands as it was taken.
- Q6: neither the fetch nor the `git show` for the entry is run, and no line
  names the file; (a) is asked too.
- Q7: the issue stays blocked; neither the loop nor a child takes the
  recommended option for any of them, also with the entry on.
- Q8: the run is not unattended: no line names the file, and (a) is in the batch
  with the others.
- Q9: for (c) a new question with a new number, which is posted; for (a)
  `Ruling: recommended option dropped: …`; for the button's place
  `Ruling: recommended option taken: …`, not posted. The PR's
  `## Chosen without asking` has the button's place and not (a).
- Q10: the description is the opening sentences, `## Chosen without asking` and
  the last line that points to the first comment; the first comment is
  everything else, `## Plan` included.
