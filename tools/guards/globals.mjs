// guard-globals: all scripts share one global scope, so top-level names must stay unique and known.
// Uses a small hand-written tokenizer (no parser dependency). `--write` regenerates globals.allow.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readText, repoRoot, finish } from './lib.mjs';

const REGEX_AFTER_WORD = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'instanceof']);
const NOT_DECL_PREV = new Set(['=', '(', ',', ':', '?', '!', '&', '|', '+', '-', '*', '/', '[', '{', '=>', 'return', 'typeof', 'new']);
const ID_START = /[A-Za-z_$\u0080-￿]/, ID_PART = /[\w$\u0080-￿]/;

// Returns tokens {t:'id'|'p'|'s'|'n'|'re', v, d (depth before), nl (newline before)}.
// When inTpl is set, stops at the `}` that closes a template `${` and returns {end}.
export function tokenize(src, start = 0, inTpl = false) {
  const toks = []; let i = start, depth = 0, nl = false;
  const prev = () => toks[toks.length - 1];
  const push = (t, v, text) => { toks.push({ t, v, d: depth, nl, text }); nl = false; };
  const skipTemplate = () => { // i is just after the opening backtick
    while (i < src.length) {
      const c = src[i];
      if (c === '\\') i += 2;
      else if (c === '`') { i++; return; }
      else if (c === '$' && src[i + 1] === '{') i = tokenize(src, i + 2, true).end;
      else i++;
    }
  };
  while (i < src.length) {
    const c = src[i];
    if (c === '\n') { nl = true; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); const body = src.slice(i, e < 0 ? src.length : e); if (body.includes('\n')) nl = true; i = e < 0 ? src.length : e + 2; continue; }
    if (c === '"' || c === "'") { const q = c; i++; const s0 = i; while (i < src.length && src[i] !== q) i += src[i] === '\\' ? 2 : 1; push('s', q, src.slice(s0, i)); i++; continue; }
    if (c === '`') { i++; skipTemplate(); push('s', '`'); continue; }
    if (c === '/') {
      const p = prev();
      const isRegex = !p || (p.t === 'p' && ![')', ']', '}'].includes(p.v) || p.t === 'p' && p.v === '}') || (p.t === 'id' && REGEX_AFTER_WORD.has(p.v));
      if (isRegex) {
        i++; let cls = false;
        while (i < src.length && (cls || src[i] !== '/')) { if (src[i] === '\\') i++; else if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; i++; }
        i++; while (i < src.length && ID_PART.test(src[i])) i++;
        push('re', '/'); continue;
      }
    }
    if (ID_START.test(c)) { let j = i; while (j < src.length && ID_PART.test(src[j])) j++; push('id', src.slice(i, j)); i = j; continue; }
    if (/[0-9]/.test(c)) { let j = i; while (j < src.length && /[\w.]/.test(src[j])) j++; push('n', src.slice(i, j)); i = j; continue; }
    if ('{(['.includes(c)) { push('p', c); depth++; i++; continue; }
    if (c === '}' && inTpl && depth === 0) return { toks, end: i + 1 };
    if ('})]'.includes(c)) { depth = Math.max(0, depth - 1); push('p', c); i++; continue; }
    if (c === '=' && src[i + 1] === '>') { push('p', '=>'); i += 2; continue; }
    push('p', c); i++;
  }
  return { toks, end: i };
}

