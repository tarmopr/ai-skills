// Tests for the Bash guard hook. Run: node --test hooks/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decideBash, widerThanRead } from './ship-guard.mjs';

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

const P = 'gh api repos/o/r/milestones';

test('a pre-approved read is no more than a read', () => {
  for (const c of [
    P, `${P} --hostname github.com`, `${P} --paginate`, `${P} --jq '.[] | .title' 2>/dev/null`, `${P} 2>&1 | head`, `${P} -X GET`, `${P} --hostname=h --jq=.[0]`,
    'gh api "repos/o/r/milestones" --paginate --hostname github.com > out.json', `${P} >> out.json`, `${P} &>/dev/null`, `${P} 2> err.txt`, `echo "$(${P} --hostname h)"`,
    'gh api repos/o/r/issues/5/sub_issues --paginate --hostname h', 'gh api repos/o/r/issues/5/parent --hostname h', 'gh api repos/o/r/rules/branches/main --hostname h',
    'gh api repos/o/r/branches/main/protection/required_pull_request_reviews --hostname h', 'gh api user --jq .login --hostname h',
    'for r in a b; do gh api repos/o/$r/milestones; done', `x=$(${P} --hostname h)`, 'gh api repos/o/r/labels -f name=x', undefined,
  ]) assert.equal(widerThanRead(c), false, c);
});

test('anything more asks', () => {
  for (const c of [
    `${P} -X POST`, `${P} -XPOST`, `${P} --method=POST`, `${P} -f title=x`, `${P} -ftitle=x`, `${P} -F title=x`, `${P} --field title=x`, `${P} --raw-field title=x`,
    `${P} --input f.json`, `${P} --input=-`, `${P} $'-X' POST`, `${P} \\\n -X POST`, `${P} $F`, `${P} -X $M`, `${P} 2>/dev/null -X POST`, `${P}/3 -X DELETE`,
    'gh api repos/o/r/issues/5/comments -f body=/milestones', 'gh api repos/o/r/issues/5/sub_issues -F sub_issue_id=1', 'gh api repos/o/r/issues/5/parent -X DELETE',
    'gh api repos/o/r/rules/branches/main -X POST', 'gh api repos/o/r/branches/main/protection/required_pull_request_reviews --hostname h -X DELETE',
    'gh api user --jq .login --hostname h -X PATCH', `true && ${P} -X POST`, `echo "$(${P} -X POST)"`,
  ]) assert.equal(widerThanRead(c), true, c);
});

test('an unquoted substitution stays in its word: what follows it still counts', () => {
  const nested = `${P} --hostname ${'$(echo '.repeat(40)}h${')'.repeat(40)}`;
  const calls = [
    `${P} --hostname $(echo h)`, `${P} --hostname \`echo h\``, 'gh api repos/$(echo o/r)/milestones', `${P} > >(cat)`, `${P} --hostname $(echo $(echo a; (echo b)) c)`, nested,
  ];
  for (const c of [...calls, `x=$(${P} --hostname h)`, `${P} --hostname $(echo h); curl -X POST`, `(${P}) -X POST`, `case a in a) ${P};; b) curl -X POST;; esac`]) assert.equal(widerThanRead(c), false, c);
  for (const c of [
    ...calls.map((call) => `${call} -X POST`), `x=$(${P} -X POST)`, `echo $(echo $(${P} -X POST) a)`, `echo \`${P} -X POST\` a`, `cat <(${P} -X POST)`, 'gh api repos/$(echo o/r/milestones) -X POST',
    `echo $(${P} -X POST`, `${P} -X POST $(echo`, `${P} $(echo`, `echo \`${P} -X POST`, `\`true\`${P} -X POST`,
  ]) assert.equal(widerThanRead(c), true, c);
});

test('live run: a substitution before the flag, or around the command, does not hide a force push', () => {
  for (const c of [
    'git push $(git remote) --force', 'git push `git remote` feature/x -f', 'git -C $(pwd) push -f', 'git push origin $(echo $(git branch --show-current)) --force',
    'x=$(git push --force)', 'echo $(echo $(git push -f) a) b', '$(git push -f)', 'cat <(git push -f)', 'echo $(git push -f', '$(true)git push -f', 'x=$(case a in a)git push -f;; esac)', 'git push --force $(echo',
  ]) assert.match(decideBash(c, live) ?? '', /^Blocked: a force push/, c);
  assert.equal(decideBash('git push origin $(git branch --show-current) && rm -f x', live), null);
});

