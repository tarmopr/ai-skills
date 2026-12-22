# ship-issue phase-spec.md: rationale

Incidents and reasons moved out of skills/ship-issue/phase-spec.md to keep it short. Read when changing a rule, not when running the skill.

## I0. Route: what already exists

Why a key is never taken from a branch this run did not start: it is someone else's work.

Why a ledger changed in the last 2 hours with a waiting last line counts as live: ship-plan's longest planned wait is 20 minutes, so a waiting ledger can stay untouched far longer than 30 minutes while its session is alive.

Why a live run stops this one: two sessions resuming the same run cause double reruns, merges and comments. A ledger older than the windows means the session died.

Why a worktree-isolated session stops when the issue's branch is in the main checkout: git does not allow the same branch in two worktrees.

Why a run asks for a fresh session: every step re-reads the whole conversation, so earlier work is paid for again at each step. #52's session started at 125,830 tokens against about 58k for a fresh start (the three runs named next; #59's comment gives 126k less the carried 67k, about 59k, and the issue body about 52k); #40 (58,638), #67 (59,082) and #59 (56,869) started near the fresh figure. #59's comment priced the carried 67k at about $1.8, 12% of the run.

Why the question offers "Continue here" and not only a stop: the earlier turns may hold this run's own input (a description the user gave, a spec they pasted), and the user knows whether it is still needed. Clearing without a choice could lose it.

Why the question is never asked in a queued run or a runner child: both start fresh and cannot answer one, so it would stall them.

Why the question is skipped when the argument names a ledger that already holds its `Asked:` line: after "Continue here" the unrelated turns stay in the session, so a resume in it would ask the same question again. The check is a file read, so it can run before the routing finds the ledger.

Why a ledger ending `Waiting: handoff …` is not live: its session stopped after writing the handoff, and the fresh session that resumes it often starts within the 30 minutes. `Waiting: seat` is exempt for the same reason (ship-plan-SKILL.md, "The run").

Why an ignored plan counts as committed: repos that keep plans local (I4 step 3) would otherwise fall through to "Anything less" on a resume at `Phase: I6`, which a 5-minute-cache boundary writes on every run. Why only once its `From ship-issue` block holds `Ruling:` lines: counted as committed from the moment it exists, an ignored plan matched the committed-plan rows before the `small` row (a plan the Spec stage wrote, not yet committed) and the `dispatched` row, so a `small` run with its I3 batch pending went to I5 with `[pending Q<n>` markers in the spec and I4 step 3's block never filled (#63 review). The filled block is what I4 step 3 leaves, in session and runner mode alike. `Ruling:` lines, not any lines: the empty block is a fenced code block whose fence lines are lines too, and I4 step 3 always copies at least the I0 and W rulings.

Why a run with no issue (`Tracker: none`) and a committed plan goes to I6 ("and either … or", so the no-issue case does not read as an alternative to the committed plan): I5 is skipped with no issue, so the row "A committed plan, the issue not yet updated" sent a resume at `Phase: I6` through I5 to phase-plan.md's "After the Plan stage" boundary, which handed off again: a loop on a 5-minute cache (#63 review).

Why `Phase: I6` on the ledger's first line also counts as I5 done: templates-issue.md's "Too big" fallback and jira.md's rejected-HTML fallback post the plan as a comment and leave the description without `## Plan`, so a resume at `Phase: I6` took the I5 → I6 row, posted the plan again and met the "After the Plan stage" boundary again, every time (#63 review).

## I1. The issue

Why the fail list is written out here rather than referenced to ship-plan's confidence test (phase-verify.md, section 3): it adds "needs a migration", which sizing and the `--small` resize rule in stage-prompts.md both use.

Why the route (`small`, design doc or `standard`) is chosen only here and never after a `Resize:`: a resized issue proved harder than its text said, so a raised size is plain `standard` ("A size may be raised, never lowered", I1). Why `standard (design doc)` keeps `standard` as its first word: the runner reads the size with `/^Size:\s*(small|standard)\b/` (`runner-phases.mjs:175`), so its verify child takes `Phase: verify` with no runner change; `runner-phases.test.mjs` guards it.

