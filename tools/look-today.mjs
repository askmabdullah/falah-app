// Steps for tools/look.mjs: Today interactions for a returning user.
export default async function (page, shot) {
  const w = ms => page.waitForTimeout(ms);
  const R = () => page.evaluateHandle(() => document.querySelector('#fx').shadowRoot);
  const btns = async sel => page.evaluate(sel => [...document.querySelector('#fx').shadowRoot.querySelectorAll(sel)].map(b => b.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean), sel);
  const click = async (sel, text) => { const ok = await page.evaluate(([sel, text]) => { const b = [...document.querySelector('#fx').shadowRoot.querySelectorAll(sel)].find(b => b.textContent.replace(/\s+/g, ' ').trim().startsWith(text)); if (b) b.click(); return !!b; }, [sel, text]); console.log('click', text, ok); await w(800); return ok; };
  await page.evaluate(() => { localStorage.setItem('falah_v1', JSON.stringify({ ob: true, name: 'Abdullah', gender: 'm', country: 'PK', city: 0, fiqh: 'hanafi', lang: 0 })); });
  await page.reload(); await w(3200);
  console.log('today buttons:', (await btns('.scr button')).join(' | '));
  await click('.scr button', 'I prayed'); await shot('t1-iprayed-sheet');
  console.log('sheet buttons:', (await btns('.sh button')).join(' | '));
  await click('.sh button', 'In jamaat'); await w(300); await shot('t2-iprayed-filled');
  const sb = await btns('.sh button'); await click('.sh button', sb[sb.length - 1]); await w(900); await shot('t3-after');
  console.log('toast:', await page.evaluate(() => document.querySelector('#fx').shadowRoot.querySelector('#toast').textContent.trim()));
  await click('.scr button', 'Fajr'); await shot('t4-earlier-sheet');
  console.log('sheet2 buttons:', (await btns('.sh button')).join(' | '));
}
