# risk-check SKILL.md: rationale

Reasons behind skills/risk-check and hooks/risk-guard.mjs. Read when changing a rule, not when running the skill. Issue #199 asked for both.

## Why the skill never makes the change

The issue rules it out, with any permission. The skill has no `allowed-tools`, so each read it makes goes through the session's normal permission check. A clean check is not a yes: the user gives that, and the hook may still ask.

## Why each claim has a basis

A limit from memory, or an average in place of a peak, looks like a fact in a table. The basis makes the difference visible, and an assumed claim becomes a question. An empty result is the worst case: a query in the wrong subscription also finds nothing that depends on the thing. So it counts as measured only when the read is known to have worked and to be complete. A cloud list can be complete and still leave out, without a word, what the account has no role on: that is named, not taken as nothing.

A peak over less than 7 days misses the weekly one, so it stays assumed. A second read before the change that fails is no proof that nothing changed. One that differs only in numbers that always move (requests, connections) starts no new check, or no check on a live thing would ever end.

## Why the first line says more than the result

People read the first line. A smaller size that lacks a feature in use breaks the thing as surely as a peak above its limit, so it "does not fit". A purge of something that nothing uses is still final, so "cannot be undone" stands there too, as does what the change interrupts.

## Why percentages are converted

A metric in per cent is of the old size. 60% of 4 cores does not fit into 2 cores.

## Why the hook asks and does not refuse

Checked on 2026-12-30 with Claude Code 2.1.358. In auto mode an `ask` goes to the permission prompt with the hook's reason, and the classifier does not decide it. Headless, with nobody to answer, the call is refused and Claude reads the reason. After a yes Claude never sees the reason, so the text speaks to the person first and to a headless Claude second. A refusal until the skill was loaded was rejected: a loaded skill does not prove that this command was checked, and the hook is a reminder.

`additionalContext` was rejected: it arrives next to the tool result, after the command ran.

## Why the hook asks again after a check

The hook cannot know that a check was made, or for which command. A stored mark would have to be tied to the command, the things it touches and their state. One more yes costs less.

## Why quoted text does not count here

`ship-guard.mjs` reads each word with spaces again as a line, since a missed force push costs more than a refused commit message. Here a prompt for each commit message or issue text that names a command would teach people to click it away. So quoted text counts only where it starts with `$(` or goes to a shell (`bash -c`, `eval`, `ssh`), and a heredoc's body never does. The cost: `bash <<EOF` hides a command, and so does a substitution in a quoted text that does not start with `$(`.

## Why the heredocs have a pass of their own

A heredoc's body must go before the line is split into words, or a quote in it pairs with one outside. One regex did that at first. It also took a `<<X` in quotes, a comment, `((…))` or `${…}` for a heredoc, and needed close to five seconds, the hook's time limit, for 20,000 lines of `<<a` (#227). A `<<X` the pass does not take for one, or one with no end line, keeps the text, and its lines are judged as commands. A limit on the line's length was rejected: it would ask about every long file written with a heredoc, and a headless child would be refused. The pass is not in `ship-guard.mjs`, since there it would change what that hook refuses.

## Why a rule finds the size options

Two reviews in a row found usual options that a hand-made list left out. az 2.90.0 has 743 `update` commands. In the help of the 266 with a size-like option, the rule on the end of an option's name finds 144 options. `NO_SIZE` leaves out the names that end like a size and set none, such as `--window-size`. One that it misses costs one more prompt; an option that the rule misses costs the reminder. A name over 100 characters is not tested: `SIZE` takes a time that grows with the square of a name's length (about 0.7 s for one of 64,000 characters, #227), and the longest option found in az 2.90.0 has 67.

## Why only Azure is built in

The issue starts with `az`. A repo adds other tools under `## Risky commands`. The words are compared as they stand, with no patterns, so no entry can be slow. One in a form the hook does not know matches nothing, silently: `config-format.md` gives a call that tries an entry.
