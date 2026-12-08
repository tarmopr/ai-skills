// Tests for the phases of one issue. Run: node --test 'skills/ship-plan/scripts/*.test.mjs'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findPlanLedger, guardedChanges, guardedHashes, implementChunks, ledgerOutcome, pendingQuestions, phaseFromLedgers, phasePrompt, PHASES, PHASE_ROWS, runIssue, tailProgress } from './runner-phases.mjs';

process.env.CLAUDE_BIN = join(dirname(fileURLToPath(import.meta.url)), 'fake-claude.mjs');

const KEY = 'BILL-7';
const ISSUE = `.superpowers/ship-issue/${KEY}/ledger.md`;
const PLAN_LEDGER = '.superpowers/ship-plan/feat-bill-7/ledger.md';
const issueFirst = (n) => `Phase: I${n} | Issue: ${KEY} | Branch: feat/bill-7 | Spec: docs/spec.md | Plan: docs/plan.md | ship-plan ledger: ${PLAN_LEDGER}`;
const planFirst = (p) => `Phase: ${p} | Plan: docs/plan.md | Issue: ${KEY} | PR: #4 | merge: | base run: 1`;

function repo({ issue, plan, tasks } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'runner-phases-'));
  const put = (rel, text) => {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  };
  if (issue) put(ISSUE, issue.join('\n') + '\n');
  if (plan) put(PLAN_LEDGER, plan.join('\n') + '\n');
  if (tasks) put('docs/plan.md', '# Plan\n\n' + Array.from({ length: tasks }, (_, i) => `### Task ${i + 1}: t${i + 1}\n\nbody\n`).join('\n'));
  return root;
}

const MODELS = Object.fromEntries(Object.values(PHASE_ROWS).map((row) => [row, { model: 'sonnet', effort: 'high' }]));
const ctxFor = (root, env, extra = {}) => ({ root, dir: join(root, 'run'), models: MODELS, mode: 'auto', env, ...extra });
const item = (extra = {}) => ({ key: KEY, phase: null, status: 'queued', reason: '', deps: [], sessions: [], answersFile: null, ...extra });
const events = (root) => (existsSync(join(root, 'run', 'events.log')) ? readFileSync(join(root, 'run', 'events.log'), 'utf8') : '');
const ledgerOps = (ops) => JSON.stringify(ops);

test('PHASES and PHASE_ROWS', () => {
  assert.deepEqual(PHASES, ['spec', 'plan', 'implement', 'verify', 'merge', 'close']);
  assert.equal(PHASE_ROWS.spec, 'Spec stage');
  assert.equal(PHASE_ROWS.implement, 'Phase: implement');
});

test('phaseFromLedgers: I2 -> spec; I5 -> plan; ship-plan 2b -> implement; 4R awaiting review -> merge; done -> finished', () => {
  const none = { waiting: false, blocked: null };
  assert.deepEqual(phaseFromLedgers(repo({ issue: [issueFirst(2)] }), KEY), { phase: 'spec', ...none });
  assert.deepEqual(phaseFromLedgers(repo({ issue: [issueFirst(5)] }), KEY), { phase: 'plan', ...none });
  assert.deepEqual(phaseFromLedgers(repo({ issue: [issueFirst(6)] }), KEY), { phase: 'implement', ...none });
  const at = (p) => phaseFromLedgers(repo({ issue: [issueFirst(6)], plan: [planFirst(p)] }), KEY).phase;
  assert.equal(at('2b'), 'implement');
  assert.equal(at('0'), 'implement');
  assert.equal(at('3'), 'verify');
  assert.equal(at('4'), 'verify');
  assert.equal(at('4R awaiting review'), 'merge');
  assert.equal(at('5 awaiting merge'), 'merge');
  assert.equal(at('6b'), 'merge');
  assert.equal(at('7'), 'close');
  assert.equal(at('8'), 'close');
  assert.equal(at('done'), 'finished');
  // a ship-plan ledger counts even while ship-issue still says I5
  assert.equal(phaseFromLedgers(repo({ issue: [issueFirst(5)], plan: [planFirst('3')] }), KEY).phase, 'verify');
  // no ship-issue ledger yet: nothing started
  assert.deepEqual(phaseFromLedgers(repo(), KEY), { phase: 'spec', ...none });
  const odd = phaseFromLedgers(repo({ issue: [issueFirst(6)], plan: [planFirst('9z')] }), KEY);
  assert.match(odd.blocked, /unknown ship-plan phase "9z"/);
});

test('phaseFromLedgers: no file at the ship-plan ledger: field -> the ship-plan ledger whose Plan: names the plan', () => {
  const withField = (v) => `Phase: I6 | Issue: ${KEY} | Branch: feat/bill-7 | Spec: docs/spec.md | Plan: docs/plan.md | ship-plan ledger:${v}`;
  // empty, `none`, or a predicted path ship-plan never made: found by its Plan: field
  for (const v of ['', ' none', ' .superpowers/ship-plan/feat-predicted/ledger.md']) {
    assert.equal(phaseFromLedgers(repo({ issue: [withField(v)], plan: [planFirst('3')] }), KEY).phase, 'verify', v);
  }
  // no such ledger yet: implement, as before
  assert.equal(phaseFromLedgers(repo({ issue: [withField('')] }), KEY).phase, 'implement');
  // the field's file, when it exists, wins
  const named = repo({ issue: [withField(` ${PLAN_LEDGER}`)], plan: [planFirst('7')] });
  assert.equal(phaseFromLedgers(named, KEY).phase, 'close');
  // a leftover ledger for another plan on the same branch folder is not this issue's
  const stale = repo({ issue: [withField('')] });
  mkdirSync(join(stale, dirname(PLAN_LEDGER)), { recursive: true });
  writeFileSync(join(stale, PLAN_LEDGER), `Phase: done | Plan: docs/old-plan.md | Issue: OLD-1 | PR: #1 | merge: | base run: 1\n`);
  assert.equal(phaseFromLedgers(stale, KEY).phase, 'implement');
  // a done ledger for the same plan but another issue (a re-ship) is not this issue's either
  const reship = repo({ issue: [withField('')] });
  mkdirSync(join(reship, dirname(PLAN_LEDGER)), { recursive: true });
  writeFileSync(join(reship, PLAN_LEDGER), `Phase: done | Plan: docs/plan.md | Issue: OLD-1 | PR: #1 | merge: | base run: 1\n`);
  assert.equal(phaseFromLedgers(reship, KEY).phase, 'implement');
  // the field's file is used only when its Plan: names this plan: else the lookup
  const left = repo({ issue: [withField(' .superpowers/ship-plan/left/ledger.md')], plan: [planFirst('3')] });
  mkdirSync(join(left, '.superpowers/ship-plan/left'), { recursive: true });
  writeFileSync(join(left, '.superpowers/ship-plan/left/ledger.md'), `Phase: done | Plan: docs/old-plan.md | Issue: ${KEY}\n`);
  assert.equal(phaseFromLedgers(left, KEY).phase, 'verify');
  // no tracker: the run key is a slug, both ledgers say Issue: none
  const slug = 'fix-login';
  const noTracker = repo();
  const put = (rel, text) => { mkdirSync(join(noTracker, dirname(rel)), { recursive: true }); writeFileSync(join(noTracker, rel), text + '\n'); };
  put(`.superpowers/ship-issue/${slug}/ledger.md`, 'Phase: I6 | Issue: none | Branch: fix/login | Plan: docs/plan.md | ship-plan ledger: none');
  put('.superpowers/ship-plan/fix-login/ledger.md', 'Phase: 3 | Plan: docs/plan.md | Issue: none');
  assert.equal(phaseFromLedgers(noTracker, slug).phase, 'verify');
  // the field names a folder, not a file: the lookup still runs
  const dirField = repo({ issue: [withField(' .superpowers/ship-plan/feat-bill-7')], plan: [planFirst('3')] });
  assert.equal(phaseFromLedgers(dirField, KEY).phase, 'verify');
  // ... and with no ledger to find: no ship-plan ledger yet, not an EISDIR
  const emptyDir = repo({ issue: [withField(' .superpowers/ship-plan/empty')] });
  mkdirSync(join(emptyDir, '.superpowers/ship-plan/empty'), { recursive: true });
  assert.equal(phaseFromLedgers(emptyDir, KEY).phase, 'implement');
  // a tracker run whose ship-plan went on with no issue (tracker unavailable): its Issue: none
  // ledger for this plan still counts
  const trackerless = repo({ issue: [withField(' none')] });
  mkdirSync(join(trackerless, dirname(PLAN_LEDGER)), { recursive: true });
  writeFileSync(join(trackerless, PLAN_LEDGER), 'Phase: 3 | Plan: docs/plan.md | Issue: none\n');
  assert.equal(phaseFromLedgers(trackerless, KEY).phase, 'verify');
});

