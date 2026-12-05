// guard-locks: sw.js must match locks/sw.lock (hash of sw.js without the VERSION line).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readText, repoRoot, finish } from './lib.mjs';

export function swHash() {
  const text = readText('sw.js').split('\n').filter((l) => !/^var VERSION = '[^']*';$/.test(l)).join('\n');
  return createHash('sha256').update(text).digest('hex');
}

if (process.argv[1] && process.argv[1].endsWith('locks.mjs')) {
  const bad = []; const notes = [];
  const lock = join(repoRoot, 'locks/sw.lock');
  if (!existsSync(lock)) bad.push('locks/sw.lock is missing');
  else if (readFileSync(lock, 'utf8').trim() !== swHash()) bad.push('sw.js changed outside the VERSION line: it does not match locks/sw.lock (service worker is locked)');
  // TODO(S-9): add the copy lock and religious lock checks here.
  if (existsSync(join(repoRoot, 'locks/copy'))) notes.push('NOTE locks/copy exists: checked by S-9');
  if (existsSync(join(repoRoot, 'locks/religious.lock.json'))) notes.push('NOTE locks/religious.lock.json exists: checked by S-9');
  finish('locks', bad, notes.join('\n') || undefined);
}
