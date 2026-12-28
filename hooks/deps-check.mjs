#!/usr/bin/env node
// SessionStart hook: on the first session after an install or update of ai-skills,
// report the CLIs and plugins the ship skills use that are missing, with install commands.
// Detect and report only; never installs. hooks.json runs it only when the stamp in
// ${CLAUDE_PLUGIN_DATA} differs from ${CLAUDE_PLUGIN_ROOT}. Any failure exits 0 silently.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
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
  { id: 'jq', kind: 'cli', name: 'jq', purpose: 'ship-queue, and ship-issue with GitHub Issues',
    install: { darwin: 'brew install jq', win32: 'winget install jqlang.jq', linux: 'see https://jqlang.org/download/' } },
  { id: 'claude', kind: 'cli', name: 'claude', purpose: 'runner mode, and checking the plugins below',
    install: { any: 'see https://code.claude.com/docs/en/setup' } },
  { id: 'superpowers', kind: 'plugin', name: 'superpowers', purpose: 'ship-issue and ship-plan (brainstorming, plans, debugging)',
    install: plugin('superpowers'), enable: 'claude plugin enable superpowers@claude-plugins-official' },
  { id: 'pr-review-toolkit', kind: 'plugin', name: 'pr-review-toolkit', purpose: 'review agents in ship-plan and verify-and-fix',
    install: plugin('pr-review-toolkit'), enable: 'claude plugin enable pr-review-toolkit@claude-plugins-official' },
];

// What OpenCode reports: the CLIs, superpowers as a loaded plugin, and the Claude Code plugin
// pr-review-toolkit, whose agents the OpenCode plugin reads from that install. The `claude` CLI is not listed.
export const OPENCODE_REQUIREMENTS = [
  ...REQUIREMENTS.filter((r) => r.kind !== 'plugin' && r.id !== 'claude'),
  { id: 'superpowers', kind: 'plugin', name: 'superpowers', purpose: 'ship-issue and ship-plan (brainstorming, plans, debugging)',
    install: { any: 'add "superpowers@git+https://github.com/obra/superpowers.git" to `plugins` in ~/.config/opencode/opencode.jsonc' },
    unchecked: 'the loaded plugin list could not be read',
    disabledNote: 'Configured but failed to load: see the opencode log.' },
  { id: 'pr-review-toolkit', kind: 'plugin', name: 'pr-review-toolkit', purpose: 'review agents in ship-plan and verify-and-fix (read from the Claude Code install)',
    install: plugin('pr-review-toolkit'), unchecked: 'the loaded plugin list could not be read' },
];

const isFile = (p) => { try { return statSync(p).isFile(); } catch { return false; } };

/** Absolute path of `cmd` on `pathValue`, or null. No subprocess. */
export function onPath(cmd, pathValue, platform) {
  // On Windows an extensionless file is an sh script spawnSync can't run.
  const exts = platform === 'win32' ? ['.exe', '.cmd', '.bat'] : [''];
  for (const dir of (pathValue || '').split(delimiter)) {
    if (!dir) continue;
    for (const ext of exts) {
      const file = join(dir, cmd + ext);
      if (isFile(file)) return file;
    }
  }
  return null;
}

/**
 * Items that are missing, disabled (plugins) or unchecked (a probe that could not run).
 * probe.azDevopsExt() returns true, false, or null when `az` could not answer.
 */
export function findMissing(probe, requirements = REQUIREMENTS) {
  const found = [];
  const hasAz = probe.has('az');
  let plugins;
  let pluginsRead = false;
  for (const req of requirements) {
    if (req.kind === 'cli') {
      if (!probe.has(req.name)) found.push({ req, state: 'missing' });
    } else if (req.kind === 'az-ext') {
      if (!hasAz) continue;
      const ext = probe.azDevopsExt();
      if (ext === null) found.push({ req, state: 'unchecked' });
      else if (!ext) found.push({ req, state: 'missing' });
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
export function formatReport(found, platform, stampFile, rerun = `To see it again, delete ${stampFile} and ${missingFile(stampFile)} and start a new session.`) {
  const lines = found.map(({ req, state }) => {
    const head = `- ${req.name} — ${req.purpose}.`;
    if (state === 'unchecked') {
      const how = req.kind === 'az-ext' ? '`az extension show` did not answer' : req.unchecked ?? 'needs a working `claude plugin list`';
      return `${head} Could not check: ${how}.`;
    }
    if (state === 'disabled') return `${head} ${req.disabledNote ?? `Installed but disabled. Enable: ${req.enable}`}`;
    return `${head} Install: ${req.install[platform] ?? req.install.any ?? req.install.linux}`;
  });
  return [
    'ai-skills: missing tools or plugins (checked once after install or update):',
    ...lines,
    `Shown once per item. ${rerun}`,
  ].join('\n');
}

const missingFile = (stampFile) => join(stampFile, '..', 'deps-missing.json');
const TIMEOUT = Number(process.env.DEPS_CHECK_TIMEOUT_MS) || 5000;

/** Run a probe; .cmd/.bat on Windows need a shell. */
function probeRun(file, args, opts) {
  const shell = process.platform === 'win32' && /\.(cmd|bat)$/i.test(file);
  return spawnSync(shell ? `"${file}"` : file, args, { timeout: TIMEOUT, shell, ...opts });
}

/** true, false, or null when az could not answer (timeout, spawn error, signal). */
export function azDevopsExt(azPath) {
  const r = probeRun(azPath, ['extension', 'show', '--name', 'azure-devops'], { stdio: 'ignore' });
  if (r.error || r.signal || r.status === null) return null;
  return r.status === 0;
}

/** Parse `claude plugin list --json` into name → enabled, or null when it can't be read. */
function readPlugins(claudePath) {
  if (!claudePath) return null;
  const r = probeRun(claudePath, ['plugin', 'list', '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  if (r.error || r.status !== 0) return null;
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
  // A ship runner, ship-queue or ship-backlog child: its context is headless, so the one-time report would be lost there.
  if (!data || !root || process.env.SHIP_RUNNER || process.env.SHIP_QUEUE_PARENT || process.env.SHIP_UNATTENDED) return;
  const where = (cmd) => onPath(cmd, pathValue, process.platform);
  const found = findMissing({
    has: (cmd) => where(cmd) !== null,
    azDevopsExt: () => azDevopsExt(where('az')),
    plugins: () => readPlugins(where('claude')),
  });
  const stampFile = join(data, 'deps-checked');
  // Report only what was not already missing at the last check, so an unused tool
  // (az for a GitHub-only user) is not reported again on every update.
  let before = [];
  try { before = JSON.parse(readFileSync(missingFile(stampFile), 'utf8')); } catch { /* first check */ }
  const fresh = found.filter((f) => !before.includes(f.req.id));
  if (fresh.length) {
    const text = formatReport(fresh, process.platform, stampFile);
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
    writeFileSync(missingFile(stampFile), JSON.stringify(found.map((f) => f.req.id)));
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
