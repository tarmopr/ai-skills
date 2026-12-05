#!/usr/bin/env node
// Tags and releases each plugin's current version, for each plugin the marketplace lists. Run by
// .github/workflows/release.yml on every push to main; docs/releases.md has the scheme.
// Tag: <plugin name>-v<version>, on the commit that is HEAD. Release notes: the version's
// `## <version>` section of the plugin's CHANGELOG.md. A version that already has a release is skipped,
// so a rerun, or a push that did not bump, does nothing.
// Usage: node scripts/release-tags.mjs [--dry-run]   (from anywhere in the repo; needs gh signed in)
// Exit: 0 done or nothing to do, 1 a version has no changelog section or a gh call failed,
// 2 could not read the marketplace or a plugin.json.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

// The lines under `## <version>`, up to the next `## ` heading, trimmed; null when there is no such section.
export function section(text, version) {
  const lines = text.split('\n');
  const head = new RegExp(`^## ${version.replace(/\./g, '\\.')}(?:[ \\t]|$)`);
  const start = lines.findIndex((l) => head.test(l));
  if (start < 0) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => l.startsWith('## '));
  const body = (end < 0 ? rest : rest.slice(0, end)).join('\n').trim();
  return body || null;
}

function main() {
  const dryRun = process.argv.includes('--dry-run');
  const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).stdout.trim();
  const run = (cmd, args, input) => spawnSync(cmd, args, { encoding: 'utf8', cwd: top, input });
  const stop = (code, message) => { process.stderr.write(`${message}\n`); process.exit(code); };
  const read = (file) => { try { return readFileSync(join(top, file), 'utf8'); } catch { return null; } };
  const json = (file) => { try { return JSON.parse(read(file)); } catch { return stop(2, `cannot read ${file} as JSON`); } };

  const plugins = json('.claude-plugin/marketplace.json')?.plugins;
  if (!Array.isArray(plugins)) stop(2, '.claude-plugin/marketplace.json: no plugins list');
  const sha = run('git', ['rev-parse', 'HEAD']).stdout.trim();
  let failed = false;
  for (const p of plugins) {
    const dir = posix.normalize(String(p?.source ?? '')).replace(/\/$/, '');
    const at = (f) => (dir === '.' ? f : `${dir}/${f}`);
    const version = json(at('.claude-plugin/plugin.json'))?.version;
    if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) stop(2, `${at('.claude-plugin/plugin.json')}: not a version: ${JSON.stringify(version)}`);
    const tag = `${p.name}-v${version}`;
    if (run('gh', ['release', 'view', tag, '--json', 'tagName']).status === 0) {
      console.log(`${tag}: released already`);
      continue;
    }
    const notes = section(read(at('CHANGELOG.md')) ?? '', version);
    if (!notes) {
      process.stderr.write(`${at('CHANGELOG.md')}: no "## ${version}" section, so ${tag} is not released\n`);
      failed = true;
      continue;
    }
    if (dryRun) {
      console.log(`${tag}: would release ${sha} with notes:\n${notes}`);
      continue;
    }
    const r = run('gh', ['release', 'create', tag, '--target', sha, '--title', `${p.name} ${version}`,
      '--notes-file', '-', `--latest=${dir === '.'}`], notes);
    if (r.status !== 0) {
      process.stderr.write(`${tag}: gh release create failed: ${r.stderr.trim()}\n`);
      failed = true;
      continue;
    }
    console.log(`${tag}: released ${sha}`);
  }
  if (failed) process.exit(1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
