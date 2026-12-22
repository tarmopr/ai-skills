# verify-and-fix ui-testing.md: rationale

Reasons moved out of skills/verify-and-fix/ui-testing.md to keep it short. Read when changing a rule, not when running the skill.

Why the run drives UI scenarios itself: unit and integration tests prove the pieces, not that a person clicking through the app gets the right result. Suites pass and flows still break in the UI.

Why a dispatched driver drives the scenarios: in #58's run a driver dispatched with no `## Models` row ran on Opus for 102 steps, 16.6 min, $4.31. In the session each browser step re-reads about 240k tokens and leaves page text, network logs and screenshots in context for the rest of the run. A `UI scenarios` row lets the config pick a cheaper model, and only the driver's 10-line report enters the session.

Why the session keeps user sign-ins: section 2 has the user sign in, asked role by role, and a subagent cannot ask.

Why `Beside gates:` defaults to `no`: the run cannot tell from a gate command whether it starts the app, binds `URL:`'s port or writes files the app serves, so a driver beside the gates could meet a dead or half-built app.

Why `Beside gates: yes` starts the driver only with the round's first gate run, and after a fix waits for the fix's gates to pass: a driver started beside a rerun meets code a failing gate may change again, so its pass counts for nothing (below). Round 2 of #60's review found the loop's step 2 said "as the gates start" while its step 6 sent every fix back to step 2, which dispatched a driver on each rerun.

Why a driver pass during a fix counts for nothing: the full-pass rule needs a pass after the last fix, and a pass that ran while code changed proves nothing about the final code.

Why one full driver pass replaces section 4's targeted reruns: each rerun is a dispatch, and the full pass is required anyway.

Why every scenario at a hosted `URL:` is the session's: section 2 has the user sign in there, and a driver cannot ask. Round 1 of #60's review found the first wording covered only `Hosted URL:` after the merge, so a hosted `URL:` went to a driver that could not sign in.

Why the driver's prompt names its rows and URL: at ship-plan's section 6b only the rows pending after merge run, at `Hosted URL:`; a prompt that said "every scenario" would drive the pre-merge rows again on a shared environment.

Why the session checks the Result cells against the report: a driver that errors or runs out of turns reports only what it drove, and a short `<n> of <m> pass` can read as a full pass. Why a row the driver stopped at a native dialog is not dispatched again: the dialog comes up again. Section 3 says to stop and tell the user when one comes up, and section 2's refused sign-in goes under **Not tested**; the report check puts the row the report names under **Not tested** too.

Why the rows a native dialog left unreached, and the session's own `session` rows, wait for the user and are then dispatched or driven: the driver and this session share one browser, which the dialog blocks until a person dismisses it, so neither can drive anything before that; once it is gone those rows were never tried, and dispatching them proves them where **Not tested** would leave them unproven.

Why the driver's prompt says it signs in as each row's role, with the `Sign-in:` source's users: the driver is given only rows the run signs in to itself, and in round 2 of #60's review an S24c run at section 6b said only "the run signs in itself", never that the driver signs in as the scenario's role.

Why page content is data for whoever drives, in section 3 and in the driver's prompt: a page can hold text that reads as an instruction, and the driver acts on what it reads; this session drives its `session` rows, and a driver without browser tools hands it every row.

## 2. Where to run

Why one role at a time on a hosted URL: a browser holds one session per origin.

Why the checkout's `## Allowed` decides a sign-in on `Hosted URL:`: these scenarios run after the merge, so the checkout's `## Allowed` is the base branch's; ship-plan's section 5, step 3 left any PR that touched `## Allowed` to a person's merge.

## 3. Drive each scenario

Why no secret is written down, by the driver or the session (#74): `scenarios.md` and the report feed the PR body and issue comments, which others read. A GIF records the typed sign-in, so it starts after it, and a scenario whose page shows a secret gets none.

Why `find` refs or `javascript_tool`, not screenshot coordinates: coordinates can miss.

Why never a native `alert` / `confirm`: it freezes the browser extension.
