// Proves the end-to-end tests can fail: plants one UI bug at a time in a temp copy and expects
// `npx playwright test --project=chromium` to go red. Companion to planted-bug.mjs (unit tests).
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tracked = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);

const BUGS = [
  { name: 'console error thrown on boot', file: 'js/boot.js', edit: (s) => s + "\nthrow new Error('x');\n" },
  {
    name: 'I prayed Save no longer records the prayer (no toast)',
    file: 'js/app.js',
    from: "if(lab.indexOf('Save')===0){const p=PS;closeSheet();setTimeout(()=>markPrayed(p.k,{how:p.how,rak:p.sel}),240);return}",
    to: "if(lab.indexOf('Save')===0){const p=PS;closeSheet();return}",
  },
];

const rows = [];
for (const bug of BUGS) {
  const tmp = mkdtempSync(join(tmpdir(), 'falah-planted-ui-'));
  try {
    for (const p of tracked) {
      mkdirSync(dirname(join(tmp, p)), { recursive: true });
      copyFileSync(join(root, p), join(tmp, p));
    }
    symlinkSync(join(root, 'node_modules'), join(tmp, 'node_modules'), 'dir');
    const f = join(tmp, bug.file);
    const src = readFileSync(f, 'utf8');
    const out = bug.edit ? bug.edit(src) : src.replace(bug.from, bug.to);
    if (out === src) throw new Error(`planted bug "${bug.name}" did not change ${bug.file}`);
    writeFileSync(f, out);
    const r = spawnSync('npx', ['playwright', 'test', '--project=chromium', '--reporter=line'], { cwd: tmp, encoding: 'utf8', timeout: 600000 });
    rows.push({ bug: bug.name, file: bug.file, result: r.status === 0 ? 'STAYED GREEN' : 'caught' });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
console.table(rows);
const missed = rows.filter((r) => r.result !== 'caught');
if (missed.length) {
  console.error(`FAIL: ${missed.length} planted UI bug(s) did not turn the e2e tests red.`);
  process.exit(1);
}
console.log('OK: every planted UI bug was caught by the e2e tests.');
