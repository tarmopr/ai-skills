# Ship an issue: spec phase

Sections I0–I3 of [ship-issue](SKILL.md). Everything in SKILL.md applies here.

## I0. Route: what already exists

**Start in a fresh session.** When this conversation holds turns from before this invocation that are not this run's (another task or issue; not this run's own earlier turns or a compaction summary of them), ask with `AskUserQuestion`, after SKILL.md's config and log reads and its `printenv` checks, before anything else in I0 (the log copy, the routing): "This session already holds earlier work, which every step of the run would re-read. Start the run in a fresh session?" Options: "Clear and rerun (Recommended)": stop and say "Run `/clear`, then `<the same command>`."; "Hand off first": run the `handoff` skill for the earlier work, then stop with the same line; "Continue here": go on. Never in a queued run or a runner child (they start fresh), and not when the argument's first word (with the flags removed, as "Read the argument first" says) names an existing `.superpowers/ship-issue/<dir>/` ledger, in this checkout or one `git worktree list` shows, that already holds this question's `Asked:` line (a file read, possible before the routing). Record the answer as an `Asked:` line once the ledger exists.

**Under `## Logs` `Location: local`,** when the store holds no log, copy the tracked logs into it first, as [`## Logs`](../ship-plan/config-format.md#-logs) says.

**Read the argument first,** without a `--runner`, `--session`, `--small`, `--follow-ups` or `--profile <level>` flag at its start or end (SKILL.md's "Runner or session"; the same words inside the text are text):

- **Its first word names an existing `.superpowers/ship-issue/<dir>/`** (an issue key as file names write it, so GitHub Issues' `#<n>` names `<n>/`; or with no issue the slug) in this checkout or one `git worktree list` shows: this is a resume, and the rest of the argument is answers. Record each as `Asked: … — <answer>` and a `Ruling: user <date>`, then continue from the ledger's first line.
- **An issue key** (the tracker's *Issue keys*): that is the issue.
- **Anything else** is a description, with no key yet: go to I1.
- **No argument:** take the key (with no issue, the slug) from the current branch name, but only if this skill's ledger for that key exists in this checkout; otherwise ask the I1 question. Never take a key from a branch you did not start.

With a key, take the first matching row. The issue's status comes from the tracker's *Read an issue*; with no issue, the first row does not apply:

| Found | Go to |
|---|---|
| Issue in status category Done (done, canceled, duplicate) | Stop and report. Ship nothing. |
| **A live run:** a ship-plan or ship-issue ledger for it, in any checkout (`git worktree list` shows them), changed in the last 30 minutes (`stat -f %Sm <ledger>` on macOS, `stat -c %y <ledger>` on Linux), or in the last 2 hours with a last line saying it is waiting (a sleep, a CI watch). **Not live:** a ship-issue ledger whose last line is `Waiting: batch …` and this run brings the answers; a ship-issue or ship-plan ledger whose last line is `Waiting: handoff …` (its session stopped after a handoff) or `Waiting: seat` (its session paused on the wrong model or effort) | Stop and report: another session holds it. Older than that: resume, and write a `Lesson:`. |
| The issue's branch is checked out where this session cannot work: a worktree-isolated session, with the branch in the main checkout | Stop and report: "resume with `/ship-issue <KEY-n>` from a session in `<that checkout>`". |
| A ship-plan ledger for the issue's branch, or an open PR for the issue (the host's *Find open PRs*: by search for `<KEY-n>`; with no issue, the branch's own PR) | Invoke ship-plan **with no argument** but `--session` (and I6's `--profile <level>` and `--follow-ups`), or with the user's answers and those flags if this run was started with some. It resumes from its own ledger. |
| A committed plan for the issue, and either the issue description already holds its `## Plan`, the run has no issue (`Tracker: none`) or this skill's ledger's first line says `Phase: I6` | I6 |
| A committed plan, the issue not yet updated | I5 → I6 |
| This skill's ledger: its last `Stage:` line is `Stage: plan done <path> — combined with spec (small)` or `… — combined with spec (design doc)`, that plan not yet committed (a `small` or design-doc run cut off before I4) | I3 if the spec holds a `[pending Q<n>` marker or a batch waits, else I4 |
| This skill's ledger: its last `Stage:` line is `dispatched`, with no `done` after it (the session died during a stage) | Dispatch that stage again, same mode; it overwrites the file |
| A spec holding a `[pending Q<n>` marker | I3: the batch, or the answers this run brings |
| A spec with no plan | I4 |
| Anything less | I1 |

A spec or plan "for the issue" is a file under `docs/superpowers/specs/` or
`docs/superpowers/plans/` whose name contains the key in either case (with no issue, the slug). Do not redo approved work. An existing spec or plan counts as approved. A plan that `git check-ignore -q <plan path>` says is ignored counts as committed once its `From ship-issue` block holds `Ruling:` lines (I4 step 3 fills it and leaves the plan uncommitted); before that it counts as not committed, so the `small` and `dispatched` rows match first.

## I1. The issue

Every tracker call is made as the tracker's file says. A tracker call that fails is parked with its exact error in the I3 batch, as the tracker's *Auth* says, and nothing that needs the issue starts until it is answered. Only `Tracker: none` runs without an issue.

- **`Tracker:` undecided** (no `Tracker:`, no `## Jira`, no `## Linear`, no `## GitHub Issues`): ask "Which tracker does this repo use?" (templates-issue.md) **before anything else in I1, and wait for the answer.** Write it as `Tracker: <jira, linear, github or none>` in the config's `## Repo`, with the tracker's section drafted from the issue question (the tracker's *Where a new issue goes*), committed on the feature branch with the first commit this run makes (with `## Slack` when I3 asked too). A drafted config gets it inside the draft instead. Then read `../ship-plan/trackers/<tracker>.md`, unless the answer is `none`.
- **`Tracker: none`:** there is no issue and no issue question; the PR is the record. With no description given, ask "Describe the problem". Then go on with the slug (The ledger), and skip I5.
- **Issue key given:** the tracker's *Read an issue*: the issue with its comments. Note the issues it links, as the tracker defines them (GitHub Issues: those the body or the comments name, and the parent the body names), but read none here: I2 step 2 appends them to `issue.md` unread. **With Jira or Linear,** whose tool output always lands in this context, read the linked issues here; I2 step 2 writes them in.
- **Description given (no key):** ask the "Issue question" (templates-issue.md) **before continuing**, without the "No issue" option, and wait for the answer. Its candidates come from the tracker's *Find an issue*, and the places a new issue can go from the tracker's *Where a new issue goes*. Nothing else starts until the run has a key.
  - **An existing issue chosen:** continue as for a key given.
  - **A new issue:** create it as that question says (the chosen place and related issue), with two deliberate differences from "New issue": the description is only the template's problem paragraph, as the user described it (I5 adds the plan), and you set **no assignee**. ship-plan's section 1 sets it, and the start status, when work starts.
- **Neither key nor description given:** ask first, with `AskUserQuestion`: "An existing issue (give the key)" or "Describe the problem". A description then goes through the issue question above.

With I0's fresh-session question, these are the only questions asked before research.

**Size the issue,** from what I1 read; it picks the Spec stage's `## Models` row (I2 step 4):

- `small`: the change stays in one module or service; the issue says what to change, or it is a bug with a reproduction; and it needs no migration, widens no access, changes no money and adds no public contract (a route, an event, a schema). Configuration values, documentation, a rename, a flag, a validation rule or a step order are `small`. A value the issue does not give is a question for the batch, not a reason for `standard`;
- `standard`: a change across modules or services, a new public contract, or anything on the fail list: it widens access, changes money, needs a migration, or does something a follow-up commit cannot undo.

**`--small` given** (SKILL.md's "Runner or session"): the size is `small`, whatever the criteria above say. Write `Size: small — user: --small`. The Spec stage then returns `Resize:` only for the fail list (above); a change across modules or a new public contract stays `small`, with a `Ruling:` naming it.

Write `Size: <small|standard> — <the issue's words that decide it, quoted>` (or `Size: standard (design doc) — …`, as **The level** below says) in the ledger once the checkout is chosen. A size may be raised, never lowered: a `small` Spec stage that finds the change is `standard` returns `Resize:` (I2 step 6).

**The level** for this skill's stages: this run's `--profile <level>`, else the
ledger's last `Profile:` line, else the config's `Profile:`, else `balanced` (an
unknown value is `balanced`; profiles.md *Resolving the level* steps 1–3); no
downshift. Read profiles.md's `## Levers` alone, `sed -n '/^## Levers$/,/^## Round cap$/p' <skill dir>/../ship-plan/profiles.md`
(`<skill dir>`: this skill's base directory), with the config's `## Profile`
rows applied. **A design doc:** when the level's
**Design-doc fast path** is on and a `standard` issue's text as I1 read it links
a design doc for this change (a repo path or a URL to a document that describes
it) or names its seam (each file, section or function the change edits, and what
changes there), write `Size: standard (design doc) — <those words, quoted>`.
A repo path counts only when it matches `^[A-Za-z0-9._/-]+$`, holds no `..`, and
`git rev-parse --verify --quiet origin/<base>:<path>` finds it (`<base>:<path>`
with no `origin` remote); a URL is not fetched here (the stage reads it, and
resizes when it does not decide the change).
Never with `--small`, and never after a `Resize:`: a raised size is plain `standard`.

Then choose the checkout (section W) before writing anything.

## I2. Research and spec: the Spec stage

1. **Branch,** once the issue key is known: `git switch -c <branch> origin/<base>` in the checkout chosen in section W (in a new worktree, from its detached `origin/<base>`), named by the config's `Branch:` pattern: `<type>/<KEY-n>-<slug>`, the key written as the tracker's *Issue keys* says (with no issue, `<type>/<slug>`). `<type>` is one of ship-plan's five (`feature`, `fix`, `docs`, `chore`, `refactor`), even when the config's pattern lists others such as `test`. Never a username prefix, and never the local base branch.
2. **Hand the issue over on disk** in `<ledger dir>/issue.md`; the stage reads it there and needs no tracker access. Write it once: the issue as I1 read it (description, comments) or the user's description, with Jira or Linear also the linked issues I1 read. Every later line is a shell append: a command's output with `>> <ledger dir>/issue.md`, never printed, or a fixed line with `printf '%s\n' '<line>' >> <ledger dir>/issue.md`, built only from checked parts, so no quote can occur. **When the issue has a parent,** its sub-tasks that the tracker's *Read an issue* finds, looked up now (once the base commit date is known), go in too: with Jira or Linear in the Write, with GitHub Issues appended. **Then each reference the issue names or links, with any tracker:** `#<m>`, a key `<owner>/<name>#<m>`, a URL `https://<host>/<owner>/<name>/issues/<m>` or `…/pull/<m>`, or on Azure DevOps `<host repo>`'s web URL then `/pullrequest/<m>`. Before any use, `<m>` must match `^[0-9]+$`, `<owner>` `^[A-Za-z0-9-]+$`, `<name>` `^[A-Za-z0-9._-]+$`, `<host>` `^[A-Za-z0-9.-]+$`; a reference with a part outside its pattern gets the line `reference refused`. `<host repo>` is the origin repository as the host's *Repo identity* writes it (host-prefixed on GitHub Enterprise); `<Repo>` is the tracker's with `Tracker: github` (as its intro says), else `<host repo>`. A `#<m>` names `<Repo>`, a key `<owner>/<name>` on `<Repo>`'s host, a URL `<host>/<owner>/<name>`; compare case-insensitively, a repo without a host prefix being on `github.com`. The `<label>` is `<host repo>#<m>` for a `<host repo>` reference when the two repos differ, else `#<m>`. The first rule that fits applies: naming neither repo, the line `<owner>/<name>#<m>: other repo, not read` (from a URL, `<host>/<owner>/<name>#<m>`); naming `<host repo>`, not an issues URL, the host's *Find open PRs*, a named PR's state, with `<m>` as `<n>`: a PR gets the line `<label>: PR, <state>`, and an open one also its head commit and its commits not on `<base>`, appended, or the host's line for a refused head branch name; a failed read goes on to the next rule; with `Tracker: github`, naming `<Repo>`, not a pull URL, `gh issue view <m> -R <Repo> --json number,title,body,state,labels,milestone,assignees,comments >> <ledger dir>/issue.md 2>/dev/null || printf '%s\n' '<label>: unreadable' >> <ledger dir>/issue.md`; any other, the line `<label>: not read`. The same applies when this run creates the issue (I1): fetch the related PR's head right before writing its Context, and describe what the head holds, not what the PR's title says.
3. **Where the spec lives,** written into the ledger's first line as `Spec: <path>` before the dispatch: `<checkout>/docs/superpowers/specs/<yyyy-mm-dd>-<KEY-n>-<slug>-design.md`, committed on the feature branch, never in a second worktree. The key in a file name (the spec, the plan) is written the way the config's `Branch:` pattern writes it; titles, commit subjects and text keep the tracker's form.
4. **Dispatch the Spec stage** by stage-prompts.md's `## Dispatch` section, read alone with `sed -n '1,/^## Spec stage$/p' <skill dir>/stage-prompts.md` (`<skill dir>`: this skill's base directory), never the whole file: the stage reads the rest. Mode `new`, with `<spec path>` from step 3, with the `Spec stage (small)` row of `## Models` when the ledger's last `Size:` line says `small` (default `sonnet`, `high`), the `Spec stage (design doc)` row when it says `standard (design doc)` (default by profile: profiles.md **Model defaults** at I1's level), otherwise the `Spec stage` row (default `opus`, `high`); its builder check runs at the `Spec check` row (default `sonnet`, `high`). **A `small` row runs light** (the prompt's "Row small" section): a short research budget, one approach, no brainstorming skill and no builder check, a short spec, and the plan written in the same dispatch when no question is left, so I4 dispatches no Plan stage. **A design row runs combined** (the prompt's "Row design" section): research checked against the doc, no brainstorming skill, one builder check, and the plan written in the same dispatch when no question is left, so I4 dispatches no Plan stage. It researches (code, history, the running system, read-only, by evidence.md, which the stage reads; this session does not), records the baseline, drafts the approaches, rules where the confidence test passes, and writes the spec with each open choice marked `[pending Q<n>: …]`.
5. **Meanwhile, check the environment** for the later ship-plan run yourself: the Prerequisites (can they run in the chosen checkout?), auth (the host's *Auth check* (the auth status only, not your login); the tracker's *Auth*, unless the tracker is `none`; any auth check a Prerequisites row or `## Evidence` names), and **the base branch's last CI runs**: the host's *Find the base-branch run* (the base branch's last runs). A red base branch from someone else's work goes in the spec (step 6); ship-plan section 5, step 2 says how the run handles it. A command that would write to a shared environment goes in the batch instead.
6. **Take the report in.** A `Resize: standard — <reason>` line (a small-row stage that found the change crosses modules, adds a public contract or hits the fail list, or a design-row stage that found a `## Risk paths` file, the fail list or a doc that does not decide the change or cannot be read; it wrote no spec): write `Size: standard — <its reason>` and dispatch the Spec stage again, mode `new`, at the `Spec stage` row. A plan an earlier `small` or design-row report wrote is then void: delete that file only when it is a `<plan path>` this run built for a dispatch (under `docs/superpowers/plans/`, dated as that dispatch's `Stage: … dispatched <date>` line; the path built at dispatch, not one taken from a report) and `git -C <checkout> ls-files --error-unmatch <plan path>` fails (untracked); otherwise leave it and write a `Lesson:`. Then clear the first line's `Plan:` field. A design row's resize (this, or the risk-path rule below) also writes `Ruling: design-row stage rulings void — <the resize reason> — the Spec stage decides again the Ruling: lines copied from design-row Spec stage reports; Ruling: user and Asked: lines stay settled` and sets the first line's `Phase:` to `I2` before the dispatch. `Status:` other than `done`: a wrong checkout is a bug in this run (fix the path and dispatch again); `blocked` goes in the batch. **A design row's `Status: done` report whose `Risk paths:` is not exactly `none`** (a glob, empty or missing; mode `new` or `revise`) counts as a `Resize:`, in mode `new` or `revise`: write `Size: standard — touches <its value, or missing> (## Risk paths)`, take no `Plan:` path from it, write no `combined with spec (design doc)` line, void its plan and any earlier one, and resize as above (void ruling, `Phase: I2`, mode `new` at the `Spec stage` row). Otherwise check its `Skills:` line names the stage's required sub-skill (`superpowers:brainstorming` for the Spec stage in mode `new` at the `standard` row, none for the `small` or design row's spec, `superpowers:writing-plans` for the Plan stage); if it does not, write `Lesson: <stage> stage did not call <skill> — the stage prompt's REQUIRED SUB-SKILL line`. Write a Spec stage's `Stage: spec done` line with ` — risk paths: <its value>` (SKILL.md's ledger format): `none` only for an exact `Risk paths: none`, any other value as the report gave it, an empty or missing one as `missing`; a missing line also gets `Lesson: Spec stage report had no Risk paths: line — the stage prompt's report template`. Then copy its `Ruling:`, `Parked:` and `Lesson:` lines into the ledger, its `Q<n>` lines into the I3 batch, and the step 5 findings into the spec. Check the file it names exists, then commit the spec on the branch. **A report with a `Plan:` path** (a `small` or design row): check that file exists too, write its path into the ledger's first-line `Plan:` field and `Stage: plan done <path> — combined with spec (small)` (for a design row `Stage: plan done <path> — combined with spec (design doc)`) after the `Stage: spec done` line, and check its `Skills:` line names `superpowers:writing-plans` as well. That plan was written before the step 5 findings: copy them into its "Close-out notes for ship-plan" too. Never re-check its research yourself.

## I3. The one question batch

Collect every question the rest of the run could need, then ask them together.

1. **Design decisions:** the Spec stage's `Q<n>` lines, as it wrote them. It already applied ship-plan's confidence test (section 3); don't re-rule them here.
2. **What ship-plan's pre-flight would ask** (ship-plan section 0, steps 1, 6 and 8, and its authorization section): a draft config; the exact allow lines (`Bash(<command>)`) for every gate and Prerequisites command, in a permission mode that prompts; hosted sign-ins for `## UI testing` (a `Hosted URL:` one only if `## Allowed` lacks `Sign in on Hosted URL: test users`); a merge that `## CI` `Merge deploys to:` names and `## Allowed` doesn't cover (ship-plan section 5, step 3); a drafted tracker section (`## Jira`, `## Linear` or `## GitHub Issues`); **the Slack channel, if neither the config nor `.claude/ship-plan.local.md` has `## Slack`**: **When `## Slack` is missing from the config and from `.claude/ship-plan.local.md`, read [notifiers/slack.md](../ship-plan/notifiers/slack.md) and choose the channel.** Find its options as the notifier's *Choose the channel* says, but ask it as one item of this numbered batch, never in its own `AskUserQuestion`. Keep its options only in `<ledger dir>/slack-options.md` (local, never posted or copied), one line per letter, `<letter>: #<name> (<id>)`, the recommended first. The message to the user may show the names; the item's `Asked:` line names only the letters and that file (`Asked: Slack channel for review requests (options A–<last> in slack-options.md, recommended first) — pending`), and the posted batch comment carries this item without its options, as "Slack channel for review requests: options in the run's local `slack-options.md`". Record the answer as that section says (its `Asked:` and `Ruling: user <date>` lines), taking the chosen letter's channel and id from `slack-options.md` (an "Other" name is resolved with the same search, as that section says), written to the committed config only: commit `## Slack` to the config on the branch with the next commit this run makes; and anything on the "does not authorize" list. Ask them now, so ship-plan's pre-flight has nothing left.
3. **Environment decisions** (section W) that could not be settled.
4. **Standing answers** remove questions. Apply them first; one the current repo or config contradicts is `— failed` and removes none.

Send one numbered message: each question with its options, the recommended
first, marked "(Recommended)". End it with: **"Answer with `/ship-issue <KEY-n>
<your answers>`. I'm carrying on with everything that doesn't depend on it."**
With `## Runner` `Mode: runner` (a session-mode run there, SKILL.md's "Runner
or session"), the form is `/ship-issue <KEY-n> <your answers> --session`.
Carry on meanwhile with everything the
answers don't block. **Empty batch: ask nothing.** **With a batch to send, read [long-waits.md](../ship-plan/long-waits.md) and do its *Before a wait for a person*.** Each answer becomes a
`Ruling: user <date>` line. **A scope cut** (an answer, or any `Ruling:` of this run) that leaves one of the
issue's acceptance criteria to later work also gets
`Parked: "<criterion>" is left for later — leave the issue open until <the repo or part>
delivers it (recommended), or drop the criterion — the issue's done status`; ship-plan asks it
at close-out, and the issue stays open meanwhile. Answers to `Q<n>` lines go into the spec through
the Spec stage in mode `revise` (same `## Models` row), never by editing the
spec here; commit its result.
A `small` or design row's revise also writes the plan, or updates one it wrote; take
its report in as I2 step 6 says.

**As soon as the answers arrive, before the revise stage,** update the issue
(skipped with no issue); I5 adds only the plan:

- the tracker's *Comment*: the questions and the answers, one line each.
- **An answer that makes this issue wait for another issue or PR** ("wait for #<n>", "after ENG-123 merges"): link the two at once, as the tracker's *Link two issues* says for an issue that waits. A PR without its own issue: link the issue its branch or title names. Say in the comment what this issue waits for.

**A question found after the batch** is itself a lesson. Rule on it if the
confidence test passes. Otherwise, if it blocks the spec or plan, ask it
alone, with the same answer line, as [long-waits.md](../ship-plan/long-waits.md) says. If it doesn't block, carry it into ship-plan
as `[needs a decision]` in the plan. Either way, write a `Lesson:` naming the
research step that would have caught it.
