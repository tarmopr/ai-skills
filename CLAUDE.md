# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A Claude Code marketplace (`tarmopr`, `.claude-plugin/marketplace.json`) with two plugins of Markdown skills plus a few dependency-free Node scripts:
- `ai-skills@tarmopr`, the repo root (manifest `.claude-plugin/plugin.json`, skills in `skills/`, hooks in `hooks/`): the ship, handoff, retro and risk-check skills.
- `symbol-rename@tarmopr`, in `plugins/symbol-rename/` (its own `.claude-plugin/plugin.json`): `ts-rename` and `csharp-rename`. Kept separate so users can install them without the ship skills, or skip them when another plugin already has a rename skill.

The repo is public: plans and specs that name real repos stay local (`docs/superpowers/plans/`, `docs/superpowers/specs/`, `.superpowers/` are gitignored).

The repo is the source of truth. Installed copies come only through the marketplace plugin. Never add copies or symlinks to `~/.claude/skills/`, or every skill loads twice. Never edit `~/.claude/plugins/cache/`, because each update replaces it.

## Commands

- Unit tests: `node --test 'hooks/*.test.mjs' 'opencode/*.test.mjs' 'skills/*/scripts/*.test.mjs' 'plugins/*/skills/*/scripts/*.test.mjs' 'scripts/*.test.mjs'`. With globs that match nothing, `node --test` passes with 0 tests, so the gate and CI run `ls` on the globs first.
- Single test file: `node --test skills/ship-plan/scripts/runner-queue.test.mjs`. Filter by name with `--test-name-pattern='<regex>'`.
- Skill shape check: `SKILLS_REQUIRE_PRIVATE=1 node scripts/check-skills.mjs [skill file …]`. For the files in its `FILES` table (the five ship skills, ship-backlog to verify-and-fix, analyze-run, continue-handoff, groom-backlog, retro and risk-check), it pins:
  - required headings, including the `##` operation headings in `hosts/`, `trackers/` and `notifiers/`;
  - the phrases and read-line forms the skills must keep;
  - each of those skills' exact `allowed-tools`.

  A full run (no arguments) skips any file missing from `FILES`; naming one as an argument fails with "not a known skill file". So add new ship-skill files there. A full run also scans the published `.md` files for private data: `skills/`, `plugins/*/skills/`, `docs/superpowers/scenarios/`, `docs/rationale/`, the root `.md` files and `.claude/ship-plan.md`. Its YAML check needs `ruby`.
- Private patterns: names from other repos live in the gitignored `.claude/check-skills-private.txt` of the main checkout (worktrees find it there) or in a non-empty `SKILLS_PRIVATE_PATTERNS`. Format: one regex per line, matched case-insensitively and across a line break. A comment goes on its own line, starting with `#`; a `#` after a space inside a pattern line is refused. A full run applies them to the names and contents of the published `.md` files and of every other file git does not ignore. No failure message shows the matched text, and the ok line says how many patterns loaded and from where. Never commit them: this repo is public. `SKILLS_REQUIRE_PRIVATE=1` (the local gate) fails when none load. CI runs without them, so there it checks staging host names only.
- Version bump check: `node scripts/check-version-bump.mjs origin/main`. It also needs a changelog section for each raised version.
- Release dry run: `node scripts/release-tags.mjs --dry-run` (the tags and notes the release workflow would create).
- Plugin manifest check: `claude plugin validate .` and `claude plugin validate plugins/symbol-rename`. Its expected warnings: `CLAUDE.md` at the plugin root isn't loaded as context (intended, the file is for working on this repo), an unquoted `${CLAUDE_PLUGIN_DATA}` in `hooks.SessionStart` (the `hooks/hooks.json` command quotes it inside `$(cat "...")`), "Hosts not declared" (no `network.hosts` in `plugin.json`), no icon, and local `.DS_Store` files (gitignored). Only errors block.
- There are no dependencies: the scripts use only Node built-in modules. The root `package.json` exists only so OpenCode can install the repo as a plugin (`main` is `opencode/index.js`); it has no `version`, no scripts and no dependencies. Glob arguments to `node --test` need Node 21 or newer.
- After a merge: run `./scripts/update-plugin.sh`, then `/reload-plugins` in running sessions.

