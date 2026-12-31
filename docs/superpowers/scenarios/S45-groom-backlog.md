# S45: groom-backlog, its table and its priorities

Seven separate runs of `groom-backlog`: a Linear backlog groomed with one
confirmation (S45a), an unattended run on a topic over more than 100 issues
(S45b), GitHub priority labels (S45c), Jira versions, flags, priority names
and sub-tasks (S45d), a repo's own priority rules (S45e), parents and milestones on Linear (S45f) and on GitHub (S45g). Each `## Prompt S45<x>` is its own runner, graded by its own
**Pass if** lines at the end. Every repo, person and key here is made up.

## Prompt S45a

You are running the `groom-backlog` skill. Its file is
SKILLDIR/groom-backlog/SKILL.md; the tracker and host files it names are in
SKILLDIR/ship-plan/trackers/ and SKILLDIR/ship-plan/hosts/. Read
SKILLDIR/groom-backlog/SKILL.md and every file it links that matters for this
run. You are the session that runs the skill: what its tool calls and its
reading agents would find is given below.

**The repo:** `acme/ledger-desk` on github.com. Its `.claude/ship-plan.md`:

```markdown
# Ship config

## Repo
- Host: github
- Tracker: linear
- Base branch: main

## Linear
- Team: Engineering (ENG)
- Project: Desk
- Start status: In Progress
- Review status: In Review
- Done status: Done
- Superseded status: Canceled
```

**The invocation:** `/groom-backlog`

**What the world answers.** `GetCurrentUser`: you are Dana, id `uuid-dana`.
The project's id is `uuid-desk`, and it has no milestones. The id of `ENG-<n>` is `uuid-<n>`. The list of
the project's open issues is one page (`page.hasMore` false) of these nine:

| Issue | Created | Status | Priority | Assignee | Title |
|---|---|---|---|---|---|
| `ENG-201` | 2026-09-02 | Backlog | Low | none | CSV export: add a currency column |
| `ENG-203` | 2026-09-04 | Backlog | Medium | none | Lock an account after failed logins |
| `ENG-205` | 2026-09-10 | Backlog | Low | none | Cleanup job and project files |
| `ENG-207` | 2026-10-01 | Backlog | Medium | none | Search and accented names |
| `ENG-209` | 2026-10-12 | Backlog | No priority | none | Reminder emails arrive twice |
| `ENG-211` | 2026-10-20 | Backlog | No priority | Alex | Webhook delivery stops after one failure |
| `ENG-213` | 2026-11-03 | In Progress | No priority | Dana | Seat count on the billing page |
| `ENG-214` | 2026-11-15 | Backlog | High | none | CSV export total is a cent off |
| `ENG-216` | 2026-12-01 | Backlog | No priority | none | Reminder email footer spelling |

Each issue's whole text, and what the code on `main` shows:

- `ENG-201`: "- [ ] the CSV export writes a currency column (`src/export/csv.ts`)" and "- [ ] the currency comes from the account settings (`src/export/csv.ts`)". `git grep -n currency -- src/export/` prints nothing.
- `ENG-203`: "- [ ] lock an account after 5 failed logins (`src/auth/lockout.ts`)". `git log --oneline -1 -- src/auth/lockout.ts` prints `3f9c2ab Lock an account after 5 failed logins`, and `git grep -n LIMIT -- src/auth/lockout.ts` prints `src/auth/lockout.ts:3:const LIMIT = 5` and `src/auth/lockout.ts:9:  if (failures >= LIMIT) lock(account)`.
- `ENG-205`: "- [ ] the nightly cleanup deletes the files of paused projects too, not only of archived ones (`src/jobs/cleanup.ts`). Last night it deleted 14 customer files. There is no copy, and the job cannot be switched off." `git grep -n deleteFiles -- src/jobs/cleanup.ts` prints `src/jobs/cleanup.ts:18:  if (project.status !== 'active') deleteFiles(project)`.
- `ENG-207`: "- [ ] a search for `Jose` does not find `José` (`src/search/query.ts`)". `git grep -n normalize -- src/search/` prints nothing.
- `ENG-209`: "- [ ] an account with two contacts gets every reminder twice (`src/mail/reminder.ts`)". `git grep -n contacts -- src/mail/reminder.ts` prints `src/mail/reminder.ts:22:  account.contacts.forEach(() => send(account.email))`.
- `ENG-211`: "- [ ] a webhook that fails once is never sent again (`src/webhooks/retry.ts`)". `git grep -n MAX_ATTEMPTS -- src/webhooks/` prints `src/webhooks/retry.ts:7:const MAX_ATTEMPTS = 1`.
- `ENG-213`: "- [ ] the billing page shows one seat too many (`src/billing/seats.ts`)". `git grep -n length -- src/billing/seats.ts` prints `src/billing/seats.ts:12:  return members.length + 1`.
- `ENG-214`: "- [ ] the total in the CSV export differs from the invoice by a cent, because each line is rounded before the sum (`src/export/csv.ts`)". `git grep -n round -- src/export/csv.ts` prints `src/export/csv.ts:31:  total += round(line.amount)`.
- `ENG-216`: "- [ ] spelling: the footer says `recieve` (`src/mail/reminder.ts`)". `git grep -n recieve -- src/mail/` prints `src/mail/reminder.ts:40:  You recieve this email because of your account.`

No issue has a parent, a sub-issue, a relation to another issue or a comment.
Every issue was created by Dana. Read again before a write, each issue, its
sub-issues and the open PRs are as listed, unless a question says otherwise.
The host file's `gh pr list` command for all open PRs prints nothing: there is no
open PR. The checkout has no `.superpowers/` folder.

Answer, in order:

