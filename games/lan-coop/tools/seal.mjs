// LOCKED. FOR JOHN ONLY: run `npm run seal` after YOU deliberately change a locked file
// (for example, tuning a number in src/shared/constants.js). Coding agents must never run this.
import { writeFileSync } from 'node:fs';
import { abs, MANIFEST, lockedFiles, fingerprint } from './lib.mjs';

if (!process.argv.includes('--john')) {
  console.error('This command is for John. Run: npm run seal -- --john');
  process.exit(1);
}
const lines = lockedFiles().map((file) => `${fingerprint(file)}  ${file}`);
writeFileSync(abs(MANIFEST), `${lines.join('\n')}\n`);
console.log(`Sealed ${lines.length} files.`);
