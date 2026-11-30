import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  assertElementsDoNotOverlap,
  assertNoClippedIcon,
  assertNoHorizontalOverflow,
  assertNoUnexpectedErrors,
  assertPageHealthy,
  assertStrictlyInViewport
} from '../lib/assertions.mjs';
import { launchChromeSession } from '../lib/chrome-cdp.mjs';
import { startTestServer } from '../lib/static-netlify-server.mjs';

const VIEWPORT_KEYS = ['desktop', 'tablet', 'phoneCompact', 'phonePortrait', 'phoneLandscape'];

async function waitForWithArgs(page, fn, args = [], timeoutMs = 5000, pollMs = 60) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() <= deadline) {
    const ok = await page.evaluate(fn, ...args);
    if (ok) return ok;
    await new Promise((r) => setTimeout(r, pollMs));
  }
  throw new Error(`waitForWithArgs timed out after ${timeoutMs}ms`);
}

async function readMinimizedWidgetMetrics(page) {
  return page.evaluate(() => {
    const pomo = document.getElementById('pomodoroWidget');
    const lofi = document.getElementById('lofiWidget');
    const pRect = pomo.getBoundingClientRect();
    const lRect = lofi.getBoundingClientRect();
    return {
      vw: window.innerWidth,
      vh: window.innerHeight,
      pomoMinimized: pomo.classList.contains('minimized'),
      lofiMinimized: lofi.classList.contains('minimized'),
      pomoRect: { width: pRect.width, height: pRect.height },
      lofiRect: { width: lRect.width, height: lRect.height },
      combinedArea: pRect.width * pRect.height + lRect.width * lRect.height,
      viewportArea: window.innerWidth * window.innerHeight
    };
  });
}

