// Tests for the dependency-check hook. Run: node --test hooks/*.test.mjs
// Isolated: scratch dirs, stub binaries, a PATH holding only the stub dir. Never the real ~/.claude.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { onPath, findMissing, formatReport } from './deps-check.mjs';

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
