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
  'az aks nodepool delete-machines -n p --machine-names m',
], true));

// Options of `az … update` that set a size, from the help of az 2.90.0. Most of them, written out: the hook has a rule, not a list.
test('each option that sets a size is caught on an update, and one that only sounds like it is not', () => {
  const sizes = `access-tier auto-scale-iops auxiliary-sku bandwidth bandwidth-gbps bandwidth-in-gbps bastion-scale-units bastion-sku bursting-max-mibps capacity continuous-tier
    control-plane-scaling-size coordinator-server-edition coordinator-storage-quota-in-mb coordinator-v-cores count cpu cpu-limit cpu-request current-node-vm-size custom-throughput-mibps
    db-dtu-max db-dtu-min db-max-capacity db-max-dtu db-min-capacity db-min-dtu disk-iops-read-write disk-mbps-read-write disk-size-gb dtu edition ha-replicas instance-count iops
    load-balancer-managed-outbound-ip-count load-balancer-sku max-burst max-capacity max-count max-elastic-worker-count max-executors max-instances max-node-count max-nodes max-replicas max-scale-unit
    max-size max-size-in-megabytes max-throughput max-workernode-count maximum-throughput-units memory memory-limit memory-request min-capacity min-count min-instances min-node-count min-nodes
    min-replicas minimum-elastic-instance-count minimum-nodes node-count node-size node-storage node-v-cores node-vm-size number-of-workers paid-bursting-max-iops partition-count performance-level
    performance-tier premium-messaging-partitions premium-partitions provisioned-bandwidth-mibps provisioned-iops public-ip-count quota read-replicas replica-count scale-unit scale-units
    service-level service-objective shard-node-disk-size-gb shard-node-tier size size-gb size-in-bytes sku sku-capacity sku-name sku-tier storage storage-pool-size storage-size
    target-replica-set-size throughput throughput-mibps tier unit unit-count vm-size vm-sizes vm-sku workernode-count`.split(/\s+/);
  all(sizes.flatMap((o) => [`az x y update -n d --${o} 2`, `az x y update --${o}=2 -n d`]), true);
  const others = `enable-burst-capacity disable-azure-container-storage check-ws-alerts-storage minimum-approver-count drain-batch-size maximum-git-blob-size max-blocked-nodes replica-completion-count
    max-delivery-count max-message-size os-sku key-rsa-size sample-size window-size prioritize-unhealthy-instances organizational-unit external-seed-nodes storage-account capacity-reservation-group instance-id
    scale-down-mode storage-auto-grow min-tls-version replica-timeout tags`.split(/\s+/);
  all(others.map((o) => `az x y update -n d --${o} 2`), false);
  const short = ['sql db -c', 'sql db -e', 'sql elastic-pool -c', 'sql elastic-pool -e', 'sql instance-pool -c', 'sql instance-pool -e', 'sql mi -c', 'sql mi -e', 'appservice plan -m',
    'aks nodepool -s', 'aks nodepool manual-scale -c', 'aks bastion -s', 'acr agentpool -c', 'cosmosdb service -c', 'cosmosdb mongocluster -d', 'disk -z', 'disk config -z',
    'managed-cassandra datacenter -n', 'maps account -s', 'storage share-rm -q', 'webapp -i', 'webapp -w'];
  all(short.map((c) => `az ${c.replace(/ (-\w)$/, ' update -g g $1 5')}`), true);
  all(['az aks nodepool update -n p -e', 'az sql db show -n d -c 2', 'az webapp show -i 2', 'az disk list --size-gb 4'], false);
});

test('a read, a trial and an update that changes no size are not', () => all([
  'az group list', 'az appservice plan show -n p', 'az group show -n delete', "az vm list --query \"[?name=='delete']\"", 'az appservice plan update -n p --tags a=b',
  'az group delete --help', 'az storage blob delete-batch -s c --dryrun', 'az group list -o table  # what a delete would hit', 'az group list # delete later', 'az repos pr update --id 5 --status completed --delete-source-branch true', 'gh pr merge 5 --squash --delete-branch', undefined, '',
], false));

test('a text that quotes a command is not', () => all([
  `git commit -m "${DELETE}"`, `git commit -m 'drop it\n\n${DELETE}\n'`, `git commit -m "$(cat <<'EOF'\n${DELETE}\ndon't\nEOF\n)"`, `git commit -m "\\\`${DELETE}\\\` asks now"`,
  `gh pr create --title t --body 'then: ${DELETE}; done'`, `cat > a.md <<-EOF\n${DELETE}\n\tEOF`, `rg "${DELETE}" docs`, 'grep -rn az delete', 'LC_ALL=C grep -rn az delete', `echo ${DELETE}`, `for g in a; do echo ${DELETE}; done`, `# ${DELETE}`, `ls # ${DELETE}`, `run() { "$@"; }; echo ${DELETE}`,
  `cat <<'PR-BODY'\n${DELETE}\nPR-BODY`, `cat <<"END.OF"\n${DELETE}\nEND.OF`,
], false));

