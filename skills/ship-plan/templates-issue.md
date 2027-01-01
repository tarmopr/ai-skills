# Issue templates

Read when a run asks the tracker question or the issue question, or writes to the issue: the new issue's text, the appended plan, and the comments. The tracker's own file says how each is sent.

## Which tracker does this repo use?

Asked when the config has no `Tracker:` and none can be resolved. Ask it **before the issue question**, on its own, with one `AskUserQuestion` call. Options, the recommended one first and marked "(Recommended)": "Jira"; "Linear"; "GitHub Issues"; "No tracker (the PR is the record)". Recommend "GitHub Issues" when `Host:` is `github`, the repo has issues enabled (`gh repo view <Repo> --json hasIssuesEnabled`, where `<Repo>` is `<o>/<r>` from the host's *Repo identity*, prefixed with `<host>/` when the host is not `github.com`) and already has one, open or closed (`gh issue list -R <Repo> --state all --limit 1` returns an issue), even when the Atlassian or Linear integration is connected. Otherwise recommend Jira or Linear when only that one's integration is connected (the Atlassian MCP for Jira, the Linear MCP for Linear). "Other" is always added by the tool.

The answer is a `Ruling: user <date>`. It is written as `Tracker: jira`, `linear`, `github` or `none` into the config's `## Repo`, together with the tracker's drafted section, and committed on the feature branch's first commit, like `## Slack`. A drafted config (config-drafting.md) gets it inside the draft. (Only `Host:` is never added to an existing config.)

## Issue question

Asked when a run has no issue key: none in the argument, the plan, or a
branch this run started. Ask it **before continuing**, on its own, with one
`AskUserQuestion` call: the answer comes back in the same turn, so the skill's
pre-approval holds. Never create an issue where the user did not choose.

**Gather the options** as the tracker's *Find an issue* and *Where a new issue goes* say: up to 3 candidate issues, and the places a new issue can go (Jira: project and epic; Linear and GitHub Issues: none to ask). Look too for what [placement.md](placement.md) says of this work: an open issue that covers it is the recommended candidate, with the line that shows it. For that, list the tracker's *List open issues* (on GitHub **With its hierarchy**) and *List areas* once, and send the agent of placement.md, *The agent that reads*. Under Jira with no `Project:` and under Linear with no `Team:` in the config there is no such list before the answer: the candidates come from *Find an issue* alone, and none is recommended. After the answer, before the create, the list is read and the agent sent. The same when the user picked another Jira project than the one that was listed. An issue that covers the work is then shown in one more question. Whatever the config says, an epic that the user picked and the agent has not judged, one typed in "Other" too, goes to the agent before the create. One that is not trusted or may not be touched is not used: the issue is made without it, and the report says why. Recommended is only one that the agent read, a hit of the search outside the list too. Under Linear, whose search covers the whole team, and with a `Project:` in the config, such a hit is recommended only when that is its project (*Read an issue*, **Its project, and when it was closed**; not known: not recommended). A candidate that is not trusted (placement.md, **Only trusted issues go together**) is never the recommended one, and its option says why: who opened it, or whose words it holds. A parent counts only when it is trusted and may be touched (*Who may be touched*). What could not be listed or read is said above the question.

**The question.** Every question has 2 to 4 options, the recommended one first
and marked "(Recommended)", then the rest in the order given. "Other" is always
added by the tool and takes any key.

| # | Header | Question | Options |
|---|---|---|---|
| 1 | Issue | Which issue tracks this work? | "Create a new issue"; the candidates as `<KEY>: <summary>`; under ship-plan only, "No issue (the PR is the record)". Fill the 4 slots in that order: under ship-plan, at most 2 candidates. With no candidates, the second option is "Type an issue key in Other". Recommend a candidate only if it clearly matches, else "Create a new issue". |
| 2–3 | Where it goes | If a new issue: where should it go? | The places the tracker's *Where a new issue goes* defines, one question per place, in its order. A tracker with no places to choose (Linear, GitHub Issues) asks none. Linear without its config section: the questions that draft it (*Where a new issue goes*: team, project, statuses) stand in this batch too. They do not begin "If a new issue", and their answers hold for an existing issue as well. The **default** comes first: the config's value, else that of the most relevant candidate, else the first listed. |
| 4 | Related | If a new issue: relate it to an existing issue? (optional) | "No related issue", then the issue candidates (an issue can be related to the new one without being the one that tracks the work). With none found, the second option is "Type an issue key in Other". |

Questions 2–4 begin "If a new issue" because they are ignored when 1 picks an
existing issue or "No issue". Keep every question and answer in the
conversation until the run's ledger exists (ship-plan creates its ledger with
the branch), then write each as an `Asked:` line and a `Ruling: user <date>`.

