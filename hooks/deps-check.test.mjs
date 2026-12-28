// Tests for the dependency-check hook. Run: node --test hooks/*.test.mjs
// Isolated: scratch dirs, stub binaries, a PATH holding only the stub dir. Never the real ~/.claude.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, chmodSync, readFileSync, existsSync, readdirSync, copyFileSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { onPath, findMissing, formatReport, OPENCODE_REQUIREMENTS } from './deps-check.mjs';

const scratch = (p = 'deps-check-') => mkdtempSync(join(tmpdir(), p));
const ids = (found) => found.map((f) => f.req.id);
const stateOf = (found, id) => found.find((f) => f.req.id === id)?.state;

function exe(dir, name, body = '#!/bin/sh\nexit 0\n') {
  const file = join(dir, name);
  writeFileSync(file, body);
  chmodSync(file, 0o755);
  return file;
}

// A probe with every CLI, the az extension and both plugins enabled; override per test.
function probe({ missing = [], ext = true, plugins = new Map([['superpowers', true], ['pr-review-toolkit', true]]) } = {}) {
  return { has: (cmd) => !missing.includes(cmd), azDevopsExt: () => ext, plugins: () => plugins };
}

// ---- onPath

test('onPath: finds an executable in the second of two dirs', () => {
  const a = scratch(); const b = scratch();
  const file = exe(b, 'tool');
  assert.equal(onPath('tool', `${a}${delimiter}${b}`, 'darwin'), file);
});

test('onPath: empty PATH finds nothing', () => {
  assert.equal(onPath('tool', '', 'darwin'), null);
});

test('onPath: on win32 finds tool.exe for tool', () => {
  const d = scratch();
  const file = exe(d, 'tool.exe');
  assert.equal(onPath('tool', d, 'win32'), file);
});

// ---- findMissing

test('findMissing: everything present reports nothing', () => {
  assert.deepEqual(findMissing(probe()), []);
});

test('findMissing: missing gh and jq are reported missing', () => {
  const found = findMissing(probe({ missing: ['gh', 'jq'] }));
  assert.deepEqual(ids(found), ['gh', 'jq']);
  assert.ok(found.every((f) => f.state === 'missing'));
});

test('findMissing: without az, the azure-devops extension is not checked', () => {
  const p = probe({ missing: ['az'] });
  p.azDevopsExt = () => assert.fail('extension checked without az');
  assert.deepEqual(ids(findMissing(p)), ['az']);
});

test('findMissing: az present without the azure-devops extension', () => {
  const found = findMissing(probe({ ext: false }));
  assert.deepEqual(ids(found), ['azure-devops']);
  assert.equal(stateOf(found, 'azure-devops'), 'missing');
});

test('findMissing: a disabled plugin is disabled, an absent one missing', () => {
  const found = findMissing(probe({ plugins: new Map([['superpowers', false]]) }));
  assert.equal(stateOf(found, 'superpowers'), 'disabled');
  assert.equal(stateOf(found, 'pr-review-toolkit'), 'missing');
});

test('findMissing: plugins that could not be checked are unchecked', () => {
  const found = findMissing(probe({ plugins: null }));
  assert.equal(stateOf(found, 'superpowers'), 'unchecked');
  assert.equal(stateOf(found, 'pr-review-toolkit'), 'unchecked');
});

// ---- formatReport

test('formatReport: per-platform install commands, enable, could-not-check and the rerun line', () => {
  const found = findMissing(probe({ missing: ['gh'], plugins: new Map([['superpowers', false]]) }));
  const mac = formatReport(found, 'darwin', '/x/deps-checked');
  assert.match(mac, /- gh — GitHub repos and the GitHub Issues tracker\. Install: brew install gh/);
  assert.match(mac, /claude plugin enable superpowers@claude-plugins-official/);
  assert.match(mac, /claude plugin install pr-review-toolkit@claude-plugins-official/);
  assert.match(mac.trim().split('\n').at(-1), /\/x\/deps-checked/);
  assert.match(formatReport(found, 'win32', '/x/deps-checked'), /winget install --id GitHub\.cli/);
  const unchecked = formatReport(findMissing(probe({ plugins: null })), 'linux', '/s');
  assert.match(unchecked, /- superpowers — .*Could not check/);
});

// ---- the hook script, run as Claude Code runs it

const SCRIPT = fileURLToPath(new URL('./deps-check.mjs', import.meta.url));
const ENABLED = JSON.stringify([
  { id: 'superpowers@claude-plugins-official', enabled: true },
  { id: 'pr-review-toolkit@claude-plugins-official', enabled: false, projectEnabled: true },
]);
const noWin = { skip: process.platform === 'win32' };

