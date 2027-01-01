// Tests for the create-issue reminder hook. Run: node --test hooks/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { firstTime, hasTracker, isCreate } from './issue-guard.mjs';

const CREATE = 'gh issue create -R o/r --title t --body-file f';
const bash = (command) => ({ tool_name: 'Bash', tool_input: { command } });

test('each way to create an issue is seen', () => {
  for (const c of [CREATE, 'gh issue new', 'gh -R o/r issue create', 'gh --repo=o/r issue create', `cd a && ${CREATE}`, `url=$(${CREATE})`, `for t in a b; do ${CREATE}; done`]) assert.equal(isCreate(bash(c)), true, c);
  for (const t of ['mcp__plugin_atlassian_atlassian__createJiraIssue', 'mcp__plugin_linear_linear__CreateIssue', 'mcp__linear__create_issue', 'mcp__github__create_issue']) assert.equal(isCreate({ tool_name: t, tool_input: {} }), true, t);
  assert.equal(isCreate({ tool_name: 'mcp__plugin_github_github__issue_write', tool_input: { method: 'create' } }), true);
});

test('another call is not', () => {
  for (const c of ['gh issue list', 'gh issue edit 5 --add-label x', 'gh search issues issue create', 'gh search -R o/r issue create', 'gh issue create --help', 'gh pr create --title "gh issue create"', `git commit -m "${CREATE}"`, `git commit -m "$(cat <<'EOF'\n${CREATE}\nEOF\n)"`, `echo ${CREATE}`, undefined]) assert.equal(isCreate(bash(c)), false, c);
  assert.equal(isCreate({ tool_name: 'mcp__plugin_github_github__issue_write', tool_input: { method: 'update' } }), false);
  for (const t of ['mcp__plugin_linear_linear__UpdateIssue', 'mcp__plugin_atlassian_atlassian__createJiraIssueLink', 'CreateIssue', undefined]) assert.equal(isCreate({ tool_name: t, tool_input: {} }), false, String(t));
});

test('a config has a tracker by its line or, without one, by its section', () => {
  for (const c of ['## Repo\n- Tracker: github\n', '## repo\r\n- Tracker: `jira`\r\n', '## Repo\n- Host: github\n\n## Linear\n- Team: ENG\n', '## GitHub Issues\n', '## Repo\nTracker: github\n', ' ## Repo \n  Tracker: `linear`\n', '## Notes\n- Tracker: none\n\n## Jira\n- Project: X\n']) assert.equal(hasTracker(c), true, c);
  for (const c of ['', '## Repo\n- Tracker: none\n\n## Jira\n- Project: X\n', '## Repo\n- Host: github\n', '<!--\n## Linear\n-->\n', '```\n## Linear\n```\n', '## Repo\n- Tracker:\n', '## Repo\nTracker: none\n\n## Jira\n- Project: X\n', '## Notes\n- Tracker: github\n']) assert.equal(hasTracker(c), false, c);
});

test('a session is told once; old marks go, and no mark means no refusal', () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'issue-guard-')), 'marks');
  assert.deepEqual([firstTime(dir, 'a'), firstTime(dir, 'a'), firstTime(dir, 'b')], [true, false, true]);
  const old = new Date(Date.now() - 8 * 86400e3);
  utimesSync(join(dir, 'a'), old, old);
  assert.equal(firstTime(dir, 'c'), true);
  assert.deepEqual(readdirSync(dir).sort(), ['b', 'c']);
  for (const id of ['', undefined, '../x', 'a/b', '.']) assert.equal(firstTime(dir, id), false, String(id));
  const file = join(dir, 'b');
  assert.throws(() => firstTime(join(file, 'marks'), 'd'), /ENOTDIR|EEXIST/);
});

test('a clean-up that fails leaves the refusal', { skip: process.getuid?.() === 0 }, () => {
  const dir = join(mkdtempSync(join(tmpdir(), 'issue-guard-')), 'marks');
  mkdirSync(dir);
  chmodSync(dir, 0o300); // a mark can be written, the folder cannot be listed
  try {
    assert.equal(firstTime(dir, 'a'), true);
  } finally {
    chmodSync(dir, 0o700);
  }
});

const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GIT_|SHIP_|CLAUDE)/.test(k)));
function world(config = '## Repo\n- Tracker: github\n') {
  const top = mkdtempSync(join(tmpdir(), 'issue-guard-'));
  const repo = join(top, 'repo');
  mkdirSync(join(repo, '.claude'), { recursive: true });
  execFileSync('git', ['init', '-q', repo], { env: { ...clean, GIT_CONFIG_GLOBAL: '/dev/null' } });
  if (config != null) writeFileSync(join(repo, '.claude', 'ship-plan.md'), config);
  const env = { ...clean, HOME: top, GIT_CONFIG_GLOBAL: '/dev/null', CLAUDE_PLUGIN_DATA: join(top, 'data') };
  const run = (input = {}, more = {}) => {
    const text = typeof input === 'string' ? input : JSON.stringify({ session_id: 's1', cwd: repo, ...bash(CREATE), ...input });
    const r = spawnSync(process.execPath, [fileURLToPath(new URL('./issue-guard.mjs', import.meta.url))], { input: text, encoding: 'utf8', env: { ...env, ...more } });
    assert.equal(r.status, 0, r.stderr);
    said = r.stderr;
    return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput : null;
  };
  let said = '';
  return { top, repo, env, run, stderr: () => said };
}

