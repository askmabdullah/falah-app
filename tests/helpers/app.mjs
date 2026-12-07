// Helpers for the browser tests (S-8b, S-8c). Real taps only, never .click().

/** Scroll the element into view, then tap the centre of its bounding box with a real touch. */
export async function tap(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) throw new Error('tap: element has no bounding box');
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}

/** Freeze the page clock at an ISO time, e.g. '2026-03-15T09:00:00+05:00'. Call before page.goto. */
export async function freezeClock(page, iso) {
  await page.clock.setFixedTime(new Date(iso));
}

/** Record everything that should make a test fail. Read `.problems` at the end. */
export function collectConsole(page) {
  const problems = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`console ${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()} ${r.failure()?.errorText ?? ''}`.trim()));
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  return { problems };
}
