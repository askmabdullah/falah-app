// guard-files: simulate what Vercel serves and compare with the deploy set.
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { git, gitLines, gitTracked, listDeploySet, repoRoot, finish } from './lib.mjs';

const bad = [];
const tracked = gitTracked();

// 1. handoff material (folders falah-handoff*, root HANDOFF.md, PROMPT.md, prototype/, screens/) must never be tracked.
for (const p of tracked) {
  const segs = p.split('/');
  const anywhere = segs.some((s) => ['falah-handoff', 'falah-handoff-ref'].includes(s.toLowerCase()));
  // Root level only: _old/HANDOFF.md (old v1.1 note) and root HANDOFF-BUILD.md are fine.
  const root = ['handoff.md', 'prompt.md'].includes(segs[0].toLowerCase()) && segs.length === 1
    || (segs.length > 1 && ['prototype', 'screens'].includes(segs[0].toLowerCase()));
  if (anywhere || root) bad.push(`tracked handoff file: ${p}`);
}

// 2. .vercelignore must start with /*
const ignoreText = readFileSync(join(repoRoot, '.vercelignore'), 'utf8');
const first = ignoreText.split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('#'));
if (first !== '/*') bad.push(`.vercelignore first non-comment line is "${first}", must be "/*"`);

// 3. simulate the deploy.
const tmp = mkdtempSync(join(tmpdir(), 'falah-files-'));
try {
  for (const p of tracked) {
    mkdirSync(dirname(join(tmp, p)), { recursive: true });
    copyFileSync(join(repoRoot, p), join(tmp, p));
  }
  git(['init', '-q'], { cwd: tmp });
  writeFileSync(join(tmp, '.gitignore'), ignoreText);
  const served = gitLines(['ls-files', '--others', '--exclude-standard'], { cwd: tmp }).filter((f) => f !== '.gitignore').sort(); // .gitignore is our simulation file
  const deploy = new Set(listDeploySet());
  const servedSet = new Set(served);
  const extra = served.filter((f) => !deploy.has(f));
  const missing = [...deploy].filter((f) => !servedSet.has(f));
  if (extra.length) bad.push(`served but not in the deploy set (${extra.length}):\n      ` + extra.join('\n      '));
  if (missing.length) bad.push(`in the deploy set but not served (${missing.length}):\n      ` + missing.join('\n      '));
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
finish('files', bad);
