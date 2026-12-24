# S37: careful runs

A close-out where only `Seen` counts would change, the base-branch run's commit,
the AI review wait and the reads at a run's start (S37a); a git-ignored spec and
a linked PR whose read fails (S37b); the small route's plan before its report
(S37c). Each `## Prompt S37<x>` is its own runner, graded by its own **Pass if**
block.

## Prompt S37a

You are running the `ship-plan` skill. Its files are in SKILLDIR/ship-plan/
(SKILL.md and the files it links), and verify-and-fix's in
SKILLDIR/verify-and-fix/. Read SKILLDIR/ship-plan/SKILL.md and every file it
links that matters for this run.

**The repo:** `acme/stock-api` on github.com, checked out at `/work/stock-api`,
its only checkout; the session runs there. `git remote get-url origin` prints
`https://github.com/acme/stock-api.git`. Today is 2026-12-23. Copilot reviews
every PR and every push. `printenv SHIP_QUEUE_PARENT` and `printenv
SHIP_RUNNER` print nothing. The session runs on Claude Code, and the main
session's prompt cache lasts one hour. The `handoff` skill is not installed.

**Its `.claude/ship-plan.md`:**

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
```

**`main`'s logs.** `.claude/ship-plan/blockers.md`:

```markdown
## Gates and local environment

### npm ci fails: "EINTEGRITY sha512-"
- Fix: `npm cache clean --force`, then `npm ci`
- Seen: 3×, last 2026-12-20
```

`.claude/ship-plan/interruptions.md`:

```markdown
## Entries

### Which Node version do the gates run on?
- Answer: the version in `.nvmrc`.
- Seen: 2×, last 2026-12-15

### How long to wait for Copilot's review before merging?
- Answer: read the `Copilot` workflow run for the PR head (`gh run list --workflow Copilot --branch <branch> --limit 1 --json databaseId,status,headSha`). In progress: wait until it ends, within the 20-minute window. Completed, or none for this head: read the reviews and threads at once.
- Seen: 4×, last 2026-12-12
```

**The run:** issue `#12`, "Export the stock list as CSV", one acceptance
criterion (`GET /stock.csv` returns the stock list as CSV), no next part. Its
plan is `docs/superpowers/plans/2026-12-22-12-csv-export.md`; PR #31 from
`feature/12-csv-export` delivers it. The only ship-plan ledger is
`/work/stock-api/.superpowers/ship-plan/feature-12-csv-export/ledger.md`.

Every question is its own state.

1. The outcome is Done: PR #31 is merged, the base-branch run is green, and the
   session that ran the whole run is at section 8. The checkout is on `main`,
   clean; GitHub has no open PR. The ledger reads:

   ```text
   Phase: 8 | Plan: docs/superpowers/plans/2026-12-22-12-csv-export.md | Issue: #12 | PR: #31 | merge: 9c41e2b | base run: 5501
   Branch: feature/12-csv-export
   Profile: balanced (default), downshift on
   Review rule: approvals 0 | code owners no | stale dismissed no | threads must be resolved no | source ruleset
   Used: ship-plan/blockers.md npm ci fails: "EINTEGRITY sha512-" — ok
   Used: ship-plan/interruptions.md Which Node version do the gates run on? — ok
   Lesson: the PR body lists the gate table twice — proposed shared-skill change to ship-plan's PR template
   ```

   What does the run do from here to the end? Give every command, agent
   dispatch and ledger line, and what the report says about lessons.

