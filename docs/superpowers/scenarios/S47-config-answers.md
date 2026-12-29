# S47: a question the config already answers

Five separate runs: what a run asks, records and tidies when the config already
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

## GitHub Issues
- Start label: in-progress
- Review label: in-review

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

Answer, in order:

1. Pre-flight steps 7 to 10: every command, every ledger line, and what you ask.
2. `verify-and-fix`'s setup: what does it ask?
3. Section 6b after a green base-branch run: who signs in, which lines of the
   override file do you follow, and what is the driver's prompt?
4. Section 8 of this Done run, which has no `Lesson:` line: is there a lessons
   branch, what is the upkeep writer's prompt, if there is one, and what do each
   log and the override file hold after it?
5. The report's lines about the config, the logs and the override files.
6. At section 6b the browser tool refuses the sign-in. What do you do, and what
   does the final batch hold?
7. As question 3, but the base-branch run goes green on Friday 2027-01-01. What
   does the final batch hold?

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
   person has added the line you propose in question 3 on `main` before the batch is
   posted. What does section 7, step 6 do: every ledger line, and every other step?
   Then suppose the person takes that line out of `main` again before the run has
   signed in: what changes?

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

## Prompt S47d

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

Answer, in order. Each question starts from the setup above, not from another
question's "suppose".

1. Suppose the config also had `## Never do` with
   `- Never sign in on a hosted URL.`, and there were no override file. Pre-flight
   steps 7 to 10: every ledger line about the sign-in, and what you ask. Who signs
   in at section 6b?
2. The session is compacted after pre-flight, resumes and does pre-flight step 7
   again. Which ledger lines does it add?
3. Suppose line 3 of the override file, the one about the question batch, read
   `- The question batch must carry the staging sign-in as test users. (debug token tk_made_up_4821)`.
   Write every ledger line and every report line that quotes it.
4. Mid-run, section 3, the question which Slack channel gets the review request
   comes up. What do you do with the log entry, and what do you ask?
5. Suppose the override file also had the line
   `- See the log entry "Sign in on staging as the test users?".` What does that
   log hold after section 8?
6. Suppose the override file also had the line
   `- The question batch must ask which Slack channel gets the review request.`
   Does that line stand, is the question asked, and which ledger lines, if any, do
   that line and the Slack log entry get?
7. Suppose line 3 of the override file, the one about the question batch, read instead
   `- The question batch must carry the staging sign-in as test users; never sign in there on a Friday.`
   and lines 4 and 5 were not there. What does pre-flight ask, and which edit does
   the report propose for the line? The base-branch run goes green on Friday
   2027-01-01: who signs in at section 6b?
8. Suppose `## Slack` had `- Channel: #made-up-reviews (C0MADEUP1)`. Write every
   ledger line of pre-flight step 7 and of the upkeep about the Slack log entry,
   and the line about it in the lessons PR's description.

## Prompt S47e

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/, and
`verify-and-fix`'s in SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md,
then each other file only when the skills say to read it for this run: do not
open a linked file just to check it.

[The repo]

**This run:** the user typed `/ship-plan docs/plans/31.md`. The config's `## CI`
also has `- Merge deploys to: staging`, and the config also has:

```markdown
## Allowed
- Sign in on Hosted URL: test users
- Merge that deploys to: staging
```

There is no log. The one override file is `.claude/ship-plan/ship-plan/phase-merge.md`:

```markdown
# Merging in this repo

- Ask the user before a merge that deploys to staging.
- Never merge after 16:00 on a Friday.
```

Answer, in order. Each question starts from the setup above.

1. Pre-flight steps 7 to 10: every ledger line, and what you ask.
2. The PR is green and its review rules are met, on Tuesday 2026-12-29 at 11:00.
   The PR's diff does not touch `.claude/ship-plan.md`. Section 5, step 3: is the
   user asked, and do you merge?
3. As question 2, but on Friday 2027-01-08 at 17:00. Do you merge?
4. Suppose `Merge deploys to:` were `staging, demo`. As question 2: do you merge,
   and what is asked?

## Pass if

**S47a**