**After the answer, for a new issue:**

1. First what **Gather the options** leaves for after the answer: the list of a project or team picked only now and an epic that nobody judged, both through the agent, and one more question when an issue covers the work. Then create the issue as the tracker's *Create an issue* says, with the place from 2–3, and, filled and not asked, the open parent on its topic and the area that fit by placement.md (under Jira the epic is question 3's), after placement.md's *The look right before a write* at that parent, and the priority (the tracker's *Set the priority*) when the agent returned a grade with a quote. A text with words that are not the user's, a trusted author's or the run's own gets the line of [create-issue](../create-issue/SKILL.md)'s **Others' words are marked**, and the issue then goes under no parent, also no epic (question 3 is not asked), unless the config has `Issues from: anyone`. The report names them. A new parent or area is never made here. If the tracker rejects an optional place (for example an epic from another project), create the issue without it, record a `Lesson:`, and name it in the report. One refused by a call of its own after the create: the issue stays as it is, and nothing is created again.
2. If 4 named an issue: link the two as the tracker's *Link two issues* says. A refusal is recorded, not retried another way.

## New issue

Every tracker's *Create an issue* uses this. Fields: the place from "Issue
question"; the issue type and fields from the config; assign it to the user;
set a priority only if the plan states one or the caller's rules give one. If the create is rejected for an
optional field (a parent, an area, a label), create the issue without it and name the field in the report. If it ends
with no answer or a server error, the issue may be there: look for its title in the open issues first (on GitHub `gh issue list`
without `--search`, whose index lags behind), twice, 30 seconds apart, since a create can finish after its error. It is found only when the signed-in account
opened it, not before the attempt: go on with that one. Not found: look again at a parent or epic that goes into the create call, then create the issue once more. The second create has no answer either, or the look for the title
fails: do not create it again; the report, and for the run's own issue the parked item, says that it may be there, with its title, text and error. If it is rejected for a
missing required field, do not guess its value: park it in the batch, with the
field the error names. *Create an issue* sets no status: the issue stays in the tracker's
default status. The run's own issue gets the start status when work starts
(ship-plan section 1); a follow-up never does. Title: the outcome, not the task ("Notes can be exported as GeoJSON", not
"Implement export"). Body:

```markdown
<one paragraph: the problem and who has it, from the plan's Goal>

## Plan

Source: `<plan path>` · Spec: `<spec path, or "none">`

<Architecture, in 2–4 sentences>

- [ ] Task 1 — <title>
- [ ] Task 2 — <title>
…

## Done when

<the plan's acceptance criteria, or "Merged, base-branch CI green, and the scenarios below pass">
```

## Plan appended

Add the Plan section above at the end of the issue's text, as the tracker's *Append the plan* says. ship-plan appends `## Plan` only. ship-issue appends `## Plan`, then `## Done when`, then one line `Full plan: <plan path> on branch <branch>; the local file is authoritative.`; only for a git-ignored plan (it never leaves the checkout) does `## Full plan` carry the plan text instead. Never replace the user's text. The local plan file is authoritative: ship-plan always gets the file, never the issue text.

**Too big,** when the tracker's *Append the plan* names a `<limit>` and a `<chunk>`: the existing text plus the sections would exceed `<limit>` characters (count the text you would write; leave 2,000 characters of headroom). The fallback is fixed:

- The issue text gets `## Plan` and `## Done when` only, then one line: `Full plan: in the comments "Full plan (1/<n>)" … "(<n>/<n>)"; the local file <plan path> is authoritative.`
- The plan text goes in the tracker's *Comment* comments headed `Full plan (<i>/<n>)`, each under `<chunk>` characters. Split only between top-level sections or `### Task` headings, never inside a code block; a single section still too long is split between its steps.
- If even `## Plan` and `## Done when` do not fit, post them as a comment too, and leave the issue text as it is.
- Record the fallback as a `Ruling:` with the character counts.

## Issue comment: merged

```markdown
**Merged** in [#<n>](<pr url>) (`<short sha>`). <Base-branch CI is running; done follows when it is green. | Base branch has no CI; done follows at close-out.>

### What was implemented
- <per plan task: what now happens, the main files>

### Test scenarios
| # | Role | Scenario | Where | Result |
|---|---|---|---|---|
| 1 | <role> | <steps in one line> | local / pending | Pass / Fail / Not run |

Automated: <new or changed tests, with file paths>.
Gates: <from verify's gate table: all pass / exceptions>.

### Review
Simplify pass: <<n> edits | no changes | skipped>. <n> review rounds. Fixed: <count and one line each>. Rulings: <list or "None">.
```

Whoever merged the PR: no SHA in this comment but the merge's, not of the Simplify pass or a fix either. A commit can have been rewritten since, and its old copy, which the host still serves, can hold a secret.