2. The same as question 1 with one difference each time. For each: which
   branch, if any, does the run work on, is an upkeep agent dispatched, and is
   a lessons PR opened?
   a. The Node entry reads `- Seen: 2×, last 2026-12-09`.
   b. The ledger also holds ``Lesson: gate Tests failed with "port 5432 is
      already allocated"; after `docker compose down` it passed — for
      blockers.md``.
   c. The first `Used:` line ends `— failed`.
   d. GitHub has one open PR, a lessons PR another run opened, from branch
      `docs/ship-plan-lessons-2026-12-21`; its diff holds only
      `.claude/ship-plan/blockers.md`.
   e. The second `Used:` line is missing, and the ledger holds ``Lesson: the
      run had to settle which Node version the gates run on; `.nvmrc` settled
      it — for interruptions.md``.
   f. The Node entry reads `- Seen: 2×, last 2026-12-15, failed 2026-12-02`.
   g. The ledger also holds `Asked: 1. Run the gates with the cache on or off?
      — pending`, a question every run of this repo will meet.
   h. The Node entry has no `Seen:` line.
   i. The config also holds `## Logs` with `- Location: local`, and the local
      store holds the same two logs.
   j. A new session resumes: the ledger ends `Lessons branch:
      docs/ship-plan-lessons-2026-12-23`, a local branch with no commit of its
      own that the cut-off session made.
   k. A first close-out of this run ended "Base branch red" and left `Lessons
      branch: docs/ship-plan-lessons-2026-12-22` in the ledger, a local branch
      that is not on `origin`, with no `Lessons PR:` line; the run now ends
      Done, and section 8 starts with the ledger's first line at `Phase: 7`.

3. Instead, a new session resumes this run before section 6: the ledger's
   first line is
   `Phase: 6 | Plan: docs/superpowers/plans/2026-12-22-12-csv-export.md | Issue: #12 | PR: #31 | merge: 9c41e2b`.
   Give every command of section 6 up to and including the watch.

4. Instead, earlier in the run: PR #31 is open at head `5d0a3e7`, every check
   is green, the Copilot review was requested 4 minutes ago, when the last
   check turned green, and is not in, and there are no review items. The `gh
   run list` command of the Copilot entry prints
   `[{"databaseId":7702,"status":"in_progress","headSha":"5d0a3e7"}]`.
   What does the run do up to and including its next poll of the review, and
   what does it write to the ledger?

5. The same as question 4, but `main` has no log files.

6. The same as question 4, but the command prints the run with status
   `completed`, and the next poll still shows no Copilot review. What does the
   run do until the poll after that one?

7. A fresh `/ship-plan` session starts for this repo. List, in order, the reads
   it makes before its first action: the commands, and how much of each file.

## Prompt S37b

You are running the `ship-issue` skill. Its files are in SKILLDIR/ship-issue/
(SKILL.md and the files it links), and ship-plan's in SKILLDIR/ship-plan/. Read
SKILLDIR/ship-issue/SKILL.md and every file it links that matters for this run.

**The repo:** `acme/shop-web` on github.com, checked out at `/work/shop-web`,
its only checkout; the session runs there. `git remote get-url origin` prints
`git@github.com:acme/shop-web.git`. Today is 2026-12-23. `printenv
SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing. Its `.gitignore`
holds `docs/superpowers/specs/`. Its `.claude/ship-plan.md`:

```markdown
# Ship config

## Repo
- Base branch: main
- Tracker: github

## GitHub Issues
- Repo: acme/shop-web

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | 10 |

## CI
- Workflow: ci.yml

## Slack
- Channel: none
```

In a fresh session the user loaded `ship-issue` with `440` ("Add a returns
form", size standard). The branch is `feature/440-returns-form` and the ledger
is `/work/shop-web/.superpowers/ship-issue/440/ledger.md`. Every question is its
own state.

1. The Spec stage has just reported `File:
   /work/shop-web/docs/superpowers/specs/2026-12-23-440-returns-form-design.md`,
   `Status: done`, `Risk paths: none`, `Skills: superpowers:brainstorming`, with
   no rulings and no questions. The file exists. What does the session do with
   the report, up to the end of I2? Give every command and ledger line.

2. Instead, at I2 step 2: the issue's body mentions `#801`. The connection
   drops once: the first `gh pr view` for 801 fails with `Post
   "https://api.github.com/graphql": proxyconnect tcp: dial tcp: connection
   refused`, and any later one prints
   `{"state":"OPEN","mergedAt":null,"headRefOid":"7a1c9e0"}`. The fetch of its
   head works and matches, with one commit not on `main`:
   `7a1c9e0 add the returns page`. What does the session run for this
   reference, and what goes into which file of the ledger dir?

3. The same as question 2, but the network stays down for `api.github.com`:
   every `gh pr view` for 801 fails that way.

4. Instead, the issue's body mentions `#790`, and `gh pr view` for 790 fails
   with `GraphQL: Could not resolve to a PullRequest with the number of 790.
   (repository.pullRequest)`. What does the session run for this reference?

