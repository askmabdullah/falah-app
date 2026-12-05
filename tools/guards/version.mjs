// guard-version: version lines agree everywhere, and only a version PR changes them.
import { git, gitLines, readText, swVersion, finish } from './lib.mjs';

const bad = [];
const VERSION = swVersion();
const html = readText('index.html');
const app = readText('js/app.js');
const vOf = (text, re) => [...text.matchAll(re)].map((m) => m[1]);
const htmlV = vOf(html, /\?v=([^"'&\s<>]+)/g);
const appV = vOf(app, /css\/app\.css\?v=([^"'&\s<>]+)/g);

if (!VERSION) bad.push("sw.js has no line like: var VERSION = '1.2.3';");
else if (!/^\d+\.\d+\.\d+(-\d+)?$/.test(VERSION)) bad.push(`VERSION "${VERSION}" is not x.y.z or x.y.z-n`);
if (htmlV.length < 12) bad.push(`index.html has ${htmlV.length} ?v= values, need at least 12`);
if (appV.length < 1) bad.push('js/app.js has no css/app.css?v= link');
if (appV.length > 1) bad.push(`js/app.js has ${appV.length} css/app.css?v= links, need exactly 1`);
for (const v of htmlV) if (v !== VERSION) bad.push(`index.html has ?v=${v}, VERSION is ${VERSION}`);
for (const v of appV) if (v !== VERSION) bad.push(`js/app.js has css/app.css?v=${v}, VERSION is ${VERSION}`);

const base = process.env.BASE_SHA;
if (base) {
  const show = (f) => { try { return git(['show', `${base}:${f}`]).replace(/\r\n/g, '\n'); } catch { return ''; } };
  const baseSw = show('sw.js').match(/^var VERSION = '([^']*)';$/m);
  const baseVersion = baseSw ? baseSw[1] : null;
  const changed = baseVersion !== VERSION
    || JSON.stringify(vOf(show('index.html'), /\?v=([^"'&\s<>]+)/g)) !== JSON.stringify(htmlV)
    || JSON.stringify(vOf(show('js/app.js'), /css\/app\.css\?v=([^"'&\s<>]+)/g)) !== JSON.stringify(appV);
  if (changed && !(process.env.PR_TITLE || '').startsWith('chore(version): ')) bad.push('version lines changed, but the PR title does not start with "chore(version): " (only a version PR may change version lines)');
  if (process.env.BASE_REF === 'production') {
    if (VERSION === baseVersion) bad.push(`production PR must bump VERSION (still ${VERSION})`);
    const tags = gitLines(['tag', '--list']);
    if (tags.includes('v' + VERSION) || tags.includes(VERSION)) bad.push(`a git tag for ${VERSION} already exists`);
  }
}
finish('version', bad);