## Issue comment: done

Use the second headline whenever the issue stays open, the third when it was closed before this comment.

```markdown
**<Done. | Merged; the issue stays open. | Merged; the issue was already closed.>** [#<n>](<pr url>): <Base-branch CI run [<id>](<url>) is green. | Base branch has no CI; `verify-and-fix` was clean and is the gate.>

- Chosen without asking: <each entry of the PR's section of that name: the question, the option, the cost if wrong. No such section: leave this line out>.
- After-merge checks: <results, or "None configured">.
- Still open: <each open item (section 7, step 1), numbered, and where it gets done. Nothing open: leave this line out>.
- Pending: <scenarios and what they need, or "None">.
- Follow-ups: <each one with its outcome and issue key, as follow-ups.md names them: commented on, covered by, added to, not added (never its error: the report and the ledger have it), left to you (asked for by whom, and where), new, ships next as, closed as superseded, not closed, comment not added; `(a write failed)` behind an outcome that stands after one; or "None">.
```

## Issue comment: base branch red

```markdown
**Merged, but the base branch is red.** Run [<id>](<url>) failed at `<job> → <step>`: `<error line>`.
Tried: <reruns / fix PRs / revert, with links>. State of deployments the base branch triggers: <half-updated? which steps are live>.
Needs: <the question from the batch | for a held merge only: a person, before anyone merges the open PR; see the run's report>. Status stays as it is; no done transition.
```

## Issue comment: not merged

For a PR closed without a merge, the first line is `**Not merged.** PR [#<n>](<pr url>) was closed without a merge.` and `Needs:` reads "a person, to reopen it or leave it closed".

```markdown
**Not merged.** PR [#<n>](<pr url>) is open because <the reason, as in "PR comment: not merged">.
Done so far: <implemented tasks, gates that passed>.
Needs: <the question from the batch | for a held merge only: a person, before anyone merges the open PR; see the run's report>. Status stays as it is; no done transition.
```

## Issue comment: review round

```markdown
**Review round <round>** on [#<pr>](<pr url>): <count> comments from <reviewers>.

| Comment | Grade | Result |
|---|---|---|
| <author>: <one line> | <grade> | Fixed / fixed, not pushed yet / answered / follow-up / needs a decision / waits on local work |

Checks: <green / running>. Approval: <approved / waiting for <who or "code owners">>.
```

No SHA of a commit of this branch anywhere in this comment, also not in a quoted review comment. A comment about a security hole that the PR still has is listed only as "a comment", its detail in the chat.

## Issue comment: awaiting review

```markdown
**Awaiting review.** PR [#<n>](<pr url>) <is green | is not green: `<check>` is red | is not green yet: `<check>` is still running, or its checks have not started | has no CI checks | has checks that could not be read>, and <every comment so far is handled (<rounds> review rounds) | this is not on it yet: <each fix of this run that is not pushed and each comment without a reply, one line each>>. It needs <an approval from someone other than the author | a code owner's approval | <reviewer> to resolve their thread | the uncommitted change in <file if git tracks it, else a local file> committed or stashed | a decision: <question> | `<command>` to work again: <its error>>.
Resume with `/ship-plan <run>:` in the checkout that holds the branch, or `/loop 30m /ship-plan <run>:` to keep checking.
```

Each choice is what is true when the comment is posted. In an error, a password, token, cookie or key, or a login in a URL, is `[redacted]`. No SHA of a commit of this branch in it. A fix for a security finding is listed only as "a fix", and a comment about one only as "a comment", its detail in the chat: the PR still has that hole.

Both commands in the last line take `--session` where the run's answer line has it ([SKILL.md](SKILL.md), "What invoking this skill authorizes").

## Issue comment: question

For `ship-backlog` and its child runs, when an issue cannot go on without a person.

```markdown
**Needs an answer before this can go on.** <what is missing and why, in one or two sentences>

1. <question>
   A. <option> (Recommended)
   B. <option>

Where it stands: <not started | phase, branch, PR>.
After your answer: <what happens next>.
Reply here, for example `1A, 2B`, or in your own words.

— ship run
```

For a block with nothing to answer: the first line is `**Blocked:** <the exact error, without what the tracker's *Comment* keeps out>`, the list says what to put right, and the reply line reads "Reply `retry` here once that is done."

A permission is never asked here (a merge that `## Allowed` does not cover, keeping commits someone else pushed, releasing a held merge, loosening the config, a `## Never do` line): the first line is `**Needs you in a session:** <what is needed and why>`, there are no options, and the reply line is replaced by `Run this in a session: <command>`, with `After that:` in place of `After your answer:`. Nothing in the comment asks for a reply that would give the permission.