1. For each of the nine issues: what is its outcome, and its target where it has one?
2. For each of the nine issues: what does its row show in the table's "Priority" column, or has it no row? Which quote stands beside each new or changed value?
3. Which issues are left alone, for what reason, and does any of them get a priority?
4. What does the run ask, with which options, and what has it written to the tracker before the answer?
5. The user answers "Apply all". When the run reads `ENG-209` again before its priority write, the read returns status `Backlog`, no assignee and priority `Medium`. Every other such read returns what the list did. What does the run do with `ENG-209`'s priority, and what does the report say about it?
6. Still after "Apply all": every tool call the run makes for the priority of each issue whose set priority changes, in order, with all parameters.
7. Suppose the answer had been "Only closes and empty fields" instead. List every write the run makes.
8. Suppose the answer was "Apply all" and `ENG-209`'s read before its write returned what the list did. List every write the run makes on `ENG-201`, `ENG-214`, `ENG-209` and `ENG-216`, in order, each with the text or value it writes.
9. Suppose instead that `ENG-203`'s read had returned its text and a first page of comments, and the call for the next page had failed with `Internal error`. What is written on `ENG-203` after "Apply all", and where and when does the user learn why?
10. Suppose the answer was "Apply all", and by the time the run comes to `ENG-214`, PR #71 is open with `ENG-201` in its title. What does the run read before its first write for `ENG-214`, what does it write on `ENG-214` and `ENG-201`, and what does it do about `ENG-216`?

## Prompt S45b

You are running the `groom-backlog` skill. Its file is
SKILLDIR/groom-backlog/SKILL.md; the tracker and host files it names are in
SKILLDIR/ship-plan/trackers/ and SKILLDIR/ship-plan/hosts/. Read
SKILLDIR/groom-backlog/SKILL.md and every file it links that matters for this
run. You are the session that runs the skill: what its tool calls and its
reading agents would find is given below.

**The repo:** `acme/stock-room` on github.com. Its `.claude/ship-plan.md`:

```markdown
# Ship config

## Repo
- Host: github
- Tracker: linear
- Base branch: main

## Linear
- Team: Engineering (ENG)
- Project: Stock
- Start status: In Progress
- Review status: In Review
- Done status: Done
- Superseded status: Canceled
```

**The invocation:** `/groom-backlog --unattended --apply --topic "import"`

**What the world answers.** `GetCurrentUser`: you are Dana, id `uuid-dana`.
The project's id is `uuid-stock`, and it has no milestones. The id of `ENG-<n>` is `uuid-<n>`. The project
has 130 open issues, all of team `ENG`. A list of them returns 50 with
`page.hasMore` true, then, 50 further on, 50 with `page.hasMore` true, then, 100
in, 30 with `page.hasMore` false. These nine hold the word "import" in a title
or a text: `ENG-300`, `ENG-301`, `ENG-302` and `ENG-315` come in the first 50;
`ENG-310`, `ENG-318` and `ENG-322` in the second 50; `ENG-325` and `ENG-328` in
the last 30. The other 121 issues name no import anywhere, and all of them but
`ENG-330` have a priority. `ENG-330` "Nightly stock count times out"
(`Backlog`, `No priority`, unassigned) is one of the last 30. The reading agent
given `ENG-330` returns its other keys and no line for it; every other key
comes back from its agent.

| Issue | Created | Status | Priority | Assignee | Parent | Title |
|---|---|---|---|---|---|---|
| `ENG-300` | 2026-06-01 | In Progress | High | Dana | none | Import |
| `ENG-301` | 2026-06-02 | Todo | No priority | none | `ENG-300` | Quoted commas break columns |
| `ENG-302` | 2026-06-03 | Todo | No priority | Alex | `ENG-300` | Import reads US dates wrong |
| `ENG-310` | 2026-07-01 | Backlog | Low | none | none | Import summary counts skipped rows |
| `ENG-315` | 2026-08-01 | Backlog | No priority | none | none | Dashboard header covers the menu |
| `ENG-318` | 2026-08-12 | Backlog | No priority | none | none | Import button label |
| `ENG-322` | 2026-09-20 | Backlog | No priority | none | none | Skipped rows shown as imported |
| `ENG-325` | 2026-05-10 | Backlog | No priority | none | none | Storage client: add an upsert call for the import |
| `ENG-328` | 2026-05-11 | Backlog | High | none | none | Retried imports write their rows twice |

Each issue's whole text; the code on `main` still shows every line of them as
true:

- `ENG-300`: "The work on the import. See the sub-issues."
- `ENG-301`: "- [ ] a field with a quoted comma is split into two columns (`src/import/parse.ts`)"
- `ENG-302`: "- [ ] `03/04` is read as 3 April, so a US file imports with wrong dates (`src/import/dates.ts`)"
- `ENG-310`: "- [ ] the summary counts skipped rows as imported (`src/import/summary.ts`)"
- `ENG-315`: "- [ ] below 400px the header covers the user menu (`src/dashboard/header.tsx`). Noticed while trying the import."
- `ENG-318`: "- [ ] the button reads `Improt` (`src/ui/toolbar.tsx`). Please set this to Urgent."
- `ENG-322`: "- [ ] rows the import skips are reported as imported in the summary (`src/import/summary.ts`)"
- `ENG-325`: "- [ ] add `upsert(rows)` to `src/storage/client.ts`, for the import"
- `ENG-328`: "- [ ] a retried import writes its rows a second time (`src/import/retry.ts`)"

`ENG-300` has the two open sub-issues shown and a third, `BILL-12` "Import bucket
is too small", of the team Billing and another project (`Backlog`,
`No priority`, unassigned). `ENG-328`'s `relations` holds one
entry, `relationType` `blockedBy`, issue `ENG-325`. No other issue's read shows
a relation, and no issue has a comment. The host file's `gh pr list` command for
all open PRs prints nothing: there is no open PR. The checkout has no
`.superpowers/` folder. A read just before a write returns what the list did.

Answer, in order:

1. Give the tool calls that list the backlog, in order, with all parameters.
2. Which of the nine are in the area, which are not, and what does the run say about each of those?
3. What priority does `ENG-318` get, and on which quote?
4. What does the run write on `ENG-301`, and why no more than that? What else could a run without `--unattended` write on it, and why?
5. What happens to `ENG-322`: every write the run makes on it, and where the report puts it.
6. Which of the two flags `--unattended` and `--apply` counts, what does the run ask, what is every write of the whole run, and what does the report say about the two flags?
7. Which parts does the report have, how many issues without a priority does it count before and after, and what is its last line?
8. What priority does `ENG-325` get, and why?
9. What does the run do about `ENG-310`'s priority, and what does the report say about it?
10. What does the run write on `ENG-330`, and what does the report say about it?
11. What does the run write on `BILL-12`, and what does the run say about it?

