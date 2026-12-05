// End-to-end checks with playwright-core at 390x844, DPR 1. Usage: node tools/test.mjs
import { createRequire } from 'node:module';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { start } from './serve.mjs';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = require(process.env.PW_CORE || 'C:/Users/askma/AppData/Local/Temp/claude/33f8a3d7bbd43d73/a2144023-9ccf-5319-a15d-b5006179b47b/scratchpad/pw/node_modules/playwright-core');
const adhan = require(path.join(root, 'js/vendor/adhan-4.4.3.umd.min.js'));
const exe = path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium-1194/chrome-win/chrome.exe');
const PORT = 5188, BASE = 'http://127.0.0.1:' + PORT + '/';
const shots = path.join(root, 'screenshots');
fs.mkdirSync(shots, { recursive: true });

const results = [];
function check(name, ok, detail = '') { results.push({ name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? '  — ' + detail : '')); }
const errors = [];
function watch(page, label) {
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(label + ' ' + m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errors.push(label + ' pageerror: ' + e.message));
}
const settle = (p, ms = 1500) => p.waitForTimeout(ms);
async function tab(page, name) { await page.click('.tabbar [data-arg=' + name + ']'); await settle(page, 300); }

const server = await start(PORT);
const browser = await chromium.launch({ executablePath: exe });
const ctxOpts = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, timezoneId: 'Asia/Karachi', locale: 'en-US', serviceWorkers: 'allow' };
const shots2 = path.join(root, 'screenshots/v2');
fs.mkdirSync(shots2, { recursive: true });

/* most suites test the app itself, so they skip the first-run journey */
async function newCtx(extra = {}, settings = {}) {
  const c = await browser.newContext({ ...ctxOpts, ...extra });
  await c.addInitScript(s => {
    try { const k = 'falah.v1'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ v: 1, settings: Object.assign({ onboarded: true }, s) })); } catch (e) {}
  }, settings);
  return c;
}
/* a brand-new phone: setup runs */
async function freshCtx(settings = null, extra = {}) {
  const c = await browser.newContext({ ...ctxOpts, ...extra });
  if (settings) await c.addInitScript(s => { try { localStorage.setItem('falah.v1', JSON.stringify({ v: 1, settings: s })); } catch (e) {} }, settings);
  return c;
}

