// Proves the unit tests can fail: plants one bug at a time in a temp copy and expects `node --test` to go red.
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tracked = execFileSync('git', ['ls-files', '-z', '--cached'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);

const BUGS = [
  { name: 'Hanafi Asr becomes Shafi', file: 'js/times.js', from: 'adhan.Madhab.Hanafi', to: 'adhan.Madhab.Shafi' },
  { name: 'storage key renamed', file: 'js/store.js', from: "'falah_v1'", to: "'falah_v2'" },
  { name: 'production check removed', file: 'js/auth.js', from: /^.*const isProd=.*$/m, to: 'const isProd=()=>false;' },
];

const copy = (tmp) => {
  for (const p of tracked) {
    mkdirSync(dirname(join(tmp, p)), { recursive: true });
    copyFileSync(join(root, p), join(tmp, p));
  }
  symlinkSync(join(root, 'node_modules'), join(tmp, 'node_modules'), 'dir');
};
const runTests = (cwd) => spawnSync(process.execPath, ['--test', 'tests/unit/*.test.mjs'], { cwd, encoding: 'utf8' });

// The clean copy must be green first, otherwise "red after planting" proves nothing.
{
  const tmp = mkdtempSync(join(tmpdir(), 'falah-clean-'));
  try {
    copy(tmp);
    const r = runTests(tmp);
    if (r.status !== 0) {
      console.error('clean copy is red, planted-bug result would be meaningless');
      console.error((r.stdout || '').split('\n').slice(-40).join('\n'));
      process.exit(1);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

const rows = [];
for (const bug of BUGS) {
  const tmp = mkdtempSync(join(tmpdir(), 'falah-planted-'));
  try {
    copy(tmp);
    const f = join(tmp, bug.file);
    const src = readFileSync(f, 'utf8');
    const out = src.replace(bug.from, bug.to);
    if (out === src) throw new Error(`planted bug "${bug.name}" did not change ${bug.file}`);
    writeFileSync(f, out);
    const r = runTests(tmp);
    rows.push({ bug: bug.name, file: bug.file, result: r.status === 0 ? 'STAYED GREEN' : 'caught' });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
console.table(rows);
const missed = rows.filter((r) => r.result !== 'caught');
if (missed.length) { console.error(`FAIL: ${missed.length} planted bug(s) stayed green`); process.exit(1); }
console.log('OK: every planted bug turned the unit tests red');
