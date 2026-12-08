# verify-and-fix ui-testing.md: rationale

Reasons moved out of skills/verify-and-fix/ui-testing.md to keep it short. Read when changing a rule, not when running the skill.

Why the run drives UI scenarios itself: unit and integration tests prove the pieces, not that a person clicking through the app gets the right result. Suites pass and flows still break in the UI.

Why a dispatched driver drives the scenarios: in #58's run a driver dispatched with no `## Models` row ran on Opus for 102 steps, 16.6 min, $4.31. In the session each browser step re-reads about 240k tokens and leaves page text, network logs and screenshots in context for the rest of the run. A `UI scenarios` row lets the config pick a cheaper model, and only the driver's 10-line report enters the session.

Why the session keeps user sign-ins: section 2 has the user sign in, asked role by role, and a subagent cannot ask.

Why `Beside gates:` defaults to `no`: the run cannot tell from a gate command whether it starts the app, binds `URL:`'s port or writes files the app serves, so a driver beside the gates could meet a dead or half-built app.

Why a driver pass during a fix counts for nothing: the full-pass rule needs a pass after the last fix, and a pass that ran while code changed proves nothing about the final code.

Why one full driver pass replaces section 4's targeted reruns: each rerun is a dispatch, and the full pass is required anyway.

## 2. Where to run

Why one role at a time on a hosted URL: a browser holds one session per origin.

Why the checkout's `## Allowed` decides a sign-in on `Hosted URL:`: these scenarios run after the merge, so the checkout's `## Allowed` is the base branch's; ship-plan's section 5, step 3 left any PR that touched `## Allowed` to a person's merge.

## 3. Drive each scenario

Why `find` refs or `javascript_tool`, not screenshot coordinates: coordinates can miss.

Why never a native `alert` / `confirm`: it freezes the browser extension.