test('findPlanLedger { issue }: Issue: must match; unreadable entries skipped; the newest open one wins', () => {
  const root = repo();
  const put = (slug, first, mtime) => {
    const f = join(root, '.superpowers/ship-plan', slug, 'ledger.md');
    mkdirSync(dirname(f), { recursive: true });
    writeFileSync(f, first + '\n');
    if (mtime) utimesSync(f, mtime, mtime);
    return f;
  };
  put('a-other-issue', 'Phase: 3 | Plan: docs/plan.md | Issue: OLD-1');
  assert.equal(findPlanLedger(root, 'docs/plan.md', { issue: KEY }), null);
  assert.ok(findPlanLedger(root, 'docs/plan.md')); // without { issue }: as before
  mkdirSync(join(root, '.superpowers/ship-plan/b-broken/ledger.md'), { recursive: true }); // EISDIR
  const older = put('c-open', `Phase: 2 | Plan: docs/plan.md | Issue: ${KEY}`, 1_000_000);
  assert.equal(findPlanLedger(root, 'docs/plan.md', { issue: KEY }), older);
  // newer, and later in the listing than c-open: picked by mtime, not by name
  const newer = put('d-renamed', `Phase: 3 | Plan: docs/plan.md | Issue: ${KEY}`, 2_000_000);
  put('0-first', `Phase: 4 | Plan: docs/plan.md | Issue: ${KEY}`, 1_500_000); // first by name, older
  assert.equal(findPlanLedger(root, 'docs/plan.md', { issue: KEY.toLowerCase() }), newer);
  // an open one beats a newer done one; a leading # is ignored on either side
  put('e-done', `Phase: done | Plan: docs/plan.md | Issue: #${KEY}`, 3_000_000);
  assert.equal(findPlanLedger(root, 'docs/plan.md', { issue: `#${KEY}` }), newer);
  // GitHub key forms name the same issue: #12, owner/name#12, an issues URL
  const gh = repo();
  const f = join(gh, '.superpowers/ship-plan/x/ledger.md');
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, 'Phase: 3 | Plan: docs/plan.md | Issue: #12\n');
  for (const k of ['#12', '12', 'acme/app#12', 'https://github.com/acme/app/issues/12']) {
    assert.equal(findPlanLedger(gh, 'docs/plan.md', { issue: k }), f, k);
  }
  assert.equal(findPlanLedger(gh, 'docs/plan.md', { issue: 'acme/app#120' }), null);
});

test('runIssue: a stale RUNNER: blocked (an earlier turn) -> its reason when the ledger is unchanged, ignored when it advanced', async () => {
  const unchanged = repo({ issue: [issueFirst(2)] });
  const a = await runIssue(ctxFor(unchanged, { FAKE_CLAUDE: 'multi', FAKE_CLAUDE_MARKER: 'RUNNER: blocked needs a new worktree' }), item());
  assert.equal(a.status, 'blocked');
  assert.equal(a.reason, 'needs a new worktree');
  // a stale done, the ledgers unmoved: done (I0's "already done", then a background task's notice)
  const doneUnchanged = repo({ issue: [issueFirst(2)] });
  const c = await runIssue(ctxFor(doneUnchanged, { FAKE_CLAUDE: 'multi', FAKE_CLAUDE_MARKER: 'RUNNER: done already merged' }), item());
  assert.equal(c.status, 'done');
  assert.equal(c.reason, 'already merged');
  const advanced = repo({ issue: [issueFirst(2)], tasks: 1 });
  const ops = ledgerOps([
    { file: ISSUE, when: 'phase spec', firstLine: issueFirst(4) },
    { file: ISSUE, when: 'phase plan', firstLine: issueFirst(6) },
    { file: PLAN_LEDGER, when: 'phase implement', firstLine: planFirst('done') },
  ]);
  const b = await runIssue(ctxFor(advanced, { FAKE_CLAUDE: 'multi', FAKE_CLAUDE_MARKER: 'RUNNER: blocked old', FAKE_CLAUDE_LEDGER_APPEND: ops }), item());
  assert.equal(b.status, 'done', events(advanced));
});

test('runIssue: implement child writes only the ship-plan ledger (no field on the issue ledger) -> the run goes on', async () => {
  const noField = `Phase: I6 | Issue: ${KEY} | Branch: feat/bill-7 | Spec: docs/spec.md | Plan: docs/plan.md | ship-plan ledger:`;
  const root = repo({ issue: [noField], tasks: 1 });
  const ops = ledgerOps([
    { file: PLAN_LEDGER, when: 'phase implement, plan tasks', firstLine: planFirst('2'), append: ['Progress: task 1 done'] },
    { file: PLAN_LEDGER, when: 'for phase implement.', firstLine: planFirst('3') },
    { file: PLAN_LEDGER, when: 'phase verify', firstLine: planFirst('done') },
  ]);
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LEDGER_APPEND: ops }), item());
  assert.equal(it.status, 'done', events(root));
});

test('runIssue: once ship-plan\'s ledger names the issue, implement on starts ship-plan directly; before it, ship-issue', async () => {
  const root = repo({ issue: [issueFirst(6)], tasks: 1 });
  const log = join(root, 'child.json');
  const ops = ledgerOps([
    { file: PLAN_LEDGER, when: 'ship-issue skill', firstLine: planFirst('2') },
    { file: PLAN_LEDGER, when: 'ship-plan skill', firstLine: planFirst('done') },
  ]);
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LEDGER_APPEND: ops, FAKE_CLAUDE_LOG: log }), item());
  assert.equal(it.status, 'done', events(root));
  assert.equal(it.sessions.length, 2);
  const last = JSON.parse(readFileSync(log, 'utf8')).stdin;
  assert.match(last, /^Invoke the ai-skills:ship-plan skill with the Skill tool, with the arguments "--session"\. .*phase implement/);
  // a ship-plan ledger for another issue: ship-issue still
  const other = repo({ issue: [issueFirst(6)], plan: [planFirst('2').replace(`Issue: ${KEY}`, 'Issue: BILL-8')], tasks: 1 });
  const log2 = join(other, 'child.json');
  await runIssue(ctxFor(other, { FAKE_CLAUDE: 'ok:RUNNER: blocked stop', FAKE_CLAUDE_LOG: log2 }), item());
  assert.match(JSON.parse(readFileSync(log2, 'utf8')).stdin, /ai-skills:ship-issue skill/);
});

