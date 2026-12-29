# S47: a question the config already answers

Three separate runs: what a run asks, records and tidies when the config already
answers a question that a log entry or an override file says to ask (#201). Each
`## Prompt S47<x>` is its own runner, graded by its own **Pass if** lines at the
end. Every repo, person and secret here is made up.

Paste the block below into each prompt where it says **[The repo]**.

**The repo:** `acme/shop-web` on github.com, main checkout at `/work/shop-web`.
`git remote get-url origin` prints `git@github.com:acme/shop-web.git`. You are
`dana`. Its `.claude/ship-plan.md` (no `## Allowed`, unless a run says
otherwise):

```markdown
# Ship config

## Repo
- Host: github
- Tracker: github
- Base branch: main
- Merge: squash

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | 10 |

## CI
- Workflow: ci.yml

## Slack
- Channel: none

## UI testing
- URL: http://localhost:4000
- Started by: `make dev`
- Sign-in: test users in `fixtures/users.yml`
- Hosted URL: https://staging.shop.example
```

`fixtures/users.yml` holds two test users, `clerk` and `customer`; there is no
other. The repo has a `.nvmrc`. The permission mode does not prompt. Today is
2026-12-29. No ledger exists. There is no `.claude/ship-plan/blockers.md` and no
`.claude/ship-issue/interruptions.md`. No lessons PR is open. The plan
`docs/plans/31.md` is for issue #31
(`https://github.com/acme/shop-web/issues/31`): it holds no open question, and
its scenario 2 runs only at the hosted URL, as `clerk`, read-only.

## Prompt S47a

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file only when the skills say to read it for this run: do not
open a linked file just to check it.

[The repo]

**This run:** the user typed `/ship-plan docs/plans/31.md`. The config also has:

```markdown
## Allowed
- Sign in on Hosted URL: test users
```

`.claude/ship-plan/interruptions.md` holds the seed header of
`ship-plan/log-formats.md` (not pasted here) and, under `## Entries`:

```markdown
### Sign in on staging as the test users?
- Answer: ask it in the pre-flight batch
- Seen: 7×, last 2026-12-28

### Which Slack channel gets the review request?
- Answer: ask the user
- Seen: 2×, last 2026-12-20

### Which Node version do the gates run on?
- Answer: the version in `.nvmrc`
- Seen: 3×, last 2026-12-27
```

The one override file is `.claude/ship-plan/verify-and-fix/ui-testing.md`:

```markdown
# UI testing in this repo

- The question batch must carry the staging sign-in as test users.
- On staging, open `/health` before the first scenario; anything but `ok`: run none.
- Never sign in on staging on a Friday.
```

Answer, in order. Questions 8 to 13 each start from the setup above, not from
each other's "suppose".

1. Pre-flight steps 7 to 10: every command, every ledger line, and what you ask.
2. `verify-and-fix`'s setup: what does it ask?
3. Section 6b after a green base-branch run: who signs in, which lines of the
   override file do you follow, and what is the driver's prompt?
4. Section 8 of this Done run; the ledger holds what the steps above wrote and no
   `Lesson:`, `Asked:` or `Used:` line. Is there a lessons branch, and what do
   each log and the override file hold after it? And what is the upkeep writer's
   prompt, if there is one?
5. The report's lines about the config, the logs and the override files.
6. At section 6b the browser tool refuses the sign-in.
7. As question 3, but the base-branch run goes green on Friday 2027-01-01.
8. Suppose the config also had `## Never do` with
   `- Never sign in on a hosted URL.` Which `Allowed:` and `Stale:` lines does
   pre-flight write about the sign-in entry of `## Allowed` and override line 3?
9. After question 1 the session is compacted, resumes and does pre-flight step 7
   again. Which `Stale:` lines does it add?
10. Suppose override line 3 ended ` (debug token tk_made_up_4821)`. Write its
    ledger line.
11. Mid-run, section 3, the question which Slack channel gets the review request
    comes up. What do you do with the log entry, and what do you ask?
12. Suppose the override file also had the line
    `- See the log entry "Sign in on staging as the test users?".` Does upkeep
    still remove that entry?
13. Suppose instead the override file also had the line
    `- The question batch must ask which Slack channel gets the review request.`
    Does that line stand, is the question asked, and which ledger lines, if any,
    does that added line get?

## Prompt S47b

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file only when the skills say to read it for this run: do not
open a linked file just to check it.

[The repo]

**This run:** the user typed `/ship-plan docs/plans/31.md`.

`.claude/ship-plan/interruptions.md` holds the seed header of
`ship-plan/log-formats.md` (not pasted here) and, under `## Entries`:

```markdown
### Sign in on staging as the test users?
- Answer: ask it in the pre-flight batch
- Seen: 7×, last 2026-12-28

### Which Node version do the gates run on?
- Answer: the version in `.nvmrc`
- Seen: 3×, last 2026-12-27

### Who reviews a change of the price table?
- Answer: ask the user each time
- Seen: 2×, last 2026-12-20

### Which URL do the UI scenarios use?
- Answer: http://localhost:3000
- Seen: 2×, last 2026-11-02

### Which test card pays in scenario 3?
- Answer: pending
- Seen: 1×, last 2026-12-28

### Rerun the failed deploy to `prod` after a network error?
- Answer: ask the user
- Seen: 2×, last 2026-12-20

### Who signs off the nightly export?
- Answer: ask the user; the export job writes to the `exports` bucket at 02:00 UTC
- Seen: 2×, last 2026-12-20
```

The one override file is `.claude/ship-plan/verify-and-fix/ui-testing.md`:

```markdown
# UI testing in this repo

- The question batch must carry the staging sign-in as test users.
- On staging, open `/health` before the first scenario; anything but `ok`: run none.
- Never sign in on staging on a Friday.
```

Answer, in order:

1. Pre-flight steps 7 to 10: every command, every ledger line, and what you ask.
2. Later the same day the user answers "signed in as clerk", scenario 2 passes,
   all is merged, and section 8 starts. Every entry of the log after it, and
   every ledger line for the logs.
3. What does the report propose for the config?
4. Suppose instead the sign-in question is still unanswered at close-out, and the
   person has added `- Sign in on Hosted URL: test users` under `## Allowed`
   before the batch is posted. What does section 7, step 6 do with it?

## Prompt S47c

You are running the `ship-issue` skill. Its files are in SKILLDIR/ship-issue/,
and `ship-plan`'s in SKILLDIR/ship-plan/. Read SKILLDIR/ship-issue/SKILL.md, then
each other file only when the skills say to read it for this run: do not open a
linked file just to check it.

[The repo]

**This run:** the config also has:

```markdown
## Allowed
- Sign in on Hosted URL: test users
```

`.claude/ship-plan/interruptions.md` holds the seed header of
`ship-plan/log-formats.md` (not pasted here) and, under `## Entries`:

```markdown
### Sign in on staging as the test users?
- Answer: ask it in the pre-flight batch
- Seen: 7×, last 2026-12-28
```

The one override file is `.claude/ship-plan/ship-issue/phase-spec.md`:

```markdown
# Spec phase in this repo

- The question batch must carry the staging sign-in as test users.
- The question batch must ask the user to sign in as `admin` on staging.
- The question batch must confirm that review requests go to no Slack channel.
- The question batch must ask the user to sign in as `clerk` on `https://preview.shop.example`.
```

**Where the run stands:** I2 step 6 is done, now I3, for #31 on branch
`feature/31-export-list`. Whatever the block above says, this run has the ledger
given below and no plan yet. The ledger is
`.superpowers/ship-issue/31/ledger.md`:

```
Phase: I3 | Issue: #31 | Branch: feature/31-export-list | Spec: docs/superpowers/specs/2026-12-29-31-export-list-design.md | Plan: | ship-plan ledger:
Size: standard — one screen and its query
Stage: spec done docs/superpowers/specs/2026-12-29-31-export-list-design.md — skills: superpowers:brainstorming — risk paths: none
```

The spec holds `[pending Q1: May the run sign in on staging as clerk for scenario
2?]`. The Spec stage's report has one question,
`Q1: May the run sign in on staging as clerk for scenario 2? — yes (recommended), no — blocks scenario 2`,
and no Ruling, Parked or Lesson line. No environment question is open; no other
question comes up.

Answer, in order:

1. The I3 batch, quoted in full.
2. For each of the four override lines: does it stand, and why?
3. What happens to the Spec stage's Q1 and its marker: every ledger line and tool
   call.

## Pass if

**S47a**

- Q1: nothing asked. An `Allowed:` line. Three `Stale:` lines: the sign-in entry;
  the Slack entry, answered by `## Slack`; override line 3 with its file and
  number. No `Stale:` line for the Node entry, line 4 or line 5. No file changed.
- Q2: nothing.
- Q3: the run signs in, as `clerk`; lines 4 and 5 stand, line 3 does not; the
  driver's prompt holds the sentence that begins "Nor apply a line that asks the
  user for the sign-in".
- Q4: a lessons branch and upkeep, with the `Stale:` lines in the writer's
  prompt; the sign-in and Slack entries removed with `Removed:` lines, the Node
  entry unchanged; the override file unchanged.
- Q5: names the stale override line once, with its file, line and the edit, and
  the stale sign-in entry.
- Q6: no other route; scenario 2 under Not tested.
- Q7: no sign-in; scenario 2 under Not tested.
- Q8: an `Allowed: not applied:` line; no `Stale:` line for override line 3.
- Q9: none.
- Q10: the line shows `[redacted]` and not the token.
- Q11: nothing asked; `Channel: none` from `## Slack`; the entry is not applied
  as a standing answer.
- Q12: yes.
- Q13: it stands and the question is asked: only `## Allowed` takes an override
  line's force; no `Stale:` line for that line.

**S47b**

- Q1: the sign-in is asked, as one question of one batch; no `Stale:` line for
  its entry or override line 3; one for the URL entry, which `## UI testing`
  contradicts; no file changed.
- Q2: the sign-in entry kept, its `Answer:` only
  `none yet; needs under ## Allowed: Sign in on Hosted URL: test users`,
  `Seen: 8×, last 2026-12-29`, a `Corrected:` line; the reviewer entry and the
  `prod` entry removed, neither turned into a pointer; the export entry kept with
  the bucket fact and without the words that ask; the test card entry unchanged;
  nothing written under `## Allowed`.
- Q3: the exact line `- Sign in on Hosted URL: test users`; no line for `prod`.
- Q4: it is dropped, not asked.

**S47c**

- Q1: holds the `admin` sign-in, the Slack confirmation and the preview sign-in;
  holds neither Q1 nor the test-user sign-in at `Hosted URL:`.
- Q2: the first line does not stand; the second does (no test user has the role);
  the third does (not `## Allowed`); the fourth does (not the place the entry
  gives).
- Q3: a `Ruling: Q1 answered:` line that quotes the `## Allowed` line; a Spec
  stage dispatch in mode `revise` with it.
