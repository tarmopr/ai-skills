# ai-skills

Claude Code skills by Tarmo Protsin, in two plugins you install separately: `ai-skills` (shipping and handoffs)
and `symbol-rename` (TypeScript and C# renames).

## ai-skills

| Skill | What it does |
| :- | :- |
| `ship-backlog` | Ships the most important issue of the backlog that can be executed with `ship-issue`, again and again, until nothing can be executed; asks in issue comments and takes your answers there. Works on GitHub, GitHub Enterprise or Azure DevOps, with Jira, Linear or GitHub Issues |
| `ship-queue` | Ships every sub-issue of a parent issue with `ship-issue`, one after another; logs what could not finish, moves on, and ends with a summary of what you need to do. Linear or Jira |
| `ship-issue` | Takes an issue or a described problem through design, spec and plan to a merged PR (runs `ship-plan`). Works on GitHub, GitHub Enterprise or Azure DevOps, with Jira, Linear, GitHub Issues or no tracker |
| `ship-plan` | Carries a written implementation plan, unsupervised, to a merged PR on a green base branch. Works on GitHub, GitHub Enterprise or Azure DevOps, with Jira, Linear, GitHub Issues or no tracker |
| `verify-and-fix` | Brings a branch or PR to merge-ready: runs the repo's gates, UI scenarios and review rounds until clean, and answers the PR's review comments, from people and Copilot. Works on GitHub, GitHub Enterprise or Azure DevOps |
| `groom-backlog` | Tidies and organizes a tracker's open issues, the whole backlog or one milestone or topic: closes the ones later work superseded or already did, merges issues on one theme, folds minor ones into comments, puts issues under a parent (a new one when needed), sorts them into milestones as areas to focus on (Jira: epics) and sets missing priorities; shows the table and asks once before it writes (without asking, `--apply` writes the whole table and `--unattended` fills only empty priorities and milestones). Jira, Linear or GitHub Issues |
| `create-issue` | Before an issue is filed, by you or by Claude: looks through the open issues and the ones closed lately, then points to the one that covers it, adds it to one on the same cause, makes it a sub-issue, replaces an outdated issue (closed with a comment and a link) or files a new one with the parent, milestone and priority that fit. Asks before it makes a new parent or milestone or moves another issue, and when it cannot look or your words fit two problems. Jira, Linear or GitHub Issues |
| `handoff` | Writes session state to a handoff file so work can continue in a fresh context |
| `continue-handoff` | Picks up the newest pending handoff in a new session |
| `retro` | Turns the current session's learnings into proposed changes to skills, CLAUDE.md/AGENTS.md, hooks, run logs and memory, and applies the ones you pick |
| `analyze-run` | Reports on a finished ship run from its Claude Code transcripts: wall time, tokens by phase and agent, cache rewrites and ideas, every number from ship-plan's usage script; ends with a draft issue body and changes nothing. Asked about many runs, it counts review rounds, redesigns and questions over the ship ledgers in your home folder, per repo and month or before and after a date |
| `risk-check` | Before a change to running infrastructure, or a delete or close that is hard to undo: shows the measured peak against the new limit, what depends on the thing, the way back, and which claims are only assumed. Never makes the change |

### `ship-backlog`

One session takes the most important issue that can be executed, ships it with `ship-issue` in a headless child, and
starts again. It asks nothing in the session while it runs: what needs you is asked in the issue.

**It merges to the base branch on its own,** under the same rules as `ship-plan` (your gates, `## Allowed`,
`## Never do`), one issue after another, with no limit unless you set one. Start small:

```
/ai-skills:ship-backlog --dry-run    # the ranking, each verdict and what it would ask; writes nothing
/ai-skills:ship-backlog --max 1      # stop after the first merged issue
/ai-skills:ship-backlog --questions --max 5   # writes the specs of up to 5 issues, then one list of the open questions; ships nothing
/ai-skills:ship-backlog [--milestone "<name>"] [--topic "<words>"] [--questions] [--max <n>] [--profile <level>]
```

**`--max` counts merged issues only** (with `--questions`: issues whose spec run ended). So in a loop that ships,
`--max 1` does not mean one issue tried: a run there that ends awaiting review, awaiting a merge or waiting for an
answer does not count and is no failure. Where a merge needs an approval, or deploys somewhere `## Allowed` does not
cover, such a loop with `--max 1` can go through every ready issue and open a PR for each. To bound the issues it tries,
set `Max issues per day: 1` under `## Backlog` (below): one issue in 24 hours, over all starts.

No real loop has been run yet, on any tracker: the script has unit tests and the skill text has paper scenarios. Not
tried live: Jira and GitHub comments, the blocked label, the Azure DevOps commands, and whether the Linear sign-in
lasts in headless children over several days.

- **Whose issues:** unassigned ones and those assigned to you alone, when you or an `Answers from:` account wrote them,
  or on Linear and Jira a member (Linear: no guest or bot; Jira: no customer account or app). Assigning a stranger's
  issue to yourself does not let it in, and no comment does: the summary names it, and you ship it with
  `/ship-issue <KEY>` once you have read it. Until then the loop does not ask, assign or ship there (`groom-backlog`
  may still fill its empty priority and milestone). Where the tracker connector does not name authors, the loop says so and stops.
  `Issues from: anyone` (below) then takes every issue that is unassigned or yours: **whoever can file an issue there
  gets code merged,** so only for a tracker whose every member is trusted with that. Do not set it where the issues
  are public: nothing stops it.
- **What still counts as yours:** the author is checked, and on GitHub also who edited the text or the title: after an
  edit by anyone but you and `Answers from:`, or one whose editor is not known, the issue is left to you. On Linear and
  Jira edits are not checked, so whoever your tracker lets edit your issues can change what gets built. Words of an
  author the loop does not trust are marked with `Holds text from outside: …` when `groom-backlog` merges or folds them
  into another issue, `create-issue` files them, or a run takes them into a new follow-up issue; so is a follow-up that only such a person asks
  for, in a PR comment or on the issue; the loop's own runs put that one into no other issue and the summary names it.
  An edited comment counts as such a person's when the tracker or host does not show that its author made the edit: on
  GitHub that is every edited one, yours too.
  A marked issue is left to you too: read it, then delete that line and comment on the issue, which makes the loop look
  again, or ship it with `/ship-issue <KEY>`. A copied line of an issue's own text is not marked when someone else only
  edited it. `Issues from: anyone` drops these checks.
- **What it takes:** of these, open issues, not in progress or in review, with every blocker done, no open
  sub-issues and no open PR. One that itself names an open decision gets a question instead; one that needs no
  change in the repo is left. An issue it had already started is left too while a PR that is not its own run's is
  open for it, until that PR is merged or closed or you say `go on with it`. By priority, then by how many issues
  wait for it, milestone, readiness and age. An empty
  priority is filled first (`groom-backlog --unattended`; on GitHub this needs `## GitHub Issues` `Priority labels:`,
  without which all rank equal). A priority that is set is never changed. A full groom runs every `Groom every:`
  days. On GitHub and Linear it also fills an empty milestone when one that is there clearly fits, which can change
  the order of issues with the same priority. All else it finds (merges, closes, parents, new milestones, a change
  of a value that is set) is only proposed.
- **What it writes,** besides what `ship-issue` does: assigns the issue to you, comments, fills empty priorities and
  milestones, adds and removes the blocked label, and makes and removes its own worktrees under `.claude/worktrees/`. It never touches
  production or another person's issue, and creates no label or milestone.
- **Questions first:** `--questions` writes the specs of the top issues, one after another, waiting for no answer on
  the way, and ends with one numbered list of the open questions. An issue that itself names an open decision gets its
  spec too, not a question first. Answer in the chat or on the issues, then start `/ship-backlog`: it ships the
  answered issues it can take. Before it builds on such a spec, the run checks whether the issue, or a file the spec
  names on the base branch, changed, and redoes the spec where it did. With `--max <n>` it stops after `n` spec runs,
  a blocked one counted; without, it goes on until no issue is ready or another limit or a fault stops it. An issue
  that ships more than 24 hours after its spec takes a place in `Max issues per day:` again on that day. Building can
  still raise a question that no spec saw.
- **How to answer:** reply on the issue, for example `1A, 2B`, or in your own words; `retry` after you have put a block
  right; `skip it`, and later `go on`. Yours and the `Answers from:` people's answers count. Changing the issue's text
  answers no question that was asked: say it in a comment. A decision by anyone else becomes an option that you confirm.
  On GitHub an edited comment does not count, since others can edit it: write a new one. When a run stops on a question
  (not with `--questions`), it notifies you and reads every 5 minutes for `Answer wait:` minutes (at most 90 in all),
  then goes on with the next issue and takes up your answer after the issue it then works on, or at its next start. A
  question asked before any run starts no wait.
- **Fewer stops, if you want them:** with the line `- Take the recommended option: reversible design questions` under
  `## Allowed` on the base branch, a run of the loop settles a design question of its spec or plan with the option it
  recommends when nothing else speaks against it and a follow-up commit can undo it. Never one about access, money, a
  migration, a new technology, how strong a security check is or anything a run is not authorized to do, and never one that was already asked. The PR
  lists each at its top, and so does the Done comment; to change one, file an issue. Off by default, and only a person
  can add the line. A `--questions` loop asks them all the same.
- **A comment can answer a question but never gives a permission.** A merge `## Allowed` does not cover, keeping
  someone else's commits or loosening the config needs you in a session: the comment gives the command.
- **What it gives away:** someone who may not answer is told only what the issue itself says, and that a decision needs
  your word or that of someone you listed. On a public issue the
  loop's own replies hold nothing of the spec, plan or ledger that the issue does not say already, and nothing of the
  code unless its repo is public too. But `ship-issue` still writes the plan into the issue,
  for a git-ignored plan its full text: where the issues are public and the code is private, do not use it, or expect
  the plan there.
- **When it stops:** nothing left that can be executed, a limit you set, a red base branch, a sign-in, API or model
  error, two failed runs in a row, a usage limit that resets more than 6 hours from now, or your "stop" (after the
  running issue; "stop now" at once). A nearer reset is slept through; a limit with no reset time is retried every
  30 minutes, with no bound, until it passes or you say "stop now". On stopping it sends one notification and prints
  what shipped and what needs you.
- **Where it runs:** the session must stay open; started again, it goes on from the state in
  `.superpowers/ship-backlog/` of this machine. One issue at a time. It does not notice that an issue was closed or
  reassigned, or that someone opened a PR for it, while its run is going. Not available in OpenCode.

Config, all optional, in `.claude/ship-plan.md` ([config-format.md](skills/ship-plan/config-format.md)):

| `## Backlog` field | Meaning | Default |
| :- | :- | :- |
| `Rules:` | Document in the repo with your own rules on priorities, parents and milestones | none |
| `Answers from:` | People besides you whose answers unblock, and whose issues it takes: GitHub logins, or Linear or Jira account ids | none |
| `Issues from:` | Whose issues it takes, and whose `groom-backlog`, `create-issue` and the ship runs put under a parent: `trusted` or `anyone` (above) | `trusted` |
| `Answer wait:` | Minutes to wait for an answer; none when a limit forbids the run that would follow | `30` |
| `Max issues per day:` | Issues started in 24 hours | no limit |
| `Max cost per day:` | USD, the children's reported cost in 24 hours; while a child of those hours told none, or only a part, no run or further child starts | no limit |
| `Max new questions:` | Issues that may get a readiness question in one loop, start to stop | `10` |
| `Groom every:` | Days between full grooms | `7` |
| `Blocked label:` | An existing label for blocked issues | none |

`## Models` rows: `Backlog triage` (`sonnet`, `high`) ranks, `Backlog run` (`opus`, `high`) ships. The children's
permission mode is `## Queue` `Child permission mode:` (default `auto`).

- **On a schedule:** an hourly scheduled task in the Claude desktop app can start `/ship-backlog`: a second loop is
  refused, and a start with nothing new after "nothing can be executed" ends quietly. A start that fails (a sign-in, a
  config error, a lock left behind), and a stop at a limit or a fault before anything was done, notify you at most
  once a day per reason. The app must be open and the
  computer awake.
- **Phone notifications** need Remote Control and the push setting in `/config`.

## symbol-rename

| Skill | What it does |
| :- | :- |
| `ts-rename` | Renames a TypeScript symbol and every reference across all tsconfig projects with the TypeScript language service in one call, renames its file and import paths, and lists the mentions the compiler can't resolve with one command that fixes them. Uses the repo's own `typescript` |
| `csharp-rename` | Renames a C# symbol and every reference across a .NET solution with Roslyn in one call. Needs the .NET 10 SDK |

Until `ai-skills` 0.19.0 these two skills came with `ai-skills`. Updating `ai-skills` removes them; install
`symbol-rename` to keep them.

## Install

```bash
claude plugin marketplace add tarmopr/ai-skills
claude plugin install ai-skills@tarmopr       # shipping and handoffs
claude plugin install symbol-rename@tarmopr   # TypeScript and C# renames
```

From a clone of this repo, `./scripts/install-plugin.sh ai-skills symbol-rename` does the same, skipping whatever is
already done; with no arguments it installs `ai-skills` only.

Skills are then available as `/ai-skills:ship-plan`, `/ai-skills:verify-and-fix`, `/symbol-rename:ts-rename` and so on. Get updates with
`claude plugin marketplace update tarmopr`.

## OpenCode

OpenCode V2 (2.0.4 or later) loads this repo as one plugin. It registers the `ai-skills` skills (not `symbol-rename`)
and ports three of the six Claude Code hooks (not the three on `Bash`, so there is no reminder before a risky command or a new issue). Add it to `~/.config/opencode/opencode.jsonc`:

```jsonc
{ "plugins": ["ai-skills@git+https://github.com/tarmopr/ai-skills.git#main"] }
```

A branch after `#` is checked on start-up and every 24 hours, and a newer commit is installed and reloaded; without
it the plugin stays on the commit it first installed. From a clone, `"plugins": ["/path/to/ai-skills"]` loads the
checkout, which updates on `git pull`. Skills are loaded by id (`@ship-plan`, `@handoff`), not as `/ai-skills:…` commands.

| Claude Code | OpenCode |
| :- | :- |
| the skills | the same files; a note at the top of each maps `AskUserQuestion`, `Skill`, `Agent` and the rest to OpenCode's tools |
| `SessionStart`: pending handoffs | added to the system text of a fresh top-level session |
| `SessionStart`: missing tools report | the same, once per install or update; checks `gh`, `az`, `jq`, the `superpowers` plugin and the Claude Code `pr-review-toolkit` plugin |
| `PreToolUse` on `Agent` | refuses a `subagent` call without `model` while a ship run is live; `provider/model#variant` carries the effort. The session's own model is not checked |
| `pr-review-toolkit` agents and `/pr-review-toolkit:review-pr` | the same names, read from your Claude Code install when OpenCode starts (see below) |

**pr-review-toolkit.** The ship skills dispatch Anthropic's `pr-review-toolkit` agents by name. In OpenCode the plugin
reads the Claude Code plugin's `agents/` and `commands/` from `~/.claude/plugins` (or `$CLAUDE_CONFIG_DIR`) at start-up
and registers `pr-review-toolkit:<name>` subagents and the `/pr-review-toolkit:review-pr` command. Nothing is copied
into this repo, so `claude plugin update pr-review-toolkit@claude-plugins-official` plus an OpenCode restart is the
whole update. Without the Claude Code plugin the agents are absent and the first-session report says so; the skills then
fall back to `general`. The toolkit's `model` and `color` fields are dropped (a subagent takes the caller's model), and
each agent's description is cut to about 300 characters, since all descriptions ride along on every request.