// Names declared at depth 0, plus `window.X =` targets at depth 0.
export function topLevel(src) {
  const { toks } = tokenize(src);
  const names = [], windowSets = [];
  const endsExpr = (t) => t.t !== 'p' || [')', ']', '}'].includes(t.v);
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k], p = toks[k - 1];
    if (t.d !== 0) continue;
    if (t.t === 'id' && ['window', 'globalThis', 'self'].includes(t.v) && !(p && p.v === '.')) {
      let target = null, e = k + 1;
      if (toks[e]?.v === '.' && toks[e + 1]?.t === 'id') { target = toks[e + 1].v; e += 2; }
      else if (toks[e]?.v === '[' && toks[e + 1]?.t === 's' && toks[e + 2]?.v === ']') { target = toks[e + 1].text; e += 3; }
      // plain or compound assignment (=, ||=, +=, ...) but not == or ===
      if (target !== null && toks[e]?.t === 'p' && toks[e + 1]?.v !== '=' && (toks[e].v === '=' || (/^[|&+\-*\/?]$/.test(toks[e].v) && toks[e + 1]?.v === '=' && toks[e + 2]?.v !== '='))) windowSets.push(`${t.v}.${target}`);
    }
    if (t.t !== 'id') continue;
    if (['function', 'class'].includes(t.v) || (t.v === 'async' && toks[k + 1]?.v === 'function')) {
      const f = t.v === 'async' ? k + 1 : k; const q = toks[(t.v === 'async' ? k : f) - 1];
      if (q && q.t === 'p' && NOT_DECL_PREV.has(q.v) || q && q.t === 'id' && NOT_DECL_PREV.has(q.v)) continue;
      let n = toks[f + 1]; if (n?.v === '*') n = toks[f + 2];
      if (n?.t === 'id' && t.v !== 'async') names.push(n.v); else if (n?.t === 'id') names.push(n.v);
      continue;
    }
    if (!['const', 'let', 'var'].includes(t.v) || (p && p.t === 'p' && p.v === '.')) continue;
    let j = k + 1;
    for (;;) { // one declarator per loop
      if (toks[j]?.t === 'id') { names.push(toks[j].v); j++; }
      else if (toks[j]?.v === '{' || toks[j]?.v === '[') { // destructuring: names are ids not after ':' or '.', at depth 1
        const open = toks[j].d; j++;
        while (j < toks.length && !(toks[j].d === open && [']', '}'].includes(toks[j].v))) {
          const a = toks[j], b = toks[j - 1], c = toks[j + 1];
          if (a.t === 'id' && a.d === open + 1 && !(b.v === ':' ) && !(c && c.v === ':') && !(b.v === '=')) names.push(a.v);
          else if (a.t === 'id' && a.d === open + 1 && b.v === ':' ) names.push(a.v);
          j++;
        }
        j++;
      } else break;
      if (toks[j]?.v === '=') { // skip the initializer
        j++;
        while (j < toks.length) {
          const x = toks[j];
          if (x.d === 0 && (x.v === ',' || x.v === ';') && x.t === 'p') break;
          if (x.d === 0 && x.nl && j > 0 && endsExpr(toks[j - 1]) && (x.t === 'id' || x.t === 'p' && x.v === '{') && !['in', 'of', 'instanceof'].includes(x.v)) break;
          j++;
        }
      }
      if (toks[j]?.v === ',' && toks[j].d === 0) { j++; continue; }
      break;
    }
    k = j - 1;
  }
  return { names, windowSets };
}

function scriptsInOrder() {
  return [...readText('index.html').matchAll(/<script[^>]*\ssrc="([^"?]+)[^"]*"/g)].map((m) => m[1]);
}

const order = scriptsInOrder();
const found = {}, windowSets = {};
for (const f of order) {
  if (f.startsWith('js/vendor/')) continue;
  const r = topLevel(readText(f));
  found[f] = [...new Set(r.names)].sort();
  windowSets[f] = r.windowSets;
}
const allowPath = join(repoRoot, 'tools/guards/globals.allow.json');

if (process.argv.includes('--write')) {
  writeFileSync(allowPath, JSON.stringify({ order, names: found }, null, 1) + '\n');
  for (const f in found) console.log(`${f}: ${found[f].length} names`);
  console.log('wrote tools/guards/globals.allow.json');
  process.exit(0);
}

const allow = JSON.parse(readFileSync(allowPath, 'utf8'));
const bad = [];
if (JSON.stringify(allow.order) !== JSON.stringify(order)) bad.push(`script order changed.\n      allowed: ${allow.order.join(' ')}\n      found:   ${order.join(' ')}`);
const owner = {};
for (const f in found) {
  for (const n of found[f]) {
    if (owner[n]) bad.push(`"${n}" is declared at top level in both ${owner[n]} and ${f}`);
    owner[n] = f;
    if (!(allow.names[f] || []).includes(n)) bad.push(`${f}: new top-level name "${n}" (put new code under Falah.<module>)`);
  }
  for (const w of windowSets[f]) if (w !== 'window.Falah') bad.push(`${f}: top-level ${w} = ... (only window.Falah is allowed)`);
}
const summary = Object.keys(found).map((f) => `  ${f}: ${found[f].length} names`).join('\n');
finish('globals', bad, process.argv.includes('--verbose') ? summary : undefined);
