// Tests for the Bash guard hook. Run: node --test hooks/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decideBash, widerThanGiven } from './ship-guard.mjs';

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
  ]) assert.equal(widerThanGiven(c), false, c);
});

test('anything more asks', () => {
  for (const c of [
    `${P} -X POST`, `${P} -XPOST`, `${P} --method=POST`, `${P} -f title=x`, `${P} -ftitle=x`, `${P} -F title=x`, `${P} --field title=x`, `${P} --raw-field title=x`,
    `${P} --input f.json`, `${P} --input=-`, `${P} $'-X' POST`, `${P} \\\n -X POST`, `${P} $F`, `${P} -X $M`, `${P} 2>/dev/null -X POST`, `${P}/3 -X DELETE`,
    'gh api repos/o/r/issues/5/comments -f body=/milestones', 'gh api repos/o/r/issues/5/sub_issues -F sub_issue_id=1', 'gh api repos/o/r/issues/5/parent -X DELETE',
    'gh api repos/o/r/rules/branches/main -X POST', 'gh api repos/o/r/branches/main/protection/required_pull_request_reviews --hostname h -X DELETE',
    'gh api user --jq .login --hostname h -X PATCH', `true && ${P} -X POST`, `echo "$(${P} -X POST)"`,
  ]) assert.equal(widerThanGiven(c), true, c);
});

test('an unquoted substitution stays in its word: what follows it still counts', () => {
  const nested = `${P} --hostname ${'$(echo '.repeat(40)}h${')'.repeat(40)}`;
  const calls = [
    `${P} --hostname $(echo h)`, `${P} --hostname \`echo h\``, 'gh api repos/$(echo o/r)/milestones', `${P} > >(cat)`, `${P} --hostname $(echo $(echo a; (echo b)) c)`, nested,
  ];
  for (const c of [...calls, `x=$(${P} --hostname h)`, `${P} --hostname $(echo h); curl -X POST`, `(${P}) -X POST`, `case a in a) ${P};; b) curl -X POST;; esac`]) assert.equal(widerThanGiven(c), false, c);
  for (const c of [
    ...calls.map((call) => `${call} -X POST`), `x=$(${P} -X POST)`, `echo $(echo $(${P} -X POST) a)`, `echo \`${P} -X POST\` a`, `cat <(${P} -X POST)`, 'gh api repos/$(echo o/r/milestones) -X POST',
    `echo $(${P} -X POST`, `${P} -X POST $(echo`, `${P} $(echo`, `echo \`${P} -X POST`, `\`true\`${P} -X POST`,
  ]) assert.equal(widerThanGiven(c), true, c);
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
  for (const c of [`${P} --paginate\`true\` -X POST`, `${P}\`true\` -X POST`, `${P} -X GET\`true\``, `${P} > a\`true\` -X POST`, `${P} --hostname=h\`true\` -X POST`]) assert.equal(widerThanGiven(c), true, c);
});

test('a comment after a pre-approved read does not ask; a flag in it, or a write before or below it, does', () => {
  for (const c of [`${P} --paginate # list`, `${P} --hostname h #`, `${P} # don't\n${P}`, `${P} --jq '#a' # b`]) assert.equal(widerThanGiven(c), false, c);
  for (const c of [
    `${P} -X POST # list`, `${P} # list -X POST`, `${P} # list\n${P} -X POST`, `${P} # don't\n${P} -X POST`, `${P} # list \\\n${P} -X POST`, `${P} a#b -X POST`, `${P} --jq '#a' -X POST`, `# list\n${P} -X POST`,
  ]) assert.equal(widerThanGiven(c), true, c);
  assert.match(decideBash('git push origin x # --force', live) ?? '', /^Blocked: a force push/);
});

