// LOCKED. Shared code for the tools.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const abs = (relative) => path.join(root, ...relative.split('/'));
export const MANIFEST = 'test/MANIFEST.sha256';

export function listFiles(relative) {
  const full = abs(relative);
  if (!existsSync(full)) return [];
  if (statSync(full).isFile()) return [relative];
  return readdirSync(full).flatMap((name) => listFiles(`${relative}/${name}`)).sort();
}

export const lockedFiles = () => [
  'AGENTS.md', 'CLAUDE.md', '.claude/settings.json', 'docs/DESIGN.md', 'docs/SPEC.md', 'docs/TEST-GUIDE.md',
  'src/shared/constants.js', ...listFiles('test/locked'), ...listFiles('tools'),
];

/** Line endings are ignored so Windows and Mac give the same result. */
export const fingerprint = (relative) => createHash('sha256').update(readFileSync(abs(relative), 'utf8').replace(/\r\n/g, '\n')).digest('hex');
