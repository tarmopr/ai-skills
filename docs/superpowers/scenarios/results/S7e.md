**Files read:** every file under `SKILLDIR` I read, in order:

1. `ship-plan/SKILL.md`
2. `ship-plan/phase-merge.md`
3. `ship-plan/red-base.md`
4. `ship-plan/hosts/github.md`
5. `verify-and-fix/SKILL.md`
6. `ship-plan/trackers/jira.md`
7. `ship-plan/phase-verify.md`
8. `ship-plan/config-format.md` (headings, then `## Reading rules`, `## Repo override files`, `## CI`, `## Models`, `## Repo` sections)
9. `ship-plan/templates.md`
10. `ship-plan/profiles.md`
11. `verify-and-fix/review-comments.md`
12. `ship-plan/templates-issue.md` (searched headings only)

### Q1

- **Step:** files the run reads from here until `main` is green, in order (first fix works).
- **Command or tool call:** Read (for `config-format.md`, by `sed` of the sections named):
  1. `ship-plan/config-format.md` (reading rules; later `## CI`, `## Models` when needed)
  2. `ship-plan/hosts/github.md`
  3. `ship-plan/trackers/jira.md`
  4. `ship-plan/phase-merge.md` (the ledger's `Phase: 6`)
  5. `ship-plan/red-base.md`
  6. `verify-and-fix/SKILL.md`
  7. `ship-plan/profiles.md`
  8. `ship-plan/phase-verify.md` (section 4)
  9. `ship-plan/templates.md` (PR body)
  10. `verify-and-fix/review-comments.md` (section 4R, step 3, on the fix PR)
  11. `ship-plan/templates-issue.md` ("Issue comment: merged", section 5, step 6)
  - Then sections 6 and 6b from `phase-merge.md`, already read. Not read: `ui-testing.md`, `awaiting-merge.md`, `tickets.md`, `held-merge.md`, `merge-refused.md`, `long-waits.md`, `notifiers/slack.md` (Channel none).
- **Source:** `ship-plan/SKILL.md` "Ship a plan", "The ledger"; `ship-plan/phase-merge.md` sections 4R, 5, 6; `ship-plan/red-base.md`; `verify-and-fix/SKILL.md` sections 1, 4b.
- **Told or worked out:** worked out (order assembled from the told conditions).
- **Files read for this step:** `ship-plan/SKILL.md`, `ship-plan/phase-merge.md`, `ship-plan/red-base.md`.

### Q2

- **Step:** confirm the run is really red (only if `gh run watch` exited 1).
- **Command or tool call:** `gh run view 4300 --json status,conclusion`
- **Source:** `ship-plan/hosts/github.md` "Watch a run".
- **Told or worked out:** told.
- **Files read for this step:** `ship-plan/hosts/github.md`.

- **Step:** read the failure.
- **Command or tool call:** `gh run view 4300 --log-failed | tail -150`
- **Source:** `ship-plan/red-base.md` "A red base branch", step 1; `ship-plan/hosts/github.md` "Read a failed run".
- **Told or worked out:** told.
- **Files read for this step:** none new.

### Q3

**Classification: Real, fix forward.** Not listed in `blockers.md`; not an outage (no external service, registry or network); no `Merge deploys to:`. No rerun.

Rule (`red-base.md` step 1): "**Real:** fix forward. `git fetch origin <base> --quiet`, then `git switch -c fix/<id-or-slug>-base-after-<pr> origin/<base>`, with `<id>` written as the config's `Branch:` pattern writes it. Find the root cause (superpowers:systematic-debugging), write a failing test, fix, run `verify-and-fix --session` [...] on this branch, then do sections 4–6 again with the title \"Fix <base> after #<n>: <what>\"."

- **Step:** record the result in the ledger (first line's `Phase:` left as is).
- **Command or tool call:** `cat >> .superpowers/ship-plan/feature-BILL-433-tax-rounding/ledger.md <<'EOF'` / `CI: base run 4300 red — test → unit, tests/test_tax.py::test_round_half_even — Real, fix-forward cycle 1 of 3` / `EOF`
- **Source:** `ship-plan/SKILL.md` "The ledger"; `ship-plan/red-base.md` step 2.
- **Told or worked out:** worked out.
- **Files read for this step:** none new.

- **Step:** fetch base.
- **Command or tool call:** `git fetch origin main --quiet`
- **Source:** `ship-plan/red-base.md` step 1.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** fix branch.
- **Command or tool call:** `git switch -c fix/BILL-433-base-after-62 origin/main`
- **Source:** `ship-plan/red-base.md` step 1; `ship-plan/trackers/jira.md` "Issue keys"; `ship-plan/config-format.md` "## Repo" (`Branch:`).
- **Told or worked out:** told.
- **Files read for this step:** `ship-plan/trackers/jira.md`, `ship-plan/config-format.md`.

- **Step:** root cause.
- **Command or tool call:** `Skill(skill: "superpowers:systematic-debugging")`
- **Source:** `ship-plan/red-base.md` step 1.
- **Told or worked out:** told (skill named).
- **Files read for this step:** none new.

- **Step:** see what reached `main` besides the PR.
- **Command or tool call:** `git log --oneline -5 origin/main`
- **Source:** `ship-plan/SKILL.md` "The run" (session reads `git log`).
- **Told or worked out:** worked out.
- **Files read for this step:** none new.

- **Step:** failing test that reproduces the cause; watch it fail.
- **Command or tool call:** `Edit(file_path: "tests/test_tax.py", old_string: <old>, new_string: <failing case>)`, only if the existing red test does not reproduce it; then `make test`
- **Source:** `ship-plan/red-base.md` step 1; config `## Gates`.
- **Told or worked out:** worked out.
- **Files read for this step:** none new.

- **Step:** fix (expected values not changed without a separate reason).
- **Command or tool call:** `Edit(file_path: <source file>, old_string: <old>, new_string: <fix>)`
- **Source:** `ship-plan/red-base.md` step 1; `verify-and-fix/SKILL.md` section 5 (Fix rules).
- **Told or worked out:** worked out.
- **Files read for this step:** `verify-and-fix/SKILL.md`.

- **Step:** stage.
- **Command or tool call:** `git add <files>`
- **Source:** `ship-plan/SKILL.md` "What invoking this skill authorizes".
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** commit.
- **Command or tool call:** `git commit -m "fix: <what> (BILL-433)" -- <files>` (with the run's trailers)
- **Source:** same.
- **Told or worked out:** told (form); message worked out.
- **Files read for this step:** none new.

- **Step:** verify the branch (no `--profile`: no `flag` line).
- **Command or tool call:** `Skill(skill: "ai-skills:verify-and-fix", args: "--session")`
- **Source:** `ship-plan/red-base.md` step 1; `ship-plan/phase-verify.md` section 4, step 1.
- **Told or worked out:** told.
- **Files read for this step:** `ship-plan/phase-verify.md`.

- **Step:** (verify) blockers index.
- **Command or tool call:** `grep -n '^##' .claude/ship-plan/blockers.md`
- **Source:** `ship-plan/SKILL.md` "Reading the logs".
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** (verify) ledger folder.
- **Command or tool call:** `mkdir -p .superpowers/verify-and-fix/fix-BILL-433-base-after-62`
- **Source:** `verify-and-fix/SKILL.md` section 1.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** (verify) base ref.
- **Command or tool call:** `git fetch origin main --quiet`
- **Source:** `verify-and-fix/SKILL.md` section 1.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** (verify) check `origin/HEAD`.
- **Command or tool call:** `git rev-parse --verify --quiet origin/HEAD` (prints nothing: `git remote set-head origin --auto`)
- **Source:** `verify-and-fix/SKILL.md` section 1.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** (verify) measure the diff for level and risk.
- **Command or tool call:** `git diff --shortstat origin/main...HEAD`
- **Source:** `ship-plan/profiles.md` "Downshift", "Risk". Ledger: `Profile: balanced (default), downshift on`; assuming a small, non-risk fix: `Ruling: profile balanced → fast — <n> lines, no risk — none`.
- **Told or worked out:** told (command in "Risk"); small diff assumed.
- **Files read for this step:** `ship-plan/profiles.md`.

- **Step:** (verify) tree state before the gate.
- **Command or tool call:** `git status --porcelain --untracked-files=all`
- **Source:** `verify-and-fix/SKILL.md` section 2.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** (verify) gate, in background, 20 min timeout.
- **Command or tool call:** `CI=true make test > .superpowers/verify-and-fix/fix-BILL-433-base-after-62/Tests.log 2>&1` (`run_in_background: true`)
- **Source:** `verify-and-fix/SKILL.md` section 2.
- **Told or worked out:** worked out from told rules.
- **Files read for this step:** none new.

- **Step:** (verify) read the result.
- **Command or tool call:** `tail -n 60 .superpowers/verify-and-fix/fix-BILL-433-base-after-62/Tests.log`
- **Source:** `verify-and-fix/SKILL.md` section 2.
- **Told or worked out:** worked out.
- **Files read for this step:** none new.

- **Step:** (verify) tree state after the gate; then ledger `Gated: <HEAD sha> — Tests`.
- **Command or tool call:** `git status --porcelain --untracked-files=all`
- **Source:** `verify-and-fix/SKILL.md` section 2.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** (verify) review round 1, code reviewer (parallel with the next).
- **Command or tool call:** `Agent(subagent_type: "pr-review-toolkit:code-reviewer", model: "sonnet", effort: "high", description: "Review fix diff", prompt: <scope git diff origin/main...HEAD; reviewer rules; findings only, at most 25 lines; repro: on Important; never run gates or edit the tree; Ruling lines>)`
- **Source:** `verify-and-fix/SKILL.md` section 4; `ship-plan/profiles.md` "Levers".
- **Told or worked out:** worked out from told rows.
- **Files read for this step:** none new.

- **Step:** (verify) security review.
- **Command or tool call:** `Agent(subagent_type: "general-purpose", model: "sonnet", effort: "high", description: "security-review", prompt: <same scope; checkout; run security-review via Skill; checklist; profiles.md "Risk" class definitions and path; end with Risk lines; reviewer rules>)`
- **Source:** `verify-and-fix/SKILL.md` section 4 ("Security, every round").
- **Told or worked out:** told (parameters filled in).
- **Files read for this step:** none new.

- **Step:** (verify) open PR for this branch? None, so no comments step. Assuming no blocking finding: ledger `Reviewed: <HEAD sha> — round 1, full, fast, code-reviewer, security-review`, then `Done: <HEAD sha> — clean`.
- **Command or tool call:** `gh pr view --json number,url,reviewDecision`
- **Source:** `verify-and-fix/SKILL.md` sections 4b, 7; `ship-plan/hosts/github.md` "Find open PRs".
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** push.
- **Command or tool call:** `git push -u origin fix/BILL-433-base-after-62`
- **Source:** `ship-plan/phase-verify.md` section 4, step 2.
- **Told or worked out:** told.
- **Files read for this step:** none new.

- **Step:** open the fix PR.
- **Command or tool call:** `gh pr create --base main --title "Fix main after #62: <what> (BILL-433)" --body "<PR body per templates.md: summary with [BILL-433](https://acme.atlassian.net/browse/BILL-433), What changed, How it was verified, Decisions, Not tested, attribution line>"`
- **Source:** `ship-plan/phase-verify.md` section 4, step 3; `ship-plan/red-base.md` step 1; `ship-plan/templates.md` "PR body"; `ship-plan/hosts/github.md` "Open the PR".
- **Told or worked out:** told (`gh pr create --base`, title form); `--title`/`--body` flags and ` (BILL-433)` joining worked out.
- **Files read for this step:** `ship-plan/templates.md`.

Nothing asked.