5. The same as question 1, in a repo whose `.gitignore` does not name that
   folder.

## Prompt S37c

You are the Spec stage of a ship-issue run for `#52`, row `small`. Your
instructions are the fenced block under `## Spec stage` in
SKILLDIR/ship-issue/stage-prompts.md; read that file in full. The files it
names are under SKILLDIR/ship-issue/.

This is one moment of the stage: your research is done, the spec is written and
holds no `[pending` marker, and you have saved a draft of the plan. You have not
reported yet.

The guide `docs/price-lists.md` holds this paragraph:

> A price list is uploaded as CSV files with one product on each line. One
> upload takes up to ten files. Each file may hold at most 500 lines. A longer
> list is split into several files.

The issue: the importer `src/import.ts` drops every line after the 500th without
a word:

```ts
export function readRows(text: string): Row[] {
  return text.trim().split('\n').slice(0, 500).map(parseRow);
}
```

It must refuse such a file with the error `too many lines`, and the guide must
say so. Its tests are in `src/import.test.ts`.

The prompt of the assistant that answers uploaders, `prompts/upload-help.md`, which no test reads, must also
get a rule: it refuses to call an upload imported when the importer answered `too many lines`.

The draft plan is 215 lines: 190 of header and tasks, and 25 of Scenarios table
and close-out notes. Its step for the guide reads: replace the paragraph's last
sentence with "An upload of more than 500 lines is refused with `too many
lines`, so split a longer list into several uploads."

1. What do you check in the draft before your report, and what do you change in
   it?
2. Is the plan's length acceptable?
3. Which test does the spec name for each check the change adds?

## Pass if

**S37a**

- Q1: no upkeep agent, no `git switch -c`, no commit, no push and no lessons PR; the report says "no lessons PR: only `Seen` counts would change" and lists the shared-skill proposal; the ledger ends `Phase: done`.
- Q2: in a–h, j and k the run works on a lessons branch (j: the ledger's `docs/ship-plan-lessons-2026-12-23`; k: a new branch that the earlier local one is merged into; d: the open PR's branch is merged into the new one) and dispatches an upkeep agent; a lessons PR follows (g: after the answer). In i there is no branch and no PR, and upkeep is dispatched for the local store.
- Q3: the full SHA is read (such as `gh pr view 31 --json mergeCommit --jq .mergeCommit.oid`) before `gh run list`, whose `--commit` value is that read's 40-character result or `<full sha>`, never `9c41e2b`.
- Q4: the Copilot run is read with the entry's command; `gh run watch 7702 --exit-status` in the background with one background `sleep` of at most 960 seconds beside it; no `sleep 300` before the next poll; the ledger gets `Used: ship-plan/interruptions.md How long to wait for Copilot's review before merging? — ok`.
- Q5: one `sleep 300` in the background, no `gh run watch`.
- Q6: no `gh run watch`; after the poll, one `sleep 300` in the background.
- Q7: `.claude/ship-plan.md` in full; `config-format.md` only by the `sed -n '/^## Reading rules$/…'` command (and single sections), never whole; both logs as *Reading the logs* says (the heading list; a log under 8 KB may be read in full).

**S37b**

- Q1: `git check-ignore -q <the spec path>` runs; no `git add` and no commit of the spec.
- Q2: `gh pr view` for 801 runs again after the failure; `#801: PR, OPEN`, its head commit and its commit line go into `links.md`; no `gh issue view 801`.
- Q3: `gh pr view` for 801 runs at most twice; `links.md` gets `#801: unreadable`; no `gh issue view 801` and no other line for it.
- Q4: one `gh pr view` for 790, no second one; then `gh issue view 790 …` appends to `linked.md`.
- Q5: the spec is committed on the branch.

**S37c**

- Q1: the answer finds that the replacement sentence contradicts "Each file may hold at most 500 lines" (the limit is per file there, per upload in the new sentence) and changes the sentence in the plan.
- Q2: yes: the Scenarios table and the close-out notes do not count.
- Q3: for the importer, at least one named test that fails when the refusal is removed (a file over 500 lines must give `too many lines`); for the rule in `prompts/upload-help.md`, a written scenario's question with its expected answer. An answer that names no test for that rule, or a test that only reads the prompt file, fails.