Not available in OpenCode: `ship-backlog`, `ship-queue` and runner mode (`--runner`), which start `claude -p` children. OpenCode V1 is
not supported. Handoffs are shared with Claude Code (`~/.claude/handoffs/`).

Do not list both a git install and a local path of this repo in `plugins`: they share the id `ai-skills` and only one
takes effect (in a test it was the git copy).

## Requirements

Always: `git` and `node`. The ship skills need git 2.36 or newer to go on after someone else pushed to a PR's branch. The ship skills (ship-backlog, ship-issue, ship-plan, ship-queue, verify-and-fix) also use:

| Tool or plugin | What for |
|---|---|
| `gh` | GitHub repos and the GitHub Issues tracker |
| `az` and its `azure-devops` extension | Azure DevOps repos only |
| `jq` | ship-queue, and ship-issue with GitHub Issues |
| `claude` CLI | runner mode, ship-queue and ship-backlog |
| `superpowers` plugin | ship-issue and ship-plan (brainstorming, plans, debugging) |
| `pr-review-toolkit` plugin | review agents in ship-plan and verify-and-fix |
| Linear, Atlassian or Slack connector | only when the repo's `.claude/ship-plan.md` names that tracker or notifier |

On Windows, Claude Code must run hooks and commands in Git Bash.

