// Plants one bug at a time in a temp copy of the repo and checks that the right guard exits 1.
// Never touches the real tree. Usage: node tools/guards/selftest.mjs
import { mkdtempSync, writeFileSync, readFileSync, rmSync, mkdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { repoRoot, git, gitLines } from './lib.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'falah-selftest-'));
const sh = (args, env = {}) => spawnSync('git', args, { cwd: tmp, encoding: 'utf8', env: { ...process.env, ...env } });
const files = gitLines(['ls-files', '--cached', '--others', '--exclude-standard']);
for (const f of files) { mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(repoRoot, f), join(tmp, f)); }
sh(['init', '-q', '-b', 'main']);
sh(['config', 'user.name', 'askmabdullah']); sh(['config', 'user.email', 'askmabdullah@users.noreply.github.com']);
sh(['add', '-A']); sh(['commit', '-q', '-m', 'base']);
const BASE = sh(['rev-parse', 'HEAD']).stdout.trim();

const read = (f) => readFileSync(join(tmp, f), 'utf8');
const write = (f, s) => { mkdirSync(dirname(join(tmp, f)), { recursive: true }); writeFileSync(join(tmp, f), s); sh(['add', f]); }; // staged, so guards that read git see it
const edit = (f, fn) => write(f, fn(read(f)));
const run = (guard, env = {}) => spawnSync('node', [join(tmp, 'tools/guards', guard + '.mjs')], { cwd: tmp, encoding: 'utf8', env: { ...process.env, BASE_SHA: '', BASE_REF: '', HEAD_REF: '', PR_TITLE: '', ...env } }).status;
const stampAll = (v) => { // what a version PR does
  edit('sw.js', (s) => s.replace(/^var VERSION = '[^']*';$/m, `var VERSION = '${v}';`));
  edit('index.html', (s) => s.replace(/\?v=[^"']+/g, '?v=' + v));
  edit('js/app.js', (s) => s.replace(/css\/app\.css\?v=[^"']+/, 'css/app.css?v=' + v));
};
const commit = (msg) => { sh(['add', '-A']); sh(['commit', '-q', '-m', msg]); };

// [label, guard, expected exit, mutate(), env]
const cases = [
  ['clean tree', 'strings', 0, () => {}], ['clean tree', 'locks', 0, () => {}], ['clean tree', 'version', 0, () => {}],
  ['clean tree', 'tests', 0, () => {}], ['clean tree', 'globals', 0, () => {}], ['clean tree', 'secrets', 0, () => {}],
  ['clean tree (EXPECTED to fail today: old blocklist .vercelignore)', 'files', 1, () => {}],
  ['em dash in index.html', 'strings', 1, () => edit('index.html', (s) => s.replace('<body', '<!-- a — b --><body'))],
  ['"Sample data" in js/app.js', 'strings', 1, () => edit('js/app.js', (s) => s + '\n// Sample data\n')],
  ['extra Prototype in js/onboarding.js', 'strings', 1, () => edit('js/onboarding.js', (s) => s + '\n// Prototype\n')],
  ['const FX=1 at end of js/boot.js', 'globals', 1, () => edit('js/boot.js', (s) => s + '\nconst FX=1;\n')],
  ['swap two script tags', 'globals', 1, () => edit('index.html', (s) => s.replace(/(<script src="js\/land\.js[^\n]*\n)(<script src="js\/screens\.js[^\n]*\n)/, '$2$1'))],
  ['one char of sw.js changed', 'locks', 1, () => edit('sw.js', (s) => s.replace('cache first', 'cache firsT'))],
  ['only the VERSION line changed: locks', 'locks', 0, () => edit('sw.js', (s) => s.replace(/^var VERSION = '[^']*';$/m, "var VERSION = '9.9.9';"))],
  ['only the VERSION line changed: version', 'version', 1, () => edit('sw.js', (s) => s.replace(/^var VERSION = '[^']*';$/m, "var VERSION = '9.9.9';"))],
  ['?v=9.9.9 on one script tag', 'version', 1, () => edit('index.html', (s) => s.replace('js/boot.js?v=2.0.0-1', 'js/boot.js?v=9.9.9'))],
  ['it.skip in a test file', 'tests', 1, () => write('tests/a.test.mjs', "it.skip('x', () => {});\n")],
  ['fake GitHub token', 'secrets', 1, () => write('notes.txt', 'ghp_' + 'a'.repeat(36) + '\n')],
  ['tracked .env file', 'secrets', 1, () => write('.env', 'A=1\n')],
  ['version bump, PR title not chore(version)', 'version', 1, () => { stampAll('2.0.0-2'); commit('x'); }, { BASE_SHA: BASE, PR_TITLE: 'feat: x' }],
  ['version bump, PR title chore(version)', 'version', 0, () => { stampAll('2.0.0-2'); commit('x'); }, { BASE_SHA: BASE, PR_TITLE: 'chore(version): 2.0.0-2' }],
  ['production PR without a version bump', 'version', 1, () => {}, { BASE_SHA: BASE, BASE_REF: 'production' }],
  ['edit a test and a product file together', 'tests', 1, () => { edit('tools/test.mjs', (s) => s + '\n'); edit('js/boot.js', (s) => s + '\n'); commit('x'); }, { BASE_SHA: BASE }],
  ['Co-authored-by in a commit', 'authors', 1, () => { write('a.txt', 'a'); sh(['add', '-A']); sh(['commit', '-q', '-m', 'x\n\nCo-authored-by: Someone <s@example.com>']); }, { BASE_SHA: BASE }],
  ['commit by another author email', 'authors', 1, () => { write('a.txt', 'a'); sh(['add', '-A']); sh(['commit', '-q', '-m', 'x'], { GIT_AUTHOR_EMAIL: 'x@example.com' }); }, { BASE_SHA: BASE }],
  ['PR title not conventional', 'pr-title', 1, () => {}, { PR_TITLE: 'Update stuff' }],
  ['PR title conventional', 'pr-title', 0, () => {}, { PR_TITLE: 'fix(app): stuff' }],
  ['production PR from a feature branch', 'production-source', 1, () => {}, { BASE_REF: 'production', HEAD_REF: 'feat/x' }],
  ['production PR from main', 'production-source', 0, () => {}, { BASE_REF: 'production', HEAD_REF: 'main' }],
];

let failed = 0;
console.log('result  exit  want  guard              case');
for (const [label, guard, want, mutate, env] of cases) {
  sh(['reset', '-q', '--hard', BASE]); sh(['clean', '-qfd']);
  mutate();
  const got = run(guard, env);
  const pass = got === want; if (!pass) failed++;
  console.log(`${pass ? 'PASS' : 'FAIL'}    ${String(got).padEnd(5)} ${String(want).padEnd(5)} ${guard.padEnd(18)} ${label}`);
}
rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `selftest: ${failed} case(s) wrong` : `selftest: all ${cases.length} cases behave as expected`);
process.exit(failed ? 1 : 0);