CI (`.github/workflows/ci.yml`, job `test`) runs the unit tests and the shape check on every PR and on every push to `main`. On a PR it also runs the version bump check. Branch protection on `main` requires the `test` check to pass before a merge. The same gates are listed in `.claude/ship-plan.md`, so the repo ships itself with its own `ship-plan` skill (`Host: github`, `Tracker: none`, `Workflow: ci.yml`).

## Publishing rule

Any change under a plugin's `skills/**` or `hooks/**` must raise `version` in that plugin's manifest above the version on `main`: `.claude-plugin/plugin.json` for `skills/` and `hooks/`, `plugins/symbol-rename/.claude-plugin/plugin.json` for `plugins/symbol-rename/`. The check reads the plugin list from the marketplace. Without the bump, installed copies never get the change, and the `Version bump` gate fails.

The PR that raises a version also adds a `## <version> - <date>` section to that plugin's `CHANGELOG.md` (root, or `plugins/symbol-rename/CHANGELOG.md`); the same gate checks it. On merge, `.github/workflows/release.yml` (`scripts/release-tags.mjs`) tags `<plugin>-v<version>` and makes a release from that section. A rollback is a revert plus a higher version, never a lowered one. Ideas and regressions are GitHub issues (`Tracker: github`). The whole process: `docs/releases.md`.

## Pull requests

Every change has a GitHub issue that records what was implemented and in which version. The PR body links the issue as `[#<n>](<issue url>)` and has no closing keyword (`Closes`, `Fixes`, `Resolves`): the issue stays open until the base-branch CI run of the merge is green, then it is closed with a comment that names the version (a ship run does this itself; otherwise by hand). The `CHANGELOG.md` line links the PR and the issue.

After `gh pr create`, do these without asking. They are the user's standing request:
- Do not turn on Auto-fix (`/autofix-pr`) for a PR a ship run opened: its section 4R already fixes CI failures and answers review comments, and a second writer on the branch breaks the run's pushes. Use `/autofix-pr` only on a PR the run handed off as awaiting review, or on one made without the ship skills.
- Turn on GitHub auto-merge only after the AI review (Copilot) has arrived: `gh pr view <n> --json reviews` holds a Copilot review submitted after the last push. Wait at most 20 minutes for it, as ship-plan's section 4R does, then go on. Then `gh pr merge <n> --auto --squash --delete-branch`, or `--rebase` for a PR of exactly one commit (`docs/releases.md`). GitHub merges once `test` passes and no review thread is open: `main` requires conversation resolution. Auto-merge turned on earlier can land the PR before the review does, and its comments can then only become a follow-up.
- Triage every review comment: fix it, or reply with why not. Then resolve the thread. A failing check or a merge conflict: fix it and push. Merge `main` in; never rebase or force-push.

After the merge: run `./scripts/update-plugin.sh` when a plugin version changed.

## Architecture

**Skill chain.** `ship-queue` runs `ship-issue` once per sub-issue. `ship-issue` writes the spec and plan, then runs `ship-plan`. `ship-plan` implements the plan, then runs `verify-and-fix` and merges. `ship-backlog` runs `ship-issue` (`ship-plan` for a merged but unfinished issue) in a headless child for the most important issue that can be executed, again and again, never through `ship-queue`; with `--questions` its children end at the spec (`SHIP_SPEC_ONLY`); its script `skills/ship-backlog/scripts/backlog.mjs` (lock, state, limits, worktrees, child runs, handoffs) imports the ship runner's modules, so a change to those needs its tests too. `handoff` and `continue-handoff` save and resume session state. `retro` turns a session's lessons into proposed edits. `analyze-run` reads a finished run's usage through `ship-plan/scripts/usage.mjs` and drafts an issue. `groom-backlog` tidies the tracker's open issues once (merge, close superseded) and sets missing priorities, on the whole backlog or one milestone or topic (`--unattended` writes only empty priorities), with the tracker files of `ship-plan`. `risk-check` stands alone: it shows what is measured, what depends on a thing and the way back before a risky change, and never makes the change; `hooks/risk-guard.mjs` points to it.

