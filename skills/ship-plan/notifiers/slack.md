# Slack notifier

Read when `## Slack` names a channel, or when it is missing and the channel must be chosen. Never with `Channel: none`. The format of `## Slack` is in [config-format.md](../config-format.md).

**Every text sent from here** (a review request, a re-review request): read it first, and write `[redacted]` in place of each password, token, cookie or key, and of a login in a URL, also inside an error quoted word for word. No SHA of a commit on a PR's branch goes in it. **A link's preview shows the host's text, not this one.** So right before each post, read the title and description of the PR (the host's *PR size*) and, when the post names the issue, of the issue (the tracker's *Read an issue*). When one holds a secret, or cannot be read on a second try either, its link stays out: write the PR as `PR #<n>`, and drop the issue part of the line. A text not read gets a `Lesson:`; the issue's, which no later step checks for a secret, also gets, once, the ledger line `Secret on the host: perhaps in the issue: text not read: <the error, on one line>` (a secret in it `[redacted]`). For a secret found, also when an earlier post found one in the same place, since it can be another one, write the ledger line `Secret on the host: <PR #<n> | issue> <title | description>`, never its value; the report asks the user to remove it there and revoke it.

## Choose the channel

Read `## Slack` from the config, else from `.claude/ship-plan.local.md` (config-format.md). **Neither has it:** ask now, before the run goes on, in this step's own `AskUserQuestion` call (its answer comes back in the same turn, so no answer line is needed): "Post a review request to Slack when the PR is created? The channel's name and id, a private one's too, are committed to `.claude/ship-plan.md`, where everyone who can read this repo sees them."
- Options: up to 2 channels in all, and "Don't post to Slack". Search twice with `slack_search_channels`, with the same keywords (from the repo name, its team, or "review"), once with `channel_types: "public_channel"` and once with `channel_types: "private_channel"`, so it is known which are private. A channel is `#<name>`, a private one `#<name> (private)`. The most relevant public one is recommended; with no public one found, "Don't post to Slack" is, after a failed search too. **No channel to offer at all:** the second option is "Name a channel", described as "choose Other and type its name"; picked as it is, ask for the name in one line and wait. A search that errors is not "none found": run it once more; if it errors again, the question says which search failed, that channels of that type are missing from the options, and that "Don't post to Slack" is kept for later runs too, and a `Lesson:` records the error. "Other" takes a channel name: resolve it to an id with the same searches (the question already told the user what choosing a private one does, so nothing more is asked). Not found, or its search failed: ask once more, saying which, with the closest matches; still not found: don't post this run, and record nothing.
- **Record it once, in the committed config.** Once section 1 has created the feature branch, write `## Slack` with `Channel: #<name> (<id>)`, or `Channel: none`, to `.claude/ship-plan.md` only, as the feature branch's first commit (`chore: record Slack channel for review requests`). A drafted config gets it inside the draft instead, committed when the draft is confirmed. Nothing is written to the local file or `.git/info/exclude`.
- Keep the `Asked:` and `Ruling: user <date>` lines in the conversation until the ledger exists, then write them.
- **A channel's name and id go in two places only:** `## Slack` in the committed config, and ship-issue's local `slack-options.md`. The question to the user, and a local handoff that repeats it, may show them. Nothing else the run writes or posts does: the ledger, the plan, a comment, a PR body, a commit message. The `Asked:` and `Ruling:` lines hold the option's letter or number, or `Other`, then `see ## Slack` (a name not found: `Other, not found`; its search failed: `Other, search failed`). A drafted config quoted in a posted batch has its `## Slack` lines left out.
- Slack tools not connected: see Failures.

## People

The `People:` table in `## Slack` maps a host login to a Slack user id. A login found in it is @-mentioned. A login missing from it is looked up with `slack_search_users`, by display name or email.
- Found: add it to the `People:` table, committed with the run's lessons.
- Not found: use the person's plain name, and record a `Lesson:`.

## Review request

`slack_send_message` with its `channel_id`, the text below as `message`, and `unfurl_app_links: true`, unless a standing answer in `interruptions.md` says otherwise (it outranks this default, as every standing answer does); read it before the post. Once per PR: record `Slack: posted <ts>` in the ledger and never post again for that PR, also not on a resume. Fix-forward, revert and lessons PRs are posted only when the review rule needs an approval. A failed post: see Failures.

Short; Slack unfurls the PR and issue links. Take `Size` from the host's *PR size* right before the post, never from memory: the message cannot be edited or deleted.

```markdown
<Post prefix, then a space, when set>**Review request:** <PR title> <pr url>
<1–2 sentences: what changes for a user.> <Issue: <issue url> | no issue>
Size: <files> files, +<added> −<removed>. Needs: <n approvals | code owner approval | no approval, review welcome>.
```

Write `code owner approval` only when the repo has a CODEOWNERS file (`CODEOWNERS`, `.github/CODEOWNERS` or `docs/CODEOWNERS`) whose rules match a changed file. Without one, a rule that requires code owners asks for no more than its approvals, and the host requests nobody: write `<n> approvals`, and say in the report that no reviewer was requested.

## Re-review request

When a review round has addressed comments from people, and a review request was posted for this PR (the ledger's `Slack: posted <ts>`): after `verify-and-fix --comments` has pushed its fixes and replied, once per round. No `Slack: posted <ts>` line means nothing was posted: post nothing here either.

- **What:** one reply in the review request's thread, `slack_send_message` with `thread_ts: <ts>` and the text below as `message`, naming each person whose comments were addressed this round and asking them to look again.
- **Who:** only people. Bots (Copilot, CI) and the PR's author are left out. A person whose only items were answered "not valid" or "follow-up" is still named: their comment got a reply they should read.
- **Mentions:** a person is @-mentioned when their Slack user is known (see People); otherwise their plain name.
- **Azure DevOps** has no "re-request a reviewer" action: this thread reply is the re-request.
- **Ledger:** record `Slack: re-review round <r> <ts> <names>` (`<r>` is the review round, `<ts>` the reply just posted), so a resume never posts it twice. Skip round `<r>` when its line is already there.

```markdown
<@mentions or names>: I've addressed your comments on the review request above. <What changed, in one line.> Please look again: <pr url>
```

## Mark merged

Right after the merge, add the `## Slack` `Merged reaction:` (default `white_check_mark`; `none`: skip this section) to the review request post: `slack_add_reaction` with the channel, the `<ts>` of `Slack: posted <ts>` and that reaction name. Once per PR: record `Slack: merged reaction` in the ledger, and skip it when the line is there, also on a resume. Fix-forward and revert PRs get it too when they had a post. With no `Slack: posted <ts>` line, nothing was posted: add nothing.

## Failures

Slack failures are a `Lesson:`, never retried another way, and never a reason to stop.
- Slack tools not connected: don't post, record nothing, and write a `Lesson:` once the ledger exists.
- A refused reaction (an unknown emoji, often a custom one this workspace lacks): the run goes on, records a `Lesson:` for `blockers.md`, and never tries another emoji on its own.
