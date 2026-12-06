// Shared by the OpenCode tests (not itself a test file).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function writeToolkit(root, { agents = {}, commands = {} } = {}) {
  mkdirSync(join(root, 'agents'), { recursive: true });
  mkdirSync(join(root, 'commands'), { recursive: true });
  for (const [name, text] of Object.entries(agents)) writeFileSync(join(root, 'agents', `${name}.md`), text);
  for (const [name, text] of Object.entries(commands)) writeFileSync(join(root, 'commands', `${name}.md`), text);
  return root;
}
