// Steps for tools/look.mjs: fakes iPhone safe areas (47 top, 34 bottom).
export default async function (page, shot) {
  const w = ms => page.waitForTimeout(ms);
  await page.addStyleTag({ content: ':root{--sat:47px!important;--sab:34px!important}' });
  await page.locator('#go0').click(); await w(900); await shot('s1-name');
  await page.evaluate(() => { localStorage.setItem('falah_v1', JSON.stringify({ ob: true, name: 'Abdullah', gender: 'm', country: 'PK', city: 0, fiqh: 'hanafi', lang: 0 })); });
  await page.reload(); await page.addStyleTag({ content: ':root{--sat:47px!important;--sab:34px!important}' }); await w(3200); await shot('s2-today');
  await page.evaluate(() => document.querySelector('#fx').shadowRoot.querySelectorAll('.navw nav a')[4].click()); await w(900); await shot('s3-more');
}