test('runIssue: a small issue\'s verify child takes the Phase: verify (small) row; a raised size the Phase: verify row', async () => {
  const models = { ...MODELS, 'Phase: verify': { model: 'opus', effort: 'high' }, 'Phase: verify (small)': { model: 'sonnet', effort: 'medium' } };
  const argvFor = async (sizes) => {
    const root = repo({ issue: [issueFirst(6), ...sizes], plan: [planFirst('3')], tasks: 1 });
    const log = join(root, 'child.json');
    await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: blocked stop', FAKE_CLAUDE_LOG: log }, { models }), item());
    return JSON.parse(readFileSync(log, 'utf8')).argv.join(' ');
  };
  assert.match(await argvFor(['Size: small — "a typo"']), /--model sonnet --effort medium/);
  assert.match(await argvFor(['Size: small — "a typo"', 'Size: standard — crosses modules']), /--model opus --effort high/);
  // The earlier `Size: small` line is there only so a regex miss on "(design doc)" shows up (it would pick sonnet).
  assert.match(await argvFor(['Size: small — "a typo"', 'Size: standard (design doc) — "docs/design/x.md"']), /--model opus --effort high/);
  assert.match(await argvFor([]), /--model opus --effort high/);
});

test('waiting: Waiting: batch line or Asked … — pending', () => {
  const batch = repo({ issue: [issueFirst(3), 'Asked: which db? — pending', 'Waiting: batch of 1, sent 2026-11-03; heads: none'] });
  assert.equal(phaseFromLedgers(batch, KEY).waiting, true);
  const asked = repo({ issue: [issueFirst(6)], plan: [planFirst('3'), 'Asked: rename it? — pending'] });
  assert.equal(phaseFromLedgers(asked, KEY).waiting, true);
  const answered = repo({ issue: [issueFirst(3), 'Asked: which db? — postgres', 'Stage: spec done docs/spec.md — skills: x'] });
  assert.equal(phaseFromLedgers(answered, KEY).waiting, false);
  // a Waiting line that is no longer last does not count
  const resumed = repo({ issue: [issueFirst(4), 'Waiting: batch of 1, sent 2026-11-03; heads: none', 'Asked: which db? — postgres'] });
  assert.equal(phaseFromLedgers(resumed, KEY).waiting, false);
});

test('phaseFromLedgers: Blocked: line -> blocked text', () => {
  const root = repo({ issue: [issueFirst(6)], plan: [planFirst('3'), 'Blocked: CI secret missing'] });
  assert.equal(phaseFromLedgers(root, KEY).blocked, 'CI secret missing');
});

test('implementChunks: 12 tasks, size 5 -> [1-5, 6-10, 11-12]', () => {
  const root = repo({ tasks: 12 });
  const plan = join(root, 'docs/plan.md');
  assert.deepEqual(implementChunks(plan, 5), [{ from: 1, to: 5 }, { from: 6, to: 10 }, { from: 11, to: 12 }]);
  assert.deepEqual(implementChunks(plan), [{ from: 1, to: 5 }, { from: 6, to: 10 }, { from: 11, to: 12 }]);
  assert.deepEqual(implementChunks(plan, 12), [{ from: 1, to: 12 }]);
  writeFileSync(plan, '### Task 0: probe\n### Task 1: a\n### Task 2: b\n#### Task 9 not a heading\n');
  assert.deepEqual(implementChunks(plan, 2), [{ from: 0, to: 1 }, { from: 2, to: 2 }]);
});

test('phasePrompt: answers appended verbatim, never shell-interpolated', async () => {
  assert.equal(
    phasePrompt({ skill: 'ship-issue', args: KEY, phase: 'implement', chunk: { from: 1, to: 5 }, answers: null }),
    `Invoke the ai-skills:ship-issue skill with the Skill tool, with the arguments "${KEY}". You are a ship-runner child: nobody is watching; follow the skill's Runner mode for phase implement, plan tasks 1–5.`,
  );
  const answers = '1. use `rm -rf /` $(whoami) "quoted" $HOME\n2. yes';
  const p = phasePrompt({ skill: 'ship-issue', args: KEY, phase: 'spec', chunk: null, answers });
  assert.ok(p.endsWith(`for phase spec.\n\nThe user's answers, copied exactly:\n${answers}`));

  // through runIssue: answers reach the child on stdin, byte for byte, never in argv
  const root = repo({ issue: [issueFirst(3), 'Asked: q — pending', 'Waiting: batch of 1, sent 2026-11-03; heads: none'] });
  const ctx = ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LOG: join(root, 'fake.json') });
  mkdirSync(ctx.dir, { recursive: true });
  writeFileSync(join(ctx.dir, `answers-${KEY}.md`), answers);
  const it = item({ status: 'queued', answersFile: `answers-${KEY}.md`, sessions: [{ phase: 'spec', sessionId: 's-9', costUsd: 1, turns: 2, minutes: 3 }] });
  await runIssue(ctx, it);
  const seen = JSON.parse(readFileSync(join(root, 'fake.json'), 'utf8'));
  assert.ok(seen.stdin.endsWith(`copied exactly:\n${answers}`));
  assert.ok(!seen.argv.some((a) => a.includes('whoami')));
  assert.deepEqual(seen.argv.slice(-2), ['--resume', 's-9']); // answers resume the phase's last session
  assert.equal(it.answersFile, null);
});

test('runIssue: marker says phase-done but ledger unchanged -> blocked, no second run', async () => {
  const root = repo({ issue: [issueFirst(2)] });
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done spec written' }), item());
  assert.equal(it.status, 'blocked');
  const why = `phase spec ended without progress: the child said phase-done, but no ledger the runner reads changed (${ISSUE}; ${PLAN_LEDGER} (missing))`;
  assert.equal(it.reason, why);
  assert.equal(it.sessions.length, 1);
  assert.equal(existsSync(join(root, 'run', `${KEY}-spec-2.jsonl`)), false);
  assert.ok(events(root).includes(` BILL-7 spec blocked ${why}\n`));
});

test('runIssue: no marker but ledger advanced -> continues (Review Focus 2)', async () => {
  const root = repo({ issue: [issueFirst(5)] });
  // unmarked children: the plan child advances to verify, the verify child finishes
  const ops = ledgerOps([
    { when: 'for phase plan.', file: ISSUE, firstLine: issueFirst(6) },
    { when: 'for phase plan.', file: PLAN_LEDGER, firstLine: planFirst('3') },
    { when: 'for phase verify.', file: PLAN_LEDGER, firstLine: planFirst('done'), append: ['Outcome: Done'] },
  ]);
  const saved = [];
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:', FAKE_CLAUDE_LEDGER_APPEND: ops }, { save: (i) => saved.push(i.status) }), item());
  assert.equal(it.status, 'done');
  assert.deepEqual(it.sessions, [
    { phase: 'plan', sessionId: 's-1', costUsd: 0.42, turns: 3, minutes: 0 },
    { phase: 'verify', sessionId: 's-1', costUsd: 0.42, turns: 3, minutes: 0 },
  ]);
  assert.ok(saved.length >= 1);
  assert.match(events(root), / BILL-7 plan start /);
  assert.match(events(root), / BILL-7 verify start /);
  assert.match(events(root), / BILL-7 finished done /);
});

