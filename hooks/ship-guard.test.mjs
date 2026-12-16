// Tests for the Bash guard hook. Run: node --test hooks/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decideBash } from './ship-guard.mjs';

const live = () => '/r/.superpowers/ship-plan/x/ledger.md';

test('live run: a force push, an admin merge and --no-verify are denied', () => {
  for (const c of [
    'git push origin feature/x --force', 'git push --force-with-lease origin feature/x', 'git push -uf origin feature/x',
    'git push origin +feature/x', 'git -C /r push -f', 'gh pr merge 5 --admin --squash --delete-branch',
    'git commit --no-verify -m x', 'git fetch origin main && git push origin feature/x --no-verify',
  ]) assert.match(decideBash(c, live) ?? '', /^Blocked: .*ledger\.md/, c);
});

test('live run: the commands ship-plan uses are allowed without a scan', () => {
  const boom = () => assert.fail('scanned');
  for (const c of [
    'git push -u origin feature/x', 'git push origin fix/foo-f', 'gh pr merge 5 --squash --delete-branch',
    'git push origin feature/x; rm -f /tmp/x', 'git commit -m x', undefined,
  ]) assert.equal(decideBash(c, boom), null, c);
});

test('no live run: allowed', () => {
  assert.equal(decideBash('git push --force', () => null), null);
});