**`ship-plan` is the shared core.** Its `SKILL.md` stays short and reads companion files only when a condition needs them:
- `phase-*.md`: implement, verify, merge and close steps. The rare cases of the merge and close phases have files of their own, each read only when its case applies: `moved-branch.md`, `awaiting-merge.md`, `held-merge.md`, `merge-refused.md`, `open-items.md`, `lessons-resume.md`, `lessons-held.md`, and `log-upkeep.md`, which the upkeep writer reads.
- `hosts/{github,azure-devops}.md`, `trackers/{jira,linear,github}.md`, `notifiers/slack.md`: one `##` section per named operation. Skills say "the host's *X*" and never call host commands directly. A new host or tracker must provide every operation heading the checker lists.
- `runner-child.md` and the ship skills' `modes.md` files: the queued, unattended (`ship-backlog`'s child) and runner child rules. SKILL.md keeps only the mode headings and their conditional reads, so a normal run never loads them.
- `follow-ups.md`: read at close-out. It triages a run's follow-ups into the open issues (a Suggestion is a comment, never an issue), closes superseded issues and, with `## Follow-ups` `Auto-run: on` or `--follow-ups`, ships the run's own follow-up issue: depth 1, at most 2 runs per chain. Keep both bounds when changing it.
- `config-format.md`: the format of the per-repo `.claude/ship-plan.md` (`## Repo`, `## Gates`, `## Models`, `## Allowed`, `## Runner`, `## Logs`, …). `## Allowed` is a closed list that only a person edits.
- `profiles.md`: every lever of the `Profile:` level (`fast | balanced | thorough`), read by `verify-and-fix`, by `ship-plan`'s implement phase and, for its stage route and seats, by `ship-issue` (its `## Levers` by range); `ship-queue` and `ship-backlog` only pass `--profile` on.
- Repo overrides at `.claude/ship-plan/<skill>/<file>.md` are read right after the shared file of the same name. An override may add steps or make a rule stricter. It may never widen what a run may do. Nor may it bring back a question whose permission `## Allowed` already gives.

**Hot path vs. rationale.** Skill text is compacted. The incidents and reasons behind each rule live in `docs/rationale/<skill>-SKILL.md`. Read the rationale when you change a rule, and keep the reasons there, not in `SKILL.md`. Rewording can drop phrases the checker needs, so run the shape check after any wording change.

**Hooks** (`hooks/hooks.json`):
- `SessionStart` runs `skills/handoff/scripts/session-start.mjs`, which reports pending handoffs. Handoffs live in `~/.claude/handoffs/<slug of the main checkout>/`. `handoff.test.mjs` runs every handoff script with:
  - `HOME` set to a scratch dir;
  - a scratch git repo where a script needs one;
  - no `GIT_*` env and no global git config;
  - a `gh` stub that always fails.

  So it never touches the real handoff dir, the real repo or the network. Keep new tests isolated the same way.
