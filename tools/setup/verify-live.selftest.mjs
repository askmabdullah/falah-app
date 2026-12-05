// Selftest for verify-live.mjs. Run: node tools/setup/verify-live.selftest.mjs
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deploySet, PRIVATE } from './verify-live.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const BASE = '6a5bdba';
const script = path.join(here, 'verify-live.mjs');
let fails = 0;
const check = (name, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) fails++; };
const run = (url, ...a) => new Promise(res => {
  import('node:child_process').then(({ spawn }) => {
    const c = spawn('node', [script, url, ...a], { cwd: repo }); let out = '';
    c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d);
    c.on('close', code => res({ code, out }));
  });
});

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vl-self-'));
const servers = [];
try {
  // Temp checkout of the baseline deploy set (what production serves), plus the repo's own serve.mjs.
  for (const f of deploySet(BASE).filter(f => !PRIVATE.includes('/' + f))) {
    const p = path.join(tmp, f); fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, execFileSync('git', ['show', `${BASE}:${f}`], { cwd: repo, maxBuffer: 1 << 28 }));
  }
  fs.mkdirSync(path.join(tmp, 'tools'), { recursive: true });
  fs.copyFileSync(path.join(repo, 'tools/serve.mjs'), path.join(tmp, 'tools/serve.mjs'));
  const { start } = await import(pathToFileURL(path.join(tmp, 'tools/serve.mjs')).href);
  const s1 = await start(0); servers.push(s1);
  const url1 = 'http://127.0.0.1:' + s1.address().port;

  let r = await run(url1, '--baseline', BASE);
  console.log(r.out);
  check('A: baseline served by serve.mjs passes (exit 0)', r.code === 0);

  const victim = path.join(tmp, 'index.html');
  fs.appendFileSync(victim, '\n<!-- mutated -->');
  r = await run(url1, '--baseline', BASE);
  check('B: mutated file makes baseline step fail (exit 1, different)', r.code === 1 && /index\.html\s+different/.test(r.out));

  // Server that serves everything, including private files and an SPA fallback.
  const s2 = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.join(tmp, u === '/' ? 'index.html' : u);
    const real = fs.existsSync(f) && fs.statSync(f).isFile() ? f : null;
    if (u === '/package.json') { res.writeHead(200); return res.end('{}'); }
    if (u === '/tools/serve.mjs') { res.writeHead(200); return res.end(fs.readFileSync(path.join(repo, 'tools/serve.mjs'))); }
    if (u === '/.git/config') { res.writeHead(200); return res.end('[core]'); }
    res.writeHead(200); res.end(fs.readFileSync(real || path.join(tmp, 'index.html')));
  });
  await new Promise(ok => s2.listen(0, '127.0.0.1', ok)); servers.push(s2);
  r = await run('http://127.0.0.1:' + s2.address().port, '--no-baseline');
  console.log(r.out);
  check('C: serve-everything server fails private step (exit 1)', r.code === 1 && /\/package\.json\s+FAIL/.test(r.out) && /SPA fallback/.test(r.out));
} finally {
  servers.forEach(s => s.close());
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(fails ? `\nSELFTEST FAILED (${fails})` : '\nSELFTEST OK');
process.exit(fails ? 1 : 0);
