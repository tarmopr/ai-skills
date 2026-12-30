# ship-issue stage-prompts.md: rationale

Incidents and reasons moved out of skills/ship-issue/stage-prompts.md to keep the stage prompts short. Read when changing a rule, not when running the skill.

## Dispatch

Why the session reads only this section: four measured runs (#67, #59, #52 and #60) read the whole file (13-18.6k chars), then pasted 3-7k-char filled templates as the stage prompts, and every later step re-read both (issue #60, E1). The session needs only the preamble and the short prompt, so its `sed` range stops at `## Spec stage`.

Why the stage reads the whole file, though its own research rule reads no file over 300 lines whole: the file is read once in the stage's fresh context, so a range would cost more in rules to keep than it saves.

Why the short prompt names the repo's override file: the stage, not the session, now reads the stage text, so a repo override of stage-prompts.md reaches the stage only if the prompt names it. Why "the whole fenced block": the Spec stage's block holds its own `##` lines (`## Row small …`, `## Research …`), so "its section" could be read as ending at the first of them. Why issue.md is data: an issue's text is written by anyone who can comment.

Why `## Dispatch` is pinned: the session's range ends at `## Spec stage`, and a missing or renamed heading would make `sed` print the whole file, or nothing.

Why the links to stage-prompts.md went: a link invites a whole `Read`, as the #67 and #60 sessions did with ship-plan's SKILL.md.

Why each stage's values are listed by stage: the older line "Leave out a value the block does not use (… blockers for the Spec stage …)" was read as leaving blockers out of the Plan stage too, which uses it for its Scenarios commands (issue #112). The `small` and `design` Spec rows write the plan in the same run, so they get it too; the older line left it out of them as well. The check before dispatch catches a value left empty.

Why the session runs `pwd` before each dispatch (#218): a subagent starts in the session's folder. In #202's run the session had run `cd` into its ledger folder, so the Spec stage stopped on its own checkout check and had to be sent again. The stage's check stays: it is what keeps a stage from writing in the wrong place. Why a folder inside the checkout counts too: the ledger folder is one, and there `git rev-parse --show-toplevel` still prints the checkout. Why not section W: it picks a place for a new run, so from the wrong folder it would branch there or make a second worktree. Why the block is never ruled away: no ruling puts the session in the right folder, and a stage sent all the same stops at once.

## Spec stage

Why every PR the run depends on is re-checked: A PR can merge or move while the run waits on the batch.

Why a PR number from the ledger gets the digit check and the origin repository too (#74): the ledger's lines can quote what a stage read in issue text, so a number there gets the same checks. The older line took `<n>` from the label's digits, and a PR the ledger names has no label. Why a state that could not be read is a `Ruling:`: "nothing changed, write nothing" was the nearest rule, so a network error passed as an unchanged PR. Why an unverified head keeps the state just read: `gh pr view` did answer, and a PR that has merged must not be described as open because its head could not be fetched. Why a `#<n>` that is no PR is skipped: with GitHub Issues as the tracker the ledger's `#<n>` is often an issue, the run's own too.

Why a linked issue or PR that was not read is said (#105, #155): a failed read left its `unreadable` line in links.md and no step said what to do with it, so the spec could be written as if nothing were linked; work that builds on it or waits for it cannot be designed without knowing what it holds.

Why the linked issues are listed and not read whole (#155): in #105's run they made up most of a 93,696-byte issue.md, mostly closed issues' plans that the work did not need. The list shows each number, state and title, so an issue that the text barely mentions but that covers part of the work is still opened. `jq` and not `grep` for GitHub Issues: `gh` prints each issue as one line of JSON, which a line range cannot cut. Why the read says where it cut a plan and lists the headings after it: ship-issue appends `## Done when` after `## Plan`, and a cut that says nothing would hide it. Why the issue's text is marked with `| ` and comments print as JSON: in plain text, either can hold a line that looks like another person's comment. Why the unopened issues are named in a Ruling: a wrong skip then shows in the report.

Why a claim about the past needs a record here too (#218): only the Plan stage had the rule. In #202's run the spec supplied text for a file with a count of eight where its source had nine items, and with an event that no record showed. Why the claim may stand in the spec as somebody's words: an issue often is the only source for the problem it reports, and the spec must be able to state that problem. Why it stands before `Mode:`: a `small` or design row and mode `revise` skip or shorten the research section, and they supply text for files as well. Why the user's own answer counts as a record: the ledger's `Asked:` lines are settled, and without it a fact the user had confirmed would be left out of the file they asked for.

Why the stage ends its turn to wait (#224): nothing said how a report arrives. Of the 34 agents that Spec stages started in this repo's transcripts (2026-12-05 to 2026-12-30), 22 reports arrived after the stage had ended its turn and woke it, 11 while it still worked, and 1 with the call; none was lost, so a "done" file would add a second channel for nothing. Counted apart from that, the stage slept or read the agent's transcript in 12 of the 34. In a headless probe (`claude -p`, 2.1.358) the call returned the report itself. Why the `Waiting for` line is no stage report: the session takes that for the stage's result. Why a failed agent is sent once more: spec-probes.md said so for the failure-case reader only, and nothing said what to do without a builder check.

## Research (mode new)

Why the ~80 tool-call budget: A spec stage once ran 240 turns and filled its context.

Why generated code is checked against architecture rules: Generated code breaks rules too (a generated `public` class in a project that allows one public type), and finding it here costs a spec line instead of a plan rewrite.

Why a claimed reference is read in the target's own manifest: a spec once said a test project already referenced a shared test package because a sibling project did; the target lacked it, and the plan had to add it.

Why a removed read lists the rules it held (#155): #105's spec stopped a whole-file read, and one safety rule stood only in the part no longer read (an override may not widen what a run may do). Nothing said so, and the change dropped it until a later check restored it.

Why a change that moves rules gets its own checks (#187): that change split two phase files into eight more. Only a scratch run of the split showed which passages the normal path also uses, and the real sizes. The builder check then found 15 wording defects and 5 unclear pointers, mostly "above", "below" and "that step" that pointed nowhere after the move. The spec's "check here, rest there" left out the outcome where the command fails. A read line inside step 3 was reached too late for a resume, and once it stood where the resume enters, an authorized resume skipped the steps before the merge: two review rounds went into that one rule. Why the list names the steps: naming only the entry points passed the first fix.

Why the spec says how a subagent reads rules (#187): the rule that drops an override line which widens the run stands in SKILL.md, which only the session has loaded, and nothing said what happens when the subagent cannot read its file or dies.

Why rolled-back probes are allowed on a local database other sessions share: a Spec stage proved policy shapes, call counts and planning cost with rolled-back DDL and test rows, which made the spec exact (issue #112). The prompt said only "nothing to any shared environment", so it was unclear whether that was allowed. One script in one call, ending in ROLLBACK, bounds how long the probe holds its locks: a lock timeout only bounds the wait to take one, and a transaction left open between tool calls would block other sessions for as long as the stage pauses (PR #113 review). The statement timeout bounds a slow query inside it. A rollback does not undo everything: a sequence advanced by an insert stays advanced, which harms no other session; a call that leaves the database is not undone at all, so it is a question. The note in spec-notes.md lets the run see what was done. A write that commits would change what other sessions test against, so it stays a question.

## Acceptance checks

A first spec once required "merge-tree reports none" against a PR that already conflicted on the base, and a `\.StartAsync\(` grep that matched the very helper calls the spec meant to allow.

## Design and spec

Why the builder check reads supplied sentences in their paragraph (#155): #105's spec was a standard one, and its replacement text had an inverted "does", a `sed` example with no file and a read range without the section list it depends on. Each looked right alone. The check's own prompt, from superpowers:brainstorming, says to skip wording, so the added task says that it counts anyway; the number of sentences shows that the task was done.

Why tests are sized to the change: A first spec once put two configuration values in Helm charts and tested them with a hand-written YAML reader; the reader took eight review rounds, and the user's review moved the values to `appsettings.<Environment>.json` and dropped those tests.

Why nothing is left as "the builder's call": each task's implementer sees only its own task, so a choice the spec leaves open is ruled on in the Plan stage without your research. A spec once left four, and the Plan stage had to rule on every one.

Why the design names a test per guard (#105): the rule stood in the Plan stage only, and a run's spec left two guards of a new rule with no test that fails without them; the Plan stage had to add both.

Why the spec names the existing tests a change breaks: a spec once missed four tests that pinned a rule it replaced and two that mocked a whole module which got a new import; the Plan stage and an implementer each had to find them and rule on them (issue #141).

Why a rule on what is sent out lists its channels (#162): #158's spec kept a secret out of a Slack message's text. Review then found that it could still get out through the link's preview and through files someone had already staged for the commit (both Critical), and that the other final reports did not name where it stood.

Why stopping and asking comes before undoing git state (#162): #91 designed an automatic take-back of a commit, and three review rounds and a later check each found new Critical or Important findings in it. It was replaced by a check that holds the push and asks.

Why a rerun scenario's prompt is read (#162): #91's spec said no `Pass if` line changes, but two prompts lacked the `Lesson:` line its new rule reads, so their reruns would have failed for no fault of the skill.

Why each pass line needs a question, and each claim a run (#187): the spec's scenario table gave pass lines that no question asked for, and its claim that a repo override still reaches the upkeep writer had no run at all. The Plan stage had to add both.

Why commit order is checked: A spec once put a new constant after the commit whose test reads it.

Why a new technology fails the confidence test until the user has said yes to it (#202): a follow-up commit can undo it, so the test let it through, and the user would learn of a new language or framework only from the PR. The definition stands only in ship-plan's phase-verify.md: with three copies, one review round found gaps in each.

Why the stage's list of what counts as a yes names answered lines beside the `Ruling:` for a tool asked for by name: a yes in a form that the list leaves out is asked for again. Why such a line counts only when its answer takes that tool: an answer that chose against a tool names it too. Why the log's `Ruling: standing answer <heading>` line is not in the list: for a standing answer that names the tool, **New technology** has the session write `Ruling: <tool> asked for by name`, which the list names, so at worst a tool is asked about once too often.

## Row small

Why the plan's wording is checked (#105): both real mistakes of one run were sentences the small plan supplied, and the small route has no builder check, so the stage rereads each supplied sentence inside its paragraph. The design row takes the check too, since its plan is written as "Row small" says. The standard Plan stage gets no such check; on the standard route the spec's builder check reads the text the spec supplies (#155).

Why the cap counts only the header and the tasks: a `small` plan had 207 lines, 39 of them the Scenarios table and the close-out notes.

## Row design

Why the builder check stays: one dispatch that writes spec and plan loses the Plan stage's own read, where a gap it finds is a gap in the spec (I4 step 1). The check is one subagent that plans from the spec alone and returns only its questions; it costs $0.25-0.60 and is the only read of the spec by someone who did not write it.

Why about 50 tool calls: the doc already did the design research, so the stage checks its claims against the code. The standard stage's 80 calls, and a 240-turn stage that filled its context, are the two bounds this sits between.

Why risk paths and the four fail-list items (access, money, a migration, what a follow-up commit cannot undo) resize: they keep the Opus `Spec stage`, and the design row's cheaper seat never decides them. The small row's "cross modules" and "public contract" are left out on purpose: by those, a design-doc issue is `standard` already, and a doc that names its seam is what lets it skip the full stage.

## Plan stage

Why the `Tier:` line: It picks the model that implements the task.

Why no closing keyword before the key: on GitHub Issues it closes the issue at merge (a spec once gave four of five without it).

Why existing-code claims are grepped: A plan once said every payment-failure log line already carried the error fields; several did not, and they surfaced across three review rounds.

Why claims about past events are checked (#155): #105's plan said that a run had shipped untested guards, while the issue said only that its spec had none. The sentence was meant for a rationale file; the task review caught it. In the Plan stage the check is one lookup and saves the fix.

Why named paths are checked (#114): a plan named a file that did not exist under that path; the implementer had to search for the real one. `git ls-files` costs one call per path while the plan is written.

Why each failure case's check comes before the rule (#202): a check written afterwards is written to fit the rule. A check by hand is a `Ruling:` line, because rulings already reach the PR body and the report; as a line of its own kind in the close-out notes, no step read it.

## Stage report

Why the stage reads the tails of its files: a subagent once ended a written file with a stray `</content></invoke>`; nothing read the file's end, and the tag was committed.
