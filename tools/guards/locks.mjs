// guard-locks: sw.js must match locks/sw.lock (hash of sw.js without the VERSION line).
// S-9: locks/copy/ (every visible string) and locks/religious.lock.json (every religious string, by sha256) are required and checked.
// This guard never rewrites anything. Failure messages name the id and show a short diff.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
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

  // Religious lock: required; every locked string must still exist byte for byte with the same sha256.
  const relPath = join(repoRoot, 'locks/religious.lock.json');
  if (!existsSync(relPath)) bad.push('locks/religious.lock.json is missing (religious text lock is required)');
  else {
    const { verify } = await import('../locks/religious-lib.mjs');
    const rel = JSON.parse(readFileSync(relPath, 'utf8'));
    const problems = verify(rel);
    for (const p of problems.slice(0, 20)) bad.push('religious lock: ' + p);
    if (problems.length > 20) bad.push(`religious lock: ...and ${problems.length - 20} more`);
    notes.push(`religious lock: ${rel.items.length} items checked`);
  }
  // Copy lock and the full religious re-extraction: run the two tools in check mode (the copy tool needs Chromium).
  if (!existsSync(join(repoRoot, 'locks/copy'))) bad.push('locks/copy/ is missing (copy lock is required)');
  for (const tool of ['extract-copy', 'extract-religious']) {
    if (tool === 'extract-copy' && !existsSync(join(repoRoot, 'locks/copy'))) continue;
    const r = spawnSync('node', [join(repoRoot, `tools/locks/${tool}.mjs`)], { cwd: repoRoot, encoding: 'utf8', maxBuffer: 1 << 26 });
    if (r.status !== 0) bad.push(`${tool} failed (exit ${r.status}):\n${(r.stderr + r.stdout).trim().split('\n').slice(0, 14).map((l) => '      ' + l).join('\n')}`);
  }
  finish('locks', bad, notes.join('\n') || undefined);
}
