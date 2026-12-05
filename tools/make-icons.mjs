// Renders the Falah arch logo to PNG icons with playwright-core + local Chromium.
// Usage: node tools/make-icons.mjs  (set PW_CORE to the playwright-core folder if needed)
import { createRequire } from 'node:module';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PW = process.env.PW_CORE || 'C:/Users/askma/AppData/Local/Temp/claude/33f8a3d7bbd43d73/a2144023-9ccf-5319-a15d-b5006179b47b/scratchpad/pw/node_modules/playwright-core';
const { chromium } = require(PW);
const exe = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium-1194/chrome-win/chrome.exe');

const grad = '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0894FF"/><stop offset=".4" stop-color="#C959DD"/><stop offset=".7" stop-color="#FF2E54"/><stop offset="1" stop-color="#FF9004"/></linearGradient></defs>';
const arch = '<path d="M11 37V21a11 11 0 0 1 22 0v16" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><circle cx="22" cy="29" r="3.6" fill="url(#g)"/>';
// logo box is 44x44; scale = fraction of icon used by the logo
function svg(size, { radius, scale }) {
  const s = size * scale / 44, off = (size - 44 * s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${grad}<rect width="${size}" height="${size}" rx="${radius * size}" fill="#0A0A0A"/><g transform="translate(${off} ${off + size * 0.02}) scale(${s})">${arch}</g></svg>`;
}
const jobs = [
  ['icon-192.png', 192, { radius: 0.22, scale: 0.78 }],
  ['icon-512.png', 512, { radius: 0.22, scale: 0.78 }],
  ['maskable-192.png', 192, { radius: 0, scale: 0.62 }],
  ['maskable-512.png', 512, { radius: 0, scale: 0.62 }],
  ['apple-touch-icon.png', 180, { radius: 0, scale: 0.72 }]
];
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [name, size, opt] of jobs) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg(size, opt)}</body></html>`);
  await page.locator('svg').screenshot({ path: path.join(root, 'icons', name), omitBackground: true });
  console.log('wrote', name);
}
await browser.close();