test('a comment hides nothing after it; a whole command in it counts too', () => {
  for (const c of [
    `${P} # don't\n${P} --jq '.a b' -X POST`, `# the repo's list\n${P}/3 --jq '.[] | .title' -X DELETE`, `${P} # list\\\n${P} -X POST`, `${P} --hostname $(echo h # )\n) -X POST`,
    `${P} --hostname \`echo h # c\` -X POST`, `${P} --hostname \`echo h # \\\` c\` -X POST`, `${P} --hostname \`(echo h) # c\` -X POST`, `\`<(# c\`${P} -X POST`, `${P} '#' -X POST`, `${P} \\# -X POST`, `${P} ""#x -X POST`, `${P} $(x)#y -X POST`,
    'gh api repos/o/r#12/milestones -X POST', `${P} o/r#12 -X POST`, `# (\n${P} -X POST`, `# $(\n${P} --hostname $(echo h) -X POST`, `# "\n${P} --jq "a b" -X POST`,
    `${P} --hostname \`echo h # don't\` -X POST`, `# ${P} -X POST`, `${P} # ${P} -X POST; ${P} -X POST`, `${P};# $(${P} -X POST)`,
  ]) assert.equal(widerThanGiven(c), true, c);
  assert.equal(widerThanGiven(`${P} --hostname $(echo h # -X POST\n)`), false);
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
    assert.equal(widerThanGiven(`${b}${P} -X POST`), true, b);
    assert.equal(decideBash(`${b}git push origin x`, live), null, b);
    assert.equal(widerThanGiven(`${b}${P} --hostname h`), false, b);
  }
  for (const m of ['"$(echo "a # b")"', '"`echo "a # b"`"']) {
    assert.match(decideBash(`git commit -m ${m} --no-verify`, live) ?? '', /^Blocked: `--no-verify`/, m);
    assert.equal(decideBash(`git commit -m ${m}`, live), null, m);
  }
});

test('a # inside an argument of a pre-approved read does not hide a write after it', () => {
  for (const c of [`${P} --jq "$(echo ". # b")" -X POST`, `${P} --jq "$(echo "x #a")" -X POST`, `${P} --jq .\r# -X POST`]) assert.equal(widerThanGiven(c), true, c);
  assert.equal(widerThanGiven(`${P} # the open ones, sorted`), false);
});

test("a backslash escapes a quote in $'…', not in '…' or after the pid $$", () => {
  for (const b of ["echo $'it\\'s a thing'; ", "echo $$$'it\\'s a thing'; ", "echo $$'it\\'; ", "echo '\\'; "]) {
    assert.match(decideBash(`${b}git commit -m 'a b' --no-verify`, live) ?? '', /^Blocked: `--no-verify`/, b);
    assert.match(decideBash(`${b}git push --force`, live) ?? '', /^Blocked: a force push/, b);
    assert.equal(widerThanGiven(`${b}${P} --jq '.a b' -X POST`), true, b);
    assert.equal(decideBash(`${b}git commit -m 'a b'`, live), null, b);
    assert.equal(widerThanGiven(`${b}${P} --jq '.a b'`), false, b);
  }
  assert.match(decideBash("git commit -m 'a b'$$' a\\' --no-verify", live) ?? '', /^Blocked: `--no-verify`/);
  assert.equal(widerThanGiven(`${P} --jq '.a b'$$' a\\' -X POST`), true);
});

test('live run: a # in a string, a heredoc or an expansion opens no comment', () => {
  for (const c of [
    'gh pr comment 5 --body "# Title $(git push -f)"', 'echo "a\n# `git push -f`"', 'cat <<EOF\n# $(git push -f)\nEOF', 'echo ${x/ #/y}; git push -f', 'bash -c "# don\'t\ngit push -f"',
    "bash -c \"# don't\ngit commit -m 'a b' --no-verify\"",
  ]) assert.match(decideBash(c, live) ?? '', /^Blocked: /, c);
});