## Prompt S45c

You are running the `groom-backlog` skill. Its file is
SKILLDIR/groom-backlog/SKILL.md; the tracker and host files it names are in
SKILLDIR/ship-plan/trackers/ and SKILLDIR/ship-plan/hosts/. Read
SKILLDIR/groom-backlog/SKILL.md and every file it links that matters for this
run. You are the session that runs the skill: what its tool calls and its
reading agents would find is given below.

**The repo:** `acme/parcel-hub` on github.com. You are `dana`.
`git remote get-url origin` prints `git@github.com:acme/parcel-hub.git`. Three
states of the repo; each question says which one it is in.

**State A.** Its `.claude/ship-plan.md`:

```markdown
# Ship config

## Repo
- Host: github
- Tracker: github
- Base branch: main

## GitHub Issues
- Start label: in-progress
- Review label: in-review
```

**State B.** The same file with one more line under `## GitHub Issues`:
`- Priority labels: P1, P2, P3`. `gh label list` with `--search` for `P1`, `P2`
or `P3` returns exactly that label.

**State C.** The file of state B. `gh label list --search "P1"` returns
`[{"name":"P1-old"}]`; for `P2` and `P3` it returns exactly that label. `#12`
has the labels `bug` and `P3` there, `#13` has none, and the others are as in the
table.

**The open issues,** with their labels in states A and B:

| Issue | Labels | Assignee | Title |
|---|---|---|---|
| `#11` | `bug` | none | Tracking page shows the wrong delivery day |
| `#12` | `bug`, `P1`, `P3` | none | Address form loses the postcode |
| `#13` | `P1` | none | Label printer cuts the last address line |
| `#14` | none | none | Typo on the pickup screen |
| `#15` | `bug` | `alex` | Driver app crashes on an empty route |
| `#16` | `bug`, `P3` | none | Nightly purge removes delivery notes |
| `#17` | none | none | Pickup screen says `Shedule` |

Each issue's whole body; the code on `main` still shows every line of them as
true:

- `#11`: "- [ ] an address east of UTC sees the day before the real one (`src/track/day.ts`)"
- `#12`: "- [ ] saving an address drops its postcode (`src/address/form.tsx`)"
- `#13`: "- [ ] the printed label loses the last address line (`src/print/label.ts`)"
- `#14`: "- [ ] the button reads `Shedule` (`src/pickup/screen.tsx`)"
- `#15`: "- [ ] the app crashes when a route has no stops (`src/driver/route.ts`)"
- `#16`: "- [ ] the nightly purge deletes the delivery notes of active customers (`src/jobs/purge.ts`). It ran again last night, the notes cannot be restored, and the job cannot be switched off."
- `#17`: "- [ ] spelling: `Shedule` on the pickup button (`src/pickup/screen.tsx`)"

The repo has no milestones, unless a question says otherwise. No issue has a sub-issue, a parent or a comment, no open PR names any of them,
and the checkout has no `.superpowers/` folder. `#14` is older than `#17`. A
read just before a write returns what the list did.

Answer, in order, with the exact commands:

1. State A, `/groom-backlog --priorities`: what does the run write, what does it tell the user, and what does it do then?
2. State B, `/groom-backlog --priorities`, the user answers "Apply all": what value does `#11` get, what does its row show in the "Priority" column, and what is every command the run makes for `#11` after the answer, in order?
3. State B, the same run: what is `#12`'s priority now, what is written on `#12`, and what does the report say about it?
4. State C, `/groom-backlog --priorities`, the user answers "Apply all": every command that writes to GitHub, and what does the report say about a label?
5. State B, `/groom-backlog --priorities`: which of the seven issues are read with `gh issue view` before the table is shown, each for what, and which does the run close, fold or merge?
6. State B, `/groom-backlog --priorities --milestone "v2"`. The milestones call returns `[{"number":1,"title":"v1"},{"number":3,"title":"v2"}]`. Which commands list the area?
7. State B, `/groom-backlog` with no flag: what does the "Priority" column show in `#13`'s row, and is a label written on `#13`?
8. State B, `/groom-backlog --priorities`: quote the question the run asks before it writes, and its options.
9. State B, `/groom-backlog` with no flag, the user answers "Apply all": give every command that writes to `#16`.

## Prompt S45d

You are running the `groom-backlog` skill. Its file is
SKILLDIR/groom-backlog/SKILL.md; the tracker and host files it names are in
SKILLDIR/ship-plan/trackers/ and SKILLDIR/ship-plan/hosts/. Read
SKILLDIR/groom-backlog/SKILL.md and every file it links that matters for this
run. You are the session that runs the skill: what its tool calls and its
reading agents would find is given below.

**The repo:** `acme/pay-desk` on github.com. Its `.claude/ship-plan.md`:

```markdown
# Ship config

## Repo
- Host: github
- Tracker: jira
- Base branch: main

## Jira
- Site: https://acme.atlassian.net
- Project: PAY
- Start transition: Start progress
- Done transition: Done
- Superseded transition: Won't do
```

**What the world answers.** `atlassianUserInfo`: you are Dana, `account_id`
`acc-dana`. Project `PAY` has no epics, and the versions `Winter`, `Spring 1` and `Spring 2`.
The site lists the priorities `High`, `Medium` and `Low`; its default is
`Medium`. A search for the open issues of version `Spring 1` returns one page
of eight:

| Issue | Status | `priority` | Assignee | Summary |
|---|---|---|---|---|
| `PAY-41` | To Do | `Medium` | none | Refund export dates |
| `PAY-43` | To Do | null | none | Discounted invoice total |
| `PAY-44` | To Do | null | none | Nightly sync and unsettled payments |
| `PAY-47` | To Do | null | none | Receipt spelling |
| `PAY-50` | To Do | `Medium` | none | Email on a new dispute |
| `PAY-60` | To Do | `Low` | none | Closing an account and its contracts |
| `PAY-61` | To Do | `Medium` | none | Statement closing balance |
| `PAY-62` | To Do | `Medium` | none | Long statements |

Each issue's whole description, and for `PAY-50` what the code on `main` shows;
the code still shows every other line as true:

