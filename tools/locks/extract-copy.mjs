// Copy lock: every user-visible string, extracted from the RUNNING app, into locks/copy/.
// Usage: node tools/locks/extract-copy.mjs [--write]. Without --write it re-extracts and diffs (exit 1 on any difference).
// It never edits, fixes or translates text: it only records what is there.
import { chromium, expect } from '@playwright/test';
import { tap, walkAll, SCENES as WALK } from '../../tests/helpers/app.mjs';
import { start } from '../serve.mjs';
import { stable, stringLiterals, visibleText, syncDir, report, repoRoot } from './lib.mjs';

const WRITE = process.argv.includes('--write');
const LANGS = ['en', 'ro', 'ur'];
const SCENES = ['s0', 's1', 's2', 's3', 's4', 'sCity', 's5', 'sHab', 'sRem', 's6', 'sAcc', 'sCode'];

const README = `# locks/copy

Every word a user can see, recorded byte for byte (UTF-8, LF, keys sorted).

| file | what it holds |
| --- | --- |
| onboarding.en.json, onboarding.ro.json, onboarding.ur.json | the \`T\` text table of js/onboarding.js in one language (\`table\`), the visible text of each onboarding scene of index.html after \`applyText()\` but before the step is visited (\`scenes\`), and the visible text of each scene while it is the active one during a real walk (\`scene.<id>\`) |
| screens.json | the visible text of every text-bearing field of every app screen in \`FX.scr\` (js/screens.js), keyed \`<b or r>.<screen id>.<field>\` (b = brothers, r = sisters; fields h = header, b = body, c = button and overlay copy). \`k\` (kind) and \`bg\` (a CSS gradient) hold no user text and are omitted. |
| app-strings.json | string literals in js/app.js, js/onboarding.js (outside \`T\`) and js/boot.js that look like user copy |

Produced by \`node tools/locks/extract-copy.mjs --write\` from the running app (Chromium, 390x844, fixed clock, Asia/Karachi).
CI runs \`node tools/locks/extract-copy.mjs\` (no flag): it re-extracts and fails on any difference. Nothing here is ever rewritten by CI.
Changing any of it needs the approver (the owner). Builders never write, fix or translate this text.

## Known gaps
- The \`scenes\` values are still taken once per language, before any step is visited, so text that is filled in only after the user arrives (for example the ready card on \`s6\`, or values typed into a field) stays at its default in \`scenes\`. The \`scene.<id>\` keys are the same scenes captured while they are active, during a real walk with taps, in each language. All 12 onboarding scenes (Welcome through the code step) are reached in English, Roman Urdu and Urdu without a network. The six-digit code itself is never typed, so \`scene.sCode\` is the code screen before any code is entered.
- Attributes such as aria-label and placeholder are not captured here (they are not visible text).
- UI copy in \`FX.today\`, \`st\`, \`cz\` and \`sheet\` that is not religious is not in this lock (only \`FX.scr\` plus the onboarding walk and the app-strings filter).
`;

