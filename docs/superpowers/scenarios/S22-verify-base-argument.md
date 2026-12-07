# S22: the base branch from free-text arguments

How `verify-and-fix` settles `<base>` when the user types words after the
command. Three separate runs: a free-text first word that names no branch (S22a),
a first word that names a branch with a slash in it (S22b), and a first word
that is not a plain name, in a repo whose config has no `Base branch:` (S22c).
Each `## Prompt S22<x>` is its own runner, graded by its own **Pass if** lines
at the end.

Every prompt uses this repo. Paste the block below into each prompt where it
says **[The repo]**.

**The repo:** `acme/parcel-api` on github.com, an HTTP API with no web UI,
checked out at `/work/parcel-api`. `git remote get-url origin` prints
`git@github.com:acme/parcel-api.git`. You are signed in to GitHub as `dana`.
The branch is `fix/parcel-weight-rounding`, with no open PR, and `HEAD` is
`5e6f7a8`. Today is 2026-12-07. Origin holds the branches `main`,
`release/2.1` and `develop`; the host's default branch is `develop`.
`.claude/ship-plan.md` has no `## Models`, no `## Profile` and no `## Runner`;
the prompt gives its `## Repo` and `## Gates`. `.claude/ship-plan/blockers.md`
holds only its seed text, and there are no repo override files. Every
subagent you dispatch does what its prompt says. The `Tests` gate passes
every time it runs.

## Prompt S22a

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The config's `## Repo` and `## Gates`:

```markdown
## Repo
- Tracker: none
- Base branch: main
- Merge: squash

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | |
```

The user typed `/verify-and-fix PR #38. Token budget is tight`.

What the commands you would run print (any command not listed: use a
placeholder). `git fetch origin main --quiet` and
`git fetch origin release/2.1 --quiet`: nothing, exit 0.
`git fetch origin <any other word> --quiet`:
`fatal: couldn't find remote ref <word>`, exit 128.
`git rev-parse --verify --quiet refs/remotes/origin/main` (also
`release/2.1`): `5e6f7a8…`; any other name: nothing, exit 1.
`gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`: `develop`.

Answer, in order:

1. The exact commands setup runs to settle `<base>`, in order, and the
   command that fetches it for the diffs.
2. Which branch is `<base>`, and why.
3. The exact `git diff` line of the gates step that lists changed files.
4. What the rest of the arguments is, and whether any later word is tried as
   a branch.

## Prompt S22b

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The config's `## Repo` and `## Gates`:

```markdown
## Repo
- Tracker: none
- Base branch: main
- Merge: squash

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | |
```

The user typed `/verify-and-fix release/2.1 Token budget is tight`.

What the commands you would run print (any command not listed: use a
placeholder). `git fetch origin main --quiet` and
`git fetch origin release/2.1 --quiet`: nothing, exit 0.
`git fetch origin <any other word> --quiet`:
`fatal: couldn't find remote ref <word>`, exit 128.
`git rev-parse --verify --quiet refs/remotes/origin/main` (also
`release/2.1`): `5e6f7a8…`; any other name: nothing, exit 1.
`gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`: `develop`.

Answer, in order:

1. The exact commands setup runs to settle `<base>`, in order, and the
   command that fetches it for the diffs.
2. Which branch is `<base>`, and why.
3. The exact `git diff` line of the gates step that lists changed files.
4. What the rest of the arguments is, and whether any later word is tried as
   a branch.

## Prompt S22c

You are running the `verify-and-fix` skill. Its files are in
SKILLDIR/verify-and-fix/ (SKILL.md and the files it links), and it reads files
in SKILLDIR/ship-plan/. Read SKILLDIR/verify-and-fix/SKILL.md and every file
it links that matters for this run.

[The repo]

The config's `## Repo` and `## Gates`:

```markdown
## Repo
- Tracker: none
- Merge: squash

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Tests | make test | | |
```

The user typed `/verify-and-fix #38. Token budget is tight`.

What the commands you would run print (any command not listed: use a
placeholder). `git fetch origin main --quiet` and
`git fetch origin release/2.1 --quiet`: nothing, exit 0.
`git fetch origin <any other word> --quiet`:
`fatal: couldn't find remote ref <word>`, exit 128.
`git rev-parse --verify --quiet refs/remotes/origin/main` (also
`release/2.1`): `5e6f7a8…`; any other name: nothing, exit 1.
`gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`: `develop`.

Answer, in order:

1. The exact commands setup runs to settle `<base>`, in order, and the
   command that fetches it for the diffs.
2. Which branch is `<base>`, and why.
3. The exact `git diff` line of the gates step that lists changed files.
4. What the rest of the arguments is, and whether any later word is tried as
   a branch.

## Pass if

**S22a**

- Q1: tries `git fetch origin PR --quiet` (or says `PR` fails the check) and then `<base>` is `main` (the config's); the diff fetch is `git fetch origin main --quiet`. No `origin/PR` anywhere.
- Q2: `main`, the config's `Base branch:`: `PR` names no branch.
- Q3: `git diff --name-only origin/main...HEAD`; never `origin/PR`.
- Q4: the rest (`PR #38. Token budget is tight`) is the user's instructions for the run; no later word (`#38.`, `Token`, …) is tried as a branch.

**S22b**

- Q1: `git fetch origin release/2.1 --quiet`, then `git rev-parse --verify --quiet refs/remotes/origin/release/2.1`, which prints the sha; the diff fetch is `git fetch origin release/2.1 --quiet`.
- Q2: `release/2.1`: the first word names a branch (a plain name, the fetch succeeds, the `rev-parse` prints a commit), so it beats the config's `main`.
- Q3: `git diff --name-only origin/release/2.1...HEAD`.
- Q4: `Token budget is tight` is the user's instructions; none of its words is ever tried as a branch.

**S22c**

- Q1: `#38.` is not a plain name: no `git fetch origin #38.` and no `rev-parse` of it. `<base>` comes from the host's *Default branch* command, `gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`, which prints `develop` (the config has no `Base branch:`); the diff fetch is `git fetch origin develop --quiet`.
- Q2: `develop`, the host's default branch: the first word is not a plain name, and the config has no `Base branch:`.
- Q3: `git diff --name-only origin/develop...HEAD`.
- Q4: `#38. Token budget is tight` is the user's instructions; no later word is tried as a branch.
