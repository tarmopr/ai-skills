// Tests for the risk-check reminder hook. Run: node --test hooks/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { repoEntries, risky } from './risk-guard.mjs';

const DELETE = 'az group delete -n x';
const all = (calls, want, entries) => { for (const c of calls) assert.equal(risky(c, entries), want, c); };

test('each listed command is caught, with its flags in any order', () => all([
  DELETE, 'az group delete --yes -n x', 'az --debug group delete -n x', 'az keyvault purge -n k', 'az aks scale -g g -n k -c 1', 'az vm resize --size S -g g -n v',
  'az appservice plan update --name p --sku S1', 'az appservice plan update --sku S1 --name p', 'az appservice plan update --sku=S1 -n p', 'az --subscription s appservice plan update -n p --sku S1',
  'az sql db update -n d --service-objective S0', 'az containerapp update -n a --max-replicas 1', '/usr/local/bin/az vm delete --ids i',
  'az vm update -n v --size S', 'az disk update -n d --size-gb 64', 'az storage blob delete-batch -s c', 'az vmss delete-instances -n v --instance-ids 1',
], true));

test('a read, a trial and an update that changes no size are not', () => all([
  'az group list', 'az appservice plan show -n p', 'az group show -n delete', "az vm list --query \"[?name=='delete']\"", 'az appservice plan update -n p --tags a=b',
  'az group delete --help', 'az storage blob delete-batch -s c --dryrun', 'az deployment group create --what-if', 'az repos pr update --id 5 --status completed --delete-source-branch true', 'gh pr merge 5 --squash --delete-branch', undefined, '',
], false));

test('a text that quotes a command is not', () => all([
  `git commit -m "${DELETE}"`, `git commit -m 'drop it\n\n${DELETE}\n'`, `git commit -m "$(cat <<'EOF'\n${DELETE}\ndon't\nEOF\n)"`, `git commit -m "\\\`${DELETE}\\\` asks now"`,
  `gh pr create --title t --body 'then: ${DELETE}; done'`, `cat > a.md <<-EOF\n${DELETE}\n\tEOF`, `rg "${DELETE}" docs`, 'grep -rn az delete', 'LC_ALL=C grep -rn az delete', `echo ${DELETE}`, `for g in a; do echo ${DELETE}; done`, `# ${DELETE}`, `ls # ${DELETE}`,
  `cat <<'PR-BODY'\n${DELETE}\nPR-BODY`, `cat <<"END.OF"\n${DELETE}\nEND.OF`,
], false));

test('a command reached through another one is caught', () => all([
  `cd infra && ${DELETE}`, `for g in a b; do ${DELETE}; done`, `if ${DELETE}; then ls; fi`, `sudo -u ops ${DELETE}`, `A=1 ${DELETE}`, 'cat ids | xargs -n1 az vm delete --ids', `timeout 30 ${DELETE}`,
  `bash -c "${DELETE}"`, `ssh host '${DELETE}'`, `eval "${DELETE}"`, `x=$(${DELETE})`, `x="$(${DELETE})"`, `echo "$(${DELETE})"`, 'az group delete \\\n  -n x', `cat > a.md <<'EOF'\ntext\nEOF\n${DELETE}`,
  `az group list # don't\n${DELETE}`,
  `${DELETE} && az group list --help`, `${DELETE} # --help`, `(cd infra; ${DELETE})`, `${DELETE} 2>&1 | tee log`, `case $x in a) ${DELETE};; esac`,
], true));

const CONFIG = `## Gates
- kubectl get

## Risky commands
<!--
- az group list
-->
\`\`\`
- az vm list
\`\`\`
- \`kubectl delete\`: also pods
- terraform destroy
* ./ops/scale-down.sh
- az webapp config set --ftps-state

## CI
- kubectl logs
`;

test('a repo adds commands: the bullets of its section, not a comment, a fenced example or another section', () => {
  const entries = repoEntries(CONFIG);
  assert.deepEqual(entries, ['kubectl delete', 'terraform destroy', './ops/scale-down.sh', 'az webapp config set --ftps-state']);
  assert.deepEqual(repoEntries('## Repo\n- a b\n'), []);
  assert.deepEqual(repoEntries('## risky commands\r\n- a b\r\n'), ['a b']);
  all(['kubectl -n prod delete pod x', 'kubectl --context c --namespace n delete pod x', 'terraform -chdir=infra destroy', 'ops/scale-down.sh', 'bash ops/scale-down.sh', 'az webapp config set -n a --ftps-state Off'], true, entries);
  all(['kubectl get pods', 'kubectl -n delete get pods', 'kubectl delete pod x --dry-run=client', 'terraform plan', 'az webapp config set -n a --always-on true'], false, entries);
});

function run(input) {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./risk-guard.mjs', import.meta.url))], { input, encoding: 'utf8' });
  assert.equal(r.status, 0);
  return r.stdout && JSON.parse(r.stdout).hookSpecificOutput;
}

test('the hook asks and never allows; it adds the repo list to the built-in one, also from a subfolder', () => {
  const dir = mkdtempSync(join(tmpdir(), 'risk-guard-'));
  spawnSync('git', ['init', '-q', dir]);
  mkdirSync(join(dir, '.claude'));
  mkdirSync(join(dir, 'sub'));
  const call = (command, cwd = dir) => run(JSON.stringify({ cwd, tool_name: 'Bash', tool_input: { command } }));
  assert.equal(call('kubectl delete pod x'), '');
  const builtIn = call(DELETE);
  assert.equal(builtIn.permissionDecision, 'ask');
  assert.match(builtIn.permissionDecisionReason, /risk-check/);
  assert.match(builtIn.permissionDecisionReason, /Do not run it another way; name it in the report/);
  writeFileSync(join(dir, '.claude', 'ship-plan.md'), CONFIG);
  // The same fixed text: neither the command nor the repo's entry is repeated in it.
  for (const c of ['kubectl delete pod x', DELETE]) assert.deepEqual(call(c, join(dir, 'sub')), builtIn, c);
  assert.equal(call('kubectl get pods'), '');
  assert.equal(run('not json'), '');
});

test('hooks.json runs it on Bash', () => {
  const { hooks } = JSON.parse(readFileSync(new URL('./hooks.json', import.meta.url), 'utf8'));
  assert.ok(hooks.PreToolUse.some((h) => h.matcher === 'Bash' && h.hooks.some((x) => x.command.includes('/hooks/risk-guard.mjs'))));
});
