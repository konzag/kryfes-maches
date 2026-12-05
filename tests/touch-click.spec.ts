// KM-TOUCH-CLICK (issue #62, acceptance KM-12): a finger on 👆 «Μπες» at the house door entered the house, then the
// click Chrome sends after the same tap landed on «🚪 Βγες στην πόλη», which by then sat under the finger, and the
// hero was straight back in the town. The pads act on `pointerdown`; preventDefault() there stops the mouse
// compatibility events but not that click. Tablet (touch) only: a mouse press has no follow-up click elsewhere.
import { expect, test, type Page } from '@playwright/test';

declare const G: any;
declare const HOME: any;

async function press(page: Page, name: string | RegExp) {
  const b = page.getByRole('button', { name }).first();
  await expect(b).toBeVisible();
  await b.tap();
}

test('👆 «Μπες» by finger enters the house and stays there (no click falls through on «Βγες στην πόλη»)', async ({ page }, info) => {
  test.skip(info.project.name !== 'tablet', 'touch only');
  await page.addInitScript(() => { (window as any).__KM_TEST__ = { config: { slowFrameMs: 1e9, gfxSlowMs: 1e9, forceHour: 12 } }; });
  await page.goto('/');
  await press(page, '▶ Παίξε');
  await press(page, 'Νέο παιχνίδι');
  await page.getByLabel('Πώς λένε τον ήρωα;').fill('Δοκιμή');
  await press(page, /Ξεκίνα την περιπέτεια/);
  await press(page, /Πάμε να ετοιμαστώ/);
  await press(page, /Βγες στην πόλη/);
  await expect.poll(() => page.evaluate(() => G.mode)).toBe('city');
  await expect.poll(() => page.evaluate(() => !G.cine && !G.fade)).toBe(true);

  await page.evaluate(() => { G.hero.x = HOME.door.x; G.hero.y = HOME.door.y + 20; });
  await expect.poll(() => page.evaluate(() => (G.prompt ? G.prompt.text : null))).toBe('Μπες στο σπίτι');
  await expect(page.locator('#pE')).toBeEnabled();
  await page.evaluate(() => {
    (window as any).__outClicks = 0;
    document.getElementById('wOut')!.addEventListener('click', () => (window as any).__outClicks++, true);
  });
  await page.locator('#pE').tap();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => ({ mode: G.mode, outClicks: (window as any).__outClicks }))).toEqual({ mode: 'house', outClicks: 0 });

  // The guard swallows only that one follow-up click: a real tap on «Βγες στην πόλη» afterwards still works.
  await page.waitForTimeout(600);
  await press(page, /Βγες στην πόλη/);
  await expect.poll(() => page.evaluate(() => G.mode)).toBe('city');
});
