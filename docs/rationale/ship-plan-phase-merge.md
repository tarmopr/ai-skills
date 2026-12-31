# ship-plan phase-merge.md: rationale

Incidents and reasons moved out of skills/ship-plan/phase-merge.md to keep it short. Read when changing a rule, not when running the skill.

## 4R. Review

What the section is for: most repos require an approval from someone other than the author, and reviewers, people or an AI reviewer, leave comments. Section 4R waits for them and has `verify-and-fix` handle every comment. Steps 1 and 2 run as soon as the PR opens so the review request and the AI review go out right away.

Why one `sleep 300` at a time, never one background loop over the whole window: the user sees nothing until the loop ends, and cannot ask for status meanwhile. A signal wait (#105) may be silent until the watched run ends, at most what is left of the 20 minutes, because the run's end is what the user waits for.

Why the hand-off makes no lessons branch: the checkout stays on the feature branch, so the ledger is found again on resume.

Why a resumed run with nothing new ends with one line and no comment, lessons or window: so a `/loop` does not pile up.

Why a fix that waits on a file holds the merge by the ledger's open waits and its last line, and each poll checks the files (#143): a waiting finding that is no PR comment has no reply and no grade the merge check reads, so the PR could merge without the fix, and no fetch would show that its file is free. The last `Done:` line alone is not enough: a call cut off between `Not fixing:` and `Done:` left an older `Done: … clean` as the last one.

Why a wait whose question about a product decision has no answer is no new feedback (#170): the free file would make it new feedback at every poll, and each poll's call would be one of the review rounds, up to their limit, with nothing it could fix. The same holds for a red check, which would send the run back to `verify-and-fix`. Why "commit it" on a resume is not recorded: a recorded answer writes a `Resumed:` line, so each such answer would hand off again.

Why a pending AI review first looks for a standing answer (#105): a repo's standing answer named the review's workflow run and said never a fixed sleep, but *Reading the logs* says to look before a question, a gate or a tool, not before a wait, so the run slept. The 20 minutes and `Review wait:` stay. Why that bullet says what follows once the 20 minutes are over: its end sent every still pending review to the next bullet, which is one more sleep.

Why an open decision holds the merge here too (#202): green checks and an approval say nothing about a question that only the user can answer, and `verify-and-fix` is called again only on new feedback.

## 5. Merge

Why the PR branch is fetched first: the user may already have updated it on the host.

Why a merge, never a rebase: a rebase needs a force-push.

Why never grep a file for `>>>>>>>`: a log or a doc can quote the markers in its prose. `git diff --name-only --diff-filter=U` and `git diff --cached --check` are the checks.

Why the "other copies of the same source" check runs again after merging the base: a PR that merged first may have brought its own copy.

Why reviewers are re-requested after the push: resolving a conflict can change the diff, and the push can dismiss an approval.

Why `Commits:` is counted right before the merge: a squash merge folds the commits into one.

Why a lessons PR gets no "Merged" comment, no Slack mark and its own SHA line: the comment, the mark and the first line's `merge:` are the code PR's.

Why hidden files are checked before a merge: with `assume-unchanged`, `git merge` of a file the person and the other side both changed stops with "Aborting" and still drops the person's line. That happens when the branches have diverged; in a fast-forward the merge aborts and the line stays. With `skip-worktree` it is refused and the line stays.

Why step 4 reads the PR's title and description before each merge command, and step 3 before it asks for a hand merge (#161): a person can edit either after the PR opens, and GitHub's merge settings can take both into the base branch's history, which a run never rewrites.

Why step 4 reads the commit messages too, whatever the repo's squash setting (#165): the setting can change, and a hand merge can use another method. Why the PR's state comes first: an approver can merge the PR during the review wait, the host then deletes the branch, and the failed fetch held a PR that was merged already (review round 1 of #165). Why both fetches come before the log: a stale `origin/<branch>` still shows the commits a rewrite replaced.

Why the merge names the commit read (#167): a commit pushed between the read and the merge command was merged unread when no required check stopped it. Only GitHub can say which commit to merge: `az repos pr update` has no option for it, and the CLI completes the PR's last source commit. A moved head is a refusal and not a retry: someone else pushed, as for a lessons push. Why the state is read at each poll and on every entry of section 5 (#167): a PR that a person merged unapproved or closed during the review wait read as "rules not met", so the run waited out its window, asked for an approval and reported neither.

Why the rewrite check comes before each push (#178): when someone drops the newest commit, the run's next push is a fast-forward, so the host accepts it and the commit is back; a refused push came with an empty log, which read as an "Update branch". The reflog (`git log -g`) still knows the old head after the fetch. `git merge-base --fork-point` gives the same answer, but a `verify-and-fix` run on its own has no pre-approval for it. Cost: a clone that never pushed the branch does not see a commit that was only dropped.

Why merges get a log of their own (#184): `--no-merges` hides one that holds a change of its own, and it was then merged as an "Update branch"; `--diff-filter` with every status leaves only the clean ones out (`U` is the one trace of a modify/delete or binary conflict that was settled by keeping one side's file; an octopus merge is always listed), `--ignore-submodules=none` undoes an `ignore = all` in `.gitmodules`, `--no-relative` a `diff.relative` in the user's git config. `--remerge-diff` needs git 2.36; `--cc` does not, but it lists every "Update branch". Why each commit of theirs gets a read command (#184): when a merge kept the PR's side, a plain diff is empty, though a change of `<base>` is gone. The commits come from the ledger, since the logs list none once `<branch>` holds them (after the given `git rebase`, or the user's own pull). `git show --remerge-diff` prints an ordinary commit's plain diff, so nobody has to know which one is a merge. Why section 5's **Rewritten on the host** leaves the merge log out (#184): with an older git, a PR that is only behind `<base>` would stop. Step 2's first look does run it: someone did push there, and changed the config.

Why the rare cases have files of their own (#187): both phase files had grown with rules for cases most runs never meet, to 44 KB and 63 KB, and every run read them. A phase file keeps each check that decides whether a case applies, and the parts the normal path uses too.

Why two of the read lines stand where a resume enters (#187): a resume at `Phase: 5 awaiting merge`, or with a question about a moved branch pending, mostly ends with one line. With the rule in a file of its own, a read line further down let the run first merge the base branch and push, which can dismiss an approval, or treat a comment as new feedback. Why an authorized resume still does steps 1 to 4 (#187): the rule stood in step 3, after steps 1 and 2, so an answer or a new `## Allowed` line never skipped the checks, the merge of the base branch or the look for a hand merge. The fetch comes first because a stale `origin/<base>` hides the line the user has just added.

Why step 2 looks at the base branch's config itself (#189): the base branch was merged in only when the host reported the PR as behind or conflicting, and Azure DevOps has no "behind" state. In every other case an environment that `<base>` had just gained was in neither the working tree nor `git diff origin/<base>...HEAD`, and the run could deploy there with no permission and no question. The base branch is merged in so that the rest of the run, base-branch CI included, goes by one config. The run settles no conflict in the lines that authorize or forbid a merge: taking one side can drop the PR's own edit of them, and the diff that makes it a hand merge then shows nothing. The second look starts at `origin/<branch>`, not at `HEAD`: a base branch merged in here and not pushed yet is not in what gets merged. The first look, from `HEAD` to `origin/<branch>`: step 3 reads this checkout's config and step 4 merges the host's copy of the PR, so a config commit that someone pushed was merged unread, and after an "Update branch" step 3 still read the old config. It sees both, and a conflict resolved on the host, which a look from `HEAD` to `<base>` does not tell apart. What it takes in is already on the host, so it needs no push that the host then refuses. It prints nothing when this checkout is only ahead. Why the merge rules are read by comparing the two copies, each time (#189): two review rounds found one permission after another that was read from the wrong copy. A line that the PR takes out is gone from the checkout, so step 3 never opened its file; a change of `<base>` that the review had already taken in left both looks silent; an uncommitted edit stood in no commit. One comparison of `<base>`'s tip with the working tree sees all of them. Why only four rules: they alone say whether this merge may happen. Everything else has to be the PR's, or a PR that renames its workflow waits for one that is gone. Why a diff and not `git show origin/<base>:…`: it is pre-approved, and it does not fail when the PR adds the first config. `git show` only for a config that git does not track or was told not to look at: there the diff printed nothing, and an `## Allowed` that stood only in the checkout passed for the base branch's. `--no-relative`: `diff.relative` in a user's git config empties it in a subfolder; `--no-ext-diff --no-textconv --text`: a diff tool or an attribute can hide the lines. Why a merge that leaves nothing unmerged is parked: git had refused it over an uncommitted file, and the run went back to step 2 for ever with nobody told. Why the gates go by the head before the merge: after a fast-forward over two host merges `HEAD^1` shows only the last. The `:/` path: from a subfolder the plain path matches nothing, and an empty answer reads as "no change". Again right before the merge: "Base branch was modified" is the very failure after which step 5 tries once more. Cost: one more CI run, and maybe an approval again, when the config changed on `<base>` while the PR was open.
