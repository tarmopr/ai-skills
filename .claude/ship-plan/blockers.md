# Known blockers

Symptom → fix for tooling and environment problems that recur. Procedures go in an override
file or the config; one-offs stay in the run's ledger. Budget: 16 KB.
Read the headings before the first round (`grep -n '^##'`), then the entries that match the
tool or gate at hand; record `Used: ship-plan/blockers.md <heading> — ok|failed` for each one applied.
What the repo or tool shows now wins over an entry. A command fix goes in only once it worked.
One entry per symptom: correct or extend it, never add a second.
Entry: `### <the symptom, with the exact error text>`, then at most 3 lines:
`- Fix: <the exact command or action>`, `- Cause: <only when not obvious>`, `- Seen: <n>×, last <yyyy-mm-dd>`
(plus `, failed <yyyy-mm-dd>` after a failed use).

## Gates and local environment

### The permission system refuses a compound Bash command that chains `git push origin <branch>`, a file write and several `gh api graphql` mutations ("Permission to use Bash with command … has been denied"), or the built-in safety check refuses "a compound command with heredocs and a zsh-only file expansion", or says "Claude Code can't be sure it read this command the way the shell will"
- Fix: run each as its own command: `git push origin <branch>` alone, the reply body written with the Write tool, then one `gh api graphql -f query='mutation ReplyToThread…'` and one `resolveReviewThread` call per thread, each its own Bash call. Zsh-only syntax (`${(j:, :)F}` on an array): put the edits in a script file made with the Write tool and send the rest as plain commands that bash reads too, only when nothing in it deletes. Nothing ran from the refused command; the separate commands all succeeded. A single command that is still refused: put its exact `allowed-tools` line in the batch at once (phase-close.md, section 8), never retry it another way.
- Seen: 11×, last 2026-12-31

### `hooks/ship-guard.mjs` refuses a force push in a scratch repo too: "Blocked: a force push. A ship run is live in this checkout"; also `git commit --no-verify` there ("Blocked: `--no-verify`"), and a heredoc that only appends a line naming that flag
- Fix: replay the git case with fast-forward pushes only (a new branch, or a commit on top of the pushed one). Never get the force push past the hook another way. To model a rewritten branch, use a second scratch remote whose branch lacks the commit, and fetch it into the same tracking ref. A scratch commit: leave the flag out, a scratch repo has no hook to skip. Text that only names the flag (a ledger line): write it with the Edit or Write tool, not a heredoc.
- Cause: the hook looks at the session's checkout, not at the repo the command pushes from.
- Seen: 4×, last 2026-12-29

### Git on the main checkout is refused in a run that works in a linked worktree: "This session is isolated in the worktree <path>, but this command runs git outside it, in the shared checkout or another worktree"
- Fix: run git without `-C`, from the worktree: branches, tags and `origin/main` are shared. Read the main checkout's untracked files (`.claude/ship-plan.md` with a local change, plans, specs) by their absolute path with `cat` or `grep`. One such `git -C` refuses the whole compound command: nothing of it ran.
- Seen: 1×, last 2026-12-28

### `git grep -nE '\b(<a>|<b>)\b'` prints nothing on macOS though the words are there
- Fix: `git grep -nwE '(<a>|<b>)'`. Before a check that expects no output, run it once where the words are known to be, and see it print them.
- Cause: git's `-E` does not know `\b` there.
- Seen: 1×, last 2026-12-28

## CI

### `gh pr merge` says "the base branch policy prohibits the merge" with every check green (`mergeStateStatus` BLOCKED)
- Fix: list the PR's review threads (`gh api graphql`, the host's *Fetch review items*); Copilot's re-review of a push can post new inline threads after the earlier ones were resolved. Run `verify-and-fix --comments --session`, reply, resolve, push, then wait for the `Copilot` workflow run on the new head (`gh run list --workflow Copilot --branch <branch> --limit 1`) and read the threads again before merging.
- Cause: `main` requires conversation resolution, and the repo's ruleset `copilot_code_review` has `review_on_push: true`.
- Seen: 5×, last 2026-12-22

### Copilot's review of a push says "Copilot encountered an error and was unable to review this pull request", or "Copilot was unable to review this pull request because the user who requested the review has insufficient remaining quota"
- Fix: it is no review, though it has the state `COMMENTED` and the pushed commit. The quota answer is final for that push: do not wait the 20 minutes, go on at once when CI is green and no thread is open, with a `Ruling:`; have the review agents read the fixes Copilot did not see. After the other error, leave out reviews whose body has "unable to review", wait for a real one until 20 minutes after the push, then go on without it, with the same `Ruling:`. Either way say so in the Done comment. Never re-request Copilot.
- Cause: a wait that only checks for a Copilot review on the head commit takes the error for a review.
- Seen: 14×, last 2026-12-31

## UI
