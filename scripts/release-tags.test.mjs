// Tests for the release script. Run: node --test scripts/*.test.mjs
// gh is a stub on PATH: GH_VIEW=ok makes `gh release view` succeed; every other gh call fails and
// logs its arguments, so no test reaches the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { section } from './release-tags.mjs';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'release-tags.mjs');
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
Object.assign(ENV, { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' });

test('section: the lines under the version heading, up to the next one', () => {
  const text = '# Changelog\n\n## 1.2.0 - 2026-01-02\n\n- b\n- c\n\n## 1.1.0 - 2026-01-01\n\n- a\n';
  assert.equal(section(text, '1.2.0'), '- b\n- c');
  assert.equal(section(text, '1.1.0'), '- a');
});

test('section: no heading, a longer version, a lower-level heading or an empty section: null', () => {
  assert.equal(section('## 1.2.10 - d\n\n- x\n', '1.2.1'), null);
  assert.equal(section('### 1.2.1\n\n- x\n', '1.2.1'), null);
  assert.equal(section('## 1x2x1\n\n- x\n', '1.2.1'), null);
  assert.equal(section('## 1.2.1 - d\n\n## 1.2.0\n\n- x\n', '1.2.1'), null);
  assert.equal(section('', '1.2.1'), null);
});

function write(dir, file, text) {
  mkdirSync(dirname(join(dir, file)), { recursive: true });
  writeFileSync(join(dir, file), text);
}
// A repo with two plugins: the root `a` at 1.0.0 and plugins/b at 0.1.0, each with a changelog.
function repo({ rootLog = '## 1.0.0 - d\n\n- first\n', nestedLog = '## 0.1.0 - d\n\n- nested\n' } = {}) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'release-tags-')));
  write(dir, '.claude-plugin/marketplace.json', JSON.stringify({ plugins: [{ name: 'a', source: '.' }, { name: 'b', source: './plugins/b' }] }));
  write(dir, '.claude-plugin/plugin.json', '{"version": "1.0.0"}');
  write(dir, 'plugins/b/.claude-plugin/plugin.json', '{"version": "0.1.0"}');
  write(dir, 'CHANGELOG.md', rootLog);
  write(dir, 'plugins/b/CHANGELOG.md', nestedLog);
  write(dir, 'bin/gh', '#!/bin/sh\necho "$@" >> "$GH_LOG"\n[ "$1 $2 $GH_VIEW" = "release view ok" ] && exit 0\nexit 1\n');
  chmodSync(join(dir, 'bin/gh'), 0o755);
  const git = (...a) => assert.equal(spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { cwd: dir, env: ENV }).status, 0);
  git('init', '-q', '-b', 'main');
  git('add', '.');
  git('commit', '-q', '-m', 'init');
  return dir;
}
const run = (dir, args, env = {}) => spawnSync('node', [SCRIPT, ...args], {
  cwd: dir, encoding: 'utf8', env: { ...ENV, PATH: `${join(dir, 'bin')}:${ENV.PATH}`, GH_LOG: join(dir, 'gh.log'), ...env },
});

test('dry run: names each unreleased tag and its notes, and creates nothing', () => {
  const dir = repo();
  const r = run(dir, ['--dry-run']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^a-v1\.0\.0: would release [0-9a-f]{40} with notes:\n- first$/m);
  assert.match(r.stdout, /^b-v0\.1\.0: would release .* with notes:\n- nested$/m);
  assert.doesNotMatch(readFileSync(join(dir, 'gh.log'), 'utf8'), /release create/);
});

test('a version that is released already: skipped', () => {
  const dir = repo();
  const r = run(dir, [], { GH_VIEW: 'ok' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /a-v1\.0\.0: released already/);
  assert.doesNotMatch(readFileSync(join(dir, 'gh.log'), 'utf8'), /release create/);
});

test('a version with no changelog section: exit 1, naming the file; the other plugin still goes ahead', () => {
  const dir = repo({ nestedLog: '## 0.0.9 - d\n\n- old\n' });
  const r = run(dir, ['--dry-run']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^plugins\/b\/CHANGELOG\.md: no "## 0\.1\.0" section, so b-v0\.1\.0 is not released$/m);
  assert.match(r.stdout, /a-v1\.0\.0: would release/);
});

test('a failed gh release create: exit 1 with its error; the root plugin is marked latest, a nested one is not', () => {
  const dir = repo();
  const r = run(dir, []);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /a-v1\.0\.0: gh release create failed/);
  const log = readFileSync(join(dir, 'gh.log'), 'utf8');
  assert.match(log, /^release create a-v1\.0\.0 --target [0-9a-f]{40} --title a 1\.0\.0 --notes-file - --latest=true$/m);
  assert.match(log, /^release create b-v0\.1\.0 .* --latest=false$/m);
});
