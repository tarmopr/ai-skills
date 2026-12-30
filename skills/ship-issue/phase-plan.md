# Ship an issue: plan phase

Sections I4 and I5 of [ship-issue](SKILL.md). Everything in SKILL.md applies here.

## I4. Plan: the Plan stage

Starts once the spec holds no `[pending Q<n>` marker.

0. **The base moved since the spec?** (No `origin` remote: skip this step.) `git fetch origin <base>`, then `git diff --name-only --no-renames <the spec's base commit> origin/<base>`, that commit being the one of the ledger's last `Spec checked:` line, else the one the spec gives. Either command fails twice: that is not "nothing changed": ask, or in a run that asks nothing end it blocked, with the error. When a file the spec names changed (a queue item ahead of this one merged, a dependency landed), dispatch the Spec stage in mode `revise` first, with "The base branch moved: <the commits>" in place of answers; a `small` or design row's revise rewrites its plan too. Take its report in as I2 step 6 says: a `Resize:` or a risk-path resize goes back to I2, a new `Q<n>` to the I3 batch, before step 1. Otherwise go on.

1. **A plan the Spec stage wrote** (a `small` or design row: the ledger's last `Stage:` line is `Stage: plan done <path> — combined with spec (small)` or `… — combined with spec (design doc)`): dispatch nothing; go to step 3 with that plan. Otherwise, **dispatch the Plan stage** by stage-prompts.md's `## Dispatch` section, read as in I2 step 4 (again only when it is no longer in this conversation), never the whole file, with the `Plan stage` row of `## Models` (default by profile: profiles.md **Model defaults** at the level I1 resolves, this run's `--profile`, else the ledger's last `Profile:` line, else the config's `Profile:`, else `balanced`, `## Profile` rows applied, no downshift, read with `sed -n '/^## Levers$/,/^## Round cap$/p' <skill dir>/../ship-plan/profiles.md` (`<skill dir>`: this skill's base directory) unless that output is still in this conversation; `thorough`'s, `opus`, `high`, unless the last `Stage: spec done` line ends exactly `risk paths: none`). It gets the spec path, not this conversation: a gap it finds is a gap in the spec. It writes `docs/superpowers/plans/<yyyy-mm-dd>-<KEY-n>-<slug>.md` with the **Scenarios** table for verify-and-fix and the **Close-out notes for ship-plan**, and leaves the `From ship-issue` block empty.
2. **Take the report in** as in I2 step 6. Its `Parked:` lines are ship-plan's to ask at close-out; they stay `[needs a decision]` in the plan.
3. **Fill the `From ship-issue` block** with every `Ruling:`, `Parked:`, `Asked:`, `Lesson:` and `Used:` line from this skill's ledger, verbatim, but a password, token, cookie or key, or a login in a URL, written `[redacted]`. Commit the plan on the branch unless `git check-ignore -q <plan path>` says it is ignored.

## I5. Tracker

Skipped with no issue (`Tracker: none`): ship-plan puts the plan in the PR body.

1. Append the plan to the description as templates-issue.md's "Plan appended" says, with the tracker's *Append the plan*: it holds what is appended, the size limit and its fallback. Never overwrite what the user wrote.
2. The tracker's *Comment*: the rulings made so far, and the batch answers (the Slack item as I3 writes it, never a channel's name). Links between issues are made as the tracker's *Link two issues* says (I3).
3. **The local plan file is authoritative.** ship-plan always gets the file, never the issue text.
4. **A call that fails** (step 1 or 2): `Parked: I5 <plan | comment> not written: <exact error> — leave it (recommended: the local plan file is authoritative), or write it by hand — nothing`, and go on. I6 tries it again when a later session gets there.

**On a 5-minute cache,** once I5 is done (or skipped, with no issue), read [long-waits.md](../ship-plan/long-waits.md) and do its *Phase boundaries* row "After the Plan stage".
