// Renders the Falah arch mark to PNG icons with playwright-core + local Chromium.
// Usage: node tools/make-icons.mjs  (set PW_CORE to the playwright-core folder if needed)
import { createRequire } from 'node:module';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PW = process.env.PW_CORE || 'D:/omen claude/falah-designs/node_modules/playwright-core';
const { chromium } = require(PW);
const exe = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium-1194/chrome-win/chrome.exe');

import fs from 'node:fs';
// The Falah arch mark (logo/falah mark.svg from the design handoff) in black on white.
const MARK = process.env.MARK || path.join(root, '..', 'falah-handoff-ref', 'v2', 'falah-handoff', 'logo', 'falah mark.svg');
const src = fs.readFileSync(MARK, 'utf8');
const vb = src.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
const inner = src.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>/, '');
// scale = fraction of the icon width used by the mark
function svg(size, { radius, scale }) {
  const s = size * scale / Math.max(vb[2], vb[3]);
  const w = vb[2] * s, h = vb[3] * s, x = (size - w) / 2, y = (size - h) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="${radius * size}" fill="#FFFFFF"/><g transform="translate(${x} ${y}) scale(${s}) translate(${-vb[0]} ${-vb[1]})">${inner}</g></svg>`;
}
const jobs = [
  ['icon-192.png', 192, { radius: 0.22, scale: 0.56 }],
  ['icon-512.png', 512, { radius: 0.22, scale: 0.56 }],
  ['maskable-192.png', 192, { radius: 0, scale: 0.46 }],
  ['maskable-512.png', 512, { radius: 0, scale: 0.46 }],
  ['apple-touch-icon.png', 180, { radius: 0, scale: 0.56 }]
];
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [name, size, opt] of jobs) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg(size, opt)}</body></html>`);
  await page.locator('svg').screenshot({ path: path.join(root, 'icons', name), omitBackground: true });
  console.log('wrote', name);
}
fs.writeFileSync(path.join(root, 'icons', 'favicon.svg'), svg(64, { radius: 0.22, scale: 0.66 }));
console.log('wrote favicon.svg');
await browser.close();