Why a repo path is checked against an anchored pattern and the base before it counts, and a URL is never fetched at I1: the issue's text is written by anyone who can comment, so a path or URL in it is data. The pattern and `git rev-parse --verify --quiet` keep a `..` or a shell character from reaching a command; the stage reads a URL itself under I2 step 2's whitelist and resizes when the document does not decide the change.

Why linked issues reach `issue.md` unread with GitHub Issues and not with MCP trackers: #58 measured 5.5k tokens of linked bodies in the session, and #59's body alone was 50k chars. A `gh` command appends its output to the file without printing it; a Jira or Linear tool result always lands in this context, and a subagent's MCP call is outside the skill's `allowed-tools`, so those are read here.

## I2. Research and spec: the Spec stage

Why the branch type is one of ship-plan's five even when the config lists others: ship-plan's pre-approved push patterns match only those five, and any other type makes every push prompt.

Why every PR the issue names is fetched now: an issue written minutes earlier can already be stale; it can describe a PR without a change the PR gained minutes before.

Why never a second worktree for the spec: a worktree-isolated session's stage cannot write to one or enter it.

Why a red base branch goes in the spec: a red base branch from someone else's work will fail this PR's checks too.

Why the session never re-checks the stage's research: that would load into this session the context the stage exists to keep out of it.