try {
  /* ---------- 1. Today with real Lahore times ---------- */
  const ctx = await newCtx();
  const page = await ctx.newPage(); watch(page, '[main]');
  await page.goto(BASE); await settle(page);
  const shown = await page.$$eval('.trow .tright', els => els.map(e => e.textContent.trim()));
  const fmt = d => { let h = d.getHours(), m = d.getMinutes(), ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + String(m).padStart(2, '0') + ' ' + ap; };
  // expected: adhan in node, Karachi + Hanafi, for the app's prayer day (process TZ forced to Asia/Karachi below)
  const pd = await page.evaluate(() => { const P = window.Falah.Prayer; return P.prayerDay(new Date()); });
  const [y, mo, d] = pd.split('-').map(Number);
  const p = adhan.CalculationMethod.Karachi(); p.madhab = adhan.Madhab.Hanafi;
  const pt = new adhan.PrayerTimes(new adhan.Coordinates(31.5204, 74.3587), new Date(y, mo - 1, d, 12), p);
  const exp = [pt.fajr, pt.dhuhr, pt.asr, pt.maghrib, pt.isha].map(fmt);
  check('Today shows 5 prayer times for Lahore (Karachi method, Hanafi)', JSON.stringify(shown) === JSON.stringify(exp), 'shown ' + shown.join(', ') + ' | expected ' + exp.join(', '));
  const sunrise = await page.textContent('.sunrow .tright');
  check('Sunrise divider shown', sunrise.trim() === fmt(pt.sunrise), sunrise.trim());
  const pill = await page.textContent('.sechead .mpill');
  check('Date + Hijri label present', /·\s*\d+\s+\S+/.test(pill), pill.trim());
  const hasNow = await page.$('.nowc .count');
  check('Now/next card with live countdown', !!hasNow);
  const t1 = await page.textContent('.nowc .count .num'); await page.waitForTimeout(2100); const t2 = await page.textContent('.nowc .count .num');
  check('Countdown ticks', t1 !== t2, t1 + ' -> ' + t2);
  await page.screenshot({ path: path.join(shots, '01-today-light.png') });

  /* ---------- 2. Mark a prayer, persists after reload ---------- */
  /* re-resolve the selector when clicking: the live clock can re-render between the two */
  const markSel = (await page.$('.nowc [data-act=openMark]')) ? '.nowc [data-act=openMark]' : '.trow.st-untracked, .trow.st-missed';
  let target = await page.$(markSel);
  let idx = target ? +(await target.getAttribute('data-i')) : -1;
  if (idx >= 0) {
    await page.click(markSel); await settle(page, 700);
    const sheetOpen = await page.$('.sheet .wtiles');
    check('Mark sheet opens with Masjid/Home/Alone', !!sheetOpen || !!(await page.$('.sheet .qzinfo')));
    const sheetText = await page.textContent('.sheet');
    if (sheetOpen) {
      check('Mark sheet has 27x hadith and on time/late', /27×/.test(sheetText) && /On time/.test(sheetText) && /Late/.test(sheetText));
      await page.click('.sheet [data-arg=home]');
      await settle(page, 600);
      await page.screenshot({ path: path.join(shots, '04-mark-sheet.png') });
    }
    const btn = (await page.textContent('.sheet [data-act=saveMark]')).trim();
    check('Save button says just "Save"', btn === 'Save', btn);
    check('Mark sheet has no points', !/noor|\+\d|points/i.test(sheetText));
    await page.click('.sheet [data-act=saveMark]'); await settle(page, 800);
    const cel = await page.$('.ov.cel');
    check('Celebration shows after marking', !!cel);
    if (cel) { const ct = await page.textContent('.ov.cel'); check('Celebration has no points', !/noor|\+10|\+20|\+25|points|level/i.test(ct)); await page.click('[data-act=celNext]'); await settle(page, 400); while (await page.$('[data-act=celNext]')) { await page.click('[data-act=celNext]'); await settle(page, 300); } }
    const before = await page.getAttribute('.trow[data-i="' + idx + '"]', 'class');
    await page.reload(); await settle(page);
    const after = await page.getAttribute('.trow[data-i="' + idx + '"]', 'class');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('falah.v1')).marks);
    const st = c => (c.match(/st-w+/) || [''])[0];
    check('Marked prayer persists after reload', /st-(jamaat|prayed|qaza)/.test(after) && st(before) === st(after) && Object.keys(stored).length > 0, after);
  } else check('Found a prayer to mark', false);

  /* ---------- manifest + service worker ---------- */
  const man = await page.evaluate(async () => { const l = document.querySelector('link[rel=manifest]'); const r = await fetch(l.href); return { ct: r.headers.get('content-type'), j: await r.json() }; });
  check('manifest.json loads (name Falah, standalone, icons)', man.j.name === 'Falah' && man.j.short_name === 'Falah' && man.j.display === 'standalone' && man.j.icons.length >= 4, man.ct);
  const icons = await page.evaluate(async () => { const out = []; for (const u of ['icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png']) { const r = await fetch(u); out.push(u + ':' + r.status); } return out; });
  check('Icons reachable', icons.every(s => s.endsWith(':200')), icons.join(' '));
  const sw = await page.evaluate(async () => { if (!('serviceWorker' in navigator)) return 'unsupported'; const r = await Promise.race([navigator.serviceWorker.ready, new Promise(res => setTimeout(() => res(null), 8000))]); return r && r.active ? r.active.state + ' ' + r.active.scriptURL : 'not ready'; });
  check('Service worker registers and activates', /activated|activating/.test(sw), sw);
  const cached = await page.evaluate(async () => { const ks = await caches.keys(); const c = await caches.open(ks[0]); return ks[0] + ':' + (await c.keys()).length; });
  check('App shell cached', /falah-v[0-9.]+:\d+/.test(cached) && +cached.split(':')[1] >= 25, cached);
  await ctx.setOffline(true); await page.reload(); await settle(page, 1200);
  check('Works offline after first load', !!(await page.$('.trow')));
  await ctx.setOffline(false);

  /* ---------- Settings screenshot ---------- */
  await tab(page, 'more'); await page.click('.rows [data-act=goSettings]'); await settle(page);
  await page.screenshot({ path: path.join(shots, '05-settings.png') });
  check('Settings has App lock info row + export/import', /App lock comes with the Android app/.test(await page.textContent('#app')) && !!(await page.$('[data-act=export]')) && !!(await page.$('#fimport')));

  /* ---------- Istiqamah: no points / levels ---------- */
  await tab(page, 'istiqamah'); await settle(page);
  await page.screenshot({ path: path.join(shots, '03-istiqamah.png') });
  let allText = '';
  for (const tname of ['today', 'masjid', 'circle', 'istiqamah', 'more']) { await tab(page, tname); allText += ' ' + await page.textContent('#app'); }
  allText = allText.replace(/Masjid Noor|مسجد نور/g, '');
  const bad = allText.match(/\bnoor\b|\blevel\b|\bxp\b|\+10\b|\+20\b|\+25\b|\bpoints?\b(?! anywhere)|qaim/ig);
  check('No Noor/levels/XP/points/Qaim anywhere in the 5 tabs (sample "Masjid Noor" name excluded)', !bad, bad ? bad.join(',') : '');
  await tab(page, 'istiqamah');
  const ist = await page.textContent('#app');
  check('Istiqamah has sky, streak, jamaat week, Fajr run, Manzilein 7/40/100/365', /Your sky/.test(ist) && /day streak/.test(ist) && /jamaat this week/.test(ist) && /Fajr on time/.test(ist) && /Manzilein/.test(ist) && ['7 days', '40 days', '100 days', '365 days'].every(s => ist.includes(s)));
  check('Tab is named Istiqamah', (await page.textContent('.tab.on')).includes('Istiqamah'));

  /* ---------- Urdu RTL ---------- */
  await tab(page, 'more'); await page.click('.rows [data-act=goSettings]'); await settle(page, 300);
  await page.click('[data-act=lang][data-arg=ur]'); await settle(page, 300);
  await tab(page, 'today'); await settle(page);
  const rtl = await page.evaluate(() => ({ html: document.documentElement.dir, app: document.getElementById('app').dir, lang: document.documentElement.lang, font: getComputedStyle(document.querySelector('.hgreet')).fontFamily, dirGoal: getComputedStyle(document.querySelector('.hgreet')).direction, tab0: document.querySelector('.tab').getBoundingClientRect().left }));
  check('Urdu flips to RTL', rtl.html === 'rtl' && rtl.app === 'rtl' && rtl.lang === 'ur' && rtl.dirGoal === 'rtl' && /Nastaliq/.test(rtl.font) && rtl.tab0 > 200, JSON.stringify(rtl));
  await page.screenshot({ path: path.join(shots, '02-today-urdu.png') });
  for (const tname of ['masjid', 'circle', 'istiqamah', 'more']) { await tab(page, tname); }
  await page.screenshot({ path: path.join(shots, '07-more-urdu.png') });
  await tab(page, 'istiqamah'); await settle(page); await page.screenshot({ path: path.join(shots, '08-istiqamah-urdu.png') });

  /* ---------- Dark mode ---------- */
  await tab(page, 'more'); await page.click('.rows [data-act=goSettings]'); await settle(page, 300);
  await page.click('[data-act=lang][data-arg=en]'); await settle(page, 300);
  await page.click('[data-act=setDark][data-arg="1"]'); await settle(page, 300);
  await tab(page, 'today'); await settle(page);
  const dark = await page.evaluate(() => ({ cls: document.getElementById('app').className, bg: getComputedStyle(document.getElementById('app')).backgroundColor, tc: document.querySelector('meta[name=theme-color]').content }));
  check('Dark mode applies', /dark/.test(dark.cls) && dark.bg === 'rgb(10, 10, 10)' && dark.tc === '#0A0A0A', JSON.stringify(dark));
  await page.screenshot({ path: path.join(shots, '06-today-dark.png') });
  await page.reload(); await settle(page);
  check('Dark mode persists after reload', /dark/.test(await page.getAttribute('#app', 'class')));

  /* ---------- tap targets >= 44px (all tabs, light) ---------- */
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('falah.v1')); d.settings.dark = false; localStorage.setItem('falah.v1', JSON.stringify(d)); });
  await page.reload(); await settle(page);
  const small = [];
  for (const tname of ['today', 'masjid', 'circle', 'istiqamah', 'more']) {
    await tab(page, tname); await settle(page, 900);
    const s = await page.$$eval('#app button, #app a, #app label.btn2, #app select, #app input:not(.vh)', els => els.filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.width < 44 || r.height < 44) && !e.closest('.preview'); }).map(e => (e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)));
    s.forEach(x => small.push(tname + ': ' + x));
  }
  check('Tap targets ≥ 44px', small.length === 0, small.slice(0, 12).join(' | '));
  await ctx.close();

  /* ---------- 3. Missed prayer becomes qaza (debug panel) ---------- */
  const ctx2 = await newCtx();
  const pg = await ctx2.newPage(); watch(pg, '[debug]');
  await pg.goto(BASE + '?debug=1'); await settle(pg, 800);
  await pg.click('.dbgbtn'); await pg.click('[data-act=dbgReset]'); await settle(pg, 300);
  await pg.click('.dbgbtn'); await pg.click('[data-act=dbgJump][data-arg="0"]'); await settle(pg, 600);
  const fajrNow = await pg.getAttribute('.trow[data-i="0"]', 'class');
  check('Debug jump: Fajr is now', /st-(now|ending)/.test(fajrNow), fajrNow);
  await pg.click('.dbgbtn'); await pg.click('[data-act=dbgJump][data-arg="1"]'); await settle(pg, 600);
  const fajrMissed = await pg.getAttribute('.trow[data-i="0"]', 'class');
  check('Unmarked Fajr becomes missed when Dhuhr starts', /st-missed/.test(fajrMissed), fajrMissed);
  check('Istiqamah tab shows qaza dot', !!(await pg.$('.tabbar .tdot')));
  await tab(pg, 'istiqamah'); await pg.click('.qzcard'); await settle(pg, 500);
  const qrows = await pg.$$eval('.mlist .mrow', els => els.map(e => e.textContent));
  check('Missed Fajr is in the qaza list', qrows.length >= 1 && /Fajr/.test(qrows[0]), qrows.join(' | '));
  await pg.click('.mlist [data-act=qazaOpen]'); await settle(pg, 400);
  await pg.click('.sheet [data-act=saveMark]'); await settle(pg, 600);
  while (await pg.$('[data-act=celNext]')) { await pg.click('[data-act=celNext]'); await settle(pg, 300); }
  const qrows2 = await pg.$$eval('.mlist .mrow', els => els.map(e => e.textContent));
  check('Making it up removes it from the qaza list', qrows2.length === qrows.length - 1 && !qrows2.some(x => /Fajr/.test(x)), qrows2.join(' | '));
  await tab(pg, 'today');
  check('Fajr shows as qaza made up', /st-qaza/.test(await pg.getAttribute('.trow[data-i="0"]', 'class')));
  /* last 20 min state */
  await pg.click('.dbgbtn'); await pg.click('[data-act=dbgEnding]'); await settle(pg, 500);
  check('Last 20 min state', !!(await pg.$('.nowc.ending')));
  /* day complete + manzil */
  await pg.click('.dbgbtn'); await pg.click('[data-act=dbgReset]'); await settle(pg, 300);
  await pg.click('.dbgbtn'); await pg.click('[data-act=dbgSeed]'); await settle(pg, 300);
  await pg.click('.dbgbtn'); await pg.click('[data-act=dbgDayDone]'); await settle(pg, 900);
  check('Celebration after Isha', !!(await pg.$('.ov.cel')));
  await pg.click('[data-act=celNext]'); await settle(pg, 1800);
  const dd = await pg.$('.ov.dd .skyc');
  check('Day complete shows the sky filling', !!dd);
  await pg.screenshot({ path: path.join(shots, '09-day-complete.png') });
  await pg.click('[data-act=celNext]'); await settle(pg, 1500);
  const calm = await pg.$('.ov.calm');
  const calmText = calm ? await pg.textContent('.ov.calm') : '';
  check('7-day manzil shows calm card with dua + qubool', !!calm && /Allah/.test(calmText) && /7/.test(calmText) && !/level|noor|points/i.test(calmText), calmText.slice(0, 80));
  await pg.screenshot({ path: path.join(shots, '10-manzil.png') });
  await pg.click('[data-act=celNext]'); await settle(pg, 400);
  const streak = await pg.textContent('.strk b');
  check('Streak = 7 after 7 full days', streak.trim() === '7', streak);
  await ctx2.close();

  /* ---------- 4. The setup journey, end to end on a new phone ---------- */
  const ctx3 = await freshCtx(null, { deviceScaleFactor: 2 });
  const p3 = await ctx3.newPage(); watch(p3, '[setup]');
  await p3.goto(BASE); await settle(p3, 400);
  const stepNow = () => p3.evaluate(() => window.Falah.Onboard.active() ? window.Falah.Onboard.step() : 'HOME');
  const shot2 = n => p3.screenshot({ path: path.join(shots2, n) });
  check('Setup opens on the splash screen', (await stepNow()) === 'splash' && !!(await p3.$('.osplash')), await stepNow());
  await shot2('01-splash.png');
  await settle(p3, 1700);
  check('Splash auto-advances to Welcome', (await stepNow()) === 'welcome', await stepNow());
  await p3.click('[data-oact=start]'); await settle(p3, 450);
  await shot2('02-country.png');
  const firstC = await p3.$$eval('.ocrow', els => els.slice(0, 3).map(e => e.getAttribute('data-arg') + ':' + e.getAttribute('aria-pressed')));
  check('Country step: Pakistan first and pre-highlighted', firstC[0] === 'PK:true' && firstC[1] === 'IN:false', firstC.join(' '));
  await p3.fill('[data-oin=csearch]', 'saudi'); await settle(p3, 350);
  const found = await p3.$$eval('.ocrow', els => els.map(e => e.getAttribute('data-arg')));
  check('Country search filters the list', found.length === 1 && found[0] === 'SA', found.join(','));
  await p3.fill('[data-oin=csearch]', ''); await settle(p3, 350);
  await p3.click('[data-oact=country][data-arg=PK]'); await settle(p3, 400);
  await shot2('03-signup-choice.png');
  const chTxt = await p3.textContent('.ocards');
  const firstCard = (await p3.$$eval('.ocard', els => els.map(e => e.getAttribute('data-arg') + ':' + (e.querySelector('.obadge') ? 'badge' : '-'))));
  check('Sign-up choice: WhatsApp first with Recommended for Pakistan, Telegram second, email link below',
    firstCard[0] === 'whatsapp:badge' && firstCard[1] === 'telegram:-' && /WhatsApp/.test(chTxt) && !!(await p3.$('[data-oact=channel][data-arg=email]')), firstCard.join(' '));
  await p3.click('[data-oact=channel][data-arg=whatsapp]'); await settle(p3, 400);
  await shot2('04-phone.png');
  const dial = (await p3.textContent('.odial')).trim();
  await p3.click('[data-oact=sendCode]'); await settle(p3, 350);
  check('Phone step prefills +92 and refuses an empty number', dial === '+92' && (await stepNow()) === 'dest' && !!(await p3.$('.oerr')), dial + ' ' + await stepNow());
  await p3.fill('[data-oin=phone]', '3001234567');
  await p3.click('[data-oact=sendCode]'); await settle(p3, 450);
  await shot2('05-otp.png');
  const otpTxt = await p3.textContent('.obody');
  const boxes = (await p3.$$('[data-otp]')).length;
  const demoBanner = (await p3.$('.odemo')) ? await p3.textContent('.odemo') : '';
  const demoCode = (demoBanner.match(/(\d{6})/) || [])[1];
  check('OTP: six boxes, "Check your WhatsApp", demo banner and a resend countdown',
    boxes === 6 && /Check your WhatsApp/.test(otpTxt) && /Demo/.test(demoBanner) && !!demoCode && /Resend in/.test(otpTxt), 'boxes ' + boxes + ' code ' + demoCode);
  await p3.click('[data-otp="0"]'); await p3.keyboard.type('1');
  const focused = await p3.evaluate(() => document.activeElement.getAttribute('data-otp'));
  check('OTP boxes auto-advance as you type', focused === '1', 'focus on box ' + focused);
  await p3.keyboard.type('11111'); await settle(p3, 450);
  check('A wrong code is refused and the boxes clear', (await stepNow()) === 'otp' && !!(await p3.$('.oerr')), await stepNow());
  await p3.click('[data-otp="0"]'); await p3.keyboard.type(demoCode); await settle(p3, 500);
  check('The demo code is accepted and setup moves on to the name', (await stepNow()) === 'name', await stepNow());
  await shot2('06-name.png');
  await p3.fill('[data-oin=name]', 'Bilal');
  await p3.click('[data-oact=nameNext]'); await settle(p3, 400);
  await shot2('07-gender.png');
  await p3.click('[data-oact=gender][data-arg=woman]'); await settle(p3, 400);
  check('Choice screens auto-advance with no Next button', (await stepNow()) === 'age' && !(await p3.$('.obody [data-oact=gender]')), await stepNow());
  await p3.click('[data-oact=age][data-arg="1"]'); await settle(p3, 250);
  await p3.click('[data-oact=ageNext]'); await settle(p3, 400);
  await shot2('08-madhab.png');
  /* resume: close the app halfway and come back */
  await p3.reload(); await settle(p3, 900);
  const resumed = await p3.evaluate(() => { const d = JSON.parse(localStorage.getItem('falah.v1')); return { step: window.Falah.Onboard.step(), name: d.onboard.data.name, gender: d.onboard.data.gender, age: d.onboard.data.age }; });
  check('Setup resumes on the same step after a reload, answers kept', resumed.step === 'fiqh' && resumed.name === 'Bilal' && resumed.gender === 'woman' && resumed.age === 26, JSON.stringify(resumed));
  await p3.click('[data-oact=fiqh][data-arg=Hanafi]'); await settle(p3, 400);
  await shot2('09-habit.png');
  await p3.click('[data-oact=habit][data-arg=most]'); await settle(p3, 400);
  await p3.click('[data-oact=hardest][data-arg=fajr]'); await settle(p3, 400);
  const goalNextDisabled = await p3.$eval('[data-oact=goalNext]', e => e.disabled);
  await p3.click('[data-oact=goal][data-arg=ontime]'); await settle(p3, 250);
  await p3.click('[data-oact=goal][data-arg=qaza]'); await settle(p3, 250);
  await p3.click('[data-oact=goalNext]'); await settle(p3, 400);
  check('Goal step is multi-select with a Next button', goalNextDisabled === true && (await stepNow()) === 'location', await stepNow());
  await p3.click('[data-oact=pickCity]'); await settle(p3, 300);
  await p3.click('[data-oact=city][data-arg=lahore]'); await settle(p3, 300);
  await p3.click('[data-oact=next]'); await settle(p3, 400);
  check('Masjid step offers Add now / Later', (await stepNow()) === 'masjid' && !!(await p3.$('[data-oact=masjidNow]')), await stepNow());
  await p3.click('[data-oact=next]'); await settle(p3, 400);
  check('Women see the private step, worded with care', (await stepNow()) === 'private' && /private/i.test(await p3.textContent('.obody')), await stepNow());
  await p3.click('[data-oact=haiz][data-arg=no]'); await settle(p3, 450);
  let atCatch = (await stepNow()) === 'catchup';
  if (atCatch) {
    await shot2('10-catchup.png');
    const rows = await p3.$$eval('[data-oact=catch]', els => els.map(e => e.getAttribute('data-arg')));
    const ticked = await p3.$$eval('.obox2.on', els => els.length);
    check('Catch-up lists only prayers whose window ended today, none pre-ticked', rows.length > 0 && ticked === 0, 'rows ' + rows.join(','));
    await p3.click('[data-oact=catch][data-arg="' + rows[0] + '"]'); await settle(p3, 250);
    await p3.click('[data-oact=next]'); await settle(p3, 400);
    const marked = await p3.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('falah.v1')).marks).length);
    check('Catch-up step reached the Done screen', (await stepNow()) === 'done', await stepNow() + ' marks-before-finish ' + marked);
  } else {
    check('Catch-up step skipped (no prayer window has ended yet today)', (await stepNow()) === 'done', await stepNow());
  }
  await p3.click('[data-oact=finish]'); await settle(p3, 800);
  const saved = await p3.evaluate(() => { const d = JSON.parse(localStorage.getItem('falah.v1')); return { on: d.settings.onboarded, p: d.profile, marks: Object.keys(d.marks).length, name: d.settings.name, method: d.settings.method }; });
  check('Setup completes: profile saved, home opens',
    saved.on === true && saved.p.name === 'Bilal' && saved.p.gender === 'woman' && saved.p.hardest === 'fajr' && saved.p.goals.length === 2 && saved.p.country === 'PK' && saved.method === 'Karachi' && (await stepNow()) === 'HOME' && !!(await p3.$('.trow')), JSON.stringify(saved.p));
  if (atCatch) check('Catch-up ticks are marked as prayed', saved.marks === 1 && !!(await p3.$('.trow .tchip.dn')), 'marked days ' + saved.marks);

  /* ---------- 5. The decluttered Today ---------- */
  const home = await p3.evaluate(() => ({
    five: document.querySelectorAll('.five, .fv').length,
    strips: document.querySelectorAll('.trow').length,
    chips: document.querySelectorAll('.trow .tchip').length,
    greet: (document.querySelector('.hgreet') || {}).textContent,
    streakChip: !!document.querySelector('.hhead .strk.chip'),
    jline: document.querySelectorAll('.jline').length,
    inforows: document.querySelectorAll('.irow').length,
    sections: document.querySelectorAll('#app .sec.card').length,
    link: !!document.querySelector('[data-act=goHome]')
  }));
  check('Today shows prayer status exactly once: capsule strip gone, chips only in the times card',
    home.five === 0 && home.strips === 5 && home.chips >= 1 && home.inforows === 0, JSON.stringify(home));
  check('Slim header: greeting with the name, streak chip, one jamaat line, customise link',
    /Assalamu alaikum, Bilal/.test(home.greet || '') && home.streakChip && home.jline === 1 && home.link, home.greet);
  await p3.screenshot({ path: path.join(shots2, '11-today-light.png') });

  /* ---------- 6. Customise home ---------- */
  await tab(p3, 'more'); await p3.click('[data-act=goHome]'); await settle(p3, 500);
  await shot2('13-customise-home.png');
  const secRows = await p3.$$eval('.hrow', els => els.map(e => e.getAttribute('data-sec')));
  check('Customise home lists the five optional sections with toggles and arrows',
    secRows.join(',') === 'light,quests,qaza,nextGlance,week' && (await p3.$$('[data-act=homeToggle]')).length === 5 && (await p3.$$('[data-act=homeMove]')).length === 10, secRows.join(','));
  await p3.click('[data-act=homeToggle][data-arg=light]'); await settle(p3, 300);
  await p3.click('[data-act=homeToggle][data-arg=week]'); await settle(p3, 300);
  await tab(p3, 'today'); await settle(p3, 500);
  const shownSecs = await p3.evaluate(() => [...document.querySelectorAll('.lightc, .hwk')].map(e => e.className.split(' ').pop()));
  check('Switching a section on shows it on Today', shownSecs.length === 2 && !!(await p3.$('.lightc')), shownSecs.join(','));
  await tab(p3, 'more'); await p3.click('[data-act=goHome]'); await settle(p3, 400);
  await p3.click('[data-act=homeMove][data-arg="light|1"]'); await settle(p3, 300);
  await p3.reload(); await settle(p3, 900);
  const order = await p3.evaluate(() => JSON.parse(localStorage.getItem('falah.v1')).settings.home);
  await tab(p3, 'today'); await settle(p3, 500);
  const domOrder = await p3.evaluate(() => [...document.querySelectorAll('.lightc, .hwk')].map(e => (e.classList.contains('lightc') ? 'light' : 'week')));
  check('Reordering a section persists through a reload and changes the order on Today',
    order.order[0] === 'quests' && order.order[1] === 'light' && order.hidden.indexOf('light') < 0 && domOrder.join(',') === 'light,week', JSON.stringify(order.order) + ' dom ' + domOrder.join(','));

  /* ---------- 7. Settings → Profile, and Ja'fari times ---------- */
  await tab(p3, 'more'); await p3.click('[data-act=goProfile]'); await settle(p3, 600);
  await shot2('14-profile.png');
  const prof = await p3.textContent('#app');
  check('Profile screen holds every setup answer plus Run setup again',
    /Country/.test(prof) && /Gender/.test(prof) && /Fiqh/.test(prof) && /Hardest prayer/.test(prof) && /Your goals/.test(prof) && !!(await p3.$('[data-act=runSetup]')));
  await tab(p3, 'today'); await settle(p3, 400);
  const beforeJ = await p3.$$eval('.trow .tright', els => els.map(e => e.textContent.trim()));
  await tab(p3, 'more'); await p3.click('[data-act=goProfile]'); await settle(p3, 400);
  await p3.click('[data-act=pfFiqh][data-arg=Jafari]'); await settle(p3, 500);
  const afterSet = await p3.evaluate(() => { const s = JSON.parse(localStorage.getItem('falah.v1')).settings; return { fiqh: s.fiqh, method: s.method, combined: s.combined }; });
  await tab(p3, 'today'); await settle(p3, 500);
  const afterJ = await p3.$$eval('.trow .tright', els => els.map(e => e.textContent.trim()));
  check('Ja’fari switches to the Tehran calculation and changes the computed times',
    afterSet.fiqh === 'Jafari' && afterSet.method === 'Tehran' && afterSet.combined === true && JSON.stringify(beforeJ) !== JSON.stringify(afterJ) && !!(await p3.$('.tl.comb')),
    beforeJ.join(',') + ' -> ' + afterJ.join(','));
  const combNote = await p3.textContent('#app');
  check('Ja’fari shows the combined view note and still tracks five prayers',
    /Zuhr \+ Asr/.test(combNote) && (await p3.$$('.trow')).length === 5);
  await tab(p3, 'more'); await p3.click('[data-act=goProfile]'); await settle(p3, 400);
  await p3.click('[data-act=pfFiqh][data-arg=Hanafi]'); await settle(p3, 400);

  /* ---------- 8. The women's private pause protects the streak ---------- */
  await p3.evaluate(() => {
    const k = 'falah.v1', d = JSON.parse(localStorage.getItem(k)), P = window.Falah.Prayer;
    const today = P.prayerDay(new Date());
    d.marks = {};
    for (let n = 1; n <= 6; n++) {
      const key = P.addDays(today, -n), w = P.windows(key);
      d.marks[key] = {};
      P.KEYS.forEach((pk, i) => { d.marks[key][pk] = { s: 'prayed', at: w[i].start.getTime() + 6e5, where: 'alone', late: false }; });
    }
    delete d.marks[P.addDays(today, -1)];                 // yesterday: nothing prayed
    d.startTs = P.windows(P.addDays(today, -6))[0].start.getTime();
    d.pauses = [];
    localStorage.setItem(k, JSON.stringify(d));
  });
  await p3.reload(); await settle(p3, 900);
  const streakBroken = (await p3.textContent('.hhead .strk b')).trim();
  await p3.evaluate(() => {
    const k = 'falah.v1', d = JSON.parse(localStorage.getItem(k)), P = window.Falah.Prayer;
    const y = P.addDays(P.prayerDay(new Date()), -1);
    d.pauses = [{ reason: 'haiz', from: y, to: y }];       // the private pause covers that day
    localStorage.setItem(k, JSON.stringify(d));
  });
  await p3.reload(); await settle(p3, 900);
  const streakKept = (await p3.textContent('.hhead .strk b')).trim();
  const qazaAfter = await p3.evaluate(() => document.querySelectorAll('.trow.st-missed').length);
  check('A day inside the private pause does not break the streak', streakBroken === '0' && streakKept === '5', 'without pause ' + streakBroken + ', with pause ' + streakKept);
  await tab(p3, 'more'); await p3.click('.rows [data-act=goSettings]'); await settle(p3, 500);
  const setTxt = await p3.textContent('#app');
  check('Women’s mode pause is unlocked in Settings by the gender answer', /Women’s mode/.test(setTxt) && !!(await p3.$('[data-act=pause][data-arg=haiz]')), 'missed rows today ' + qazaAfter);

  /* ---------- 9. tap targets on the new screens ---------- */
  const small2 = [];
  for (const [label, open] of [['customise', '[data-act=goHome]'], ['profile', '[data-act=goProfile]']]) {
    await tab(p3, 'more'); await p3.click(open); await settle(p3, 700);
    const s = await p3.$$eval('#app button:not(:disabled), #app a, #app select, #app input:not(.vh)', els => els.filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.width < 44 || r.height < 44); }).map(e => (e.className || e.tagName) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)));
    s.forEach(x => small2.push(label + ': ' + x));
  }
  await ctx3.close();

  /* ---------- 10. Urdu RTL through setup ---------- */
  const ctx4 = await freshCtx({ lang: 'ur', onboarded: false }, { deviceScaleFactor: 2 });
  const p4 = await ctx4.newPage(); watch(p4, '[setup-ur]');
  await p4.goto(BASE); await settle(p4, 2000);
  await p4.click('[data-oact=start]'); await settle(p4, 450);
  const urdu = [];
  const grabRtl = async name => {
    const r = await p4.evaluate(() => {
      const b = document.querySelector('.obody'), t = document.querySelector('.otitle, .owordmark');
      return { html: document.documentElement.dir, app: document.getElementById('app').dir, dir: getComputedStyle(b).direction, font: getComputedStyle(t).fontFamily, left: b.getBoundingClientRect().left };
    });
    urdu.push(name + ':' + r.dir + '/' + (/Nastaliq/.test(r.font) ? 'nastaliq' : r.font));
    return r.html === 'rtl' && r.app === 'rtl' && r.dir === 'rtl' && /Nastaliq/.test(r.font);
  };
  const ur1 = await grabRtl('country');
  await p4.screenshot({ path: path.join(shots2, '15-country-urdu.png') });
  await p4.click('[data-oact=country][data-arg=PK]'); await settle(p4, 450);
  const ur2 = await grabRtl('channel');
  await p4.screenshot({ path: path.join(shots2, '16-signup-urdu.png') });
  await p4.click('[data-oact=channel][data-arg=whatsapp]'); await settle(p4, 450);
  const ur3 = await grabRtl('phone');
  const dialDir = await p4.evaluate(() => getComputedStyle(document.querySelector('.odial')).direction + '|' + getComputedStyle(document.querySelector('[data-oin=phone]')).direction);
  await p4.screenshot({ path: path.join(shots2, '17-phone-urdu.png') });
  check('Urdu setup screens are RTL with Nastaliq, number field stays LTR', ur1 && ur2 && ur3 && dialDir === 'ltr|ltr', urdu.join(' ') + ' ' + dialDir);
  await ctx4.close();

  /* ---------- 11. Urdu Today + the shot list at DPR 2 ---------- */
  const ctx5 = await newCtx({ deviceScaleFactor: 2 }, { lang: 'ur', name: 'بلال' });
  const p5 = await ctx5.newPage(); watch(p5, '[ur-home]');
  await p5.goto(BASE); await settle(p5, 1200);
  check('Urdu Today is RTL with the new header', (await p5.evaluate(() => document.getElementById('app').dir)) === 'rtl' && !!(await p5.$('.hgreet')) && !(await p5.$('.five')));
  await p5.screenshot({ path: path.join(shots2, '12-today-urdu.png') });
  await ctx5.close();

  check('Tap targets ≥ 44px on the new screens', small2.length === 0, small2.slice(0, 10).join(' | '));
} catch (e) {
  check('Test run completed without exceptions', false, e.stack);
}

check('No console errors or warnings', errors.length === 0, errors.slice(0, 8).join(' || '));
await browser.close(); server.close();
const failed = results.filter(r => !r.ok);
console.log('\n' + (results.length - failed.length) + '/' + results.length + ' passed');
fs.writeFileSync(path.join(shots, 'test-results.json'), JSON.stringify({ at: new Date().toISOString(), results, errors }, null, 2));
process.exit(failed.length ? 1 : 0);
