// The handoff file of a blocked issue, built from git, the state and the first lines of the ledgers,
// so a session that closes loses nothing and the user can go on by hand.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runGit } from '../../ship-plan/scripts/runner-lib.mjs';
import { redact } from '../../ship-plan/scripts/runner-child.mjs';
import { firstLineFields } from '../../ship-plan/scripts/runner-phases.mjs';
import { ensureDir, handoffDir, list, setMeta } from '../../handoff/scripts/lib.mjs';
import { folderName, gitWords, iso, oneLine, Usage } from './backlog-lib.mjs';
import { isWorktree, ledgersOf, worktreePath } from './backlog-work.mjs';

const CHECK = fileURLToPath(new URL('../../handoff/scripts/check.mjs', import.meta.url));

// Text from the state, a ledger, git or the questions file: no secret, no `Push error:` text (it can
// quote a token), and no backtick, since check.mjs reads what stands in backticks as a path or commit.
const safe = (text) => redact(text).replace(/Push error:.*/g, '(a push error: its text is in the ledger)').replaceAll('`', "'");
const line = (text) => safe(oneLine(text ?? ''));
// A frontmatter value; quoted when YAML would read it as something else than this text.
const yaml = (text) => (/: | #|:$|^[\s"'#&*!|>%@[\]{},?-]/.test(text) ? `"${text.replace(/["\\]/g, "'")}"` : text);
// what the session found the result to be, after a look at the PR, the issue and the ledger
const CORRECTED = ['blocked', 'merged-open', 'not-merged'];
const tick = (path) => (path && existsSync(path) ? `\`${path}\`` : path);

const mineOf = (main, key) => list(main).filter((h) => h.meta.ship_backlog === key && h.meta.status === 'pending');

// Mark the issue's pending handoffs consumed, but the one at `except`. Returns their paths.
export function consumeHandoffs(main, key, except = null) {
  const old = mineOf(main, key).filter((h) => h.file !== except);
  for (const h of old) setMeta(h.file, { status: 'consumed', consumed_at: iso() });
  return old.map((h) => h.file);
}

const git = (cwd, ...args) => {
  try {
    return runGit(cwd, args).trimEnd();
  } catch (e) {
    return `(not read: ${gitWords(e)})`;
  }
};

// Write the file, check it, and only then retire the one before it. Returns { handoff, problems }.
export function writeHandoff({ main, key, issue, settings, questionsFile }) {
  let questions;
  try {
    questions = readFileSync(questionsFile, 'utf8').trim();
  } catch (e) {
    throw new Usage(`the questions file cannot be read: ${questionsFile}: ${e.code}`);
  }
  if (!questions) throw new Usage(`${questionsFile} is empty`);

  const path = worktreePath(main, key);
  const there = isWorktree(main, path);
  const at = there ? path : main;
  const branch = git(at, 'branch', '--show-current') || '(detached)';
  const head = git(at, 'rev-parse', 'HEAD');
  const dirty = there ? git(at, 'status', '--porcelain').split('\n').filter(Boolean) : [];
  const ledgers = there ? ledgersOf(main, key).filter((l) => l.kind !== 'verify') : [];
  const fields = Object.assign({}, ...ledgers.map((l) => firstLineFields(l.lines[0])));
  const merged = issue.status === 'merged-open';
  const resume = `${merged ? `/ship-plan ${key}:` : `/ship-issue ${key}`} <your answers>${settings.runnerMode ? ' --session' : ''}`;
  const title = `${key}${issue.title ? ` ${line(issue.title)}` : ''}`;
  const corrected = CORRECTED.includes(issue.status) && issue.result && issue.status !== issue.result;
  const now = iso();
  const text = `---
title: ${yaml(title)}
created: ${now}
repo: ${main}
branch: ${branch}
head: ${head}
status: pending
consumed_at:
resume: ${yaml(resume)}
ship_backlog: ${yaml(key)}
---

# ${title}

## Resume
In ${there ? `the issue's worktree, ${tick(path)}` : `the main checkout, ${tick(main)}`}: \`${resume}\`, with the answers to *Waiting on the user* in place of the last words. The ledgers under *Pointers* carry the work from there.

## Goal
${title}, shipped to a merged PR on a green ${settings.base}.${issue.url ? ` The issue has the authority: ${line(issue.url)}` : ' The issue has the authority.'}

## State
As of ${now}, written by ship-backlog's script:
- Result of its last run: ${line(issue.result ?? issue.status ?? 'not started')}${corrected ? ` (corrected to ${issue.status})` : ''}${issue.reason ? `: ${line(issue.reason)}` : ''}
- Worktree: ${there ? tick(path) : 'none'}, branch ${branch}, HEAD \`${head}\`
- PR: ${line(typeof issue.pr === 'object' && issue.pr ? JSON.stringify(issue.pr) : String(fields.PR ?? issue.pr ?? 'none known'))}
- Uncommitted there: ${dirty.length ? '' : 'nothing'}
${dirty.slice(0, 20).map((l) => `  - ${line(l)}\n`).join('')}${dirty.length > 20 ? `  - and ${dirty.length - 20} more\n` : ''}${ledgers.map((l) => `- ${l.kind === 'plan' ? 'ship-plan' : 'ship-issue'}'s ledger begins: ${line(l.lines[0])}\n`).join('')}
## Done
What the ledgers' lines say.

## Next step
Answer what stands under *Waiting on the user*, then run the resume line.

## Decisions
In the ledgers (their Ruling and Asked lines), nowhere else.

## Watch out
- ship-backlog may still wait for an answer in the issue's comments. Once a ledger changes by hand, it leaves the issue alone. Never let both work on it at once.
- Never remove the worktree while it holds uncommitted work.

## Waiting on the user
${safe(questions)}

## Pointers
${[...ledgers.map((l) => l.file), issue.report].filter(Boolean).map((f) => `- ${tick(line(f))}\n`).join('') || '- No ledger yet.\n'}${fields.Spec ? `- Spec: ${line(fields.Spec)}\n` : ''}${fields.Plan ? `- Plan: ${line(fields.Plan)}\n` : ''}`;

  const dir = ensureDir(handoffDir(main));
  const stamp = now.slice(0, 16).replace(/[-:T]/g, '').replace(/^(\d{8})/, '$1-');
  let file;
  for (let n = 1; ; n++) {
    file = join(dir, `${stamp}-${folderName(key)}${n > 1 ? `-${n}` : ''}.md`);
    try {
      writeFileSync(file, text, { flag: 'wx' });
      break;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    }
  }
  try {
    execFileSync(process.execPath, [CHECK, file], { cwd: main, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    return { handoff: file, problems: String(e.stdout || e.stderr || e.message).trim().split('\n').slice(1).map((l) => oneLine(l.replace(/^\s*-\s*/, ''))) };
  }
  return { handoff: file, consumed: consumeHandoffs(main, key, file) };
}
