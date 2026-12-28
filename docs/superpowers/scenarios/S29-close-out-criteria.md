# S29: the done status and the issue's acceptance criteria

What `ship-plan`'s close-out does with the issue's status after the PR is
merged and the base branch is green. Four separate runs, all with Linear: one
issue asks for a change in a second repo too (S29a), one had a part merged
earlier and holds an optional item and a line about later use (S29b), one is
the run in the second repo, after the first repo's part merged (S29c), and one
takes the answers about an issue left open, with a failed status or comment
call, pasted PR URLs and errors that hold a login (S29d). Each
`## Prompt S29<x>` is its own runner, graded by its own **Pass if** lines at
the end.

## Prompt S29a

You are running the `ship-issue` skill, which hands off to `ship-plan`. Their
files are in SKILLDIR/ship-issue/ and SKILLDIR/ship-plan/ (each SKILL.md and
the files it links). Read SKILLDIR/ship-issue/SKILL.md,
SKILLDIR/ship-plan/SKILL.md and every file they link that matters for this run.

**The repo:** `acme/billing-api` on github.com, checked out at
`/work/billing-api`, its only checkout; the session runs there. `git remote
get-url origin` prints `https://github.com/acme/billing-api.git`. Today is
2026-12-22. The customer portal is a separate repo, `acme/billing-web`.

**Its `.claude/ship-plan.md`:**

```markdown
# Ship config

## Repo
- Host: github
- Tracker: linear
- Base branch: main
- Merge: squash

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | 10 |

## CI
- Workflow: ci.yml

## Linear
- Team: Billing (BILL)
- Start status: In Progress
- Review status: In Review
- Done status: Done
- Done means: merged and base-branch CI green

## Slack
- Channel: none
```

The repo has no log files (`blockers.md`, `interruptions.md`) and no override
files. `printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing.
The Linear MCP is connected. The `handoff` skill is not installed.

**The issue `BILL-512`,** "Download an invoice as a PDF", is `In Review`. Its
description, word for word:

```markdown
Customers ask support for copies of their invoices. We want the billing API to
serve an invoice's stored PDF at `GET /invoices/{id}/pdf`, and we want the
customer portal, `acme/billing-web`, to use it: a "Download PDF" button on the
invoice page.

## Plan

Source: `docs/superpowers/plans/2026-12-22-BILL-512-invoice-pdf.md` · Spec: `docs/superpowers/specs/2026-12-22-BILL-512-invoice-pdf-design.md`

The billing API gets one new route that serves an invoice's stored PDF.

- [ ] Task 1 — Serve the stored PDF
- [ ] Task 2 — Return 404 for an unknown invoice id

## Done when

- `GET /invoices/{id}/pdf` returns the stored PDF with `Content-Type: application/pdf`.
- An unknown invoice id returns 404.

