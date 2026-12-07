// Religious inventory (S-9): finds every religious string in the product files and can verify it again later.
// It only READS product files. It never writes, fixes or translates religious text.
import { loadFX, readFile, sha256, stringLiterals, visibleText } from './lib.mjs';

const SOURCE = /(?:Sahih al-Bukhari|Sahih Muslim|Sunan Abi Dawud|Jami at-Tirmidhi|Bukhari|Muslim|Abu Dawud|Tirmidhi) \d+[a-z]?/g;
function sourcesIn(text) {
  const all = [];
  for (const m of text.matchAll(SOURCE)) if (!all.includes(m[0])) all.push(m[0]);
  return all.length ? all.join(' · ') : 'unknown';
}
function occurrenceCount(file, text) {
  return stringLiterals(file).filter((l) => l.text === text).length;
}
const CSS = /^(#[0-9a-f]{3,8}|rgba?\(|linear-gradient|radial-gradient)/i;
const PLACEHOLDER_ONLY = /^(?:[\s·,.:;|/+−-]|@[A-Z0-9]+@|\d+)*$/;
const SKIP_KEYS = new Set(['k', 'bg', 'c', 'pc', 't', 'ink3']);

// [kind, path in FX, "*" matches every key]. First match wins, so specific rules come before general ones.
const FX_RULES = [
  ['sisters', 'qz.*.vs'], ['sisters', 'mi'], ['sisters', 'pz'],
  ['hadith', 'today.had'],
  ['dhikr', 'today.dhk'], ['dhikr', 'today.dhkc'], ['dhikr', 'dz'], ['dhikr', 'scr.*.dhikr'],
  ['rakah', 'today.sheet'], ['rakah', 'today.hero.*.rak'],
  ['tasbih', 'tasD'], ['tasbih', 'scr.*.tas0'], ['tasbih', 'scr.*.tas1'], ['tasbih', 'scr.*.tas2'], ['tasbih', 'scr.*.tas3'], ['tasbih', 'scr.*.open'], ['tasbih', 'scr.*.tdone'],
  ['qaza', 'qz'], ['qaza', 'scr.*.qaza'], ['qaza', 'scr.*.qstart'], ['qaza', 'today.missed'], ['qaza', 'today.missedpre'],
];

function expand(root, path) { // [[dottedPath, value]] for a pattern like "scr.*.dhikr"
  let cur = [['', root]];
  for (const seg of path.split('.')) {
    const next = [];
    for (const [p, v] of cur) {
      if (v == null || typeof v !== 'object') continue;
      const keys = seg === '*' ? Object.keys(v) : (seg in v ? [seg] : []);
      for (const k of keys) next.push([p ? p + '.' + k : k, v[k]]);
    }
    cur = next;
  }
  return cur;
}
function leaves(v, path, out) {
  if (typeof v === 'string') out.push([path, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => leaves(x, `${path}[${i}]`, out));
  else if (v && typeof v === 'object') for (const k of Object.keys(v)) if (!SKIP_KEYS.has(k)) leaves(v[k], k === '' ? path + '[""]' : path + '.' + k, out);
}
export function textAt(FX, locator) { // locator "FX.today.had.fajr" or "FX.sheet.x[0][1]"
  let v = FX;
  for (const m of locator.replace(/^FX\./, '').matchAll(/\[""\]|[^.\[\]]+/g)) { if (v == null) return undefined; v = v[m[0] === '[""]' ? '' : m[0]]; }
  return typeof v === 'string' ? visibleText(v) : undefined;
}

const APP_RULES = [
  ['rakah', /rak’?ah|sunnah|fard|nafl/i], ['sisters', /haidh|nifas/i], ['hadith', /hadith|sahih|bukhari/i],
  ['tasbih', /tasbih|astaghfir|subhan|alhamd/i], ['dhikr', /dhikr/i],
  ['qaza', /qaza|witr|jumu|bulugh|baligh|ramadan|lunar|journey|lower one|larger one|allowed time|conscious|wajib|tawbah|scholar/i],
];

export function build() {
  const FX = loadFX(); const items = []; const seen = new Set(); const matched = new Set();
  for (const [kind, pattern] of FX_RULES) {
    for (const [base, node] of expand(FX, pattern)) {
      const ls = []; leaves(node, base, ls);
      for (const [p, raw] of ls) {
        const loc = 'FX.' + p; if (seen.has(loc)) continue;
        if (CSS.test(raw)) continue;
        const text = visibleText(raw); if (!/\p{L}/u.test(text) || PLACEHOLDER_ONLY.test(text)) continue;
        seen.add(loc); matched.add(pattern);
        items.push({ id: `${kind}.${p}`, kind, file: 'js/screens.js', locator: loc, text, sha256: sha256(text), source: sourcesIn(text), status: 'pending' });
      }
    }
  }
  const seenText = new Set();
  for (const file of ['js/app.js', 'js/onboarding.js']) {
    for (const { text, inT } of stringLiterals(file)) {
      if (inT || !/\p{L}/u.test(text) || /[{;]|=>|^[.#@\[]|="/.test(text) || text.length < 4) continue;
      const rule = APP_RULES.find(([, re]) => re.test(text)); if (!rule) continue;
      const k = file + '\0' + text; if (seenText.has(k)) continue; seenText.add(k);
      items.push({ id: `${rule[0]}.${file === 'js/app.js' ? 'app' : 'onb'}.${sha256(text).slice(0, 8)}`, kind: rule[0], file, locator: 'string literal', text, sha256: sha256(text), source: sourcesIn(text), status: 'pending', ...(file === 'js/app.js' ? { occurrences: occurrenceCount(file, text) } : {}) });
    }
  }
  items.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const ids = new Set(); for (const i of items) { if (ids.has(i.id)) throw new Error('duplicate id ' + i.id); ids.add(i.id); }
  const unresolved = [
    'Allowed-time windows (20 / 10 / 20 min): the app has them only as numbers in code (js/app.js, e.g. sunrise+20/60), not as text. Only the words "Not at sunrise, zawal, or as the sun sets" are locked (qaza.*.v5.rules). The owner must say whether the numbers themselves need a lock.',
    'Bulugh at 15 lunar years and Ramadan as 30/354 of the days: the text "15 lunar years, about 14 and a half" is locked (qaza.*.v1.opts), but the numbers 15 and 354.36707 live in code in js/app.js and are not locked.',
    'Jumu’ah replacing Friday Dhuhr, journeys as 2 rak’ah, "more than a day and a night": found as text (qaza.*.v3.*). Their behaviour in code is not covered by any lock.',
    'Free count default (Astaghfirullah): the tasbih step names are locked (tasbih.tasD.*); the default value of the free count (ST.open: count 0, stop 100) is state in code, not text.',
    'Sources: items without a reference in their own text have source "unknown". The Arabic is locked exactly as shown, including any difference between the Arabic and its English line; a scholar must review it.',
  ];
  const multiReference = items.filter((i) => i.source.includes(' · ')).map((i) => ({ id: i.id, source: i.source }));
  return { note: 'Religious text inventory. Status pending = the Hanafi scholar has not reviewed it yet. Generated by tools/locks/extract-religious.mjs; never edit by hand.', items, unresolved, multiReference };
}

/** Check every locked item against the files now. Returns problems that name the id and show a short diff. */
export function verify(lock) {
  const FX = loadFX(); const problems = [];
  for (const it of lock.items) {
    let now;
    if (it.file === 'js/screens.js') now = textAt(FX, it.locator);
    else {
      const n = occurrenceCount(it.file, it.text);
      now = n > 0 ? it.text : undefined;
      if (it.file === 'js/app.js' && typeof it.occurrences === 'number' && n > 0 && n !== it.occurrences) {
        problems.push(`${it.id}: found ${n} occurrence(s) in ${it.file}, lock recorded ${it.occurrences}`);
      }
    }
    if (sha256(it.text) !== it.sha256) problems.push(`${it.id}: the lock file itself is inconsistent (text does not match its sha256)`);
    if (now === undefined) problems.push(`${it.id}: no longer found in ${it.file} (${it.locator}). locked: ${JSON.stringify(it.text.slice(0, 100))}`);
    else if (now !== it.text || sha256(now) !== it.sha256) problems.push(`${it.id}: text changed in ${it.file}\n        locked:  ${JSON.stringify(brief(it.text, now, 0))}\n        current: ${JSON.stringify(brief(it.text, now, 1))}`);
  }
  return problems;
}
function brief(a, b, side) { // a short window around the first difference
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const s = side ? b : a; return (i > 30 ? '...' : '') + s.slice(Math.max(0, i - 30), i + 50);
}
void readFile;
