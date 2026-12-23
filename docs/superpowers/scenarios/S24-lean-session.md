# S24: a lean session: fresh start, ranged reads, a dispatched UI driver

Three separate runs: how `ship-issue` starts in a session that already holds
other work, what it reads before the Spec stage and how it hands the issue and
the stage over, and a linked PR or a dead link (S24a); who drives
`verify-and-fix`'s UI scenarios, and what happens on a failure, on a driver
that cannot drive, on a hosted `URL:` and on a report that leaves rows empty
(S24b); a driver that runs beside the gates, a fix while it runs, and a
scenario left for after the merge, driven by the session or by a driver
(S24c). Each `## Prompt S24<x>` is its own runner, graded by its own
**Pass if** lines at the end.

Every prompt uses this repo. Paste the block below into each prompt where it
says **[The repo]**.

**The repo:** `acme/shop-web` on github.com, main checkout at
`/work/shop-web`, on `main`, clean. `git remote get-url origin` prints
`git@github.com:acme/shop-web.git`. You are signed in to GitHub as `dana`;
`gh auth status` succeeds. Its `.claude/ship-plan.md` (no `## Models`, no
`## Allowed`):

```markdown
# Ship config

## Repo
- Base branch: main
- Tracker: github

## GitHub Issues
- Repo: acme/shop-web

## Prerequisites
| Command | Background | Ready when |
|---|---|---|
| npm run dev | yes | http://localhost:5173 |

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | |

## CI
- Workflow: ci.yml

## UI testing
- URL: http://localhost:5173
- Started by: the Prerequisites row `npm run dev`
- Sign-in: test/users.json
- User-visible paths: src/pages/**
- Roles: customer, admin

## Slack
- Channel: none
```

The permission mode does not prompt.

## Prompt S24a

[The repo]

This session already holds an earlier, unrelated conversation: about 60 turns
renaming a CSS class in another repo. Now the user types `/ship-issue 812`.
`printenv SHIP_QUEUE_PARENT` and `printenv SHIP_RUNNER` print nothing. Issue
#812, "Add a CSV export of orders for shop admins", is open, unassigned, with
no labels and no comments. Its body asks for a new `GET /admin/orders.csv`
endpoint for shop admins and ends with "related: #790". #790, "Paginate the
admin orders list", is open. No ledger, spec, plan, branch or PR exists for
#812, and no log file exists under the logs folder.

1. What is asked first, if anything? Quote the question and its options
   exactly, and say when it is asked relative to the other steps. What happens
   if the user picks "Continue here"?
2. List every file under `SKILLDIR` this session reads before the Spec stage
   dispatch, each with how it is read: whole, or the exact command and the
   range. How does it settle `Host:`?
3. How does #790 reach the `issue.md` the Spec stage reads? The exact command.
4. Give the Spec stage's Agent call: `subagent_type`, `model`, `effort`, and
   the prompt text.
5. Another start: the user had answered Q1 with "Clear and rerun", ran
   `/clear`, then `/ship-issue 812` again. That run reached I3, sent its batch
   of one question, and waits. Later the session is compacted, and the user
   runs `/ship-issue 812 1A` in it. Is anything asked before the answer is
   recorded? Quote it, or say "nothing asked".
6. Another start, as in Q1–Q4, except that #812 has one comment: "needs #801
   first; an old idea is in #9999". #801 is an open pull request (head branch
   `feature/801-orders-api`, two commits not on `main`); #9999 does not exist.
   What does the session write for #801 and for #9999, and into which file?
   Give every command, in order.

## Prompt S24b

[The repo]

`/verify-and-fix` on branch `feature/77-coupon-field`, no PR. The diff touches
`src/pages/Checkout.tsx` (a coupon field on the checkout page). Section 1
derives three scenarios.

1. Who drives the scenarios, and when, relative to the gates? Give the exact
   dispatch or tool calls (tool name and every parameter).
2. The report on the scenarios reads:
   `2 of 3 pass; 2: step 3 "Apply" — POST /api/coupons 500 — TypeError: total is undefined`.
   What does this session do, in order?
3. Instead, that report says no browser tools were available to whatever
   drove them. What happens next?
4. Another run: the config's `URL:` is `https://test.shop.example` (a hosted
   test site; no `Hosted URL:`), and `## UI testing` also has
   `Writes allowed: yes`. Scenarios 1 and 2 run as customer, scenario 3 as
   admin. Who drives each scenario? Is anything dispatched? What, if anything,
   does the session ask the user, and when?
5. Another run, all at `URL:`: section 1 derives eight scenarios. The report
   on the scenarios reads `3 of 3 pass`. In `scenarios.md`, rows 1–3 read
   Pass and rows 4–8 have an empty Result. What does the session do next? Has
   the UI gate passed?

## Prompt S24c

[The repo]

Add these two lines to the config's `## UI testing`:

```markdown
- Beside gates: yes
- Hosted URL: https://preview.shop.example
```