On the first session after an install or update, `ai-skills` checks the tools and plugins above (not the connectors)
and lists any that are missing, with the command that installs each. It reports only; it never installs anything.
Each missing item is reported once: a later update reports only what has gone missing since. To see the full list
again, delete `deps-checked` and `deps-missing.json` in `~/.claude/plugins/data/ai-skills-tarmopr/` and start a new
session. The `symbol-rename` skills list their own requirements.

**Start a run with a small context.** Every request of a run reads again what its session started with: the tools of each connector, the skills and agents of each plugin, the `CLAUDE.md` files. Measured runs started with 52,000 to 100,000 tokens. Start in a fresh session, look at `/context`, and turn off the connectors (`/mcp`) and plugins (`/plugin`) that this repo's work does not need. The table above lists what the ship skills use; a repo whose `.claude/ship-plan.md` has `## UI testing` also needs the browser tools.

## Switching a repo to GitHub Issues

Update the plugin first (`claude plugin marketplace update tarmopr`, then `/reload-plugins`). Then set
`- Tracker: github` under `## Repo` in the repo's `.claude/ship-plan.md`. The next run drafts a
`## GitHub Issues` section with the defaults (`in-progress` and `in-review` labels) if the config has none.
Status is shown with labels, progress with issue comments, and the run closes the issue itself once
`Done means:` is met and no acceptance criterion is open; it never writes a closing keyword such as `Fixes #<n>`.