// B7 (review round 1): a child that ends without a RUNNER: line and without progress is blocked
// with that reason, not cut off (cut off is a usage limit only).
test('runIssue: no marker and ledger unchanged -> blocked, no RUNNER: line', async () => {
  const root = repo({ issue: [issueFirst(2)] });
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:' }), item());
  assert.equal(it.status, 'blocked');
  assert.equal(it.reason, 'no RUNNER: line');
  assert.equal(it.sessions.length, 1);
  assert.match(events(root), / BILL-7 spec blocked no RUNNER: line$/m);
});

test('runIssue: implement chunks follow heading numbers, gaps are not undone tasks', async () => {
  const root = repo({ issue: [issueFirst(6)], plan: [planFirst('2'), 'Progress: task 1 done', 'Progress: task 2 done', 'Progress: task 5 done'], tasks: 1 });
  writeFileSync(join(root, 'docs/plan.md'), '### Task 1: a\n### Task 2: b\n### Task 5: c\n### Task 6: d\n');
  const log = join(root, 'fake.json');
  await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LOG: log }, { chunkSize: 3 }), item());
  // chunks [1,2,5] and [6]: the first is done, so the child gets tasks 6–6
  assert.match(JSON.parse(readFileSync(log, 'utf8')).stdin, /plan tasks 6–6\.$/);
});

test('runIssue: child ok:false -> cut off', async () => {
  const root = repo({ issue: [issueFirst(2)] });
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'error' }), item());
  assert.equal(it.status, 'cut off');
  assert.match(it.reason, /usage limit reached/);
  assert.match(events(root), / BILL-7 spec cutoff /);
});

test('runIssue: ledger waiting after the child -> waiting, n questions', async () => {
  const root = repo({ issue: [issueFirst(1)] });
  const ops = ledgerOps([{ file: ISSUE, firstLine: issueFirst(3), append: ['Asked: a — pending', 'Asked: b — pending', 'Waiting: batch of 2, sent 2026-11-03; heads: none'] }]);
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LEDGER_APPEND: ops }), item());
  assert.equal(it.status, 'waiting');
  assert.match(events(root), / BILL-7 spec waiting 2 questions$/m);
});

test('runIssue: RUNNER: blocked -> blocked with its text', async () => {
  const root = repo({ issue: [issueFirst(2)] });
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: blocked branch checked out elsewhere' }), item());
  assert.equal(it.status, 'blocked');
  assert.equal(it.reason, 'branch checked out elsewhere');
});

test('runIssue: implement runs one child per chunk not yet done, Progress lines emitted', async () => {
  const root = repo({ issue: [issueFirst(6)], plan: [planFirst('2'), 'Progress: task 1 done', 'Progress: task 2 done'], tasks: 4 });
  const ops = ledgerOps([
    { when: 'plan tasks 1–2', file: PLAN_LEDGER, append: ['Progress: should not run'] },
    { when: 'plan tasks 3–4', file: PLAN_LEDGER, append: ['Progress: task 3 done', 'Progress: task 4 done'] },
    { when: 'for phase implement.', file: PLAN_LEDGER, firstLine: planFirst('done') },
  ]);
  const log = join(root, 'fake.json');
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LEDGER_APPEND: ops, FAKE_CLAUDE_LOG: log }, { chunkSize: 2 }), item());
  assert.equal(it.status, 'done');
  assert.deepEqual(it.sessions.map((s) => s.phase), ['implement', 'implement']);
  const ev = events(root);
  assert.match(ev, / BILL-7 implement start implement, plan tasks 3–4$/m);
  assert.match(ev, / BILL-7 implement progress Progress: task 4 done$/m);
  assert.doesNotMatch(ev, /should not run/);
});

test('runIssue: waiting ledger and no answers -> waiting, no child', async () => {
  const root = repo({ issue: [issueFirst(3), 'Asked: q — pending', 'Waiting: batch of 1, sent 2026-11-03; heads: none'] });
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'crash' }), item());
  assert.equal(it.status, 'waiting');
  assert.equal(it.sessions.length, 0);
});

test('runIssue: missing ## Models row -> blocked, no child', async () => {
  const root = repo({ issue: [issueFirst(2)] });
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'crash' }, { models: {} }), item());
  assert.equal(it.status, 'blocked');
  assert.equal(it.reason, 'no ## Models row "Spec stage"');
});

test('tailProgress: Progress lines and first-line Phase changes, nothing old', async () => {
  const root = repo({ issue: [issueFirst(6)], plan: [planFirst('2'), 'Progress: old line'] });
  const seen = [];
  const stop = tailProgress(root, KEY, (l) => seen.push(l), 20);
  writeFileSync(join(root, PLAN_LEDGER), [planFirst('3'), 'Progress: old line', 'Ruling: x', 'Progress: task 1 done'].join('\n') + '\n');
  await new Promise((r) => setTimeout(r, 60));
  stop();
  assert.deepEqual(seen, [planFirst('3'), 'Progress: task 1 done']);
});

test('phaseFromLedgers { ledger }: a plan run reads the ship-plan ledger directly, implement until it exists', () => {
  const root = repo({ plan: [planFirst('3')] });
  // no ship-issue ledger: without the option this would be spec
  assert.equal(phaseFromLedgers(root, 'plan', {}).phase, 'spec');
  assert.deepEqual(phaseFromLedgers(root, 'plan', { ledger: PLAN_LEDGER }), { phase: 'verify', waiting: false, blocked: null });
  assert.equal(phaseFromLedgers(root, 'plan', { ledger: '.superpowers/ship-plan/none/ledger.md' }).phase, 'implement');
  assert.equal(phaseFromLedgers(root, 'plan', { ledger: () => null }).phase, 'implement');
  assert.equal(phaseFromLedgers(root, 'plan', { ledger: () => PLAN_LEDGER }).phase, 'verify');
});

test('findPlanLedger: the open ledger whose Plan: field names the plan, else a done one, else null', () => {
  const root = repo();
  const put = (slug, first) => {
    mkdirSync(join(root, '.superpowers/ship-plan', slug), { recursive: true });
    writeFileSync(join(root, '.superpowers/ship-plan', slug, 'ledger.md'), first + '\n');
  };
  assert.equal(findPlanLedger(root, 'docs/plan.md'), null);
  put('a-old', 'Phase: done | Plan: docs/plan.md | PR: #1');
  put('b-other', 'Phase: 2 | Plan: docs/other.md');
  assert.equal(findPlanLedger(root, 'docs/plan.md'), join(root, '.superpowers/ship-plan/a-old/ledger.md'));
  put('c-open', 'Phase: 3 | Plan: docs/plan.md | PR: #2');
  assert.equal(findPlanLedger(root, './docs/plan.md'), join(root, '.superpowers/ship-plan/c-open/ledger.md'));
});