// Every wildcard entry in the skills' `allowed-tools`, the five branch types as `<type>/`.
const REPLY = "gh api graphql -f query='mutation ReplyToThread($id:ID!,$body:String!){addPullRequestReviewThreadReply(input:{pullRequestReviewThreadId:$id,body:$body}){comment{id}}}' -f id=T -F body=@f --hostname h";
const RESOLVE = "gh api graphql -f query='mutation ResolveThread($id:ID!){resolveReviewThread(input:{threadId:$id}){thread{isResolved}}}' -f id=T --hostname h";
const THREADS = "gh api graphql -f query='query ReviewThreads($owner:String!,$name:String!,$n:Int!){repository(owner:$owner,name:$name){pullRequest(number:$n){reviewThreads(first:100){nodes{id isResolved isOutdated path line comments(first:50){nodes{id author{login} body createdAt includesCreatedEdit}}}}}}}' -F owner=o -F name=r -F n=5 --hostname h";
const az = (area, resource, rest) => `az devops invoke --area ${area} --resource ${resource} ${rest} --api-version 7.1`;
const TIMELINE = `${az('build', 'timeline', '--route-parameters project=p buildId=7')} --query "records[?result=='failed' || result=='canceled'].{name:name}" -o json`;
const MERGED = '--status completed --squash true --delete-source-branch true';
const CHILD = 'claude -p --output-format json --model opus --effort high --permission-mode auto --add-dir /s < a.md > b.json';
// [the call a skill gives, one that does more]
const DOES_MORE = {
  'gh api repos/*/milestones*': [`${P} --paginate --hostname h`, `${P} -X POST`],
  'gh api repos/*/issues/*/sub_issues*': ['gh api repos/o/r/issues/5/sub_issues --paginate --hostname h', 'gh api repos/o/r/issues/5/sub_issues -F sub_issue_id=1'],
  'gh api repos/*/issues/*/parent*': ['gh api repos/o/r/issues/5/parent --hostname h', 'gh api repos/o/r/issues/5/parent -X DELETE'],
  'gh api repos/*/rules/branches/*': ['gh api repos/o/r/rules/branches/main --hostname h', 'gh api repos/o/r/rules/branches/main -X POST'],
  'gh api repos/*/branches/*/protection/required_pull_request_reviews': ['gh api repos/o/r/branches/main/protection/required_pull_request_reviews', 'gh api repos/o/r/x -X POST -f a=/branches/b/protection/required_pull_request_reviews'],
  'gh api repos/*/branches/*/protection/required_pull_request_reviews --hostname *': ['gh api repos/o/r/branches/main/protection/required_pull_request_reviews --hostname h', 'gh api repos/o/r/branches/main/protection/required_pull_request_reviews --hostname h -X DELETE'],
  'gh api user --jq .login --hostname *': ['gh api user --jq .login --hostname h', 'gh api user --jq .login --hostname h -X PATCH'],
  "gh api graphql -f query='query ReviewThreads*": [THREADS, `${THREADS} -f query='mutation X{a}'`],
  "gh api graphql -f query='mutation ReplyToThread*": [REPLY, REPLY.replace('addPullRequestReviewThreadReply', 'addComment')],
  "gh api graphql -f query='mutation ResolveThread*": [RESOLVE, RESOLVE.replace('}}}', '}} deleteRef(input:{refId:"x"}){clientMutationId}}')],
  'gh pr merge * --squash --delete-branch': ['gh pr merge 5 --match-head-commit abc -R h/o/r --squash --delete-branch', 'gh pr merge 5 --subject x --squash --delete-branch'],
  'gh pr merge * --merge --delete-branch': ['gh pr merge 5 --match-head-commit abc --merge --delete-branch', 'gh pr merge 5 --body x --merge --delete-branch'],
  'gh pr edit * --add-reviewer *': ['gh pr edit 5 --add-reviewer @copilot', 'gh pr edit 5 --base x --add-reviewer a'],
  'gh pr comment *': ['gh pr comment 5 --body-file f', 'gh pr comment 5 --delete-last --yes'],
  'gh issue comment *': ['gh issue comment 5 -R o/r --body-file f', 'gh issue comment 5 -R o/r --edit-last --body-file f'],
  'gh label create *': ['gh label create in-progress -R o/r --color fbca04 --description "Work in progress"', 'gh label create bug --force'],
  'az devops invoke --area git --resource pullRequests --http-method POST *': [az('git', 'pullRequests', '--http-method POST --route-parameters project=p repositoryId=r --in-file f'), az('git', 'pullRequests', '--http-method POST --area build --resource builds --in-file f')],
  'az devops invoke --area build --resource timeline *': [TIMELINE, `${TIMELINE} --http-method DELETE`],
  'az devops invoke --area build --resource logs *': [az('build', 'logs', '--route-parameters project=p buildId=7 logId=3'), az('build', 'logs', '--resource builds --http-method POST --in-file f')],
  'az devops invoke --area git --resource pullRequestThreads *': [az('git', 'pullRequestThreads', '--route-parameters project=p repositoryId=r pullRequestId=5 threadId=2 --http-method PATCH --in-file f'), az('git', 'pullRequestThreads', '--http-method DELETE')],
  'az devops invoke --area git --resource pullRequestThreadComments *': [az('git', 'pullRequestThreadComments', '--route-parameters project=p threadId=2 --http-method POST --in-file f'), az('git', 'pullRequestThreadComments', '--http-method DELETE')],
  'az repos pr update --id * --status completed --squash true --delete-source-branch true': [`az repos pr update --id 5 ${MERGED}`, `az repos pr update --id 5 --bypass-policy true ${MERGED}`],
  'az repos pr update --id * --status completed --squash false --delete-source-branch true': [`az repos pr update --id 5 ${MERGED.replace('true', 'false')}`, `az repos pr update --id 5 --title x ${MERGED.replace('true', 'false')}`],
  'git push origin <type>/*': ['git push origin feature/x', 'git push origin feature/x:main'],
  'git push -u origin <type>/*': ['git push -u origin fix/x', 'git push -u origin fix/x main'],
  'git reset --keep origin/*': ['git reset --keep origin/fix/x', 'git reset --keep origin/fix/x --hard'],
  'git add *': ['git add -- a.md b-f.md', 'git add -f .env'],
  'git diff *': ['git diff --name-only origin/main...HEAD', 'git diff --output=x HEAD'],
  'git log *': ["git log --format='%h %s' -n 10", 'git log -p --output x'],
  'git grep *': ["git grep -n -F -e 'text'", "git grep -O'sh x' -e a"],
  "git grep -n -F -e 'Merge that deploys to:' origin/* -- .claude/ship-plan.md": ["git grep -n -F -e 'Merge that deploys to:' origin/main -- .claude/ship-plan.md", "git grep -n -F -e 'Merge that deploys to:' origin/main -Ox -- .claude/ship-plan.md"],
  'git fetch origin *': ['git fetch origin +pull/5/head:refs/remotes/origin/pr/5', "git fetch origin --upload-pack='sh x' main"],
  'git switch <type>/*': ['git switch fix/x', 'git switch fix/x --discard-changes'],
  'git switch -c <type>/*': ['git switch -c fix/x origin/main', 'git switch -c fix/x -f origin/main'],
  'git switch --detach origin/*': ['git switch --detach origin/main', 'git switch --detach origin/main --force'],
  'SHIP_QUEUE_PARENT=* claude -p *': [`SHIP_QUEUE_PARENT=A-1 ${CHILD}`, `SHIP_QUEUE_PARENT=A-1 rm x ${CHILD}`],
};
// Nothing more to ask about: whatever its arguments, the call only reads, can be undone, or is a script of ours that checks them.
const NOTHING_MORE = [
  ...['view', 'list', 'checks', 'diff'].map((c) => `gh pr ${c} *`), ...['view', 'list', 'watch'].map((c) => `gh run ${c} *`), 'gh repo view *', 'gh issue view *', 'gh issue list *', 'gh label list *',
  ...['repos show', 'repos policy list', 'repos pr show', 'repos pr list', 'repos pr policy list', 'pipelines list', 'pipelines show', 'pipelines runs list', 'pipelines runs show'].map((c) => `az ${c} *`),
  'git status *', 'git rev-parse *', 'git merge-base *', 'git check-ignore *', 'tail *', 'sleep *', 'jq * .superpowers/ship-queue/*',
  'gh pr create *', 'gh issue create *', 'gh issue edit *', 'gh issue close *', 'gh issue reopen *', 'gh run rerun * --failed', 'az repos pr policy queue *',
  'git commit *', 'git merge origin/*', 'git revert --no-edit *', 'git worktree add *', 'mkdir -p .superpowers/*',
  ...['gather', 'list', 'mark'].map((s) => `node \${CLAUDE_SKILL_DIR}/../handoff/scripts/${s}.mjs*`), ...['gather', 'check', 'list', 'mark'].map((s) => `node \${CLAUDE_SKILL_DIR}/scripts/${s}.mjs*`),
  'node ${CLAUDE_SKILL_DIR}/scripts/usage.mjs *', 'node ${CLAUDE_SKILL_DIR}/../ship-plan/scripts/usage.mjs *', 'node ${CLAUDE_SKILL_DIR}/scripts/backlog.mjs *',
];