// A scratch world: stub bin dir with the named CLIs, plugin data and root dirs.
function world({ clis = ['gh', 'az', 'jq', 'claude'], claude = `#!/bin/sh\necho '${ENABLED}'\n` } = {}) {
  const home = scratch();
  const bin = join(home, 'bin'); mkdirSync(bin);
  for (const c of clis) exe(bin, c, c === 'claude' ? claude : undefined);
  const env = { PATH: bin, HOME: home, CLAUDE_PLUGIN_DATA: join(home, 'data'), CLAUDE_PLUGIN_ROOT: join(home, 'root') };
  return { home, env, stamp: join(env.CLAUDE_PLUGIN_DATA, 'deps-checked') };
}

const run = (env) => spawnSync(process.execPath, [SCRIPT], { env, encoding: 'utf8', input: '{}' });
const report = (r) => JSON.parse(r.stdout);

test('hook: everything present prints nothing and writes the stamp', noWin, () => {
  const w = world();
  const r = run(w.env);
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
  assert.equal(readFileSync(w.stamp, 'utf8'), w.env.CLAUDE_PLUGIN_ROOT);
});

test('hook: a missing jq gives one JSON report for the user and Claude, and the stamp', noWin, () => {
  const w = world({ clis: ['gh', 'az', 'claude'] });
  const r = run(w.env);
  assert.equal(r.status, 0);
  const out = report(r);
  assert.match(out.systemMessage, /- jq — ship-queue/);
  assert.equal(out.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.match(out.hookSpecificOutput.additionalContext, /needs their go-ahead\.$/);
  assert.ok(existsSync(w.stamp));
});

test('hook: no claude CLI reports the plugins as not checked, never as missing', noWin, () => {
  const w = world({ clis: ['gh', 'az', 'jq'] });
  const msg = report(run(w.env)).systemMessage;
  assert.match(msg, /- claude — /);
  assert.match(msg, /- superpowers — .*Could not check/);
  assert.match(msg, /- pr-review-toolkit — .*Could not check/);
  assert.doesNotMatch(msg, /claude plugin install/);
});

test('hook: a failing or non-JSON plugin list counts as not checked', noWin, () => {
  for (const claude of ['#!/bin/sh\nexit 1\n', '#!/bin/sh\necho not json\n']) {
    const w = world({ claude });
    const msg = report(run(w.env)).systemMessage;
    assert.match(msg, /- superpowers — .*Could not check/);
    assert.doesNotMatch(msg, /claude plugin install/);
    assert.ok(existsSync(w.stamp));
  }
});

test('hook: no CLAUDE_PLUGIN_DATA prints nothing and writes no stamp', noWin, () => {
  const w = world({ clis: [] });
  const r = run({ ...w.env, CLAUDE_PLUGIN_DATA: '' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
  assert.deepEqual(readdirSync(w.home), ['bin']);
});

test('hook: an unwritable data dir still prints the report and exits 0', noWin, () => {
  const w = world({ clis: ['gh', 'az', 'claude'] });
  const file = join(w.home, 'a-file'); writeFileSync(file, '');
  const r = run({ ...w.env, CLAUDE_PLUGIN_DATA: join(file, 'data') });
  assert.equal(r.status, 0);
  assert.match(report(r).systemMessage, /- jq — /);
});

// ---- the hooks.json command: the stamp test that keeps Node from starting

const HOOKS = JSON.parse(readFileSync(new URL('./hooks.json', import.meta.url), 'utf8'));
const COMMAND = HOOKS.hooks.SessionStart.flatMap((e) => e.hooks).map((h) => h.command).find((c) => c?.includes('deps-check.mjs'));
// The command needs cat. Give it cat alone, through its own dir: /bin on Linux is /usr/bin,
// which can hold real gh, jq or az and hide the stubs' gaps.
function sh(env) {
  const catDir = mkdtempSync(join(tmpdir(), 'deps-check-cat-'));
  symlinkSync('/bin/cat', join(catDir, 'cat'));
  return spawnSync('/bin/sh', ['-c', COMMAND], { env: { ...env, PATH: `${env.PATH}${delimiter}${catDir}` }, encoding: 'utf8', input: '{}' });
}

test('hooks.json: a stamp equal to the plugin root starts no Node and prints nothing', noWin, () => {
  assert.ok(COMMAND, 'no SessionStart hook runs deps-check.mjs');
  const w = world({ clis: [] });
  mkdirSync(w.env.CLAUDE_PLUGIN_DATA);
  writeFileSync(w.stamp, w.env.CLAUDE_PLUGIN_ROOT);
  // The root has no hooks/deps-check.mjs (and PATH has no node): starting Node would fail.
  const r = sh(w.env);
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
});

test('hooks.json: without a stamp the check runs and reports', noWin, () => {
  assert.ok(COMMAND, 'no SessionStart hook runs deps-check.mjs');
  const w = world({ clis: ['gh', 'az', 'claude'] });
  mkdirSync(join(w.env.CLAUDE_PLUGIN_ROOT, 'hooks'), { recursive: true });
  copyFileSync(SCRIPT, join(w.env.CLAUDE_PLUGIN_ROOT, 'hooks', 'deps-check.mjs'));
  // node alone in its own dir, so a real jq or gh next to the node binary can't leak in.
  const nodeBin = join(w.home, 'nodebin'); mkdirSync(nodeBin);
  symlinkSync(process.execPath, join(nodeBin, 'node'));
  const r = sh({ ...w.env, PATH: `${w.env.PATH}${delimiter}${nodeBin}` });
  assert.equal(r.status, 0);
  assert.match(JSON.parse(r.stdout).systemMessage, /- jq — /);
});

// ---- final-review fixes

test('onPath: on win32 skips the extensionless sh script and finds tool.cmd', () => {
  const d = scratch();
  exe(d, 'tool');
  const cmd = exe(d, 'tool.cmd');
  assert.equal(onPath('tool', d, 'win32'), cmd);
});

test('findMissing: an az extension probe that could not run is unchecked, not missing', () => {
  const found = findMissing(probe({ ext: null }));
  assert.equal(stateOf(found, 'azure-devops'), 'unchecked');
  assert.match(formatReport(found, 'darwin', '/s'), /- azure-devops — .*Could not check/);
  assert.doesNotMatch(formatReport(found, 'darwin', '/s'), /az extension add/);
});

test('hook: hanging az and claude time out fast, report unchecked and still stamp', noWin, () => {
  const hang = '#!/bin/sh\n/bin/sleep 5\n';
  const w = world({ claude: hang });
  exe(join(w.home, 'bin'), 'az', hang);
  const t0 = Date.now();
  const r = run({ ...w.env, DEPS_CHECK_TIMEOUT_MS: '300' });
  assert.ok(Date.now() - t0 < 3000, `took ${Date.now() - t0} ms`);
  const msg = report(r).systemMessage;
  assert.match(msg, /- azure-devops — .*Could not check/);
  assert.match(msg, /- superpowers — .*Could not check/);
  assert.ok(existsSync(w.stamp));
});

test('hook: after an update, only newly missing items are reported', noWin, () => {
  const w = world({ clis: ['gh', 'claude'] });
  assert.match(report(run(w.env)).systemMessage, /- az — /);
  const next = { ...w.env, CLAUDE_PLUGIN_ROOT: join(w.home, 'root-2') };
  const again = run(next);
  assert.equal(again.stdout, '', 'az reported again after an update');
  assert.equal(readFileSync(w.stamp, 'utf8'), next.CLAUDE_PLUGIN_ROOT);
  rmSync(join(w.home, 'bin', 'gh'));
  const msg = report(run({ ...next, CLAUDE_PLUGIN_ROOT: join(w.home, 'root-3') })).systemMessage;
  assert.match(msg, /- gh — /);
  assert.doesNotMatch(msg, /- az — /);
});

for (const marker of ['SHIP_RUNNER', 'SHIP_QUEUE_PARENT', 'SHIP_UNATTENDED']) {
  test(`hook: a headless ship child (${marker}) neither reports nor stamps`, noWin, () => {
    const w = world({ clis: [] });
    const r = run({ ...w.env, [marker]: '1' });
    assert.equal(r.stdout, '');
    assert.ok(!existsSync(w.stamp));
  });
}

// ---- OpenCode requirements

test('opencode requirements: the CLIs, superpowers and pr-review-toolkit; no claude CLI', () => {
  assert.deepEqual(OPENCODE_REQUIREMENTS.map((r) => r.id), ['gh', 'az', 'azure-devops', 'jq', 'superpowers', 'pr-review-toolkit']);
});

test('opencode requirements: superpowers missing, failed to load, or not readable', () => {
  const run = (plugins) => findMissing(probe({ plugins }), OPENCODE_REQUIREMENTS);
  assert.equal(stateOf(run(new Map()), 'superpowers'), 'missing');
  assert.equal(stateOf(run(new Map([['superpowers', false]])), 'superpowers'), 'disabled');
  assert.deepEqual(run(new Map([['superpowers', true], ['pr-review-toolkit', true]])), []);
  assert.equal(stateOf(run(null), 'superpowers'), 'unchecked');
});

test('opencode report: its own install, failed-to-load and unchecked wording, and rerun line', () => {
  const run = (plugins) => formatReport(findMissing(probe({ plugins }), OPENCODE_REQUIREMENTS), 'darwin', 's', 'Rerun: reset it.');
  assert.match(run(new Map()), /- superpowers — .*Install: add "superpowers@git\+https:\/\/github\.com\/obra\/superpowers\.git" to `plugins`/);
  assert.match(run(new Map([['superpowers', false]])), /failed to load: see the opencode log/);
  assert.match(run(null), /the loaded plugin list could not be read/);
  assert.match(run(new Map()), /Shown once per item\. Rerun: reset it\.$/);
  const report = run(new Map());
  assert.doesNotMatch(report.split('\n').find((l) => l.startsWith('- superpowers')), /claude plugin/);
  assert.match(report, /- pr-review-toolkit — .*Install: claude plugin install pr-review-toolkit@claude-plugins-official/);
});