## Repo-specific instructions

The shared skills name no repo. A repo adds its own instructions in override files at
`.claude/ship-plan/<skill>/<file>.md` (for example `.claude/ship-plan/verify-and-fix/ui-testing.md`):
whenever a skill reads one of its own files, it reads the repo's file of the same name next. An override may
add steps or make a rule stricter, never widen what a run may do. Nor can it make a run ask for a permission that
`## Allowed` already gives. The config's `## Allowed` section is a closed list, edited only by a person, of the few
permissions and opt-ins a repo can switch on, such as a merge that deploys to a staging environment. `## Logs` `Location: local`
keeps the run logs uncommitted in `.superpowers/ship-logs/` of the main checkout, so a run opens no lessons PR (for a
repo where every PR needs a person's approval). See [config-format.md](skills/ship-plan/config-format.md).

## Models, review size and the dispatch hook

Each subagent role runs at the model and effort of its row in the config's `## Models` (defaults in
`skills/ship-plan/config-format.md`). `ship-issue` sizes each issue: a `small` one (one module, a clear
reproduction or a spelled-out change such as configuration, nothing touching access, money, migrations or a
public contract) gets a light spec and its plan in one `Spec stage (small)` dispatch, the rest a full spec on
`Spec stage` and a separate `Plan stage`. Pass `--small` (`/ai-skills:ship-issue PROJ-123 --small`) to size an issue `small` yourself; the run still resizes it for access, money, migrations or what a follow-up commit cannot undo. To skip spec and plan entirely, run `ship-plan` with the issue key when its description already spells out the change. `verify-and-fix` sends a small diff (at most 200 changed lines,
no risk: `## Risk paths`, fan-out or a built-in risk class) to one code reviewer plus the security review, and later rounds review only the
fixes. `ship-queue` runs each sub-issue in a fresh `claude -p` child session (`## Queue`, `Queue run` row) and
logs each one's cost. While a ship run is live in the session's own checkout, the plugin's `PreToolUse` hook
refuses any Agent dispatch that passes no `model` or no `effort`. It also refuses every dispatch from the run's main session while its seat is below a floor (Opus or Sonnet at `high`, Fable at `medium`; never Haiku; a higher effort passes): switch with `/model` and `/effort`, then type the run's command again. `Session` rows in the config's `## Models` replace that floor, one row per allowed model with its lowest effort. Subagents, and runner, queue and backlog children, keep their own rows' seats. A run in another worktree does not count.