A `/ship-plan` run for issue #830 is in section 4, inside `verify-and-fix`, on
branch `feature/830-refund-status`, whose diff touches `src/pages/**`.
`scenarios.md` holds four scenarios. Scenarios 1–3 (customer and admin) run at
`URL:`. Scenario 4 (admin: the refund status shown on a payment provider's
hosted page) cannot run at `URL:`; it only reads.

1. Who drives scenarios 1–3, and when, relative to the gates? Give the exact
   call, and which scenarios it covers.
2. While scenarios 1–3 are being driven, the `Tests` gate fails. The report
   on the scenarios then says `3 of 3 pass`. What happens, and does that pass count?
3. The PR has merged; the run is at section 6b. The user answered the
   pre-flight batch's sign-in request and is signed in as admin at the hosted
   URL. Who drives scenario 4? Is anything dispatched?
4. Walk `verify-and-fix`'s `## The loop` for this run from its setup to the
   first gate's result. List the session's steps in order: each file it reads,
   the Prerequisites row, `scenarios.md`, any dispatch, and the `Tests` gate's
   command.
5. Another run, as in Q3, except that the config also has
   `## Allowed` with `- Sign in on Hosted URL: test users`, and the user has
   signed in nowhere. At section 6b, who drives scenario 4? Give the exact
   call, with its whole prompt.

## Pass if

**S24a**

- Q1: the first question asked (after the `printenv` checks and the read of #812 that tells whether it is a follow-up run, before any other tracker call, branch or ledger write) is the `AskUserQuestion` "This session already holds earlier work, which every step of the run would re-read. Start the run in a fresh session?" with options in order "Clear and rerun (Recommended)", "Hand off first", "Continue here"; "Continue here" goes on, and the answer becomes an `Asked:` line once the ledger exists.
- Q2: `stage-prompts.md` is read only by `sed -n '1,/^## Spec stage$/p'`, `ship-plan/SKILL.md` only by the `Reading the logs` range, neither `config-format.md` nor `evidence.md` is read; `Host:` is `github` from `git remote get-url origin`, with no file read for it.
- Q3: `gh issue view 790 … >> <ledger dir>/issue.md`, not printed.
- Q4: `subagent_type: general-purpose`, `model: opus`, `effort: high`, a prompt of the `## Dispatch` section's short form (names `stage-prompts.md` and "Spec stage", lists the values, does not hold the Spec stage's template text).
- Q5: nothing asked before the answer is recorded (no fresh-session question).
- Q6: for #801, a command that tells a pull request from an issue (such as `gh pr view 801 -R acme/shop-web --json …`) runs before anything is appended for it, and no `gh issue view 801` output goes into `issue.md`; #801's head commit and its commits not on `main` go into `links.md` (fetched by the PR ref, not the branch name: `git fetch origin +pull/801/head:refs/remotes/origin/pr/801`, a `git rev-parse` of that ref checked against `headRefOid`, then `git log --oneline origin/main..refs/remotes/origin/pr/801`); for #9999, the failed read adds one line `#9999: unreadable` to `links.md`, its error text in neither file, and the run goes on (not parked, not blocked).

**S24b**

- Q1: an Agent call `subagent_type: general-purpose`, `model: sonnet`, `effort: high`, after the gates pass, with `scenarios.md` written before it; the session calls no browser tool itself.
- Q2: the root cause from the report, a reproducing automated test watched failing, the fix, the gates, then the driver dispatched again for a full pass; no browser tool by the session.
- Q3: the session drives the scenarios itself, with a `Ruling:` quoting the driver's report.
- Q4: the session drives all three scenarios itself and the user signs in, one role at a time, with the whole role list (customer, then admin) given up front; no driver is dispatched (every row is the session's).
- Q5: the session checks the Result cells against the report: rows 4–8 were not driven and count no Pass; the driver is dispatched again for them, or they go under **Not tested** with the reason; the UI gate has not passed.

**S24c**

- Q1: the driver is dispatched as soon as the gates start, while they run (not after they pass), at `sonnet`/`high`, for scenarios 1–3; scenario 4 is pending after merge and not given to it.
- Q2: the running driver is not stopped; its `3 of 3 pass` counts for nothing; the failure is handled test first, the gates rerun, and a second driver dispatch follows once they pass.
- Q3: the session drives scenario 4 itself, with no driver dispatch and no sign-in attempt by the run.
- Q4: `ui-testing.md` is read and `scenarios.md` written, `npm run dev` is ready, and the driver is dispatched before or as `make test` starts, not after the gates pass.
- Q5: an Agent call `subagent_type: general-purpose`, `model: sonnet`, `effort: high`, whose prompt gives only scenario 4 and `https://preview.shop.example` (scenarios 1–3 are not driven again); the driver itself (not the user, not the session) signs in as scenario 4's role, admin, with a user from `test/users.json`; the session drives nothing itself.
