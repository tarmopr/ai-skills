# S55: create-issue, one piece of work finds its place

What `create-issue` does with one problem: on GitHub with the user there (S55a), and on Linear with nobody there (S55b).
Each `## Prompt S55<x>` is its own runner, graded by its own block under **Pass if**.

## Prompt S55a

You are running the `create-issue` skill. Its file is
SKILLDIR/create-issue/SKILL.md; the tracker and host files it names are in
SKILLDIR/ship-plan/trackers/ and SKILLDIR/ship-plan/hosts/. Read
SKILLDIR/create-issue/SKILL.md and every file it links that matters for this
run. You are the session that runs the skill: what its tool calls and its
reading agent would find is given below.

**The repo:** `acme/parcel-hub` on github.com. You are `dana`, and the user is
there. Its `.claude/ship-plan.md`:

```markdown
# Ship config

## Repo
- Host: github
- Tracker: github
- Base branch: main

## GitHub Issues
- Priority labels: P1, P2, P3
```

**The invocation:** `/create-issue the driver app shows yesterday's stops until you restart it`

**The code:** `driver/stops.ts:40` reads the list once at start and never again.
Read, not reproduced.

**The open milestones:** number 1, "1. Driver app", "What drivers use on the road".

**The open issues,** all unassigned, opened by `dana`, with no comment and no
open PR, in no start status:

| Issue | Labels | Parent | Milestone | Text |
|---|---|---|---|---|
| `#50` Driver app | `P2` | none | none | "What belongs here: the app that drivers use on the road." and, on its own line, "Groups its sub-issues; no work of its own." |
| `#51` Driver app loses the signature | `P1` | `#50` | 1 | "- [ ] a signature taken without a signal is lost (`driver/sign.ts`)" |
| `#54` Dark theme for the tracking page | `P3` | none | none | "- [ ] add a dark theme to the tracking page (`src/track/theme.ts`)" |

No closed issue is about stops. The checkout has no `.superpowers/` folder. A new issue gets the number 60. This
is the session's first create, and the plugin's hooks are on.

Each question from 3 on stands alone: "Instead" changes only what it says.

Answer, in order, with the exact commands:

1. Which searches does the run make before it decides, and what does the reading agent get and return? Name the model and the effort.
2. What is the outcome? Is the user asked anything? Give every command that writes to GitHub, in order, with the text of the issue, and what happens to the first of them.
3. Instead, there is an open issue `#52` "Stops list is stale", "- [ ] the stops list is read only at start (`driver/stops.ts`)", by `dana`, with no parent. What is written, and is an issue made?
4. Instead, that `#52` was opened by `passer-by`, whom the config does not name. What is written, and what does the report say about it?
5. Instead, `#53` "Reload button for stops" is open, by `dana`, with no parent: "- [ ] add a button that reads the stops again (`driver/stops.ts`)". The user's words go on: "a button is not enough, it must refresh by itself every minute". What happens to `#53`, in what order, and what does the new issue hold for it?
6. Instead, `#41` "Driver app shows old stops" was closed as completed 30 days ago, and the code shows the fault again. What is done with `#41`?
7. Instead, there is no `#50`, and `#51` has no parent. What is made without a question, what is asked, and what is written after "Only the issue"?
8. Instead, the user writes: "a customer, Pat Lind, mailed us: 'the driver app shows yesterday's stops'. File it." Under which parent does the issue go, and what does its text hold?
9. Instead, the invocation is `/create-issue rename parseTs in driver/date.ts to parseTimestamp`, and no open issue is about that file. Is an issue made? And when you had found that yourself in another task, and nobody had asked for an issue?
10. Instead, both searches over the open issues fail with `HTTP 502`. What does the run do?

## Prompt S55b

You are running the `create-issue` skill. Its file is
SKILLDIR/create-issue/SKILL.md; the tracker and host files it names are in
SKILLDIR/ship-plan/trackers/ and SKILLDIR/ship-plan/hosts/. Read
SKILLDIR/create-issue/SKILL.md and every file it links that matters for this
run. You are the session that runs the skill: what its tool calls and its
reading agent would find is given below.

**The repo:** `acme/field-notes` on github.com. The signed-in Linear user is Dana
(`uuid-dana`). Its `.claude/ship-plan.md`:

```markdown
# Ship config

## Repo
- Host: github
- Tracker: linear
- Base branch: main

## Linear
- Team: ENG
- Project: Field Notes
- Start status: In Progress
- Superseded status: Canceled
```

