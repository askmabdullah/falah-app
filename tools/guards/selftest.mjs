// Plants one bug at a time in a temp copy of the repo and checks that the right guard exits 1.
// Never touches the real tree. Usage: node tools/guards/selftest.mjs
import { mkdtempSync, writeFileSync, readFileSync, rmSync, mkdirSync, copyFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { repoRoot, gitLines } from './lib.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'falah-selftest-'));
const sh = (args, env = {}) => spawnSync('git', args, { cwd: tmp, encoding: 'utf8', env: { ...process.env, ...env } });
const files = gitLines(['ls-files']); // git-tracked files only, never untracked ones
for (const f of files) { mkdirSync(dirname(join(tmp, f)), { recursive: true }); copyFileSync(join(repoRoot, f), join(tmp, f)); }
symlinkSync(join(repoRoot, 'node_modules'), join(tmp, 'node_modules')); // untracked; the locks guard needs Playwright
sh(['init', '-q', '-b', 'main']);
sh(['config', 'user.name', 'askmabdullah']); sh(['config', 'user.email', 'askmabdullah@users.noreply.github.com']);
sh(['add', '-A']); sh(['commit', '-q', '-m', 'base']);
const BASE = sh(['rev-parse', 'HEAD']).stdout.trim();

const read = (f) => readFileSync(join(tmp, f), 'utf8');
const write = (f, s) => { mkdirSync(dirname(join(tmp, f)), { recursive: true }); writeFileSync(join(tmp, f), s); sh(['add', f]); }; // staged, so guards that read git see it
const edit = (f, fn) => write(f, fn(read(f)));
const run = (guard, env = {}) => {
  const r = spawnSync('node', [join(tmp, 'tools/guards', guard + '.mjs')], { cwd: tmp, encoding: 'utf8', env: { ...process.env, BASE_SHA: '', BASE_REF: '', HEAD_REF: '', HEAD_SHA: '', PR_TITLE: '', GITHUB_EVENT_PATH: '', GITHUB_REPOSITORY: '', ...env } });
  return { status: r.status, out: r.stdout + r.stderr };
};
const EV = join(tmp, 'event.json'); // untracked, removed by the reset between cases
const event = (head) => writeFileSync(EV, JSON.stringify({ pull_request: { head: { repo: head }, base: { repo: { full_name: 'o/r' } } } }));
const push = (name, email) => { write(name, name); sh(['add', '-A']); sh(['commit', '-q', '-m', 'x'], email ? { GIT_AUTHOR_EMAIL: email } : {}); };
const prod = { BASE_REF: 'production', HEAD_REF: 'main', GITHUB_EVENT_PATH: EV, GITHUB_REPOSITORY: 'o/r' };
const stampAll = (v) => { // what a version PR does
  edit('sw.js', (s) => s.replace(/^var VERSION = '[^']*';$/m, `var VERSION = '${v}';`));
  edit('index.html', (s) => s.replace(/\?v=[^"']+/g, '?v=' + v));
  edit('js/app.js', (s) => s.replace(/css\/app\.css\?v=[^"']+/, 'css/app.css?v=' + v));
};
const commit = (msg) => { sh(['add', '-A']); sh(['commit', '-q', '-m', msg]); };

// [label, guard, expected exit, mutate(), env, text the output must contain, text it must not contain]
const cases = [
  ['clean tree', 'strings', 0, () => {}], ['clean tree', 'locks', 0, () => {}], ['clean tree', 'version', 0, () => {}],
  ['clean tree', 'tests', 0, () => {}], ['clean tree', 'globals', 0, () => {}], ['clean tree', 'secrets', 0, () => {}],
  ['clean tree', 'files', 0, () => {}],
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
  ['tracked .env file', 'secrets', 1, () => { write('.env', 'A=1\n'); sh(['add', '-f', '.env']); }],
  ['version bump, PR title not chore(version)', 'version', 1, () => { stampAll('2.0.0-2'); commit('x'); }, { BASE_SHA: BASE, PR_TITLE: 'feat: x' }],
  ['version bump, PR title chore(version)', 'version', 0, () => { stampAll('2.0.0-2'); commit('x'); }, { BASE_SHA: BASE, PR_TITLE: 'chore(version): 2.0.0-2' }],
  ['production PR without a version bump', 'version', 1, () => {}, { BASE_SHA: BASE, BASE_REF: 'production' }],
  ['edit a test and a product file together', 'tests', 1, () => { edit('tests/unit/times.test.mjs', (s) => s + '\n'); edit('js/boot.js', (s) => s + '\n'); commit('x'); }, { BASE_SHA: BASE }],
  ['Co-authored-by in a commit', 'authors', 1, () => { write('a.txt', 'a'); sh(['add', '-A']); sh(['commit', '-q', '-m', 'x\n\nCo-authored-by: Someone <s@example.com>']); }, { BASE_SHA: BASE }],
  ['commit by another author email', 'authors', 1, () => { write('a.txt', 'a'); sh(['add', '-A']); sh(['commit', '-q', '-m', 'x'], { GIT_AUTHOR_EMAIL: 'x@example.com' }); }, { BASE_SHA: BASE }],
  // fix round 1 cases
  ['\\u{2014} escape with braces', 'strings', 1, () => edit('js/boot.js', (s) => s + '\nvar a="\\u{002014}";\n')],
  ['&#8212 without semicolon', 'strings', 1, () => edit('index.html', (s) => s.replace('<body', '<!-- &#8212 --><body'))],
  ['&#X2014; upper case', 'strings', 1, () => edit('index.html', (s) => s.replace('<body', '<!-- &#X2014; --><body'))],
  ['top-level window["X"]=', 'globals', 1, () => edit('js/boot.js', (s) => s + "\nwindow['Zed']=1;\n")],
  ['top-level window.X=', 'globals', 1, () => edit('js/boot.js', (s) => s + '\nwindow.Zed=1;\n')],
  ['top-level globalThis.X=', 'globals', 1, () => edit('js/boot.js', (s) => s + '\nglobalThis.Zed=1;\n')],
  ['top-level self.X=', 'globals', 1, () => edit('js/boot.js', (s) => s + '\nself.Zed=1;\n')],
  ['window.addEventListener is allowed', 'globals', 0, () => edit('js/boot.js', (s) => s + "\nwindow.addEventListener('x',function(){});\n")],
  ['.todo( in a test file', 'tests', 1, () => write('tests/a.test.mjs', "test.todo('x');\n")],
  ['describe.only in a test file', 'tests', 1, () => write('tests/a.test.mjs', "test.describe.only('x', () => {});\n")],
  ['renamed test file beside a product file', 'tests', 1, () => { sh(['mv', 'tests/unit/times.test.mjs', 'tests/unit/times2.spec.mjs']); edit('js/boot.js', (s) => s + '\n'); commit('x'); }, { BASE_SHA: BASE }],
  ['new script tag with current stamp, not a version change', 'version', 0, () => { edit('index.html', (s) => s.replace('<body', '<script src="js/boot.js?v=2.0.0-1"></script><body')); commit('x'); }, { BASE_SHA: BASE, PR_TITLE: 'feat: x' }],
  ['merge commit by another email is not checked', 'authors', 0, () => {
    sh(['checkout', '-q', '-b', 'side']); push('s.txt'); sh(['checkout', '-q', 'main']); push('m.txt');
    sh(['merge', '-q', '--no-ff', '-m', 'merge', 'side'], { GIT_AUTHOR_EMAIL: 'x@example.com', GIT_COMMITTER_EMAIL: 'x@example.com' });
  }, { BASE_SHA: BASE }],
  ['bad commit above HEAD_SHA is not checked', 'authors', 0, () => { push('a.txt'); const good = sh(['rev-parse', 'HEAD']).stdout.trim(); push('b.txt', 'x@example.com'); writeFileSync(join(tmp, 'sha'), good); }, { BASE_SHA: BASE, get HEAD_SHA() { return readFileSync(join(tmp, 'sha'), 'utf8'); } }],
  ['root HANDOFF.md tracked', 'files', 1, () => write('HANDOFF.md', 'x'), {}, 'tracked handoff file: HANDOFF.md'],
  ['root prototype/ tracked', 'files', 1, () => write('prototype/a.txt', 'x'), {}, 'tracked handoff file: prototype/a.txt'],
  ['_old/HANDOFF.md and HANDOFF-BUILD.md alone are fine', 'files', 0, () => {}, {}, '', 'tracked handoff file'],
  ['production PR, same repo, from main', 'production-source', 0, () => event({ full_name: 'o/r' }), prod],
  ['production PR from a fork', 'production-source', 1, () => event({ full_name: 'f/r' }), prod],
  ['production PR, head repo null', 'production-source', 1, () => event(null), prod],
  ['production PR, event file unreadable', 'production-source', 1, () => {}, { ...prod, GITHUB_EVENT_PATH: join(tmp, 'nope.json') }],
  ['non-production PR, no event file', 'production-source', 0, () => {}, { BASE_REF: 'main', HEAD_REF: 'feat/x' }],
  ['PR title not conventional', 'pr-title', 1, () => {}, { PR_TITLE: 'Update stuff' }],
  ['PR title conventional', 'pr-title', 0, () => {}, { PR_TITLE: 'fix(app): stuff' }],
  ['production PR from a feature branch', 'production-source', 1, () => {}, { BASE_REF: 'production', HEAD_REF: 'feat/x' }],
  // S-10 fix round 1: allowlist .vercelignore
  ['docs/x.html added (not served)', 'files', 0, () => write('docs/x.html', '<html></html>')],
  ['new top-level foo/index.html (not served)', 'files', 0, () => write('foo/index.html', '<html></html>')],
  ['.vercelignore is the old blocklist', 'files', 1, () => write('.vercelignore', 'design-source\nscreenshots\ntools\nnode_modules\n*.md\nredesign\n_old\nfalah-handoff\n')],
  ['.vercelignore allowlist plus !/tools', 'files', 1, () => edit('.vercelignore', (s) => s.replace(/\n*$/, '\n!/tools\n'))],
  // S-9: copy lock and religious lock
  ['one word changed in a hadith card', 'locks', 1, () => edit('js/screens.js', (s) => s.replace('prayed half the night', 'prayed half the day')), {}, 'hadith.today.had.isha'],
  ['one letter changed in an Arabic dhikr line', 'locks', 1, () => edit('js/screens.js', (s) => s.replace('وَبِحَمْدِهِ', 'وَبِحَمْدِهَ')), {}, 'dhikr.today.dhk.fajr'],
  ['a UI toast string changed in js/app.js', 'locks', 1, () => edit('js/app.js', (s) => s.replace("toast('Not an allowed time')", "toast('Not an allowed times')")), {}, 'extract-copy'],
  ['a locked rak\u2019ah string deleted from js/app.js', 'locks', 1, () => edit('js/app.js', (s) => s.replace("fajr:'2 sunnah, then 2 fard',", '')), {}, 'rakah.app.f719574b'],
  ['an onboarding string changed in Urdu', 'locks', 1, () => edit('js/onboarding.js', (s) => s.replace('وقت پر۔', 'وقت پر!')), {}, 'onboarding.ur.json'],
  ['a CSS change does not fail the locks guard', 'locks', 0, () => edit('css/app.css', (s) => s + '\n.zz{color:red}\n')],
  ['a non-copy string changed in js/app.js', 'locks', 0, () => edit('js/app.js', (s) => s.replace("'translateX(18px)'", "'translateX(19px)'"))],
  ['locks/religious.lock.json missing', 'locks', 1, () => { sh(['rm', '-q', 'locks/religious.lock.json']); }, {}, 'religious.lock.json is missing'],
  ['locks/copy missing', 'locks', 1, () => { sh(['rm', '-rq', 'locks/copy']); }, {}, 'locks/copy/ is missing'],
  ['a locked app.js string is duplicated', 'locks', 1, () => edit('js/app.js', (s) => s + "\n;void '2 sunnah, then 2 fard';\n"), {}, 'occurrence'],
  ['one of two copies of a locked app.js string is deleted', 'locks', 1, () => {
    const lock = JSON.parse(read('locks/religious.lock.json'));
    const it = lock.items.find((i) => i.file === 'js/app.js' && i.text === '2 sunnah, then 2 fard');
    if (!it) throw new Error('missing locked rakah string');
    it.occurrences = (it.occurrences || 1) + 1;
    write('locks/religious.lock.json', JSON.stringify(lock, null, 1) + '\n');
  }, {}, 'occurrence'],
];

let failed = 0;
console.log('result  exit  want  guard              case');
for (const [label, guard, want, mutate, env, mustHave, mustNot] of cases) {
  sh(['checkout', '-q', '-f', 'main']); sh(['reset', '-q', '--hard', BASE]); sh(['clean', '-qfd', '-e', 'node_modules']);
  mutate();
  const r = run(guard, env);
  const got = r.status;
  const pass = got === want && (!mustHave || r.out.includes(mustHave)) && (!mustNot || !r.out.includes(mustNot)); if (!pass) failed++;
  console.log(`${pass ? 'PASS' : 'FAIL'}    ${String(got).padEnd(5)} ${String(want).padEnd(5)} ${guard.padEnd(18)} ${label}`);
}
rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `selftest: ${failed} case(s) wrong` : `selftest: all ${cases.length} cases behave as expected`);
process.exit(failed ? 1 : 0);
