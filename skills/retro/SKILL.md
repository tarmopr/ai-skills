---
name: retro
description: Use when the user asks what the current session taught or what should change after it — "any learnings?", "what should we improve", "retro", "lessons for the tools" — in skills, CLAUDE.md or AGENTS.md, hooks, settings, run logs or memory.
---

# Retro

A learning counts only when it lands where the next session reads it, at the moment it would have helped. Find each one in this session's evidence, route it to that place, check the place does not already say it, and propose the exact change. Change nothing until the user picks.

## 1. Gather evidence from this session

- **The conversation:** user corrections, a question the user had to ask twice, refused or failed tool calls, work done twice, reruns, anything you reported as your own mistake.
- **Ledgers this session wrote:** the `Lesson:`, `Ruling:` and `Asked:` lines in `.superpowers/**/ledger.md`.
- **Commits:** the `git log` of each branch this session made, in every repo it touched.

Each candidate carries one quoted piece of evidence: a message, an error line, a ledger line or a command's output. A candidate without evidence is dropped.

## 2. Route each candidate to one destination

| The learning is | Destination | Changed through |
|---|---|---|
| a rule for every session and repo | `~/.claude/CLAUDE.md` or a file it imports | a direct edit |
| a convention of this repo | the repo's `AGENTS.md` or `CLAUDE.md` | the repo's rule for docs changes |
| a recurring blocker or a standing answer for a run skill | that skill's log in the repo (e.g. `.claude/ship-plan/blockers.md`), or in the local store under `## Logs` `Location: local` | that skill's lessons PR; under `local`, an edit of the store by section 8's log rules ([phase-close.md](../ship-plan/phase-close.md) and [log-upkeep.md](../ship-plan/log-upkeep.md)) |
| a missing or wrong step in a skill | the skill's source repo (for a plugin skill, the plugin's repo, never its installed cache) | that repo's workflow: its README or a memory |
| a check that can run the same way every time | a hook or a permission in settings | the `update-config` skill |
| a fact about the user, the project or an outside system | memory | the memory rules: update a file before adding one |
| a defect in product code | a ticket | none: list it under "Not a tool change", with the `/create-issue` command that files it |

Choose the place the agent read at the moment it went wrong. When a written rule existed and was skipped, strengthen it in place: move it into the step where it is needed, or make it a required field in a template. Do not copy it somewhere else.

## 3. Check the destination

Grep the destination for each candidate.

- Already there and followed this session: drop it.
- Already there but not followed: the change is to where or how it is stated. Mark it `strengthen`.
- Already fixed earlier in this session: move it to "Done this session".

Also check the stale entries the session exposed: a memory naming a version, a path or a link that has since changed.

## 4. Report in this shape

1. **Open from this session:** unpushed commits, open PRs and unanswered questions. One line each, with the command that closes it.
2. **Done this session:** learnings already applied, each with its commit or PR.
3. **Proposed changes:** a numbered table with the columns `#`, `What happened (evidence)`, `Destination (path)`, `Change (exact text)` and `new / strengthen`.
4. **Not a tool change:** tickets and one-offs, each with the reason.

Then ask one `AskUserQuestion`, `multiSelect`, with the proposals as options and the most valuable first. Group them by destination when there are more than four. A learning with two alternative fixes gets its own single-select question.

## 5. Apply what the user picks

**Every text this section writes** (a file edit, a memory, a commit message, an issue, a PR title or body, a comment): read it first, and write `[redacted]` in place of each password, token, cookie or key, and of a login in a URL, also inside an error quoted word for word and a change copied from the table of section 4. This is for the text retro adds: what the file already holds stays as it is, a value on a line the edit rewords or moves within that file too, unless ship-plan's section 8 log rules replace it. When a line with a value moves to another file, the new place gets `[redacted]` and the old line stays where it is.

**Before the first edit of a file in a git repo,** run `git status --porcelain -- <file>`. When it shows a change retro did not make: edit it, but do not commit it, since the commit would take that change too, with any secret in it. The user commits it. For a run skill's log, section 8's own rule for such a file holds instead. **Every commit names its files,** so that nothing the user has staged goes along: `git add <files>`, then `git commit -m "<subject>" -- <the same files>`.

Apply each destination through its "Changed through" column, one commit per destination. Push only what that workflow lets you push. Otherwise give the user the push command. Finish with the list of commits and PRs, each file edited but not committed, and, for each `[redacted]` written into a command or a setting, the file and line and what belongs there, never the value: that line does not work as it stands. In a committed file the value itself does not belong there either: name an environment variable or a local file for it. After a move, say that the old line still stands, to be deleted once its value is safe elsewhere.

## Common mistakes

| Mistake | Instead |
|---|---|
| Listing what went well | List changes only |
| A change described, not written | Put the exact sentence or diff in the table, so a yes can be applied as is |
| A skill rule copied into CLAUDE.md | Change the skill step that was being followed at that moment |
| Proposing what the destination already says | Grep first; mark it `strengthen` and change how it is stated |
| Editing before the user picks | Report, ask, then apply |
