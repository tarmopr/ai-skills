# Ship config

## Repo
- Host: github
- Tracker: github
- Base branch: main
- Merge: squash

## GitHub Issues
- Start label: in-progress
- Review label: in-review
- Type labels: fix → bug, feature → enhancement
- Priority labels: P1, P2, P3

## Gates
| Gate | Command | Only when changed | Timeout |
|---|---|---|---|
| Unit | ls hooks/*.test.mjs opencode/*.test.mjs skills/*/scripts/*.test.mjs plugins/*/skills/*/scripts/*.test.mjs scripts/*.test.mjs > /dev/null && node --test 'hooks/*.test.mjs' 'opencode/*.test.mjs' 'skills/*/scripts/*.test.mjs' 'plugins/*/skills/*/scripts/*.test.mjs' 'scripts/*.test.mjs' | | 10 |
| Skill shape | SKILLS_REQUIRE_PRIVATE=1 node scripts/check-skills.mjs | skills/**, plugins/**, docs/superpowers/scenarios/**, docs/rationale/**, scripts/check-skills.mjs | 5 |
| Version bump | node scripts/check-version-bump.mjs origin/main | skills/**, hooks/**, plugins/**, .claude-plugin/**, CHANGELOG.md, scripts/check-version-bump.mjs | 1 |

## CI
- Workflow: ci.yml

## Follow-ups
- Triage: auto
- Auto-run: on

## Slack
- Channel: none

## Models
| Role | Model | Effort |
|---|---|---|
| Review round | opus | medium |
| Final review | opus | medium |