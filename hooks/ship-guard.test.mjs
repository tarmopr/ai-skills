// Tests for the Bash guard hook. Run: node --test hooks/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decideBash } from './ship-guard.mjs';

const live = () => '/r/.superpowers/ship-plan/x/ledger.md';

test('live run: a force push, an admin merge and --no-verify are denied', () => {
  for (const c of [
    'git push origin feature/x --force', 'git push --force-with-lease origin feature/x', 'git push -uf origin feature/x',
    'git push origin +feature/x', 'git -C /r push -f', 'gh pr merge 5 --admin --squash --delete-branch',
    'git commit --no-verify -m x', 'git fetch origin main && git push origin feature/x --no-verify',
  ]) assert.match(decideBash(c, live) ?? '', /^Blocked: .*ledger\.md/, c);
});

test('live run: quotes, backslashes and line continuations do not hide a flag', () => {
  for (const c of [
    'git push origin feature/x "--force-with-lease"', "git push origin '-f'", 'git push origin "+feature/x"', "git push $'--force'",
    'git push origin feature/x --for""ce', 'git push origin feature/x \\--force', 'git push origin feature/x \\\n  --force',
    'gh pr merge 5 "--admin" --squash --delete-branch', 'gh pr merge 5 --squash \\\n--admin', 'git commit "--no-verify" -m x',
  ]) assert.match(decideBash(c, live) ?? '', /^Blocked: /, c);
});

test('live run: a separator inside quotes does not end the command', () => {
  for (const c of [
    'git commit -m "fix: handle A & B" --no-verify', 'git push origin "feature/a;b" --force', "git commit -m 'a | b\nc' --no-verify",
    'git push origin feature/x 2>&1 --force', 'git commit -m "say \\"hi; bye\\"" --no-verify',
  ]) assert.match(decideBash(c, live) ?? '', /^Blocked: /, c);
});

test('live run: the short form of commit --no-verify is denied, alone and in a cluster', () => {
  for (const c of ['git commit -n -m x', 'git commit -an -m x', 'git commit -anm x', 'git -c a.b=c commit -n', 'git commit -m -- --no-verify'])
    assert.match(decideBash(c, live) ?? '', /^Blocked: `--no-verify`/, c);
});

test('live run: a command inside a string, a substitution or after a heredoc is denied', () => {
  for (const c of [
    'bash -c "git push --force"', 'echo "$(git push -f)"', 'x=`git push -f`', '(cd /r && git push -f)',
    "cat > m <<EOF\ndon't\nEOF\ngit push --force", 'sudo -u git git push -f',
  ]) assert.match(decideBash(c, live) ?? '', /^Blocked: a force push/, c);
});

test('live run: the commands ship-plan uses are allowed without a scan', () => {
  const boom = () => assert.fail('scanned');
  for (const c of [
    'git push -u origin feature/x', 'git push origin fix/foo-f', 'gh pr merge 5 --squash --delete-branch',
    'git push origin feature/x; rm -f /tmp/x', 'git commit -m x', 'git push -u origin "feature/x"',
    'git commit -m "x" && git push \\\n  origin feature/x',
    'git push -n origin feature/x', 'git commit -mn', 'git commit -uno -m x', 'git push -o ci.skip=f origin feature/x', 'git commit -m "never use --no-verify"', 'git commit -am "fix: the -n flag"',
    'git merge -n origin/main', 'git push --follow-tags origin feature/x', 'git stash push -- f', undefined,
  ]) assert.equal(decideBash(c, boom), null, c);
});

test('no live run: allowed', () => {
  assert.equal(decideBash('git push --force', () => null), null);
});

test('both PreToolUse hooks run when the plugin path holds a symlink', { skip: process.platform === 'win32' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'ship-guard-'));
  symlinkSync(fileURLToPath(new URL('.', import.meta.url)), join(dir, 'hooks'));
  mkdirSync(join(dir, '.superpowers/ship-plan/x'), { recursive: true });
  writeFileSync(join(dir, '.superpowers/ship-plan/x/ledger.md'), 'Phase: 2 | x\n');
  for (const [hook, input] of [
    ['ship-guard.mjs', { tool_name: 'Bash', tool_input: { command: 'git push --force' } }],
    ['agent-dispatch.mjs', { tool_name: 'Agent', tool_input: { subagent_type: 'Explore', prompt: 'x' } }],
  ]) {
    const r = spawnSync(process.execPath, [join(dir, 'hooks', hook)], { input: JSON.stringify({ cwd: dir, ...input }), encoding: 'utf8' });
    assert.match(r.stdout, /"permissionDecision":"deny"/, `${hook}: ${r.stderr}`);
  }
});
