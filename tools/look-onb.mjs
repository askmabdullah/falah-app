// Steps for tools/look.mjs: walks the onboarding to Today, then visits each tab.
export default async function (page, shot) {
  const w = ms => page.waitForTimeout(ms);
  const tap = async sel => { await page.locator(sel).first().click(); await w(900); };
  await tap('#go0'); await shot('04-name');
  await page.fill('#name', 'Abdullah'); await w(200); await tap('#go1');
  await shot('05-gender'); await tap('.gcard[data-g="m"]'); await w(600);
  await w(500); await shot('06-dob');
  for (let i = 0; i < 3; i++) { if (await page.locator('#bsheet.open').count()) await tap('#bnext'); }
  await shot('06b-dob-filled'); await tap('#go3');
  await shot('07-country'); await tap('#go4');
  await shot('08-city'); await tap('#goCity');
  await shot('09-school'); await tap('#go5');
  await shot('10-salah'); await tap('.hcard[data-h="some"]'); await w(600);
  await shot('11-reminders'); await tap('#goRem');
  await shot('12-ready'); await tap('#go6');
  await shot('13-signup'); await page.fill('#aemail', 'test@example.com'); await w(200); await tap('#goAcc');
  await shot('14-code'); await page.locator('#code').pressSequentially('123456', { delay: 60 }); await w(900);
  await shot('15-code-ok'); await w(2600);
  await shot('16-today');
  const fx = page.locator('#fx');
  const navs = await page.evaluate(() => [...document.querySelector('#fx').shadowRoot.querySelectorAll('.navw nav a')].map(a => a.getAttribute('aria-label') || a.textContent.trim()));
  console.log('nav:', navs.join(' | '));
  for (let i = 1; i < navs.length; i++) {
    await page.evaluate(i => document.querySelector('#fx').shadowRoot.querySelectorAll('.navw nav a')[i].click(), i); await w(900);
    await shot('17-tab-' + i);
  }
  // reload = returning user: short splash then Today
  await page.reload(); await w(700); await shot('18-reopen-splash'); await w(2200); await shot('19-reopen-today');
}