Why a linked `#<m>` is read as a PR first (the host's named PR's state): `gh issue view` also succeeds on a PR number, so a linked PR was appended as an issue and missed the open-PR rule (its head commit, its commits not on the base). Why every part of a reference passes an anchored pattern of its own before any use, stated once for every tracker: three review rounds each found another part (a URL's host, owner or name, a PR's head branch) reaching a shell unchecked, and a whitelist inside the `Tracker: github` clause left a Jira or Linear run's PR URL reaching `gh pr view` unchecked; one whitelist closes the class where a patch per path left the next one open, and a refused reference copies nothing. Why every line after the first Write is a shell append (`>>`, `printf '%s\n' '<line>'`): the Edit and Write tools refuse a file changed since it was read, so mixing them with `>>` forced a Read of `issue.md` that loaded the linked bodies into the session; a fixed line is built only from whitelisted parts, so no quote can end the `printf` argument, and a failed read writes `<label>: unreadable` with no stderr text copied. Why the run's own lines go to `links.md`, a file and not a marker inside `issue.md`: a comment can hold a line that looks like `<label>: PR, <state>`, and it can copy a marker too, while outside text gets into this file only as commit subjects, each after a commit id, so it cannot start a PR line (#74). Why it starts empty: a session that died before the dispatch does the step again, and `issue.md` is written anew while appended lines would stay, two states for one PR. Why the Spec stage re-checks only the PRs on the `<label>: PR, <state>` lines of `links.md` or in the ledger, taking `<n>` as digits only and always on the origin repository: `issue.md` holds outsiders' comments verbatim, and a PR number or repo read from that text reached `gh pr view` and `git fetch`. Why a reference that names `<Repo>` or `<host repo>` with the wrong type gets `<label>: not read` rather than `other repo`: the repo is right, only that read does not apply, and `other repo` misled. Why owner, name and host compare case-insensitively: GitHub's do, and a key naming `<Repo>` was otherwise logged as another repo. Why a `<host repo>` reference is labelled `<host repo>#<m>` when the two differ: a bare `#<m>` reads as `<Repo>`'s issue. Why a failed read is one line and the run goes on: a dead link is not worth a stop. Why another repo's line is built from the reference's parts (`<owner>/<name>#<digits>`): the comment's text is someone else's, and copied verbatim it carries whatever it holds into `links.md`, which the stage reads as the run's own lines. Why a URL's host is matched too: the same `<owner>/<name>` on another host (github.com against a GitHub Enterprise host) is another repo. Why a same-repo `…/pull/<m>` URL counts as `#<m>`: it names the same PR, and the PR check then applies.

Why no `allowed-tools` line was added for the `printf … >>`, `git ls-files` and `rm` commands of I2 (#74, measured with `claude -p` in a scratch repo): what is checked for a `>>` is its target, so a `printf` rule does nothing, and in `acceptEdits` mode only the `git -C <checkout> ls-files` form prompted, so step 6 runs it without `-C`. A wildcard rule for the `-C` form also let `-c core.fsmonitor=<script>`, which runs a program, through. In `default` mode every file write asks, the ledger's first, so a line for these commands would not make a run unattended there.

Why a design row's `Status: done` report whose `Risk paths:` is not exactly `none` counts as a resize, and only after the `Status:` check: the design row's cheaper seat must never decide a risk path, and a glob, empty or missing value fails closed, since a cheaper seat on a risk path is the costly error and an extra Opus dispatch the cheap one; a report that is not `done` (wrong checkout, blocked) has no trustworthy `Risk paths:` line, and taking it as a resize wrote a permanent `Size: standard` (#61 review). Why its plan file is deleted: no uncommitted plan file that the risk-path rule rejected is left behind for a later step or run to pick up. Why only a path the run built, and only when untracked: a report's `Plan:` line is stage output from a stage that reads untrusted issue text, so a report naming `CLAUDE.md` would otherwise delete it (#61 review); a file that fails the guard stays, with a `Lesson:`. Why exit 1 exactly: `git ls-files --error-unmatch` exits 1 for an untracked path but 128 for a path outside the repo, and "fails" took both as untracked (#74). Why the redo is mode `new`, also after a revise: mode `revise` researches only where an answer opens new ground, so the research a cheaper seat did on a risk path would stand; mode `new` redoes it; the user's answers stay settled, but the design row's own rulings are voided by a ledger ruling (a stage reads every `Ruling:` line as settled, so the void must be one too), and `Phase: I2` makes a resume after a crash redo the stage through I0's `dispatched` row, not a revise from I4 step 0. Why any resize voids an earlier combined plan: a base-moved revise (I4 step 0) can resize a run whose small or design row already wrote a plan, which would otherwise stay on disk and in the ledger's `Plan:` field (#61 review).

Why a missing `Risk paths:` line is written `missing` and gets `thorough`'s seat: fail closed, for the same reason; a stage that dropped the line may have touched a risk path.

Why evidence.md is the stage's to read: the stage prompt reads it, and #58's session read it too, 9.3k tokens for a file only the stage uses.

## I3. The one question batch

Why the answer line is `/ship-issue <KEY-n> <your answers>` (with `--session` under `Mode: runner`): that form restarts the skill, renews its pre-approval (a plain reply clears it), and resumes from the ledger.

Why the issue is updated as soon as answers arrive, links included: the user reads the issue to see where the run stands; a dependency that is only in the ledger is invisible to them.

Why the I3 batch is a numbered message and never `AskUserQuestion`: a pending call holds the turn on a large context until the person answers, which is the cache rewrite long-waits.md exists to avoid (#63, docs/rationale/ship-plan-long-waits.md).

Why the long-waits.md pointer comes after "Empty batch: ask nothing" and applies only with a batch to send: with no question long-waits.md skips steps 1–3 and still hands off and stops, so an unconditional pointer stopped an empty-batch run before I4 (#63 review).

Why I3 asks the Slack channel as an item of the numbered batch, not in *Choose the channel*'s own `AskUserQuestion` call: that call blocks the turn before the batch is posted and handed off, the large-context wait long-waits.md removes; slack.md and ship-plan's pre-flight keep the blocking call, since pre-flight comes on a fresh session's context (#63, PR review). Why the posted batch comment leaves out the Slack options: they come from `slack_search_channels` over public and private channels, and the comment goes to the tracker or PR, which anyone can read on a public repo; the session's message, the ledger and the handoff stay local. Why the options live only in `<ledger dir>/slack-options.md` and the `Asked:` line names letters: I4 step 3 copies every `Asked:` line verbatim into the plan, which is committed, or appended to the issue at I5 when it is ignored, so option names (private channels, the ones nobody picked too) were published; `.superpowers/` is excluded from git and never posted. The file keeps each id, so the resumed run writes `## Slack` without searching again (#63, PR review). Why the comment with the answers leaves the channel out too, and the ledger's lines name none: the question tells the user that readers of the repo see the name, not readers of the tracker, and an "Other" name that is never found is recorded nowhere else (#74 review). The posted placeholder names `slack-options.md`, where the options are, for the session and for a runner's watching session alike.
