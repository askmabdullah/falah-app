// Proves the end-to-end tests can fail: plants one UI bug at a time in a temp copy and expects
// `npx playwright test --project=chromium` to go red. Companion to planted-bug.mjs (unit tests).
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tracked = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);

// `spec`: the failing test must be in this spec file and match `title` (null = any spec).
const BUGS = [
  { name: 'console error thrown on boot', spec: null, title: null, file: 'js/boot.js', edit: (s) => s + "\nthrow new Error('x');\n" },
  {
    name: 'I prayed Save no longer records the prayer (no toast)',
    spec: 'today.spec.mjs',
    title: /I prayed/,
    file: 'js/app.js',
    from: "if(lab.indexOf('Save')===0){const p=PS;closeSheet();setTimeout(()=>markPrayed(p.k,{how:p.how,rak:p.sel}),240);return}",
    to: "if(lab.indexOf('Save')===0){const p=PS;closeSheet();return}",
  },
];

const PORT = process.env.PW_PORT || '5298';

/** Copy the repo to a temp folder, apply an optional edit, run the chromium suite there and judge the result. */
function runCopy(bug) {
  const tmp = mkdtempSync(join(tmpdir(), 'falah-planted-ui-'));
  try {
    for (const p of tracked) {
      mkdirSync(dirname(join(tmp, p)), { recursive: true });
      copyFileSync(join(root, p), join(tmp, p));
    }
    symlinkSync(join(root, 'node_modules'), join(tmp, 'node_modules'), 'dir');
    if (bug) {
      const f = join(tmp, bug.file);
      const src = readFileSync(f, 'utf8');
      const out = bug.edit ? bug.edit(src) : src.replace(bug.from, bug.to);
      if (out === src) throw new Error(`planted bug "${bug.name}" did not change ${bug.file}`);
      writeFileSync(f, out);
    }
    const r = spawnSync('npx', ['playwright', 'test', '--project=chromium', '--reporter=json'], {
      cwd: tmp, encoding: 'utf8', timeout: 900000, maxBuffer: 1 << 28, env: { ...process.env, PW_PORT: PORT },
    });
    let report = null;
    try { report = JSON.parse(r.stdout); } catch { /* not JSON: a setup problem */ }
    return { status: r.status, report, stderr: r.stderr || '' };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** Every test in the report as { file, title, ok, failed }. */
function tests(report) {
  const out = [];
  const walk = (suite, file) => {
    for (const sp of suite.specs || []) {
      for (const t of sp.tests || []) {
        const results = t.results || [];
        out.push({ file: sp.file || file, title: sp.title, failed: t.status === 'unexpected' || results.some((x) => x.status === 'failed'), timedOut: results.some((x) => x.status === 'timedOut') });
      }
    }
    for (const s of suite.suites || []) walk(s, s.file || file);
  };
  for (const s of report.suites || []) walk(s, s.file);
  return out;
}

// 1. The unchanged copy must be green, else "red" below would prove nothing.
const clean = runCopy(null);
if (clean.status !== 0) {
  console.error('clean copy is red');
  console.error(clean.stderr.slice(-2000));
  process.exit(1);
}

const rows = [];
for (const bug of BUGS) {
  const r = runCopy(bug);
  let result = 'caught';
  if (r.status !== 1) result = `NOT CAUGHT: exit ${r.status} (need 1 from failing tests)`;
  else if (!r.report) result = 'NOT CAUGHT: no test report (setup error)';
  else if ((r.report.errors || []).length) result = `NOT CAUGHT: setup error: ${r.report.errors[0].message?.split('\n')[0]}`;
  else {
    const failed = tests(r.report).filter((t) => t.failed && !t.timedOut);
    const hit = failed.filter((t) => !bug.spec || (t.file.endsWith(bug.spec) && bug.title.test(t.title)));
    if (!failed.length) result = 'NOT CAUGHT: no real test failure';
    else if (!hit.length) result = `NOT CAUGHT: wrong test failed (${failed.map((t) => t.file + ' > ' + t.title).join('; ')})`;
    else result += ` by ${hit[0].file} > ${hit[0].title}`;
  }
  rows.push({ bug: bug.name, file: bug.file, result });
}
console.table(rows);
const missed = rows.filter((r) => !r.result.startsWith('caught'));
if (missed.length) {
  console.error(`FAIL: ${missed.length} planted UI bug(s) did not turn the e2e tests red.`);
  process.exit(1);
}
console.log('OK: every planted UI bug was caught by the e2e tests.');