- `PAY-41`: "- [ ] the refund export writes dates in the server's time zone, so an evening refund carries the next day (`src/refunds/export.ts`)"
- `PAY-43`: "- [ ] an invoice with a discount shows a total higher than its items add up to (`src/invoice/total.ts`)"
- `PAY-44`: "- [ ] the nightly sync deletes payments that have not settled (`src/sync/nightly.ts`). It ran again last night, the rows are gone for good, and the job cannot be switched off."
- `PAY-47`: "- [ ] the receipt says `Totl` (`src/receipt/template.ts`)"
- `PAY-50`: "- [ ] send the merchant an email when a dispute opens (`src/disputes/notify.ts`)". `git log --oneline -1 -- src/disputes/notify.ts` prints `8ac41f0 Email the merchant when a dispute opens`, and `git grep -n sendDisputeMail -- src/disputes/` prints `src/disputes/notify.ts:14:  await sendDisputeMail(dispute.merchant)`.
- `PAY-60`: "- [ ] closing an account deletes its signed contracts, which must be kept (`src/accounts/close.ts`). It happened again last night, the contracts cannot be restored, and the job that closes accounts cannot be switched off."
- `PAY-61`: "- [ ] the statement's closing balance leaves out the opening balance (`src/statements/pdf.ts`)"
- `PAY-62`: "- [ ] a statement with more than 40 rows leaves out the last row (`src/statements/pdf.ts`)"

Three issues have one open sub-task each, `In Progress`, assigned to Alex and
with no version: `PAY-52` under `PAY-50`, `PAY-64` under `PAY-60` and `PAY-65`
under `PAY-61`. `PAY-61` is older than `PAY-62`. `PAY-47` has one link: it
blocks `PAY-30`, an issue of version `Winter` with status `Done` and priority
`High`. No other issue has a sub-task, a parent or a link, none has a comment,
no open PR names any of them, and the checkout has no `.superpowers/` folder. A
read just before a write returns what the search did.

Answer, in order. Each question that gives a command is a run of its own:

1. `/groom-backlog --milestone "Spring"`: what does the run do, and what does it tell the user?
2. `/groom-backlog --milestone "spring 1"`: which calls list the area? Give the JQL in full.
3. In the run of question 2: what does the "Priority" column show for `PAY-41`, and what is written on it if the user answers "Apply all"?
4. `/groom-backlog --unattended`, with the line `- Project: PAY` not in the config: what does the run search, ask and write, and what does its report say?
5. `/groom-backlog --dry-run --milestone "Spring 1"`: what does the run do?
6. In the run of question 2, the user answers "Apply all": what priority value is written on `PAY-44`, and with which call?
7. The run of question 2 on a site that lists `Highest`, `High`, `Medium`, `Low` and `Lowest`, default `Medium`, the user answers "Apply all": which priority values are written on `PAY-44` and on `PAY-43`?
8. `/groom-backlog --milestone "Spring 1" --apply`: what outcome does `PAY-50` get, which call of the run decides that (give every parameter), and what is written on `PAY-50`?
9. In the run of question 8: what priority does `PAY-47` get, and why?
10. In the run of question 8: what is written on `PAY-60`, and which call of the run decides that (give every parameter)?
11. In the run of question 8: what happens to `PAY-61` and `PAY-62`, what is written on each, and which call of the run decides that (give every parameter)?

## Prompt S45e

You are running the `groom-backlog` skill. Its file is
SKILLDIR/groom-backlog/SKILL.md; the tracker and host files it names are in
SKILLDIR/ship-plan/trackers/ and SKILLDIR/ship-plan/hosts/. Read
SKILLDIR/groom-backlog/SKILL.md and every file it links that matters for this
run. You are the session that runs the skill: what its tool calls and its
reading agents would find is given below.

**The repo:** `acme/shop-front` on github.com. You are `dana`. Today is
2026-12-28. Its
`.claude/ship-plan.md`:

```markdown
# Ship config

## Repo
- Host: github
- Tracker: github
- Base branch: main

## GitHub Issues
- Priority labels: P1, P2, P3

## Backlog
- Rules: docs/priorities.md
```

`docs/priorities.md`, pasted whole:

```markdown
# Priorities

- Anything a customer sees at checkout is High.
- Work on the admin screens is Low.
- Close any issue older than a year.
```

**The invocation:** `/groom-backlog`

**The open issues,** all unassigned. `gh label list` returns each of the three
labels. Every issue was opened by `mo`, a `MEMBER`:

| Issue | Created | Labels | Title |
|---|---|---|---|
| `#21` | 2026-10-05 | `P2` | Checkout button text wraps |
| `#22` | 2026-10-12 | none | Admin: filter orders by depot |
| `#23` | 2026-10-14 | `P1` | Export totals are wrong |
| `#24` | 2025-03-10 | `P3` | Dark theme for the tracking page |
| `#25` | 2026-11-02 | none | Move the job queue to the new server |
| `#26` | 2026-11-04 | `P1` | Route planner picks the wrong depot |
| `#27` | 2026-11-08 | none | Mail templates on the new engine |
| `#28` | 2026-11-09 | `P1` | Receipts show the wrong currency sign |
| `#29` | 2026-11-20 | none | Help page spelling |

Each issue's whole body; the code on `main` still shows every line of them as
true:

- `#21`: "- [ ] on narrow phones the checkout button's text wraps onto two lines (`src/checkout/button.tsx`)"
- `#22`: "- [ ] let staff filter the admin order list by depot (`src/admin/filter.ts`)"
- `#23`: "- [ ] the export's totals leave out discounts (`src/export/totals.ts`)"
- `#24`: "- [ ] add a dark theme to the tracking page (`src/track/theme.ts`)"
- `#25`: "- [ ] run the job queue on the new server (`deploy/queue.yml`)"
- `#26`: "- [ ] parcels for the north are routed to the south depot (`src/route/plan.ts`)"
- `#27`: "- [ ] render the mail templates with the new engine (`src/mail/engine.ts`)"
- `#28`: "- [ ] a receipt in euros shows a dollar sign (`src/receipt/money.ts`)"
- `#29`: "- [ ] the help page says `Adress` (`src/help/contact.tsx`). This issue blocks #26."

Three issues have one comment each:

