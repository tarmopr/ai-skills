# `.claude/ship-plan.md`: the repo config

`ship-plan` and `verify-and-fix` hold the loop: the steps, the order, the rules. This file
holds everything about one repo: every command, reviewer, rule, CI and tracker
setting. **A command that is not in this file is never run as a gate.** The
skills do not guess a repo's tech; they read it here.

**When the config is missing or a section must be drafted, read [config-drafting.md](config-drafting.md).**

## Reading rules

- Sections are found by their `## ` heading, matched case-insensitively and ignoring surrounding whitespace. Order does not matter.
- Every section is optional. A missing section takes the default given below.
- A heading that matches no section here is named in the report as "unknown config section `## <heading>`". It is never silently ignored: a typo would otherwise switch something off.
- An unknown section's rows are not applied, with one exception: a heading that resembles `Never do`, `Fix rules` or `Security extras` (`## Never-do`, `## never do:`) is applied as that section anyway and flagged, because those sections only restrict. A near-miss of any other section (`## Gate`, `## Jira tracking`) is not applied.
- A table row with an empty command is skipped and named in the report.
- The config can add to the skills' "never on its own" list. Nothing in it removes anything from that list or widens the authorization, except the closed list in `## Allowed`.
- No secret goes in this file; it is committed. Name where a secret comes from instead.

## Repo override files

A repo extends a shared skill file with a file of the same name at
`.claude/ship-plan/<skill>/<file>.md`, where `<skill>` is `ship-plan`, `ship-issue` or
`verify-and-fix`. Examples:

- `.claude/ship-plan/verify-and-fix/ui-testing.md` extends `verify-and-fix/ui-testing.md`;
- `.claude/ship-plan/ship-issue/evidence.md` extends `ship-issue/evidence.md`, and holds the repo's own research techniques;
- `.claude/ship-plan/ship-plan/SKILL.md` extends `ship-plan/SKILL.md`. It is not under `.claude/skills/`, so it is never loaded as a skill of its own.

Rules:

