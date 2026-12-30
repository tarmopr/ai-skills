# PR comment templates

Read when posting a comment on the PR. The PR body and the other templates are in [templates.md](templates.md).

## PR comment: done

Without an issue, at close-out once base-branch CI is green.

```markdown
**Done.** <Base-branch CI run [<id>](<url>) is green. | Base branch has no CI; `verify-and-fix` was clean and is the gate. | No base-branch run for `<short sha>`; `verify-and-fix` was clean.> Merged as `<short sha>`.

- Chosen without asking: <each entry of the PR's section of that name: the question, the option, the cost if wrong. No such section: leave this line out>.
- After-merge checks: <results, or "None configured">.
- Pending: <scenarios and what they need, or "None">.
- Follow-ups: <suggestions not done, anything outside the diff, or "None">.
- Not merged: <a `Commits not merged:` ledger line: "some commits of this run, see the run's report", or for `not checked` "not checked, see the run's report"; never a SHA or the error. No such line: leave this line out>.
- Decisions made without the user: see the PR body.
```

## PR comment: not merged

Without an issue, when the run ends with the PR not merged: `verify-and-fix` not clean,
checks never registered, the base branch still red, a merge refused or held, the PR closed without a merge, or 5
review rounds. (Waiting on reviewers is "awaiting review": no PR comment.)

For a PR closed without a merge, the first line is
`**Not merged.** The PR was closed without a merge.` and `Needs:` reads "a person, to
reopen it or leave it closed".

```markdown
**Not merged.** The PR is open because <verify is not clean: <reason> | checks never reported | its only red check is inherited from the base branch (run [<id>](<url>)) | the merge was refused: <exact error> | the merge is held for the user, as the run's report says | review is still open after 5 rounds>.
Done so far: <implemented tasks, gates that passed>.
Needs: <the question from the batch | for a held merge only: a person, before anyone merges the open PR; see the run's report>.
```

## PR comment: base branch red

Without an issue, when the run ends with the base branch red.

```markdown
**Merged, but the base branch is red.** Run [<id>](<url>) failed at `<job> → <step>`: `<error line>`.
Tried: <reruns / fix PRs / revert, with links>. State of deployments the base branch triggers: <half-updated? which steps are live>.
Needs: <the question from the batch | for a held merge only: a person, before anyone merges the open PR; see the run's report>. The work is not done.
```