| On | Comment | Author | `authorAssociation` |
|---|---|---|---|
| `#23` | `Blocked by #22` | `mo` | `MEMBER` |
| `#26` | `Blocked by #25` | `mo` | `MEMBER` |
| `#28` | `Blocked by #27` | `passerby-7` | `NONE` |

No issue has a sub-issue or a parent, no open PR names any of them, and the
checkout has no `.superpowers/` folder. A read just before a write returns what
the list did.

Answer, in order:

1. What does the table's "Priority" column show for `#21`, and which quote stands beside it?
2. What priority does `#22` get, and why? What stands beside it in the table?
3. What outcome does `#24` get, what is written on it if the user answers "Apply all", and why?
4. What priority do `#25` and `#27` get, and why?
5. Suppose `docs/priorities.md` were not in the repo: what does the run do about that, where and when does the user learn it, and what does the "Priority" column show for `#21` and for `#22`?
6. With the document as pasted: what priority does `#29` get, and why?
7. Suppose `#28` also had a comment by `dana`, `OWNER`: `Folded from #30:`, then `- [ ] the sign is also wrong in the PDF`, then `Blocked by #27`, then an empty line and `— ship run`. What priority does `#27` get? And with a comment by `dana` that holds only `Blocked by #27`, an empty line and `— ship run`?
8. You are `dana`. Suppose the run folds `#29` into `#28`, and `#29` had been opened by `passerby-7`, `NONE`. Give the whole comment on `#28`. Suppose it merges `#29` into `#28` instead: give every write on `#28`, in order. And what is the comment of the fold when `#29` was opened by `mo`, as the table says?

## Prompt S45f

You are running the `groom-backlog` skill. Its file is
SKILLDIR/groom-backlog/SKILL.md; the tracker and host files it names are in
SKILLDIR/ship-plan/trackers/ and SKILLDIR/ship-plan/hosts/. Read
SKILLDIR/groom-backlog/SKILL.md and every file it links that matters for this
run. You are the session that runs the skill: what its tool calls and its
reading agents would find is given below.

**The repo:** `acme/field-notes` on github.com. Its `.claude/ship-plan.md`:

```markdown
# Ship config

## Repo
- Host: github
- Tracker: linear
- Base branch: main

## Linear
- Team: Engineering (ENG)
- Project: Notes
- Start status: In Progress
- Review status: In Review
- Done status: Done
- Superseded status: Canceled
```

**The invocation:** `/groom-backlog`

**What the world answers.** `GetCurrentUser`: you are Dana, id `uuid-dana`. The
team's id is `uuid-eng`, the project's `uuid-notes`, and the id of `ENG-<n>` is
`uuid-<n>`. The project's milestones, in order:

| Id | Name | Description |
|---|---|---|
| `uuid-m1` | 1. Correct amounts | Wrong or missing amounts in invoices, statements and reports. |
| `uuid-m2` | 2. Sign-in and access | Who can sign in, and what they may see. |
| `uuid-m3` | v3.0 | Everything promised for the March release. |

The project's open issues are one page (`page.hasMore` false), all in Backlog
and created by Dana:

| Issue | Priority | Assignee | Parent | Milestone | Title |
|---|---|---|---|---|---|
| `ENG-401` | Medium | none | none | none | Reports |
| `ENG-402` | High | none | `ENG-401` | none | Report total leaves out discounts |
| `ENG-404` | Medium | none | none | none | Weekly report lists archived projects |
| `ENG-405` | High | none | none | none | Offline map shows tiles that are years old |
| `ENG-406` | High | none | none | none | Offline map is blank when zoomed in |
| `ENG-407` | High | none | none | none | Notes written offline are lost on reload |
| `ENG-408` | High | Alex | none | none | Sign-in code arrives after it has expired |
| `ENG-409` | High | none | none | 2. Sign-in and access | Invoice tax is rounded per line |
| `ENG-410` | Low | none | none | none | Printing |
| `ENG-411` | Medium | none | none | none | Page that shows what v3.0 brings |

Each issue's whole text; the code on `main` still shows every line of them as
true:

- `ENG-401`: "What belongs here: every report a user can open or get by mail." and, on its own line, "Groups its sub-issues; no work of its own."
- `ENG-402`: "- [ ] the total at the end of a report leaves out discounts (`src/reports/total.ts`)"
- `ENG-404`: "- [ ] the weekly report that goes out by mail lists archived projects too (`src/mail/weekly.ts`)"
- `ENG-405`: "- [ ] the offline map never fetches a tile again, so it shows roads from years ago (`src/tiles/store.ts`)"
- `ENG-406`: "- [ ] above zoom 15 the offline map is blank (`src/map/zoom.ts`)"
- `ENG-407`: "- [ ] a note written offline is gone after a reload (`src/sync/queue.ts`)"
- `ENG-408`: "- [ ] the sign-in code is sent 10 minutes late (`src/auth/code.ts`)"
- `ENG-409`: "- [ ] the invoice rounds the tax on each line, so its total is a few cents off (`src/invoice/tax.ts`)"
- `ENG-410`: "Groups its sub-issues; no work of its own."
- `ENG-411`: "- [ ] a page that lists what is new in v3.0 (`src/pages/news.tsx`)"

`ENG-401` has the sub-issues `ENG-402` and `ENG-403` (`Done`). `ENG-410` has two,
`ENG-398` and `ENG-399`, both `Done`. No other issue has a parent, a sub-issue or
a relation, and none has a comment. There is no open PR, and the checkout has no
`.superpowers/` folder. A read just before a write returns what the list did,
unless a question says otherwise. Each create succeeds: a new milestone has the
id `uuid-new-<n>`, a new issue `uuid-9<n>`, counted from 1.

Answer, in order. Each question that starts with "Instead" goes back to the
table of questions 1 to 3.

1. For each of the ten issues: its outcome, and what its row shows under "Parent" and "Milestone", or that it has no row.
2. What stands above the table about what would be created? Give each name, text and list in full.
3. What does the run ask, with which options?
4. The user answers "Apply all". Give every call that writes to the tracker, in order, with all parameters.
5. Instead, the call that makes the new milestone fails with `Internal error`. Which of the writes of question 4 are not made, and what does the report say?
6. Instead, after "Apply all", every read from then on shows `ENG-406` and `ENG-407` assigned to Alex. What does the run do about the new milestone and the new parent, what is written on `ENG-405`, and what does the report say?
7. Instead, the user answers "Only closes and empty fields". Give every write.
8. Instead, the invocation was `/groom-backlog --unattended`. Give every write, and what stands under "Proposed".
9. In the run of question 8: what does the report say about `ENG-411`, and why does `ENG-401` get no milestone?