- Whenever a skill reads one of its own files, it reads that file's repo counterpart next, if it exists. No override file: nothing changes.
- An override file may:
  - add steps, facts, commands, test values and failure paths;
  - make a rule stricter (a line in `ship-plan/` that restricts a merge counts when the base branch's copy, the PR's or the working tree's has it: [phase-merge.md](phase-merge.md), section 5, step 2; one that restricts the rerun of a base-branch run, when the base branch's or the working tree's has it: [red-base.md](red-base.md), step 1);
  - name `blockers.md` entries to read.
- An override file may not widen what a run is authorized to do, or remove a step of the shared file. Such a line is not applied and is named in the report as "override line not applied: `<file>`: `<line>`". Permissions live only in `## Allowed`.
- An override file may not bring back a question that `## Allowed` has settled. The part of a line that has the run ask the user for a permission that an applied entry already gives is not applied either; **A settled question** under [`## Allowed`](#-allowed) gives the exact limit, and the report names the line.
- Logs stay where they are: `.claude/ship-plan/interruptions.md`, `.claude/ship-plan/blockers.md` and `.claude/ship-issue/interruptions.md`, or the local store under [`## Logs`](#-logs) `Location: local`. Override files sit in the `<skill>` subfolders, and an override never replaces a log. A repo whose research techniques are still in `.claude/ship-issue/evidence.md` moves them, with `git mv`, to `.claude/ship-plan/ship-issue/evidence.md`: no skill reads the old path.

## Sections

### `## Repo`

| Field | Meaning | Default |
|---|---|---|
| `Host:` | `github` or `azure-devops` | From `git remote get-url origin`: `dev.azure.com` or `*.visualstudio.com` is `azure-devops`; anything else, GitHub Enterprise included, is `github`. Never asked when an `origin` remote exists; written only into a drafted config, never added to an existing one. |
| `Tracker:` | `jira`, `linear`, `github` (GitHub Issues) or `none` | `## Jira` present: `jira`. `## Linear` present: `linear`. `## GitHub Issues` present: `github`. None of them: not decided yet; asked once with the issue question, then written here. |
| `Base branch:` | The branch PRs target and whose CI must be green | the host's *Default branch* |
| `Merge:` | `squash` or `merge` | `squash` |
| `Branch:` | Branch name pattern | `<type>/<slug>`; with an issue `<type>/<id>-<slug>` |
| `Approvals:` | Approvals a PR needs from someone other than the author: `none` (POCs, internal tools) or a number. Applies when the host's rules cannot be read; otherwise it can raise them, never lower them (the host's *Read the review rule*). | read from the base branch's rulesets, else branch protection, else 1 |
| `Copilot review:` | `yes` requests a Copilot review on every PR; `no` does not | `yes` |
| `Review wait:` | Minutes a run polls for reviews before it hands off | 120 |
| `Profile:` | How deep a ship run goes: the route and seats of ship-issue's spec and plan stages, and how deep the implement stage and `verify-and-fix` review: `fast`, `balanced` or `thorough` ([profiles.md](profiles.md)). The flag `--profile` sets it for one run. An unknown value is `balanced`, named in the report. Never written into a drafted config. | `balanced` |

Fields that mean something different per host:

- `Approvals:`. GitHub: rulesets, then branch protection, as the default says. Azure DevOps: the base branch's "Minimum number of reviewers" policy; no such policy means 0, because the policies were readable. The default is the host's *Read the review rule*.
- `Copilot review:`. GitHub only. On Azure DevOps it defaults to `no`, and a `yes` is named in the report as having no effect.
- `## CI` `Workflow:`. A workflow file on GitHub, a pipeline definition id on Azure DevOps.

`<type>` is one of `feature`, `fix`, `docs`, `chore`, `refactor`. `<slug>` is
3–6 words of the title in kebab case. Never a username prefix.

### `## Profile`

Tunes the `## Repo` `Profile:` level ([profiles.md](profiles.md)). Absent: the
defaults below, and every lever as profiles.md gives it.

| Field | Meaning | Default |
|---|---|---|
| `Downshift:` | `on` runs a small diff one level lower; `off` never does. Any other value: unknown, the default applies, and the report names it. | `on` |
| `Downshift lines:` | The most lines, inserted plus deleted outside test files and docs, a small diff has. `0` turns downshift off. Not a whole number: unknown, the default applies, and the report names it. | 50 |

```markdown
| Lever | Value |
|---|---|
| Suggestions | thorough |
```

Each row sets one lever, by its name in profiles.md's `## Levers` table, at
every level. Its allowed values are the level names `fast`, `balanced` and
`thorough`: the lever takes that level's value, except that on a risk diff a row
naming a level below `balanced` does not apply (profiles.md *Risk*). An unknown lever name, or a
value outside that list, is **unknown**: not applied, and the report names it.
No value removes the security review.

### `## Prerequisites`

```markdown
| Command | Background | Ready when |
|---|---|---|
```

Rows run in order before the gates. `Background: yes` rows start with
`run_in_background` and are stopped when the loop ends. `Ready when` is a
command that exits 0 or a URL that answers; poll it for up to 3 minutes. Not
ready: every gate is "could not run", and the reason names the row.
Default: none.

### `## Gates`

```markdown
| Gate | Command | Only when changed | Timeout | Allowed skips | Notes | Fix rounds |
|---|---|---|---|---|---|---|
```

- `Only when changed`: comma-separated globs matched against `git diff --name-only origin/<base>...HEAD`. Empty means always.
- `Timeout`: minutes. Default 20.
- `Allowed skips`: a number or `files: <globs>`, with the reason. Default 0.
  - A number: the skipped tests this gate always reports (standing `skip` / `xfail` markers). Up to that many skips is a pass, noted in the gate table; one more is "skipped".
  - `files: <globs>`: skips inside matching files are allowed, whatever their count. A skip in any other file makes the gate "skipped".
- `Notes`: how to run or judge this gate: a precondition, a second run under another setup, a known local-only failure. `verify-and-fix` follows it as part of the gate. Empty means none.
- `Fix rounds`: a faster command `verify-and-fix` runs in place of `Command` when it reruns the gate after a round's fixes on a branch with no open PR, for example the test project the fixes touch, or the suite without coverage. `{changed}` in it is replaced by the files changed since the last gated sha, space-separated. The full `Command` still runs on the first run, after a merge of the base branch, before every push, and before the loop ends as clean. Empty means `Command` every time.
- The last four columns may be left out.
- Every command runs with `CI=true` in its environment and must be one-shot. A watch-mode or prompting command is a config error to fix, not something to wait on.

Default: none, and then `verify-and-fix` cannot end clean.

### `## Reviewers by path`

```markdown
| Paths | Agent |
|---|---|
```

Agents added to the review round when the diff touches the globs, beside the
generic reviewers. Default: none.

### `## Risk paths`

```markdown
- src/auth/**
- db/migrations/**
```

Globs, one per bullet. A diff that touches one is a risk diff ([profiles.md](profiles.md) *Risk*:
fan-out and the built-in risk classes count too): it never downshifts, runs at `balanced` or deeper, gets the
full review panel (`verify-and-fix` section 4; in its `--comments` mode, on the fix diff) and keeps `thorough`'s seats in review rounds; in ship-issue's stages
it keeps `thorough`'s seats (**Model defaults**). Default: none: the diff's
size, fan-out and the built-in risk classes decide.

### `## Risky commands`

```markdown
- `kubectl delete`
- terraform destroy
- ./ops/scale-down.sh
```

Commands that should bring up the `risk-check` skill before they run, one per
bullet, with or without backticks: the program (matched by its file name, in any
folder), then words of its subcommand that stand side by side in the call, then
options that may stand anywhere in it, each without a separate value (`--replicas`, not `--replicas 0`).
A note may follow a command only in backticks: without them the whole bullet is the command.
Any other form matches nothing, or only its first command, and nothing says so: `cd infra && terraform destroy`,
`ENV=prod terraform destroy`, a `<placeholder>`, a numbered list, two commands in one bullet.
Try a real call that an entry should catch, with real names and not the entry's own text, from the
repo's root. This runs nothing, and prints `"ask"` when it matches:
`echo '{"tool_input":{"command":"terraform destroy -target=module.queue"}}' | node <the plugin's folder>/hooks/risk-guard.mjs`.
No skill acts on this section. The plugin's hook `hooks/risk-guard.mjs` does, in
every Claude Code session in this checkout, with or without a ship run: a call
that matches needs a yes at the permission prompt, and is refused where nobody
can answer, as in a headless child (not proved for the `bypassPermissions`
mode). So list no command that a ship run needs: one that a gate,
`## Prerequisites` or `## After merge` runs. The bullets add to the built-in
list (Azure's `az`: a delete, purge, scale or resize, and an update with an
option that sets a size) and take nothing away from it. A call with `--help`,
`--what-if`, `--dry-run` or `--dryrun` passes. It is a reminder: a script,
another tool or a shell variable can hold the same command unseen. Default: none
beyond the built-in list. Never written into a drafted config.

### `## Security extras`

Bullets appended to the generic security checklist: this repo's tenancy or
ownership rule, its access-control helper, its sensitive data. Default: none.

### `## Fix rules`

Bullets the fixer obeys: files never edited, generators to use, expected
values that need a separate justification to change. Default: none.

### `## UI testing`

`None` (the default) means no browser scenarios. Otherwise:

| Field | Meaning |
|---|---|
| `URL:` | Where the app runs |
| `Started by:` | A Prerequisites row, or a command |
| `Sign-in:` | Where test users come from. Never a password. |
| `User-visible paths:` | Globs. A diff touching them needs scenarios. |
| `Roles:` | The roles scenarios must cover |
| `Writes allowed:` | `yes` lets scenarios create and delete their own rows on a hosted URL. Default `no`: on a hosted URL only read-only scenarios run, and write scenarios are reported as pending. A local URL always allows writes. |
| `Beside gates:` | `yes` starts the UI-scenario driver while the gates run, for a repo whose gates neither start the app, nor bind `URL:`'s port, nor write files the app serves. Default `no`: the driver starts once the gates pass. |
| `Notes:` | Facts for driving scenarios: a preflight command for a third-party flow and what it must report, test-mode values, what cannot run at `URL:`, the UI's languages, extra failure paths. `ui-testing.md` follows it. Longer procedures go in the override file `.claude/ship-plan/verify-and-fix/ui-testing.md`. Default: none. |
| `Hosted URL:` | Where scenarios that cannot run at `URL:` run, after the merge. The hosted-URL rules apply: the user signs in, unless `## Allowed` has `Sign in on Hosted URL: test users`, and only read-only scenarios run unless `Writes allowed: yes`. Default: none, and no scenario runs after the merge. |

### `## CI`

| Field | Meaning | Default |
|---|---|---|
| `Workflow:` | The workflow file whose push run on the base branch is watched | all runs on the merge commit |
| `Green:` | What counts as green | every check on the merge commit is success or skipped |
| `Merge deploys to:` | `<env>[, <env>]`: the environments base-branch CI deploys to after a merge. A fact, set by a person, a drafted config or a lesson; it grants nothing. A merge check uses the union of the base branch's, the PR's on the host and the checkout's ([`## Allowed`](#-allowed)). Present: the merge rule in `## Allowed` applies. | none: merging works as today |

`None` means the repo has no CI at all, neither on PRs nor on pushes: `ship-plan`
merges once `verify-and-fix` is clean and reports "base branch has no CI". When this
section is absent and the host's *Has CI* is false, treat it as `None`. A missing `.github/` folder alone never means `None`. A repo whose workflows exist but do not cover a given PR or push (path
filters, PR-only triggers) is not `None`; `ship-plan` handles that case per run.

### `## After merge`

Read-only checks run in `ship-plan`'s section 6b, once base-branch CI is green: a deployed
version answers, a published artifact exists. Never a write. Default: none.

### `## Jira`

Every run tracks its work in a Jira issue unless the user says otherwise:
with no issue key, both skills ask templates-issue.md's "Issue question".
Absent: that question finds the site and drafts this section.

| Field | Meaning | Default |
|---|---|---|
| `Site:` | Atlassian site URL, passed as `cloudId` | required |
| `Project:` | Default project for new issues: the recommended answer in the issue question | none |
| `Issue type:` | Type for new issues | Task |
| `Fields:` | Extra fields for new issues, as `additional_fields` (e.g. a required team or component) | none |
| `Start transition:` | Transition name applied when implementation starts | required |
| `Review transition:` | Transition name applied when the PR is opened for review, e.g. "Start review" | none: the issue stays in the start status |
| `Done transition:` | Transition name applied when Done means is met | required |
| `Superseded transition:` | Transition name a run applies to an open issue its merged change superseded, e.g. "Won't do" ([follow-ups.md](follow-ups.md)) | none: such an issue stays open and is named in the report |
| `Done means:` | When the issue may be closed, once no acceptance criterion is open | merged and base-branch CI green; with CI `None`, merged |
| `Notes:` | Facts about the site, e.g. whether an automation moves issues on PR merge | none |

Transitions are named as on the issue's workflow buttons, not by the status
they lead to: "Start progress" may lead to "In Progress".

### `## Slack`

Where the review request for each new PR is posted. Absent means not decided
yet: the next run asks once in pre-flight and writes the answer here, on its
feature branch. This committed section is the only place a run writes the
channel. `.claude/ship-plan.local.md` (git-ignored, this machine only, the same
`## Slack` format) is read when this section is missing, so a machine that
answered before keeps working, and is never written. This section wins over the
local file.

| Field | Meaning |
|---|---|
| `Channel:` | `#<name> (<channel id>)`, or `none` for no post. The id is what `slack_send_message` takes; the name is for people. |
| `People:` | A table, `host login | Slack user id`, repo-wide because reviewers belong to the team. Filled the first time a login is seen. Used to @-mention people in the re-review request; a login not in it is named in plain text. |
| `Post prefix:` | Text put before `**Review request:**` in each post, usually an emoji code such as `:eyes:`. Absent: nothing. |
| `Merged reaction:` | The reaction added to the post after the merge, a name without colons (a workspace's custom emoji works). Absent: `white_check_mark`; `none`: no reaction. |

### `## Linear`

Present when `Tracker: linear`. Absent with a Linear tracker: the issue
question finds the team and drafts this section.

| Field | Meaning | Default |
|---|---|---|
| `Team:` | Team name and key | required |
| `Project:` | Project name | none |
| `Start status:` | Set when implementation starts | required |
| `Review status:` | Set when the PR is opened for review | none: the issue stays in the start status |
| `Done status:` | Set when Done means is met | required |
| `Superseded status:` | Set on an open issue a run's merged change superseded ([follow-ups.md](follow-ups.md)) | the team's first status of type "canceled" |
| `Done means:` | When the issue may be closed, once no acceptance criterion is open | merged and base-branch CI green; with CI `None`, merged |
| `Notes:` | Facts about the workspace, e.g. whether an integration closes issues | none |

### `## GitHub Issues`

Present when `Tracker: github`. Absent with a GitHub Issues tracker: the issue
question drafts this section with the defaults, and asks nothing for it.

| Field | Meaning | Default |
|---|---|---|
| `Repo:` | `<owner>/<name>` the issues live in (`<host>/<owner>/<name>` on GitHub Enterprise) | the `origin` repo; required when `Host: azure-devops` |
| `Start label:` | Added when implementation starts | `in-progress` |
| `Review label:` | Replaces the start label when the PR is opened for review; `none` keeps the start label | `in-review` |
| `Type labels:` | Branch type to the label a new issue gets, e.g. `fix → bug, feature → enhancement`; a label the repo lacks is skipped | `fix → bug, feature → enhancement` |
| `Priority labels:` | The repo's priority labels, at least two, highest first, e.g. `P1, P2, P3`. Read by `groom-backlog`, `create-issue`, `ship-backlog` and a run that files its own issue or a follow-up; a label the repo lacks is never created | none (one label counts as none): no priority is read or written |
| `Done means:` | When the issue may be closed, once no acceptance criterion is open | merged and base-branch CI green; with CI `None`, merged |
| `Notes:` | Facts about the repo, e.g. whether something closes issues on merge | none |

### `## Evidence`

Read by `ship-issue` only; `ship-plan` and `verify-and-fix` skip it. The
read-only sources a run may use to measure the running system before designing
a change (`ship-issue`'s evidence.md). A source not listed here is never used.

```markdown
| Source | Environment | Read-only command or tool | Notes |
|---|---|---|---|
```

Default: none, and then research is code and history only.

### `## Worktree`

Read by `ship-issue` only, when it has to create a worktree because the
current checkout is busy. Dependencies come from `## Prerequisites`.

| Field | Meaning | Default |
|---|---|---|
| `Copy:` | Git-ignored files a run needs, copied from the main checkout (`.env`, local secrets files) | none |
| `Shared:` | Resources two checkouts cannot use at once: fixed container names, ports | none |

### `## Queue`

Read by `ship-queue`, which runs each sub-issue in a child session
(`claude -p`) that nobody watches and that cannot answer a permission prompt,
by `ship-backlog`, which runs each issue in such a child too,
and by every session that watches a runner run (`## Runner`), which passes
`Child permission mode:` to the runner.

| Field | Meaning | Default |
|---|---|---|
| `Child permission mode:` | The `--permission-mode` of each child session: `auto`, `acceptEdits`, `dontAsk` or `bypassPermissions` | `auto` |

For runner runs (`## Runner`), the runner never reads this field. The watching
session passes its value to `runner.mjs start --permission-mode <m>` on a
run's first start only: a rerun passes none and keeps the first start's mode,
which the runner records in the git dir; a wider one is refused
([runner-session.md](runner-session.md), Start). A change to this field
therefore reaches only new runs. `bypassPermissions` is used by the runner
only when the user started the session with `SHIP_RUNNER_ALLOW_BYPASS=1` in
its environment (children never inherit it); otherwise it falls back to
`auto`, which the run then keeps.

### `## Follow-ups`

Read by `ship-plan` at close-out ([follow-ups.md](follow-ups.md)) and by
`groom-backlog`. It says what a run may do with its follow-ups on its own. The
triage rules themselves always apply: a Suggestion or nit is a comment, never an
issue; an Important or Critical finding or a security finding goes to the open
issue on its theme, or into one new issue.

| Field | Meaning | Default |
|---|---|---|
| `Triage:` | `ask`: the triage table (comments, added lines, a new issue, issues to close as superseded) is one question in the batch. `auto`: the run applies it without asking | `ask` |
| `Auto-run:` | `on`: after a Done outcome the run ships its own follow-up issue with `ship-issue`, asking nothing. `off`: the follow-up waits in the tracker | `off` |
| `Max runs:` | Follow-up runs one chain may start: `0`, `1` or `2`. A larger number is read as `2` and named in the report | `2` |

The flag `--follow-ups` (ship-issue, ship-plan) sets `Triage: auto` and
`Auto-run: on` for one run. Two bounds no field or flag lifts: a follow-up run
never starts follow-up runs (depth 1), and a chain never has more than 2. Follow-up
runs need a tracker and session mode: a queued run or a runner child names the
follow-up's start line in its report instead.

### `## Backlog`

Read by `groom-backlog`, `create-issue` and a run that files an issue (`Rules:`, `Issues from:`, `Answers from:`), and by `ship-backlog`. `ship-backlog` warns of a field that is not in the table, and does not start on a line that begins with `Max` and is none of these fields or is a per-day limit with no usable value (`none` is one, an empty value is not), nor with another value of `Issues from:` than the two.

| Field | Meaning | Default |
|---|---|---|
| `Rules:` | Path of a document in the repo with its own rules on priorities, and on where an issue goes: its parent, its milestone. They win over [placement.md](placement.md); they never widen what may be written | none: placement.md |
| `Answers from:` | People besides the user whose answers in an issue comment unblock it, and whose issues `ship-backlog` takes, comma-separated, each in the form the tracker's *Read new comments* gives (a GitHub login, a Linear or Jira account id), never a display name; an entry of another form does not count and is reported | none |
| `Issues from:` | Whose issues `ship-backlog` takes, of those unassigned or yours. `trusted`: only those whose author is you, an `Answers from:` account or, on Linear and Jira, a member. `anyone`: whoever filed them, so **whoever can file an issue in the tracker gets code merged**; only for a tracker whose every member is trusted with that. Do not set it where the issues are public: nothing stops it. It changes nothing about whose answers count. `groom-backlog`, `create-issue` and the ship runs put only issues and lines of the same people under a parent, or with `anyone` everybody's | `trusted` |
| `Answer wait:` | Minutes `ship-backlog` waits for an answer to a question of a run before it moves on. A reply that leaves something open starts them anew; in all it waits at most 90 minutes, also with a larger value. No wait when a limit forbids the run that would follow | `30` |
| `Max issues per day:` | Issues started in 24 hours, over all starts | no limit |
| `Max cost per day:` | USD: the sum of the children's reported cost in 24 hours. While a child of those hours told none, or only a part (hung, killed or crashed), no run starts, and no further child of a run, until 24 hours after that child's end or last sign of life. One that never began a session cost nothing. A higher value does not lift that; without this line the next `start` does | no limit |
| `Max new questions:` | Issues that may get a question about their readiness in one loop, from its start to its stop | `10` |
| `Groom every:` | Days between full grooms | `7` |
| `Blocked label:` | An existing label for blocked issues, never created (the tracker's *Set the blocked label*) | none |

### `## Runner`

`Mode:` is read by the skills (their "Runner or session" section); every
other field by the runner (`skills/ship-plan/scripts/runner.mjs`), which runs
each ship phase as a `claude -p` child. Opt-in: the default is the
single-session path. The runner also reads `## Repo` `Base branch:` (else
origin/HEAD's branch, else `main`) and the `## Models` rows its children use.
A value it cannot use (a `Phase:` row it has no phase for, a model with a
character no model name has (it checks only letters, digits, `.`, `_`, `-`,
`[` and `]`, not that the model exists), an effort it does not know, a field
that is not a number) is ignored and named in
a `config:` progress event at start; the base branch and the models in use are
events too. Around every child the runner hashes the files a child loads
(`.claude/settings*.json`, `.mcp.json`, `.claude/hooks/`, `agents/`,
`commands/`, `skills/`, `CLAUDE.md`, `CLAUDE.local.md`, hook scripts): a change
during a child is a warning, an event the watching session pushes to the phone
and a line in the summary, never a stop ([runner-session.md](runner-session.md),
Watch).

| Field | Meaning | Default |
|---|---|---|
| `Mode:` | `session` runs the phases in the watching session; `runner` runs them as runner children. The flags `--runner` and `--session` choose for one run (each skill's "Runner or session"; ship-queue takes only `--runner`) | `session` |
| `Implement chunk:` | Plan tasks one implement child takes before the next child continues | `5` |
| `Child idle timeout:` | Minutes a child may write nothing to its output stream before the runner kills it and its process group; the item ends `blocked` `child idle <n> min` | `60` |

### `## Models`

The model and effort for each subagent role. Every dispatch passes both
explicitly: an omitted model inherits the session's, and the session is
usually the most expensive seat. The session itself (it runs the stages, the
implementation loop, triage and merges) keeps the model it was started on:
start runs on Opus at high effort, or on another seat at or above the floor
(**The session's seat**, below). The hook refuses a run below it.

| Role | Used by | Default |
|---|---|---|
| `Spec stage (small)` | `ship-issue` I2: research, design, spec and plan of an issue sized `small`, in one light dispatch | `sonnet`, `high` |
| `Spec stage` | `ship-issue` I2: research, design, spec of an issue sized `standard` | `opus`, `high` |
| `Spec stage (design doc)` | `ship-issue` I2: research, spec and plan of an issue sized `standard (design doc)`, in one dispatch | by profile ([profiles.md](profiles.md) **Model defaults**); `thorough`: `opus`, `high` |
| `Spec check` | `ship-issue` I2: the Spec stage's builder-check subagent, and the one that lists the failure cases of a new or changed rule | `sonnet`, `high` |
| `Plan stage` | `ship-issue` I4: the plan, from the spec alone, for an issue sized `standard` | by profile (**Model defaults**; `thorough`'s unless the Spec stage's `Risk paths:` is exactly `none`); `thorough`: `opus`, `high` |
| `Implementer (mechanical)` | `ship-plan` section 2: a task tagged `Tier: mechanical` | `haiku`, `high` |
| `Implementer` | `ship-plan` section 2: a task tagged `Tier: standard`, or untagged | `sonnet`, `high` |
| `Implementer (complex)` | `ship-plan` section 2: a task tagged `Tier: complex` | `opus`, `high` |
| `Escalation` | `ship-plan` section 2: fix rounds 4–5, a stuck implementer | `opus`, `high` |
| `Task review` | `ship-plan` section 2: each task's spec and quality reviewers | `sonnet`, `high` |
| `Final review` | `verify-and-fix` section 4: review round 1's `code-reviewer`, the run's whole-branch review; a small diff's takes `Review round` | by profile ([profiles.md](profiles.md) **Model defaults**; `thorough`'s on a risk diff); `thorough`: `opus`, `xhigh` |
| `Simplify` | `ship-plan` section 2b: the simplify pass over the whole diff | `sonnet`, `high` |
| `Review round` | `verify-and-fix` section 4: every other review agent, every round | by profile (**Model defaults**; `thorough`'s on a risk diff); `thorough`: `opus`, `high` |
| `Wording review` | `verify-and-fix` section 4: `comment-analyzer` and `type-design-analyzer`, every round | `sonnet`, `high` |
| `UI scenarios` | `verify-and-fix` section 3 and `ship-plan` section 6b: the agent that drives the UI scenarios in the browser | `sonnet`, `high` |
| `Research` | `ship-issue`, `ship-plan`, `verify-and-fix`, `groom-backlog`, `create-issue`: an `Explore` agent the session sends to read code or logs; `ship-plan` section 8's log writer | `sonnet`, `medium` |
| `Queue run` | `ship-queue` Q2: each sub-issue's child session | `opus`, `high` |
| `Backlog triage` | `ship-backlog`: the read-only agent that ranks the issues and says which can be taken | `sonnet`, `high` |
| `Backlog run` | `ship-backlog`: each issue's child session | `opus`, `high` |
| `Phase: implement` | Runner: the implement child (plan tasks, in chunks) | `sonnet`, `high` |
| `Phase: verify` | Runner: the verify child | `opus`, `high` |
| `Phase: verify (small)` | Runner: the verify child of an issue whose ship-issue ledger's last `Size:` line is `small` | `sonnet`, `high` |
| `Phase: merge` | Runner: the merge child | `sonnet`, `high` |
| `Phase: close` | Runner: the close child | `sonnet`, `medium` |

The runner's spec and plan children use the `Spec stage` and `Plan stage` rows.
It does not use `Spec stage (small)` or `Spec stage (design doc)`: its spec child always takes `Spec stage`. These are the children's own seats, from the rows and the runner's defaults, never a profile; inside a child, ship-issue dispatches its stages as in a session (the design row and the profile's **Model defaults** included). From implement on, a ship-issue run whose ship-plan ledger names the issue gets a ship-plan child directly (`--session`), without loading ship-issue.
It matches these seven roles case-insensitively, and ignores a row whose model
is not a model name or whose effort is not one of the five below.

**The hook.** While a ship run's ledger is live (changed in the last 6 hours
and not `Phase: done`), or a runner run's `.superpowers/ship-runner/*/state.json`
is (changed in the last 6 hours, `stopped` null, and its lock does not name a dead runner), the plugin's `PreToolUse` hook refuses an Agent
dispatch that passes no `model` or no `effort`, and its message names the
ledger. Pass both from the role's row. It also refuses an Agent dispatch from a
run's main session on a seat below the floor (**The session's seat**). Not checked:
subagents, runner and queue children (their rows set their seat), a session
that watches a runner or watched one that stopped, a session that loaded none of `ship-issue`, `ship-plan` and
`verify-and-fix`, and a run whose newest ledger has `Waiting: handoff …` or
`Waiting: batch …` as its last `Waiting:` or `Resumed:` line, whatever other lines follow (a resumed run appends `Resumed: <date>` before its first step that goes on, and its seat is checked again). A refused run ends its ledgers with `Waiting: seat`, and its
command typed again resumes it.

**The session's seat.** The floor is the lowest effort a run's main session
may have, by model: `opus` and `sonnet` at `high`, `fable` at `medium`;
`haiku` is never allowed. An effort above the floor passes. One or more
`Session` rows replace that floor, one row per allowed model, its effort the
lowest allowed (a row with only a model: that model's default floor; `haiku`: `high`):

```markdown
| Session | opus | high |
| Session | fable | medium |
```

With these rows a session on Sonnet is refused; a row `Session | sonnet | medium`
would allow one below the default floor. A `Session` row whose model names none of
`opus`, `sonnet`, `haiku` and `fable`, or whose effort is not one of the five, is
ignored; with no valid row the default floor holds. A row allows its model's whole
family: a full model ID in it allows every model of that family. A `model` or `effort` the
host does not give is no reason to refuse, nor is a model ID that names none
of the four families; its effort still counts, against `high`. Only a person
edits `Session` rows: a run never adds or changes one, least of all to get
past a refusal. A profile never changes them.

Model: `sonnet`, `opus`, `haiku`, `fable`, or a full model ID. Effort: `low`,
`medium`, `high`, `xhigh` or `max`. A role left out takes its default; a row
with only a model keeps the default effort. A profile moves only the defaults
of rows the config leaves out (profiles.md, **Model defaults**); a row the
config sets is never changed by a profile.

**Task tiers.** Each plan task may carry a `Tier:` line, which picks its
implementer row:

- `mechanical`: the plan gives the exact code or rename, in 1–2 files, with no design choice left (a rename, a file move, a field the plan spells out);
- `standard`: the usual case, several files following patterns that already exist;
- `complex`: concurrency, security or authorization, a data migration, a change across layers, or a judgment call the plan leaves to the implementer.

When in doubt, `standard`. Mechanical tasks save money only when they pass
first time: cheap models often need more turns, and every fix round adds a
review. If they need fix rounds, set `Implementer (mechanical)` to `sonnet`.

```markdown
## Models
| Role | Model | Effort |
|---|---|---|
| Implementer | sonnet | medium |
| Final review | opus | max |
```

### `## Logs`

Where the run logs live: `ship-plan/blockers.md`, `ship-plan/interruptions.md`
and `ship-issue/interruptions.md`. Only a person sets it; a run never writes or
changes it, not when drafting a config either.

| Field | Meaning | Default |
|---|---|---|
| `Location:` | `repo`: under `.claude/`, committed through the lessons PR. `local`: in the local store, edited in place and never committed, so a run opens no lessons PR (for a repo where every PR needs a person's approval) | `repo` |

- **The local store** is `<main checkout>/.superpowers/ship-logs/`, where `<main checkout>` is the parent of `git rev-parse --path-format=absolute --git-common-dir`, so every worktree of the clone shares it. Inside it, the same names: `ship-plan/blockers.md` and so on, and `Used:`, `Removed:`, `Corrected:` and `Missed:` lines name them that way. Not in `.git/`: Claude Code treats it as a protected path, and edits there prompt, or are denied under `dontAsk`. No store, because there is no main checkout to hold one: a bare clone (`git rev-parse --is-bare-repository` in the common dir says `true`), a submodule and a `--separate-git-dir` clone (the common dir is not its parent's `.git` folder). Each of them under `Location: local` reads the tracked logs, writes none, and the report says so.
- **Git does not keep it:** `git clean -fdx` deletes it, a new clone or machine starts empty, and a deleted entry cannot be restored from git history.
- **Switching from `repo`:** in the first run under `local` whose store holds no log, ship-plan's section 0 (or ship-issue's I0, when it runs first; or `verify-and-fix` run on its own, before its first write to the store) copies the tracked logs that exist (`.claude/ship-plan/*.md`, `.claude/ship-issue/interruptions.md`) into it with Read and Write (Write creates the folders), and adds `.superpowers/` to `<git-common-dir>/info/exclude` if missing; the run then works there. No other step copies: while the store holds no log, every other reader reads the tracked copies. The tracked copies are never deleted; the report says they can be removed in a normal PR.
- **A refused write to the store** (a permission prompt nobody answers, a denial) is recorded as a `Lesson:` and named in the report; the run never retries another way. A runner child in a linked worktree gets the store as `--add-dir` under `local` only, its path fixed at the runner's start. It gets none when `.superpowers` or `ship-logs` is a symlink or not a folder, when the store's real path is not the one found at start, or on any file-system error; the progress event `log store not granted: <why>` says why. ship-queue passes it too.
- **Tracked lessons are proposed, not written,** under `local`: an override file (ship-issue's `evidence.md` included) or a config line goes in the report with its exact text and target file, for the user to add in a normal PR ([phase-close.md](phase-close.md), section 8). A procedure compaction would move out of a log stays there until its home holds it.

### `## Never do`

Bullets. Each is added to the "never on its own" list of both skills for this
repo: `ship-plan`'s authorization and `verify-and-fix`'s stop conditions. Default: none.

### `## Allowed`

A closed list of permissions and opt-ins. The skills define the list; a repo can only
switch entries on, one line each. Absent: nothing is switched on, and every run
behaves as today.

| Entry | Meaning |
|---|---|
| `Merge that deploys to: <env>[, <env>]` | Merging is authorized even though base-branch CI then deploys to these non-production environments. A production-like name (below) is not applied, and the report says so. |
| `Rerun a transient deploy failure on: <env>[, <env>]` | When the base-branch run that deploys to these non-production environments fails on runner provisioning or a network error ([red-base.md](red-base.md), step 1), the run waits and reruns the failed jobs once (only as the base branch has this line), and escalates only if the rerun fails too. A billing refusal is escalated at once, never rerun. Needs `Merge that deploys to:` to cover the same environments. A production-like name is not applied. |
| `Sign in on Hosted URL: test users` | On `## UI testing` `Hosted URL:`, the run signs in itself, with the test users that `Sign-in:` names. Without it, the user signs in, as today. |
| `Take the recommended option: reversible design questions` | In its Spec and Plan stages only (never in ship-plan or verify-and-fix, whose questions are asked as ever), a ship-issue run that nobody watches (a child of `ship-backlog`) settles a design question with the option it recommends, when the only reason to ask is that nothing quotable points one way, and a follow-up commit can undo it. Never for access, money, a migration, a new technology, how strong a security check is or anything on ship-plan's "Not authorized" list; [recommended-option.md](../ship-issue/recommended-option.md) has every limit. Each one stands at the top of the PR and in the Done comment. It counts only as the base branch has it. It gives no permission and settles no question that was already asked: **A settled question** and **Asked before the entry was there**, below, are not about it. |

- **A branch's own edit never widens what its run may merge:** before a merge the run takes in what the base branch changed in this file, and compares the base branch's copy with the PR's on the host and the working tree's ([phase-merge.md](phase-merge.md), section 5, step 2). A `## Never do` line and an environment of `Merge deploys to:` count when any of the three copies has them, `## Allowed` only as the base branch has it, `Approvals:` as the strictest of the three. A difference in `## Allowed`, or one that removes or changes `Merge deploys to:` other than by adding an environment, makes the PR a hand merge.
- **Production-like names:** an environment name that contains `prod`, `prd` or `live`, case-insensitive, is never applied in `Merge that deploys to:` or `Rerun a transient deploy failure on:`. The report names it; the line's other names still apply.
- **`## Never do` wins:** when a `## Never do` line forbids what an entry allows, the stricter rule wins: the entry is not applied, and wherever a skill asks whether `## Allowed` has, lacks or covers something, it counts as missing.
- **Coverage:** `Merge that deploys to:` covers every merge the run is already authorized to make in this repo: the code PR, a fix-forward or revert PR (`red-base.md`) and the lessons PR. It never covers rerunning or queueing a run that deploys; the host files' rerun rules stay, and the run hands off instead. The one exception is `Rerun a transient deploy failure on:`, and only for the environments it names.
- **The merge rule:** with `## CI` `Merge deploys to:` present, the run merges only when `Merge that deploys to:` covers it: every environment listed there is named in `Merge that deploys to:` and is applied (not production-like). Otherwise the merge goes into the question batch, with the exact `## Allowed` line that would allow it, to add to `.claude/ship-plan.md` on `<base>` only if `<env>` is not production. For a production-like environment, or where a `## Never do` line forbids the merge, no line allows it: the batch asks the user to merge it by hand and proposes no `## Allowed` line.
- **Only a person edits it.** A run never adds, changes or removes a line here: not on the feature branch, not in the lessons PR, not when drafting a config. Any PR whose diff touches `## Allowed`, or removes or changes `Merge deploys to:` other than by adding an environment (code, fix-forward, revert, docs or lessons PR), is a hand merge: the run never merges it, it stays open, and the report says why.
- **A settled question:** a question whose permission an applied entry gives is never asked, whatever a log entry or an override line says. The entry must give exactly that permission: the same act, at the same place (the environments it names, or `## UI testing` `Hosted URL:`), with the same users (those `Sign-in:` names). It does not settle the rest of the question: a sign-in at a hosted `URL:`, a role with no test user, a merge that another rule holds, or an act that the run was allowed to do and could not (a sign-in refused, a URL not reached, a condition below that stopped it): what the user must then do is still asked. An override line that forbids the act, sets a condition for it (a day, a state, a check first) or adds a step is stricter and stands, and so does one that asks what only another section answers. In doubt, the line stands. To be asked all the same, a person removes the `## Allowed` entry or adds a `## Never do` line.
- **Asked before the entry was there:** a question that was already asked is settled only by an entry of the base branch: `git fetch origin <base>`, then `git show origin/<base>:.claude/ship-plan.md` (no `origin` remote: the checkout's file). No `## Never do` line of either copy may forbid the act and, for a sign-in, `## UI testing` must read the same in both; else the question stays. A command that fails settles nothing, and the report quotes its error, a secret or a login in it as `[redacted]`. In this run that entry then counts as standing in the checkout's `## Allowed`, for what the question asked only, and only while it holds: right before the act (the sign-in, the merge) read the base branch's file again in the same way. The entry gone, one of these conditions no longer met, or a failed command: it counts as missing, the question's `— settled: …` line becomes `— pending` again, and the question is asked again.
- **Visible on every run:** the run lists each switched-on entry in the ledger at pre-flight and in the report's status section.
- **Closed:** a line that is not one of the entries above is named in the report as "unknown `## Allowed` entry: `<line>`" and is not applied. No other section, no override file and no standing answer in `interruptions.md` grants a permission.

## Loosening changes

A config change that loosens what a run checks or may do. These are:

- `Writes allowed: yes`;
- `Approvals:` lowered or `none`;
- `Copilot review: no`;
- a larger `Allowed skips` or new `files:` globs;
- a removed or weakened gate;
- a removed `## Never do` / `## Fix rules` / `## Security extras` line;
- a changed `URL:` / `Sign-in:`, or an added or changed `Hosted URL:`;
- a removed `Merge deploys to:`, or an environment removed from it;
- a changed `Green:` or `Workflow:`;
- a removed `## Risk paths` glob;
- a removed or narrowed `## Risky commands` bullet;
- `Child permission mode: bypassPermissions`;
- a gate `Notes` entry that changes how the gate is judged;
- `## Follow-ups` `Triage: auto`, `Auto-run: on` or a larger `Max runs:`;
- `## Backlog` `Issues from: anyone`, a name added to its `Answers from:`, or a raised or removed `Max issues per day:` or `Max cost per day:`;
- a lower `Profile:` level, a `## Profile` lever row naming a level below `Profile:` (default `balanced`), `Downshift: on` where it was `off`, or a larger `Downshift lines:`.

A run proposes each one in the report with its exact line, and never writes it,
unless the user approved that change in this run's batch: an answer there is
approval for that one change. A lessons PR whose config diff holds a change not
on the "may be written" list below, without that approval, is never merged by
the run. A `## Allowed` or `## Logs` line is never written, approved or not.

A config lesson that adds a fact or makes a check stricter may be written: a new
gate, a `## Never do` or `## Fix rules` line, a `## UI testing` `Notes:`, a
`Merge deploys to:` environment, a `Prerequisites` row, a tighter `Allowed skips`, a `Profile:` level or `## Profile` row that makes the run deeper, `Downshift: off`.
A change that fits both lists is a loosening change. Any other config change is
written only when the user approved it.
