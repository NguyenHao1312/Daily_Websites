import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  assertNoClippedIcon,
  assertNoHorizontalOverflow,
  assertNoUnexpectedErrors,
  assertPageHealthy
} from '../lib/assertions.mjs';
import { launchChromeSession } from '../lib/chrome-cdp.mjs';
import { startTestServer } from '../lib/static-netlify-server.mjs';

const VIEWPORT_KEYS = ['desktop', 'tablet', 'phonePortrait', 'phoneLandscape'];

async function waitForWithArgs(page, fn, args = [], timeoutMs = 5000, pollMs = 60) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() <= deadline) {
    const ok = await page.evaluate(fn, ...args);
    if (ok) return ok;
    await new Promise((r) => setTimeout(r, pollMs));
  }
  throw new Error(`waitForWithArgs timed out after ${timeoutMs}ms`);
}

describe('Part 2 — Day Night Cycle E2E [Tier 1][Tier 2][Tier 3][Tier 4]', () => {
  test('F5-F10: 7-phase transitions, Pomodoro 05:00/00/chime, LOFI visualizer, unclipped icons, seasonal + Eco/Winter night rules across 4 viewports', async () => {
    const srv = await startTestServer({ mode: 'day-night' });
    const session = await launchChromeSession();

    try {
      const page = await session.newPage({ viewport: 'desktop' });

      await page.goto(`${srv.baseUrl}/index.html`);
      await page.waitFor(() => Boolean(window.__dayNightDebug), 6000);
      await assertPageHealthy(page, { sameOriginOnly: true }, 'day-night initial desktop');

      // F5: 7-phase celestial transitions (dawn -> day -> noon -> afternoon -> dusk -> night -> latenight)
      const phases = ['dawn', 'day', 'noon', 'afternoon', 'dusk', 'night', 'latenight'];
      for (const p of phases) {
        await page.click(`.phase-pill-btn[data-phase="${p}"]`);
        await waitForWithArgs(page, (target) => {
          const targets = { dawn: 5.7, day: 8.8, noon: 12.0, afternoon: 15.5, dusk: 18.4, night: 20.8, latenight: 23.6 };
          const t = window.__dayNightDebug.getTelemetry();
          let diff = Math.abs((t.displayedHour ?? -99) - targets[target]);
          if (diff > 12) diff = 24 - diff;
          const sunOp = parseFloat(getComputedStyle(document.getElementById('sunWrap')).opacity || '0');
          const moonOp = parseFloat(getComputedStyle(document.getElementById('moonWrap')).opacity || '0');
          const needSun = ['day', 'noon', 'afternoon'].includes(target);
          const needMoon = ['night', 'latenight'].includes(target);
          if (document.documentElement.dataset.phase !== target || diff >= 0.35) return false;
          if (needSun && sunOp <= 0.5) return false;
          if (needMoon && moonOp <= 0.5) return false;
          return true;
        }, [p], 6000);

        const sky = await page.evaluate(() => ({
          phase: document.documentElement.dataset.phase,
          sunOpacity: parseFloat(getComputedStyle(document.getElementById('sunWrap')).opacity || '0'),
          moonOpacity: parseFloat(getComputedStyle(document.getElementById('moonWrap')).opacity || '0')
        }));
        assert.equal(sky.phase, p);
        if (['day', 'noon', 'afternoon'].includes(p)) {
          assert.ok(sky.sunOpacity > 0.5, `Sun should be visible during ${p}, got ${sky.sunOpacity}`);
        }
        if (['night', 'latenight'].includes(p)) {
          assert.ok(sky.moonOpacity > 0.5, `Moon should be visible during ${p}, got ${sky.moonOpacity}`);
        }
      }

      // Continuous 7-phase cycle loop advances displayedHour
      await page.click('#phaseAutoCycleBtn');
      const h0 = await page.evaluate(() => window.__dayNightDebug.getTelemetry().displayedHour);
      await new Promise((r) => setTimeout(r, 250));
      const h1 = await page.evaluate(() => {
        const res = window.__dayNightDebug.getTelemetry();
        window.__dayNightDebug.stopAutoCycle();
        return res;
      });
      assert.notEqual(h1.displayedHour, h0, 'Continuous 7-phase auto cycle should advance displayedHour');

      // F6-F8: Pomodoro defaults to 05:00, free digit edit, 00 silent keep-mode, RST->05:00, chime on natural 00:00
      const pomoInit = await page.evaluate(() => ({
        min: document.getElementById('pomoMinInput').value,
        sec: document.getElementById('pomoSecInput').value,
        mini: document.getElementById('pomoMiniTime').textContent,
        workActive: document.getElementById('pomoModeWork').classList.contains('active'),
        chimes: window.__pomoChimeCount || 0
      }));
      assert.equal(pomoInit.min, '05');
      assert.equal(pomoInit.sec, '00');
      assert.equal(pomoInit.mini, '05:00');
      assert.equal(pomoInit.workActive, true);

      // Switch to Break, click '00' (#pomoSkip) -> 00:00, Break still active, NO completion chime
      await page.click('#pomoModeBreak');
      await page.click('#pomoSkip');
      const afterZero = await page.evaluate(() => ({
        min: document.getElementById('pomoMinInput').value,
        sec: document.getElementById('pomoSecInput').value,
        breakActive: document.getElementById('pomoModeBreak').classList.contains('active'),
        chimes: window.__pomoChimeCount || 0
      }));
      assert.equal(afterZero.min, '00');
      assert.equal(afterZero.sec, '00');
      assert.equal(afterZero.breakActive, true, 'Pressing 00 must NOT switch between Work and Break');
      assert.equal(afterZero.chimes, pomoInit.chimes, 'Pressing 00 must NOT fire completion chime');

      // Click RST -> returns to 05:00
      await page.click('#pomoReset');
      const afterRst = await page.evaluate(() => ({
        min: document.getElementById('pomoMinInput').value,
        sec: document.getElementById('pomoSecInput').value
      }));
      assert.equal(afterRst.min, '05');
      assert.equal(afterRst.sec, '00');

      // Freely type digits 00:02 and let it count down naturally -> chime fires!
      await page.type('#pomoMinInput', '00', { clear: true });
      await page.type('#pomoSecInput', '02', { clear: true });
      await page.click('#pomoPlay');
      await page.waitFor(() => (window.__pomoChimeCount || 0) >= 1, 5000);
      await page.click('#pomoReset');

      // F7: LOFI Radio visualizer bars animate when Play clicked
      await page.click('#lofiToggle');
      await page.waitFor(() => document.getElementById('lofiWidget').classList.contains('playing'), 3000);
      const lofiActive = await page.evaluate(async () => {
        await new Promise((r) => setTimeout(r, 140));
        const bars = Array.from(document.querySelectorAll('#lofiFullVisualizer .rhythm-bar'));
        const widget = document.getElementById('lofiWidget');
        return {
          barCount: bars.length,
          playingClass: widget.classList.contains('playing'),
          hasScaleY: bars.some((b) => /scaleY\(/i.test(b.style.transform || ''))
        };
      });
      assert.ok(lofiActive.barCount >= 16);
      assert.equal(lofiActive.playingClass, true);
      assert.equal(lofiActive.hasScaleY, true, 'LOFI rhythm bars should animate scaleY when playing');
      await page.click('#lofiToggle');

      // F9-F10: 4 Seasons by month + Eco/high-latency reduction + Winter night reduced snow restoring at sunrise
      await page.evaluate(() => window.__dayNightDebug.setPhase('noon'));
      await page.waitFor(() => document.documentElement.dataset.phase === 'noon', 3000);

      const expectedSeasons = [
        [2, 'Spring'],   // March
        [5, 'Summer'],   // June
        [8, 'Autumn'],   // September
        [11, 'Winter']   // December
      ];
      for (const [mIdx, expectedSeason] of expectedSeasons) {
        await page.evaluate((m) => window.__dayNightDebug.setMonth(m), mIdx);
        await waitForWithArgs(page, (s) => window.__dayNightDebug.getTelemetry().season === s, [expectedSeason], 2500);
      }

      // Check daytime Winter full units vs Eco Saver vs Auto high-latency vs Night Winter reduced units
      await page.evaluate(() => {
        window.__dayNightDebug.setFpsMode('auto');
        window.__dayNightDebug.setSimulatedLatencyMs(0);
      });
      await new Promise((r) => setTimeout(r, 80));
      const winterDay = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
      assert.equal(winterDay.season, 'Winter');
      assert.ok(winterDay.activeSeasonUnits >= 60, `Expected full Winter daytime snow units, got ${winterDay.activeSeasonUnits}`);

      await page.evaluate(() => window.__dayNightDebug.setFpsMode('eco'));
      await new Promise((r) => setTimeout(r, 80));
      const winterEco = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
      assert.ok(winterEco.activeSeasonUnits < winterDay.activeSeasonUnits,
        `Eco mode must reduce units (${winterEco.activeSeasonUnits} < ${winterDay.activeSeasonUnits})`);

      await page.evaluate(() => {
        window.__dayNightDebug.setFpsMode('auto');
        window.__dayNightDebug.setSimulatedLatencyMs(34);
      });
      await new Promise((r) => setTimeout(r, 80));
      const autoHighLatency = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
      assert.ok(autoHighLatency.activeSeasonUnits < winterDay.activeSeasonUnits,
        `Auto mode high latency must reduce units (${autoHighLatency.activeSeasonUnits} < ${winterDay.activeSeasonUnits})`);

      // Reset simulated latency, test Winter night stays active with reduced units and restores in day
      await page.evaluate(() => {
        window.__dayNightDebug.setSimulatedLatencyMs(0);
        window.__dayNightDebug.setPhase('night');
      });
      await page.waitFor(() => document.documentElement.dataset.phase === 'night', 3000);
      await new Promise((r) => setTimeout(r, 140));
      const winterNight = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
      assert.ok(winterNight.activeSeasonUnits > 0 && winterNight.activeSeasonUnits < winterDay.activeSeasonUnits,
        `Winter night snow must keep falling with reduced units (0 < ${winterNight.activeSeasonUnits} < ${winterDay.activeSeasonUnits})`);

      await page.evaluate(() => window.__dayNightDebug.setPhase('day'));
      await page.waitFor(() => document.documentElement.dataset.phase === 'day', 3000);
      await new Promise((r) => setTimeout(r, 140));
      const winterMorning = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
      assert.ok(winterMorning.activeSeasonUnits > winterNight.activeSeasonUnits,
        `Winter snow must restore toward daytime count after night (${winterMorning.activeSeasonUnits} > ${winterNight.activeSeasonUnits})`);

      // Cross-viewport layout, minimize/maximize SVG icon integrity, zero console errors
      for (const vp of VIEWPORT_KEYS) {
        await page.setViewport(vp);
        await new Promise((r) => setTimeout(r, 150));
        await assertNoHorizontalOverflow(page, `day-night ${vp}`);

        await assertNoClippedIcon(page, '#pomoMinimize', '#pomoMinimize svg.icon-min', `${vp} pomo max icon-min`);
        await assertNoClippedIcon(page, '#lofiMinimizeBtn', '#lofiMinimizeBtn svg.icon-min', `${vp} lofi max icon-min`);

        await page.click('#pomoMinimize');
        await page.click('#lofiMinimizeBtn');
        await new Promise((r) => setTimeout(r, 80));
        await assertNoClippedIcon(page, '#pomoMinimize', '#pomoMinimize svg.icon-max', `${vp} pomo min icon-max`);
        await assertNoClippedIcon(page, '#pomoMiniPlay', '#pomoMiniPlay svg.icon-play', `${vp} pomo mini-play`);
        await assertNoClippedIcon(page, '#lofiMinimizeBtn', '#lofiMinimizeBtn svg.icon-max', `${vp} lofi min icon-max`);
        await assertNoClippedIcon(page, '#lofiMiniPlayBtn', '#lofiMiniPlayBtn svg.icon-play', `${vp} lofi mini-play`);

        await page.click('#pomoMinimize');
        await page.click('#lofiMinimizeBtn');
        await new Promise((r) => setTimeout(r, 80));
      }

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'day-night end-to-end');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });
});
