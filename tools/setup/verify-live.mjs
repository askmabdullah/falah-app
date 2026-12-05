// Live-site verification. Node built-ins only, no browser.
// Usage: node tools/setup/verify-live.mjs <baseUrl> [--baseline <commit>] [--no-baseline] [--expect-version <v>]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const PRIVATE = ['/tools/guards/strings.mjs', '/tools/serve.mjs', '/locks/sw.lock', '/docs/PLAYBOOK.md', '/AGENTS.md', '/CLAUDE.md',
  '/STATUS.md', '/CHANGELOG.md', '/HANDOFF-BUILD.md', '/HANDOFF.md', '/package.json', '/package-lock.json', '/tests/unit/times.test.mjs',
  '/evals/README.md', '/.github/workflows/ci.yml', '/.vercelignore', '/.gitignore', '/CODEOWNERS', '/_old/index.html',
  '/falah-handoff/HANDOFF.md', '/.git/config', '/node_modules/.package-lock.json'];

const sha = b => createHash('sha256').update(b).digest('hex');
const git = (args, opts = {}) => execFileSync('git', args, { maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'], ...opts });

function parseArgs(argv) {
  const o = { baseUrl: null, baseline: '6a5bdba', noBaseline: false, version: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--baseline') o.baseline = argv[++i];
    else if (a === '--expect-version') o.version = argv[++i];
    else if (a === '--no-baseline') o.noBaseline = true;
    else if (!a.startsWith('--') && !o.baseUrl) o.baseUrl = a;
    else throw new Error('Unknown argument: ' + a);
  }
  return o;
}

async function get(base, p) {
  try {
    const r = await fetch(base.replace(/\/+$/, '') + p, { cache: 'no-store', redirect: 'manual', signal: AbortSignal.timeout(10000) });
    return { status: r.status, location: r.headers.get('location') || '', type: r.headers.get('content-type') || '', body: Buffer.from(await r.arrayBuffer()) };
  } catch (e) { return { error: e.name === 'TimeoutError' ? 'timeout after 10 s' : String(e.cause?.code || e.message) }; }
}

const isProtected = r => r.status === 401 || r.status === 403 || (r.status >= 300 && r.status < 400 && /login|vercel\.com|sso/i.test(r.location));

export function deploySet(baseline) {
  const all = git(['ls-tree', '-r', '--name-only', baseline]).toString().split('\n').filter(Boolean);
  let ignore = '';
  try { ignore = git(['show', `${baseline}:.vercelignore`]).toString(); } catch {}
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vl-'));
  try {
    git(['init', '-q'], { cwd: tmp });
    fs.writeFileSync(path.join(tmp, '.gitignore'), ignore);
    for (const f of all.filter(f => f !== '.gitignore')) { const p = path.join(tmp, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, ''); }
    const kept = git(['ls-files', '--others', '--exclude-standard', '-z'], { cwd: tmp }).toString().split('\0').filter(Boolean);
    if (all.includes('.gitignore')) { // the temp .gitignore is the rules file, so test the baseline's own .gitignore by name
      try { git(['check-ignore', '-q', '--no-index', '.gitignore'], { cwd: tmp }); } catch { kept.push('.gitignore'); }
    }
    return kept.sort();
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

function table(rows) {
  const w = Math.max(4, ...rows.map(r => r[0].length));
  for (const [a, b, c] of rows) console.log(`${a.padEnd(w)}  ${b.padEnd(9)} ${c || ''}`);
}

async function stepBaseline(base, baseline) {
  console.log(`\n== 1. Baseline files (${baseline}) ==`);
  // Paths on the private list must 404, so they cannot also be compared as baseline files.
  const files = deploySet(baseline).filter(f => !PRIVATE.includes('/' + f));
  const targets = [...files.map(f => ({ label: f, url: '/' + f, file: f })), { label: '/ (root)', url: '/', file: 'index.html' }];
  const rows = []; let bad = 0, protectedSeen = false;
  for (const t of targets) {
    const r = await get(base, t.url);
    let st, note = '';
    if (r.error) { st = 'error'; note = r.error; }
    else if (isProtected(r)) { st = 'error'; note = `HTTP ${r.status}: URL is protected (preview links are behind Vercel login; only production is public)`; protectedSeen = true; }
    else if (r.status === 404) st = 'missing';
    else if (r.status !== 200) { st = 'error'; note = 'HTTP ' + r.status; }
    else st = sha(r.body) === sha(git(['show', `${baseline}:${t.file}`])) ? 'same' : 'different';
    if (st !== 'same') bad++;
    rows.push([t.label, st, note]);
  }
  table(rows);
  const c = s => rows.filter(r => r[1] === s).length;
  console.log(`Summary: ${targets.length} checked, ${c('same')} same, ${c('different')} different, ${c('missing')} missing, ${c('error')} error`);
  if (protectedSeen) console.log('FAIL: the URL looks protected by a login. Use the production URL.');
  return bad === 0;
}

async function stepPrivate(base) {
  console.log('\n== 2. Private paths (must answer 404) ==');
  const idx = await get(base, '/index.html');
  const rows = []; let bad = 0;
  for (const p of PRIVATE) {
    const r = await get(base, p);
    let st = 'ok', note = '';
    if (r.error) { st = 'error'; note = r.error; }
    else if (r.status === 404) { /* ok */ }
    else if (r.status === 200 && idx.body && sha(r.body) === sha(idx.body)) { st = 'FAIL'; note = 'answers 200 with the app index (SPA fallback); must be a real 404'; }
    else if (r.status >= 300 && r.status < 400) { st = 'FAIL'; note = `redirects (${r.status}) to ${r.location}; must be 404`; }
    else { st = 'FAIL'; note = 'HTTP ' + r.status + ' (public); must be 404'; }
    if (st !== 'ok') bad++;
    rows.push([p, st, note]);
  }
  table(rows);
  console.log(`Summary: ${PRIVATE.length} checked, ${PRIVATE.length - bad} private, ${bad} exposed or errored`);
  return bad === 0;
}

async function stepSmoke(base, v) {
  console.log(`\n== 3. Smoke (version ${v}) ==`);
  const res = [];
  const chk = (name, ok, note = '') => { res.push(ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${note ? ' ' + note : ''}`); };
  const sw = await get(base, '/sw.js');
  chk('/sw.js has VERSION line', !sw.error && sw.status === 200 && sw.body.toString().includes(`var VERSION = '${v}';`), sw.error || 'HTTP ' + sw.status);
  const ix = await get(base, '/index.html');
  const html = ix.body ? ix.body.toString() : '';
  const all = [...html.matchAll(/\?v=([\w.\-]+)/g)].map(m => m[1]);
  const mine = all.filter(x => x === v).length;
  chk('/index.html ?v= consistent', ix.status === 200 && mine >= 12 && mine === all.length, `${mine} of ${all.length} equal ${v} (need >= 12, all equal)`);
  const mf = await get(base, '/manifest.json');
  let m = null;
  try { m = JSON.parse(mf.body.toString()); } catch {}
  chk('/manifest.json parses, name Falah', !!m && /falah/i.test(m.name || ''), m ? `name=${m.name}` : 'not JSON');
  for (const ic of (m?.icons || [])) {
    const r = await get(base, '/' + String(ic.src).replace(/^\.?\//, ''));
    chk(`icon ${ic.src}`, r.status === 200 && /^image\//.test(r.type), r.error || `HTTP ${r.status} ${r.type}`);
  }
  if (!m?.icons?.length) chk('manifest lists icons', false);
  return res.every(Boolean);
}

async function main() {
  let o;
  try { o = parseArgs(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(1); }
  if (!o.baseUrl) { console.error('Usage: node tools/setup/verify-live.mjs <baseUrl> [--baseline <commit>] [--no-baseline] [--expect-version <v>]'); process.exit(1); }
  const results = [];
  if (!o.noBaseline) results.push(await stepBaseline(o.baseUrl, o.baseline));
  results.push(await stepPrivate(o.baseUrl));
  if (o.version) results.push(await stepSmoke(o.baseUrl, o.version));
  const ok = results.every(Boolean);
  console.log(`\n${ok ? 'PASS' : 'FAIL'}: ${o.baseUrl}`);
  process.exit(ok ? 0 : 1);
}
if (process.argv[1] && import.meta.url === new URL('file://' + path.resolve(process.argv[1])).href) main();
