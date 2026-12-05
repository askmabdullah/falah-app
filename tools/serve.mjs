// Tiny static server for local testing. Usage: node tools/serve.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = +(process.argv[2] || process.env.PORT || 5173);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };
const BLOCK = ['tools', 'design-source', 'screenshots', 'node_modules', '_old', 'redesign'];
export function start(p = port) {
  const server = http.createServer((req, res) => {
    let u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (u.endsWith('/')) u += 'index.html';
    const f = path.normalize(path.join(root, u));
    const top = path.relative(root, f).split(path.sep)[0];
    if (!f.startsWith(root) || BLOCK.includes(top)) { res.writeHead(404); return res.end('Not found'); }
    fs.readFile(f, (err, buf) => {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache',
        ...(u === '/manifest.json' ? { 'Content-Type': 'application/manifest+json' } : {}) });
      res.end(buf);
    });
  });
  return new Promise(r => server.listen(p, '127.0.0.1', () => r(server)));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  start().then(() => console.log('Falah on http://127.0.0.1:' + port + '/  (debug: /?debug=1)'));
}
