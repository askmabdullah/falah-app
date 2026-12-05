// Quick visual smoke: node tools/smoke.mjs [path] [outname] [lang] [dark]
import { createRequire } from 'node:module';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { start } from './serve.mjs';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = require(process.env.PW_CORE || 'C:/Users/askma/AppData/Local/Temp/claude/33f8a3d7bbd43d73/a2144023-9ccf-5319-a15d-b5006179b47b/scratchpad/pw/node_modules/playwright-core');
const exe = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium-1194/chrome-win/chrome.exe');
const server = await start(5199);
const browser = await chromium.launch({ executablePath: exe });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, timezoneId: 'Asia/Karachi', locale: 'en-US' });
const page = await ctx.newPage();
const errs = [];
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', e => errs.push('pageerror: ' + e.message));
const steps = (process.argv[2] || 'today').split(',');
await page.goto('http://127.0.0.1:5199/?debug=1');
await page.waitForTimeout(800);
for (const s of steps) {
  if (s.startsWith('eval:')) await page.evaluate(s.slice(5));
  else if (s.startsWith('click:')) await page.click(s.slice(6));
  else if (s.startsWith('shot:')) { await page.waitForTimeout(1600); await page.screenshot({ path: path.join(os.tmpdir(), 'falah-' + s.slice(5) + '.png') }); console.log('shot', path.join(os.tmpdir(), 'falah-' + s.slice(5) + '.png')); }
  else if (s.startsWith('wait:')) await page.waitForTimeout(+s.slice(5));
  else if (s.startsWith('full:')) { await page.waitForTimeout(1600); const h = await page.evaluate(() => document.querySelector('.content').scrollHeight); await page.setViewportSize({ width: 390, height: Math.min(h, 4000) }); await page.waitForTimeout(300); await page.screenshot({ path: path.join(os.tmpdir(), 'falah-' + s.slice(5) + '.png') }); await page.setViewportSize({ width: 390, height: 844 }); console.log('full', path.join(os.tmpdir(), 'falah-' + s.slice(5) + '.png')); }
}
console.log('console:', errs.length ? errs.join('\n') : 'clean');
await browser.close(); server.close();