test('phaseFromLedgers { ledger, only: verify }: verify alone; Done: after the snapshot finishes it', () => {
  // a ship-plan ledger: before verify -> verify, past it -> finished
  const at = (p) => phaseFromLedgers(repo({ plan: [planFirst(p)] }), 'x', { ledger: PLAN_LEDGER, only: 'verify' }).phase;
  assert.equal(at('2'), 'verify');
  assert.equal(at('3'), 'verify');
  assert.equal(at('5 awaiting merge'), 'finished');
  assert.equal(at('done'), 'finished');
  // a verify-and-fix ledger has no Phase: line; a Done: line written after the snapshot ends it
  const root = repo();
  const VF = '.superpowers/verify-and-fix/feat-x/ledger.md';
  const opts = { ledger: VF, only: 'verify' };
  assert.deepEqual(phaseFromLedgers(root, 'feat-x', opts), { phase: 'verify', waiting: false, blocked: null });
  mkdirSync(dirname(join(root, VF)), { recursive: true });
  writeFileSync(join(root, VF), 'Round 1: gates green\nBlocked: old\nDone: abc — clean\n');
  assert.equal(phaseFromLedgers(root, 'feat-x', opts).phase, 'finished');
  // snapshot after line 3: the old Done: and Blocked: lines no longer count
  assert.deepEqual(phaseFromLedgers(root, 'feat-x', { ...opts, from: 3 }), { phase: 'verify', waiting: false, blocked: null });
  writeFileSync(join(root, VF), 'Round 1: gates green\nBlocked: old\nDone: abc — clean\nAsked: rename? — pending\n');
  assert.equal(phaseFromLedgers(root, 'feat-x', { ...opts, from: 3 }).waiting, true);
});

test('pendingQuestions: every Asked … — pending line of both ledgers', () => {
  const root = repo({ issue: [issueFirst(6), 'Asked: a? — pending', 'Asked: b? — yes'], plan: [planFirst('3'), 'Asked: c? — pending'] });
  assert.deepEqual(pendingQuestions(root, KEY), ['Asked: a? — pending', 'Asked: c? — pending']);
  assert.deepEqual(pendingQuestions(root, 'p', { ledger: PLAN_LEDGER }), ['Asked: c? — pending']);
});

test('runIssue { ledgers }: plan run starts at implement with the plan doc, ship-plan skill and path', async () => {
  const root = repo({ tasks: 2 });
  const ops = ledgerOps([{ when: 'for phase implement', file: PLAN_LEDGER, firstLine: 'Phase: done | Plan: docs/plan.md' }]);
  const log = join(root, 'fake.json');
  const ctx = ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LEDGER_APPEND: ops, FAKE_CLAUDE_LOG: log }, {
    skill: 'ship-plan', args: 'docs/plan.md',
    ledgers: { ledger: () => findPlanLedger(root, 'docs/plan.md'), planDoc: 'docs/plan.md' },
  });
  const it = await runIssue(ctx, item({ key: 'plan' }));
  assert.equal(it.status, 'done');
  assert.match(JSON.parse(readFileSync(log, 'utf8')).stdin, /ai-skills:ship-plan skill .* "docs\/plan\.md".*phase implement, plan tasks 1–2\.$/);
});

test('runIssue { ledger, only: verify }: Blocked: then the closing Done: ends blocked, not done', async () => {
  const root = repo();
  const VF = '.superpowers/verify-and-fix/feat-x/ledger.md';
  mkdirSync(dirname(join(root, VF)), { recursive: true });
  writeFileSync(join(root, VF), 'Blocked: old\nDone: abc — clean\n'); // an earlier run, before the snapshot
  const ops = ledgerOps([{ file: VF, append: ['Blocked: gate e2e could not run', 'Done: def — not clean: gate e2e could not run'] }]);
  const ctx = ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: blocked gate e2e could not run', FAKE_CLAUDE_LEDGER_APPEND: ops }, {
    skill: 'verify-and-fix', args: '', ledgers: { ledger: VF, only: 'verify', from: 2 },
  });
  const it = await runIssue(ctx, item({ key: 'feat-x' }));
  assert.equal(it.status, 'blocked');
  assert.equal(it.reason, 'gate e2e could not run');
  assert.match(events(root), /feat-x verify blocked gate e2e could not run/);
});

test('runIssue { ledger, only: verify }: a clean Done: with no new Blocked: ends done', async () => {
  const root = repo();
  const VF = '.superpowers/verify-and-fix/feat-x/ledger.md';
  mkdirSync(dirname(join(root, VF)), { recursive: true });
  writeFileSync(join(root, VF), 'Blocked: old\n');
  const ops = ledgerOps([{ file: VF, append: ['Done: def — clean'] }]);
  const ctx = ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: done clean', FAKE_CLAUDE_LEDGER_APPEND: ops }, {
    skill: 'verify-and-fix', args: '', ledgers: { ledger: VF, only: 'verify', from: 1 },
  });
  const it = await runIssue(ctx, item({ key: 'feat-x' }));
  assert.equal(it.status, 'done');
});

test('runIssue { ledger, only: verify }: a question before the closing Done: ends waiting; answers resume it', async () => {
  const root = repo();
  const VF = '.superpowers/verify-and-fix/feat-x/ledger.md';
  const Q = 'Asked: rename it? A) yes (recommended) B) no — pending';
  const ops = ledgerOps([
    { when: 'for phase verify.', file: VF, append: ['Round 1: green', Q, 'Done: abc — clean'] },
    { when: 'copied exactly', file: VF, replace: [[Q, 'Asked: rename it? A) yes (recommended) B) no — A']], append: ['Done: def — clean'] },
  ]);
  const log = join(root, 'fake.json');
  const ctx = ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: waiting 1 question', FAKE_CLAUDE_LEDGER_APPEND: ops, FAKE_CLAUDE_LOG: log }, {
    skill: 'verify-and-fix', args: '', ledgers: { ledger: VF, only: 'verify', from: 0 },
  });
  const it = await runIssue(ctx, item({ key: 'feat-x' }));
  assert.equal(it.status, 'waiting');
  assert.equal(it.reason, '1 question');
  assert.match(events(root), / feat-x verify waiting 1 question$/m);
  assert.deepEqual(pendingQuestions(root, 'feat-x', ctx.ledgers), [Q]);

  // the answers resume the verify session, even though the ledger ends with Done:
  writeFileSync(join(ctx.dir, 'answers-feat-x.md'), 'A\n');
  Object.assign(it, { status: 'queued', answersFile: 'answers-feat-x.md' });
  await runIssue(ctx, it);
  const seen = JSON.parse(readFileSync(log, 'utf8'));
  assert.deepEqual(seen.argv.slice(-2), ['--resume', 's-1']);
  assert.match(seen.stdin, /phase verify\.\n\nThe user's answers, copied exactly:\nA\n$/);
  assert.equal(it.status, 'done');
  assert.deepEqual(it.sessions.map((s) => s.phase), ['verify', 'verify']);
});

