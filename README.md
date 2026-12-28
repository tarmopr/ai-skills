# ai-skills

Claude Code skills by Tarmo Protsin, in two plugins you install separately: `ai-skills` (shipping and handoffs)
and `symbol-rename` (TypeScript and C# renames).

## ai-skills

| Skill | What it does |
| :- | :- |
| `ship-queue` | Ships every sub-issue of a parent issue with `ship-issue`, one after another; logs what could not finish, moves on, and ends with a summary of what you need to do. Linear or Jira |
| `ship-issue` | Takes an issue or a described problem through design, spec and plan to a merged PR (runs `ship-plan`). Works on GitHub, GitHub Enterprise or Azure DevOps, with Jira, Linear, GitHub Issues or no tracker |
| `ship-plan` | Carries a written implementation plan, unsupervised, to a merged PR on a green base branch. Works on GitHub, GitHub Enterprise or Azure DevOps, with Jira, Linear, GitHub Issues or no tracker |
| `verify-and-fix` | Brings a branch or PR to merge-ready: runs the repo's gates, UI scenarios and review rounds until clean, and answers the PR's review comments, from people and Copilot. Works on GitHub, GitHub Enterprise or Azure DevOps |
| `groom-backlog` | Tidies a tracker's open issues once, the whole backlog or one milestone or topic: merges issues on one theme, closes the ones later work superseded or already did, folds minor ones into comments, sets missing priorities and proposes a change of a clearly wrong one; shows the table and asks once before it writes (without asking, `--apply` writes the whole table and `--unattended` only empty priorities). Jira, Linear or GitHub Issues |
| `handoff` | Writes session state to a handoff file so work can continue in a fresh context |
| `continue-handoff` | Picks up the newest pending handoff in a new session |
| `retro` | Turns the current session's learnings into proposed changes to skills, CLAUDE.md/AGENTS.md, hooks, run logs and memory, and applies the ones you pick |
| `analyze-run` | Reports on a finished ship run from its Claude Code transcripts: wall time, tokens by phase and agent, cache rewrites and ideas, every number from ship-plan's usage script; ends with a draft issue body and changes nothing |

### Planned: `ship-backlog`

Not available yet; the work is tracked in [#193](https://github.com/tarmopr/ai-skills/issues/193). It will keep taking the
most important issue of the backlog that can be executed, ship it with `ship-issue`, and start again until every issue
left is blocked or none is left.

- **What it takes:** issues that are unassigned or yours, by priority and then by readiness; `--milestone` or `--topic` narrows the backlog.
- **When an issue needs you:** it asks in an issue comment and takes your answer from the comments. If a run is blocked midway, it writes a handoff, notifies you, waits 30 minutes, then goes on with the next issue and resumes the blocked one once you have answered.
- **Limits:** none unless you set one. `--dry-run` shows the ranking and changes nothing.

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
and ports three of the four Claude Code hooks (not the `Bash` guard). Add it to `~/.config/opencode/opencode.jsonc`:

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

Not available in OpenCode: `ship-queue` and runner mode (`--runner`), which start `claude -p` children. OpenCode V1 is
not supported. Handoffs are shared with Claude Code (`~/.claude/handoffs/`).

Do not list both a git install and a local path of this repo in `plugins`: they share the id `ai-skills` and only one
takes effect (in a test it was the git copy).

## Requirements

Always: `git` and `node`. The ship skills need git 2.36 or newer to go on after someone else pushed to a PR's branch. The ship skills (ship-issue, ship-plan, ship-queue, verify-and-fix) also use:

| Tool or plugin | What for |
|---|---|
| `gh` | GitHub repos and the GitHub Issues tracker |
| `az` and its `azure-devops` extension | Azure DevOps repos only |
| `jq` | ship-queue, and ship-issue with GitHub Issues |
| `claude` CLI | runner mode |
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
add steps or make a rule stricter, never widen what a run may do. The config's `## Allowed` section is a closed
list, edited only by a person, of the few permissions a repo can switch on, such as a merge that deploys to a
staging environment. `## Logs` `Location: local` keeps the run logs uncommitted in `.superpowers/ship-logs/`
of the main checkout, so a run opens no lessons PR (for a repo where every PR needs a person's approval).
See [config-format.md](skills/ship-plan/config-format.md).

## Models, review size and the dispatch hook

Each subagent role runs at the model and effort of its row in the config's `## Models` (defaults in
`skills/ship-plan/config-format.md`). `ship-issue` sizes each issue: a `small` one (one module, a clear
reproduction or a spelled-out change such as configuration, nothing touching access, money, migrations or a
public contract) gets a light spec and its plan in one `Spec stage (small)` dispatch, the rest a full spec on
`Spec stage` and a separate `Plan stage`. Pass `--small` (`/ai-skills:ship-issue PROJ-123 --small`) to size an issue `small` yourself; the run still resizes it for access, money, migrations or what a follow-up commit cannot undo. To skip spec and plan entirely, run `ship-plan` with the issue key when its description already spells out the change. `verify-and-fix` sends a small diff (at most 200 changed lines,
no risk: `## Risk paths`, fan-out or a built-in risk class) to one code reviewer plus the security review, and later rounds review only the
fixes. `ship-queue` runs each sub-issue in a fresh `claude -p` child session (`## Queue`, `Queue run` row) and
logs each one's cost. While a ship run is live in the session's own checkout, the plugin's `PreToolUse` hook
refuses any Agent dispatch that passes no `model` or no `effort`. It also refuses every dispatch from the run's main session while its seat is below a floor (Opus or Sonnet at `high`, Fable at `medium`; never Haiku; a higher effort passes): switch with `/model` and `/effort`, then type the run's command again. `Session` rows in the config's `## Models` replace that floor, one row per allowed model with its lowest effort. Subagents, runner and queue children keep their own rows' seats. A run in another worktree does not count.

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