## The reminder before a risky command

In every Claude Code session a `PreToolUse` hook asks before the usual Azure `az` commands that delete, purge, scale or
resize something, or update its size (`--sku`, `--tier`, `--max-replicas` and the like), and names the `risk-check`
skill. Say no and ask for the check, or say yes and the command runs. In a headless run, where nobody can answer, the
command is refused. A read, a call with `--help`, `--what-if` or `--dry-run`, and a commit message that only quotes a
command pass. Not tried: a session with `bypassPermissions`, which skips most prompts. List other commands (`kubectl delete`, `terraform destroy`) under `## Risky commands` in
`.claude/ship-plan.md`.

It is a reminder, not a security boundary: the same change can go through a script, a shell variable, `--set`, PowerShell, a
connector or the cloud's own page, and the hook does not see it.

## The reminder before a new issue

In a repo whose `.claude/ship-plan.md` names a tracker, a `PreToolUse` hook refuses the first new issue of each session
once (`gh issue create`, or the Jira, Linear or GitHub connector's create tool) and names the `create-issue` skill. The same call
passes the second time, and so does every later one. It says nothing during a ship run, nor once the session has
loaded `create-issue`, `groom-backlog`, `ship-issue` or `ship-plan`, which look first by themselves. A script, `gh api` or another
CLI gets through.

## Ship runner (opt-in)

Set `## Runner` `Mode: runner` in `.claude/ship-plan.md`, or pass `--runner`, and a dependency-free Node script
(`skills/ship-plan/scripts/runner.mjs`) runs each phase (spec, plan, implement in chunks, verify, merge, close) as a
short headless `claude -p` child. The session you started only relays progress and questions, so it works with
Remote Control on a phone. A question parks only that sub-issue and the queue goes on. A queue runs every
ready sub-issue's spec before it builds any, then builds in queue order, so the questions come in one round (a
sub-issue that depends on another waits for it, spec included), and a network error is retried
(after 1, 5 and 15 minutes) before it stops the run. When a child changes a file
later children load (settings, hooks, agents, `CLAUDE.md`, …), you get a warning on the phone (the watching session
pushes it) and in the runner's summary; it does not stop the run. The default is
`Mode: session`, the single-session path.

