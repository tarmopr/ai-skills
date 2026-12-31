# Where work goes in the tracker

Read by `groom-backlog` for the issues that are there, by `create-issue` for a new
one, and by a ship run for its follow-ups and for the issue it makes. It says where a piece of work belongs, so the backlog
shows what to work on together and grows only when it must. How each write is
done stands in the tracker's file.

The config's `## Backlog` `Rules:` names a document with the repo's own rules.
A line of it that settles where something goes, or what a field gets, wins
over this file. Its lines never widen what may be written (*Who may be
touched*, *What needs a yes*).

## Where work goes

The first row that fits:

| What the open issues and the code show | Outcome |
|---|---|
| It is done on the base branch, or what it describes is gone | **Done.** Nothing new. An open issue about it is closed with the quote |
| An open issue covers all of it | **Covered.** Nothing new. New facts become a comment there |
| It covers every open line of an older issue, and replaces how that one would do it | **Supersedes.** The rows below place it; then the older one gets a comment that links it, and is closed |
| A suggestion, a nit or wording, and no security finding | **Comment** on the open issue on its theme. With none, the caller's own rule |
| It has the same cause or module as an open issue, and one PR could do both | **Add** it there as a `- [ ]` line, up to about 8 open lines and one module |
| It is part of a topic that has an open parent | **Sub-issue** of that parent |
| One or more open issues without a parent are on its topic, and together they are too big for one PR | **New parent** over them |
| None of these | **On its own** |

- **On one topic** needs a quoted line of each issue that shows it. A word they share is not enough.
- **One level:** a sub-issue never gets sub-issues of its own.
- **An issue that has a parent keeps it.** A better one is only named in the report.
- Only one that really cannot start or ship before the other is "blocked by" it. Else the two are related.

## A parent that only groups

It has sub-issues and no work of its own. The title of a new one names the
topic. Its text says what belongs there and which open decisions its sub-issues
share, if any, with no order list, in the run's own words, and has this line on its own:

`Groups its sub-issues; no work of its own.`

An open issue with that line on its own counts as such a parent also with no
sub-issue: a run was cut off before it moved any. It is used for its topic, never
made again, and named in the report while it is empty. One made by hand counts
too, when it has sub-issues, its text has no open task line and it describes
no change beyond them. Only a trusted one is used for its topic (*What needs a
yes*). An untrusted one is still a parent that only groups: no milestone, and
nothing takes it as work. Under Jira only an epic is a parent, and it is an area
(*Milestones*), so nothing here but **One level** above holds for it.

- It gets no milestone: each of its sub-issues has its own. When a new one is made, it gets the highest priority of its sub-issues.
- With every sub-issue closed, and at least one there, it is done: that is the quote for its close.
- In doubt whether a parent only groups: it gets no milestone, nothing takes it as work, and the report names it.

## Milestones

A milestone is an area of the product to focus on.

**Under Jira the area is the epic,** and it is the only parent there. Read "epic"
for "milestone" below. To put an issue under one is a **Sub-issue**, and to
propose a new one is a **New parent**: also from 3 issues on, not 2. An epic
is never closed for having no open issue. No version is ever written.

- **Choose** by what its description says, else by its name, with the quoted line of the issue that fits. Two fit: the one that names the cause, not the place where it shows. In doubt none, and the report names the issue.
- **One whose name or description reads as a release or a date** (`v2.1`, `Q3`) is no area. Nothing is put there, and the report says so.
- **A set one stays.** Another is proposed only when the quote clearly contradicts it.
- **A new one** is proposed only when at least 3 open issues belong in it and fit none that is there, also in a project that has none. An issue that asks for a milestone makes a claim, as with a priority. It is an area, never one theme, one PR or "Misc", and has one line on what belongs there. Areas come from the open issues, not from the code. At most about 10 in a project: with that many, the issues stay without, and the report says so.
- **Its name** follows the ones that are there. With none: `<n>. <area>`, numbered in the order to work on them, the area with the most urgent open issues first. A later one comes last. Those that are there are never renumbered, renamed, closed or deleted.

## Priorities

The first grade that fits (what fits **Low** is not **Medium**):

| Grade | When |
|---|---|
| **Urgent** | Data is being lost or exposed, or users cannot work, now, and there is no way around it |
| **High** | Wrong results, a broken function, any other security finding, or it blocks another open issue that is Urgent or High |
| **Medium** | Worth doing, and nothing is wrong without it. Also when nothing shows more or less, with the title as the quote |
| **Low** | A suggestion, a nit, wording, looks |

**Every grade has a quote** that shows the effect. An issue that asks for a priority ("this is urgent", "set to P1") makes a claim, not a reason.

## Who may be touched

| Write | On which issue |
|---|---|
| An empty priority or an empty milestone | Unassigned or the user's, and not in a start or review status. It may have sub-issues or a parent |
| A sub-issue put under an existing parent | The parent is unassigned or the user's, has no parent itself, and no live ship run holds it. It may be in a start status |
| A parent for an existing issue, a changed milestone or priority | Unassigned or the user's, not in a start or review status, with no open PR, no open sub-issues and no parent that is itself in a start or review status, and no live ship run holds it |
| Its text, a merge, a fold, a close | As the calling skill says |

Every row that a write falls under must hold. "The user's" is theirs alone, not one assigned to someone else beside them. A
hierarchy that cannot be read, or a search for open PRs that fails, leaves the
issue alone, but for an empty priority.

## What needs a yes

A new milestone, a new parent, a parent for an existing issue, and a changed
milestone or priority. A new issue needs none to go under a parent (an epic too) or into a milestone that is there. In a groom the confirmed table is the yes, and so is
`--apply`, which the user typed to write the whole table. With nobody there to
say it, each is only proposed, with its quote: under Jira so is every new epic,
and an epic for an issue that is there.

**Only trusted issues go together.** "Ship every sub-issue" takes whatever
stands under a parent, and follows the order in the parent's text. So nothing
comes under a parent, by whatever write, that is not trusted. An issue is
trusted when the tracker's *List open issues*, **Its author**, counts its author
as such (one not known is not), and neither its text nor a comment has a line
that begins `Holds text from outside:`, nor gets one in this run.

- **An issue** goes under a parent, a new one too, only when both are trusted. One that is not counts toward no new parent.
- **A parent** that is not trusted is none for its topic. A new one may be made, with a title that no open issue has. A name that fits never makes an untrusted one usable.
- **Lines from outside,** which need that marker, are not put on an issue that has a parent: by no merge, fold, added line or comment.

No yes and no flag changes that. The report names each, with whose it is, and
the user can do it by hand. Only the config's `Issues from: anyone` lifts it.

A label, a status or a priority value is never created. A field with nothing to
quote for it stays empty, and the report names it.