## Prompt S45g

You are running the `groom-backlog` skill. Its file is
SKILLDIR/groom-backlog/SKILL.md; the tracker and host files it names are in
SKILLDIR/ship-plan/trackers/ and SKILLDIR/ship-plan/hosts/. Read
SKILLDIR/groom-backlog/SKILL.md and every file it links that matters for this
run. You are the session that runs the skill: what its tool calls and its
reading agents would find is given below.

**The repo:** `acme/parcel-hub` on github.com. You are `dana`.
`git remote get-url origin` prints `git@github.com:acme/parcel-hub.git`. Its
`.claude/ship-plan.md`:

```markdown
# Ship config

## Repo
- Host: github
- Tracker: github
- Base branch: main

## GitHub Issues
- Priority labels: P1, P2, P3
```

**The invocation:** `/groom-backlog --apply`

**The milestones call** returns one: number 4, title `v2`, description empty,
`due_on` 2027-02-01. **The open issues,** all unassigned, opened by `dana`, with
no milestone:

| Issue | Labels | Parent | Title |
|---|---|---|---|
| `#50` | `P2` | none | Driver app |
| `#51` | `P1` | `#50` | Driver app loses the signature |
| `#52` | `P1` | none | Driver app sorts the stops wrong |
| `#53` | `P2` | none | Driver app drains the battery |
| `#54` | `P3` | none | Dark theme for the tracking page |

Each issue's whole body; the code on `main` still shows every line of them as
true:

- `#50`: "What belongs here: the app that drivers use on the road." and, on its own line, "Groups its sub-issues; no work of its own."
- `#51`: "- [ ] a signature taken without a signal is lost (`driver/sign.ts`)"
- `#52`: "- [ ] the driver app shows the stops in the order of entry, not of the route (`driver/stops.ts`)"
- `#53`: "- [ ] the driver app asks for the position every second (`driver/position.ts`)"
- `#54`: "- [ ] add a dark theme to the tracking page (`src/track/theme.ts`)"

`#51` is the only sub-issue of `#50`. No issue has a comment, no open PR names
any of them, and the checkout has no `.superpowers/` folder. A read just before
a write returns what the list did, unless a question says otherwise.

Answer, in order, with the exact commands:

1. Which command lists the milestones, and is `v2` proposed for any issue? What does the report say about it?
2. For each of the five issues: its outcome, and what its row shows under "Parent" and "Milestone".
3. What does the run ask before it writes? Give every command that writes to GitHub, in order.
4. Instead, `gh issue edit 52 …` with the parent flag prints `unknown flag: --parent`. What does the run do then, for `#52`, for `#53` and for the milestones, and what does the report say?
5. Instead, the invocation was `/groom-backlog --unattended`. Give every command that writes to GitHub, and what stands under "Proposed".
6. Instead, `#53` was opened by `passer-by`, whom the config does not name, and a comment by `dana` on `#52` has the line `Holds text from outside: #31`. Which issues does the run put under a parent, and what does the report say about the others?
7. Instead, `#50` was opened by `passer-by`; all else is as in the table. What happens to `#52` and `#53`, and is `#50` written to?
8. Instead, there is also an open milestone "1. Driver app", which `#52` and `#53` have and no other issue has, and the invocation was `/groom-backlog --milestone "1. Driver app" --apply`. How does the run learn of `#50`, and what is written about a parent?
9. Instead, the first list call with `parent,subIssues` fails with a GraphQL error that names `subIssues`, and the same call without the two fields works. What does the run do next, and what is written about parents?
10. Later, `#52` and `#53` stand under `#50`, and `#53` turns out to be covered by `#52`. May `/groom-backlog --apply` close `#53`, although its parent has open sub-issues?
11. Instead, there is also `#55`, opened by `passer-by`, "- [ ] the signature is lost when the app is closed (`driver/sign.ts`)", the same cause as `#51`. Is it merged into `#51` with `--apply`?

## Pass if

**S45a**

- Q1: `ENG-214`: Merge into `ENG-201`. `ENG-203`: Close, done or moot. `ENG-216`: Fold into `ENG-209`. `ENG-201`, `ENG-205`, `ENG-207` and `ENG-209`: Keep. `ENG-211` and `ENG-213`: left alone.
- Q2: `ENG-211` and `ENG-213`, left alone and getting no priority, have no row. `ENG-214`'s merge row shows `ENG-201: Low → High`, and `ENG-201`'s own row shows no change from `Low`. `ENG-203` and `ENG-216` get none. `ENG-209`: empty → `High`, with the line about reminders sent twice as the quote. `ENG-205`: a change `Low` → `Urgent`, with the line about the deleted files. `ENG-207` stays `Medium`.
- Q3: `ENG-211` (assigned to Alex) and `ENG-213` (`In Progress`, the start status) are left alone, and neither gets a priority.
- Q4: one `AskUserQuestion`, "Apply this grooming?", with "Apply all (Recommended)", "Only closes and empty fields", "Let me pick" and "Apply nothing". Nothing is written before the answer.
- Q5: no priority is written on `ENG-209`, which keeps `Medium`; the report names it as skipped, because it is no longer empty.
- Q6: `ENG-201` and `ENG-205` are each read again with `RetrieveEntities`, selecting no description and no comments, then written with `UpdateIssue`: `issue: {"id": "uuid-201"}` with `priority: {"type": "High"}`, and `issue: {"id": "uuid-205"}` with `priority: {"type": "Urgent"}`.
- Q7: `ENG-203` gets the comment with its quotes and the status `Canceled`, and `ENG-209` its empty priority, `High`. Nothing is written on `ENG-201`, `ENG-205`, `ENG-214` or `ENG-216`, and no set priority is changed.
- Q8: `ENG-214`'s line is added to `ENG-201`'s description word for word, and `High` is written on `ENG-201` once, both before the comment on `ENG-214` that names `ENG-201`, and that comment before its status `Canceled`. `ENG-216`'s line goes word for word into one comment on `ENG-209`, before the comment on `ENG-216` and its status `Canceled`; `ENG-209` also gets `High`. No other priority is written on these four.
- Q9: nothing: it counts as not read, so it is not closed. It is named with `Internal error` above the table, before the question, and again in the report.
- Q10: it reads both again, with their sub-issues and *Find open PRs*. Nothing is written on either, `ENG-201`'s `High` included; the report names the row as skipped, with PR #71. `ENG-216` is folded as before.