test('live run: a substitution glued to a word of the command does not hide it', () => {
  for (const c of [
    'gh pr merge 5 --admin`true`', 'gh pr merge 5 --admin``', 'gh pr merge 5 --admin$(true)', 'gh pr merge 5 --admin$()', 'gh pr --admin merge`true` 5', 'gh --admin pr`true` merge 5',
    'gh pr merge$(true) 5 --admin', 'git push -f`true`', 'git push --force``', 'git push`true` -f', 'git push$() -f', 'git -C`true` /r push -f', 'git push +`git branch`', 'git commit --no-verify`true`', 'git commit -n``',
    'git -C.git push --force', 'bash -c "git push -f; $(true)git"',
  ]) assert.match(decideBash(c, live) ?? '', /^Blocked: /, c);
  for (const c of ['gh pr merge`true` 5 --squash', 'gh pr merge 5 --administer', 'git push`true` origin x', 'git push origin fix.f`true`']) assert.equal(decideBash(c, live), null, c);
  for (const c of [`${P} --paginate\`true\` -X POST`, `${P}\`true\` -X POST`, `${P} -X GET\`true\``, `${P} > a\`true\` -X POST`, `${P} --hostname=h\`true\` -X POST`]) assert.equal(widerThanRead(c), true, c);
});

test('a comment after a pre-approved read does not ask; a flag in it, or a write before or below it, does', () => {
  for (const c of [`${P} --paginate # list`, `${P} --hostname h #`, `${P} # don't\n${P}`, `${P} --jq '#a' # b`]) assert.equal(widerThanRead(c), false, c);
  for (const c of [
    `${P} -X POST # list`, `${P} # list -X POST`, `${P} # list\n${P} -X POST`, `${P} # don't\n${P} -X POST`, `${P} # list \\\n${P} -X POST`, `${P} a#b -X POST`, `${P} --jq '#a' -X POST`, `# list\n${P} -X POST`,
  ]) assert.equal(widerThanRead(c), true, c);
  assert.match(decideBash('git push origin x # --force', live) ?? '', /^Blocked: a force push/);
});

test('a comment hides nothing after it; a whole command in it counts too', () => {
  for (const c of [
    `${P} # don't\n${P} --jq '.a b' -X POST`, `# the repo's list\n${P}/3 --jq '.[] | .title' -X DELETE`, `${P} # list\\\n${P} -X POST`, `${P} --hostname $(echo h # )\n) -X POST`,
    `${P} --hostname \`echo h # c\` -X POST`, `${P} --hostname \`echo h # \\\` c\` -X POST`, `${P} --hostname \`(echo h) # c\` -X POST`, `\`<(# c\`${P} -X POST`, `${P} '#' -X POST`, `${P} \\# -X POST`, `${P} ""#x -X POST`, `${P} $(x)#y -X POST`,
    'gh api repos/o/r#12/milestones -X POST', `${P} o/r#12 -X POST`, `# (\n${P} -X POST`, `# $(\n${P} --hostname $(echo h) -X POST`, `# "\n${P} --jq "a b" -X POST`,
    `${P} --hostname \`echo h # don't\` -X POST`, `# ${P} -X POST`, `${P} # ${P} -X POST; ${P} -X POST`, `${P};# $(${P} -X POST)`,
  ]) assert.equal(widerThanRead(c), true, c);
  assert.equal(widerThanRead(`${P} --hostname $(echo h # -X POST\n)`), false);
  for (const c of ["echo # don't\ngit commit -m 'a b' --no-verify", '# git push --force\ngit push --force', 'echo a # b\\\ngit push -f', 'git push origin a#b -f', "git push '#' -f",
    '# git push --force', 'git push origin x # not --force', 'git push origin x # `git push -f`\ngit fetch']) assert.match(decideBash(c, live) ?? '', /^Blocked: /, c);
});

