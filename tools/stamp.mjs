// Sets the release version everywhere it must match: sw.js VERSION, and ?v= on every
// css/js link in index.html and the app stylesheet link in js/app.js.
// Usage: node tools/stamp.mjs 2.0.0-2
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const v = process.argv[2];
if (!v || !/^[\w.-]+$/.test(v)) { console.error('usage: node tools/stamp.mjs <version>'); process.exit(1); }
const ed = (f, fn) => { const p = path.join(root, f), s = fs.readFileSync(p, 'utf8'), t = fn(s); fs.writeFileSync(p, t); console.log(f, s === t ? '(unchanged)' : 'stamped'); };
ed('sw.js', s => s.replace(/var VERSION = '[^']*';/, `var VERSION = '${v}';`));
ed('index.html', s => s.replace(/((?:href|src)="(?:css|js)\/[^"?]+\.(?:css|js))(\?v=[^"]*)?"/g, `$1?v=${v}"`));
ed('js/app.js', s => s.replace(/href="css\/app\.css(\?v=[^"]*)?"/, `href="css/app.css?v=${v}"`));