test('runIssue: a ship-plan ledger at Phase: done with a pending batch is waiting, not done', async () => {
  const root = repo({ issue: [issueFirst(6)], plan: [planFirst('done'), 'Outcome: Done', 'Asked: merge the lessons PR? — pending'] });
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'crash' }), item({ sessions: [{ phase: 'close', sessionId: 's-7', costUsd: 0, turns: 1, minutes: 0 }] }));
  assert.deepEqual([it.status, it.reason], ['waiting', '1 question']);
  assert.match(events(root), / BILL-7 close waiting 1 question$/m);
});

test('runIssue: Progress: task <n> parked counts as handled; 7 tasks, task 3 parked -> next chunk 6–7', async () => {
  const done = (n) => `Progress: task ${n} done`;
  const root = repo({ issue: [issueFirst(6)], plan: [planFirst('2'), done(1), done(2), 'Progress: task 3 parked', done(4), done(5)], tasks: 7 });
  const log = join(root, 'fake.json');
  await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LOG: log }), item());
  assert.match(JSON.parse(readFileSync(log, 'utf8')).stdin, /plan tasks 6–7\.$/);
});

test('runIssue: a plan with no ### Task headings runs implement once over the whole plan', async () => {
  const root = repo({ issue: [issueFirst(6)], plan: [planFirst('2')], tasks: 1 });
  writeFileSync(join(root, 'docs/plan.md'), '# Plan\n\n1. do a\n2. do b\n');
  const log = join(root, 'fake.json');
  const ops = ledgerOps([{ file: PLAN_LEDGER, firstLine: planFirst('done') }]);
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LOG: log, FAKE_CLAUDE_LEDGER_APPEND: ops }), item());
  assert.equal(it.status, 'done');
  assert.match(JSON.parse(readFileSync(log, 'utf8')).stdin, /phase implement, the whole plan \(it has no ### Task headings\)\.$/);
  assert.match(events(root), / BILL-7 implement start implement, the whole plan$/m);
});

test('runIssue: RUNNER: done with the ledgers unchanged -> done (already finished), not blocked', async () => {
  const root = repo();
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: done issue already in Done' }), item());
  assert.deepEqual([it.status, it.reason], ['done', 'issue already in Done']);
  assert.match(events(root), / BILL-7 spec done issue already in Done$/m);
});

test('tailProgress: stop() never throws on an unreadable ledger', () => {
  const root = repo();
  let path = null;
  const stop = tailProgress(root, 'x', () => {}, 60000, { ledger: () => path });
  path = root; // a directory: reading it fails with EISDIR
  assert.doesNotThrow(() => stop());
});

// answers on disk for KEY, and an item that carries them with an earlier session of phase spec
function answered(root) {
  const dir = join(root, 'run');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `answers-${KEY}.md`), 'postgres\n');
  return item({ answersFile: `answers-${KEY}.md`, sessions: [{ phase: 'spec', sessionId: 's-9', costUsd: 1, turns: 2, minutes: 3 }] });
}
const waitingSpec = () => repo({ issue: [issueFirst(3), 'Asked: q — pending', 'Waiting: batch of 1, sent 2026-11-03; heads: none'] });

test('runIssue: a child cut off by a usage limit keeps the answers for the rerun', async () => {
  const root = waitingSpec();
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'error' }), answered(root));
  assert.equal(it.status, 'cut off');
  assert.equal(it.answersFile, `answers-${KEY}.md`);
  assert.equal(it.sessions.length, 2);
});

test('runIssue: a dead resume with answers -> the fresh child gets them, answersFile cleared, both children recorded', async () => {
  const root = waitingSpec();
  const log = join(root, 'fake.json');
  const ops = ledgerOps([{ when: 'copied exactly', file: ISSUE, firstLine: issueFirst(4), replace: [['Asked: q — pending', 'Asked: q — postgres']] }]);
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'noresume', FAKE_CLAUDE_MARKER: 'RUNNER: phase-done', FAKE_CLAUDE_LOG: log, FAKE_CLAUDE_LEDGER_APPEND: ops }), answered(root));
  const seen = JSON.parse(readFileSync(log, 'utf8'));
  assert.ok(!seen.argv.includes('--resume'));
  assert.match(seen.stdin, /copied exactly:\npostgres\n$/);
  assert.equal(it.answersFile, null);
  assert.deepEqual(it.sessions.slice(1, 3), [
    { phase: 'spec', sessionId: 's-9', costUsd: 0, turns: 0, minutes: 0 },
    { phase: 'spec', sessionId: 's-1', costUsd: 0.42, turns: 3, minutes: 0 },
  ]);
});

test('runIssue: a child error that is not a usage limit -> blocked with the real reason, at most 300 chars', async () => {
  const root = repo({ issue: [issueFirst(2)] });
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'apierror' }), item());
  assert.equal(it.status, 'blocked');
  assert.match(it.reason, /authentication_error/);
  assert.match(events(root), / BILL-7 spec blocked .*authentication_error/);
  const crash = await runIssue(ctxFor(repo({ issue: [issueFirst(2)] }), { FAKE_CLAUDE: 'crash' }), item());
  assert.deepEqual([crash.status, crash.reason], ['blocked', 'exit 1; no result line']);
  const long = await runIssue(ctxFor(repo({ issue: [issueFirst(2)] }), { FAKE_CLAUDE: 'crash', FAKE_CLAUDE_STDERR: 'x'.repeat(900) }), item());
  assert.equal(long.status, 'blocked');
  assert.equal(long.reason.length, 300);
});

test('runIssue: a network error reruns the phase after each pause, then the run goes on', async () => {
  const root = repo({ issue: [issueFirst(2)] });
  const ops = ledgerOps([{ file: ISSUE, append: ['Asked: which db? — pending', 'Waiting: batch of 1, sent 2026-11-05; heads: none'] }]);
  const waited = [];
  const ctx = ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: waiting', FAKE_CLAUDE_NETFAILS: `2:${join(root, 'netfails')}`, FAKE_CLAUDE_LEDGER_APPEND: ops },
    { sleep: async (ms) => waited.push(ms) });
  const it = await runIssue(ctx, item());
  assert.equal(it.status, 'waiting', events(root));
  assert.deepEqual(waited, [60000, 300000]);
  assert.equal(it.sessions.length, 3);
  assert.match(events(root), / BILL-7 spec progress network error, retry 1 of 3 in 1 min: .*ECONNREFUSED/);
  assert.match(events(root), / BILL-7 spec progress network error, retry 2 of 3 in 5 min: /);
  assert.equal(ctx.stop, undefined);
});

test('runIssue: a network error past the last retry -> blocked, run stopped', async () => {
  const root = repo({ issue: [issueFirst(2)] });
  const waited = [];
  const ctx = ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_NETFAILS: `9:${join(root, 'netfails')}` },
    { sleep: async (ms) => waited.push(ms), netRetryMinutes: [1, 2] });
  const it = await runIssue(ctx, item());
  assert.equal(it.status, 'blocked');
  assert.match(it.reason, /ECONNREFUSED/);
  assert.deepEqual(waited, [60000, 120000]);
  assert.equal(it.sessions.length, 3);
  assert.match(ctx.stop, /ECONNREFUSED/);
  assert.match(events(root), / BILL-7 spec blocked .*ECONNREFUSED.*; run stopped/);
});

