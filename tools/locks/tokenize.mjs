// Copy of the tokenizer in tools/guards/globals.mjs (that file runs checks on import, so it cannot be imported). Keep in step by hand.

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

