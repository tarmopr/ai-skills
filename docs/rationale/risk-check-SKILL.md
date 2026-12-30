# risk-check SKILL.md: rationale

Reasons behind skills/risk-check and hooks/risk-guard.mjs. Read when changing a rule, not when running the skill. Issue #199 asked for both.

## Why the skill never makes the change

The issue rules it out, with any permission. The skill has no `allowed-tools`, so each read it makes goes through the session's normal permission check. A clean check is not a yes: the user gives that, and the hook may still ask.

## Why each claim has a basis

A limit from memory, or an average in place of a peak, looks like a fact in a table. The basis makes the difference visible, and an assumed claim becomes a question. An empty result is the worst case: a query in the wrong subscription also finds nothing that depends on the thing. So it counts as measured only when the read is known to have worked and to be complete.

## Why percentages are converted

A metric in per cent is of the old size. 60% of 4 cores does not fit into 2 cores.

## Why the hook asks and does not refuse

Checked on 2026-12-30 with Claude Code 2.1.358. In auto mode an `ask` goes to the permission prompt with the hook's reason, and the classifier does not decide it. Headless, with nobody to answer, the call is refused and Claude reads the reason. After a yes Claude never sees the reason, so the text speaks to the person first and to a headless Claude second. A refusal until the skill was loaded was rejected: a loaded skill does not prove that this command was checked, and the hook is a reminder.

`additionalContext` was rejected: it arrives next to the tool result, after the command ran.

## Why the hook asks again after a check

The hook cannot know that a check was made, or for which command. A stored mark would have to be tied to the command, the things it touches and their state. One more yes costs less.

## Why quoted text does not count here

`ship-guard.mjs` reads each word with spaces again as a line, since a missed force push costs more than a refused commit message. Here a prompt for each commit message or issue text that names a command would teach people to click it away. So quoted text counts only where a shell runs it, and a heredoc's body never does. The cost: `bash <<EOF` hides a command.

## Why only Azure is built in

The issue starts with `az`. A repo adds other tools under `## Risky commands`. The words are compared as they stand, with no patterns, so an entry cannot be a broken or slow one.