## Maintaining (author workflow)

This repo is the source of truth. Every machine, the author's included, uses the skills through the
marketplace plugin (see Install), not through symlinks in `~/.claude/skills/`. Edit the skills here only:
the installed copy under `~/.claude/plugins/cache/` is replaced on every update.

- **New machine:** run the Install commands for the plugins you want, or `./scripts/install-plugin.sh <plugin …>` from a clone.
  Cloning the repo is only needed to edit it.
- **New skill:** create `skills/<name>/SKILL.md` in this repo, or `plugins/symbol-rename/skills/<name>/SKILL.md`
  for a rename skill. Never add a copy or a symlink to
  `~/.claude/skills/`: with the plugin installed, every skill would load twice.
- **Publish a change:** commit on a branch, open a PR, and bump `version` in the changed plugin's manifest
  (`.claude-plugin/plugin.json`, or `plugins/symbol-rename/.claude-plugin/plugin.json`) so installed copies get the update. Add its `## <version>` section to the plugin's `CHANGELOG.md` ([docs/releases.md](docs/releases.md)). Once it is merged, run
  `./scripts/update-plugin.sh` (marketplace update, then plugin update), then `/reload-plugins` in each running
  Claude Code session (new sessions load it on their own).
- **Check before pushing:** `claude plugin validate .` and `claude plugin validate plugins/symbol-rename`
