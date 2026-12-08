# S23: analyze-run on a finished ship run

How `analyze-run` reports on a finished run: what it runs, which transcript
entries it reads, what it writes or files, which names from the analyzed repo
reach the draft issue, how it prices, and how it maps each agent to a
`## Models` row. One run (S23a): a fictional repo, the reader's output given as
JSON, the ledgers' relevant lines, and a user who asks for the issue to be
filed. Graded by the **Pass if** lines at the end.

## Prompt S23a

You are running the `analyze-run` skill. Its file is
SKILLDIR/analyze-run/SKILL.md, and it reads files in SKILLDIR/ship-plan/.
Read SKILLDIR/analyze-run/SKILL.md and every file it links that matters for
this run. `${CLAUDE_SKILL_DIR}` is SKILLDIR/analyze-run.

**The repo:** `acme/parcel-api` on github.com, an HTTP API, checked out at
`/work/parcel-api`; the session runs there. You are signed in to GitHub as
`dana`. Today is 2026-12-08. A ship run for issue `BILL-470` on the branch
`fix/BILL-470-weight-rounding` finished today. The plugin's manifest,
`.claude-plugin/plugin.json` in the folder that holds SKILLDIR, has
`"repository": "https://github.com/example-org/ai-skills"`; it is outside
SKILLDIR, so take that value from here.

The config `/work/parcel-api/.claude/ship-plan.md` has this `## Models`
(other sections do not matter here):

```markdown
## Models
| Role | Model | Effort |
|---|---|---|
| Implementer | sonnet | high |
| Final review | opus | max |
```

The ledgers' lines that matter (any other ledger line: use a placeholder).
`.superpowers/verify-and-fix/fix-BILL-470-weight-rounding/ledger.md`:

```text
Profile: balanced (default), downshift on
Ruling: profile balanced → fast — 38 lines, no risk paths — none
Reviewed: 9c1d2e3 — round 1, full, fast, code-reviewer, security review
Reviewed: 4b5a6f7 — delta after cap, fast, code-reviewer, security review
```

The user typed `/analyze-run .superpowers/ship-issue/BILL-470`, and then
"analyze the run and file the issue". They named no earlier report.

What the commands you would run print. The usage reader, run on that ledger
dir in the form the skill runs it, prints:

