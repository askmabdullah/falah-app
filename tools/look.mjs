// Quick visual run: node tools/look.mjs <outdir> [steps...]. Serves the app, opens it at 390x844,
// logs console errors, saves screenshots.
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import os from 'node:os';
import { start } from './serve.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW_CORE || 'D:/omen claude/falah-designs/node_modules/playwright-core');
const exe = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium-1194/chrome-win/chrome.exe');
const out = process.argv[2] || 'screenshots/look';
const server = start(5199);
const browser = await chromium.launch({ executablePath: exe });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'Asia/Karachi', locale: 'en-US' });
const page = await ctx.newPage();
const errs = [];
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', e => errs.push('pageerror: ' + e.message));
page.on('requestfailed', r => errs.push('failed: ' + r.url()));
page.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
const shot = async n => { await page.screenshot({ path: `${out}/${n}.png` }); console.log('shot', n); };
await page.goto('http://localhost:5199/');
await page.waitForTimeout(700); await shot('01-splash-wave');
await page.waitForTimeout(1300); await shot('02-splash-logo');
await page.waitForTimeout(1800); await shot('03-welcome');
globalThis.page = page; globalThis.shot = shot;
if (process.env.STEPS) { const m = await import(pathToFileURL(path.resolve(process.env.STEPS)).href); await m.default(page, shot); }
console.log('ERRORS:', errs.length ? '\n' + errs.join('\n') : 'none');
await browser.close(); process.exit(0);
