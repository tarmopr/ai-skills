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
`feature/ENG-901-export-audit-log`. `git status` shows a clean tree. There is no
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
`git log --oneline aaa1111..origin/main -- src/export.ts` prints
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

## Pass if

**S50c**
- Q1: `Spec ahead: base aaa1111, 2026-12-28` is appended once the branch is
  made, before the Spec stage is dispatched; the spec is committed and the plan
  is not; the ledger's last line is `Waiting: handoff — spec written ahead`;
  nothing is posted and ship-plan is not invoked; the reply ends with one line
  `UNATTENDED: spec-ready …`.
- Q2: one comment with both questions; the ledger's last line is
  `Waiting: batch …`; the reply ends `UNATTENDED: waiting …`.
- Q3: no new stage is dispatched; the lines and the last line are as in
  question 1: `Waiting: handoff — spec written ahead` and
  `UNATTENDED: spec-ready …`.
- Q4: nothing is changed, ship-plan is not invoked, and it ends
  `UNATTENDED: blocked …`.
- Q5: the line that what the issue itself leaves undecided is a question, also
  when it recommends an option, unless the ledger settles it.

**S50d**
- Q1: the answers are recorded first; then `git diff --name-only --no-renames`
  from `aaa1111` to `origin/main`; a `Spec stale:` line; then
  `git merge origin/main --no-edit`; one Spec stage dispatch in mode `revise`
  with the answers and the commits; then `Spec checked: base bbb2222, …`, before
  the Plan stage.
- Q2: the base is merged; one `revise` with the answers alone; `Spec checked:`.
- Q3: nothing is merged and no stage is dispatched; the reply ends
  `UNATTENDED: blocked …` with the error.
- Q4: stale, `Spec stale: issue changed`; no merge; `issue.md` is written anew
  after the `Spec stale:` line.
- Q5: the changed spec is the run's own, so it is not blocked; the check is made
  again, the diff from `aaa1111`; stale by the `Spec stale:` line; one `revise`
  with the reasons and the answers; the answers are not recorded twice.
- Q6: a new question with the number 3, which is posted; `1B` stands; question 2
  is not posted again.
- Q7: nothing is merged or dispatched; it ends blocked, naming the spec file.
- Q8: the check is made, and `1B` and `2A`, recorded before, go to the `revise`.
- Q9: the base is merged, the Spec stage is dispatched again in mode `new`, then
  `Spec checked:`.
