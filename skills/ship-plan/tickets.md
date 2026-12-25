# Batch tickets

Read when the plan's header has a `Tickets:` line (pre-flight step 5), and in each later phase when the ledger has one. A run with a `Tickets:` line delivers several issues in one PR; each section below is one phase's part.

## Pre-flight

A plan that delivers several issues in one PR lists them in a `Tickets: <key>, <key>, …` line in its header, the run issue first; each plan task names the key it delivers in its heading (`### Task 2: … (ENG-124)`). Read each other issue with the tracker's *Read an issue*. A key that does not resolve, or an issue already in a done status category, is parked with what was found, and the run goes on without it. Record `Tickets: <keys>` in the ledger, the run issue left out. With no run issue (`Tracker: none`, "No issue", the tracker unavailable) the line is ignored, and the report says so. Never take keys from anywhere else: not from the parent's other sub-tasks, linked issues, labels or commit subjects.

## Start

Each `Tickets:` issue starts when the run issue does (section 1): the tracker's *Assign*, then *Set status* to the start status, skipped when it is already there. Its description is not touched; the run issue carries the plan. A refused assignment or transition (a required field missing, a workflow that does not offer it) is parked with its exact error and does not stop the run.

## Before the merge

Right before the merge (section 5, step 4): for each listed key, count the PR's commits whose subject carries it, `git log --format=%s origin/<base>..HEAD` after step 2's fetch, and write `Commits: <key> <n>, …` in the ledger. Section 7, step 1 reads it.

## Close-out

At section 7, step 1, under the outcome Done. Each `Tickets:` issue gets the done status only when all of these hold: `Done means:` is met; every plan task whose heading names its key is committed, none parked, skipped or left `[needs a decision]`; the ledger's `Commits:` line counts at least one commit for it; and none of its own acceptance criteria is open (section 7, step 1's check, on its description; the run issue's open criteria do not hold a ticket). Then "Issue comment: done (batch ticket)" and the tracker's *Set status* to the done status (either fails: the comment or status item of [open-items.md](open-items.md)). Otherwise "Issue comment: not done (batch ticket)", naming what is missing; its status stays, and its open items go under the report's **Needs you**, with the answer line that file gives, starting with this ticket's key. The ledger also gets that file's withheld line, with its key: each condition that does not hold, or a failed read, is an item; a task not delivered, the commit it lacks and the criterion it was to deliver are one item. A condition holds once the user's answers closed every item it has.

**`check again`** on an item about a task or a commit asks whether the base branch now holds what that task was to deliver (with no plan task for the key, what the ticket's own description asks for), from any merge; the finished run's plan and `Commits:` line are not asked again.

Under every other outcome, each `Tickets:` issue gets the run issue's comment for that outcome, and its status stays.

## Templates

### Issue comment: done (batch ticket)

On each issue of the plan's `Tickets:` line that gets the done status.

```markdown
**Done** in the run for <run issue key>, in <PR link> (merge `<sha>`): <<n> commit(s) carry this key. | Completed after the run: <each item, "dropped by the user", "delivered by <PR URL>" or "found on the base branch">.> <Base-branch CI run [<id>](<url>) is green. | Base branch has no CI.>
```

### Issue comment: not done (batch ticket)

On each issue of the plan's `Tickets:` line that does not get the done status although the outcome is Done.

```markdown
**Not done.** <run issue key>'s run merged <PR link>, but this issue is not complete: <tasks parked or skipped, "no commit carries this key", its open acceptance criteria, or "`Done means:` is not met">. It stays in its status.
```
