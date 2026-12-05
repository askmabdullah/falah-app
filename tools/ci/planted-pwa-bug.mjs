// Proves the PWA gates can fail: plants one bug at a time in a temp copy and expects
// `npx playwright test --project=pwa` to go red. Companion to planted-bug.mjs and planted-ui-bug.mjs.
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, symlinkSync, rmSync, unlinkSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tracked = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);

const BUGS = [
  { name: 'a file removed from the SW SHELL list', file: 'sw.js', from: "'js/times.js', ", to: '' },
  { name: 'a manifest icon file deleted', remove: 'icons/icon-512.png' },
  { name: 'console.error added in boot.js', file: 'js/boot.js', edit: (s) => s + "\nconsole.error('x');\n" },
];

const rows = [];
for (const bug of BUGS) {
  const tmp = mkdtempSync(join(tmpdir(), 'falah-planted-pwa-'));
  try {
    for (const p of tracked) {
      mkdirSync(dirname(join(tmp, p)), { recursive: true });
      copyFileSync(join(root, p), join(tmp, p));
    }
    symlinkSync(join(root, 'node_modules'), join(tmp, 'node_modules'), 'dir');
    if (bug.remove) {
      unlinkSync(join(tmp, bug.remove));
    } else {
      const f = join(tmp, bug.file);
      const src = readFileSync(f, 'utf8');
      const out = bug.edit ? bug.edit(src) : src.replace(bug.from, bug.to);
      if (out === src) throw new Error(`planted bug "${bug.name}" did not change ${bug.file}`);
      writeFileSync(f, out);
    }
    const r = spawnSync('npx', ['playwright', 'test', '--project=pwa', '--reporter=line'], { cwd: tmp, encoding: 'utf8', timeout: 900000 });
    rows.push({ bug: bug.name, result: r.status === 0 ? 'STAYED GREEN' : 'caught' });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
console.table(rows);
const missed = rows.filter((r) => r.result !== 'caught');
if (missed.length) {
  console.error(`FAIL: ${missed.length} planted PWA bug(s) did not turn the pwa project red.`);
  process.exit(1);
}
console.log('OK: every planted PWA bug was caught by the pwa project.');
