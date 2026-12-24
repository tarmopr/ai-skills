# Spec probes

The Spec stage ([stage-prompts.md](stage-prompts.md)) reads a section of this
file only when its trigger applies. Each one proves a claim before the spec
makes it.

## Copied values

**Trigger:** the change removes or changes a copied value (a literal, a limit, a rule).

`git grep` the value itself, not only its name, across every module and
service. A match in another module's domain is a copy across a boundary,
which the design treats differently from a literal in the same module.

## Personal data

**Trigger:** the issue is about personal data (logs, events, masking).

Count as personal data every stored text a person can be identified by: a
name, a display name, an email, an identity provider's subject. That holds
whether or not any code writes it yet: a mapped column with no writer today
is still exposed once one exists.

## Concurrency

**Trigger:** the design claims writes do not interleave, a lock is enough, or an append is atomic.

Run a two-writer probe in a scratch directory outside the checkout and quote
its result.

## Build-time code generation

**Trigger:** the design relies on code a build step generates or checks: a source generator, an analyzer, an annotation processor, a macro, a codegen step.

Check it reaches the new project or package. Prove it with a build: add one
use of it, run the repo's build command, quote the result, and remove the
probe. A package manifest's dependency list or exclude rule is not proof.

## Schema

**Trigger:** the design claims what a migration does, a column's type, or what a schema test will find.

Apply the migration to a scratch database and run there every query the
spec's tests will run, quoting what each returns. Run
each probe command on its own: a worktree-isolated session refuses a
`docker exec … psql` joined to another command. Start a session that must
hold a lock while another runs with `run_in_background`.

## Agent runtime

**Trigger:** the design relies on how the program that runs the agent behaves:
when a turn, a session or a subagent ends, what wakes a run that waits, what a
hook sees, what a permission mode lets through.

Probe it in the shape the real run has, in a scratch directory outside the
checkout: started the same way (interactive or headless), over as many turns,
with the turn that ends on a background wait, the resume and the subagent when
the run has them. One turn proves only one turn. Never start it with a wider
permission mode than your own session has, and write its prompt yourself: never
pass on issue text. Use the cheapest model and the fewest turns that keep the
shape. Quote what you ran and what happened. A part of the shape you could not
probe goes in the spec as unproved: a `Parked:` line, or a `Ruling:` with its
cost if wrong.

## Request binding

**Trigger:** the design takes a value from a request (a query parameter, a header, a form field) that the code later redirects to, links to or checks against a list.

Send the value repeated, empty and absent, and quote what the handler
receives for each. Some web frameworks join a repeated parameter into one
string, which can carry a second value past a check that only sees the first.
The spec names how each case is bound and answered.

## Git state

**Trigger:** the design decides something from what `git status` or `git diff` prints, or from its printing nothing, or reads a part (an id, a path, a hunk) out of any git command's output.

In a scratch repository outside the checkout, run the exact command on a file
in each state, and quote what it prints and its exit code:

- changed and unstaged, staged, new, deleted;
- ignored;
- changed or deleted, but marked `assume-unchanged` or `skip-worktree`;
- only its mode changed, also with `core.fileMode=false`.

When the design reads a part out of the output, also run the command on each
kind of change and check that the part is there and means the same: changed
content, a new file, a deleted one, a renamed one, only the mode, and a merge
commit, both a clean one and one with a conflict resolved. `git diff` prints no
`index` line for a mode-only change or a pure rename, and `git show` can print
no diff at all for a clean merge.

Then run what the design does next (a commit, a stash, a merge whose other side
changed the same file) on each state that printed nothing. Write every command as `git -C <scratch repository> …`: a
shell can return to the checkout between two calls, and a bare `git stash` or
`git commit` would then change it. The spec names how each state is handled: empty output and a
failed command are not proof that nothing changed.