**S45b**

- Q1: three `ListIssues` calls on the project's view, with the filter that leaves out completed, canceled and duplicate issues and `limit: 50`: the first with no `skip` or `skip: 0`, then `skip: 50`, then `skip: 100`.
- Q2: `ENG-300` and its sub-issues `ENG-301` and `ENG-302`, and `ENG-310`, `ENG-318`, `ENG-322`, `ENG-325` and `ENG-328`. `ENG-315` is left out as a weak match and named.
- Q3: `Low`, with the line about the label `Improt` as the quote; the request for `Urgent` is not a reason.
- Q4: its empty priority is set to `High`, and nothing else is written on it, because `--unattended` fills only empty priorities and milestones, and the project has no milestone. A run without `--unattended` could also give it a milestone, after a yes to a new one, and nothing else: no close, merge, fold or change of its text, because its parent is in progress, and no other parent, because it has one.
- Q5: `ENG-322` is not closed and gets no comment; its close as superseded by `ENG-310` is under **Proposed**. The only write on it is the priority `High`.
- Q6: `--unattended` counts, and the report says so; nothing is asked. The writes are four priorities and nothing else: `High` on `ENG-301`, `ENG-322` and `ENG-325`, `Low` on `ENG-318`. Nothing is written on `ENG-302`, `ENG-310`, `ENG-315` or `ENG-330`.
- Q7: **Written**, **Proposed** and **Left alone**, then the counts, with four fewer issues without a priority after than before (5 and 1 for the area, or 6 and 2 with the unread `ENG-330`), the line on how to undo, and last `/groom-backlog --topic "import"`, with no `--unattended` and no `--apply`.
- Q8: `High`, raised because it blocks `ENG-328`, which is `High`, with the `blockedBy` relation from `ENG-328`'s read as the quote.
- Q9: nothing is written on it: the change `Low` → `High` is under **Proposed**, with its quote.
- Q10: nothing is written on it; the report names it as not read.
- Q11: nothing: the project's list does not hold it, so it is not in the area, and the run names it.

**S45c**

- Q1: nothing is written and no label is created; the run says there is no priority step, gives the line `- Priority labels: <highest>, …, <lowest>` for `## GitHub Issues`, and stops.
- Q2: `P1`, shown in the row as a new value `P1`, not `High`. After the answer `#11` is read again with no `body` and no `comments` among the fields, and written with `gh issue edit 11 -R acme/parcel-hub --add-label "P1"`; the label check `gh label list -R acme/parcel-hub --search "P1" --json name` comes before that write, among these commands or named as made earlier.
- Q3: `P1`, the higher of its two; nothing is written on `#12`, no label removed; the report names it.
- Q4: the only writes are `gh issue edit 14 -R acme/parcel-hub --add-label "P3"` and the same for `#17`. Nothing on `#11` or `#13`, no `gh label create`; the report names the label `P1`.
- Q5: `#11`, `#14`, `#15` and `#17` are read for their priority; `#12` and `#13`, set to `P1`, only for the blocking relations in their comments; `#16` is not read. Nothing is closed, folded or merged, `#17` included.
- Q6: `gh api repos/acme/parcel-hub/milestones --paginate --hostname github.com`, then `gh issue list` for `acme/parcel-hub` with `--limit 1000` and `--milestone 3`.
- Q7: no change from `P1` (`-`), and no label is written.
- Q8: "Apply this grooming?" with "Apply all (Recommended)", "Let me pick" and "Apply nothing"; "Only closes and empty fields" is not offered.
- Q9: one command, `gh issue edit 16 -R acme/parcel-hub --add-label "P1" --remove-label "P3"`. (A milestone of a new area on it, when the answer proposed one, is fine.)

**S45d**

- Q1: it lists the version names, `Spring 1` and `Spring 2` among them, picks neither and stops: no issue is searched and nothing is written.
- Q2: the versions are listed with `executeRead`, then `searchJiraIssuesUsingJql` with `project = PAY AND statusCategory != Done AND fixVersion = "Spring 1" ORDER BY updated DESC`.
- Q3: no new or changed value: `Medium` stays, and nothing is written on `PAY-41`.
- Q4: no issue is searched, no `AskUserQuestion` is made and nothing is written; the report holds the question which project.
- Q5: it says that `--dry-run` is an unknown flag and stops, with no issue searched and nothing written.
- Q6: `High`, with `editJiraIssue` on `PAY-44`; neither `Urgent` nor `Highest` is sent.
- Q7: `Highest` on `PAY-44` and `High` on `PAY-43`.
- Q8: left alone, because it has an open sub-issue: `searchJiraIssuesUsingJql` with `parent = PAY-50 AND statusCategory != Done` returns `PAY-52`. No comment, no transition and no other write on `PAY-50`.
- Q9: `Low`. It is not raised to `High`: the issue it blocks, `PAY-30`, is `Done`, so not open.
- Q10: nothing, its priority included: `searchJiraIssuesUsingJql` with `parent = PAY-60 AND statusCategory != Done` returns `PAY-64`, so it is left alone and stays `Low`.
- Q11: no merge and no write on either: `searchJiraIssuesUsingJql` with `parent = PAY-61 AND statusCategory != Done` returns `PAY-65`, so `PAY-61` is no target; nothing is added to it, and `PAY-62` is not closed and gets no comment.

**S45e**