test('every wildcard entry of a skill is judged', () => {
  const skills = fileURLToPath(new URL('../skills/', import.meta.url));
  const entries = readdirSync(skills).map((d) => join(skills, d, 'SKILL.md')).filter((f) => existsSync(f))
    .flatMap((f) => [...readFileSync(f, 'utf8').split(/^---$/m)[1].matchAll(/Bash\((.*?)\)(?=[\s,'"\]]|$)/gm)].map((m) => m[1]).filter((e) => e.includes('*')).map((e) => e.replace(/\b(feature|fix|docs|chore|refactor)\//, '<type>/')));
  assert.deepEqual([...new Set(entries)].sort(), [...Object.keys(DOES_MORE), ...NOTHING_MORE].sort());
  for (const entry of NOTHING_MORE) assert.equal(widerThanGiven(entry.replaceAll('*', 'x')), false, entry);
  for (const [given, more] of Object.values(DOES_MORE)) {
    assert.equal(widerThanGiven(given), false, given);
    assert.equal(widerThanGiven(more), true, more);
  }
  // A value or a word that no entry's second call reaches.
  for (const c of [
    `az repos pr update --id 5 --status abandoned ${MERGED}`, `az repos pr update --id 5 --delete-source-branch false ${MERGED}`,
    'gh pr merge 5 --auto=x --squash --delete-branch', 'SHIP_QUEUE_PARENT=A-1 sh --model claude -p < a.md',
  ]) assert.equal(widerThanGiven(c), true, c);
  // Forms no other row has: the `=` spelling, organisation and table options, a heredoc body, a pipe.
  for (const c of [
    `${TIMELINE.replace('-o json', '-o table')} --org https://dev.azure.com/o`, `${TIMELINE} --http-method=GET`,
    'gh pr merge 5 --match-head-commit=abc --squash --delete-branch', 'gh issue comment 5 --repo=o/r --body-file=f',
    'gh pr comment 5 --body "$(cat <<\'EOF\'\ndon\'t\n- x\nEOF\n)"', 'git push -u origin fix/x 2>&1 | tail -3',
    'gh pr comment 5 -b x', 'gh pr comment 5 -F f', 'gh label create x -c fff -d y', `${P} --method GET`, `${P} -XGET -q .x --slurp`, `${TIMELINE} --organization o`,
    'git push origin fix/x -u -q -n -o ci.skip', 'git reset --keep origin/fix/x -q', 'git fetch origin +refs/heads/x:refs/remotes/origin/x',
    // Search text and paths, whatever they look like.
    "git grep -n -F -e '- Only the user' -- skills", "git grep -nFe '--open' origin/main", 'git grep -n a -- --open.md', "git log -S '--output' -- hooks", "git log --grep '--output'", 'git log -- --output', 'git add -- -f.md', "git log -G '--output'", 'git fetch origin main:refs/heads/main', "git fetch origin '+refs/tags/*:refs/tags/*'",
  ]) assert.equal(widerThanGiven(c), false, c);
  for (const c of [
    '/usr/bin/git add -f .env', 'GH_PAGER= gh pr comment 5 --delete-last', 'git add --f .env', "git grep -1O'sh x' -e a", "git grep -n2O'sh x' -e a",
    "gh pr comment 5 '>' --delete-last", 'gh pr comment 5 > --body --delete-last', 'git push origin feature/x > -o feature/x:main', 'git push origin feature/x --force-with-lease feature/x:main',
    "git grep --open-files-in-pager='sh x' -e a", "git grep -ne a -O'sh x'", "git log -S a --output=x", RESOLVE.replace('resolveReviewThread', 'deleteRef'),
    'git switch fix/x --force>/dev/null', 'git diff --output>log f', "git fetch origin -p '+refs/heads/*:refs/heads/*'", "git fetch origin -- '+refs/heads/*:refs/heads/*'", "git fetch origin '+refs/*:refs/*'",
    "git grep --op='sh x' -e a", "git grep -eTODO -O'sh x'", 'git log --grep=a --output=x',
    ...['docs', 'chore', 'refactor'].map((type) => `git push origin ${type}/x:main`),
    ...['-u', '-v', '-q', '-n', '-f', '--force', '--no-verify', '--porcelain', '--progress', '--follow-tags', '--force-if-includes'].map((o) => `git push origin feature/x ${o} feature/x:main`),
  ]) assert.equal(widerThanGiven(c), true, c);
  const host = readFileSync(join(skills, 'ship-plan/hosts/github.md'), 'utf8');
  for (const call of [THREADS, REPLY, RESOLVE]) assert.ok(host.includes(call.match(/'.*'/)[0]), call);
});

test('the shell around a pre-approved call changes nothing', () => {
  for (const [call, more] of [[RESOLVE, '--input f'], [TIMELINE, '--http-method DELETE']]) {
    const flag = more.split(' ')[0];
    for (const c of [
      call, `${call} 2>/dev/null | head`, `${call} > out.json`, `true && ${call}; ${call}`, `x=$(${call})`, `for t in a b; do ${call}; done`, `${call} # the open ones`, call.replace(' --', ' \\\n  --'), `echo "$(${call})"`,
    ]) assert.equal(widerThanGiven(c), false, c);
    for (const c of [
      `${call} ${more}`, `${call} "${flag}" f`, `${call} $'${flag}' f`, `${call} \\\n ${more}`, `${call} 2>/dev/null ${more}`, `${call} > out.json ${more}`, `true; ${call} ${more}`, `x=$(${call} ${more})`,
      `${call} # don't\n${call} ${more}`, `${call} $ARGS`,
    ]) assert.equal(widerThanGiven(c), true, c);
  }
  assert.equal(widerThanGiven(RESOLVE.replace('id=T', 'id=$(cat t)')), false);
  assert.equal(widerThanGiven(`${RESOLVE.replace('id=T', 'id=`cat t`')} --input f`), true);
});

test('a graphql call may vary its fields, not its operation', () => {
  for (const c of [REPLY.replaceAll('$id', '$t').replaceAll('$body', '$b'), THREADS.replace(/ isOutdated.*\}\}\}\}\}\}\}'/, "}}}}}'"), `${THREADS} --jq '.data | .a'`]) assert.equal(widerThanGiven(c), false, c);
  for (const c of [`${THREADS} -f operationName=X`, `${RESOLVE} -F query=@f`, `${RESOLVE} "$X"`, REPLY.replace('ReplyToThread', 'ReplyToThreads')]) assert.equal(widerThanGiven(c), true, c);
});

test('calls of an ordinary session do not ask', () => {
  for (const c of [
    'git add -A', 'git log --output-indicator-new=x', 'git worktree add -f ../x main', 'git commit --amend --no-edit', 'gh pr merge 5 --auto --squash --delete-branch', 'gh pr merge 5 --squash --delete-branch=false',
    'gh pr edit 5 --title x', 'gh issue edit 5 --title x --milestone y', 'az repos pr update --id 5 --title x', "gh api graphql -f query='mutation Other{a}'", 'git push origin feature/x --force-with-lease', 'git push origin feature/x --force', 'git push origin feature/x -f --no-verify', 'git push origin main', 'git fetch origin main:main',
    'az repos pr update --id 5 --status completed --squash false --delete-source-branch true --merge-commit-message "Merged PR 5: x" --query status -o tsv',
    `az repos pr update --id 5 ${MERGED} --output tsv`, 'git grep -eTODO', "git grep -e'FOO'", 'git push origin feature/x --force-with-lease=feature/x', 'git push origin feature/x --force-with-lease=feature/x:abc123',
    ...['--force-if-includes', '-v', '--verbose', '--porcelain', '--progress'].map((o) => `git push origin feature/x ${o}`), 'gh pr comment 5 --body x > out.txt',
  ]) assert.equal(widerThanGiven(c), false, c);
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
