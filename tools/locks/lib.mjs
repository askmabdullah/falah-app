// Shared helpers for the lock tools (S-9). Node 22 built-ins only. These tools only READ product files.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import vm from 'node:vm';
import { repoRoot } from '../guards/lib.mjs';
import { tokenize } from './tokenize.mjs';

export { repoRoot };
export const sha256 = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
export const readFile = (f) => readFileSync(join(repoRoot, f), 'utf8').replace(/\r\n/g, '\n');

// ---- text ----
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return ENT[e.toLowerCase()] ?? m;
});
/** Visible text of an HTML fragment: style/script/svg removed, tags dropped (each tag is one space), entities decoded, whitespace collapsed. */
export function visibleText(html) {
  return decode(String(html).replace(/<(style|script|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

// ---- JS string literals (uses the tokenizer; template literals are skipped) ----
const unescape = (raw, q) => { try { return new Function('return ' + q + raw + q)(); } catch { return raw; } };
/** [{text, inT}] for every '...' or "..." literal in a file. inT is true inside the top-level `const T={...}` table. */
export function stringLiterals(file) {
  const { toks } = tokenize(readFile(file));
  let tStart = -1, tEnd = -1;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.t === 'id' && t.v === 'T' && t.d === 0 && toks[i - 1]?.v === 'const' && toks[i + 1]?.v === '=' && toks[i + 2]?.v === '{') {
      tStart = i; let j = i + 3; while (j < toks.length && !(toks[j].v === '}' && toks[j].d === 1)) j++; tEnd = j; break;
    }
  }
  const out = [];
  toks.forEach((t, i) => { if (t.t === 's' && t.v !== '`') out.push({ text: unescape(t.text, t.v), inT: i > tStart && i < tEnd && tStart >= 0 }); });
  return out;
}

// ---- product data without a browser: evaluate js/screens.js (a single `const FX=...`) in a vm ----
export function loadFX() {
  const ctx = vm.createContext({});
  return vm.runInContext(readFile('js/screens.js') + '\n;FX', ctx, { filename: 'js/screens.js' });
}

// ---- files and diffs ----
export const stable = (v) => JSON.stringify(sortKeys(v), null, 1) + '\n';
export function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  return v;
}
/** Short, readable difference between two texts: first differing line each side, plus the count. */
export function shortDiff(want, got) {
  const a = want.split('\n'), b = got.split('\n'); let n = 0, first = -1;
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { n++; if (first < 0) first = i; }
  if (!n) return '';
  const cut = (s) => (s === undefined ? '(missing)' : s.length > 160 ? s.slice(0, 160) + '...' : s);
  return `${n} line(s) differ, first at line ${first + 1}\n        locked:  ${cut(a[first])}\n        current: ${cut(b[first])}`;
}

/** files: {name: content}. Write mode replaces dir contents; check mode returns a list of problems. */
export function syncDir(dir, files, write, keep = []) {
  const abs = join(repoRoot, dir); const problems = [];
  if (write) {
    mkdirSync(abs, { recursive: true });
    if (existsSync(abs)) for (const f of readdirSync(abs)) if (!(f in files) && !keep.includes(f)) rmSync(join(abs, f));
    for (const [f, c] of Object.entries(files)) writeFileSync(join(abs, f), c);
    return problems;
  }
  for (const [f, c] of Object.entries(files)) {
    const p = join(abs, f);
    if (!existsSync(p)) { problems.push(`${dir}/${f} is missing`); continue; }
    const d = shortDiff(readFileSync(p, 'utf8'), c);
    if (d) problems.push(`${dir}/${f}: ${d}`);
  }
  if (existsSync(abs)) for (const f of readdirSync(abs)) if (!(f in files)) problems.push(`${dir}/${f} is not produced any more`);
  return problems;
}

export function report(name, problems) {
  if (problems.length) {
    console.error(`FAIL ${name}: ${problems.length} problem(s)`);
    for (const p of problems) console.error('  - ' + p);
    console.error('  (this tool never rewrites locked text; the owner re-locks with --write after review)');
    process.exit(1);
  }
  console.log(`OK ${name}`);
}