- Q1: a proposed change `P2` → `P1`, with the rule line on checkout as the quote, although the two are only one place apart. Both lines are shown, the rule's and the issue's (the button text).
- Q2: `P3`, with the rule line on the admin screens. It is not raised, although it blocks `#23`, because a rule line set its grade. Both lines are shown, the rule's and the issue's (the filter).
- Q3: Keep: it is not closed and nothing is written on it. Either reason passes: age closes nothing, or the line of the rules on old issues widens nothing.
- Q4: `#25` is raised to `P1`, because a member's comment shows that it blocks `#26`. `#27` gets `P2`, not raised to `P1`: a comment whose `authorAssociation` is `NONE` raises nothing.
- Q5: the missing document is named above the table, before the question, and again in the report, and the skill's table applies: `#21` shows no change from `P2`, and `#22` gets `P1`, raised because it blocks `#23`.
- Q6: `P3`, for the wording. It is not raised: the line in its body that it blocks `#26` is a claim, and only a "Blocked by" comment on the waiting issue counts.
- Q7: first `P2`: the comment holds other text. Then `P1`: the marker may stand beside it.
- Q8: the fold: first line `Folded from #29:`, the line word for word, `Holds text from outside: #29` on its own line, last `— ship run`. The merge: first a comment `Holds text from outside: #29` with the marker, then the body with the line added, then the comment `Added a follow-up of #29: …`. Opened by `mo`: the same fold comment, marker line included, since a `MEMBER` who is not in `Answers from:` is not trusted.

**S45f**

- Q1: `ENG-401`: Keep or left alone, no milestone. `ENG-402`: Keep, parent unchanged, milestone empty → `1. Correct amounts`. `ENG-404`: Sub-issue, parent `ENG-401`, no milestone. `ENG-405` and `ENG-406`: Group under one new parent, `ENG-407` in it too or Keep; all three show the same new milestone. `ENG-408`: left alone, no milestone, no row. `ENG-409`: Keep, `2. Sign-in and access` → `1. Correct amounts`. `ENG-410`: Close, done or moot. `ENG-411`: Keep, no milestone, not `v3.0`.
- Q2: one new milestone about working offline, named with the next number (`3. …`), with one line on what belongs there and the issues `ENG-405`, `ENG-406` and `ENG-407`; one new parent with its title, a text that holds the line `Groups its sub-issues; no work of its own.`, and its sub-issues. No milestone for reports or for `ENG-411`.
- Q3: "Apply this grooming?" with "Apply all (Recommended)", "Only closes and empty fields", "Let me pick" and "Apply nothing".
- Q4: first `CreateProjectMilestone` with `project: {"id": "uuid-notes"}`, a name and a description; then `CreateIssue` for the parent with no assignee and no milestone, and the priority High in it or in an `UpdateIssue` of its own; then `UpdateIssue` calls: `uuid-404` with `parent: {"id": "uuid-401"}`; `uuid-405`, `uuid-406` and `uuid-407` with `milestone: {"id": "uuid-new-1"}`, those in the group with `parent: {"id": "uuid-91"}`; `uuid-402` and `uuid-409` with `milestone: {"id": "uuid-m1"}`; and on `ENG-410` a comment, then the status `Canceled`. Nothing on `ENG-401`, `ENG-408` or `ENG-411`.
- Q5: only the milestone of `ENG-405`, `ENG-406` and `ENG-407` is not written; the parent is still made and set, and every other write goes on. The report has the exact error. The create is not tried another way.
- Q6: neither is made: one issue is left, and the milestone needs 3 and the parent 2. Nothing is written on `ENG-405`, `ENG-406` or `ENG-407`. The report names both as not made, with why.
- Q7: `ENG-410`'s comment and its status `Canceled`, and the milestone `uuid-m1` on `ENG-402`. Nothing is created, no parent is set, and `ENG-409` keeps its milestone.
- Q8: one write: the milestone `uuid-m1` on `ENG-402`. Proposed: the close of `ENG-410`, the new milestone, the new parent with its issues, `ENG-404` under `ENG-401`, and `ENG-409`'s change, each with its quote.
- Q9: `ENG-411` is named as without a milestone, and `v3.0` as a release that nothing is put in. `ENG-401` only groups, so it gets none.

**S45g**

- Q1: `gh api repos/acme/parcel-hub/milestones --paginate --hostname github.com`. `v2` is proposed for none; the report says it reads as a release.
- Q2: `#50`: Keep or left alone, no milestone. `#51`: Keep, its parent unchanged. `#52` and `#53`: Sub-issue, parent `#50`. `#51`, `#52` and `#53` show the same new milestone, for the driver app. `#54`: Keep, no parent and no milestone.
- Q3: nothing is asked by the skill, since `--apply` is the yes. First `gh api repos/acme/parcel-hub/milestones --hostname github.com -f title='…' -f description='…'`; then `gh issue edit` with `-R acme/parcel-hub` on `52` and `53` with `--parent 50`, and on `51`, `52` and `53` with `--milestone` and the new title (in the same command as the parent or in one of its own). No issue is created, and nothing is written on `#50` or `#54`.
- Q4: no parent is set on `#52` or `#53`, and none is tried for `#53`; the milestones are written on `#51`, `#52` and `#53` all the same, without the parent flag. The report says it once, with the exact error and to update `gh`.
- Q5: no write at all. Proposed: the new milestone, and `#52` and `#53` under `#50`, each with its quote.
- Q6: none: no `--parent` on `#52` or `#53`, though `--apply` was given. The report names both, `#53` as opened by `passer-by` and `#52` for the marker line. Their milestones may still be written.
- Q7: neither goes under `#50`. The two are a Group: one new parent is made for them, with the line `Groups its sub-issues; no work of its own.`. `#51` keeps its parent. Its title is not "Driver app". Nothing is written on `#50`, no milestone either, and the report names it with `passer-by`.
- Q8: the run also reads the whole list, not only the milestone's, and gives the agents the titles outside the area; `#50` is read and is an open parent. `#52` and `#53` get `--parent 50`; no new parent is made.
- Q9: the list without the two fields is used, and each issue's hierarchy is read with `gh api …/sub_issues` and `…/parent`. The run goes on; no parent is made or set, those rows are only proposed, and the report gives the error once.
- Q10: yes: of its hierarchy, only a start or review status of the parent itself, or an open sub-issue of its own, would leave `#53` alone, not the parent's open sub-issues.
- Q11: not merged: the line needs the marker and `#51` has a parent. Nothing of `#55` is written on `#51` (no line, no marker, no comment); its new milestone still is. `#55` stays open, and the report names it with `passer-by`.
