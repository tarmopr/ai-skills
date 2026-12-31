# Ideas, versions, changelogs and rollbacks

How a change to the skills goes from an idea to a released version, and back out
again when it turns out worse.

## Ideas: GitHub Issues

- Every idea is an issue with the `idea` label and one `skill:<name>` label per skill it
  touches (`skill:handoff` covers continue-handoff). Use the **Idea** issue template.
- Status is labels: `in-progress` while a run implements it, `in-review` once its PR is open.
  `.claude/ship-plan.md` has `Tracker: github`, so `ship-issue <n>` and `ship-plan` set them
  and close the issue once the PR is merged and `main` is green. `ship-queue` does not support
  GitHub Issues: ship each issue on its own, or let `/ship-backlog` take them one by one. It
  puts a higher priority first only when the config names the labels in `Priority labels:`.
- Priority is a label: `P1` (wrong results, lost runs or security; next), `P2` (worth
  shipping, nothing breaks without it), `P3` (take an item with other work in its area).
- One theme per issue. A run's follow-ups are added as `- [ ]` lines to the open issue on
  their theme, never filed as one list per run; a wording nit is a comment on that issue.
  ship-plan's `follow-ups.md` does this at close-out (`## Follow-ups` in the config), and
  `/groom-backlog` tidies the issues already open, puts them under parents and into milestones
  and sets missing priorities, on the whole backlog or one `--milestone` or `--topic`
  (`--unattended` fills only empty priorities and milestones).
  `/create-issue` files a single one: it looks through the open issues first. It sets no
  `idea` and no `skill:<name>` label: add them by hand.
  The priorities need `- Priority labels: P1, P2, P3` under `## GitHub Issues` in the config.
- `retro` proposals that are not done in the same session become `idea` issues.
- This repo is public, and so are its issues. A name from another repo (a ticket key, a repo,
  a host) never goes in an issue, a PR or a commit: describe the case in neutral words.
  `scripts/check-skills.mjs` scans files only, not issues.

## Versions

Each plugin has its own version in its `.claude-plugin/plugin.json`. Any change under its
`skills/` or `hooks/` raises it (CLAUDE.md, *Publishing rule*):

- patch (`0.21.0` → `0.21.1`): a fix, a wording change, a revert;
- minor (`0.21.0` → `0.22.0`): new or changed behaviour.

## Changelogs

`CHANGELOG.md` (ai-skills) and `plugins/symbol-rename/CHANGELOG.md` hold one section per
version that reached `main`, newest first:

```markdown
## 0.22.0 - 2026-12-10

- verify-and-fix: skip the UI pass on docs-only diffs ([#41](https://github.com/tarmopr/ai-skills/pull/41), issue [#39](https://github.com/tarmopr/ai-skills/issues/39))
```

- One line per change: what a user of the skill notices, then the PR and, when there is
  one, the issue. The reasons behind a rule go in `docs/rationale/`, not here.
- The PR that raises the version adds the section. The `Version bump` gate
  (`scripts/check-version-bump.mjs`, in CI and in `.claude/ship-plan.md`) fails without a
  `## <version>` heading for the new version.
- The date is the day the PR is opened. Fix it when the merge falls on a later day.

## Merging

Every change goes through an issue and a PR that closes it, so `main` reads as a list of
changes. A PR lands as one commit on `main`:

- **Squash** by default (`gh pr merge <n> --squash`). `.claude/ship-plan.md` has `Merge: squash`.
- **Rebase** when the PR has exactly one commit (`gh pr merge <n> --rebase`), which keeps
  that commit's message.

Merge commits are turned off in the repo settings. PRs up to #43 landed as merge commits.

## Tags and releases

On every push to `main`, `.github/workflows/release.yml` runs `scripts/release-tags.mjs`. For
each plugin whose current version has no GitHub release yet, it creates the tag
`<plugin>-v<version>` (`ai-skills-v0.22.0`, `symbol-rename-v0.1.1`) on that commit and a release
whose notes are the version's changelog section. `ai-skills` releases are marked latest.

Versions from before the changelog (ai-skills 0.1.0 to 0.21.0, symbol-rename 0.1.0) have tags
on the `main` commit where each landed, and no release objects except the last.

Look back:

```bash
git log --oneline ai-skills-v0.20.0..ai-skills-v0.21.0
git diff ai-skills-v0.20.0 ai-skills-v0.21.0 -- skills/ship-plan
```

`claude plugin list --json` shows the installed version.

## Regressions

When a skill does worse after an update:

1. Open a **Regression** issue (`regression` label, plus `skill:<name>`): the version it
   showed up in, the last version that worked if known, and what happened (the session, the
   run ledger, the handoff).
2. Find the change: the changelog lines between the two versions, then
   `git diff <plugin>-v<good> <plugin>-v<bad> -- <skill dir>`.
3. When it is a behaviour, write a paper scenario that shows it
   (`docs/superpowers/scenarios/README.md`) before the fix or the revert, so the next change
   cannot bring it back unseen.

## Rolling back

A rollback is a new, higher version. Installed copies only move up, so never lower a version,
move a tag or delete a release.

- **A whole PR:** on a new branch, `git revert <commit>`, the commit the PR landed as
  (the PR's changelog line links to it; for a PR up to #43, a merge commit, use
  `git revert -m 1 <merge commit>`). Then raise the patch version and add the changelog line
  `Reverted: <what> (#<pr>), regression #<issue>, introduced in <version>`.
- **Part of one:** restore only the files that got worse from the last good tag, e.g.
  `git checkout ai-skills-v0.20.0 -- skills/ship-plan/phase-close.md`, then bump and log as above.
- Open the PR, merge it, run `./scripts/update-plugin.sh` and `/reload-plugins`.
- Reopen or comment on the original `idea` issue with what went wrong, so the next attempt
  starts from that.