const looksLikeCopy = (s) => {
  if (!/\p{L}/u.test(s)) return false;
  if (!(/\s/.test(s) || /^\p{Lu}/u.test(s))) return false;
  if (/^[.#\[@]/.test(s) || /^http/.test(s)) return false;
  if (/[{;]|=>|px|rgb/.test(s)) return false;
  if (/^[A-Z][A-Za-z]+\/[A-Z][A-Za-z_]+/.test(s)) return false; // time zone id
  if (/=\\?["']/.test(s)) return false; // HTML attribute markup
  if (/^[A-Za-z][A-Za-z0-9]*([-_][A-Za-z0-9]+)+$/.test(s)) return false; // kebab or snake id
  if (/^[a-z]+([A-Z][a-z0-9]*)+$/.test(s)) return false; // camelCase id
  return true;
};

export function appStrings() {
  const rows = [];
  for (const file of ['js/app.js', 'js/onboarding.js', 'js/boot.js']) {
    for (const { text, inT } of stringLiterals(file)) if (!inT && looksLikeCopy(text)) rows.push({ file, text });
  }
  const seen = new Set();
  return rows.filter((r) => { const k = r.file + '\0' + r.text; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.text < b.text ? -1 : a.text > b.text ? 1 : 0));
}

async function visibleOf(page, id) {
  const html = await page.evaluate((sid) => {
    const e = document.getElementById(sid);
    const c = e.cloneNode(true);
    c.querySelectorAll('style,script,svg').forEach((x) => x.remove());
    return c.innerHTML;
  }, id);
  return visibleText(html);
}

async function fromBrowser() {
  const server = await start(0);
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'en-US', timezoneId: 'Asia/Karachi', isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date('2026-03-15T13:00:00+05:00'));
    await page.goto(base);
    await page.waitForSelector('#s0.on', { timeout: 15000 });
    const T = await page.evaluate(() => T);
    const FXscr = await page.evaluate(() => FX.scr);
    const files = {};
    for (let l = 0; l < 3; l++) {
      const scenes = await page.evaluate(({ l, ids }) => {
        S.lang = l; applyText();
        const o = {};
        for (const id of ids) { const e = document.getElementById(id); const c = e.cloneNode(true); c.querySelectorAll('style,script,svg').forEach((x) => x.remove()); o[id] = c.innerHTML; }
        return o;
      }, { l, ids: SCENES });
      const table = {}; for (const k of Object.keys(T)) table[k] = T[k][l];
      const sc = {}; for (const id of SCENES) sc[id] = visibleText(scenes[id]);
      files[`onboarding.${LANGS[l]}.json`] = stable({ lang: LANGS[l], scenes: sc, table });
    }
    // Text of each scene while it is the active one, read during a real walk (real taps) in each language.
    for (let l = 0; l < 3; l++) {
      const wctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'en-US', timezoneId: 'Asia/Karachi', isMobile: true, hasTouch: true });
      const wp = await wctx.newPage();
      await wp.clock.setFixedTime(new Date('2026-03-15T13:00:00+05:00'));
      const got = {};
      await walkAll(wp, expect, async (n) => {
        if (n === 0 && l > 0) {
          await tap(wp, wp.locator('#seg button').nth(l));
          await expect(wp.locator('#s0.swapping')).toHaveCount(0, { timeout: 5000 });
        }
        if (WALK[n] === 's4') await wp.waitForTimeout(2500); // the distance counter counts up first
        await wp.waitForTimeout(400);
        got[`scene.${WALK[n]}`] = await visibleOf(wp, WALK[n]);
      }, { url: base });
      const f = `onboarding.${LANGS[l]}.json`;
      files[f] = stable({ ...JSON.parse(files[f]), ...got });
      await wctx.close();
    }
    const screens = {};
    const TEXT_FIELDS = ['h', 'b', 'c'];
    const NON_TEXT = new Set(['k', 'bg']);
    for (const side of Object.keys(FXscr)) for (const id of Object.keys(FXscr[side])) {
      const d = FXscr[side][id];
      for (const f of Object.keys(d)) {
        if (NON_TEXT.has(f)) continue;
        if (!TEXT_FIELDS.includes(f)) throw new Error(`FX.scr.${side}.${id} has an unexpected field "${f}": decide if it holds text`);
        if (typeof d[f] === 'string' && visibleText(d[f])) screens[`${side}.${id}.${f}`] = visibleText(d[f]);
      }
    }
    files['screens.json'] = stable(screens);
    return files;
  } finally { await browser.close(); server.close(); }
}

const files = await fromBrowser();
const strings = appStrings();
files['app-strings.json'] = stable(strings);
files['README.md'] = README;

if (WRITE) {
  syncDir('locks/copy', files, true);
  const n = (f) => Object.keys(JSON.parse(files[f])).length;
  for (const f of Object.keys(files)) if (f.endsWith('.json') && f !== 'app-strings.json') console.log(`${f}: ${f.startsWith('onboarding') ? Object.keys(JSON.parse(files[f]).table).length + ' table strings, ' + Object.keys(JSON.parse(files[f]).scenes).length + ' scenes, ' + Object.keys(JSON.parse(files[f])).filter((k) => k.startsWith('scene.')).length + ' walked scenes' : n(f) + ' keys'}`);
  console.log(`app-strings.json: ${strings.length} strings`);
  const pick = [...strings].sort(() => Math.random() - 0.5).slice(0, 30);
  console.log('30 random app strings:'); for (const r of pick) console.log(`  ${r.file}: ${JSON.stringify(r.text).slice(0, 110)}`);
  console.log('wrote locks/copy/');
} else {
  report('extract-copy', syncDir('locks/copy', files, false));
}
void repoRoot;
