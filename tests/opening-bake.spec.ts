// KRYFES-OPEN-BAKE (games-hub Lighthouse budget for /kryfes-maches/): while the page opens (opening(): title screen,
// first 3 s) no animation frame bakes a house sprite; the houses are baked in idle slots only (bakeSlot), with a timer
// where the browser has no requestIdleCallback (Safari). Afterwards the frame's bake budget is Paint.max again.
// Counters only (frameBakes, given, bakes), so the numbers do not depend on how fast the machine is.
import { expect, test, type Page } from '@playwright/test';

declare const G: any;
declare function bakeNext(): unknown;

type Sample = { t: number; open: boolean; mode: string; frameBakes: number; bakes: number; given: number; max: number; left: boolean };

/** Every 50 ms until `untilMs` after the page started: the paint counters and whether a house near the view still waits. */
async function sample(page: Page, untilMs: number): Promise<Sample[]> {
  return page.evaluate((until) => new Promise<Sample[]>((done) => {
    const out: Sample[] = [];
    const tick = () => {
      const p = (window as any).__kmDebug().paint;
      out.push({ t: performance.now(), open: p.open, mode: G.mode, frameBakes: p.frameBakes, bakes: p.bakes, given: p.given, max: p.max, left: bakeNext() !== null });
      if (performance.now() < until) setTimeout(tick, 50); else done(out);
    };
    tick();
  }), untilMs);
}

test.describe('opening: no frame bakes a house while the title opens', () => {
  test.beforeEach(async ({}, info) => {
    test.skip(info.project.name !== 'desktop', 'paint counters, desktop project only');
  });

  test('during the first 3 s on the title no frame bakes; the houses are baked in idle slots', async ({ page }) => {
    await page.addInitScript(() => { (window as any).__KM_TEST__ = { config: {} }; }); // exposes __kmDebug
    await page.goto('/');
    const s = (await sample(page, 2900)).filter((x) => x.open);
    expect(s.length, 'samples while the page opens').toBeGreaterThan(10);
    expect(s.every((x) => x.mode === 'title')).toBe(true);
    expect(s.every((x) => x.given === 0), 'the frame budget is 0 while the page opens').toBe(true);
    expect(s.at(-1)!.frameBakes, 'bakes inside a frame while the page opens').toBe(0);
    expect(s.at(-1)!.bakes, 'houses baked in idle slots').toBeGreaterThan(0);
  });

  test('without requestIdleCallback (Safari) the houses near the view are all baked within the 3 s', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__KM_TEST__ = { config: {} };
      delete (window as any).requestIdleCallback; // a browser without it: bakeSlot falls back to a timer
      (window as any).requestIdleCallback = undefined;
    });
    await page.goto('/');
    expect(await page.evaluate(() => typeof window.requestIdleCallback)).toBe('undefined');
    const s = await sample(page, 3000);
    const ready = s.find((x) => x.bakes > 0 && !x.left);
    const first = s.find((x) => x.bakes > 0), last = s.at(-1)!;
    expect(ready, `every house near the view has its sprite (first bake at ${first ? Math.round(first.t) : '-'} ms, ${last.bakes} by ${Math.round(last.t)} ms, mode ${last.mode})`).toBeTruthy();
    console.log(`OPEN-BAKE no-rIC: first bake ${first ? Math.round(first.t) : '-'} ms, all near houses ready at ${Math.round(ready!.t)} ms, ${ready!.bakes} bakes`);
    expect(ready!.t, 'ready while the page opens').toBeLessThan(3000);
    expect(s.filter((x) => x.open).at(-1)!.frameBakes, 'still no bake inside a frame').toBe(0);
  });

  test('after the 3 s the frame budget is Paint.max again, as before', async ({ page }) => {
    await page.addInitScript(() => { (window as any).__KM_TEST__ = { config: {} }; });
    await page.goto('/');
    await page.waitForFunction(() => performance.now() >= 3300);
    const s = await sample(page, 4300);
    expect(s.every((x) => !x.open), 'the opening is over').toBe(true);
    expect(s[0].max).toBe(1);
    // the slow-frame rule (every third frame while frames average over 20 ms) is unchanged, so some frame gets the
    // whole budget again
    expect(Math.max(...s.map((x) => x.given)), 'the budget given to a frame').toBe(s[0].max);
  });
});
