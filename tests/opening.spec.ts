// PERF-OPEN (games-hub Lighthouse budget for /kryfes-maches/): while the page opens, the title screen draws every second
// animation frame; each frame is a main-thread task that Lighthouse counts as blocking time. The counts are ratios of
// frames drawn to animation frames requested, so they do not depend on how fast the machine is.
import { expect, test, type Page } from '@playwright/test';

declare const G: any;

async function ratio(page: Page, fromMs: number, forMs: number): Promise<{ drawn: number; asked: number }> {
  // frames the loop asked for (all requestAnimationFrame calls the page makes) and frames it drew (render calls)
  await page.waitForFunction((t) => performance.now() >= t, fromMs);
  await page.evaluate(() => { (window as any).__c = { asked: 0, drawn: 0 }; });
  await page.waitForTimeout(forMs);
  return page.evaluate(() => (window as any).__c);
}

test.describe('opening: the title draws every second frame, only at first', () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'frame counting, desktop project only');
    await page.addInitScript(() => {
      (window as any).__KM_TEST__ = { config: {} }; // exposes __kmDebug
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => raf((ts) => { const c = (window as any).__c; if (c) c.asked++; cb(ts); });
    });
    await page.goto('/');
    await page.evaluate(() => {
      const draw = (window as any).render;
      (window as any).render = (dt: number) => { const c = (window as any).__c; if (c) c.drawn++; return draw(dt); };
    });
  });

  test('during the first 3 s on the title: about half of the animation frames are drawn', async ({ page }) => {
    expect(await page.evaluate(() => G.mode)).toBe('title');
    const c = await ratio(page, 0, 1500);
    expect(c.asked, 'frames were requested').toBeGreaterThan(10);
    expect(c.drawn / c.asked, `drawn ${c.drawn} of ${c.asked}`).toBeLessThanOrEqual(0.6);
    expect(c.drawn, 'the title still animates').toBeGreaterThan(3);
  });

  test('after 3 s every frame is drawn again and the graphics tier is untouched', async ({ page }) => {
    const c = await ratio(page, 3300, 1500);
    expect(c.drawn / c.asked, `drawn ${c.drawn} of ${c.asked}`).toBeGreaterThanOrEqual(0.9);
    expect(await page.evaluate(() => (window as any).__kmDebug().graphics.slow)).toBe(false);
  });
});