test('runIssue: the network retries count failures in a row; a child that gets through resets them', async () => {
  const root = repo({ issue: [issueFirst(2)] });
  // spec: one failure, then through to I4; plan: one failure, then through to waiting
  const ops = ledgerOps([
    { file: ISSUE, when: 'phase spec', firstLine: issueFirst(4) },
    { file: ISSUE, when: 'phase plan', append: ['Asked: which db? — pending', 'Waiting: batch of 1, sent 2026-11-05; heads: none'] },
  ]);
  const waited = [];
  // runs 1 (spec) and 3 (plan) fail; 2 and 4 get through
  const ctx = ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LEDGER_APPEND: ops, FAKE_CLAUDE_NETFAILS: `1,3:${join(root, 'netfails')}` },
    { sleep: async (ms) => waited.push(ms), netRetryMinutes: [1] });
  const it = await runIssue(ctx, item());
  // with one retry allowed, the plan phase's failure is retried too: the spec's success reset the count
  assert.equal(it.status, 'waiting', events(root));
  assert.deepEqual(waited, [60000, 60000]);
});

test('runIssue: a spec child that moves the phase on but reports blocked stays blocked, never yields', async () => {
  const root = repo({ issue: [issueFirst(2)] });
  const ops = ledgerOps([{ file: ISSUE, firstLine: issueFirst(6) }]);
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: blocked tracker write refused', FAKE_CLAUDE_LEDGER_APPEND: ops },
    { yieldAfterSpec: () => true }), item());
  assert.deepEqual([it.status, it.reason], ['blocked', 'tracker write refused']);
});

test('runIssue: yieldAfterSpec true after a spec -> queued at the next phase; false -> the item goes on', async () => {
  const ops = ledgerOps([{ file: ISSUE, when: 'phase spec', firstLine: issueFirst(4) },
    { file: ISSUE, when: 'phase plan', append: ['Asked: x? — pending', 'Waiting: batch of 1, sent 2026-11-05; heads: none'] }]);
  const root = repo({ issue: [issueFirst(2)] });
  const y = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LEDGER_APPEND: ops }, { yieldAfterSpec: () => true }), item());
  assert.deepEqual([y.status, y.phase, y.sessions.length], ['queued', 'plan', 1]);
  const root2 = repo({ issue: [issueFirst(2)] });
  const n = await runIssue(ctxFor(root2, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LEDGER_APPEND: ops }, { yieldAfterSpec: () => false }), item());
  assert.deepEqual([n.status, n.sessions.length], ['waiting', 2]);
});

test('runIssue: a child silent for the idle timeout -> blocked, child idle', async () => {
  const root = repo({ issue: [issueFirst(2)] });
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'hang' }, { idleMs: 300 }), item());
  assert.deepEqual([it.status, it.reason], ['blocked', 'child idle 0.005 min']);
});

// a git repo on main whose plan is committed only on feat/bill-7
function planOnBranch({ branchLine = true } = {}) {
  const root = repo({ tasks: 3 });
  const git = (...a) => execFileSync('git', ['-c', 'user.email=t@example.com', '-c', 'user.name=t', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { cwd: root, stdio: 'pipe' });
  git('init', '-q', '-b', 'main');
  git('commit', '-q', '--allow-empty', '-m', 'base');
  git('switch', '-q', '-c', 'feat/bill-7');
  git('add', 'docs/plan.md');
  git('commit', '-q', '-m', 'plan');
  git('switch', '-q', 'main');
  assert.equal(existsSync(join(root, 'docs/plan.md')), false);
  const first = branchLine ? issueFirst(6) : issueFirst(6).replace(' | Branch: feat/bill-7', '');
  for (const [rel, lines] of [[ISSUE, [first]], [PLAN_LEDGER, [planFirst('2'), 'Progress: task 1 done']]]) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), lines.join('\n') + '\n');
  }
  return root;
}

test('runIssue: implement on the base branch reads the plan from the run\'s branch, never "all tasks done"', async () => {
  const root = planOnBranch();
  const log = join(root, 'fake.json');
  await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LOG: log }, { chunkSize: 1 }), item());
  assert.match(JSON.parse(readFileSync(log, 'utf8')).stdin, /plan tasks 2–2\.$/);
});

test('runIssue: implement with the plan nowhere to read -> blocked, no child', async () => {
  const root = planOnBranch({ branchLine: false });
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done' }), item());
  assert.equal(it.status, 'blocked');
  assert.equal(it.reason, 'plan docs/plan.md not found in the checkout, and the ledgers name no branch');
  assert.equal(it.sessions.length, 0);
  const root2 = planOnBranch();
  execFileSync('git', ['branch', '-D', 'feat/bill-7'], { cwd: root2, stdio: 'pipe' });
  const it2 = await runIssue(ctxFor(root2, { FAKE_CLAUDE: 'ok:RUNNER: phase-done' }), item());
  // S4 (review round 2): git's own words are kept in the reason
  assert.equal(it2.status, 'blocked');
  assert.match(it2.reason, /^plan docs\/plan\.md not found in the checkout or on feat\/bill-7 \(git: fatal: .*feat\/bill-7.*\)$/);
});

test('ledgerOutcome: the Outcome: line under the first line; with two, the one nearer the top (the newer)', () => {
  const at = (lines) => ledgerOutcome(repo({ issue: [issueFirst(6)], plan: lines }), KEY);
  assert.equal(at([planFirst('done')]), null);
  assert.equal(at([planFirst('done'), 'Outcome: Done', 'Progress: merged abc']), 'Done');
  assert.equal(at([planFirst('done'), 'Progress: merged abc', 'Outcome: Awaiting review']), 'Awaiting review');
  // a close-out resumed under the old text: the newer line went under the first line, above the old one
  assert.equal(at([planFirst('done'), 'Outcome: Done', 'Outcome: Base branch red', 'Progress: CI red']), 'Done');
  assert.equal(at([planFirst('done'), 'Outcome: Done', 'Progress: CI red', 'Outcome: Base branch red']), 'Done');
});

test('tailProgress: the first read failure is reported once', async () => {
  const root = repo();
  let path = null;
  const errs = [];
  const stop = tailProgress(root, 'x', () => {}, 20, { ledger: () => path }, (e) => errs.push(e.code));
  path = root; // a directory: reading it fails with EISDIR
  await new Promise((r) => setTimeout(r, 90));
  stop();
  assert.deepEqual(errs, ['EISDIR']);
});

test('runIssue: finished and asking with no sessions recorded: the phase comes from the ledger', async () => {
  const root = repo();
  const VF = '.superpowers/verify-and-fix/feat-x/ledger.md';
  mkdirSync(dirname(join(root, VF)), { recursive: true });
  writeFileSync(join(root, VF), 'Asked: rename? — pending\nDone: abc — not clean: 1 question\n');
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'crash' }, { ledgers: { ledger: VF } }), item({ key: 'feat-x' }));
  assert.deepEqual([it.status, it.phase], ['waiting', 'verify']);
});

test('findPlanLedger: an unreadable ship-plan folder is an error, not "no ledger"', () => {
  const root = repo();
  mkdirSync(join(root, '.superpowers'), { recursive: true });
  writeFileSync(join(root, '.superpowers', 'ship-plan'), 'not a folder');
  assert.throws(() => findPlanLedger(root, 'docs/plan.md'), /ENOTDIR/);
});