test('a command reached through another one is caught', () => all([
  `cd infra && ${DELETE}`, `for g in a b; do ${DELETE}; done`, `if ${DELETE}; then ls; fi`, `sudo -u ops ${DELETE}`, `A=1 ${DELETE}`, `/usr/bin/sudo ${DELETE}`, `/usr/bin/env A=1 ${DELETE}`, `gtimeout 30 ${DELETE}`, 'cat ids | xargs -n1 az vm delete --ids', `timeout 30 ${DELETE}`,
  `bash -c "${DELETE}"`, `ssh host '${DELETE}'`, `eval "${DELETE}"`, `x=$(${DELETE})`, `x="$(${DELETE})"`, `echo "$(${DELETE})"`, 'az group delete \\\n  -n x', `cat > a.md <<'EOF'\ntext\nEOF\n${DELETE}`,
  `az group list # don't\n${DELETE}`, `cat <<EOF > f && ${DELETE}\nt\nEOF`, `cat <<<EOF\n${DELETE}\nEOF`,
  `run() { echo "$@"; "$@"; }; run ${DELETE}`, `function run { "$@"; }\nrun ${DELETE}`, `set -e\nrun() { "$@"; }\nrun ${DELETE}`, `run() { "$@"; }; out="$(run ${DELETE})"`,
  ...['nohup', 'nice', 'exec', 'command', 'caffeinate', 'stdbuf -oL', 'watch', 'env A=1'].map((w) => `${w} ${DELETE}`),
  // A `#` that is no comment.
  `gh issue comment 5 --body "$(echo "see #12")"; ${DELETE}`, `[[ $x =~ ^(#|a) ]] && ${DELETE}`, `echo \${x/ #/} && ${DELETE}`,
  `${DELETE} && az group list --help`, `${DELETE} # --help`, `(cd infra; ${DELETE})`, `${DELETE} 2>&1 | tee log`, `case $x in a) ${DELETE};; esac`,
], true));

test('a `<<X` that opens no heredoc hides nothing', () => all([
  `git commit -m "use <<EOF here"\n${DELETE}\nEOF`, `echo 'a <<EOF here'\n${DELETE}\nEOF`, `ls # <<EOF\n${DELETE}\nEOF`, `echo $'a\\' <<EOF x'\n${DELETE}\nEOF`, `echo \\<<EOF\n${DELETE}\nEOF`,
  `echo $((1<<a))\n${DELETE}\na`, `((x = 1<<a))\n${DELETE}\na`, `echo "$((1<<a))"\n${DELETE}\na`, `echo \${v//<<X/}\n${DELETE}\nX`, `cat <<EOF!\nt\nEOF!\n${DELETE}\nEOF`,
  `cat <<EOF\n${DELETE}`, `echo "$(cat <<a\nt\na\n${DELETE}\na\n)"`, `echo "\`ls # c\`" 'x\n <<Z y'\\'\n${DELETE}\nZ`, `xargs az group list --help az group delete -n x`,
  `cat <<A\nt\nA\n${DELETE}`, `ls;# <<EOF\n${DELETE}\nEOF`, `cat <<A\n<<B\nA\n${DELETE}\nB`, `x="\`echo "a <<Z b"\`"\n${DELETE}\nZ`,
  // The line of a heredoc is read as Bash reads it: if not, the apostrophe in the body would hide what follows.
  `echo "\${v:-it's}"; cat <<EOF\nit's\nEOF\n${DELETE}`, `echo "\${v//'\`'/}"; cat <<EOF\nit's\nEOF\n${DELETE}`, `echo \${v%'}'}; cat <<EOF\nit's\nEOF\n${DELETE}`,
  `echo \${v%% #*}; cat <<EOF\nit's\nEOF\n${DELETE}`, `echo "\${v%%" #"*}"; cat <<EOF\nit's\nEOF\n${DELETE}`, `echo $((2 #a)); cat <<EOF\nit's\nEOF\n${DELETE}`, `nix run $(pwd)#gen; cat <<EOF\nit's\nEOF\n${DELETE}`,
  `cat a\\ #b <<EOF\nit's\nEOF\n${DELETE}`, `echo $(( $(cat <<EOF\nit's\nEOF\n) + 1 ))\n${DELETE}`,
  `echo \\$'a\\'; cat <<EOF\nit's\nEOF\n${DELETE}`, `echo \${v//<<X }\n${DELETE}\nX`, `ls # \`a\` <<EOF\n${DELETE}\nEOF`, `ls \\\n# <<EOF\n${DELETE}\nEOF`,
], true));

