// Tests for the pr-review-toolkit reader. Run: node --test opencode/*.test.mjs
// Isolated: every test builds its own fake Claude config dir in a scratch directory.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeToolkit } from './test-helpers.mjs';
import { COMMAND_NOTE, claudeDir, commandPrompt, findToolkit, readAgents, readCommands, shortDescription, splitFrontmatter } from './toolkit.js';

const scratch = () => realpathSync(mkdtempSync(join(tmpdir(), 'toolkit-')));

function installed(dir, entries, key = 'pr-review-toolkit@claude-plugins-official') {
  mkdirSync(join(dir, 'plugins'), { recursive: true });
  writeFileSync(join(dir, 'plugins', 'installed_plugins.json'), JSON.stringify({ version: 2, plugins: { [key]: entries } }));
}

const AGENT = '---\nname: code-reviewer\ndescription: Use this agent to review code.\nmodel: opus\ncolor: green\n---\n\nYou are a reviewer.\n';

// ---- findToolkit

test('claudeDir: CLAUDE_CONFIG_DIR wins over ~/.claude', () => {
  assert.equal(claudeDir({ CLAUDE_CONFIG_DIR: '/x/y' }), '/x/y');
  assert.match(claudeDir({}), /\.claude$/);
});

test('findToolkit: the user-scope install from installed_plugins.json, then any other scope', () => {
  const dir = scratch();
  const user = writeToolkit(join(dir, 'a'));
  const project = writeToolkit(join(dir, 'b'));
  installed(dir, [{ scope: 'project', installPath: project }, { scope: 'user', installPath: user }]);
  assert.equal(findToolkit(dir), user);
  installed(dir, [{ scope: 'project', installPath: project }, { scope: 'user', installPath: join(dir, 'gone') }]);
  assert.equal(findToolkit(dir), project, 'an install path that is gone is skipped');
});

test('findToolkit: any marketplace, and only this plugin', () => {
  const dir = scratch();
  const root = writeToolkit(join(dir, 'a'));
  installed(dir, [{ scope: 'user', installPath: root }], 'pr-review-toolkit@somewhere-else');
  assert.equal(findToolkit(dir), root);
  installed(dir, [{ scope: 'user', installPath: root }], 'other-plugin@claude-plugins-official');
  assert.equal(findToolkit(dir), null);
});

test('findToolkit: with no record, the newest version in the cache, compared as numbers', () => {
  const dir = scratch();
  const cache = join(dir, 'plugins', 'cache', 'claude-plugins-official', 'pr-review-toolkit');
  writeToolkit(join(cache, '1.9.0'));
  const newest = writeToolkit(join(cache, '1.10.0'));
  assert.equal(findToolkit(dir), newest);
});

test('findToolkit: nothing installed, an unreadable record, or a record with no files: null', () => {
  const dir = scratch();
  assert.equal(findToolkit(dir), null);
  mkdirSync(join(dir, 'plugins'), { recursive: true });
  writeFileSync(join(dir, 'plugins', 'installed_plugins.json'), 'not json');
  assert.equal(findToolkit(dir), null);
  installed(dir, [{ scope: 'user', installPath: join(dir, 'empty') }]);
  mkdirSync(join(dir, 'empty'));
  assert.equal(findToolkit(dir), null);
});

// ---- frontmatter

test('splitFrontmatter: plain, JSON-quoted, single-quoted, and the body', () => {
  const { fields, body } = splitFrontmatter('---\nname: a\ndescription: "He said \\"hi\\"\\nnext"\nargument-hint: \'[x]\'\n---\nBody\n');
  assert.deepEqual(fields, { name: 'a', description: 'He said "hi"\nnext', 'argument-hint': '[x]' });
  assert.equal(body, 'Body\n');
});

test('splitFrontmatter: block scalars keep their lines (|) or fold them (>), with CRLF too', () => {
  const lit = splitFrontmatter('---\r\ndescription: |\r\n  one\r\n\r\n  two\r\nmodel: opus\r\n---\r\nB');
  assert.equal(lit.fields.description, 'one\n\ntwo');
  assert.equal(lit.fields.model, 'opus');
  assert.equal(splitFrontmatter('---\ndescription: >\n  one\n  two\n---\nB').fields.description, 'one two');
  assert.deepEqual(splitFrontmatter('no frontmatter'), { fields: {}, body: 'no frontmatter' });
});

test('shortDescription: stops before the examples, one line, capped at a word', () => {
  assert.equal(shortDescription('Use when x.\n\nExamples:\n\n<example>a</example>'), 'Use when x.');
  assert.equal(shortDescription('Use when x. <example>a</example>'), 'Use when x.');
  const long = shortDescription(`${'word '.repeat(200)}`);
  assert.ok(long.length <= 301 && long.endsWith('…') && !/ …$/.test(long), long.length);
  assert.equal(shortDescription(undefined), '');
});

// ---- agents and commands

test('readAgents: ids with the prefix, the prompt is the body, model and color are dropped', () => {
  const root = writeToolkit(scratch(), { agents: { 'code-reviewer': AGENT, 'by-filename': '---\ndescription: d\n---\nPrompt' } });
  const agents = readAgents(root);
  assert.deepEqual(agents.map((a) => a.id), ['pr-review-toolkit:by-filename', 'pr-review-toolkit:code-reviewer']);
  const reviewer = agents.find((a) => a.id.endsWith('code-reviewer'));
  assert.deepEqual(Object.keys(reviewer).sort(), ['description', 'id', 'system']);
  assert.equal(reviewer.system, 'You are a reviewer.');
  assert.equal(reviewer.description, 'Use this agent to review code.');
});

test('readAgents: a file with no prompt is skipped and reported; the rest still load', () => {
  const root = writeToolkit(scratch(), { agents: { good: AGENT, empty: '---\nname: empty\n---\n\n' } });
  const errors = [];
  assert.deepEqual(readAgents(root, (m) => errors.push(m)).map((a) => a.id), ['pr-review-toolkit:code-reviewer']);
  assert.match(errors.join(), /agent empty\.md: empty prompt/);
});

test('readCommands + commandPrompt: arguments replace $ARGUMENTS literally, after the OpenCode note', () => {
  const root = writeToolkit(scratch(), { commands: { 'review-pr': '---\ndescription: "Comprehensive PR review"\nallowed-tools: ["Task"]\n---\n# Review\nAspects: "$ARGUMENTS"\n' } });
  const [command] = readCommands(root);
  assert.equal(command.name, 'pr-review-toolkit:review-pr');
  assert.equal(command.description, 'Comprehensive PR review');
  assert.equal(commandPrompt(command, 'tests errors'), `${COMMAND_NOTE}\n\n# Review\nAspects: "tests errors"`);
  assert.match(commandPrompt(command, "a $& b $' c"), /Aspects: "a \$& b \$' c"/, 'no replacement-pattern surprises');
  assert.match(commandPrompt(command, undefined), /Aspects: ""/);
});

test('a missing agents or commands directory reads as none', () => {
  const root = scratch();
  assert.deepEqual(readAgents(root), []);
  assert.deepEqual(readCommands(root), []);
});