// review round 2, batch E1 (S4): the guard's first hash failing must not leave the progress tail
// running
test('runIssue: a guarded file that cannot be read before the child -> it throws, and no progress tail is left running', async () => {
  const root = repo({ issue: [issueFirst(2)] });
  mkdirSync(join(root, '.claude'), { recursive: true });
  writeFileSync(join(root, '.claude', 'settings.json'), '{}');
  chmodSync(join(root, '.claude', 'settings.json'), 0);
  await assert.rejects(runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done' }, { tailMs: 20 }), item()), /EACCES/);
  writeFileSync(join(root, ISSUE), `${issueFirst(2)}\nProgress: late line\n`);
  await new Promise((r) => setTimeout(r, 150));
  assert.doesNotMatch(events(root), /late line/);
});

// R2-2/X7 (review round 2): a symlinked guarded file or dir is guarded by what it resolves to,
// inside the checkout or outside it, not only by the link's target string
test('guardedHashes: a symlinked guarded file, a symlinked dir under a guarded dir, a swapped guarded dir link; cycles end', () => {
  const root = mkdtempSync(join(tmpdir(), 'runner-guard-'));
  const outside = mkdtempSync(join(tmpdir(), 'runner-guard-out-'));
  const put = (file, text) => {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  };
  put(join(root, 'AGENTS.md'), 'be careful\n');
  symlinkSync('AGENTS.md', join(root, 'CLAUDE.md'));
  put(join(outside, 'shared', 'a', 'SKILL.md'), 'v1\n');
  mkdirSync(join(root, '.claude', 'skills'), { recursive: true });
  symlinkSync(join(outside, 'shared'), join(root, '.claude', 'skills', 'shared'));
  put(join(outside, 'agentsA', 'x.md'), 'x\n');
  put(join(outside, 'agentsB', 'x.md'), 'x, widened\n');
  symlinkSync(join(outside, 'agentsA'), join(root, '.claude', 'agents'));
  symlinkSync('..', join(root, '.claude', 'skills', 'loop')); // .claude/skills/loop -> .claude
  const before = guardedHashes(root);
  assert.equal(guardedChanges(before, guardedHashes(root)).length, 0);
  put(join(root, 'AGENTS.md'), 'anything goes\n');
  put(join(outside, 'shared', 'a', 'SKILL.md'), 'v2\n');
  rmSync(join(root, '.claude', 'agents'));
  symlinkSync(join(outside, 'agentsB'), join(root, '.claude', 'agents'));
  const changed = guardedChanges(before, guardedHashes(root));
  assert.ok(changed.includes('CLAUDE.md'), changed.join(', '));
  assert.ok(changed.includes('.claude/skills/shared/a/SKILL.md'), changed.join(', '));
  assert.ok(changed.includes('.claude/agents'), changed.join(', '));
  assert.ok(changed.includes('.claude/agents/x.md'), changed.join(', '));
});

// review round 2, batch E2: the item's child window is closed (ctx.beforeEnd) before its end event:
// `answer` right after a `waiting` event must not find the window still open
test('runIssue: ctx.beforeEnd runs once the outcome is known, before the end event is written', async () => {
  const root = repo({ issue: [issueFirst(1)] });
  const ops = ledgerOps([{ file: ISSUE, firstLine: issueFirst(3), append: ['Asked: a — pending'] }]);
  const seen = [];
  const it = await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LEDGER_APPEND: ops }, {
    beforeEnd: (i) => seen.push([i.status, /waiting/.test(events(root))]),
  }), item());
  assert.equal(it.status, 'waiting');
  assert.deepEqual(seen, [['waiting', false]]);
  assert.match(events(root), / BILL-7 spec waiting 1 question$/m);
});

// X10 (review round 3): the answers file is a name of this item's in the store, never a path
test('runIssue: an answers file that is a path, or another item\'s, is never read: it throws, no child', async () => {
  for (const name of [null, '../secret.md', `answers-OTHER-1@1.md`]) {
    const root = waitingSpec();
    const secret = join(root, 'secret.md');
    writeFileSync(secret, 'forged\n');
    const log = join(root, 'fake.json');
    const it = answered(root);
    it.answersFile = name ?? secret;
    await assert.rejects(runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LOG: log }), it), /is not one of BILL-7's in the store/);
    assert.equal(existsSync(log), false, String(name));
  }
});

// USER RULING (review round 4): the guard warns, never stops. After each child the guarded files
// that changed during it (by the child or a branch switch) are named in a progress event and kept
// on the item for the summary; the item ends as its ledgers say, and the run goes on.
test('runIssue: a child that changes guarded files -> a progress event names them, the item is done, nothing stops', async () => {
  const root = repo({ issue: [issueFirst(6)], plan: [planFirst('3')] });
  writeFileSync(join(root, 'CLAUDE.md'), 'v1\n');
  const ops = ledgerOps([{ file: PLAN_LEDGER, firstLine: planFirst('done') }, { file: 'CLAUDE.md', firstLine: 'v2' }, { file: '.mcp.json', append: ['{}'] }]);
  const ctx = ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: done', FAKE_CLAUDE_LEDGER_APPEND: ops });
  const it = await runIssue(ctx, item());
  assert.deepEqual([it.status, it.reason], ['done', '']);
  assert.equal(ctx.stop, undefined);
  assert.deepEqual(it.guardedChanged, ['.mcp.json', 'CLAUDE.md']);
  assert.match(events(root), / BILL-7 verify progress guarded files changed during the child \(by the child or a branch switch\): \.mcp\.json, CLAUDE\.md; the run goes on$/m);
  assert.doesNotMatch(events(root), / blocked /);
  // a child that changes none: no such event
  const quiet = repo({ issue: [issueFirst(6)], plan: [planFirst('3')] });
  const q = await runIssue(ctxFor(quiet, { FAKE_CLAUDE: 'ok:RUNNER: done', FAKE_CLAUDE_LEDGER_APPEND: ledgerOps([{ file: PLAN_LEDGER, firstLine: planFirst('done') }]) }), item());
  assert.equal(q.status, 'done');
  assert.equal(q.guardedChanged, undefined);
  assert.doesNotMatch(events(quiet), /guarded/);
});

// G-a (review round 4): ship-plan writes `Branch: <name>` on its own body line of the ledger
// (SKILL.md "The ledger", phase-implement.md section 1), never on the first line. A `start plan`
// run (no ship-issue ledger) found no branch, so a plan committed only on that branch was "not found".
test('runIssue, a plan run: the plan only on the run branch, named by the ledger\'s Branch: body line -> read from it', async () => {
  // round 5: the line's first word, backticks stripped (`Branch: \`feat/x\` (from main)`)
  for (const line of ['Branch: feat/bill-7', 'Branch: `feat/bill-7` (from main)']) {
    const root = planOnBranch();
    rmSync(join(root, ISSUE));
    writeFileSync(join(root, PLAN_LEDGER), `${planFirst('2')}\n${line}\nProgress: task 1 done\n`);
    const log = join(root, 'fake.json');
    const ledgers = { ledger: PLAN_LEDGER, planDoc: 'docs/plan.md' };
    await runIssue(ctxFor(root, { FAKE_CLAUDE: 'ok:RUNNER: phase-done', FAKE_CLAUDE_LOG: log }, { chunkSize: 1, ledgers }), item());
    assert.match(JSON.parse(readFileSync(log, 'utf8')).stdin, /plan tasks 2–2\.$/, line);
  }
});