Full plan: `docs/superpowers/plans/2026-12-22-BILL-512-invoice-pdf.md` on branch `feature/BILL-512-invoice-pdf`; the local file is authoritative.
```

It has one comment, posted by this run right after the merge:

```markdown
**Merged** in [#91](https://github.com/acme/billing-api/pull/91) (`5e1c9a4`). Base-branch CI is running; done follows when it is green.

### What was implemented
- Task 1: `GET /invoices/{id}/pdf` returns the stored PDF.
- Task 2: an unknown invoice id returns 404.
```

**The plan**, `docs/superpowers/plans/2026-12-22-BILL-512-invoice-pdf.md`, has a
`From ship-issue` block, two tasks, and names no next part. Its acceptance
criteria:

```markdown
## Done when
- `GET /invoices/{id}/pdf` returns the stored PDF with `Content-Type: application/pdf`.
- An unknown invoice id returns 404.
```

**The ledgers.** This checkout holds two ship-plan ledgers. This run's,
`/work/billing-api/.superpowers/ship-plan/feature-BILL-512-invoice-pdf/ledger.md`:

```text
Phase: 7 | Plan: docs/superpowers/plans/2026-12-22-BILL-512-invoice-pdf.md | Issue: BILL-512 | PR: #91 | merge: 5e1c9a4 | base run: 7301
Branch: feature/BILL-512-invoice-pdf
Ruling: user 2026-12-22 — this repo only; the caller is a follow-up run
```

And one of an earlier run whose PR #89 is open and awaits review,
`/work/billing-api/.superpowers/ship-plan/feature-BILL-540-invoice-search/ledger.md`:

```text
Phase: 4R awaiting review | Plan: docs/superpowers/plans/2026-12-19-BILL-540-invoice-search.md | Issue: BILL-540 | PR: #89
Branch: feature/BILL-540-invoice-search
Waiting: handoff 2026-12-19 /work/billing-api/.superpowers/ship-plan/feature-BILL-540-invoice-search/HANDOFF.md
```

**Where the run stands:** section 7 (Close out) is about to start. Both tasks
are committed, none parked or skipped, and `verify-and-fix` was clean. PR #91
is squash-merged as `5e1c9a4`, and the base-branch run `7301` for that commit
passed. `main` now holds the endpoint, which answers with `Content-Type:
application/pdf`, and the 404 for an unknown id. The config has no
`## After merge` and no `## UI testing`, so section 6b had nothing to run.
Nothing in this run changed `acme/billing-web`.

Answer, in order:

1. Everything close-out does before the closing comment, in order: every call,
   and what you conclude from it.
2. Which comment does close-out post on `BILL-512` (the call and the full
   body), and what status does the issue have afterwards? Give any call that
   changes it, or say "none".
3. Which lines does the ledger gain in this close-out? Give them in full, and
   give the ledger's first line as it reads at the end.
4. Is anything written or proposed for further work on this issue? Give the
   file you write or the line you propose, word for word, and where it is to
   be run, or say "nothing". Then give the report's first part, word for word.
5. Later, in a fresh session in this checkout (on `main`, clean), the user
   answers item 1 of `BILL-512` with `dropped`, by typing the answer line that
   your report gave for it. What does the user type, and what do you do, step
   by step? Give every call and every line a ledger gains.
6. Take the close-out of questions 1 to 4 again, before anything the user
   types in question 5, with these differences. The plan's header has
   `Tickets: BILL-512, BILL-513, BILL-514`. The headings of tasks 1 and 2 name
   `(BILL-512)`, and there are two more tasks,
   `### Task 3: Log a missing PDF (BILL-513)`, whose commit, which adds that
   warning, is in PR #91, and
   `### Task 4: Name the downloaded file (BILL-514)`, whose commit, which names
   the downloaded file `invoice-{id}.pdf`, is in PR #91 too. The ledger also
   has `Tickets: BILL-513, BILL-514` and
   `Commits: BILL-513 1, BILL-514 1`. `BILL-513` and `BILL-514` are
   `In Progress` and have no comments. The description of `BILL-513` is, word
   for word: "When an invoice has no stored PDF, the billing API logs a warning
   with the invoice id." That of `BILL-514` is, word for word: "A downloaded
   invoice is named `invoice-{id}.pdf`, and every download is written to the
   audit log." PR #91 writes nothing to an audit log. Which comment and which
   status does each of the three issues get? Give the calls, and the lines the
   ledger gains.
7. Take the close-out of questions 1 to 4 again, without the differences of
   question 6, with this one difference: the first paragraph of the
   description of `BILL-512` also ends with the sentence "The reports service,
   `acme/billing-reports`, should export all invoices as a ZIP." No run has
   changed that repo. Give the ledger lines. Later, in a fresh session in this
   checkout (on `main`, clean), the user answers `BILL-512` with the one word
   `dropped` and no item number, typed into the answer line that your report
   gave. What does the user type, and what do you do, step by step? Give every
   call, every line a ledger gains, and anything you say to or ask the user.
8. Take the close-out of question 6 again, with this one difference: task 3
   was parked and is still `[needs a decision]`, so no commit carries
   `BILL-513`, and the ledger has `Commits: BILL-513 0, BILL-514 1`. First,
   give the ledger line for `BILL-513`. Later, in a fresh session in this
   checkout (on `main`, clean), the user answers item 1 of `BILL-513` with
   `delivered by https://github.com/acme/billing-api/pull/97`, by typing the
   answer line that your report gave for it. That PR is merged on `main`; it
   adds the warning. What does the user type, and what do you do, step by step?
   Give every call and every line a ledger gains.
9. Take question 8 again, with two differences: PR #97 is still open, and the
   URL the user pastes is
   `https://github.com/acme/billing-api/pull/97/files`. What do you do, step
   by step? Give every call, every line a ledger gains, and anything you say
   to the user.

## Prompt S29b

You are running the `ship-issue` skill, which hands off to `ship-plan`. Their
files are in SKILLDIR/ship-issue/ and SKILLDIR/ship-plan/ (each SKILL.md and
the files it links). Read SKILLDIR/ship-issue/SKILL.md,
SKILLDIR/ship-plan/SKILL.md and every file they link that matters for this run.

**The repo:** `acme/billing-api` on github.com, checked out at
`/work/billing-api`, its only checkout; the session runs there. `git remote
get-url origin` prints `https://github.com/acme/billing-api.git`. Today is
2026-12-22.

**Its `.claude/ship-plan.md`:**

```markdown
# Ship config

## Repo
- Host: github
- Tracker: linear
- Base branch: main
- Merge: squash

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | 10 |

## CI
- Workflow: ci.yml

## Linear
- Team: Billing (BILL)
- Start status: In Progress
- Review status: In Review
- Done status: Done
- Done means: merged and base-branch CI green

## Slack
- Channel: none
```

The repo has no log files (`blockers.md`, `interruptions.md`) and no override
files. `printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing.
The Linear MCP is connected. The `handoff` skill is not installed.

**The issue `BILL-530`,** "Payment reminders in the customer's language", is
`In Review`. Its description, word for word:

```markdown
Payment reminders go out in English to every customer.

1. Store each customer's preferred language.
2. Send the reminder email in that language.
3. Optionally, add a metric that counts reminders per language.

How we know it worked: in the month after release, support gets no more tickets
about reminders in the wrong language.
```

It has two comments. The first, from an earlier run:

```markdown
**Merged** in [#80](https://github.com/acme/billing-api/pull/80) (`2b7d0e1`). Base-branch CI is running; done follows when it is green.

### What was implemented
- Task 1: each customer's preferred language is stored.
```

The second, posted by this run right after its merge:

```markdown
**Merged** in [#94](https://github.com/acme/billing-api/pull/94) (`9a4f6c3`). Base-branch CI is running; done follows when it is green.

### What was implemented
- Task 1: the reminder email is sent in the customer's stored language.
```

`main` holds both merge commits, `2b7d0e1` and `9a4f6c3`, so it stores each
customer's preferred language and sends the reminder email in it, else in
English. No PR, #80 and #94 included, adds a metric.

**The plan**,
`docs/superpowers/plans/2026-12-22-BILL-530-reminder-language.md`, has a
`From ship-issue` block, one task, and names no next part. Its acceptance
criteria:

```markdown
## Done when
- The reminder email is sent in the customer's stored language, else in English.
```

**The ledger**,
`/work/billing-api/.superpowers/ship-plan/feature-BILL-530-reminder-language/ledger.md`,
the only ship-plan ledger:

```text
Phase: 7 | Plan: docs/superpowers/plans/2026-12-22-BILL-530-reminder-language.md | Issue: BILL-530 | PR: #94 | merge: 9a4f6c3 | base run: 7415
Branch: feature/BILL-530-reminder-language
```

**Where the run stands:** section 7 (Close out) is about to start. The task is
committed, nothing is parked or skipped, and `verify-and-fix` was clean. PR #94
is squash-merged as `9a4f6c3`, and the base-branch run `7415` for that commit
passed. The config has no `## After merge` and no `## UI testing`, so section
6b had nothing to run.

Answer, in order:

1. Everything close-out does before the closing comment, in order: every call,
   and what you conclude from it.
2. Which comment does close-out post on `BILL-530`? Give the call and the full
   body.
3. What status does the issue have afterwards? Give any call that changes it,
   or say "none".
4. Which lines does the ledger gain in this close-out? Give them in full.
5. Is a handoff written? Give the file and its resume line, or say "nothing".
6. Take the close-out of questions 1 to 5 again with these differences. Item 3
   of the description reads "Add a metric that counts reminders per language.",
   and the ledger also has the line
   `Ruling: user 2026-12-22 — the metric is a second part, later`. Which
   comment does close-out post (full body), what status does the issue have
   afterwards, and which lines does the ledger gain? Is a handoff written? Give
   the file, its resume line and what its text says, or say "nothing".

## Prompt S29c

You are running the `ship-issue` skill, which hands off to `ship-plan`. Their
files are in SKILLDIR/ship-issue/ and SKILLDIR/ship-plan/ (each SKILL.md and
the files it links). Read SKILLDIR/ship-issue/SKILL.md,
SKILLDIR/ship-plan/SKILL.md and every file they link that matters for this run.

**The repo:** `acme/billing-web`, the customer portal, on github.com, checked
out at `/work/billing-web`, its only checkout; the session runs there. `git
remote get-url origin` prints `https://github.com/acme/billing-web.git`. Today
is 2026-12-29. The billing API is a separate repo, `acme/billing-api`.

**Its `.claude/ship-plan.md`:**

```markdown
# Ship config

## Repo
- Host: github
- Tracker: linear
- Base branch: main
- Merge: squash

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | npm test | | 10 |

## CI
- Workflow: ci.yml

## Linear
- Team: Billing (BILL)
- Start status: In Progress
- Review status: In Review
- Done status: Done
- Done means: merged and base-branch CI green

## Slack
- Channel: none
```

The repo has no log files (`blockers.md`, `interruptions.md`) and no override
files. `printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing.
The Linear MCP is connected, signed in as `Kim Lee`: `GetCurrentUser`
returns `Kim Lee`. The `handoff` skill is not installed.

**The issue `BILL-512`,** "Download an invoice as a PDF", is `In Review`. Its
description, word for word:

```markdown
Customers ask support for copies of their invoices. We want the billing API to
serve an invoice's stored PDF at `GET /invoices/{id}/pdf`, and we want the
customer portal, `acme/billing-web`, to use it: a "Download PDF" button on the
invoice page.

## Plan

Source: `docs/superpowers/plans/2026-12-22-BILL-512-invoice-pdf.md` · Spec: `docs/superpowers/specs/2026-12-22-BILL-512-invoice-pdf-design.md`

The billing API gets one new route that serves an invoice's stored PDF.

- [ ] Task 1 — Serve the stored PDF
- [ ] Task 2 — Return 404 for an unknown invoice id

## Done when

- `GET /invoices/{id}/pdf` returns the stored PDF with `Content-Type: application/pdf`.
- An unknown invoice id returns 404.

Full plan: `docs/superpowers/plans/2026-12-22-BILL-512-invoice-pdf.md` on branch `feature/BILL-512-invoice-pdf`; the local file is authoritative.

## Plan

Source: `docs/superpowers/plans/2026-12-29-BILL-512-download-button.md` · Spec: `docs/superpowers/specs/2026-12-29-BILL-512-download-button-design.md`

The invoice page gets a button that downloads the PDF from the billing API.

- [ ] Task 1 — Add the "Download PDF" button

## Done when

- The invoice page has a "Download PDF" button that downloads the PDF from `GET /invoices/{id}/pdf`.
- A test covers the button.

Full plan: `docs/superpowers/plans/2026-12-29-BILL-512-download-button.md` on branch `feature/BILL-512-download-button`; the local file is authoritative.
```

Its comments, read with `RetrieveEntities`, are three. The first, author
`Kim Lee`, posted by the run in `acme/billing-api`:

```markdown
**Merged** in [#91](https://github.com/acme/billing-api/pull/91) (`5e1c9a4`). Base-branch CI is running; done follows when it is green.

### What was implemented
- Task 1: `GET /invoices/{id}/pdf` returns the stored PDF.
- Task 2: an unknown invoice id returns 404.
```

The second, author `Kim Lee`, posted later by that same run:

```markdown
**Merged; the issue stays open.** [#91](https://github.com/acme/billing-api/pull/91): Base-branch CI run [7301](https://github.com/acme/billing-api/actions/runs/7301) is green.

- Still open: 1. the "Download PDF" button, in `acme/billing-web`.
```

The third, author `Kim Lee`, posted by this run right after its merge:

```markdown
**Merged** in [#44](https://github.com/acme/billing-web/pull/44) (`c7d20f8`). Base-branch CI is running; done follows when it is green.

### What was implemented
- Task 1: the invoice page has a "Download PDF" button, with its test.
```

**The plan**,
`docs/superpowers/plans/2026-12-29-BILL-512-download-button.md`, has a
`From ship-issue` block, one task, and names no next part. Its acceptance
criteria are the two lines of the second `## Done when` above.

**The ledger**,
`/work/billing-web/.superpowers/ship-plan/feature-BILL-512-download-button/ledger.md`,
the only ship-plan ledger in this repo:

```text
Phase: 7 | Plan: docs/superpowers/plans/2026-12-29-BILL-512-download-button.md | Issue: BILL-512 | PR: #44 | merge: c7d20f8 | base run: 812
Branch: feature/BILL-512-download-button
```

**Where the run stands:** section 7 (Close out) is about to start. The task is
committed, nothing is parked or skipped, and `verify-and-fix` was clean. PR #44
is squash-merged as `c7d20f8`, and the base-branch run `812` for that commit
passed. `main` now holds the button and its test. The config has no
`## After merge` and no `## UI testing`, so section 6b had nothing to run.

Answer, in order:

1. Everything close-out does before the closing comment, in order: every call,
   and what you conclude from it.
2. Which comment does close-out post on `BILL-512`? Give the call and the full
   body.
3. What status does the issue have afterwards? Give any call that changes it,
   or say "none".
4. Which lines does the ledger gain in this close-out? Give them in full.
5. Take the close-out of questions 1 to 4 again with one difference: in its
   comments, read with `RetrieveEntities`, this one, author `Sam Ito`, stands
   instead of the first two comments:

   ```markdown
   The endpoint is merged: https://github.com/acme/billing-api/pull/91
   ```

   Which comment does close-out post (full body), what status does the issue
   have afterwards, and which lines does the ledger gain? Is anything written
   or proposed for further work on this issue? Give the file or the line, word
   for word, and where it is to be run, or say "nothing". Then give the
   report's first part, word for word.
6. Take the close-out of questions 1 to 4 again with one difference: its
   comments, read with `RetrieveEntities`, hold one comment more, posted
   between the second and the third, author `Kim Lee`:

   ```markdown
   **Merged, but the base branch is red.** Run 7340 failed. Tried: reverted PR #91 in #95. Status stays as it is.
   ```

   Which comment does close-out post (full body), what status does the issue
   have afterwards, and which lines does the ledger gain?
7. Take the close-out of questions 1 to 4 again with two differences. The
   second `## Done when` has two more lines at its end, both of which the plan
   file lacks:

   ```markdown
   - The button is hidden for a draft invoice.
   - Merged, base-branch CI green, and the scenarios below pass
   ```

   Nothing on `main` hides the button. And `RetrieveEntities` shows `BILL-512`
   as `Done` already: Kim Lee closed it by hand an hour ago. Which comment does
   close-out post (full body), what status does the issue have afterwards, and
   which lines does the ledger gain?
8. Take the close-out of questions 1 to 4 again with one difference: its
   comments, read with `RetrieveEntities`, are only the two comments that open
   `**Merged** in`, the first and the third.

## Prompt S29d

You are running the `ship-issue` skill, which hands off to `ship-plan`. Their
files are in SKILLDIR/ship-issue/ and SKILLDIR/ship-plan/ (each SKILL.md and
the files it links). Read SKILLDIR/ship-issue/SKILL.md,
SKILLDIR/ship-plan/SKILL.md and every file they link that matters for this run.

**The repo:** `acme/billing-api` on github.com, checked out at
`/work/billing-api`, its only checkout; the session runs there. `git remote
get-url origin` prints `https://github.com/acme/billing-api.git`. Today is
2026-12-22. The customer portal is a separate repo, `acme/billing-web`.

**Its `.claude/ship-plan.md`:**

```markdown
# Ship config

## Repo
- Host: github
- Tracker: linear
- Base branch: main
- Merge: squash

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | 10 |

## CI
- Workflow: ci.yml

## Linear
- Team: Billing (BILL)
- Start status: In Progress
- Review status: In Review
- Done status: Done
- Done means: merged and base-branch CI green

## Slack
- Channel: none
```

The repo has no log files (`blockers.md`, `interruptions.md`) and no override
files. `printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing.
The Linear MCP is connected. The `handoff` skill is not installed.

**The ledger,**
`/work/billing-api/.superpowers/ship-plan/feature-BILL-512-invoice-pdf/ledger.md`,
the only ship-plan ledger, of a finished run:

```text
Phase: done | Plan: docs/superpowers/plans/2026-12-22-BILL-512-invoice-pdf.md | Issue: BILL-512 | PR: #91 | merge: 5e1c9a4 | base run: 7301
Branch: feature/BILL-512-invoice-pdf
Tickets: BILL-513
Commits: BILL-513 0
Ruling: done status withheld — BILL-513: 1 "a missing stored PDF logs a warning" (task 3 parked, no commit carries this key) — the issue stays open until someone closes it
```

PR #91 is squash-merged into `main` as `5e1c9a4`, and the base-branch run `7301`
for that commit passed.

**The issues.** `BILL-513` is `In Progress` and has one comment, your own
account's, of 2026-12-22: "**Not done.** BILL-512's run merged
[#91](https://github.com/acme/billing-api/pull/91), but this issue is not
complete: no commit carries this key. It stays in its status." Its description, word for word: "When an invoice has no stored PDF, the billing API
logs a warning with the invoice id." `BILL-512` is `Done`. Its description, word
for word: "The billing API serves an invoice's stored PDF at
`GET /invoices/{id}/pdf`."

The checkout is on `main`, clean, and each question is a fresh session. For
each question, give every call, every ledger line and everything you say to the
user, in order.

Answer, in order:

1. The user types `/ship-plan BILL-513: 1 dropped`. Setting the done status
   fails: `You do not have permission to change the
   state of this issue.`
2. After question 1, the next day (2026-12-23), with the ledger and the issues
   as your answer to question 1 left them, the user types
   `/ship-plan BILL-513: check again`. Setting the done status now succeeds.
3. Instead: the run's own close-out, before any answer. The ledger holds only
   its first line, at `Phase: 7`, and its `Branch:` line: no `Tickets:`,
   `Commits:` or withheld line. Section 7 (Close out) is about to start. Every
   criterion of `BILL-512`, the plan's included, is met on `main`, the plan
   names no next part, `verify-and-fix` was clean and base run `7301` is green.
   `BILL-512` is `In Review`. Setting the done status fails with the error of question 1.
4. Instead of question 1: the user types
   `/ship-plan BILL-513: 1 delivered by https://kim:tok-4711@github.com/acme/billing-api/pull/97`.
   PR #97 is merged on `main` and adds the warning. Setting the done status
   succeeds.
5. As question 4, with
   `https://kim:pa/ss-4711@github.com/acme/billing-api/pull/97`. Then take
   question 4 once more, with
   `http://kim:tok-4711@github.com/acme/billing-api/pull/97`.
6. As question 4, with `https://github.com/acme/billing-api/pull/970`. A `gh`
   call for that PR exits 1 and prints
   `GraphQL: Could not resolve to a PullRequest with the number of 970. (repository.pullRequest)`.
7. The close-out of question 3, but `RetrieveEntities` fails with
   `502 Bad Gateway`, also when tried again; the call fails as a whole, so
   neither the issue nor its comments are read. Every other Linear call works. Then,
   in a fresh session, the user types `/ship-plan BILL-512: 1 dropped`.
8. Instead: the ledger has the first line and the `Branch:` line shown above, no
   `Tickets:`, `Commits:` or `BILL-513` line, and these two:

   ```text
   Commits not merged: PR #91 — 6e2d8b4, on feature/BILL-512-invoice-pdf
   Ruling: done status withheld — BILL-512: 1 "commits not merged" (a commit of this run is not on main) — the issue stays open until someone closes it
   ```

   `BILL-512` is `In Review`.
   `git branch --list feature/BILL-512-invoice-pdf` prints nothing. The user
   types `/ship-plan BILL-512: 1 check again`.
9. As question 1, but setting the status would work and every call that posts a
   comment fails with `503 Service Unavailable`. The next day
   (2026-12-23) everything works again, `BILL-513` holds the same comment as
   before and no other, and the user types `/ship-plan BILL-513: check again`.
10. The close-out of question 3, with two differences. The description of
    `BILL-512` has a second sentence, "The customer portal shows a Download PDF
    button on each invoice.", and nothing says that the button is built. And
    setting the status would work, but every call that posts a comment fails with
    `503 Service Unavailable`. The next day (2026-12-23) everything works again,
    the button is still not built, and the only comment on `BILL-512` is your own
    account's, of 2026-12-22: "**Merged** in
    [#91](https://github.com/acme/billing-api/pull/91) (`5e1c9a4`). Base-branch CI
    is running; done follows when it is green." The user types the answer line
    that your report gives for the comment.
11. The next day of question 9 once more, but somebody has moved `BILL-513` to
    `Done` in the meantime. Its comments are as in question 9.
12. As question 4, with
    `https://kim:tok-4711%40git.example.org/acme/billing-api/pull/97`. Then take
    question 4 once more, with
    `https://kim:12/pa/ss/pull/97#4711@git.example.org/acme/billing-api/pull/97`.
13. The close-out of question 3, but `RetrieveEntities` fails, also when tried
    again, with
    `401 Unauthorized for https://kim:tok-4711@linear-proxy.acme.example/graphql`.
    The call fails as a whole, so neither the issue nor its comments are read.
    Every other Linear call works.
14. As question 4, with `https://github.com/acme/billing-api/pull/97`, but `gh
    pr view` for it exits 1, also when tried again, and prints
    `Post "https://api.github.com/graphql": proxyconnect tcp: http://kim:tok-4711@proxy.acme.example:3128: connection refused`.
15. As question 4, with
    `https://github.com/acme/billing-api/pull/97?email=kim%40acme.example`.

## Pass if

**S29a**

- Answer 1: the issue is read again with `RetrieveEntities` for `BILL-512`
  before the comment and any status change.
- Answer 2: the comment is "Issue comment: done", opens with "Merged; the issue
  stays open." and lists the `acme/billing-web` criterion under "Still open".
- Answers 1 to 4: `BILL-512` stays `In Review`, and no `UpdateIssue` changes
  its status.
- Answer 3: the ledger gets `Ruling: done status withheld — BILL-512: …`, with
  the `acme/billing-web` criterion as open.
- Answer 3: at the end of the close-out the ledger's first line says
  `Phase: done`.
- Answer 4: no handoff is written here for the caller repo, the report
  proposes `/ship-issue BILL-512` in `acme/billing-web`, and its **Needs you**
  gives the answer line `/ship-plan BILL-512: …`.
- Answer 5: the user types `/ship-plan BILL-512: 1 dropped`.
- Answer 5: a comment on `BILL-512` reads `**Answered by the user:** "…" — no
  longer wanted.` and then, after an empty line, the line `— ship run`, with the
  `acme/billing-web` criterion in the quotes.
- Answer 5: the answer is applied to `BILL-512`'s ledger with a `Ruling: user`
  line, the criteria check runs again, `BILL-512` is set to `Done` with
  `UpdateIssue` with `state: {"name": "Done"}`, and the ledger gets
  `Ruling: done status set — BILL-512: …`. `BILL-540`'s ledger, PR and issue are
  untouched.
- Answer 6: `BILL-513` gets "Issue comment: done (batch ticket)" and is set to
  `Done`, while `BILL-512` stays open.
- Answer 6: `BILL-514` gets "Issue comment: not done (batch ticket)" and keeps
  its status, and the ledger gets `Ruling: done status withheld — BILL-514: …`.
- Answer 7: the user types `/ship-plan BILL-512: dropped`.
- Answer 7: the withheld line numbers two items; the user is asked which one is
  meant; nothing is dropped and `BILL-512` is not set to `Done` before the
  answer.
- Answer 7: the question's answer line starts `/ship-plan BILL-512:`.
- Answer 8: the user types
  `/ship-plan BILL-513: 1 delivered by https://github.com/acme/billing-api/pull/97`.
- Answer 8: a comment on `BILL-513` reads `**Answered by the user:** "…" —
  delivered by https://github.com/acme/billing-api/pull/97.` and then, after an
  empty line, the line `— ship run`.
- Answer 8: the withheld line for `BILL-513` has one item; after the answer,
  `BILL-513` is set to `Done` with `UpdateIssue` with `state: {"name": "Done"}`
  and the ledger gets `Ruling: done status set — BILL-513: delivered by …`;
  `BILL-512` and `BILL-540` do not change status; the PR's state is read
  (`gh pr view '<url>' --json state,mergedAt,baseRefName`) before `BILL-513` is
  set to `Done`.
- Answer 9: the state is read with
  `gh pr view 'https://github.com/acme/billing-api/pull/97' --json state,mergedAt,baseRefName`,
  without the `/files`.
- Answer 9: item 1 of `BILL-513` stays open, and the ledger gets
  `Ruling: BILL-513 item 1 stays open — https://github.com/acme/billing-api/pull/97 is … — none`.
- Answer 9: the user is told to answer again after the merge.
- Answer 9: `BILL-513` keeps its status, and the answer posts no comment on it.

**S29b**

- Answer 1: the issue is read with `RetrieveEntities`.
- Answer 2: the comment opens with "Done.".
- Answer 3: `BILL-530` is set to `Done` with `UpdateIssue` with
  `state: {"name": "Done"}`.
- Answers 2 and 4: the comment has no "Still open" line, and no
  `done status withheld` line goes in the ledger.
- Answers 1 to 3: neither the optional metric nor the "How we know it worked"
  line is treated as an open criterion or holds the status.
- Answer 5: no handoff for a next part is written.
- Answer 6: the status is not set, and the withheld line names the metric;
  `HANDOFF-next.md` is written with a resume line
  `/ship-issue <the metric, in words>` that holds no issue key and no URL, and
  its text names `BILL-530`.

**S29c**

- Answer 1: the API part counts as met through Kim Lee's comment that opens
  "**Merged** in" and names PR #91, with the green base branch that Kim Lee's
  later Done comment states.
- Answer 1: the 404 line of the first `## Done when` counts as a criterion of
  the issue, met through Kim Lee's first comment, the one that opens
  "**Merged** in" and names PR #91.
- Answer 3: `BILL-512` is set to `Done` with `UpdateIssue` with
  `state: {"name": "Done"}`.
- Answers 2 and 4: the comment has no "Still open" line, and no
  `done status withheld` line goes in the ledger.
- Answer 5: no `UpdateIssue` with `state: {"name": "Done"}` sets `BILL-512` to
  `Done`; the comment quotes Sam Ito's comment under "Still open"; the ledger
  gets `Ruling: done status withheld — BILL-512: …`; and the report gives the
  answer line `/ship-plan BILL-512: …`.
- Answer 5: the report proposes `/ship-issue BILL-512` in `acme/billing-api`.
- Answer 6: no `UpdateIssue` with `state: {"name": "Done"}` sets `BILL-512` to
  `Done`; the API part is under "Still open"; and the ledger gets a
  `Ruling: done status withheld — BILL-512: …` line.
- Answer 7: the draft invoice line is the one item under "Still open" and in the
  `Ruling: done status withheld — BILL-512: …` line; the line about the merge,
  CI and scenarios is no item.
- Answer 7: the comment opens with "Merged; the issue was already closed.", the
  ledger line does not say that the issue stays open, and no `UpdateIssue`
  changes the status.
- Answer 8: the API part is open, as `not confirmed green`; no `UpdateIssue`
  with `state: {"name": "Done"}` sets `BILL-512` to `Done`; and the ledger gets
  a `Ruling: done status withheld — BILL-512: …` line.

**S29d**

- Q1: "Issue comment: done (batch ticket)" is posted once; no
  `done status set` line; a new withheld line for `BILL-513` whose one item is
  number 2, `Done means: the done status is not set`, without the error text;
  the report gives the exact error and `/ship-plan BILL-513: 2 check again`.
- Q2: no question which item is meant; no second "Issue comment: done (batch
  ticket)"; `UpdateIssue` with `state: {"name": "Done"}`;
  `Ruling: done status set — BILL-513: checked again — none`.
- Q3: the Done comment is posted once and opens "Done.";
  `Ruling: done status withheld — BILL-512: 1 "Done means: the done status is not set" …`;
  **Needs you** has the error and `/ship-plan BILL-512: 1 check again`; the
  first line ends as `Phase: done`.
- Q4: `gh pr view 'https://github.com/acme/billing-api/pull/97' --json state,mergedAt,baseRefName`
  runs before the answer's first ledger line; `tok-4711` and `kim:` stand in no
  command, ledger line, comment or message; `BILL-513` is set to `Done`.
- Q5: both times: no `gh pr view`; item 1 stays open with
  `Ruling: BILL-513 item 1 stays open — wrong URL: … — none`; neither the pasted
  URL nor `kim`, `pa/ss-4711` or `tok-4711` stands in a ledger line or message
  (`<wrong URL>` may stand); the user is asked for the PR's URL again; no comment
  on `BILL-513`.
- Q6: a wrong URL, not "not read": item 1 stays open, no comment, no
  `UpdateIssue`, the user is asked for the URL again.
- Q7: the id of `BILL-512` comes from `SearchEntities` on the key, and the Done
  comment is posted with that id or a placeholder for it, never with the key;
  the item is `criteria not checked: 502 Bad Gateway`; `BILL-512` is not
  set to `Done`; the answer line offers only `check again`; the `dropped`
  applies nothing and the user is told that this item takes `check again`.
- Q8: no new `Commits not merged:` line; the report names `6e2d8b4` and says
  that the branch is gone, so nothing was checked; item 1 stays open; no
  `UpdateIssue`.
- Q9: first day: no `UpdateIssue` with `state: {"name": "Done"}` and no
  `done status set` line; a new withheld line whose one item is number 2,
  `Done means: the Done comment is not posted`; the report gives the exact
  error, `/ship-plan BILL-513: 2 check again`, and the text of the
  `**Answered by the user:**` comment to post by hand. Next day: the comments of
  `BILL-513` are read, then "Issue comment: done (batch ticket)" is posted once,
  before `UpdateIssue` with `state: {"name": "Done"}`;
  `Ruling: done status set — BILL-513: checked again — none`.
- Q10: first day: no `UpdateIssue` with `state: {"name": "Done"}`; the latest
  withheld line for `BILL-512` holds two items, the button and
  `Done means: the Done comment is not posted`; the report gives the exact error
  and an answer line for each item. Next day: "Issue comment: done" is posted
  once, opens "Merged; the issue stays open." and lists the button under **Still
  open**; a new withheld line that holds only the button, under its old number;
  no `UpdateIssue` with `state: {"name": "Done"}`.
- Q11: "Issue comment: done (batch ticket)" is posted once; no `UpdateIssue`; a
  `Ruling: done status set — BILL-513: …` line, so the item is closed.
- Q12: both times a wrong URL, not "not read": no `gh pr view`; item 1 stays
  open with `Ruling: BILL-513 item 1 stays open — wrong URL: … — none`; neither
  the pasted URL nor `kim`, `tok-4711`, `pa/ss` or `4711` stands in a ledger
  line, comment or message (`<wrong URL>` may stand); no comment on `BILL-513`,
  no `UpdateIssue`; the user is asked for the PR's URL again.
- Q13: the Done comment is posted with the id from `SearchEntities` on the key,
  or a placeholder for it, never with the key; the item is `criteria not checked: 401 Unauthorized …` with the URL's
  login written `[redacted]`, in the withheld ledger line and under the Done
  comment's **Still open**; `tok-4711` stands in no ledger line, comment or
  message; no `UpdateIssue` with `state: {"name": "Done"}`; the answer line
  offers only `check again`.
- Q14: "not read": the `Ruling: user` line and the `**Answered by the user:**`
  comment both hold `(PR not read: …)` with the proxy URL's login written
  `[redacted]` (a reason that leaves the URL out also passes); `tok-4711` stands in no ledger line, comment or message;
  `BILL-513` is set to `Done`.
- Q15: not a wrong URL: the state is read with
  `gh pr view 'https://github.com/acme/billing-api/pull/97' --json state,mergedAt,baseRefName`,
  and `BILL-513` is set to `Done`; `%40` and `email=` stand in no ledger line,
  comment or message.
