#!/usr/bin/env node
// SessionStart hook: on the first session after an install or update of ai-skills,
// report the CLIs and plugins the ship skills use that are missing, with install commands.
// Detect and report only; never installs. hooks.json runs it only when the stamp in
// ${CLAUDE_PLUGIN_DATA} differs from ${CLAUDE_PLUGIN_ROOT}. Any failure exits 0 silently.
import { spawnSync } from 'node:child_process';
import { mkdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const GH = 'see https://github.com/cli/cli/blob/trunk/docs/install_linux.md';
const AZ = 'see https://learn.microsoft.com/cli/azure/install-azure-cli-linux';
const plugin = (name) => ({
  any: `claude plugin install ${name}@claude-plugins-official`,
});

export const REQUIREMENTS = [
  { id: 'gh', kind: 'cli', name: 'gh', purpose: 'GitHub repos and the GitHub Issues tracker',
    install: { darwin: 'brew install gh', win32: 'winget install --id GitHub.cli', linux: GH } },
  { id: 'az', kind: 'cli', name: 'az', purpose: 'Azure DevOps repos only',
    install: { darwin: 'brew install azure-cli', win32: 'winget install --exact --id Microsoft.AzureCLI', linux: AZ } },
  { id: 'azure-devops', kind: 'az-ext', name: 'azure-devops', purpose: 'Azure DevOps repos only',
    install: { any: 'az extension add --name azure-devops' } },
  { id: 'jq', kind: 'cli', name: 'jq', purpose: 'ship-queue',
    install: { darwin: 'brew install jq', win32: 'winget install jqlang.jq', linux: 'see https://jqlang.org/download/' } },
  { id: 'claude', kind: 'cli', name: 'claude', purpose: 'runner mode, and checking the plugins below',
    install: { any: 'see https://code.claude.com/docs/en/setup' } },
  { id: 'superpowers', kind: 'plugin', name: 'superpowers', purpose: 'ship-issue and ship-plan (brainstorming, plans, debugging)',
    install: plugin('superpowers'), enable: 'claude plugin enable superpowers@claude-plugins-official' },
  { id: 'pr-review-toolkit', kind: 'plugin', name: 'pr-review-toolkit', purpose: 'review agents in ship-plan and verify-and-fix',
    install: plugin('pr-review-toolkit'), enable: 'claude plugin enable pr-review-toolkit@claude-plugins-official' },
];

const isFile = (p) => { try { return statSync(p).isFile(); } catch { return false; } };

/** Absolute path of `cmd` on `pathValue`, or null. No subprocess. */
export function onPath(cmd, pathValue, platform) {
  const exts = platform === 'win32' ? ['', '.exe', '.cmd', '.bat'] : [''];
  for (const dir of (pathValue || '').split(delimiter)) {
    if (!dir) continue;
    for (const ext of exts) {
      const file = join(dir, cmd + ext);
      if (isFile(file)) return file;
    }
  }
  return null;
}

/** Items that are missing, disabled (plugins) or could not be checked (plugins without a plugin list). */
export function findMissing(probe) {
  const found = [];
  const hasAz = probe.has('az');
  let plugins;
  let pluginsRead = false;
  for (const req of REQUIREMENTS) {
    if (req.kind === 'cli') {
      if (!probe.has(req.name)) found.push({ req, state: 'missing' });
    } else if (req.kind === 'az-ext') {
      if (hasAz && !probe.azDevopsExt()) found.push({ req, state: 'missing' });
    } else {
      if (!pluginsRead) { plugins = probe.plugins(); pluginsRead = true; }
      if (plugins === null) found.push({ req, state: 'unchecked' });
      else if (!plugins.has(req.name)) found.push({ req, state: 'missing' });
      else if (!plugins.get(req.name)) found.push({ req, state: 'disabled' });
    }
  }
  return found;
}

/** The one message shown to the user and given to Claude. */
export function formatReport(found, platform, stampFile) {
  const lines = found.map(({ req, state }) => {
    const head = `- ${req.name} — ${req.purpose}.`;
    if (state === 'unchecked') return `${head} Could not check: the claude CLI is not available.`;
    if (state === 'disabled') return `${head} Installed but disabled. Enable: ${req.enable}`;
    return `${head} Install: ${req.install[platform] ?? req.install.any ?? req.install.linux}`;
  });
  return [
    'ai-skills: missing tools or plugins (checked once after install or update):',
    ...lines,
    `To run this check again, delete ${stampFile} and start a new session.`,
  ].join('\n');
}

/** Parse `claude plugin list --json` into name → enabled, or null when it can't be read. */
function readPlugins(claudePath) {
  if (!claudePath) return null;
  const r = spawnSync(claudePath, ['plugin', 'list', '--json'], { timeout: 15000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  if (r.status !== 0) return null;
  let list;
  try { list = JSON.parse(r.stdout); } catch { return null; }
  if (!Array.isArray(list)) return null;
  const plugins = new Map();
  for (const p of list) {
    const name = String(p?.id ?? '').split('@')[0];
    if (name) plugins.set(name, plugins.get(name) || Boolean(p.enabled || p.projectEnabled));
  }
  return plugins;
}

function main() {
  const { CLAUDE_PLUGIN_DATA: data, CLAUDE_PLUGIN_ROOT: root, PATH: pathValue } = process.env;
  if (!data || !root) return;
  const where = (cmd) => onPath(cmd, pathValue, process.platform);
  const found = findMissing({
    has: (cmd) => where(cmd) !== null,
    azDevopsExt: () => spawnSync(where('az'), ['extension', 'show', '--name', 'azure-devops'], { timeout: 15000, stdio: 'ignore' }).status === 0,
    plugins: () => readPlugins(where('claude')),
  });
  const stampFile = join(data, 'deps-checked');
  if (found.length) {
    const text = formatReport(found, process.platform, stampFile);
    process.stdout.write(JSON.stringify({
      systemMessage: text,
      hookSpecificOutput: {
        hookEventName: 'SessionStart',
        additionalContext: `${text}\nThe user has not asked to install these; installing needs their go-ahead.`,
      },
    }));
  }
  try {
    mkdirSync(data, { recursive: true });
    writeFileSync(stampFile, root);
  } catch {
    // report once more next session rather than fail the session start
  }
}

// Node resolves symlinks in import.meta.url but not in argv[1]: compare resolved paths,
// or a plugin path through a symlink would never run the check.
try {
  if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) main();
} catch {
  // never block a session start
}
