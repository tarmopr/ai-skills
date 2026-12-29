// What the backlog-*.test.mjs files share. Every test has a scratch HOME, a scratch checkout with a bare
// `origin` and a fake `claude` (fake-claude.mjs): no GIT_* or SHIP_* variable, no real config, no network.
// The tests are in several files because `node --test` runs files side by side, and the tests of one file one by one.
import { after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { groupAlive, readLock, readState } from '../../ship-plan/scripts/runner-lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
export const CLI = join(HERE, 'backlog.mjs');
export const CHECK = join(HERE, '..', '..', 'handoff', 'scripts', 'check.mjs');
const made = [];
export const scratch = (p) => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), `backlog-${p}-`)));
  made.push(dir);
  return dir;
};
after(() => made.forEach((d) => rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })));

export const BIN = scratch('bin');
writeFileSync(join(BIN, 'gh'), '#!/bin/sh\nexit 1\n');
chmodSync(join(BIN, 'gh'), 0o755);
// The fake `claude`: call n (counted in CALLS) takes the n-th entry of MODES (the last one again
// after that) as its FAKE_CLAUDE_* variables, runs the module CHILD_DOES names, and logs to CALLS/<n>.json.
const CLAUDE = join(BIN, 'claude.mjs');
writeFileSync(CLAUDE, `#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
let n = 1;
for (;; n++) try { writeFileSync(process.env.CALLS + '/' + n + '.claim', String(process.pid), { flag: 'wx' }); break; } catch (e) { if (e.code !== 'EEXIST') throw e; }
const modes = JSON.parse(process.env.MODES);
Object.assign(process.env, modes[Math.min(n, modes.length) - 1], { FAKE_CLAUDE_LOG: process.env.CALLS + '/' + n + '.json' });
if (process.env.CHILD_DOES) await import(process.env.CHILD_DOES);
await import(${JSON.stringify(new URL('../../ship-plan/scripts/fake-claude.mjs', import.meta.url).href)});
`);
chmodSync(CLAUDE, 0o755);
export const ENV = {
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GIT|SHIP|FAKE)_/.test(k))),
  GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', PATH: `${BIN}:${process.env.PATH}`,
  CLAUDE_BIN: CLAUDE, SHIP_BACKLOG_MINUTE_MS: '5',
};

export const GIT_ID = ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null'];
export function git(cwd, ...args) {
  const r = spawnSync('git', [...GIT_ID, ...args], { cwd, encoding: 'utf8', env: ENV });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}
export const put = (file, text) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Array.isArray(text) ? `${text.join('\n')}\n` : text);
  return file;
};
export const CONFIG = ['## Repo', '- Host: github', '- Tracker: linear', '- Base branch: main'];
export const DONE = { FAKE_CLAUDE: 'ok:UNATTENDED: done merged' };
export const says = (line) => ({ FAKE_CLAUDE: `ok:UNATTENDED: ${line}` });

