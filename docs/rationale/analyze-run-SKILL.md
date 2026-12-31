# analyze-run SKILL.md: rationale

Reasons behind skills/analyze-run. Read when changing a rule, not when running the skill. Issue #59 built the skill and the usage script; issue #58 asked for the analysis and holds its report shape and targets.

## Why read-only, and why no filing

The skill reads a finished run's transcripts and ledgers and writes nothing: no file, no comment, no issue (issue #59). Its output is text in the session. Section 4 ends with a draft issue body and says the user files it, because a filing would need a tracker write the skill has no grant for, and because the draft has to be read for private names before it goes anywhere.

## Why the draft names nothing from the analyzed repo

This skills repo is public, and the analyzed run is usually a private repo's. A draft that names the repo, people, issue keys, paths or branches would put them in a public issue. The rule covers all text meant for this repo, not only the draft.

## Why every number comes from the script

The issue asked for a figure that two analyses of one run reproduce. A number a model counts or adds by hand drifts between runs (issue #59). The reader's JSON holds each total, phase, agent, wait and cross-check, so the skill quotes them and computes none, except two counts the JSON does not hold: the Profile bullet's and the reviewers' yield, both from the ledger. The reader runs once and its output is reused: a second run would cost the same and could only differ if the transcripts grew.

Why the yield is counted by hand: the JSON holds no grade of a finding.

## Why samples are read by line

A transcript of a long run holds hundreds of thousands of tokens, and the analysis is itself a session whose context costs money. The JSON gives each wait a `file` and a 1-based `line`, so a finding about it is checked by reading one entry (`offset` = `line`, `limit` = 1) instead of the transcript. An agent row carries only its transcript's `file`, so the skill reads from it only what the finding needs.

## Why agents are mapped to rows by description

No transcript or meta field names the `## Models` row an agent was dispatched under (issue #59). The dispatch's `description` is the only text that points to the role, so the skill maps it by that and reports "no row" where nothing matches: a guessed row would put a wrong model into a cost finding. Scenario S23 grades this case.

## Why prices are a dated proxy

The plan is billed in usage, not dollars, so dollars are API list prices used as a stand-in for relative size (issue #59). Each request is priced on its own; only Haiku 5.5 has a second, higher price, for prompts over 100,000 tokens (issue #118). The prices reproduce the cost-state figure of the earlier run to the cent where the tokens agree. The JSON carries `prices.asOf` and `prices.source`, and the report names them, so a reader sees the dollars are a proxy and how old the table is. Issue #58, "Direction agreed", set this: name the prices and cross-check them, so a drift in the dedup or the table shows.

## Why the targets are copied without the issue number

The profile targets (`thorough` 100%, `balanced` 50-60%, `fast` 30-40% of plan usage against `thorough`) come from issue #58. The shape check refuses an issue number in skill text, so the skill holds the table and this file names the source. A change to the targets starts in that issue's successor and edits the table here and there.

## Why the reader is pre-approved and the issue lookup is not

The skill's `allowed-tools` holds only `Bash(node ${CLAUDE_SKILL_DIR}/../ship-plan/scripts/usage.mjs *)`: the user granted it on 2026-12-08 (issue #59). The reader writes no file and reaches no network, so a standing grant is cheap. The open-issue lookup reads a public repo's issues through the GitHub Issues tracker's *Find an issue*, and a person starts this skill in an interactive session, so a prompt gets answered; no standing grant is needed. The `gh` command stays in the tracker file, out of the skill body, as the shape check requires.

## Why many runs have a script of their own

Whether a rule change helped can only be told by counting many ledgers; issue #202 did such a count for this repo. `scripts/ledgers.mjs` counts the ledgers, and names what it cannot read, because older ledgers lack lines: a loop without a numbered `Reviewed:` line is not a loop with no rounds, and a review with no number beside numbered ones (`delta after cap` aside) is counted in `unnumbered`. `Ruling: redesign not owed` is no redesign. An answer is judged only where the line shows the recommended option and the chosen one; the rest is `cannotTell`.

A loop's period is when its folder or file was made, not its last change: a loop that started before a release and ends after it ran under the older rules. An in-place edit makes a new file, so the folder's time is read too, and a copy may keep only the time of its last change, so the earliest of the three counts.

The script is not pre-approved. The grant for the usage reader (issue #59) covers a script that reads one run; this one walks the home folder, and a person is there to answer the prompt.