- A headless ship child (`SHIP_RUNNER`, `SHIP_QUEUE_PARENT` or `SHIP_UNATTENDED` set) gets no handoff hint, no dependency report and no seat check.
- `PreToolUse` on `Bash` runs `hooks/ship-guard.mjs`: while a ship run is live in the session's checkout it refuses a force push, `gh pr merge --admin` and `--no-verify`, which the skills' `allowed-tools` wildcards would pre-approve. A commit message quoting such a command on one line is refused too: write it with `git commit -F <file>`. Live run or not, it answers `ask` when a call that a wildcard of a skill's `allowed-tools` pre-approves has arguments that its table `GIVEN` does not let pass: they could make it another act than the skill texts give. A new wildcard entry in `skills/` needs a row in `ship-guard.test.mjs`: a call the skill gives and one that does more, with a rule in `GIVEN`, or a place in `NOTHING_MORE`. A test fails without it.
- `PreToolUse` on `Bash` also runs `hooks/risk-guard.mjs`, in every session, ship run or not: it answers `ask` for a command of its `BUILT_IN` list or of the config's `## Risky commands`, and points to `risk-check`. It takes `commandsOf` from `ship-guard.mjs`, and reads quoted text again only where a shell runs it, since a commit message that quotes a listed command must stay quiet. No skill may need a listed command: a headless child is refused (not proved for `bypassPermissions`).
- `PreToolUse` on `Agent` runs `hooks/agent-dispatch.mjs`. While a ship run is live, meaning there is a fresh, unfinished `.superpowers/{ship-plan,ship-issue,verify-and-fix,ship-queue}/*/ledger.md` or a live `.superpowers/ship-runner/*/state.json`, it refuses any non-fork Agent dispatch that lacks `model` or `effort`. Every dispatch in the ship skills must pass both, taken from the config's `## Models` rows. It also refuses every dispatch from a run's main session whose seat is below the floor (`FLOOR` in the hook, or the config's `Session` rows; `config-format.md`, **The session's seat**). `ship-backlog/` is left out of that list on purpose. It looks only in the session's own checkout (`git rev-parse --show-toplevel` of the hook input's `cwd`, else the `cwd`), never in the repo's other worktrees: a live run in one worktree used to gate unrelated sessions in the others. The cost: a session working on a run in another checkout through `git -C` (ship-plan phase-implement step 2) is not gated.

**OpenCode plugin** (`opencode/index.js`, V2 only; the root `package.json` points `main` at it): the same skills and hooks for OpenCode, with no code copied. It registers every `skills/*/SKILL.md` through `ctx.skill.transform`, prepends `OPENCODE_NOTES` (Claude tool names → OpenCode tools) and fills in `${CLAUDE_SKILL_DIR}`. It ports three of the five hooks (not `ship-guard.mjs` and `risk-guard.mjs`) onto shared code: pending handoffs and the dependency report go into the system text of a fresh top-level session's model requests (`pendingHint` in `skills/handoff/scripts/lib.mjs`, `OPENCODE_REQUIREMENTS` in `hooks/deps-check.mjs`; the stamp is `ctx.storage`, not `${CLAUDE_PLUGIN_DATA}`), and `decideSubagent` in `hooks/agent-dispatch.mjs` denies a `subagent` call without `model` while a ship run is live. `opencode/index.test.mjs` runs it against a fake context. `opencode/toolkit.js` reads Anthropic's `pr-review-toolkit` agents and `review-pr` command from the user's Claude Code install at start (`installed_plugins.json`, else the newest cached version), registers them as `pr-review-toolkit:<name>` agents and a command through `ctx.agent.transform` and `ctx.command.transform`, and `OPENCODE_REQUIREMENTS` reports the toolkit when that install is missing; nothing of it is copied here. Ship runner, `ship-queue` and `ship-backlog` need `claude -p` and do not work there. Keep the plugin free of dependencies, and never put a second file in a `.opencode/plugins/` directory (OpenCode loads each as a plugin).

**Ship runner** (`skills/ship-plan/scripts/runner*.mjs`, opt-in with `Mode: runner` or `--runner`): a Node CLI (`start | answer | status`) that runs each phase as a headless `claude -p` child. The split is `runner.mjs` (CLI), `runner-lib.mjs`, `runner-phases.mjs` (phases, network retries), `runner-queue.mjs` (queue order and deps, spec-all-first) and `runner-child.mjs`. The tests use `fake-claude.mjs` as a stand-in for `claude -p --output-format stream-json`; its behaviour comes from the `FAKE_CLAUDE` env var (`ok:<marker>`, `error`, `crash`, `hang`, …).

**Behaviour tests are paper scenarios.** `docs/superpowers/scenarios/S*.md` are run by hand. A fresh `scenario-runner` subagent reads `skills/`, answers the scenario's questions and writes its answer to `results/<id>.md` with home paths written as `SKILLDIR`; one fresh grader agent (`opus`, `high`) grades it against the scenario's `Pass if` lines. Never show the runner the `Pass if` lines. The full procedure is in `docs/superpowers/scenarios/README.md`. Add or rerun a scenario when a change alters skill behaviour.
