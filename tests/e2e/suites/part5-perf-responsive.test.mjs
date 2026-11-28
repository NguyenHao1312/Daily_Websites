import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  assertFpsWithinBounds,
  assertNoHorizontalOverflow,
  assertNoMemoryLeak,
  assertNoUnexpectedErrors,
  assertStrictlyInViewport
} from '../lib/assertions.mjs';
import { launchChromeSession } from '../lib/chrome-cdp.mjs';
import { startTestServer } from '../lib/static-netlify-server.mjs';

const VIEWPORT_KEYS = ['desktop', 'tablet', 'phoneCompact', 'phonePortrait', 'phoneLandscape'];

describe('Part 5 — Cross-Site Perf, Memory & 5-Viewport Responsive Matrix', () => {
  test('F22-F23 [Tier 1][Tier 4]: All 5 pages satisfy 0 overflow across Desktop/Tablet/Phone Compact (375x667)/Phone Portrait/Phone Landscape, FPS stability & bounded JS heap', async () => {
    const srv = await startTestServer({ mode: 'root' });
    const session = await launchChromeSession();

    try {
      const page = await session.newPage({ viewport: 'desktop' });
      const routes = [
        '/index.html',
        '/game-2048.html',
        '/credits.html',
        '/Day%20Night%20Website/index.html',
        '/Happy%20Birthday%20Website/index.html'
      ];

      // Mark tutorial completed before matrix so /index.html tests unobstructed hall interactions too
      await page.goto(`${srv.baseUrl}/index.html`);
      await page.evaluate(() => localStorage.setItem('aug_museum_tutorial_v1', 'completed'));

      for (const route of routes) {
        await page.goto(`${srv.baseUrl}${route}`);
        await new Promise((r) => setTimeout(r, 350));

        const heapBefore = await page.getHeapUsedBytes();
        const fpsMetrics = await page.measureFPS(800);
        assertFpsWithinBounds(fpsMetrics, { minFps: 15, maxAvgFrameMs: 80, maxP95FrameMs: 120 }, `${route} desktop FPS`);

        for (const vp of VIEWPORT_KEYS) {
          await page.setViewport(vp);
          await new Promise((r) => setTimeout(r, 120));
          await assertNoHorizontalOverflow(page, `${route} ${vp}`);
        }

        await page.setViewport('desktop');
        await new Promise((r) => setTimeout(r, 120));
        const heapAfter = await page.getHeapUsedBytes();
        assertNoMemoryLeak(heapBefore, heapAfter, { maxGrowthBytes: 25 * 1024 * 1024, maxGrowthRatio: 0.9 }, `${route} heap`);
        assert.ok(heapAfter > 0);
      }

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'part5 cross-site');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });

  test('R1 [Tier 2][Tier 3]: Museum active-tutorial overflow, viewport bounds, and FPS check on desktop and phoneCompact (375x667)', async () => {
    const srv = await startTestServer({ mode: 'root' });
    const session = await launchChromeSession();

    try {
      const page = await session.newPage({ viewport: 'desktop' });
      await page.goto(`${srv.baseUrl}/index.html`);
      await page.waitFor(() => Boolean(window.__museumTutorial?.getState().active), 6000);
      await page.waitFor(() => {
        const card = document.getElementById('museum-tutorial-card');
        return Boolean(card && parseFloat(getComputedStyle(card).opacity || '0') > 0.5);
      }, 3000);

      const desktopFps = await page.measureFPS(600);
      assertFpsWithinBounds(desktopFps, { minFps: 15, maxAvgFrameMs: 80, maxP95FrameMs: 120 }, 'museum active tutorial desktop FPS');
      await assertNoHorizontalOverflow(page, 'museum active tutorial desktop');
      await assertStrictlyInViewport(page, '#museum-tutorial-card', 'museum active tutorial card desktop');

      await page.setViewport('phoneCompact');
      await page.waitFor(() => {
        const card = document.getElementById('museum-tutorial-card');
        if (!card) return false;
        const r = card.getBoundingClientRect();
        return parseFloat(getComputedStyle(card).opacity || '0') > 0.5 && r.right <= window.innerWidth + 0.5;
      }, 3000);
      await assertNoHorizontalOverflow(page, 'museum active tutorial phoneCompact');
      await assertStrictlyInViewport(page, '#museum-tutorial-card', 'museum active tutorial card phoneCompact');

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'part5 active tutorial');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });
});
