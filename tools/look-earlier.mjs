export default async function (page, shot) {
  const w = ms => page.waitForTimeout(ms);
  await page.evaluate(() => { localStorage.setItem('falah_v1', JSON.stringify({ ob: true, name: 'Abdullah', gender: 'm', country: 'PK', city: 0, fiqh: 'hanafi', lang: 0 })); });
  await page.reload(); await w(3200);
  // real pointer tap on the Fajr chip (first chip, left of the row)
  const box = await page.evaluate(() => { const r = document.querySelector('#fx').shadowRoot; const el = [...r.querySelectorAll('.scr *')].find(e => e.children.length === 0 && e.textContent.trim() === 'Fajr'); const b = el.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  await page.touchscreen.tap(box.x, box.y); await w(900); await shot('t5-earlier-sheet');
  console.log('sheet:', await page.evaluate(() => document.querySelector('#fx').shadowRoot.querySelector('.sh').textContent.replace(/\s+/g, ' ').trim().slice(0, 300)));
}
