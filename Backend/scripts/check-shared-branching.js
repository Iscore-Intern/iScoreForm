/**
 * Fails if the two mirrored copies of the branching module have drifted.
 *
 * Backend/src/shared/branching.js and Frontend/src/shared/branching.js hold the
 * same logic because neither bundle can import from the other: the backend
 * Docker build context is ./Backend, and the frontend is a separate package.
 * A silent drift between them would mean the form hides a question the server
 * still demands an answer for, so it is worth a check that shouts.
 *
 *   node scripts/check-shared-branching.js
 *
 * Runs on a dev machine or CI, where both directories exist — not inside the
 * backend image, which only ever contains its own copy.
 *
 * @module scripts/check-shared-branching
 */

import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');

const COPIES = [
  path.join(repoRoot, 'Backend', 'src', 'shared', 'branching.js'),
  path.join(repoRoot, 'Frontend', 'src', 'shared', 'branching.js'),
];

const digests = COPIES.map((file) => {
  if (!fs.existsSync(file)) {
    console.error(`missing: ${path.relative(repoRoot, file)}`);
    process.exit(1);
  }
  return { file, hash: createHash('sha256').update(fs.readFileSync(file)).digest('hex') };
});

const [first, ...rest] = digests;
const drifted = rest.filter((copy) => copy.hash !== first.hash);

if (drifted.length > 0) {
  console.error('The mirrored branching modules have drifted:');
  for (const copy of digests) {
    console.error(`  ${copy.hash.slice(0, 12)}  ${path.relative(repoRoot, copy.file)}`);
  }
  console.error('');
  console.error('Copy whichever is correct over the other, then re-run.');
  process.exit(1);
}

console.log(`branching module in sync (${first.hash.slice(0, 12)}) across ${COPIES.length} copies`);
