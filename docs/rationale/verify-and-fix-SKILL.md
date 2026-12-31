# verify-and-fix SKILL.md: rationale

Incidents and reasons moved out of skills/verify-and-fix/SKILL.md to keep it short. Read when changing a rule, not when running the skill.

## Verify and fix (intro)

- The user started this skill so they would not have to push each round.
- The blockers file is the list of things that stopped earlier runs, and the fix for each. Reading the matching entries costs a minute; rediscovering an entry costs an hour.

## The loop

- The loop was drawn as a `dot` digraph; it is now a numbered list with the same order and branches.
- Fixes cause regressions: a later round often finds bugs an earlier round's fixes introduced.

## 1. Setup

- `origin/HEAD` missing is common in a fresh clone.
- `--profile fast`: `fast` does not start with `--`, so the old "first word not starting with `--`" rule took it as the base branch. The word after `--profile` is its value.
- Free text (#40): `PR #38. Token budget is tight` made `PR` the base. The first word counts only when it names a branch. `git ls-remote --heads` is not the check: it matches the tail of a path (`PR` finds `foo/PR`), reads `*` as a glob and is not in `allowed-tools`. The check is one fetch of that branch head into its remote-tracking ref, `+refs/heads/<word>:refs/remotes/origin/<word>`: a plain `git fetch origin <word>` also accepts a tag and `HEAD` (a normal clone has `origin/HEAD`), and in a single-branch clone it writes only `FETCH_HEAD`, so a real branch would be refused (Copilot's review of #65). Only plain names are probed: a `:` in the word would change the refspec.
- The profile is resolved once at setup and written in the ledger, so a resumed run and a later reader see which level ran and where it came from. Every number it moves lives in `../ship-plan/profiles.md` (reasons: `ship-plan-profiles.md`), so tuning a level is one edit; this skill names levers, never their values. `thorough` is the rules this skill had before profiles.
- A draft lives in the repo, not in a scratch note: it is what the next run reads.
- The override bullet itself says that a widening line is not applied (#105): the start read no longer prints the *Repo override files* rules of config-format.md, so a standalone run would not learn it.
- Asking in the middle of the loop costs the user a second interruption.

## 2. Gates

- Long output left in context crowds out the rest of the loop.
- A sleep that outlasts the work idles the run.
- A gate's own edits are committed: gates run on the commit, so a linter with `--fix` would pass on a tree the PR does not have, and its edits would then be taken for a person's. Only the branch's own files, and only once: a whole-repo formatter would widen the PR, and a build stamp differs on every run.

## 4. Review round

- Agents whose definition says `model: inherit` would otherwise take whatever model the session runs on. That is why every agent gets its `## Models` row passed explicitly.
- Round 1's `code-reviewer` takes the `Final review` row because it is the run's whole-branch review.
- When the security agent's working directory is another repository, the `security-review` skill reviews that repository's diff instead.
- The security review is a subagent at the `Review round` row, not the `security-review` skill run in the session (#62, from the first Claude Code baseline, the #52 run): the skill loads the whole diff into the session's context and runs at the session's seat. The #52 diff was docs-heavy, so the cost was small; on a code-heavy diff the diff lands in a 200k+ context that every later step re-reads. A subagent can call a skill with the Skill tool, as the Spec stage calls `superpowers:brainstorming`. Where the skill is missing (OpenCode has none), the agent does the checklist review, marked "self-review". It also reports the built-in risk classes (`Risk:` lines), because the session checks them only on a diff of at most 200 lines (profiles.md *Risk*).
- Test gaps (#62, #58 finding 4): 4 of #58's 8 Important findings had a `repro:` that was a code mutation, not a user path: the plan's tasks had added guards (disabled controls, unmounted dialogs) with no test that fails when one is removed. Two came from the round 1 test analyzer, two from the task review of the biggest task. A test that only catches a guard being edited away protects the code, not a user, so it is a Suggestion; a missing test of behaviour a user or caller sees stays Important. It is a grading rule, so it holds at every level; at `thorough` Suggestions are still fixed when in scope.
- Fixed sleeps (#114): a new test slept 100 ms and then asserted that a dialog had closed. It passed alone and through the task review, and failed once in the full unit run after the base branch was merged in, which cost a fix commit and a full gate rerun before the merge. A wait for the condition has no such race. Asserting that nothing happens has no condition to wait for, so a fixed wait stays right there. The `repro:` is the full gate run because the race shows only under load.
- Copied code: finding a duplicated block after the push costs a CI round and a question.
- Other copies of the same source: two PRs each added a log capture sink to the same module's tests under different names, and neither saw the other.
- Reviewers never run gates in the working tree: gates hold fixed resources, and a second run collides with the first.
- Profiles: the review loop cascades (each fix gets a review round, which finds more), so the panel, the re-review of fixes and the round cap are levers. The level is measured again at each round's start, so a diff that grows past the downshift threshold goes back up.
- The `Reviewed:` line records the level, so a run can be judged afterwards against one at another level.
- A delta review always keeps `code-reviewer` and the security review, whatever `## Profile` sets: a review without them can let a fix that leaks data merge.
- A fix of a Critical or security finding always gets a delta review: a bad fix of one must not merge unreviewed. The one after the cap round does not count against the cap, or a cap of 1 could never review its fix.
- **Blocks the loop** keeps the ledger's level through a downshift: the downshift exists to save review effort, not to defer findings the starting level blocks on. A fix that adds or changes behaviour gets the same one delta review, also in `--comments` mode.
- `repro:` whenever **Blocks the loop** takes its `fast` or `balanced` value (not by level: a `## Profile` row can set it under another level, and without `repro:` no Important could block): a reviewer's Important finding often describes a state no caller reaches. Asking for the input that reaches it lets the session apply **Blocks the loop** mechanically instead of re-grading.
- A small diff's round 1 `code-reviewer` takes `Review round` at every level: the 200-line test is about the model, not the panel, so `fast`'s reduced panel on a large diff still gets the `Final review` model.
- `code-reviewer` alone looks for a new technology, and the rule stands outside the **Every reviewer** paragraph (#202): ship-plan copies that paragraph to its task reviewers, who do not get the `Ruling:` lines and would flag a tool the user chose.

Why a `general-purpose` stand-in for a review agent that is not installed: a second reader is worth more than the session reviewing its own work. The Simplify pass already does the same.

Why a gate failure's fix that no round follows is judged by **Re-review of fixes**: the next round's scope covers a fix made before it, and nothing covers one made after the last round.

Why a gap is "left on purpose" in a brief only with its `Ruling:` and its cost: in one run such a list hid two gaps that the PR's AI reviewer then raised, one graded Important.

## 4b. PR review comments

- Without a PR there are no review comments.

## 5. Triage and fix

- Two redesign rules (#202): the same code a third time means that its design produces the findings. At `balanced` that is the cap round, too late for a review of the new design to be followed by a fix. The same class in the same rule says it a round earlier. The per-file rule stays for code whose findings differ each time. The class rule has no round number, because a `--comments` call starts again at round 1, and counts only a finding whose fix is committed: a fix that waited on a person's file would else be its own repeat.
- The sweep comes before the round's first edit, not before the next round (#202): after the cap round there is none. A place it finds is a finding of its own, so that a person's change in that file does not hold up the first fix.
- The first fix covers the whole rule (#232): the sweep looks for other places, but in 4 of the first 7 loops after #202 the class of round 1 came back in round 2 in the same function or rule, because the fix had covered the reported case only. The redesign that followed was a fix of the whole rule, which the first fix could have been; and a finding that blocks in round 2 makes round 3 certain. A list with no end is redesigned at once for the same reason. It gets no `Ruling: redesign` unless a redesign rule holds too, so that such lines still count only the redesigns that earlier fixes led to.
- The `Cases:` rule has no triage of its own (#232): a first version listed which wrong cases may stay, and two review rounds found cases that this list let through or judged otherwise than the table does. So the row **Outside the diff** and section 6 hold a case back as they do a reviewer's finding, and every other wrong case is fixed, whatever its grade: the rule is open in the editor anyway. One holder is for cases only, **no worse than today**: nobody reported the case, it is as it was, and a question about it would keep the whole branch from merging, while ship-plan's phase-verify.md section 3 says that going beyond the spec is no question for the run. A case that the branch made worse, that exposes data, or that an earlier fix closed is never held this way, also when the spec leaves it out: the run wrote that spec itself. The row **Outside the diff** covers only what was as wrong on the base branch: listed as a follow-up, a break that the branch made itself would be merged.
- The lines that a `Cases:` line leads to are written right after it (#232): a known break in another file would else be lost at a cut-off, since a rule that has its `Cases:` line is not read again.
- Access is measured against the base branch and against what this branch restricted (#232): with the base alone, a PR comment could have a restriction that a security finding brought in taken out again without a question. Only a slip that the spec or the commit that added the restriction shows is a bug like any other (#234): before, the rule took any quote, and a PR comment's own claim could be that quote. A first version took "the code, the spec or a commit", and two review rounds each found a proof that a commenter without push rights could make: a note that the run writes because a comment asks for it, and a commit in a fork, which the host serves through the repo. So the sources are a closed list. A slip that only a later commit shows costs one question. A form of input is kept apart: the run would else stop on its own fix that was too strict. It is still not accepted without a question where every way of accepting it brings back something a fix closed (#234): a fix covers the other wrong cases of its `Cases:` line too, and those can return while the finding stays fixed. Such a question gets an `Asked:` line: without one the cap round would end `clean` and nobody would be asked. Since such a case can return unnoticed, one that a fix closed is never **no worse than today**.
- A case that nobody can reach is no wrong case (#243): the old text said "The fix covers them all" and, several sentences later, that for such a case the `Cases:` line quotes the code that shows it. It did not say that the case stays as it is. In the S48b runs of #234, two of three added code and a test for a parameter that no caller passes, and both gave as the reason that unreachable is not one of the three things that hold a case back. Hence "no wrong case", not a fourth holder. Doubt counts as reachable: a wrong claim here leaves a live case unfixed and untested.
- `Ruling: narrowed` (#232): a fix that takes a closed list in place of an open one can refuse what users give today. The line tells them in the report, and reviewers may raise it, since the run chose it alone.
- An open decision is a ledger line, not only a status (#202): the status ended one call, and the next `--comments` call, which looks only at new comments, would have come out clean and let the PR merge with the question open.
- **Blocks the loop** only decides which graded findings stop the loop; it never re-grades one. An Important finding that does not block is kept in the report with its grade, so nothing is lost, only deferred.
- PR review comments are triaged by their own grade: a person's comment cannot carry `repro:`, so under **Blocks the loop** their Important comment could never block; an Important or Critical comment is always fixed. A nit costs a fix, a push and a re-review, so a Suggestion follows **Suggestions** like an agent's, and an unfixed one still gets a follow-up reply: every comment is answered at every level. A config `Profile: thorough` still downshifts a small diff, so its PR nits then follow the lower level; exactly the old behaviour needs `Downshift: off` or `--profile thorough`.
- A round of only behaviour-keeping suggestions reruns the gates, not a review round, at every level: a rename or a comment does not change what the code does.
- `git add -A` sweeps in logs and drafts.
- A fix commit names its files (#138): a plain `git commit` takes the whole index, so a change a person had staged went into the fix and was pushed, on a lessons PR or a product PR. A merge is excepted: git refuses a file list there. The list keeps out other files; a person's change in a file the fix edits is the next bullet (#143).
- A person's uncommitted change stays out of a fix commit (#143): `git commit -- <file>` takes the whole file, and a push cannot be undone. `Fixing:` carries the HEAD sha, so a commit closes it without a second line that a cut-off could lose; `git log` is the proof, and that also settles a second round on the same file. The hunks are read before the commit, with the check's own `git diff`, because a person can edit the file between the check and the commit, or while a run is cut off. `Done:` ends the claim: after it the user has had the tree. The cost: a fix that a run left unfinished when it ended (`Done:`) waits on the next run until the user commits or stashes it. The whole fix waits, not one file: half a fix can break the build. The run takes its own edits out again, so the other files are free for later fixes; after a cut-off or a compaction, or when it cannot tell them apart, it does not, because deleting a person's line is worse than leaving one of the run's. A file that holds only another uncommitted fix stays off the `Not fixing:` line, or that fix would lose its claim and could not be committed. A fix the run undid for another reason gets an `undone` line: its `Fixing:` line would else claim a person's later edit in the same file. Not chosen: a separate worktree, and committing only the run's hunks.
- A waiting PR comment gets its `Review:` line again (#143): its first line graded it for a fix, and the merge is held by the grade, so the old line would let it through. A Suggestion that is not an approver's own request is not regraded: it does not stop the loop, so it holds no merge.
- The run never commits a person's change, whoever says it may (#143). Three versions of "the user may say yes" each let through lines typed after the yes: kept for the next commit; used at once, but the runner hands the same answer to a later child after a network retry or a usage limit; tied to a content id, but a second question made an old answer fit again. The user's own command has none of that and costs one line.
- What counts as a person's change (#143): git prints nothing for a new file when the user's git config hides untracked files (hence `--untracked-files=all`), for an ignored file, and when the command fails or runs from a subfolder with paths from the root; each would read as a free file. For a file marked assume-unchanged or skip-worktree, `git status` and `git diff HEAD` both hide the change, and `git commit -- <file>` still takes an assume-unchanged one: hence `git diff 'HEAD:<file>' '<file>'` (with the two flags below), skipped for a file the fix deleted (it fails there, and the fix would wait on itself), and a diff of only mode lines is nothing (with `core.fileMode=false` it never goes away). An ignored file or a failed command is never "nothing printed" later either: the wait would else look free at every check.
- Every later call takes up an open wait (#143): a finding that is no PR comment is in no later fetch, so nothing else would bring it back. A wait with nothing left to fix gets a `Ruling:` line, and a Suggestion's is never open, unless it is an approver's own request: ship-plan's poll would else find a free file each time and use up its review rounds.
- A wait closes on its outcome, not on its `Fixing:` line (#143): a call cut off before the commit would leave a finding nobody takes up. The commit that settles it, the run's own or the person's, is pushed first: the PR could else merge without it.
- Four details of the proof of a slip (#243), each stricter than 0.84.1. The adding commit is not always the one `git blame` names, and it is one of this branch. Words that came from a comment stay the commenter's in a commit message too. A restriction that a finding led to was meant, whatever its commit message says, so only the spec can call it a slip; the cost is a question where a run's own fix overshot.
- Three smaller ones (#243). `Ruling: slip` records what a take-back relied on: the report shows it (under `ship-plan` the body of a PR opened afterwards too), and reviewers may raise it, as with `narrowed`, since the run chose it alone. An option that brings back a closed case names it and what it does, so the user does not pick it blind. A case that the user's answer let back is no longer wrong: read literally, "no earlier fix closed it" would treat it as wrong again.
- How far an answer reaches (#243): two versions reached too far. "A case that the answer lets back in" also covered a second case that code written for the answer can bring back and that the user never saw; so the answer settles only a case that it or its option names. "From then on" held also after an approver had the case refused again, so that the next comment could have it taken once more without a question; so the last word on the case decides, in place of a state that lasts. An approver can only refuse: letting a case in stays the user's. The `Ruling:` is written after the commit, since a later `--comments` call takes an answered finding with a `Ruling:` for closed.
- A rule of the form "when X, do Y" lists its entry points before the first edit (#105): in one run each of three rounds found another entry point that the rule missed. The line also names the steps each entry still does (#187): a read line moved to where a resume enters covered that entry, and let it skip the steps before the merge.

Why the commit is compared by content: reading alone takes a person's edit for the same finding, made before a cut-off, for the run's, and never sees lines saved between the last read and `git commit`. The blob id of the working file equals the committed one unless something changed it in between. The `Checked:` line says which commits need no second look; an amended one has a sha it does not name. After a cut-off nobody remembers the run's own later edits, so an id that changed since the last `Edited:` line is always a person's.

Why one raw listing of the whole commit: a check of the fix's own files misses a file that a pre-commit hook with `git add -A` staged, and ids, modes, new and deleted files each needed a command of their own.

Why the check runs again before the push and starts from the listing of unpushed commits: a commit that passed can be amended by a person before it goes out, and after a cut-off nobody knows the sha `git commit` printed. The listing starts at the first `Fixing:` line below the last `Done:`, so the commits ship-plan's tasks made are not judged, and `--first-parent --no-merges --not --remotes=origin` leaves out what a merge brought in and what is already published.

Why the run never takes a commit back (#91): three review rounds and a delta review each found another state in which its own `git reset` or `git restore --staged` undid a person's commit or staged version (a switched branch, an amend, a file a hook added, a resume). Holding the commit costs one question; a revert is no way out, because it leaves the line in the history that the push publishes.

Why a hold goes by the commit's files and not by its sha: a message-only amend or a `git pull --rebase` gives the same content another sha, and the person's line went out unread. So the hold ends only when no unpushed commit on the branch changes those files (`--full-history`: after a merge that took the base's side, a plain `git log -- <file>` leaves the commit out, and the push still publishes it). `Released:` records the end: the run's next fix of the same file would else look held. `Held:` is written before the `Not fixing:` lines: a cut-off between them would else leave a commit that looks settled. The command names the branch, because the user may be on another one when ship-plan polls.

Why a `Held:` commit holds the merge even when its fixes are only Suggestions: ending `clean` would lead to a push, which publishes the person's line.

Why the gates run on the commit: the rows with globs are picked from the commits since the last gated sha. Gates run before the commit would find no changed file, skip the tests of the fix, and record the sha of the commit before it.

Why `--no-ext-diff` and `--no-textconv`: with `diff.external` set, `git diff` prints no `index` line, or nothing at all; with a `textconv` filter that drops a person's lines (a notebook's outputs), it prints nothing, and `git log -p` does not show them either.

Why every fix waits while a commit is held: nothing can be pushed, and a comment that got no line and no reply would never be taken up again once the call ended with `Done:`.

Why a `Gated:` line names its red rows (#240): the line is written after every gate run, and ship-plan pushes and merges by the last one, so a cut-off after a red run left a commit that read as gated.

Why an open merge stops the skill (#240): the old text had no look for one. With a merge that a hook had refused, no file is unmerged, `git commit -- <files>` fails with "cannot do a partial commit during a merge", and the text then said to fix what the error names and commit again. A commit without the file list works there: it concludes the merge, with everything staged in it, and the next push could have published that. So the look comes before the first edit of each fix, every commit, merge and push, and first of all on a resume.

Why it is left to a person, and never aborted or finished (#240): the skill cannot tell whose merge it finds, and an abort would lose a person's resolution. ship-plan's section 5, step 2 aborts only a merge that it began in that same step. The cost: a merge that a cut-off call of the run's own left waits for a person too.

## Rounds: the goal, and how it is measured

Round 3 stays, in full (#232). In 3 of the 6 loops that reached it after #202 it found something that blocks, twice through an agent that no smaller panel had (`silent-failure-hunter`, `pr-test-analyzer`), and nothing beforehand told those loops from the three where it only confirmed the fixes. A round 3 that finds nothing is no failure. Its five agents cost $3.01 to $5.02 a run.

The figures from before 0.83.0 are of the first 7 loops after 0.77.0, all `balanced` risk diffs. The goal is read once at least 10 `balanced` loops have started after 0.83.0, over all loops since then:

| What | Before | Goal | Read with |
|---|---|---|---|
| `balanced` loops that reach round 3 | 6 of 7 | at most half | `node skills/analyze-run/scripts/ledgers.mjs --cut <time of the release> .`: `levels.balanced` of the row `from …`. Read it when no loop is running: one that runs may still reach round 3. A loop that was given up counts by the rounds it had |
| loops with a `Ruling: redesign` | 5 of 7 | at most a third | the same row: `redesign` of `loops`. It counts all levels: when `levels` names others than `balanced`, take their redesigns off by hand and divide by `levels.balanced.loops`. A loop's level is the one it ended at: that of its last `Reviewed:` or `Ruling: profile … → …` line, not of `Profile:`, where it started |
| loops where round 3 finds something that blocks | 3 of 7 | none set; it says whether round 3 is still worth it | `command grep -rlE --include=ledger.md '^Class: .* — round 3 — ' .superpowers/verify-and-fix .worktrees .claude/worktrees` (`command`, since Claude Code's own `grep` skips git-ignored files; a folder that does not exist only prints an error); the copies of one loop count once. Take off the loops from before 0.83.0 (#199, #202, #203, #221, and #232's own when it is listed) and those of other levels, as above. A finding that only waited, for a decision or a person's file, may have no such line; the third round of a `--comments` call has one too: take it off |
| cost of the review loop, median of the runs | $18.74 (5 runs: 13.31, 18.53, 18.74, 19.48, 36.47) | not higher | `node skills/ship-plan/scripts/usage.mjs .superpowers/ship-issue/<n>`: phase `4`, while the run's transcripts are still there |

Run them in the main checkout. The old goal, fewer than a third at round 3 (set in #202), was out of reach: with every repeat and every rule text added for a Suggestion gone, 3 of the 7 would still have got there. It was also set against loops of all levels, and `fast` ends after 1 round. When the goal is missed, the next thing to try is a fresh agent that lists each fix's cases, as the Spec stage has for a new rule.

## 6. When to stop and ask

- `settled`, with no answer, needs a branch that held what the line is about: a tool that a comment asks for and that was never added is absent from the start, and "the branch no longer holds it" would close a question that nobody answered.
- The stash and commit commands name only files that exist, each in a block of its own (#143): git refuses the whole list for one missing path, and one block pasted whole would run both. They also name a file that holds only the run's leftover edits: after `Not fixing:` it counts as a person's, so with only the others freed the fix would wait again. A hidden change is unhidden first, because `git stash push` does not see it, and in two calls: git keeps skip-worktree when one call has both flags.
- A waiting fix ends `not clean` whatever the round cap says (#143): at `fast` and `balanced` the cap would turn it into a follow-up, and the PR could merge without it.
- Round 5 still has Critical or Important findings: the design is likely wrong, and more patching will not help. That is still the rule at `thorough`.
- At `fast` and `balanced`, a lower cap that ended `not clean` on any finding would block nearly every push. So the cap round's blocking findings are fixed and gated, the loop ends, and what remains goes in the report as follow-ups with `clean`; a Critical left is still `not clean`.

Why the user's commands for a held commit name the branch and test its sha: the tree is clean, so a queue goes on to another branch, and a bare `git reset --soft HEAD~1` there takes back someone else's commit. The block unstages only the fixes' own files: for a file a hook added, `git restore --staged` replaces the version a person had staged with `HEAD`'s. It first checks that none of them is staged, or that selection would be lost too. `git push` is there because an amended or later commit gets no take-back, and the user would else have no way on.

## 7. Report

- The plugin's dispatch hook reads the last ledger line (`Done: …`) as "this run has ended". Under ship-plan it also reads the ship-plan ledger of the same folder name: `Phase: done` there ends this run too. A `Review:` line appended after `Done:` once the PR was merged had kept a finished run live for six hours (2026-11-10).
- A third-party flow without test credentials is the usual case for the Not tested section.
- A check the reader cannot see was skipped is worse than a failing one.
- The profile line (level, source, rounds of the cap, follow-ups left) and the level `Ruling:` lines show how deep the run reviewed: the default `balanced` is lighter than the old rules, and the reader must be able to see it. The three status forms do not change.

## 8. Self-improvement

- Never edit this skill's files: every repo uses them, and they are published from their own git repository.
- A blocker you got past but did not write down will stop the next run too.

## Runner mode (ship-runner)

- Nobody is watching a runner child.