// A checkout with one pushed commit on main, and what a test does with it.
export function setup(t, { config = [], base = CONFIG, ignore = null } = {}) {
  const top = scratch('t');
  const [origin, main, home, files] = ['origin.git', 'repo', 'home', 'files'].map((d) => join(top, d));
  for (const d of [home, files]) mkdirSync(d);
  git(top, 'init', '-q', '--bare', '-b', 'main', origin);
  git(top, 'init', '-q', '-b', 'main', main);
  put(join(main, '.claude', 'ship-plan.md'), [...base, ...config]);
  put(join(main, 'README.md'), 'x\n');
  if (ignore) put(join(main, '.gitignore'), ignore);
  git(main, 'add', '.');
  git(main, 'commit', '-q', '-m', 'init');
  git(main, 'remote', 'add', 'origin', origin);
  git(main, 'push', '-q', 'origin', 'main');
  const dir = join(main, '.superpowers', 'ship-backlog');
  let n = 0;
  const transcripts = () => (existsSync(dir) ? readdirSync(dir) : []).filter((f) => f.endsWith('.jsonl') && statSync(join(dir, f)).size);
  // whatever a failed test left running: the fake children that are still there, by the pid each one wrote
  t.after(() => {
    for (const d of readdirSync(files).filter((f) => f.startsWith('calls-'))) {
      for (const f of readdirSync(join(files, d)).filter((x) => x.endsWith('.claim'))) {
        const pid = Number(readFileSync(join(files, d, f), 'utf8'));
        if (pid && spawnSync('ps', ['-o', 'command=', '-p', String(pid)], { encoding: 'utf8' }).stdout.includes(CLAUDE)) killGroup(pid);
      }
    }
  });
  const w = {
    main, home, dir, origin,
    file: (text) => put(join(files, `f${++n}`), typeof text === 'string' ? text : JSON.stringify(text)),
    env: (modes = [DONE], extra = {}) => {
      const calls = join(files, `calls-${++n}`);
      mkdirSync(calls);
      w.children = () => readdirSync(calls).filter((f) => f.endsWith('.json')).map((f) => Number(f.slice(0, -5))).sort((a, b) => a - b)
        .map((i) => JSON.parse(readFileSync(join(calls, `${i}.json`), 'utf8')));
      return { ...ENV, HOME: home, USERPROFILE: home, CALLS: calls, MODES: JSON.stringify(modes), ...extra };
    },
    // one call to its end: { code, out (the one JSON object), err }
    cli: (args, { modes, env, cwd = main } = {}) => {
      const r = spawnSync(process.execPath, [CLI, ...args], { cwd, env: w.env(modes, env), encoding: 'utf8', timeout: 60000 });
      assert.notEqual(r.stdout, '', `no output: ${r.stderr}`);
      return { code: r.status, out: JSON.parse(r.stdout), err: r.stderr };
    },
    start: (area = {}, ...flags) => {
      const r = w.cli(['start', w.file(area), ...flags]);
      assert.equal(r.code, 0, JSON.stringify(r.out));
      w.loop = r.out.loop;
      return r.out;
    },
    // a command of the loop that must end with exit 0
    ok: (args, opts) => {
      const r = w.cli([...args, '--loop', w.loop], opts);
      assert.equal(r.code, 0, JSON.stringify(r.out) + r.err);
      return r.out;
    },
    // the state's question 1 of the issue with these answers, each [id, text, time]; none: no question
    answered: (key, ...given) => w.ok(['note', key, w.file({ questions: given.length ? [question(...given)] : null })]),
    // one run with these answers, to its end; the session then clears the questions
    runWith: (key, given, opts, args = []) => {
      const { answersRejected: before = [] } = w.answered(key, ...given); // the first command to look tells it
      const out = w.ok(['run', key, ...args], opts);
      out.answersRejected?.unshift(...before);
      const { children } = w;
      w.answered(key);
      return Object.assign(out, { said: (w.children = children)()[0]?.stdin });
    },
    // a command left running; its script, its children and theirs are ended with the test
    bg: (args, opts = {}) => {
      const p = spawn(process.execPath, [CLI, ...args, '--loop', w.loop], { cwd: main, env: w.env(opts.modes, opts.env), stdio: ['ignore', 'pipe', 'pipe'] });
      p.text = '';
      p.before = transcripts().length;
      p.stdout.on('data', (d) => { p.text += d; });
      p.done = new Promise((r) => p.on('close', (code, signal) => r({ code, signal })));
      t.after(async () => {
        const child = readLock(dir)?.child;
        p.kill('SIGKILL');
        if (child) killGroup(child);
        await p.done;
      });
      return p;
    },
    // the child of a command left running, once it hangs: its first line is out (before that, it would
    // end by itself when the script that reads it is killed)
    childPid: (p) => eventually(() => readLock(dir)?.runner === p.pid
      && transcripts().length > p.before && readLock(dir)?.child, 'a hanging child in the lock'),
    state: () => readState(dir),
    wt: (key) => join(main, '.claude', 'worktrees', key),
  };
  return w;
}
export const killGroup = (pid) => { try { process.kill(-pid, 'SIGKILL'); } catch { /* gone */ } };
export async function eventually(fn, what, ms = 20000) {
  for (const t0 = Date.now(); Date.now() - t0 < ms;) {
    const v = fn();
    if (v) return v;
    await new Promise((r) => setTimeout(r, 20));
  }
  assert.fail(`not in ${ms} ms: ${what}`);
}

export const planLedger = (key) => `.superpowers/ship-plan/feat-${key}/ledger.md`;
export const issueLedger = (key) => `.superpowers/ship-issue/${key}/ledger.md`;
export const planFirst = (key, phase) => `Phase: ${phase} | Plan: docs/plan.md | Issue: ${key} | PR: #4`;
export const issueFirst = (key) => `Phase: I6 | Issue: ${key} | Branch: feat/${key} | Plan: docs/plan.md | ship-plan ledger: ${planLedger(key)}`;
export const ops = (o) => ({ FAKE_CLAUDE_LEDGER_APPEND: JSON.stringify(o) });
// a child that leaves both ledgers, the plan's at `phase` with these lines
export const ledgers = (key, phase, append = []) => ops([{ file: issueLedger(key), firstLine: issueFirst(key) }, { file: planLedger(key), firstLine: planFirst(key, phase), append }]);
export const Q = 'Asked: which db? — pending';
export const NOW = '2026-12-01T10:00:00Z';
export const question = (...given) => ({ n: 1, text: 'which db?', for: 'child', command: null, answers: given.map(([id, text, time = NOW]) => ({ id, time, text })) });
// a comment's block in the prompt: the question it answers, then its text
export const ASKED = 'Question 1:\n? which db?\n';
export const answersText = (id, text) => `Comment ${id}, read ${NOW}:\n${ASKED}> ${text}\n`;

// a run whose script and child both end without a word, as in a power cut
export async function killed(t, w, args, mode = {}) {
  const p = w.bg(['run', ...args], { modes: [{ FAKE_CLAUDE: 'hang', ...mode }] });
  const child = await w.childPid(p);
  p.kill('SIGKILL');
  killGroup(child);
  await p.done;
  await eventually(() => !groupAlive(child), 'the child gone');
}
