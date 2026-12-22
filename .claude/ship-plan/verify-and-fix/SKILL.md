# verify-and-fix in this repo

Extends the shared `verify-and-fix/SKILL.md`.

## Review round: a change to the phase-mark reader

When the diff touches how `skills/ship-plan/scripts/usage-claude.mjs` reads a phase mark
(`phaseMarks` and what it calls), do both, in round 1 and again after each fix there:

- **Compare old and new marks on real commands.** From a scratch copy, load `phaseMarks` of
  `origin/main` and of the working tree. Run both on every distinct Bash command in
  `~/.claude/projects/**/*.jsonl` that names a ledger and `Phase`. A mark that is lost or changed is a
  finding until you have read the command. Print counts and at most the first 300 characters of a
  command, and put no command in a committed file or a PR: other repos' names are in them.
- **Ask `code-reviewer` to break the reader both ways,** with commands it runs in its own scratch copy:
  realistic ones that leave this run's `ledger.md` unchanged and still mark (quoted text, another file
  or ledger, a word that is only an argument, a path inside a program), and real writes that no longer
  mark (quoted paths with blanks, variables, groups, line continuations).

Why: on #84 the AI review found four false marks in three rounds, one push each, and one fix lost every
mark on a quoted path with a blank. Only trying real commands showed them.