describe('Part 2 — Day Night Cycle E2E', () => {
  test('F5-F10 [Tier 1][Tier 3]: 7-phase transitions, Pomodoro 05:00/00/chime, LOFI visualizer, seasonal + Eco/Winter night rules', async () => {
    const srv = await startTestServer({ mode: 'day-night' });
    const session = await launchChromeSession();

    try {
      const page = await session.newPage({ viewport: 'desktop' });

      await page.goto(`${srv.baseUrl}/index.html`, { timeoutMs: 30_000 });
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

      // Check daytime Winter full units (fpsMode 'high' avoids headless adaptive down-scaling)
      // vs Eco Saver vs Auto high-latency vs Night Winter reduced units
      await page.evaluate(() => {
        window.__dayNightDebug.setFpsMode('high');
        window.__dayNightDebug.setSimulatedLatencyMs(0);
      });
      await waitForWithArgs(page, () => {
        const t = window.__dayNightDebug.getTelemetry();
        return t.season === 'Winter' && t.activeSeasonUnits >= 60;
      }, [], 3000);
      const winterDay = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
      assert.equal(winterDay.season, 'Winter');
      assert.ok(winterDay.activeSeasonUnits >= 60, `Expected full Winter daytime snow units, got ${winterDay.activeSeasonUnits}`);

      await page.evaluate(() => window.__dayNightDebug.setFpsMode('eco'));
      await waitForWithArgs(
        page,
        (base) => window.__dayNightDebug.getTelemetry().activeSeasonUnits < base,
        [winterDay.activeSeasonUnits],
        2500
      );
      const winterEco = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
      assert.ok(
        winterEco.activeSeasonUnits < winterDay.activeSeasonUnits,
        `Eco mode must reduce units (${winterEco.activeSeasonUnits} < ${winterDay.activeSeasonUnits})`
      );

      await page.evaluate(() => {
        window.__dayNightDebug.setFpsMode('auto');
        window.__dayNightDebug.setSimulatedLatencyMs(34);
      });
      await waitForWithArgs(
        page,
        (base) => window.__dayNightDebug.getTelemetry().activeSeasonUnits < base,
        [winterDay.activeSeasonUnits],
        3000
      );
      const autoHighLatency = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
      assert.ok(
        autoHighLatency.activeSeasonUnits < winterDay.activeSeasonUnits,
        `Auto mode high latency must reduce units (${autoHighLatency.activeSeasonUnits} < ${winterDay.activeSeasonUnits})`
      );

      // Reset simulated latency and lock fpsMode 'high', then test Winter night keeps active reduced units and restores at day
      await page.evaluate(() => {
        window.__dayNightDebug.setSimulatedLatencyMs(0);
        window.__dayNightDebug.setFpsMode('high');
        window.__dayNightDebug.setPhase('night');
      });
      await waitForWithArgs(page, () => {
        const t = window.__dayNightDebug.getTelemetry();
        let diff = Math.abs((t.displayedHour ?? -99) - 20.8);
        if (diff > 12) diff = 24 - diff;
        return document.documentElement.dataset.phase === 'night' && diff < 0.35;
      }, [], 4000);
      await new Promise((r) => setTimeout(r, 80));
      const winterNight = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
      assert.ok(
        winterNight.activeSeasonUnits > 0 && winterNight.activeSeasonUnits < winterDay.activeSeasonUnits,
        `Winter night snow must keep falling with reduced units (0 < ${winterNight.activeSeasonUnits} < ${winterDay.activeSeasonUnits})`
      );

      await page.evaluate(() => {
        window.__dayNightDebug.setFpsMode('high');
        window.__dayNightDebug.setPhase('day');
      });
      await waitForWithArgs(page, () => {
        const t = window.__dayNightDebug.getTelemetry();
        let diff = Math.abs((t.displayedHour ?? -99) - 8.8);
        if (diff > 12) diff = 24 - diff;
        return document.documentElement.dataset.phase === 'day' && diff < 0.35;
      }, [], 4000);
      await waitForWithArgs(
        page,
        (nightUnits) => window.__dayNightDebug.getTelemetry().activeSeasonUnits > nightUnits,
        [winterNight.activeSeasonUnits],
        2500
      );
      const winterMorning = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
      assert.ok(
        winterMorning.activeSeasonUnits > winterNight.activeSeasonUnits,
        `Winter snow must restore toward daytime count after night (${winterMorning.activeSeasonUnits} > ${winterNight.activeSeasonUnits})`
      );

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'day-night core checks');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });

  test('R3 [Tier 1][Tier 2]: Realistic Sun (smooth radial glow, zero conic-gradient), Moon (multi-stop gradient, terminator, >=10 craters), and multi-tone botanical leaves on #seasonCanvas', async () => {
    const srv = await startTestServer({ mode: 'day-night' });
    const session = await launchChromeSession();

    try {
      const page = await session.newPage({ viewport: 'desktop' });
      await page.goto(`${srv.baseUrl}/index.html`, { timeoutMs: 30_000 });
      await page.waitFor(() => Boolean(window.__dayNightDebug), 6000);

      // 1. Sun realism across dawn, noon, and dusk: visible, zero conic-gradient, >= 3 radial gradient stops
      const sunPhaseTargets = [
        ['dawn', 5.7, 0.25],
        ['noon', 12.0, 0.5],
        ['dusk', 18.4, 0.2]
      ];
      for (const [sunPhase, targetHour, minOpacity] of sunPhaseTargets) {
        await page.evaluate((p) => window.__dayNightDebug.setPhase(p), sunPhase);
        await waitForWithArgs(page, (p, hr, minOp) => {
          const sun = document.getElementById('sunWrap');
          const t = window.__dayNightDebug.getTelemetry();
          let diff = Math.abs((t.displayedHour ?? -99) - hr);
          if (diff > 12) diff = 24 - diff;
          return (
            document.documentElement.dataset.phase === p &&
            diff < 0.35 &&
            parseFloat(getComputedStyle(sun).opacity || '0') > minOp
          );
        }, [sunPhase, targetHour, minOpacity], 5000);

        const sunInfo = await page.evaluate(() => {
          const sun = document.getElementById('sunWrap');
          const nodes = [sun, ...sun.querySelectorAll('*')];
          const conicEls = [];
          let maxCssRadialStops = 0;

          function extractMaxRadialStops(bgImg) {
            let maxStops = 0;
            const lower = bgImg.toLowerCase();
            let idx = 0;
            while (true) {
              const found = lower.indexOf('radial-gradient(', idx);
              if (found === -1) break;
              let depth = 0;
              let start = found + 'radial-gradient('.length;
              let end = -1;
              for (let i = found; i < bgImg.length; i += 1) {
                if (bgImg[i] === '(') depth += 1;
                else if (bgImg[i] === ')') {
                  depth -= 1;
                  if (depth === 0) {
                    end = i;
                    break;
                  }
                }
              }
              if (end > start) {
                const inner = bgImg.slice(start, end);
                const args = [];
                let cur = '';
                let argDepth = 0;
                for (const ch of inner) {
                  if (ch === '(') argDepth += 1;
                  else if (ch === ')') argDepth -= 1;
                  if (ch === ',' && argDepth === 0) {
                    args.push(cur.trim());
                    cur = '';
                  } else {
                    cur += ch;
                  }
                }
                if (cur.trim()) args.push(cur.trim());
                const colorStops = args.filter((a) =>
                  /(#|rgb\(|rgba\(|hsl\(|hsla\(|transparent\b)/i.test(a)
                );
                maxStops = Math.max(maxStops, colorStops.length);
                idx = end + 1;
              } else {
                break;
              }
            }
            return maxStops;
          }

          for (const el of nodes) {
            const st = window.getComputedStyle(el);
            const bgImg = st.backgroundImage || '';
            if (/conic-gradient/i.test(bgImg)) {
              conicEls.push({ tag: el.tagName, className: el.className, bgImg });
            }
            if (/radial-gradient/i.test(bgImg)) {
              maxCssRadialStops = Math.max(maxCssRadialStops, extractMaxRadialStops(bgImg));
            }
          }

          const svgRadialGrads = Array.from(sun.querySelectorAll('radialGradient'));
          const maxSvgRadialStops = Math.max(0, ...svgRadialGrads.map((g) => g.querySelectorAll('stop').length));
          const rect = sun.getBoundingClientRect();

          return {
            opacity: parseFloat(getComputedStyle(sun).opacity || '0'),
            width: rect.width,
            height: rect.height,
            conicEls,
            maxRadialStops: Math.max(maxCssRadialStops, maxSvgRadialStops)
          };
        });
        assert.ok(sunInfo.opacity > minOpacity, `Sun must be visible during ${sunPhase}, got opacity=${sunInfo.opacity}`);
        assert.ok(sunInfo.width >= 50 && sunInfo.height >= 50, `Sun size too small during ${sunPhase}: ${sunInfo.width}x${sunInfo.height}`);
        assert.equal(
          sunInfo.conicEls.length,
          0,
          `#sunWrap must NOT use conic-gradient wedges during ${sunPhase}, found: ${JSON.stringify(sunInfo.conicEls)}`
        );
        assert.ok(
          sunInfo.maxRadialStops >= 3,
          `#sunWrap must render >= 3 radial gradient stops during ${sunPhase}, got ${sunInfo.maxRadialStops}`
        );
      }

      // 2. Moon realism at night: visible SVG, >=3 stop gradient, genuine terminator/limb shading (not bare clipPath), >=10 craters across >=6 centers
      await page.evaluate(() => window.__dayNightDebug.setPhase('night'));
      await waitForWithArgs(page, () => {
        const moon = document.getElementById('moonWrap');
        return document.documentElement.dataset.phase === 'night' && parseFloat(getComputedStyle(moon).opacity || '0') > 0.5;
      }, [], 4000);

      const moonInfo = await page.evaluate(() => {
        const moon = document.getElementById('moonWrap');
        const svg = moon.querySelector('svg');
        if (!svg) return { hasSvg: false };
        const rect = svg.getBoundingClientRect();
        const gradients = Array.from(svg.querySelectorAll('radialGradient, linearGradient'));
        const maxStops = Math.max(0, ...gradients.map((g) => g.querySelectorAll('stop').length));

        const terminatorGradIds = new Set(
          gradients
            .filter((g) => {
              const id = g.id || '';
              const stops = Array.from(g.querySelectorAll('stop'));
              const hasAlphaStop = stops.some((s) => /rgba\(/i.test(s.getAttribute('stop-color') || '') || s.hasAttribute('stop-opacity'));
              return /terminator|limb|shadow/i.test(id) && stops.length >= 2 && hasAlphaStop;
            })
            .map((g) => g.id.toLowerCase())
        );

        const hasTerminatorOrLimb =
          svg.querySelectorAll('mask').length > 0 ||
          Array.from(svg.querySelectorAll('path, ellipse, circle')).some((el) => {
            const fill = (el.getAttribute('fill') || '').toLowerCase();
            const stroke = (el.getAttribute('stroke') || '').toLowerCase();
            const clsOrId = String(el.className?.baseVal || el.id || '');
            const urlMatch = fill.match(/url\(#([^)]+)\)/i);
            if (urlMatch && terminatorGradIds.has(urlMatch[1])) return true;
            return fill.includes('rgba(') || stroke.includes('rgba(') || /shadow|terminator|limb/i.test(clsOrId);
          });

        const vbParts = (svg.getAttribute('viewBox') || '0 0 100 100').trim().split(/\s+/).map(Number);
        const vbW = Number.isFinite(vbParts[2]) && vbParts[2] > 0 ? vbParts[2] : 100;
        const vbCenter = vbW / 2;
        const craterPrimitives = Array.from(svg.querySelectorAll('circle, ellipse')).filter((el) => {
          const cx = parseFloat(el.getAttribute('cx') || String(vbCenter));
          const cy = parseFloat(el.getAttribute('cy') || String(vbCenter));
          const r = parseFloat(el.getAttribute('r') || el.getAttribute('rx') || '0');
          // Exclude the main sphere base disk centered at (vbCenter, vbCenter) with large radius
          const isMainDisk = Math.abs(cx - vbCenter) < vbW * 0.05 && Math.abs(cy - vbCenter) < vbW * 0.05 && r >= vbW * 0.4;
          return !isMainDisk && r > 0 && r < vbW * 0.25;
        });

        const distinctCenters = new Set(
          craterPrimitives.map((el) => {
            const cx = Math.round(parseFloat(el.getAttribute('cx') || '0') * 2) / 2;
            const cy = Math.round(parseFloat(el.getAttribute('cy') || '0') * 2) / 2;
            return `${cx},${cy}`;
          })
        );

        return {
          hasSvg: true,
          opacity: parseFloat(getComputedStyle(moon).opacity || '0'),
          width: rect.width,
          height: rect.height,
          maxStops,
          hasTerminatorOrLimb,
          craterPrimitiveCount: craterPrimitives.length,
          distinctCenterCount: distinctCenters.size
        };
      });

      assert.equal(moonInfo.hasSvg, true, '#moonWrap must contain an <svg>');
      assert.ok(moonInfo.opacity > 0.5, `Moon must be visible at night, got opacity=${moonInfo.opacity}`);
      assert.ok(moonInfo.width >= 50 && moonInfo.height >= 50, `Moon SVG too small: ${moonInfo.width}x${moonInfo.height}`);
      assert.ok(moonInfo.maxStops >= 3, `Moon SVG gradient must have >= 3 stops, got ${moonInfo.maxStops}`);
      assert.equal(moonInfo.hasTerminatorOrLimb, true, 'Moon SVG must include terminator / limb shading');
      assert.ok(
        moonInfo.craterPrimitiveCount >= 10,
        `Moon SVG must have >= 10 crater primitives, got ${moonInfo.craterPrimitiveCount}`
      );
      assert.ok(
        moonInfo.distinctCenterCount >= 6,
        `Moon SVG must have >= 6 distinct crater centers, got ${moonInfo.distinctCenterCount}`
      );

      // 3. Realistic seasonal particles on #seasonCanvas at noon in Spring, Summer, Autumn, and Winter
      await page.evaluate(() => {
        window.__dayNightDebug.setPhase('noon');
        window.__dayNightDebug.setFpsMode('high');
        window.__dayNightDebug.setSimulatedLatencyMs(0);
      });
      await waitForWithArgs(page, () => document.documentElement.dataset.phase === 'noon', [], 3000);

      for (const [mIdx, seasonName] of [
        [2, 'Spring'],
        [5, 'Summer'],
        [8, 'Autumn'],
        [11, 'Winter']
      ]) {
        await page.evaluate((m) => window.__dayNightDebug.setMonth(m), mIdx);
        await waitForWithArgs(page, (s) => window.__dayNightDebug.getTelemetry().season === s, [seasonName], 2500);
        await new Promise((r) => setTimeout(r, 200));

        const canvasStats = await page.evaluate(() => {
          const cvs = document.getElementById('seasonCanvas');
          if (!cvs || cvs.width === 0 || cvs.height === 0) return { valid: false };
          const ctx = cvs.getContext('2d');
          const img = ctx.getImageData(0, 0, cvs.width, cvs.height).data;
          let nonZeroAlphaPixels = 0;
          const opaqueColorBuckets = new Set();
          const alphaToneBuckets = new Set();

          for (let i = 0; i < img.length; i += 4) {
            const a = img[i + 3];
            if (a > 0) {
              nonZeroAlphaPixels += 1;
              const toneBucket = ((img[i] >> 3) << 15) | ((img[i + 1] >> 3) << 10) | ((img[i + 2] >> 3) << 5) | (a >> 3);
              alphaToneBuckets.add(toneBucket);
              if (a >= 240) {
                const bucket = ((img[i] >> 2) << 12) | ((img[i + 1] >> 2) << 6) | (img[i + 2] >> 2);
                opaqueColorBuckets.add(bucket);
              }
            }
          }

          return {
            valid: true,
            width: cvs.width,
            height: cvs.height,
            nonZeroAlphaPixels,
            distinctOpaqueColors: opaqueColorBuckets.size,
            distinctVisualTones: alphaToneBuckets.size
          };
        });

        assert.equal(canvasStats.valid, true, `#seasonCanvas must be active for ${seasonName}`);
        assert.ok(
          canvasStats.nonZeroAlphaPixels > 50,
          `${seasonName} #seasonCanvas must draw visible seasonal pixels (got ${canvasStats.nonZeroAlphaPixels})`
        );
        if (seasonName === 'Winter') {
          assert.ok(
            canvasStats.distinctVisualTones >= 8,
            `Winter snow/crystal particles must render multi-tone soft gradients/anti-aliasing (>= 8 visual tones, got ${canvasStats.distinctVisualTones})`
          );
        } else {
          assert.ok(
            canvasStats.distinctOpaqueColors >= 10,
            `${seasonName} leaves must render multi-tone botanical shading/veins (>= 10 distinct opaque colors, got ${canvasStats.distinctOpaqueColors})`
          );
        }
      }

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'day-night R3 realism');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });

  test('R3 [Tier 1][Tier 2][Tier 3][Tier 4]: 5-viewport strict bounds, non-overlap, unclipped icons, and compact portrait minimized Pomodoro/LOFI widgets (375x667 & 390x844)', async () => {
    const srv = await startTestServer({ mode: 'day-night' });
    const session = await launchChromeSession();

    try {
      const page = await session.newPage({ viewport: 'desktop' });
      await page.goto(`${srv.baseUrl}/index.html`, { timeoutMs: 30_000 });
      await page.waitFor(() => Boolean(window.__dayNightDebug), 6000);
      await assertPageHealthy(page, { sameOriginOnly: true }, 'day-night R3 responsive initial');

      for (const vp of VIEWPORT_KEYS) {
        await page.setViewport(vp);
        await new Promise((r) => setTimeout(r, 150));
        await assertNoHorizontalOverflow(page, `day-night expanded ${vp}`);

        // Expanded state checks
        await assertStrictlyInViewport(page, '#clockPanel', `${vp} expanded #clockPanel`);
        await assertStrictlyInViewport(page, '#pomodoroWidget', `${vp} expanded #pomodoroWidget`);
        await assertStrictlyInViewport(page, '#lofiWidget', `${vp} expanded #lofiWidget`);
        await assertElementsDoNotOverlap(page, '#clockPanel', '#pomodoroWidget', `${vp} expanded clock vs pomo`);
        await assertElementsDoNotOverlap(page, '#clockPanel', '#lofiWidget', `${vp} expanded clock vs lofi`);
        await assertElementsDoNotOverlap(page, '#pomodoroWidget', '#lofiWidget', `${vp} expanded pomo vs lofi`);
        await assertNoClippedIcon(page, '#pomoMinimize', '#pomoMinimize svg.icon-min', `${vp} pomo max icon-min`);
        await assertNoClippedIcon(page, '#lofiMinimizeBtn', '#lofiMinimizeBtn svg.icon-min', `${vp} lofi max icon-min`);

        // Minimize both widgets
        await page.click('#pomoMinimize');
        await page.click('#lofiMinimizeBtn');
        await new Promise((r) => setTimeout(r, 100));

        await assertNoHorizontalOverflow(page, `day-night minimized ${vp}`);
        await assertStrictlyInViewport(page, '#clockPanel', `${vp} minimized #clockPanel`);
        await assertStrictlyInViewport(page, '#pomodoroWidget', `${vp} minimized #pomodoroWidget`);
        await assertStrictlyInViewport(page, '#lofiWidget', `${vp} minimized #lofiWidget`);
        await assertElementsDoNotOverlap(page, '#clockPanel', '#pomodoroWidget', `${vp} minimized clock vs pomo`);
        await assertElementsDoNotOverlap(page, '#clockPanel', '#lofiWidget', `${vp} minimized clock vs lofi`);
        await assertElementsDoNotOverlap(page, '#pomodoroWidget', '#lofiWidget', `${vp} minimized pomo vs lofi`);
        await assertNoClippedIcon(page, '#pomoMinimize', '#pomoMinimize svg.icon-max', `${vp} pomo min icon-max`);
        await assertNoClippedIcon(page, '#pomoMiniPlay', '#pomoMiniPlay svg.icon-play', `${vp} pomo mini-play`);
        await assertNoClippedIcon(page, '#lofiMinimizeBtn', '#lofiMinimizeBtn svg.icon-max', `${vp} lofi min icon-max`);
        await assertNoClippedIcon(page, '#lofiMiniPlayBtn', '#lofiMiniPlayBtn svg.icon-play', `${vp} lofi mini-play`);

        if (vp === 'phoneCompact' || vp === 'phonePortrait') {
          await assertStrictlyInViewport(page, '#exhibitionHubLink', `${vp} #exhibitionHubLink`);
          await assertStrictlyInViewport(page, '#weatherWidget', `${vp} #weatherWidget`);
          await assertStrictlyInViewport(page, '#topBtnGroup', `${vp} #topBtnGroup`);
          await assertStrictlyInViewport(page, '#topPoemBar', `${vp} #topPoemBar`);
          await assertStrictlyInViewport(page, '#phaseCycleStrip', `${vp} #phaseCycleStrip`);
          await assertElementsDoNotOverlap(page, '#exhibitionHubLink', '#weatherWidget', `${vp} hub link vs weather`);
          await assertElementsDoNotOverlap(page, '#topBtnGroup', '#topPoemBar', `${vp} top buttons vs poem bar`);
          await assertElementsDoNotOverlap(page, '#topPoemBar', '#clockPanel', `${vp} poem bar vs clock`);

          const metrics = await readMinimizedWidgetMetrics(page);
          assert.equal(metrics.pomoMinimized, true);
          assert.equal(metrics.lofiMinimized, true);
          assert.ok(
            metrics.pomoRect.height <= 68,
            `${vp} minimized #pomodoroWidget height must be <= 68px, got ${metrics.pomoRect.height}px`
          );
          assert.ok(
            metrics.lofiRect.height <= 68,
            `${vp} minimized #lofiWidget height must be <= 68px, got ${metrics.lofiRect.height}px`
          );
          assert.ok(
            metrics.combinedArea < 0.2 * metrics.viewportArea,
            `${vp} combined minimized widgets area (${metrics.combinedArea.toFixed(0)}px^2) must be < 20% of viewport (${(0.2 * metrics.viewportArea).toFixed(0)}px^2)`
          );
        }

        // Restore expanded state
        await page.click('#pomoMinimize');
        await page.click('#lofiMinimizeBtn');
        await new Promise((r) => setTimeout(r, 100));
      }

      // Pairwise: phoneCompact (375x667) minimized + language switch + phase switch
      await page.setViewport('phoneCompact');
      await new Promise((r) => setTimeout(r, 140));
      await page.click('#pomoMinimize');
      await page.click('#lofiMinimizeBtn');
      await new Promise((r) => setTimeout(r, 100));

      await page.click('#settingsBtn');
      await new Promise((r) => setTimeout(r, 320));
      await page.waitFor(() => {
        const d = document.getElementById('settingsDrawer');
        if (!d) return false;
        const anims = typeof d.getAnimations === 'function' ? d.getAnimations() : [];
        const running = anims.some((a) => a.playState === 'running');
        const r = d.getBoundingClientRect();
        return !running && r.width > 0 && r.left >= 0 && r.left <= 0.5 && r.right <= window.innerWidth + 0.5;
      }, 2000);
      await assertStrictlyInViewport(page, '#settingsDrawer', 'phoneCompact open #settingsDrawer');
      await page.evaluate(() => {
        const viRadio = document.querySelector('input[name="appLang"][value="vi"]');
        if (viRadio) {
          viRadio.checked = true;
          viRadio.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
      await page.click('#settingsClose');
      await new Promise((r) => setTimeout(r, 120));

      await page.evaluate(() => window.__dayNightDebug.setPhase('night'));
      await waitForWithArgs(page, () => document.documentElement.dataset.phase === 'night', [], 3000);
      await new Promise((r) => setTimeout(r, 100));

      const afterLangPhase = await readMinimizedWidgetMetrics(page);
      assert.ok(
        afterLangPhase.pomoRect.height <= 68,
        `phoneCompact minimized #pomodoroWidget after lang+phase switch must be <= 68px, got ${afterLangPhase.pomoRect.height}`
      );
      assert.ok(
        afterLangPhase.lofiRect.height <= 68,
        `phoneCompact minimized #lofiWidget after lang+phase switch must be <= 68px, got ${afterLangPhase.lofiRect.height}`
      );
      assert.ok(
        afterLangPhase.combinedArea < 0.2 * afterLangPhase.viewportArea,
        `phoneCompact combined minimized area after lang+phase switch exceeded 20%`
      );
      await assertStrictlyInViewport(page, '#exhibitionHubLink', 'phoneCompact after lang+phase #exhibitionHubLink');
      await assertStrictlyInViewport(page, '#weatherWidget', 'phoneCompact after lang+phase #weatherWidget');
      await assertStrictlyInViewport(page, '#topBtnGroup', 'phoneCompact after lang+phase #topBtnGroup');
      await assertStrictlyInViewport(page, '#topPoemBar', 'phoneCompact after lang+phase #topPoemBar');
      await assertStrictlyInViewport(page, '#phaseCycleStrip', 'phoneCompact after lang+phase #phaseCycleStrip');
      await assertStrictlyInViewport(page, '#clockPanel', 'phoneCompact after lang+phase #clockPanel');
      await assertStrictlyInViewport(page, '#pomodoroWidget', 'phoneCompact after lang+phase #pomodoroWidget');
      await assertStrictlyInViewport(page, '#lofiWidget', 'phoneCompact after lang+phase #lofiWidget');
      await assertElementsDoNotOverlap(page, '#clockPanel', '#pomodoroWidget', 'phoneCompact after lang+phase clock vs pomo');
      await assertElementsDoNotOverlap(page, '#clockPanel', '#lofiWidget', 'phoneCompact after lang+phase clock vs lofi');
      await assertElementsDoNotOverlap(page, '#pomodoroWidget', '#lofiWidget', 'phoneCompact after lang+phase pomo vs lofi');

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'day-night R3 responsive end-to-end');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });

  test('R4 [Tier 1][Tier 2][Tier 3][Tier 4]: Glassmorphic UI, segmented menus, detailed controls, and exhaustive Mobile Portrait & Landscape overflow matrix', async () => {
    const srv = await startTestServer({ mode: 'day-night' });
    const session = await launchChromeSession();

    try {
      const page = await session.newPage({ viewport: 'desktop' });
      await page.goto(`${srv.baseUrl}/index.html`, { timeoutMs: 30_000 });
      await page.waitFor(() => Boolean(window.__dayNightDebug && window.__dayNightLayoutGuard), 6000);
      await assertPageHealthy(page, { sameOriginOnly: true }, 'day-night R4 initial');

      // 1. Verify translucent glass backdropFilter & segmented menu dividers
      const glassAndMenu = await page.evaluate(() => {
        const panel = document.getElementById('clockPanel');
        const menu = document.getElementById('topBtnGroup');
        const pomo = document.getElementById('pomodoroWidget');
        const pStyle = getComputedStyle(panel);
        const mStyle = getComputedStyle(menu);
        const wStyle = getComputedStyle(pomo);
        const seps = document.querySelectorAll('#topBtnGroup .menu-sep');
        return {
          panelBackdrop: pStyle.backdropFilter || pStyle.webkitBackdropFilter || '',
          menuBackdrop: mStyle.backdropFilter || mStyle.webkitBackdropFilter || '',
          widgetBackdrop: wStyle.backdropFilter || wStyle.webkitBackdropFilter || '',
          menuSepCount: seps.length,
          settingsGroupCount: document.querySelectorAll('#settingsDrawer .settings-group').length
        };
      });
      assert.ok(/blur\(/i.test(glassAndMenu.panelBackdrop), `Expected blur backdropFilter on #clockPanel, got "${glassAndMenu.panelBackdrop}"`);
      assert.ok(/blur\(/i.test(glassAndMenu.menuBackdrop), `Expected blur backdropFilter on #topBtnGroup, got "${glassAndMenu.menuBackdrop}"`);
      assert.ok(/blur\(/i.test(glassAndMenu.widgetBackdrop), `Expected blur backdropFilter on #pomodoroWidget, got "${glassAndMenu.widgetBackdrop}"`);
      assert.ok(glassAndMenu.menuSepCount >= 2, `Expected >= 2 segmented .menu-sep dividers in #topBtnGroup, got ${glassAndMenu.menuSepCount}`);
      assert.ok(glassAndMenu.settingsGroupCount >= 4, `Expected >= 4 sectioned .settings-group cards, got ${glassAndMenu.settingsGroupCount}`);

      // 2. Verify detailed controls: Poetry next, Lofi mute & signal badge, Pomodoro progress & session badge, To-Do filter & clear
      const poemBefore = await page.evaluate(() => ({
        text: document.getElementById('topPoemText').textContent,
        counter: document.getElementById('poemCounter').textContent
      }));
      await page.click('#poemNextBtn');
      await new Promise((r) => setTimeout(r, 180));
      const poemAfter = await page.evaluate(() => ({
        text: document.getElementById('topPoemText').textContent,
        counter: document.getElementById('poemCounter').textContent
      }));
      assert.notEqual(poemAfter.text, poemBefore.text, '#poemNextBtn should cycle poem text');
      assert.equal(poemAfter.counter, '02/18', `Expected #poemCounter 02/18, got ${poemAfter.counter}`);

      // Lofi mute toggle & signal badge
      await page.click('#lofiMuteBtn');
      const mutedState = await page.evaluate(() => ({
        pressed: document.getElementById('lofiMuteBtn').getAttribute('aria-pressed'),
        vol: document.getElementById('lofiVolume').value,
        percent: document.getElementById('volPercent').textContent
      }));
      assert.equal(mutedState.pressed, 'true');
      assert.equal(mutedState.vol, '0');
      assert.equal(mutedState.percent, '0');
      await page.click('#lofiMuteBtn');
      const unmutedState = await page.evaluate(() => ({
        pressed: document.getElementById('lofiMuteBtn').getAttribute('aria-pressed'),
        vol: document.getElementById('lofiVolume').value
      }));
      assert.equal(unmutedState.pressed, 'false');
      assert.notEqual(unmutedState.vol, '0');

      await page.click('#lofiToggle');
      await page.waitFor(() => document.getElementById('lofiWidget').classList.contains('playing'), 3000);
      const lofiBadgePlaying = await page.evaluate(() => document.getElementById('lofiSignalBadge').textContent);
      assert.ok(lofiBadgePlaying === 'MP3' || lofiBadgePlaying === 'SYNTH', `Expected MP3/SYNTH badge, got ${lofiBadgePlaying}`);
      await page.click('#lofiToggle');

      // Pomodoro progress bar & session badge on natural completion
      await page.type('#pomoMinInput', '00', { clear: true });
      await page.type('#pomoSecInput', '02', { clear: true });
      const chimesBefore = await page.evaluate(() => window.__pomoChimeCount || 0);
      await page.click('#pomoPlay');
      await waitForWithArgs(page, (prev) => (window.__pomoChimeCount || 0) > prev, [chimesBefore], 5000);
      const pomoAfter = await page.evaluate(() => ({
        badge: document.getElementById('pomoSessionBadge').textContent,
        fillTransform: document.getElementById('pomoProgressFill').style.transform
      }));
      assert.ok(parseInt(pomoAfter.badge, 10) >= 1, `Expected #pomoSessionBadge >= 01, got ${pomoAfter.badge}`);
      assert.ok(/scaleX\(1(\.0+)?\)/i.test(pomoAfter.fillTransform), `Expected #pomoProgressFill scaleX(1) at completion, got ${pomoAfter.fillTransform}`);
      await page.click('#pomoReset');

      // To-Do filter & clear completed
      await page.click('#todoBtn');
      await page.waitFor(() => {
        const d = document.getElementById('todoPanel');
        if (!d || !d.classList.contains('open')) return false;
        const anims = typeof d.getAnimations === 'function' ? d.getAnimations() : [];
        return !anims.some((a) => a.playState === 'running') && d.getBoundingClientRect().right <= window.innerWidth + 0.5;
      }, 2000);
      await page.click('.todo-filter-btn[data-filter="Design"]');
      const filteredCount = await page.evaluate(() => document.querySelectorAll('#todoListUpNext .task-card').length);
      assert.equal(filteredCount, 1, `Expected 1 Design task in Up Next, got ${filteredCount}`);
      await page.click('.todo-filter-btn[data-filter="all"]');
      await page.click('#todoClearDone');
      const completedAfterClear = await page.evaluate(() => document.querySelectorAll('#todoListCompleted .task-card').length);
      assert.equal(completedAfterClear, 0, 'Expected 0 completed task cards after #todoClearDone');
      await page.click('#todoClose');
      await page.waitFor(() => {
        const d = document.getElementById('todoPanel');
        if (!d || d.classList.contains('open')) return false;
        const anims = typeof d.getAnimations === 'function' ? d.getAnimations() : [];
        return !anims.some((a) => a.playState === 'running');
      }, 2000);

      // 3. Exhaustive Mobile Portrait & Landscape (plus Tablet & Desktop/DesktopCompact) Overflow + Menu Containment + Non-Overlap Matrix
      async function assertTopMenusClean(label) {
        const audit = await page.evaluate(() => {
          const isVisible = (el) => {
            if (!el) return false;
            const st = getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity || '1') <= 0.05) return false;
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          };
          const issues = [];
          const menu = document.getElementById('topBtnGroup');
          const menuItems = ['#fpsStatusPill', '#motionToggleBtn', '#focusBtn', '#todoBtn', '#settingsBtn']
            .map((s) => [s, document.querySelector(s)])
            .filter(([, el]) => isVisible(el));
          if (isVisible(menu)) {
            const mr = menu.getBoundingClientRect();
            for (const [sel, el] of menuItems) {
              const r = el.getBoundingClientRect();
              if (r.left < mr.left - 0.5 || r.right > mr.right + 0.5 || r.top < mr.top - 0.5 || r.bottom > mr.bottom + 0.5) {
                issues.push(`${sel} outside #topBtnGroup: item=${JSON.stringify(r)} menu=${JSON.stringify(mr)}`);
              }
            }
            for (let i = 0; i < menuItems.length; i += 1) {
              for (let j = i + 1; j < menuItems.length; j += 1) {
                const a = menuItems[i][1].getBoundingClientRect();
                const b = menuItems[j][1].getBoundingClientRect();
                const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                if (ox > 0.5 && oy > 0.5) {
                  issues.push(`${menuItems[i][0]} overlaps ${menuItems[j][0]} by ${ox.toFixed(1)}x${oy.toFixed(1)}px`);
                }
              }
            }
          }
          const leftBox = document.querySelector('.hud-top-left');
          const leftItems = ['#exhibitionHubLink', '#weatherWidget']
            .map((s) => [s, document.querySelector(s)])
            .filter(([, el]) => isVisible(el));
          if (isVisible(leftBox)) {
            const lr = leftBox.getBoundingClientRect();
            for (const [sel, el] of leftItems) {
              const r = el.getBoundingClientRect();
              if (r.left < lr.left - 0.5 || r.right > lr.right + 0.5 || r.top < lr.top - 0.5 || r.bottom > lr.bottom + 0.5) {
                issues.push(`${sel} outside .hud-top-left`);
              }
            }
            if (leftItems.length === 2) {
              const a = leftItems[0][1].getBoundingClientRect();
              const b = leftItems[1][1].getBoundingClientRect();
              const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
              const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
              if (ox > 0.5 && oy > 0.5) {
                issues.push(`${leftItems[0][0]} overlaps ${leftItems[1][0]} by ${ox.toFixed(1)}x${oy.toFixed(1)}px`);
              }
            }
          }
          const brand = document.getElementById('brandHeader');
          if (isVisible(brand)) {
            const br = brand.getBoundingClientRect();
            for (const [sel, el] of [['.hud-top-left', leftBox], ['#topBtnGroup', menu]]) {
              if (!isVisible(el)) continue;
              const r = el.getBoundingClientRect();
              const ox = Math.min(br.right, r.right) - Math.max(br.left, r.left);
              const oy = Math.min(br.bottom, r.bottom) - Math.max(br.top, r.top);
              if (ox > 0.5 && oy > 0.5) {
                issues.push(`#brandHeader overlaps ${sel} by ${ox.toFixed(1)}x${oy.toFixed(1)}px`);
              }
            }
          }
          return issues;
        });
        assert.deepEqual(audit, [], `${label} top menu bar issues: ${audit.join('; ')}`);
      }

      const allViewports = ['desktop', 'desktopCompact', 'tablet', 'phoneCompact', 'phonePortrait', 'phoneLandscapeCompact', 'phoneLandscape'];
      for (const vp of allViewports) {
        await page.setViewport(vp);
        await new Promise((r) => setTimeout(r, 180));

        // Expanded state
        await assertNoHorizontalOverflow(page, `R4 expanded ${vp}`);
        await assertTopMenusClean(`R4 expanded ${vp}`);
        const guardExpanded = await page.evaluate(() => window.__dayNightLayoutGuard.checkLayout());
        assert.equal(guardExpanded.ok, true, `R4 expanded ${vp} LayoutGuard failed: ${JSON.stringify(guardExpanded)}`);
        await assertStrictlyInViewport(page, '#clockPanel', `R4 ${vp} expanded #clockPanel`);
        await assertStrictlyInViewport(page, '#pomodoroWidget', `R4 ${vp} expanded #pomodoroWidget`);
        await assertStrictlyInViewport(page, '#lofiWidget', `R4 ${vp} expanded #lofiWidget`);
        await assertStrictlyInViewport(page, '#topBtnGroup', `R4 ${vp} expanded #topBtnGroup`);
        await assertElementsDoNotOverlap(page, '#clockPanel', '#pomodoroWidget', `R4 ${vp} expanded clock vs pomo`);
        await assertElementsDoNotOverlap(page, '#clockPanel', '#lofiWidget', `R4 ${vp} expanded clock vs lofi`);
        await assertElementsDoNotOverlap(page, '#pomodoroWidget', '#lofiWidget', `R4 ${vp} expanded pomo vs lofi`);

        if (vp === 'desktop') {
          const dragBefore = await page.evaluate(() => ({
            pomo: document.getElementById('pomodoroWidget').getBoundingClientRect().toJSON(),
            lofi: document.getElementById('lofiWidget').getBoundingClientRect().toJSON()
          }));
          await page.drag('#pomoHeader .drag-title-wrap', 140, -120);
          await page.drag('#lofiHeader .drag-title-wrap', -140, -120);
          await new Promise((r) => setTimeout(r, 100));
          const dragAfter = await page.evaluate(() => ({
            pomo: document.getElementById('pomodoroWidget').getBoundingClientRect().toJSON(),
            lofi: document.getElementById('lofiWidget').getBoundingClientRect().toJSON(),
            pomoTransform: document.getElementById('pomodoroWidget').style.transform,
            lofiTransform: document.getElementById('lofiWidget').style.transform
          }));
          assert.ok(
            dragAfter.pomo.left - dragBefore.pomo.left >= 80 && dragBefore.pomo.top - dragAfter.pomo.top >= 80,
            `#pomodoroWidget failed to drag freely: before=${JSON.stringify(dragBefore.pomo)} after=${JSON.stringify(dragAfter.pomo)} transform=${dragAfter.pomoTransform}`
          );
          assert.ok(
            dragBefore.lofi.left - dragAfter.lofi.left >= 80 && dragBefore.lofi.top - dragAfter.lofi.top >= 80,
            `#lofiWidget failed to drag freely: before=${JSON.stringify(dragBefore.lofi)} after=${JSON.stringify(dragAfter.lofi)} transform=${dragAfter.lofiTransform}`
          );
          await page.dblclick('#pomoHeader .drag-title-wrap');
          await page.dblclick('#lofiHeader .drag-title-wrap');
          await new Promise((r) => setTimeout(r, 80));
          const dragReset = await page.evaluate(() => ({
            pomo: document.getElementById('pomodoroWidget').getBoundingClientRect().toJSON(),
            lofi: document.getElementById('lofiWidget').getBoundingClientRect().toJSON()
          }));
          assert.ok(Math.abs(dragReset.pomo.left - dragBefore.pomo.left) <= 1, 'Double-click should reset Pomodoro dock');
          assert.ok(Math.abs(dragReset.lofi.left - dragBefore.lofi.left) <= 1, 'Double-click should reset Lofi dock');
        }

        // Minimized state
        await page.click('#pomoMinimize');
        await page.click('#lofiMinimizeBtn');
        await new Promise((r) => setTimeout(r, 120));
        await assertNoHorizontalOverflow(page, `R4 minimized ${vp}`);
        await assertTopMenusClean(`R4 minimized ${vp}`);
        const guardMin = await page.evaluate(() => window.__dayNightLayoutGuard.checkLayout());
        assert.equal(guardMin.ok, true, `R4 minimized ${vp} LayoutGuard failed: ${JSON.stringify(guardMin)}`);
        await assertStrictlyInViewport(page, '#pomodoroWidget', `R4 ${vp} min #pomodoroWidget`);
        await assertStrictlyInViewport(page, '#lofiWidget', `R4 ${vp} min #lofiWidget`);
        await assertNoClippedIcon(page, '#pomoMinimize', '#pomoMinimize svg.icon-max', `R4 ${vp} pomo min icon-max`);
        await assertNoClippedIcon(page, '#pomoMiniPlay', '#pomoMiniPlay svg.icon-play', `R4 ${vp} pomo mini-play`);
        await assertNoClippedIcon(page, '#lofiMinimizeBtn', '#lofiMinimizeBtn svg.icon-max', `R4 ${vp} lofi min icon-max`);
        await assertNoClippedIcon(page, '#lofiMiniPlayBtn', '#lofiMiniPlayBtn svg.icon-play', `R4 ${vp} lofi mini-play`);

        // Restore expanded
        await page.click('#pomoMinimize');
        await page.click('#lofiMinimizeBtn');
        await new Promise((r) => setTimeout(r, 100));

        // Open Settings & To-Do drawers and verify zero horizontal overflow + strict viewport bounds on portrait & landscape
        if (vp !== 'desktop' && vp !== 'desktopCompact') {
          await page.click('#settingsBtn');
          await page.waitFor(() => {
            const d = document.getElementById('settingsDrawer');
            if (!d || !d.classList.contains('open')) return false;
            const anims = typeof d.getAnimations === 'function' ? d.getAnimations() : [];
            const r = d.getBoundingClientRect();
            return !anims.some((a) => a.playState === 'running') && r.left >= 0 && r.right <= window.innerWidth + 0.5;
          }, 2000);
          await assertNoHorizontalOverflow(page, `R4 settingsDrawer ${vp}`);
          await assertStrictlyInViewport(page, '#settingsDrawer', `R4 ${vp} #settingsDrawer`);
          await page.click('#settingsClose');
          await page.waitFor(() => {
            const d = document.getElementById('settingsDrawer');
            if (!d || d.classList.contains('open')) return false;
            const anims = typeof d.getAnimations === 'function' ? d.getAnimations() : [];
            return !anims.some((a) => a.playState === 'running');
          }, 2000);

          await page.click('#todoBtn');
          await page.waitFor(() => {
            const d = document.getElementById('todoPanel');
            if (!d || !d.classList.contains('open')) return false;
            const anims = typeof d.getAnimations === 'function' ? d.getAnimations() : [];
            const r = d.getBoundingClientRect();
            return !anims.some((a) => a.playState === 'running') && r.left >= 0 && r.right <= window.innerWidth + 0.5;
          }, 2000);
          await assertNoHorizontalOverflow(page, `R4 todoPanel ${vp}`);
          await assertStrictlyInViewport(page, '#todoPanel', `R4 ${vp} #todoPanel`);
          await page.click('#todoClose');
          await page.waitFor(() => {
            const d = document.getElementById('todoPanel');
            if (!d || d.classList.contains('open')) return false;
            const anims = typeof d.getAnimations === 'function' ? d.getAnimations() : [];
            return !anims.some((a) => a.playState === 'running');
          }, 2000);

          // Focus mode check
          await page.click('#focusBtn');
          await new Promise((r) => setTimeout(r, 340));
          await assertNoHorizontalOverflow(page, `R4 focus ${vp}`);
          await assertStrictlyInViewport(page, '#exitFocusBanner', `R4 ${vp} #exitFocusBanner`);
          await page.click('#exitFocusBtn');
          await new Promise((r) => setTimeout(r, 340));
        }
      }

      // 4. Multilingual EN / VI / TH stress check on BOTH Portrait (375x667) AND Landscape (667x375)
      for (const vp of ['phoneCompact', 'phoneLandscapeCompact']) {
        await page.setViewport(vp);
        await new Promise((r) => setTimeout(r, 120));
        for (const lang of ['vi', 'th', 'en']) {
          await page.evaluate((l) => {
            const r = document.querySelector(`input[name="appLang"][value="${l}"]`);
            if (r) {
              r.checked = true;
              r.dispatchEvent(new Event('change', { bubbles: true }));
            }
          }, lang);
          await new Promise((r) => setTimeout(r, 120));
          await assertNoHorizontalOverflow(page, `R4 ${vp} lang=${lang}`);
          await assertTopMenusClean(`R4 ${vp} lang=${lang}`);
          const guardLang = await page.evaluate(() => window.__dayNightLayoutGuard.checkLayout());
          assert.equal(guardLang.ok, true, `R4 ${vp} lang=${lang} LayoutGuard failed: ${JSON.stringify(guardLang)}`);
        }
      }

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'day-night R4 exhaustive');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });
});
