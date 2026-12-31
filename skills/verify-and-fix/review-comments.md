# PR review comments

Read when the branch has an open PR (including `--comments` mode).

When the branch has an open PR (the host's *Find open PRs*, the branch's own
PR), its review comments are findings too, from people and from bot reviewers.
Every round, after the agents, fetch the ones not handled yet. Invoking this
skill on a branch with an open PR authorizes, for that PR only: committing,
`git push origin <branch>` naming the PR's head branch while it is checked out
(never `--force`, never the base branch; a branch not named `feature/`, `fix/`,
`docs/`, `chore/` or `refactor/` prompts for the push), replying in its threads, resolving a
bot reviewer's threads (the bots the host's *Resolve a bot's thread* names: Copilot on GitHub), and re-requesting a review (below). Never approve, dismiss a
review, resolve a person's thread, merge, or request a new reviewer.
**Was the branch rewritten?** Asked before every push to an open PR's branch, and after a refused one: `git fetch origin <branch>`,
then compare `git log --format=%h origin/<branch>..HEAD` with `git log -g --format=%h origin/<branch>`, the heads this checkout has seen on the host.
A commit in both was on the host and was taken off, and so was, on a lessons branch, one the first prints that the last `Push error:` line with a last known head gives (in ship-plan's ledger: git drops old entries of the second log): push nothing and merge nothing, since either can put it back, and stop as **someone's work** below says. Push only when all three commands worked. While a ship-plan ledger holds a pending question about this PR's moved branch, push nothing and merge nothing whatever the logs print, stop the same way (look for it before ending `clean` too, also with nothing to push), and name that question and `/ship-plan <run>:` in the report: only its answer settles it.
A push refused as non-fast-forward: never force. `git fetch origin <branch>`,
then `git fetch origin <base>`. When the branch was not rewritten, and
`git log --no-merges --format=%h HEAD..origin/<branch> --not origin/<base>` and the same log with
`--merges --remerge-diff --diff-filter=ACDMRTUXB --no-relative --ignore-submodules=none -s` in place of `--no-merges` both work and print nothing: the host only merged the base branch in
("Update branch"): `git merge origin/<branch>` (after the check for hidden files
in ship-plan's [phase-merge.md](../ship-plan/phase-merge.md) section 5, step 2;
a merge, not a rebase; one that git did not finish and that leaves no conflict, as when a hook refused it, ends as SKILL.md section 5 says of **An open merge**; a conflict in the merge rules as below; resolve
any other conflict, and check that `git diff --name-only --diff-filter=U` prints
nothing; on a lessons branch then its `Merged:` line, as phase-close.md's **Push first** says), rerun the gates, then push again. Anything else, a rewritten branch included, is **someone's work** on
the PR branch: never push over it, name those commits (the SHAs, each with the read command of ship-plan's phase-merge.md section 4R, step 3; of a rewrite, also those taken off) in the report, in the chat only,
with the error of a refused push or of a command above that failed (a secret in it `[redacted]`), and, for a rewritten branch in a run of this skill on its own, the `git rebase --rebase-merges --onto …` command of ship-plan's [moved-branch.md](../ship-plan/moved-branch.md); the report also says that a secret in one of their messages, which this skill has not read, is revoked, also when the commit is rewritten later.
Write `Stopped: <HEAD sha> — <status>` as the last line of this skill's ledger, not `Done:`, so the next `--comments` call takes up what is left,
and end `not clean: the PR branch moved on the host` (section 7).
**A conflict in the merge rules:** one in `.claude/ship-plan.md` that touches `## Allowed`, `## Never do`, `Merge deploys to:` or `Approvals:`, or one in a file under `.claude/ship-plan/ship-plan/` that touches a line that restricts a merge. Pick no side: note both sides' lines, run `git merge --abort`, push nothing, write `Stopped: <HEAD sha> — <status>` as the last line of this skill's ledger, not `Done:`, and end `not clean: a conflict in the merge rules`. The report gives the file and both sides' lines, for a person to resolve and push. The abort is refused or fails: end as SKILL.md section 5 says of **An open merge**, with the error (a secret in it `[redacted]`).

When the check for hidden files stops the merge, nothing is parked here: write
`Not fixing: <file> — the merge of origin/<branch> — uncommitted change in <file>`,
and end `not clean: a fix waits on <file>` as SKILL.md section 6 says.
A refused `git ls-files -v` names no file, and neither does a command of that check that prints `fatal:` or `error:` (write that line in place of `git ls-files -v refused`, here and in the ending, and quote it in the report): write
`Not fixing: the merge of origin/<branch> — git ls-files -v refused` (an open
wait too, whose check is that command: refused again, it still waits), end
`not clean: git ls-files -v refused`, and give its allow line in the report. Once the
file is free, or the command runs and no file stops the merge, merge, rerun the gates, push, and close the wait with a `Ruling:`
that names the merge commit and says nothing is left.

Repo identity and your login come from the host's *Repo identity* and *Auth
check*. Run each once.

**Fetch.** The host's *Fetch review items*.

**What counts as new.** Every item is keyed as the host's *Fetch review items*
says; the ledger records
`Review: <key> <author> <grade> — <one line> — <action>`. The table of keys
and of when each is new is in that operation.

**A comment that waits on a file is new again** when its last `Replied:` line says `waits on <file>`, and the check of SKILL.md section 5, for the files of the last `Not fixing:` line with its key, prints nothing, or only this run's own change, and no commit is held (section 5 there). This holds although the last comment in its thread is yours. Read it again at `HEAD`: the person's own commit may have settled it. When what settles it is a commit the PR does not have yet, run the gates and push before the reply. Whatever comes of it gets a new `Review:` line with its grade now, a reply and a new `Replied:` line, so it is taken up again once, not at every poll.

**A new comment that is not yours in a waiting thread takes over the wait.** It has a new key: grade the thread under that key, the fix still owed unless the comment settles it, and reply. The lines of the older key no longer count: they hold no merge, and the older key is never new again.

Read each item with the code it points at, at `HEAD`. Then grade it in section 5 with the
agents' findings, by the same rules: a comment is right or wrong on its merits,
not by who wrote it.

**Reply** to every item once its fix is pushed (templates below, "Review
reply"; write the body to a file in this skill's ledger directory, `.superpowers/verify-and-fix/<branch>/` with every `/` in the branch name
written as `-`, under `ship-plan` too), with the host's
*Reply to a review item*. One graded "needs the user" because its fix waits gets its "Waits on a file" reply at once, with no push to wait for.

- **Resolve** a bot reviewer's thread (the bots the host's *Resolve a bot's thread* names: Copilot on GitHub), with that operation, once it has a reply of any kind (fixed, answered, follow-up, not valid); one that needs a decision or waits on a file stays open. A person's thread is theirs to resolve, on every host.
- **Re-request** a person with the host's *Re-request a reviewer* when every change they requested is addressed, or when your push dismissed their approval. Never re-request a bot.

Record each reply as `Replied: <key> — <fixed in <sha> | answered | follow-up | not valid | needs a decision | waits on <file>>`.

**Issue comment.** **When the branch name carries an issue key and the repo's tracker is not `none`, read [trackers/jira.md](../ship-plan/trackers/jira.md), [trackers/linear.md](../ship-plan/trackers/linear.md) or [trackers/github.md](../ship-plan/trackers/github.md), whichever the tracker is.** Then, with the key (the tracker's *Issue keys*), post ship-plan's `Issue comment: review round`
([templates-issue.md](../ship-plan/templates-issue.md)) with the tracker's
*Comment* after the replies. Under `ship-plan`, skip it: ship-plan posts it.

**`--comments` mode** (how `ship-plan` calls this skill while a PR waits for
review): the PR's comments, and each open wait an earlier call left (SKILL.md section 5), and a finding whose `Asked: decision on` line has its answer and that no commit or `Ruling:` has closed since (SKILL.md section 6), and what a call that did not end with `Done:` left (graded findings still to fix, `Fixing:` lines, comments without a reply, fixes not pushed, a committed fix that **Re-review of fixes** calls a review for and no later `Reviewed:` line covers, a bot's thread that has its reply but was not resolved, by the rule under **Resolve**), are the only new findings. Apply profiles.md *Downshift* and *Risk* once at the start of the call; that level's levers apply to its comments. Run this section and section 5 on
them, then the gates.
Run a review round only when **Re-review of fixes** calls for one (any of its triggers for the level in force; a fix that changes behaviour is one at every level), and then only on the fix commits
(`git diff <commit before the fixes>..HEAD`, and each read command ship-plan names for them), not the whole branch. It runs as a delta round
(section 4, *Round 2 and later*), every agent at its `Review round` or `Wording review` row, never
`Final review`; the **Round 2+ panel** tests apply to the fix diff,
and a full panel it calls for reviews the fix diff, not the branch. A red PR check is a finding
in this mode too. The round count starts at 1 on each call. **Clean in this
mode:** every gate passed, every comment has a reply and none graded "needs
the user" is undecided, no decision is pending (SKILL.md section 6), and no finding that blocks is left, as section 7 defines it: the fix-diff
round, if one ran, found none, or its fixes passed the gates and **Re-review of
fixes** called for no further review (or the cap ended the loop as section 6 says).

## Review reply

One reply per PR review item (above). Short, in plain
words, quoting code where it settles the point.
No reply gives the SHA of a commit of this branch, not even inside text it quotes.

| Grade | Reply |
|---|---|
| Fixed | `Fixed: <what changed, one line>. Test: <test name>.` |
| Suggestion, out of scope | `Agreed, but outside this PR's scope. Noted as a follow-up<: <KEY-n> comment>.` |
| Follow-up while approved | `Good point. The PR is approved, and a push now would dismiss that approval, so I've noted it as a follow-up<: <KEY-n> comment>.` |
| Follow-up | `Good point. I've noted it as a follow-up<: <KEY-n> comment>.` |
| Question | `<the answer>, see <path:line>: <quoted line>.` |
| Not valid | `I don't think this applies: <path:line> <quoted code> <why>. Happy to change it if I've missed something.` |
| Needs the user | `This needs a decision from the author: <the question>. I've raised it with them.` |
| Waits on a file | `Agreed. The fix waits: <file> has unfinished local work that isn't mine to commit. I've asked the author.` |

A reply that promises a change in another file or a later PR names a place you
have grepped first.

A reply that grades a risk ("rare", "harmless", "nothing is lost") states what
the user gets in the worst case, traced through the code, never a softer
version: a follow-up the reviewer weighs needs its real cost.