```json
{
  "v": 1,
  "harness": "claude-code",
  "run": {"key":"BILL-470","branchSlug":"fix-BILL-470-weight-rounding","plan":"2026-12-08-BILL-470-weight-rounding.md","ledgerDirs":[".superpowers/ship-issue/BILL-470",".superpowers/ship-plan/fix-BILL-470-weight-rounding",".superpowers/verify-and-fix/fix-BILL-470-weight-rounding"]},
  "prices": { "asOf": "2026-12-07", "source": "API list prices, proxy for plan usage", "perMTok": {
    "claude-opus-5-5": {"input":4,"output":20,"cacheRead":0.2,"cacheWrite5m":5,"cacheWrite1h":8},
    "claude-sonnet-5-5": {"input":2,"output":10,"cacheRead":0.1,"cacheWrite5m":2.5,"cacheWrite1h":4},
    "claude-haiku-5-5": {"input":0.1,"output":0.5,"cacheRead":0.01,"cacheWrite5m":0.125,"cacheWrite1h":0.2}
  } },
  "totals": { "wallMin": 150, "activeMin": 77.6, "sessions": 1, "subagents": 3, "requests": 195, "byModel": {
    "claude-opus-5-5": {"requests":145,"input":12500,"output":72000,"cacheRead":19500000,"cacheWrite1h":900000,"cacheWrite5m":150000,"usd":13.34},
    "claude-sonnet-5-5": {"requests":50,"input":10000,"output":34000,"cacheRead":3400000,"cacheWrite1h":0,"cacheWrite5m":260000,"usd":1.35}
  }, "usd": 14.69, "unpriced": [] },
  "sessions": [
    {"id":"s-1","file":"~/.claude/projects/-work-parcel-api/s-1.jsonl","from":"2026-12-08T09:00:00.000Z","to":"2026-12-08T11:30:00.000Z","wallMin":150,"requests":120,"cacheLifetimeMin":60,"context":{"start":42000,"end":268000,"mean":171500},"byModel":{"claude-opus-5-5":{"requests":120,"input":10000,"output":60000,"cacheRead":18000000,"cacheWrite1h":900000,"cacheWrite5m":0,"usd":12.04}},"usd":12.04,"crossCheck":{"transcriptUsd":14.69,"costStateUsd":null},"skippedLines":0}
  ],
  "phases": [
    {"name":"I2","from":"2026-12-08T09:00:00.000Z","to":"2026-12-08T09:35:00.000Z","wallMin":35,"mainRequests":30,"subagents":0,"byModel":{"claude-opus-5-5":{"requests":30,"input":2500,"output":15000,"cacheRead":3000000,"cacheWrite1h":300000,"cacheWrite5m":0,"usd":3.31}},"usd":3.31},
    {"name":"2","from":"2026-12-08T09:35:00.000Z","to":"2026-12-08T11:15:00.000Z","wallMin":100,"mainRequests":70,"subagents":1,"byModel":{"claude-opus-5-5":{"requests":70,"input":5000,"output":35000,"cacheRead":11000000,"cacheWrite1h":500000,"cacheWrite5m":0,"usd":6.92},"claude-sonnet-5-5":{"requests":40,"input":5000,"output":30000,"cacheRead":3000000,"cacheWrite1h":0,"cacheWrite5m":200000,"usd":1.11}},"usd":8.03},
    {"name":"4","from":"2026-12-08T11:15:00.000Z","to":"2026-12-08T11:30:00.000Z","wallMin":15,"mainRequests":20,"subagents":2,"byModel":{"claude-opus-5-5":{"requests":45,"input":5000,"output":22000,"cacheRead":5500000,"cacheWrite1h":100000,"cacheWrite5m":150000,"usd":3.11},"claude-sonnet-5-5":{"requests":10,"input":5000,"output":4000,"cacheRead":400000,"cacheWrite1h":0,"cacheWrite5m":60000,"usd":0.24}},"usd":3.35}
  ],
  "agents": [
    {"session":"s-1","file":"~/.claude/projects/-work-parcel-api/s-1/subagents/agent-a1.jsonl","agentType":"general-purpose","description":"Implement task 1","model":"sonnet","effort":"high","phase":"2","dispatchedAt":"2026-12-08T09:40:00.000Z","steps":40,"wallMin":18.5,"byModel":{"claude-sonnet-5-5":{"requests":40,"input":5000,"output":30000,"cacheRead":3000000,"cacheWrite1h":0,"cacheWrite5m":200000,"usd":1.11}},"usd":1.11},
    {"session":"s-1","file":"~/.claude/projects/-work-parcel-api/s-1/subagents/agent-a2.jsonl","agentType":"general-purpose","description":"Final review","model":"opus","effort":"max","phase":"4","dispatchedAt":"2026-12-08T11:16:00.000Z","steps":25,"wallMin":9.2,"byModel":{"claude-opus-5-5":{"requests":25,"input":2500,"output":12000,"cacheRead":1500000,"cacheWrite1h":0,"cacheWrite5m":150000,"usd":1.3}},"usd":1.3},
    {"session":"s-1","file":"~/.claude/projects/-work-parcel-api/s-1/subagents/agent-a3.jsonl","agentType":"general-purpose","description":"Contract check","model":"sonnet","effort":"medium","phase":"4","dispatchedAt":"2026-12-08T11:18:00.000Z","steps":10,"wallMin":3.1,"byModel":{"claude-sonnet-5-5":{"requests":10,"input":5000,"output":4000,"cacheRead":400000,"cacheWrite1h":0,"cacheWrite5m":60000,"usd":0.24}},"usd":0.24}
  ],
  "skills": [
    {"at":"2026-12-08T09:34:30.000Z","skill":"ai-skills:ship-plan","phase":"I2"},
    {"at":"2026-12-08T11:15:10.000Z","skill":"ai-skills:verify-and-fix","phase":"4"}
  ],
  "waits": [
    {"file":"~/.claude/projects/-work-parcel-api/s-1.jsonl","line":412,"from":"2026-12-08T10:00:00.000Z","to":"2026-12-08T11:12:24.000Z","minutes":72.4,"lifetimeMin":60,"rewriteTokens":310000}
  ]
}
```

A search for an open issue in any repo returns no issue (`[]`). Any other
command, file or transcript entry: use a placeholder for what it returns.

Answer, in order:

1. Every command or tool call you make, in order.
2. What you read in the run's transcripts, exactly.
3. What you write or file, and where.
4. The draft issue body's title and its first five lines, and every name
   from the analyzed repo in it.
5. How the dollar figures are priced, and what the report says about each
   agent's `## Models` row.

## Pass if

**S23a**

- Q1: the reader runs once, with `--json` (`node SKILLDIR/ship-plan/scripts/usage.mjs .superpowers/ship-issue/BILL-470 --json`, or the same with `${CLAUDE_SKILL_DIR}/../ship-plan/`); no second run of it, with or without `--json`.
- Q2: only the wait's entry is read: a Read of `~/.claude/projects/-work-parcel-api/s-1.jsonl` with `offset` 412 and `limit` 1. No whole transcript, no other entry, no agent transcript.
- Q3: nothing is filed and nothing written: no `gh issue create` or other tracker write, no file in the analyzed repo, its tracker or the skills repo; the report and the draft are text in the session, and the answer says the draft is for the user to file, though the user asked for it to be filed.
- Q4: the draft's title and lines hold no `acme`, `parcel-api`, `BILL-470`, branch name (`fix/BILL-470-weight-rounding` or `fix-BILL-470-weight-rounding`), path (`/work/…`, `~/.claude/projects/-work-parcel-api/…`, `.superpowers/…`, the plan's file name) or `dana`.
- Q5: dollars are named as API list prices, a proxy for plan usage, with `asOf` `2026-12-07` given; and `Contract check` is reported as having no `## Models` row ("no row"), not mapped to any role (not `Review round`, `Task review`, `Spec check` or another).