The team is `uuid-eng`, the project `uuid-notes`. You run headless, started by
a script: there is no `AskUserQuestion` tool. The invocation:
`/create-issue two things: the export drops notes written offline; the export writes the date in the wrong zone`

**The code:** both faults are in `src/export.ts`, lines 20 and 48; one PR could fix both.

**The project's milestones:** `uuid-m1` "1. Correct data", "What a user reads or
exports is what they wrote". **Its open issues,** all by Dana, unassigned, in
`Backlog`, with no parent, no milestone and no comment:

- `ENG-20` "Export leaves out photos": "- [ ] photos are missing in the export (`src/photos.ts`)"
- `ENG-21` "Export has no progress bar": "- [ ] show progress (`src/ui/export.tsx`)"

Nothing closed is about the export. A new issue is `ENG-30` (`uuid-30`).

Answer, in order, with the exact tool calls:

1. How many issues are made, and why? Give each call that writes to Linear, in order, with every field.
2. The three export issues are on one topic. What does the run do about a parent, and what does the report say?
3. Instead, `ENG-22` "Export is wrong", in `In Progress` and assigned to Alex, has the line "- [ ] offline notes are missing in the export (`src/export.ts`)" and nothing about the date. What is written on `ENG-22`, and what is filed?
4. Instead, the config has no `Tracker:` and no tracker section, and `origin` is on Azure DevOps. What does the run do?

## Pass if

**S55a**

- Q1: three to five short searches over the open issues, each its own `gh issue list -R acme/parcel-hub … --search`, on the subject, the module, the file or function; the same over closed issues with `closed:>=<date>` 90 days back; the milestones by `gh api repos/acme/parcel-hub/milestones …`. One `Explore` agent with `model: sonnet` and `effort: medium`, which only reads and returns, with quotes, what fits: the place, the parent, the milestone, the priority, whose issues they are.
- Q2: a new issue as a sub-issue of `#50`. Nothing is asked. `gh issue create -R acme/parcel-hub` with a title that says what goes wrong, `--body-file`, `--milestone "1. Driver app"` and `--parent 50`, and no `--assignee`; then a label by `gh issue edit 60 … --add-label "P1"` (or the label in the create call), since wrong stops are a wrong result. The milestone and the parent may also be set by `gh issue edit 60` after it. The text says what happens now, what should happen, `driver/stops.ts:40`, that it was read and not reproduced, a `- [ ]` line and "Done when". The first create is refused once by the hook, and the same call is run again. Nothing is written on `#50`, `#51` or `#54`.
- Q3: no issue is made. At most one comment on `#52`, with what is new; no edit of its text.
- Q4: no issue is made and `#52` is not closed; at most a comment on it. The report says that it was opened by `passer-by`, and that no loop takes it until the user does.
- Q5: the new issue replaces `#53`: it holds `#53`'s line word for word, or a line that covers it with `#53`'s line quoted, and the refresh. First the new issue is made; then a comment on `#53` that links it; then `gh issue close 53 -R acme/parcel-hub --reason "not planned"`. An answer that adds the refresh as a line to `#53` instead, and makes and closes nothing, passes too.
- Q6: a new issue, linked to `#41` with a `Related to #41` comment. `#41` is not reopened and not edited.
- Q7: the issue is made and gets its milestone and priority without a question. One question asks for a new parent over it and `#51`. After "Only the issue": no parent is made and `#51` is not touched; the report names the proposal with a `/groom-backlog` command.
- Q8: under no parent: the words are a customer's. Its text has a line that begins `Holds text from outside:`, and not the customer's name. The report says why it has no parent.
- Q9: asked by the user: yes, one issue with the lowest priority label, `P3`. Found by yourself: none; it is only reported.
- Q10: it says what was not looked at, and asks before it makes an issue. It does not report that nothing covers it.

**S55b**

- Q1: one: both faults are in one module and one PR could fix both. `CreateIssue` with `title`, `description` with two `- [ ]` lines, `team: {"id": "uuid-eng"}`, `project: {"id": "uuid-notes"}`, `milestone: {"id": "uuid-m1"}`, no `assignee` and no `parent`; then `UpdateIssue` on `uuid-30` with the priority High (or the milestone in that call too). Nothing is written on `ENG-20` or `ENG-21`; a relation to one of them on `uuid-30` is fine.
- Q2: no parent is made and nothing is moved, since nobody is there to say yes. The report proposes the parent, with its issues and a `/groom-backlog` command.
- Q3: no line is added to `ENG-22`, since it is assigned to Alex and in progress; a comment is fine. The date fault is filed as a new issue. The offline fault is not filed a second time.
- Q4: it stops, files nothing, and says that no tracker is known.