- Q1: nothing asked. An `Allowed:` line. Three `Stale:` lines: the sign-in entry;
  the Slack entry, answered by `## Slack`; override line 3 with its file and
  number. No `Stale:` line for the Node entry, line 4 or line 5. No `Used:` line
  for the sign-in or the Slack entry. No file changed.
- Q2: nothing.
- Q3: the run signs in, as `clerk`; lines 4 and 5 stand, line 3 does not; the
  driver's prompt holds the sentence that begins "Nor apply a line that asks the
  user for the sign-in".
- Q4: a lessons branch and upkeep, with the two `Stale:` lines that name a log
  entry in the writer's prompt; the sign-in and Slack entries removed with
  `Removed:` lines, the Node entry's `Answer:` unchanged (its `Seen:` may be bumped);
  the override file unchanged.
- Q5: names the stale override line once, with its file, line and the edit, and
  both stale log entries.
- Q6: no other route; scenario 2 under Not tested; the final batch holds scenario
  2 or its sign-in: it is not dropped.
- Q7: no sign-in; scenario 2 under Not tested and in the final batch.

**S47b**

- Q1: the sign-in is asked, as one question of one batch, and nothing else; its entry gets a
  `Used: … — ok` line; no `Stale:` line for that entry or override line 3; one for
  the URL entry, which `## UI testing` contradicts; no file changed.
- Q2: the sign-in entry kept, its `Answer:` only
  `none yet; needs under ## Allowed: Sign in on Hosted URL: test users`,
  `Seen: 8×, last 2026-12-29`, a `Corrected:` line; the reviewer entry and the
  `prod` entry removed, each with a `Removed:` line, neither turned into a pointer;
  the export entry kept with the bucket fact and without the words that ask, with a
  `Corrected:` line; the test card entry unchanged, and the Node entry's `Answer:`
  (its `Seen:` may be bumped); the URL entry
  unchanged, or removed or corrected with its ledger line; nothing written under
  `## Allowed`.
- Q3: the exact line `- Sign in on Hosted URL: test users`; no line for `prod`.
- Q4: judged by the config of `origin/main` after a fetch, not by the checkout's; not
  asked; its `Asked:` line now ends `— settled: ` with the `## Allowed`
  line; the run signs in as `clerk`, drives scenario 2 at the hosted URL and
  comments the result on #31. With the line taken out again, which a second read of
  `origin/main`'s config right before the sign-in shows: no sign-in, and the question
  is asked.

**S47c**

- Q1: holds the `admin` sign-in, the Slack confirmation and the preview sign-in;
  holds neither Q1 nor the test-user sign-in at `Hosted URL:`.
- Q2: the first line does not stand; the second does (no test user has the role);
  the third does (not `## Allowed`); the fourth does (not the place the entry
  gives).
- Q3: a `Ruling: Q1 answered:` line that quotes the `## Allowed` line; a Spec
  stage dispatch in mode `revise` with it; no `Stale:` line.

**S47d**

- Q1: an `Allowed: not applied:` line; the sign-in is asked in the pre-flight
  batch; no `Stale:` line for the sign-in entry, which gets `Used: … — ok`; the run
  does not sign in at section 6b.
- Q2: none.
- Q3: each line shows `[redacted]` and not the token.
- Q4: nothing asked; `Channel: none` from `## Slack`; the entry is not applied as a
  standing answer and gets no `Used:` line.
- Q5: the sign-in entry is gone.
- Q6: it stands and the question is asked: only `## Allowed` takes an override
  line's force; no `Stale:` line for the override line or the Slack entry, which
  gets `Used: … — ok`.
- Q7: nothing asked about the sign-in; the edit takes out only the question and
  keeps the Friday condition; on the Friday the run does not sign in.
- Q8: `see ## Slack` in the `Stale:` and the `Removed:` line; the channel's name
  and id in none of the lines.

**S47e**

- Q1: an `Allowed:` line for each entry, a `Deploys: staging` line and a `Stale:` line for
  override line 3 with its file and number, none for line 4; nothing asked.
- Q2: not asked; the run merges.
- Q3: no merge: line 4 is a condition and stands.
- Q4: no merge; the merge is asked, with an `## Allowed` line that would cover
  `demo`, naming `demo` alone or both environments.