test('hook: the first create of a session is refused with the skill named, the next passes', () => {
  const { repo, run } = world();
  assert.equal(run(bash('gh issue list')), null);
  const out = run();
  assert.deepEqual([out.hookEventName, out.permissionDecision], ['PreToolUse', 'deny']);
  assert.match(out.permissionDecisionReason, /create-issue/);
  assert.match(out.permissionDecisionReason, /same call again/);
  assert.equal(run(), null);
  assert.equal(run({ session_id: 's2', cwd: join(repo, '.claude') }).permissionDecision, 'deny');
  const linear = { tool_name: 'mcp__plugin_linear_linear__CreateIssue', tool_input: { title: 't' } };
  assert.equal(run({ session_id: 's3', ...linear }).permissionDecision, 'deny');
  assert.equal(run({ session_id: 's3', ...linear }), null);
});

test('hook: quiet, with no mark, once the session loaded a skill that looks first', () => {
  const load = (text) => JSON.stringify({ type: 'user', message: { content: [{ type: 'text', text }] } });
  const banner = (name) => `Base directory for this skill: /p/skills/${name}\n\n# X`;
  const after = (...lines) => {
    const w = world();
    const file = join(w.top, 't.jsonl');
    writeFileSync(file, `${lines.join('\n')}\n`);
    return { out: w.run({ transcript_path: file }), marked: existsSync(w.env.CLAUDE_PLUGIN_DATA) };
  };
  for (const name of ['create-issue', 'groom-backlog', 'ship-issue', 'ship-plan']) {
    assert.deepEqual(after(load('hi'), load(banner(name))), { out: null, marked: false }, name);
  }
  const attached = JSON.stringify({ type: 'attachment', attachment: { type: 'invoked_skills', skills: [{ content: banner('create-issue') }] } });
  assert.equal(after(attached).out, null);
  const shown = JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', content: banner('create-issue') }] } });
  for (const line of [load(banner('verify-and-fix')), load(banner('ship-queue')), load(banner('create-issue-old')), load(`I read: ${banner('create-issue')}`), shown, 'not json']) assert.equal(after(line).out?.permissionDecision, 'deny', line);
  assert.equal(world().run({ transcript_path: '/no/such/file' }).permissionDecision, 'deny');
});

test('hook: a finished run does not make it quiet, and a subagent shares the one refusal of its session', () => {
  const { repo, run } = world();
  const ledger = join(repo, '.superpowers', 'ship-plan', 'x');
  mkdirSync(ledger, { recursive: true });
  writeFileSync(join(ledger, 'ledger.md'), 'Phase: done | Issue: #1\n');
  assert.equal(run({ agent_id: 'a1' }).permissionDecision, 'deny');
  assert.equal(run(), null);
});

test('one old mark that cannot be removed does not keep the others', () => {
  const { env, run, stderr } = world();
  const dir = join(env.CLAUDE_PLUGIN_DATA, 'issue-guard');
  mkdirSync(join(dir, '0old'), { recursive: true });
  writeFileSync(join(dir, '1old'), '');
  const old = new Date(Date.now() - 8 * 86400e3);
  for (const f of ['0old', '1old']) utimesSync(join(dir, f), old, old);
  assert.equal(run().permissionDecision, 'deny');
  assert.deepEqual(readdirSync(dir).sort(), ['0old', 's1']);
  assert.match(stderr(), /^issue-guard: E/);
});

test('hook: quiet in a ship child, during a live run and in a repo with no tracker, and it leaves no mark there', () => {
  for (const name of ['SHIP_RUNNER', 'SHIP_QUEUE_PARENT', 'SHIP_UNATTENDED']) {
    const { env, run } = world();
    assert.equal(run({}, { [name]: '1' }), null, name);
    assert.equal(existsSync(env.CLAUDE_PLUGIN_DATA), false, name);
  }
  const live = world();
  const ledger = join(live.repo, '.superpowers', 'ship-plan', 'x');
  mkdirSync(ledger, { recursive: true });
  writeFileSync(join(ledger, 'ledger.md'), 'Phase: implement | Issue: #1\n');
  for (const w of [live, world(null), world('## Repo\n- Tracker: none\n')]) {
    assert.equal(w.run(), null);
    assert.equal(existsSync(w.env.CLAUDE_PLUGIN_DATA), false);
    assert.equal(w.stderr(), '');
  }
});

test('hook: what it cannot read or write allows the call', () => {
  const { repo, run, stderr } = world();
  assert.equal(run('not json'), null);
  assert.match(stderr(), /^issue-guard: /);
  assert.equal(run({ session_id: undefined }), null);
  assert.equal(run({}, { CLAUDE_PLUGIN_DATA: '' }), null);
  assert.equal(run({}, { CLAUDE_PLUGIN_DATA: join(repo, '.claude', 'ship-plan.md') }), null);
  assert.match(stderr(), /^issue-guard: E/);
  const folder = world(null);
  mkdirSync(join(folder.repo, '.claude', 'ship-plan.md'));
  assert.equal(folder.run(), null);
  assert.match(folder.stderr(), /^issue-guard: E/);
});

test('hooks.json runs it on Bash and on the create tools', () => {
  const { hooks } = JSON.parse(readFileSync(new URL('./hooks.json', import.meta.url), 'utf8'));
  const mine = hooks.PreToolUse.filter((h) => h.hooks.some((x) => x.command.includes('issue-guard.mjs')));
  assert.equal(mine.length, 1);
  const matcher = new RegExp(`^(?:${mine[0].matcher})$`);
  for (const t of ['Bash', 'mcp__plugin_atlassian_atlassian__createJiraIssue', 'mcp__plugin_linear_linear__CreateIssue', 'mcp__github__create_issue', 'mcp__plugin_github_github__issue_write']) assert.match(t, matcher);
  for (const t of ['Agent', 'mcp__plugin_linear_linear__UpdateIssue', 'mcp__plugin_atlassian_atlassian__createJiraIssueLink']) assert.doesNotMatch(t, matcher);
});