test('a real heredoc still hides its body', () => all([
  `cat <<A <<B\n${DELETE}\nA\n${DELETE}\nB`, `echo "it's" <<EOF\n${DELETE}\nEOF`, `ls # don't\ncat <<EOF\n${DELETE}\nEOF`, `cat <<EOF \\\n> f\n${DELETE}\nEOF`,
  `cat <<EOF "a\nb"\n${DELETE}\nEOF`, `echo "$((1+2))" $# <<EOF\n${DELETE}\nEOF`, `echo $$'a\\' <<EOF\n${DELETE}\nEOF`, `echo $'\\'' <<EOF\n${DELETE}\nEOF`,
  `git commit -m "$(cat <<'EOF'\n5" wide\n${DELETE}\nEOF\n)"`,
  `cat <<A\nt\nA\ncat <<A\n${DELETE}\nA`, `x=$(cat <<a\n${DELETE}\na\n)`, `grep "<<X y" f; cat <<EOF\n${DELETE}\nEOF`,
  `cat << EOF > f\n${DELETE}\nEOF`, `cat <<\\EOF>f\n${DELETE}\nEOF`, `cat <<A <<B\n${DELETE}\nB`, `cat <<A\nit's\nA\ncat <<B\n${DELETE}\nB`,
  `echo \${v%% #*}; cat <<EOF\n${DELETE}\nEOF`, `echo "\${v}" \${v}; cat <<EOF # don't\n${DELETE}\nEOF`, `n=\${x%%(*}; case a in a) cat <<EOF\n${DELETE}\nEOF\nesac`, `echo \${v:-$(cat <<EOF\n${DELETE}\nEOF\n)}`,
  `echo \${v%%) #*}; cat <<EOF\n${DELETE}\nEOF`, `echo "\${v%%" #"*}"; cat <<EOF\n${DELETE}\nEOF`, `# it's\nls; cat <<EOF\n${DELETE}\nEOF`, `(# it's\nls); cat <<EOF\n${DELETE}\nEOF`, `cat <<EOF| tee f\n${DELETE}\nEOF`, `(cat <<EOF)\n${DELETE}\nEOF`,
], false));

test('a very long line gets its answer well within the time limit of the hook', () => {
  const lines = [
    [false, '<<a\n'.repeat(20000)], [false, `cat <<${'a'.repeat(64000)}`], [false, `sudo ${'az update --x '.repeat(1500)}`],
    [false, `sudo ${Array.from({ length: 20000 }, (_, i) => `w${i}`).join(' ')}`], [true, `${'<<a\n'.repeat(20000)}${DELETE}`],
    [false, `sudo ${'sh '.repeat(4000)}"${'a '.repeat(4000)}"`], [false, `az x update --size-${'in-size-'.repeat(20000)}!`],
    [true, `az x update --size=${'a'.repeat(200)}`], [true, `az x update --${'a'.repeat(92)}-count 2`], // a name of 100
  ];
  for (const [n, [want, line]] of lines.entries()) {
    const from = performance.now();
    assert.equal(risky(line), want, `line ${n}`);
    assert.ok(performance.now() - from < 1000, `line ${n}`);
  }
});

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
  assert.deepEqual(repoEntries('## Risky commands\n-\nterraform plan\n- a b\n'), ['a b']);
  all(['kubectl -n prod delete pod x', 'kubectl --context c --namespace n delete pod x', 'terraform -chdir=infra destroy', 'ops/scale-down.sh', 'bash ops/scale-down.sh', 'az webapp config set -n a --ftps-state Off', 'kubectl delete pod x --dry-run=none'], true, entries);
  all(['kubectl get pods', 'kubectl -n delete get pods', 'kubectl delete pod x --dry-run=client', 'terraform plan', 'az webapp config set -n a --always-on true'], false, entries);
  all(['az deployment group create -g g'], true, ['az deployment group create']);
  all(['az deployment group create -g g --what-if'], false, ['az deployment group create']);
});

// A caller's GIT_DIR would point git at another repo than the scratch one.
const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_'))), GIT_CONFIG_GLOBAL: '/dev/null' };
function run(input, cwd) {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./risk-guard.mjs', import.meta.url))], { input, encoding: 'utf8', env, cwd });
  assert.equal(r.status, 0);
  return r.stdout && JSON.parse(r.stdout).hookSpecificOutput;
}

test('the hook asks and never allows; it adds the repo list to the built-in one, also from a subfolder', () => {
  const dir = mkdtempSync(join(tmpdir(), 'risk-guard-'));
  spawnSync('git', ['init', '-q', dir], { env });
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
  // The call that config-format.md gives to try an entry: no `cwd` in the input.
  assert.deepEqual(run('{"tool_input":{"command":"terraform destroy -target=module.queue"}}', dir), builtIn);
  assert.equal(run('not json'), '');
});

test('hooks.json runs it on Bash', () => {
  const { hooks } = JSON.parse(readFileSync(new URL('./hooks.json', import.meta.url), 'utf8'));
  assert.ok(hooks.PreToolUse.some((h) => h.matcher === 'Bash' && h.hooks.some((x) => x.command.includes('/hooks/risk-guard.mjs'))));
});
