# ship-issue spec-probes.md: rationale

Incidents moved out of skills/ship-issue/spec-probes.md to keep it short. Read when changing a probe, not when running the skill.

## Copied values

A first draft once took another module's two limits for its own rules; that module copies two limits across the boundary.

## Personal data

A spec once said a module maps no plaintext personal data; its review found a display name and a subject.

## Concurrency

A first spec once said concurrent appends do not interleave; in .NET, FileMode.Append seeks to the end once, at open, and a second writer overwrote the first line.

## Build-time code generation

Generalized from a .NET-only probe (`[LoggerMessage]`, `dotnet build`) in lean wave 2, 2026-11-10. A prompt once said a package's .nuspec `exclude="Analyzers"` keeps `[LoggerMessage]` out of a project, and on the SDK in use it did not.

## Schema

A column-classification query was once written but never run; it would also have matched EF Core's `__ef_migrations_history`, which the module keeps in the same schema.

## Agent runtime

A probe once covered one turn, not a run that ends its turn on background waits (#105). Why "agent runtime" and not "host": "host" already means GitHub or Azure DevOps here.

## Request binding

A spec once bound a redirect target as a single string. The framework joined a repeated query parameter into one comma-separated value, which could have carried a second URL past an allowlist that checked only the first.

## Git state

A spec once took an empty `git status` for "this file holds no one's change" and had tried only changed, staged and new files (#143). `git status` and `git diff HEAD` both print nothing for a changed file marked `assume-unchanged`, and `git commit -- <file>` still commits the change. That case, ignored files, hidden deletions and mode-only changes came up one at a time in review, each with its own fix (#146).

A design once read a blob id from the `index` line of `git diff` after probing changed and new files only; a mode-only change prints no such line (#91, #162).

## Rule text

Changes to rule text found their missing cases in review, one round at a time: of 44 review loops in this repo's local ledgers on 2026-12-30, 31 reached round 3 and 20 had a redesign (#202). The reader gets no draft, because one who has read the wording checks that wording. The list ends with a count line, because a stopped stage or a cut-off report would otherwise pass for a whole list. The first trial, on #202 itself, took 66 seconds and about 131,000 tokens and changed the design in several places.

A case left out names its outcome with proof (#232): the spec for #227 set one aside as "one prompt too many", and it was a missed prompt that `main` had given. Two rounds found that kind of case, and a third had to check the fixes.