test('a # that only looks like a comment hides nothing after it', () => {
  const before = [
    'echo "$(echo "PR #5")"; ', 'x="$(printf \'%s\' "a # b")"; ', 'echo "`echo "PR #5"`"; ', "echo $'it\\'s a # thing'; ", "echo $'it\\'s PR #5' && ",
    '[[ x =~ (#[0-9]+) ]]; ', '[[ x =~ (#[0-9]+) ]] || ', 'echo x\r#; ', 'echo x\u00a0#; ',
  ];
  for (const b of before) {
    assert.match(decideBash(`${b}git push -f`, live) ?? '', /^Blocked: a force push/, b);
    assert.equal(widerThanRead(`${b}${P} -X POST`), true, b);
    assert.equal(decideBash(`${b}git push origin x`, live), null, b);
    assert.equal(widerThanRead(`${b}${P} --hostname h`), false, b);
  }
  for (const m of ['"$(echo "a # b")"', '"`echo "a # b"`"']) {
    assert.match(decideBash(`git commit -m ${m} --no-verify`, live) ?? '', /^Blocked: `--no-verify`/, m);
    assert.equal(decideBash(`git commit -m ${m}`, live), null, m);
  }
});

test('a # inside an argument of a pre-approved read does not hide a write after it', () => {
  for (const c of [`${P} --jq "$(echo ". # b")" -X POST`, `${P} --jq "$(echo "x #a")" -X POST`, `${P} --jq .\r# -X POST`]) assert.equal(widerThanRead(c), true, c);
  assert.equal(widerThanRead(`${P} # the open ones, sorted`), false);
});

test("a backslash escapes a quote in $'…', not in '…' or after the pid $$", () => {
  for (const b of ["echo $'it\\'s a thing'; ", "echo $$$'it\\'s a thing'; ", "echo $$'it\\'; ", "echo '\\'; "]) {
    assert.match(decideBash(`${b}git commit -m 'a b' --no-verify`, live) ?? '', /^Blocked: `--no-verify`/, b);
    assert.match(decideBash(`${b}git push --force`, live) ?? '', /^Blocked: a force push/, b);
    assert.equal(widerThanRead(`${b}${P} --jq '.a b' -X POST`), true, b);
    assert.equal(decideBash(`${b}git commit -m 'a b'`, live), null, b);
    assert.equal(widerThanRead(`${b}${P} --jq '.a b'`), false, b);
  }
  assert.match(decideBash("git commit -m 'a b'$$' a\\' --no-verify", live) ?? '', /^Blocked: `--no-verify`/);
  assert.equal(widerThanRead(`${P} --jq '.a b'$$' a\\' -X POST`), true);
});

test('live run: a # in a string, a heredoc or an expansion opens no comment', () => {
  for (const c of [
    'gh pr comment 5 --body "# Title $(git push -f)"', 'echo "a\n# `git push -f`"', 'cat <<EOF\n# $(git push -f)\nEOF', 'echo ${x/ #/y}; git push -f', 'bash -c "# don\'t\ngit push -f"',
    "bash -c \"# don't\ngit commit -m 'a b' --no-verify\"",
  ]) assert.match(decideBash(c, live) ?? '', /^Blocked: /, c);
});

test('every wildcard gh api entry of a skill is covered', () => {
  const skills = fileURLToPath(new URL('../skills/', import.meta.url));
  const entries = readdirSync(skills).map((d) => join(skills, d, 'SKILL.md')).filter((f) => existsSync(f))
    .flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/^ {2}- Bash\((gh api (?!graphql).*\*.*)\)$/gm)].map((m) => m[1]));
  assert.notEqual(entries.length, 0);
  for (const entry of entries) {
    const call = entry.replaceAll('*', 'x');
    assert.equal(widerThanRead(call), false, call);
    assert.equal(widerThanRead(`${call} -X POST`), true, call);
  }
});

test('the hook asks, with no live run; a live run\'s deny comes first', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ship-guard-'));
  const hook = fileURLToPath(new URL('ship-guard.mjs', import.meta.url));
  const run = (command) => spawnSync(process.execPath, [hook], { input: JSON.stringify({ cwd: dir, tool_input: { command } }), encoding: 'utf8' }).stdout;
  assert.match(run(`${P} -X POST`), /"permissionDecision":"ask"/);
  assert.equal(run(P), '');
  mkdirSync(join(dir, '.superpowers/ship-plan/x'), { recursive: true });
  writeFileSync(join(dir, '.superpowers/ship-plan/x/ledger.md'), 'Phase: 2 | x\n');
  assert.match(run(`git push --force; ${P} -X POST`), /"permissionDecision":"deny"/);
});
