import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  assertElementVisible,
  assertElementsDoNotOverlap,
  assertFpsWithinBounds,
  assertNoClippedIcon,
  assertNoHorizontalOverflow,
  assertNoMemoryLeak,
  assertNoUnexpectedErrors,
  assertPageHealthy,
  assertStrictlyInViewport
} from '../lib/assertions.mjs';
import { launchChromeSession } from '../lib/chrome-cdp.mjs';
import { VIEWPORTS } from '../lib/config.mjs';
import { startTestServer } from '../lib/static-netlify-server.mjs';

const ENV_TIER = (process.env.E2E_TIER || 'all').trim().toLowerCase();

const EXTRA_VIEWPORTS = Object.freeze({
  phoneUltraCompact: {
    name: 'phoneUltraCompact',
    width: 320,
    height: 568,
    deviceScaleFactor: 2,
    mobile: true,
    hasTouch: true
  },
  phoneLandscapeUltra: {
    name: 'phoneLandscapeUltra',
    width: 568,
    height: 320,
    deviceScaleFactor: 2,
    mobile: true,
    hasTouch: true
  }
});

const HOLIDAY_IDS = ['newyear', 'tet', 'valentine', 'midautumn', 'halloween', 'noel'];
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

function tierTest(tierNum, title, fn) {
  const tag = `[Tier ${tierNum}]`;
  const fullTitle = title.includes(tag) ? title : `${tag} ${title}`;
  const shouldSkip = ENV_TIER !== 'all' && ENV_TIER !== '' && ENV_TIER !== String(tierNum);
  if (shouldSkip) {
    test(fullTitle, { skip: `Filtered out by E2E_TIER=${ENV_TIER}` }, fn);
  } else {
    test(fullTitle, fn);
  }
}

async function tierSubtest(t, tierNum, label, fn) {
  const tag = `[Tier ${tierNum}]`;
  const fullLabel = label.includes(tag) ? label : `${tag} ${label}`;
  return t.test(fullLabel, fn);
}

async function withIsolatedBrowser(fn) {
  const srv = await startTestServer({ mode: 'day-night' });
  const session = await launchChromeSession();
  try {
    return await fn({ srv, session, baseUrl: srv.baseUrl });
  } finally {
    await Promise.all([session.close(), srv.close()]);
  }
}

async function waitForWithArgs(page, fn, args = [], timeoutMs = 6000, pollMs = 60) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() <= deadline) {
    const ok = await page.evaluate(fn, ...args);
    if (ok) return ok;
    await new Promise((r) => setTimeout(r, pollMs));
  }
  throw new Error(`waitForWithArgs timed out after ${timeoutMs}ms`);
}

async function bootFreshPage(
  page,
  baseUrl,
  {
    clockIso = null,
    freeze = true,
    viewport = 'desktop',
    clearStorage = false,
    seedStorage = null,
    dismissIntro = true
  } = {}
) {
  if (clearStorage || seedStorage) {
    await page.goto(`${baseUrl}/index.html`, { timeoutMs: 30_000 });
    await page.clearLocalStorage();
    if (seedStorage && typeof seedStorage === 'object') {
      await page.setLocalStorage(seedStorage);
    }
  }
  await page.setViewport(viewport);
  await page.setClockMock(clockIso ?? null, { freeze });
  await page.goto(`${baseUrl}/index.html`, { timeoutMs: 30_000 });
  await page.waitFor(
    () => Boolean(window.__dayNightDebug?.getTelemetry()?.landscape?.ready),
    8000
  );
  if (dismissIntro) {
    await page.evaluate(() => {
      if (document.getElementById('introOverlay')?.classList.contains('open')) {
        window.__dayNightDebug?.dismissIntro?.(true);
      }
    });
  }
  await new Promise((r) => setTimeout(r, 120));
}

async function clickControl(page, selector, { useTap = false } = {}) {
  const token = `e2e-${Math.random().toString(36).slice(2, 10)}`;
  const targetSel = await page.evaluate((sel, tok) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const st = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (st.display !== 'none' && st.visibility !== 'hidden' && r.width > 2 && r.height > 2) {
      el.scrollIntoView({ block: 'center', inline: 'nearest' });
      return sel;
    }
    const label = el.closest('label');
    if (label) {
      label.scrollIntoView({ block: 'center', inline: 'nearest' });
      label.setAttribute('data-e2e-click-target', tok);
      return `[data-e2e-click-target="${tok}"]`;
    }
    return null;
  }, selector, token);

  assert.ok(targetSel, `Clickable control or wrapper label not found/visible: ${selector}`);
  if (useTap) {
    await page.tapSelector(targetSel);
  } else {
    await page.click(targetSel);
  }
}

async function readToggleState(page, selector) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    if ('checked' in el && el.type === 'checkbox') return Boolean(el.checked);
    const aria = el.getAttribute('aria-checked');
    if (aria !== null) return aria === 'true';
    return el.classList.contains('active') || el.getAttribute('aria-pressed') === 'true';
  }, selector);
}

async function setToggleState(page, selector, desired, opts = {}) {
  const current = await readToggleState(page, selector);
  assert.notEqual(current, null, `Toggle control missing: ${selector}`);
  if (current !== desired) {
    await clickControl(page, selector, opts);
    await waitForWithArgs(
      page,
      (sel, exp) => {
        const el = document.querySelector(sel);
        if (!el) return false;
        if ('checked' in el && el.type === 'checkbox') return Boolean(el.checked) === exp;
        const aria = el.getAttribute('aria-checked');
        if (aria !== null) return (aria === 'true') === exp;
        return (el.classList.contains('active') || el.getAttribute('aria-pressed') === 'true') === exp;
      },
      [selector, desired],
      3000
    );
  }
}

async function openDrawer(page, btnSelector, drawerSelector, opts = {}) {
  await waitForWithArgs(
    page,
    (sel) => {
      const d = document.querySelector(sel);
      if (!d) return false;
      const anims = typeof d.getAnimations === 'function' ? d.getAnimations() : [];
      return !anims.some((a) => a.playState === 'running');
    },
    [drawerSelector],
    3500
  );
  const alreadyOpen = await page.evaluate((sel) => {
    const d = document.querySelector(sel);
    return Boolean(d && d.classList.contains('open'));
  }, drawerSelector);
  if (!alreadyOpen) {
    await clickControl(page, btnSelector, opts);
  }
  await waitForWithArgs(
    page,
    (sel) => {
      const d = document.querySelector(sel);
      if (!d || !d.classList.contains('open')) return false;
      const anims = typeof d.getAnimations === 'function' ? d.getAnimations() : [];
      const r = d.getBoundingClientRect();
      return !anims.some((a) => a.playState === 'running') && r.width > 0 && r.right <= window.innerWidth + 1;
    },
    [drawerSelector],
    3500
  );
}

async function closeDrawer(page, closeSelector, drawerSelector, opts = {}) {
  const isOpen = await page.evaluate((sel) => {
    const d = document.querySelector(sel);
    return Boolean(d && d.classList.contains('open'));
  }, drawerSelector);
  if (!isOpen) return;
  await clickControl(page, closeSelector, opts);
  await waitForWithArgs(
    page,
    (sel) => {
      const d = document.querySelector(sel);
      if (!d || d.classList.contains('open')) return false;
      const anims = typeof d.getAnimations === 'function' ? d.getAnimations() : [];
      return !anims.some((a) => a.playState === 'running');
    },
    [drawerSelector],
    3500
  );
}

async function selectDropdownValue(page, selector, value) {
  return page.evaluate((sel, val) => {
    const el = document.querySelector(sel);
    if (!el) return { found: false };
    const st = getComputedStyle(el);
    const hidden = st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity || '1') <= 0.05;
    const locked = Boolean(
      el.disabled ||
        el.getAttribute('aria-disabled') === 'true' ||
        el.classList.contains('is-sandbox-locked') ||
        hidden
    );
    const hasOption = Array.from(el.options || []).some((o) => o.value === val);
    if (!hasOption || el.disabled) {
      return { found: true, hasOption, locked, hidden, changed: false, value: el.value };
    }
    el.value = val;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return { found: true, hasOption, locked, hidden, changed: true, value: el.value };
  }, selector, value);
}

async function inspectControlLockState(page, selector) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { found: false, lockedOrHidden: false };
    const st = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const hidden =
      st.display === 'none' ||
      st.visibility === 'hidden' ||
      parseFloat(st.opacity || '1') <= 0.05 ||
      rect.width <= 0 ||
      rect.height <= 0;
    const row = el.closest('.settings-row, .settings-row-col');
    const rowSt = row ? getComputedStyle(row) : null;
    const rowHidden = rowSt
      ? rowSt.display === 'none' || rowSt.visibility === 'hidden' || parseFloat(rowSt.opacity || '1') <= 0.05
      : false;
    const disabled = Boolean(el.disabled || el.getAttribute('aria-disabled') === 'true');
    const lockedClass =
      el.classList.contains('is-sandbox-locked') ||
      Boolean(el.closest('.is-sandbox-locked')) ||
      st.pointerEvents === 'none';
    return {
      found: true,
      disabled,
      lockedClass,
      hidden: hidden || rowHidden,
      clickable: !hidden && !rowHidden && !disabled && !lockedClass,
      lockedOrHidden: disabled || lockedClass || hidden || rowHidden
    };
  }, selector);
}

async function sampleCanvasStats(page, canvasIds, stride = 4) {
  return page.evaluate((ids, step) => {
    const perCanvas = {};
    let totalNonZeroAlpha = 0;
    let combinedChecksum = 0;
    const buckets = new Set();

    for (const id of ids) {
      const cvs = document.getElementById(id);
      if (!cvs || cvs.width === 0 || cvs.height === 0) {
        perCanvas[id] = { found: Boolean(cvs), width: cvs?.width || 0, height: cvs?.height || 0, nonZeroAlpha: 0, checksum: 0 };
        continue;
      }
      const ctx = cvs.getContext('2d');
      const data = ctx.getImageData(0, 0, cvs.width, cvs.height).data;
      let nonZeroAlpha = 0;
      let checksum = 0;
      const inc = Math.max(1, step) * 4;
      for (let i = 0; i < data.length; i += inc) {
        const a = data[i + 3];
        if (a > 0) {
          nonZeroAlpha += 1;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          checksum = (checksum * 31 + r * 3 + g * 5 + b * 7 + a) >>> 0;
          if (a > 80) {
            buckets.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
          }
        }
      }
      totalNonZeroAlpha += nonZeroAlpha;
      combinedChecksum = (combinedChecksum ^ checksum) >>> 0;
      perCanvas[id] = { found: true, width: cvs.width, height: cvs.height, nonZeroAlpha, checksum };
    }

    return {
      totalNonZeroAlpha,
      combinedChecksum,
      colorBuckets: buckets.size,
      perCanvas
    };
  }, canvasIds, stride);
}

function getExpectedPhaseForHour(hf) {
  const h = ((hf % 24) + 24) % 24;
  if (h >= 4.6 && h < 7.2) return 'dawn';
  if (h >= 7.2 && h < 10.8) return 'day';
  if (h >= 10.8 && h < 14.0) return 'noon';
  if (h >= 14.0 && h < 17.2) return 'afternoon';
  if (h >= 17.2 && h < 19.6) return 'dusk';
  if (h >= 19.6 && h < 22.5) return 'night';
  return 'latenight';
}

function getExpectedSeasonForMonth(monthZeroBased) {
  if (monthZeroBased >= 2 && monthZeroBased <= 4) return 'Spring';
  if (monthZeroBased >= 5 && monthZeroBased <= 7) return 'Summer';
  if (monthZeroBased >= 8 && monthZeroBased <= 10) return 'Autumn';
  return 'Winter';
}

async function assertCanvasScaleOneToOne(page, canvasIds, label) {
  const report = await page.evaluate((ids) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const out = [];
    for (const id of ids) {
      const cvs = document.getElementById(id);
      if (!cvs) {
        out.push({ id, error: 'missing canvas' });
        continue;
      }
      const r = cvs.getBoundingClientRect();
      const ratioX = r.width > 0 ? (cvs.width / dpr) / r.width : 0;
      const ratioY = r.height > 0 ? (cvs.height / dpr) / r.height : 0;
      out.push({ id, ratioX, ratioY, cw: cvs.width, ch: cvs.height, rw: r.width, rh: r.height });
    }
    return out;
  }, canvasIds);

  for (const item of report) {
    assert.ok(!item.error, `[${label}] ${item.id}: ${item.error}`);
    assert.ok(
      Math.abs(item.ratioX - 1) <= 0.03 && Math.abs(item.ratioY - 1) <= 0.03,
      `[${label}] ${item.id} 1:1 scale mismatch: ratioX=${item.ratioX.toFixed(3)}, ratioY=${item.ratioY.toFixed(3)}`
    );
  }
}

async function assertWaterfallClearance(page, label) {
  const landscape = await page.evaluate(() => window.__dayNightDebug?.getTelemetry()?.landscape || null);
  assert.ok(landscape && landscape.ready, `[${label}] landscape telemetry not ready`);
  const wb = landscape.waterfallBounds;
  assert.ok(wb, `[${label}] missing waterfallBounds telemetry`);
  assert.ok(
    Number.isFinite(wb.exclLeft) &&
      Number.isFinite(wb.cliffLeft) &&
      Number.isFinite(wb.cliffRight) &&
      Number.isFinite(wb.exclRight) &&
      wb.exclLeft < wb.cliffLeft &&
      wb.cliffLeft < wb.cliffRight &&
      wb.cliffRight < wb.exclRight,
    `[${label}] invalid waterfallBounds geometry: ${JSON.stringify(wb)}`
  );
  assert.ok(Array.isArray(landscape.trees) && landscape.trees.length > 0, `[${label}] expected >= 1 tree`);
  for (const t of landscape.trees) {
    assert.equal(t.overlapsWaterfall, false, `[${label}] tree overlapsWaterfall=true: ${JSON.stringify(t)}`);
    const clearByBounds = t.rightEdge <= wb.exclLeft + 0.5 || t.leftEdge >= wb.exclRight - 0.5;
    assert.equal(
      clearByBounds,
      true,
      `[${label}] tree geometry violates exclusion [${wb.exclLeft}, ${wb.exclRight}]: ${JSON.stringify(t)}`
    );
  }
  assert.ok(
    Array.isArray(landscape.bushes) && landscape.bushes.length >= 2,
    `[${label}] expected >= 2 bushes, got ${landscape.bushes?.length}`
  );
  for (const b of landscape.bushes) {
    assert.ok(
      Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.r) && b.r > 0,
      `[${label}] invalid bush telemetry: ${JSON.stringify(b)}`
    );
  }
  return landscape;
}

async function findOpenScenePoint(page) {
  const pt = await page.evaluate(() => {
    const blockedSelector = [
      '#clockPanel', '#pomodoroWidget', '#lofiWidget', '#todoPanel',
      '#settingsDrawer', '.hud-top-bar', '.top-poem-bar', '.hud-poem-row',
      '#exitFocusBanner', 'button', 'input', 'select', 'a', 'label'
    ].join(', ');
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const xs = [0.5, 0.25, 0.75, 0.15, 0.85].map((f) => Math.round(vw * f));
    const ys = [0.62, 0.56, 0.68, 0.45, 0.35, 0.75, 0.25].map((f) => Math.round(vh * f));
    for (const y of ys) {
      for (const x of xs) {
        const el = document.elementFromPoint(x, y);
        if (el && !el.closest(blockedSelector)) {
          return { x, y, tag: el.tagName, id: el.id || null };
        }
      }
    }
    return null;
  });
  assert.ok(pt, 'Expected at least one open non-HUD scene coordinate for touch/pointer interaction');
  return pt;
}

describe('ClockTime33 Production E2E — Opaque-Box 4-Tier Suite', () => {
  /* ========================================================================
   * TIER 1: FEATURE COVERAGE (Happy Paths — >= 5 checks per feature area)
   * ======================================================================== */

  tierTest(1, 'Core Widgets & HUD Controls (Clock, Pomodoro, Lofi, To-Do, Poetry, Focus, Settings)', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-04-15T09:15:00+07:00',
        freeze: false,
        viewport: 'desktop'
      });
      await assertPageHealthy(page, { sameOriginOnly: true }, 'T1.1 initial desktop');

      await tierSubtest(t, 1, 'Clock renders digits/date/greeting, toggles 12H/24H, and syncs timezone via drawer', async () => {
        const initClock = await page.evaluate(() => ({
          digits: document.getElementById('clockDigits')?.textContent?.trim() || '',
          date: document.getElementById('clockDate')?.textContent?.trim() || '',
          greeting: document.getElementById('greeting')?.textContent?.trim() || '',
          tzPill: document.getElementById('tzPillText')?.textContent?.trim() || '',
          periodHidden: Boolean(document.getElementById('clockPeriod')?.hidden)
        }));
        assert.match(initClock.digits, /^\d{2}:\d{2}:\d{2}$/);
        assert.ok(initClock.date.length > 5);
        assert.ok(initClock.greeting.length > 2);
        assert.equal(initClock.periodHidden, true, '24H mode hides #clockPeriod');

        await page.click('#seg12h');
        const clock12 = await page.evaluate(() => ({
          seg12Active: document.getElementById('seg12h')?.classList.contains('active'),
          periodHidden: Boolean(document.getElementById('clockPeriod')?.hidden),
          periodText: document.getElementById('clockPeriod')?.textContent?.trim() || ''
        }));
        assert.equal(clock12.seg12Active, true);
        assert.equal(clock12.periodHidden, false);
        assert.match(clock12.periodText, /^(AM|PM)$/);

        await page.click('#seg24h');
        assert.equal(await page.evaluate(() => Boolean(document.getElementById('clockPeriod')?.hidden)), true);

        await page.click('#tzPillBtn');
        await waitForWithArgs(
          page,
          () => {
            const d = document.getElementById('settingsDrawer');
            if (!d || !d.classList.contains('open')) return false;
            const anims = typeof d.getAnimations === 'function' ? d.getAnimations() : [];
            const r = d.getBoundingClientRect();
            return !anims.some((a) => a.playState === 'running') && r.width > 0 && r.right <= window.innerWidth + 1;
          },
          [],
          3500
        );
        const tzRes = await selectDropdownValue(page, '#setTimezone', 'Asia/Tokyo');
        assert.equal(tzRes.changed, true);
        const afterTz = await page.evaluate(() => ({
          tzPill: document.getElementById('tzPillText')?.textContent || '',
          weatherCity: document.getElementById('weatherCity')?.textContent || '',
          tzCaption: document.getElementById('tzSubCaption')?.textContent || ''
        }));
        assert.match(afterTz.tzPill, /Tokyo/i);
        assert.match(afterTz.weatherCity, /Tokyo/i);
        assert.match(afterTz.tzCaption, /Tokyo/i);
        await closeDrawer(page, '#settingsClose', '#settingsDrawer');
      });

      await tierSubtest(t, 1, 'Pomodoro supports default 05:00, presets, steppers, Work/Break, 00 silent, play/pause, minimize', async () => {
        const init = await page.evaluate(() => ({
          min: document.getElementById('pomoMinInput')?.value,
          sec: document.getElementById('pomoSecInput')?.value,
          mini: document.getElementById('pomoMiniTime')?.textContent?.trim(),
          workActive: document.getElementById('pomoModeWork')?.classList.contains('active'),
          chimes: window.__pomoChimeCount || 0
        }));
        assert.equal(init.min, '05');
        assert.equal(init.sec, '00');
        assert.equal(init.mini, '05:00');
        assert.equal(init.workActive, true);

        await page.click('.pomo-preset-btn[data-mins="25"]');
        assert.equal(await page.evaluate(() => document.getElementById('pomoMinInput')?.value), '25');
        await page.click('.pomo-step-btn[data-target="min"][data-dir="-1"]');
        await page.click('.pomo-step-btn[data-target="sec"][data-dir="1"]');
        const stepped = await page.evaluate(() => ({
          min: document.getElementById('pomoMinInput')?.value,
          sec: document.getElementById('pomoSecInput')?.value
        }));
        assert.equal(stepped.min, '24');
        assert.equal(stepped.sec, '15');

        await page.click('#pomoModeBreak');
        assert.equal(await page.evaluate(() => document.getElementById('pomoModeBreak')?.classList.contains('active')), true);
        await page.click('#pomoSkip');
        const zeroed = await page.evaluate(() => ({
          min: document.getElementById('pomoMinInput')?.value,
          sec: document.getElementById('pomoSecInput')?.value,
          breakActive: document.getElementById('pomoModeBreak')?.classList.contains('active'),
          chimes: window.__pomoChimeCount || 0
        }));
        assert.equal(zeroed.min, '00');
        assert.equal(zeroed.sec, '00');
        assert.equal(zeroed.breakActive, true);
        assert.equal(zeroed.chimes, init.chimes);

        await page.click('#pomoReset');
        await page.click('#pomoModeWork');
        await page.click('#pomoPlay');
        await waitForWithArgs(
          page,
          () => getComputedStyle(document.getElementById('pomoPause')).display !== 'none',
          [],
          2000
        );
        await page.click('#pomoPause');
        await waitForWithArgs(
          page,
          () => getComputedStyle(document.getElementById('pomoPlay')).display !== 'none',
          [],
          2000
        );

        await page.click('#pomoMinimize');
        assert.equal(await page.evaluate(() => document.getElementById('pomodoroWidget')?.classList.contains('minimized')), true);
        await assertElementVisible(page, '#pomoMiniMeta', 'pomo mini meta');
        await page.click('#pomoMinimize');
      });

      await tierSubtest(t, 1, 'Lofi Radio toggles IDLE->MP3/SYNTH, animates bars, switches channels, mutes, and minimizes', async () => {
        const initBadge = await page.evaluate(() => document.getElementById('lofiSignalBadge')?.textContent?.trim());
        assert.equal(initBadge, 'IDLE');

        await page.click('#lofiToggle');
        await waitForWithArgs(page, () => document.getElementById('lofiWidget')?.classList.contains('playing'), [], 3000);
        await new Promise((r) => setTimeout(r, 140));
        const playingState = await page.evaluate(() => {
          const bars = Array.from(document.querySelectorAll('#lofiFullVisualizer .rhythm-bar'));
          return {
            badge: document.getElementById('lofiSignalBadge')?.textContent?.trim(),
            barCount: bars.length,
            hasScaleY: bars.some((b) => /scaleY\(/i.test(b.style.transform || ''))
          };
        });
        assert.match(playingState.badge, /^(MP3|SYNTH)$/);
        assert.ok(playingState.barCount >= 18);
        assert.equal(playingState.hasScaleY, true);

        const track0 = await page.evaluate(() => document.getElementById('lofiTrackName')?.textContent?.trim());
        await page.click('#lofiNext');
        const track1 = await page.evaluate(() => document.getElementById('lofiTrackName')?.textContent?.trim());
        assert.notEqual(track1, track0);
        await page.click('#lofiPrev');
        assert.equal(await page.evaluate(() => document.getElementById('lofiTrackName')?.textContent?.trim()), track0);

        await page.click('#lofiMuteBtn');
        const muted = await page.evaluate(() => ({
          pressed: document.getElementById('lofiMuteBtn')?.getAttribute('aria-pressed'),
          text: document.getElementById('lofiMuteBtn')?.textContent?.trim(),
          vol: document.getElementById('volPercent')?.textContent?.trim()
        }));
        assert.equal(muted.pressed, 'true');
        assert.equal(muted.text, 'MUTE');
        assert.equal(muted.vol, '0');
        await page.click('#lofiMuteBtn');

        await page.click('#lofiMinimizeBtn');
        assert.equal(await page.evaluate(() => document.getElementById('lofiWidget')?.classList.contains('minimized')), true);
        await assertElementVisible(page, '#lofiMiniBody', 'lofi mini body');
        await page.click('#lofiMiniPlayBtn');
        await waitForWithArgs(page, () => !document.getElementById('lofiWidget')?.classList.contains('playing'), [], 2000);
        await page.click('#lofiMinimizeBtn');
      });

      await tierSubtest(t, 1, 'To-Do Drawer adds, filters, completes, and clears tasks with progress & badge updates', async () => {
        await openDrawer(page, '#todoBtn', '#todoPanel');
        const initialUp = await page.evaluate(() => document.querySelectorAll('#todoListUpNext .task-card').length);

        await page.type('#todoInput', 'Review UI design tokens', { clear: true });
        await page.click('#todoAdd');
        const afterAdd = await page.evaluate(() => ({
          upCount: document.querySelectorAll('#todoListUpNext .task-card').length,
          badge: document.getElementById('todoCountBadge')?.textContent?.trim(),
          firstTitle: document.querySelector('#todoListUpNext .task-card .task-title')?.textContent?.trim()
        }));
        assert.equal(afterAdd.upCount, initialUp + 1);
        assert.equal(parseInt(afterAdd.badge, 10), initialUp + 1);
        assert.equal(afterAdd.firstTitle, 'Review UI design tokens');

        await page.click('.todo-filter-btn[data-filter="Design"]');
        const designTitles = await page.evaluate(() =>
          Array.from(document.querySelectorAll('#todoListUpNext .task-title')).map((el) => el.textContent.trim())
        );
        assert.ok(designTitles.includes('Review UI design tokens'));
        await page.click('.todo-filter-btn[data-filter="all"]');

        await page.click('#todoListUpNext .task-card:first-child .task-check');
        await page.click('#todoClearDone');
        const afterClear = await page.evaluate(() => ({
          doneCount: document.querySelectorAll('#todoListCompleted .task-card').length,
          toastVisible: document.getElementById('hudToast')?.classList.contains('visible')
        }));
        assert.equal(afterClear.doneCount, 0);
        assert.equal(afterClear.toastVisible, true);
        await closeDrawer(page, '#todoClose', '#todoPanel');
      });

      await tierSubtest(t, 1, 'Poetry Ribbon cycles poems and dismisses cleanly', async () => {
        const p0 = await page.evaluate(() => ({
          counter: document.getElementById('poemCounter')?.textContent?.trim(),
          text: document.getElementById('topPoemText')?.textContent?.trim()
        }));
        assert.equal(p0.counter, '01/18');

        await page.click('#poemNextBtn');
        await waitForWithArgs(page, () => document.getElementById('poemCounter')?.textContent?.trim() === '02/18', [], 2000);
        const p1Text = await page.evaluate(() => document.getElementById('topPoemText')?.textContent?.trim());
        assert.notEqual(p1Text, p0.text);

        await page.click('#poemDismissBtn');
        assert.equal(await page.evaluate(() => document.getElementById('topPoemBar')?.classList.contains('fading-out')), true);
      });

      await tierSubtest(t, 1, 'Focus Mode hides HUD chrome and restores via Exit button or Escape', async () => {
        await page.click('#focusBtn');
        await new Promise((r) => setTimeout(r, 380));
        const inFocus = await page.evaluate(() => ({
          bodyFocus: document.body.classList.contains('focus-mode'),
          pressed: document.getElementById('focusBtn')?.getAttribute('aria-pressed'),
          clockHidden: parseFloat(getComputedStyle(document.getElementById('clockPanel')).opacity || '1') <= 0.05 ||
            getComputedStyle(document.getElementById('clockPanel')).visibility === 'hidden',
          topLeftHidden: parseFloat(getComputedStyle(document.querySelector('.hud-top-left')).opacity || '1') <= 0.05 ||
            getComputedStyle(document.querySelector('.hud-top-left')).visibility === 'hidden',
          bannerVisible: parseFloat(getComputedStyle(document.getElementById('exitFocusBanner')).opacity || '0') > 0.5
        }));
        assert.equal(inFocus.bodyFocus, true);
        assert.equal(inFocus.pressed, 'true');
        assert.equal(inFocus.clockHidden, true);
        assert.equal(inFocus.topLeftHidden, true);
        assert.equal(inFocus.bannerVisible, true);

        await page.click('#exitFocusBtn');
        await new Promise((r) => setTimeout(r, 380));
        assert.equal(await page.evaluate(() => document.body.classList.contains('focus-mode')), false);

        await page.click('#focusBtn');
        await new Promise((r) => setTimeout(r, 250));
        await page.pressKey('Escape');
        await new Promise((r) => setTimeout(r, 380));
        assert.equal(await page.evaluate(() => document.body.classList.contains('focus-mode')), false);
      });

      await tierSubtest(t, 1, 'Settings Drawer toggles glassMode, fpsMode, Motion pause/resume, and Reset', async () => {
        await openDrawer(page, '#settingsBtn', '#settingsDrawer');
        await clickControl(page, 'input[name="glassMode"][value="subtle"]');
        assert.equal(await page.evaluate(() => document.documentElement.dataset.glass), 'subtle');
        await clickControl(page, 'input[name="fpsMode"][value="eco"]');
        assert.equal(await page.evaluate(() => window.__dayNightDebug.getTelemetry().fpsMode), 'eco');
        await closeDrawer(page, '#settingsClose', '#settingsDrawer');

        await page.click('#motionToggleBtn');
        const paused = await page.evaluate(() => ({
          attr: document.documentElement.getAttribute('data-motion'),
          fpsText: document.getElementById('fpsValueDisplay')?.textContent?.trim()
        }));
        assert.equal(paused.attr, 'paused');
        assert.equal(paused.fpsText, 'PAUSED');
        await page.click('#motionToggleBtn');
        assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-motion')), null);

        await openDrawer(page, '#settingsBtn', '#settingsDrawer');
        await page.click('#settingsResetBtn');
        const afterReset = await page.evaluate(() => ({
          glass: document.documentElement.dataset.glass,
          fpsMode: window.__dayNightDebug.getTelemetry().fpsMode,
          sandboxMode: window.__dayNightDebug.getTelemetry().sandboxMode,
          toastVisible: document.getElementById('hudToast')?.classList.contains('visible')
        }));
        assert.equal(afterReset.glass, 'vibrant');
        assert.equal(afterReset.fpsMode, 'auto');
        assert.equal(afterReset.sandboxMode, false);
        assert.equal(afterReset.toastVisible, true);
        await closeDrawer(page, '#settingsClose', '#settingsDrawer');
      });

      await tierSubtest(t, 1, 'Pomodoro supports desktop drag, double-click reset, and resize-to-mobile reset', async () => {
        const before = await page.evaluate(() => {
          const el = document.getElementById('pomodoroWidget');
          const r = el.getBoundingClientRect();
          return {
            top: r.top,
            left: r.left,
            hasOffset: el.classList.contains('has-drag-offset'),
            transform: el.style.transform || ''
          };
        });
        assert.equal(before.hasOffset, false);

        await page.drag('#pomoHeader .drag-title-wrap', 48, -32);
        await new Promise((r) => setTimeout(r, 80));
        const dragged = await page.evaluate(() => {
          const el = document.getElementById('pomodoroWidget');
          const r = el.getBoundingClientRect();
          return {
            top: r.top,
            left: r.left,
            hasOffset: el.classList.contains('has-drag-offset'),
            transform: el.style.transform || ''
          };
        });
        assert.equal(dragged.hasOffset, true, 'Desktop drag must add .has-drag-offset');
        assert.match(dragged.transform, /translate3d\(/i, 'Desktop drag must apply translate3d transform');
        assert.ok(dragged.top < before.top, `Expected widget to move up (${dragged.top} < ${before.top})`);

        await page.dblclick('#pomoHeader .drag-title-wrap');
        await new Promise((r) => setTimeout(r, 80));
        const afterDbl = await page.evaluate(() => {
          const el = document.getElementById('pomodoroWidget');
          return {
            hasOffset: el.classList.contains('has-drag-offset'),
            transform: el.style.transform || ''
          };
        });
        assert.equal(afterDbl.hasOffset, false, 'Double-click must clear .has-drag-offset');
        assert.equal(afterDbl.transform, '', 'Double-click must clear inline transform');

        await page.drag('#pomoHeader .drag-title-wrap', 48, -32);
        await waitForWithArgs(
          page,
          () => Boolean(document.getElementById('pomodoroWidget')?.classList.contains('has-drag-offset')),
          [],
          2000
        );
        await page.setViewport('phonePortrait');
        await new Promise((r) => setTimeout(r, 150));
        const afterResize = await page.evaluate(() => {
          const el = document.getElementById('pomodoroWidget');
          return {
            hasOffset: el.classList.contains('has-drag-offset'),
            transform: el.style.transform || ''
          };
        });
        assert.equal(afterResize.hasOffset, false, 'Resize to <= 720px mobile viewport must reset drag offset');
        assert.equal(afterResize.transform, '', 'Resize to <= 720px mobile viewport must clear inline transform');

        await page.setViewport('desktop');
        await new Promise((r) => setTimeout(r, 120));
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T1.1 end');
      });

      await tierSubtest(t, 1, 'Intro overview overlay opens on first visit, fits desktop/mobile cleanly, and closes on tap anywhere', async () => {
        await bootFreshPage(page, baseUrl, { clearStorage: true, viewport: 'desktop', dismissIntro: false });
        const initState = await page.evaluate(() => ({
          open: document.getElementById('introOverlay')?.classList.contains('open'),
          introVisible: window.__dayNightDebug?.getTelemetry()?.introVisible
        }));
        assert.equal(initState.open, true, 'Expected #introOverlay to open automatically on first visit');
        assert.equal(initState.introVisible, true);
        await assertStrictlyInViewport(page, '#introCard', 'desktop intro card bounds');
        await assertNoHorizontalOverflow(page, 'desktop intro overlay');

        await page.setViewport('phoneCompact');
        await new Promise((r) => setTimeout(r, 120));
        await assertStrictlyInViewport(page, '#introCard', 'phoneCompact intro card bounds');
        await assertNoHorizontalOverflow(page, 'phoneCompact intro overlay');

        await page.setViewport('desktop');
        await new Promise((r) => setTimeout(r, 100));
        await page.click('#introCard .intro-item');
        await waitForWithArgs(page, () => !document.getElementById('introOverlay')?.classList.contains('open'), [], 2500);
        assert.equal(
          await page.evaluate(() => localStorage.getItem('clocktime33_intro_seen_v1')),
          '1',
          'Dismissing intro overlay must persist seen flag'
        );

        await page.goto(`${baseUrl}/index.html`, { timeoutMs: 30_000 });
        await page.waitFor(() => Boolean(window.__dayNightDebug?.getTelemetry()?.landscape?.ready), 8000);
        assert.equal(
          await page.evaluate(() => Boolean(document.getElementById('introOverlay')?.classList.contains('open'))),
          false,
          'Seen intro overlay should not reopen automatically on subsequent visit'
        );

        await openDrawer(page, '#settingsBtn', '#settingsDrawer');
        await clickControl(page, '#introGuideBtn');
        await waitForWithArgs(page, () => document.getElementById('introOverlay')?.classList.contains('open'), [], 2500);
        assert.equal(
          await page.evaluate(() => Boolean(document.getElementById('settingsDrawer')?.classList.contains('open'))),
          false,
          'Clicking #introGuideBtn should close Settings drawer before showing overview'
        );

        await page.click('#introOverlay');
        await waitForWithArgs(page, () => !document.getElementById('introOverlay')?.classList.contains('open'), [], 2500);
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T1.1 intro overlay');
      });
    });
  });

  tierTest(1, 'Four Seasons, Seasonal Tree Animations & Waterfall-Adjacent Bushes', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-04-15T12:00:00+07:00',
        freeze: true,
        viewport: 'desktop'
      });

      await openDrawer(page, '#settingsBtn', '#settingsDrawer');
      await setToggleState(page, '#setSandboxMode', true);
      await closeDrawer(page, '#settingsClose', '#settingsDrawer');
      await page.click('.phase-pill-btn[data-phase="noon"]');
      await waitForWithArgs(page, () => document.documentElement.dataset.phase === 'noon', [], 4000);

      const seasonSnapshots = {};
      for (const season of SEASONS) {
        await tierSubtest(t, 1, `Season "${season}" renders distinct foliage, waterfall-safe trees, and bank bushes`, async () => {
          await openDrawer(page, '#settingsBtn', '#settingsDrawer');
          const res = await selectDropdownValue(page, '#setSeasonOverride', season);
          assert.equal(res.changed, true, `Failed to select season ${season}`);
          await waitForWithArgs(
            page,
            (s) =>
              window.__dayNightDebug.getTelemetry().effectiveSeason === s &&
              document.documentElement.dataset.season === s.toLowerCase(),
            [season],
            3500
          );
          const caption = await page.evaluate(() => document.getElementById('seasonActiveCaption')?.textContent?.trim() || '');
          assert.ok(caption.length > 0, '#seasonActiveCaption must be populated');
          assert.ok(!/Current:\s*Auto/i.test(caption), `#seasonActiveCaption remained static "${caption}" for season ${season}`);
          assert.match(caption, new RegExp(season, 'i'), `#seasonActiveCaption "${caption}" must reflect selected season "${season}"`);
          await closeDrawer(page, '#settingsClose', '#settingsDrawer');
          await new Promise((r) => setTimeout(r, 150));

          const landscape = await assertWaterfallClearance(page, `T1.2 ${season}`);
          assert.ok(landscape.bushes.length >= 4, `[${season}] expected >= 4 bushes beside waterfall, got ${landscape.bushes.length}`);
          const bushSides = new Set(landscape.bushes.map((b) => b.side).filter(Boolean));
          assert.ok(bushSides.size >= 2, `[${season}] expected bushes on both banks, got ${JSON.stringify([...bushSides])}`);

          const stats = await sampleCanvasStats(page, ['landscapeBaseCanvas', 'landscapeFxCanvas', 'seasonCanvas']);
          assert.ok(stats.perCanvas.landscapeBaseCanvas.nonZeroAlpha > 0, `[${season}] base canvas empty`);
          assert.ok(stats.perCanvas.landscapeFxCanvas.nonZeroAlpha > 0, `[${season}] fx canvas empty`);
          assert.ok(stats.perCanvas.seasonCanvas.nonZeroAlpha > 0, `[${season}] season particles canvas empty`);
          seasonSnapshots[season] = stats;
        });
      }

      await tierSubtest(t, 1, 'Seasonal tree canopies & particles animate across frames and differ from Spring to Winter', async () => {
        const frameA = await sampleCanvasStats(page, ['landscapeFxCanvas', 'seasonCanvas']);
        await new Promise((r) => setTimeout(r, 240));
        const frameB = await sampleCanvasStats(page, ['landscapeFxCanvas', 'seasonCanvas']);
        assert.notEqual(
          frameB.combinedChecksum,
          frameA.combinedChecksum,
          'Expected animated #landscapeFxCanvas / #seasonCanvas frames to change over time'
        );
        for (let i = 0; i < SEASONS.length; i += 1) {
          for (let j = i + 1; j < SEASONS.length; j += 1) {
            const sA = SEASONS[i];
            const sB = SEASONS[j];
            assert.notEqual(
              seasonSnapshots[sA].perCanvas.landscapeBaseCanvas.checksum,
              seasonSnapshots[sB].perCanvas.landscapeBaseCanvas.checksum,
              `${sA} and ${sB} base landscape palettes must differ visually`
            );
          }
        }
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T1.2 end');
      });
    });
  });

  tierTest(1, 'Six Holiday Events & Themed Accessories', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-07-15T20:30:00+07:00',
        freeze: true,
        viewport: 'desktop'
      });

      await openDrawer(page, '#settingsBtn', '#settingsDrawer');
      await setToggleState(page, '#setSandboxMode', true);
      let baselineStats = null;

      await tierSubtest(t, 1, 'Holiday override "none" clears activeHoliday and establishes deterministic paused-motion baseline', async () => {
        const res = await selectDropdownValue(page, '#setHolidayOverride', 'none');
        assert.equal(res.hasOption, true, '#setHolidayOverride must provide "none" option');
        assert.equal(res.changed, true);
        await waitForWithArgs(page, () => window.__dayNightDebug.getTelemetry().activeHoliday === null, [], 3000);
        const tel = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
        assert.equal(tel.activeHoliday, null);
        assert.equal(tel.landscape?.activeHoliday ?? null, null);
        await closeDrawer(page, '#settingsClose', '#settingsDrawer');
        await new Promise((r) => setTimeout(r, 150));

        await page.click('#motionToggleBtn');
        await waitForWithArgs(
          page,
          () => document.documentElement.getAttribute('data-motion') === 'paused',
          [],
          3000
        );
        const baselineA = await sampleCanvasStats(page, ['landscapeBaseCanvas', 'landscapeFxCanvas', 'seasonCanvas']);
        await new Promise((r) => setTimeout(r, 180));
        const baselineB = await sampleCanvasStats(page, ['landscapeBaseCanvas', 'landscapeFxCanvas', 'seasonCanvas']);
        assert.equal(
          baselineB.perCanvas.landscapeBaseCanvas.checksum,
          baselineA.perCanvas.landscapeBaseCanvas.checksum,
          'Paused motion must keep #landscapeBaseCanvas deterministic across baseline samples'
        );
        assert.equal(
          baselineB.perCanvas.landscapeFxCanvas.checksum,
          baselineA.perCanvas.landscapeFxCanvas.checksum,
          'Paused motion must keep #landscapeFxCanvas deterministic across baseline samples'
        );
        baselineStats = baselineB;
      });

      for (const hid of HOLIDAY_IDS) {
        await tierSubtest(t, 1, `Holiday "${hid}" previews via #setHolidayOverride and renders distinct accessories`, async () => {
          await openDrawer(page, '#settingsBtn', '#settingsDrawer');
          const res = await selectDropdownValue(page, '#setHolidayOverride', hid);
          assert.equal(res.hasOption, true, `#setHolidayOverride missing option "${hid}"`);
          assert.equal(res.changed, true);
          await waitForWithArgs(
            page,
            (target) =>
              window.__dayNightDebug.getTelemetry().activeHoliday === target &&
              window.__dayNightDebug.getTelemetry().landscape?.activeHoliday === target,
            [hid],
            3500
          );
          await closeDrawer(page, '#settingsClose', '#settingsDrawer');
          await new Promise((r) => setTimeout(r, 160));

          const stats = await sampleCanvasStats(page, ['landscapeBaseCanvas', 'landscapeFxCanvas', 'seasonCanvas']);
          assert.ok(stats.totalNonZeroAlpha > 0, `[${hid}] expected rendered landscape pixels`);
          assert.notEqual(
            stats.perCanvas.landscapeBaseCanvas.checksum,
            baselineStats.perCanvas.landscapeBaseCanvas.checksum,
            `[${hid}] meadow & static tree/prop base canvas must transform cleanly vs "none"`
          );
          assert.notEqual(
            stats.perCanvas.landscapeFxCanvas.checksum,
            baselineStats.perCanvas.landscapeFxCanvas.checksum,
            `[${hid}] tree garlands & dynamic holiday FX canvas must differ vs "none"`
          );
          const lTel = await page.evaluate(() => window.__dayNightDebug.getTelemetry().landscape);
          assert.ok(lTel && lTel.treeConnections >= 2, `[${hid}] expected >= 2 tree-to-tree garlands, got ${lTel?.treeConnections}`);
          if (hid === 'noel') {
            assert.ok(lTel.heroTree && lTel.heroTree.kind === 'pine', '[noel] expected right-side hero pine tree');
            assert.ok(lTel.heroTree.x > lTel.vw * 0.65, `[noel] expected heroTree on right side, got x=${lTel.heroTree.x}`);
            assert.equal(lTel.heroTree.overlapsWaterfall, false, '[noel] heroTree must stay clear of waterfall');
          } else if (hid === 'halloween') {
            assert.ok(lTel.heroTree && lTel.heroTree.kind === 'dead', '[halloween] expected right-side hero dead tree');
            assert.ok(lTel.heroTree.x > lTel.vw * 0.65, `[halloween] expected heroTree on right side, got x=${lTel.heroTree.x}`);
            assert.equal(lTel.heroTree.overlapsWaterfall, false, '[halloween] heroTree must stay clear of waterfall');
          } else if (hid === 'tet') {
            assert.equal(lTel.heroTree, null, '[tet] must NOT render extra hero big tree');
          }
          await assertWaterfallClearance(page, `T1.3 ${hid}`);
        });
      }

      await tierSubtest(t, 1, 'FPS Modes (Eco Saver / Auto 60-120 / Ultra) produce distinct budgets & canvas output', async () => {
        await page.evaluate(() => window.__dayNightDebug.setHoliday('noel'));
        await waitForWithArgs(page, () => window.__dayNightDebug.getTelemetry().activeHoliday === 'noel', [], 3000);

        const snapForMode = async (mode) => {
          await page.evaluate((m) => window.__dayNightDebug.setFpsMode(m), mode);
          await waitForWithArgs(
            page,
            (m) => {
              const t = window.__dayNightDebug.getTelemetry();
              return t.fpsMode === m && t.landscape?.qualityTier === m && document.documentElement.dataset.perf === m;
            },
            [mode],
            3000
          );
          await new Promise((r) => setTimeout(r, 120));
          const tel = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
          const stats = await sampleCanvasStats(page, ['landscapeBaseCanvas', 'landscapeFxCanvas']);
          return { tel, stats };
        };

        const eco = await snapForMode('eco');
        const auto = await snapForMode('auto');
        const high = await snapForMode('high');

        assert.ok(
          eco.tel.seasonPartsAllocated < auto.tel.seasonPartsAllocated &&
            auto.tel.seasonPartsAllocated < high.tel.seasonPartsAllocated,
          `Expected strictly increasing seasonPartsAllocated eco<auto<high: ${eco.tel.seasonPartsAllocated} / ${auto.tel.seasonPartsAllocated} / ${high.tel.seasonPartsAllocated}`
        );
        assert.ok(
          eco.tel.fireflyPartsAllocated < auto.tel.fireflyPartsAllocated &&
            auto.tel.fireflyPartsAllocated < high.tel.fireflyPartsAllocated,
          `Expected strictly increasing fireflyPartsAllocated eco<auto<high: ${eco.tel.fireflyPartsAllocated} / ${auto.tel.fireflyPartsAllocated} / ${high.tel.fireflyPartsAllocated}`
        );
        assert.ok(
          eco.tel.landscape.moteBudget < auto.tel.landscape.moteBudget &&
            auto.tel.landscape.moteBudget < high.tel.landscape.moteBudget,
          `Expected strictly increasing landscape.moteBudget eco<auto<high: ${eco.tel.landscape.moteBudget} / ${auto.tel.landscape.moteBudget} / ${high.tel.landscape.moteBudget}`
        );
        const visualDiffers =
          eco.stats.perCanvas.landscapeBaseCanvas.checksum !== high.stats.perCanvas.landscapeBaseCanvas.checksum ||
          eco.stats.perCanvas.landscapeFxCanvas.checksum !== high.stats.perCanvas.landscapeFxCanvas.checksum;
        assert.equal(visualDiffers, true, 'Eco Saver vs Ultra must render visibly different richness on landscape canvases');
        await page.evaluate(() => window.__dayNightDebug.setFpsMode('auto'));
      });

      await page.evaluate(() => window.__dayNightDebug.setHoliday('noel'));
      await waitForWithArgs(page, () => window.__dayNightDebug.getTelemetry().activeHoliday === 'noel', [], 3000);
      await page.evaluate(() => window.__dayNightDebug.setHoliday('auto'));
      await waitForWithArgs(page, () => window.__dayNightDebug.getTelemetry().activeHoliday === null, [], 3000);

      await page.click('#motionToggleBtn');
      await waitForWithArgs(page, () => document.documentElement.getAttribute('data-motion') === null, [], 3000);

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T1.3 end');
    });
  });

  tierTest(1, 'Sandbox OFF Default vs Sandbox ON Behavior', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      // Spring noon (12:00 UTC+7, April 15 -> non-holiday, noon, Spring)
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-04-15T12:00:00+07:00',
        freeze: true,
        viewport: 'desktop'
      });

      await tierSubtest(t, 1, 'Sandbox defaults to OFF and matches real-time phase, season, and holiday', async () => {
        const tel = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
        assert.equal(tel.sandboxMode, false);
        assert.equal(tel.effectiveTheme, getExpectedPhaseForHour(12.0));
        assert.equal(tel.effectiveSeason, getExpectedSeasonForMonth(3));
        assert.equal(tel.activeHoliday, null);
        await openDrawer(page, '#settingsBtn', '#settingsDrawer');
        assert.equal(await readToggleState(page, '#setSandboxMode'), false);
      });

      await tierSubtest(t, 1, 'Sandbox OFF locks or hides manual Phase, Theme Card, Season, and Holiday controls', async () => {
        for (const sel of [
          '.phase-pill-btn[data-phase="night"]',
          '#phaseAutoCycleBtn',
          '#themeCardSelector',
          '#setSeasonOverride',
          '#setHolidayOverride'
        ]) {
          const lock = await inspectControlLockState(page, sel);
          assert.equal(lock.found, true, `Control missing: ${sel}`);
          assert.equal(lock.lockedOrHidden, true, `Control ${sel} must be locked or hidden when Sandbox OFF`);
        }

        // Try clicking phase pill if visible; verify state does not mutate
        const nightLock = await inspectControlLockState(page, '.phase-pill-btn[data-phase="night"]');
        if (!nightLock.hidden) {
          await page.click('.phase-pill-btn[data-phase="night"]');
        }
        await selectDropdownValue(page, '#setSeasonOverride', 'Winter');
        await selectDropdownValue(page, '#setHolidayOverride', 'noel');

        const telAfter = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
        assert.equal(telAfter.effectiveTheme, 'noon');
        assert.equal(telAfter.effectiveSeason, 'Spring');
        assert.equal(telAfter.activeHoliday, null);
      });

      await tierSubtest(t, 1, 'Toggling Sandbox ON unlocks manual Phase, Theme Card, Season, and Holiday controls', async () => {
        await openDrawer(page, '#settingsBtn', '#settingsDrawer');
        await setToggleState(page, '#setSandboxMode', true);
        const tel = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
        assert.equal(tel.sandboxMode, true);
        for (const sel of [
          '.phase-pill-btn[data-phase="night"]',
          '#phaseAutoCycleBtn',
          '#themeCardSelector',
          '#setSeasonOverride',
          '#setHolidayOverride'
        ]) {
          const lock = await inspectControlLockState(page, sel);
          assert.equal(lock.clickable, true, `Control ${sel} must be enabled & clickable when Sandbox ON`);
        }
      });

      await tierSubtest(t, 1, 'Sandbox ON applies manual Phase, Season, and Holiday overrides immediately', async () => {
        await selectDropdownValue(page, '#setSeasonOverride', 'Winter');
        await selectDropdownValue(page, '#setHolidayOverride', 'noel');
        await closeDrawer(page, '#settingsClose', '#settingsDrawer');
        await page.click('.phase-pill-btn[data-phase="night"]');
        await waitForWithArgs(
          page,
          () => {
            const tel = window.__dayNightDebug.getTelemetry();
            return (
              tel.effectiveTheme === 'night' &&
              document.documentElement.dataset.phase === 'night' &&
              tel.effectiveSeason === 'Winter' &&
              tel.activeHoliday === 'noel'
            );
          },
          [],
          5000
        );
      });

      await tierSubtest(t, 1, 'Toggling Sandbox back OFF immediately restores real-time Phase, Season, and Holiday', async () => {
        await openDrawer(page, '#settingsBtn', '#settingsDrawer');
        await setToggleState(page, '#setSandboxMode', false);
        await waitForWithArgs(
          page,
          () => {
            const tel = window.__dayNightDebug.getTelemetry();
            return (
              tel.sandboxMode === false &&
              tel.effectiveTheme === 'noon' &&
              tel.effectiveSeason === 'Spring' &&
              tel.activeHoliday === null
            );
          },
          [],
          5000
        );
        await closeDrawer(page, '#settingsClose', '#settingsDrawer');
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T1.4 end');
      });
    });
  });

  tierTest(1, 'Firefly Presence, Reduced Speed & Attraction + Mobile Touch Basics', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-07-15T21:30:00+07:00',
        freeze: true,
        viewport: 'desktop'
      });

      await tierSubtest(t, 1, 'Firefly telemetry exposes bounded reduced speed and reduced pointer attraction', async () => {
        const fm = await page.evaluate(() => window.__dayNightDebug.getTelemetry().fireflyMetrics);
        assert.ok(fm && fm.count > 0, `Expected firefly count > 0, got ${JSON.stringify(fm)}`);
        assert.ok(fm.maxSpeed > 0 && fm.maxSpeed <= 0.55, `Expected reduced maxSpeed <= 0.55, got ${fm.maxSpeed}`);
        assert.ok(fm.pullStrength > 0 && fm.pullStrength <= 0.0025, `Expected reduced pullStrength <= 0.0025, got ${fm.pullStrength}`);
        assert.ok(fm.attractionRadius > 0 && fm.attractionRadius <= 260, `Expected attractionRadius <= 260, got ${fm.attractionRadius}`);
        assert.ok(fm.orbitStrength >= 0 && fm.orbitStrength <= 0.6, `Expected reduced orbitStrength <= 0.6, got ${fm.orbitStrength}`);
      });

      await tierSubtest(t, 1, 'Fireflies render luminous pixels on #particlesCanvas and drift smoothly across frames', async () => {
        await new Promise((r) => setTimeout(r, 150));
        const a = await sampleCanvasStats(page, ['particlesCanvas']);
        assert.ok(a.perCanvas.particlesCanvas.nonZeroAlpha > 0, 'Expected visible fireflies on #particlesCanvas');
        await new Promise((r) => setTimeout(r, 220));
        const b = await sampleCanvasStats(page, ['particlesCanvas']);
        assert.notEqual(b.perCanvas.particlesCanvas.checksum, a.perCanvas.particlesCanvas.checksum, 'Expected fireflies to animate');
      });

      await tierSubtest(t, 1, 'Toggling #setFireflies OFF clears #particlesCanvas and ON restores fireflies', async () => {
        await openDrawer(page, '#settingsBtn', '#settingsDrawer');
        await setToggleState(page, '#setFireflies', false);
        await new Promise((r) => setTimeout(r, 120));
        const offStats = await sampleCanvasStats(page, ['particlesCanvas']);
        assert.equal(offStats.perCanvas.particlesCanvas.nonZeroAlpha, 0, 'Expected 0 lit firefly pixels when disabled');

        await setToggleState(page, '#setFireflies', true);
        await new Promise((r) => setTimeout(r, 120));
        const onStats = await sampleCanvasStats(page, ['particlesCanvas']);
        assert.ok(onStats.perCanvas.particlesCanvas.nonZeroAlpha > 0, 'Expected lit fireflies after re-enabling');
        await closeDrawer(page, '#settingsClose', '#settingsDrawer');
      });

      await tierSubtest(t, 1, 'Mobile touch (phoneCompact 375x667) opens & closes Settings and To-Do drawers via tapSelector', async () => {
        await page.setViewport('phoneCompact');
        await new Promise((r) => setTimeout(r, 150));

        await openDrawer(page, '#settingsBtn', '#settingsDrawer', { useTap: true });
        await assertNoHorizontalOverflow(page, 'T1.5 phoneCompact settings open');
        await closeDrawer(page, '#settingsClose', '#settingsDrawer', { useTap: true });

        await openDrawer(page, '#todoBtn', '#todoPanel', { useTap: true });
        await assertNoHorizontalOverflow(page, 'T1.5 phoneCompact todo open');
        await closeDrawer(page, '#todoClose', '#todoPanel', { useTap: true });
      });

      await tierSubtest(t, 1, 'Mobile touch toggles Sandbox and minimizes Pomodoro cleanly via tapSelector', async () => {
        await openDrawer(page, '#settingsBtn', '#settingsDrawer', { useTap: true });
        await setToggleState(page, '#setSandboxMode', true, { useTap: true });
        assert.equal(await page.evaluate(() => window.__dayNightDebug.getTelemetry().sandboxMode), true);
        await setToggleState(page, '#setSandboxMode', false, { useTap: true });
        await closeDrawer(page, '#settingsClose', '#settingsDrawer', { useTap: true });

        await page.tapSelector('#pomoMinimize');
        assert.equal(await page.evaluate(() => document.getElementById('pomodoroWidget')?.classList.contains('minimized')), true);
        await page.tapSelector('#pomoMinimize');
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T1.5 end');
      });
    });
  });

  /* ========================================================================
   * TIER 2: BOUNDARY & CORNER CASES (>= 5 boundary areas, >= 5 cases each)
   * ======================================================================== */

  tierTest(2, '7-Day Holiday Window Boundaries (Day -1, Day 0, Day 6, Day +7) & Month/Year Rollovers', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-07-15T12:00:00+07:00',
        freeze: true,
        viewport: 'desktop'
      });

      const assertDateHoliday = async (iso, expected) => {
        const actual = await page.evaluate((d) => {
          window.__dayNightDebug.setDate(d);
          return window.__dayNightDebug.getTelemetry().activeHoliday;
        }, iso);
        assert.equal(actual, expected, `Date ${iso}: expected activeHoliday=${expected}, got ${actual}`);
      };

      await tierSubtest(t, 2, 'Halloween 7-day window crosses Oct 31 -> Nov 6 cleanly', async () => {
        await assertDateHoliday('2026-10-30', null);
        await assertDateHoliday('2026-10-31', 'halloween');
        await assertDateHoliday('2026-11-01', 'halloween');
        await assertDateHoliday('2026-11-06', 'halloween');
        await assertDateHoliday('2026-11-07', null);
      });

      await tierSubtest(t, 2, 'Noel -> New Year window crosses Dec 25..31 -> Jan 1..7 year boundary', async () => {
        await assertDateHoliday('2026-12-24', null);
        await assertDateHoliday('2026-12-25', 'noel');
        await assertDateHoliday('2026-12-31', 'noel');
        await assertDateHoliday('2027-01-01', 'newyear');
        await assertDateHoliday('2027-01-07', 'newyear');
        await assertDateHoliday('2027-01-08', null);
      });

      await tierSubtest(t, 2, 'Valentine 2027 uncontested 7-day window (Feb 14..20)', async () => {
        await assertDateHoliday('2027-02-13', null);
        await assertDateHoliday('2027-02-14', 'valentine');
        await assertDateHoliday('2027-02-20', 'valentine');
        await assertDateHoliday('2027-02-21', null);
      });

      await tierSubtest(t, 2, 'New Year 2026 initial boot boundary (Jan 1..7) and setDate(null) restore via debug API', async () => {
        await assertDateHoliday('2026-01-01', 'newyear');
        await assertDateHoliday('2026-01-07', 'newyear');
        await assertDateHoliday('2026-01-08', null);

        const restored = await page.evaluate(() => {
          window.__dayNightDebug.setDate(null);
          const tel = window.__dayNightDebug.getTelemetry();
          return { activeHoliday: tel.activeHoliday, effectiveSeason: tel.effectiveSeason };
        });
        assert.equal(restored.activeHoliday, null, 'setDate(null) must clear holiday back to booted July date');
        assert.equal(restored.effectiveSeason, 'Summer', 'setDate(null) must restore booted Summer season');
      });

      await tierSubtest(t, 2, 'Cold boot via setClockMock on Dec 31 activates Noel automatically with Sandbox OFF', async () => {
        await bootFreshPage(page, baseUrl, {
          clockIso: '2026-12-31T20:00:00+07:00',
          freeze: true,
          viewport: 'desktop',
          clearStorage: true
        });
        const tel = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
        assert.equal(tel.sandboxMode, false);
        assert.equal(tel.activeHoliday, 'noel');
        assert.equal(tel.effectiveSeason, 'Winter');
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T2.1 end');
      });
    });
  });

  tierTest(2, '2026 & 2027 Vietnamese Lunar Calendar Dates, Overlap Precedence & Season Month Boundaries', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-07-15T12:00:00+07:00',
        freeze: true,
        viewport: 'desktop'
      });

      const assertDateHolidayAndSeason = async (iso, expectedHoliday, expectedSeason) => {
        const res = await page.evaluate((d) => {
          window.__dayNightDebug.setDate(d);
          const tel = window.__dayNightDebug.getTelemetry();
          return { activeHoliday: tel.activeHoliday, effectiveSeason: tel.effectiveSeason };
        }, iso);
        assert.equal(res.activeHoliday, expectedHoliday, `Date ${iso}: expected holiday=${expectedHoliday}, got ${res.activeHoliday}`);
        if (expectedSeason) {
          assert.equal(res.effectiveSeason, expectedSeason, `Date ${iso}: expected season=${expectedSeason}, got ${res.effectiveSeason}`);
        }
      };

      await tierSubtest(t, 2, '2026 Valentine (Feb 14..16) -> Tết overlap precedence (Feb 17..23)', async () => {
        await assertDateHolidayAndSeason('2026-02-13', null, 'Winter');
        await assertDateHolidayAndSeason('2026-02-14', 'valentine', 'Winter');
        await assertDateHolidayAndSeason('2026-02-16', 'valentine', 'Winter');
        await assertDateHolidayAndSeason('2026-02-17', 'tet', 'Winter');
        await assertDateHolidayAndSeason('2026-02-20', 'tet', 'Winter');
        await assertDateHolidayAndSeason('2026-02-23', 'tet', 'Winter');
        await assertDateHolidayAndSeason('2026-02-24', null, 'Winter');
      });

      await tierSubtest(t, 2, '2027 Vietnamese Tết Lunar New Year (Feb 06..12)', async () => {
        await assertDateHolidayAndSeason('2027-02-05', null, 'Winter');
        await assertDateHolidayAndSeason('2027-02-06', 'tet', 'Winter');
        await assertDateHolidayAndSeason('2027-02-12', 'tet', 'Winter');
        await assertDateHolidayAndSeason('2027-02-13', null, 'Winter');
      });

      await tierSubtest(t, 2, '2026 Mid-Autumn Festival (Sep 25..Oct 01, month rollover)', async () => {
        await assertDateHolidayAndSeason('2026-09-24', null, 'Autumn');
        await assertDateHolidayAndSeason('2026-09-25', 'midautumn', 'Autumn');
        await assertDateHolidayAndSeason('2026-10-01', 'midautumn', 'Autumn');
        await assertDateHolidayAndSeason('2026-10-02', null, 'Autumn');
      });

      await tierSubtest(t, 2, '2027 Mid-Autumn Festival (Sep 15..21)', async () => {
        await assertDateHolidayAndSeason('2027-09-14', null, 'Autumn');
        await assertDateHolidayAndSeason('2027-09-15', 'midautumn', 'Autumn');
        await assertDateHolidayAndSeason('2027-09-21', 'midautumn', 'Autumn');
        await assertDateHolidayAndSeason('2027-09-22', null, 'Autumn');
      });

      await tierSubtest(t, 2, 'Season month boundaries & DayNightHolidays lunar API contract', async () => {
        await assertDateHolidayAndSeason('2026-02-28', null, 'Winter');
        await assertDateHolidayAndSeason('2026-03-01', null, 'Spring');
        await assertDateHolidayAndSeason('2026-05-31', null, 'Spring');
        await assertDateHolidayAndSeason('2026-06-01', null, 'Summer');
        await assertDateHolidayAndSeason('2026-08-31', null, 'Summer');
        await assertDateHolidayAndSeason('2026-09-01', null, 'Autumn');
        await assertDateHolidayAndSeason('2026-11-30', null, 'Autumn');
        await assertDateHolidayAndSeason('2026-12-01', null, 'Winter');
        await assertDateHolidayAndSeason('2026-12-25', 'noel', 'Winter');

        const restoredFromNull = await page.evaluate(() => {
          window.__dayNightDebug.setDate(null);
          const tel = window.__dayNightDebug.getTelemetry();
          return { activeHoliday: tel.activeHoliday, effectiveSeason: tel.effectiveSeason };
        });
        assert.equal(restoredFromNull.activeHoliday, null, 'setDate(null) must restore booted July non-holiday state');
        assert.equal(restoredFromNull.effectiveSeason, 'Summer', 'setDate(null) must restore booted July Summer season');

        const holidayDebugRes = await page.evaluate(() => {
          const hasSetHoliday = typeof window.__dayNightDebug?.setHoliday === 'function';
          if (!hasSetHoliday) return { hasSetHoliday };
          window.__dayNightDebug.setSandboxMode(true);
          window.__dayNightDebug.setHoliday('halloween');
          const previewHoliday = window.__dayNightDebug.getTelemetry().activeHoliday;
          window.__dayNightDebug.setHoliday('auto');
          const autoHoliday = window.__dayNightDebug.getTelemetry().activeHoliday;
          window.__dayNightDebug.setSandboxMode(false);
          const finalHoliday = window.__dayNightDebug.getTelemetry().activeHoliday;
          return { hasSetHoliday, previewHoliday, autoHoliday, finalHoliday };
        });
        assert.equal(holidayDebugRes.hasSetHoliday, true, 'window.__dayNightDebug.setHoliday must be a function');
        assert.equal(holidayDebugRes.previewHoliday, 'halloween');
        assert.equal(holidayDebugRes.autoHoliday, null);
        assert.equal(holidayDebugRes.finalHoliday, null);

        const api = await page.evaluate(() => ({
          ids: window.DayNightHolidays?.HOLIDAY_IDS || [],
          tet2026: window.DayNightHolidays?.getLunarHolidayGregorianDate('tet', 2026),
          tet2027: window.DayNightHolidays?.getLunarHolidayGregorianDate('tet', 2027),
          mid2026: window.DayNightHolidays?.getLunarHolidayGregorianDate('midautumn', 2026),
          mid2027: window.DayNightHolidays?.getLunarHolidayGregorianDate('midautumn', 2027)
        }));
        assert.deepEqual(api.ids, HOLIDAY_IDS);
        assert.deepEqual(api.tet2026, { year: 2026, month: 2, day: 17 });
        assert.deepEqual(api.tet2027, { year: 2027, month: 2, day: 6 });
        assert.deepEqual(api.mid2026, { year: 2026, month: 9, day: 25 });
        assert.deepEqual(api.mid2027, { year: 2027, month: 9, day: 15 });
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T2.2 end');
      });
    });
  });

  tierTest(2, 'Narrow Viewport Waterfall Tree Clearance, Bushes & 1:1 Canvas Scale (320px, 375px, 568x320, 1440x900)', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-04-15T12:00:00+07:00',
        freeze: true,
        viewport: 'desktop'
      });

      await openDrawer(page, '#settingsBtn', '#settingsDrawer');
      await setToggleState(page, '#setSandboxMode', true);
      await closeDrawer(page, '#settingsClose', '#settingsDrawer');

      const vps = [
        EXTRA_VIEWPORTS.phoneUltraCompact,
        VIEWPORTS.phoneCompact,
        EXTRA_VIEWPORTS.phoneLandscapeUltra,
        VIEWPORTS.desktop
      ];

      for (const vp of vps) {
        await tierSubtest(t, 2, `Viewport ${vp.width}x${vp.height} maintains waterfall clearance across all 4 seasons`, async () => {
          await page.setViewport(vp);
          await new Promise((r) => setTimeout(r, 150));

          for (const season of SEASONS) {
            await page.evaluate((s) => {
              const sel = document.getElementById('setSeasonOverride');
              if (sel) {
                sel.value = s;
                sel.dispatchEvent(new Event('change', { bubbles: true }));
              }
            }, season);
            await waitForWithArgs(page, (s) => window.__dayNightDebug.getTelemetry().effectiveSeason === s, [season], 3000);
            await new Promise((r) => setTimeout(r, 100));

            await assertWaterfallClearance(page, `T2.3 ${vp.width}x${vp.height} ${season}`);
            await assertCanvasScaleOneToOne(
              page,
              ['landscapeBaseCanvas', 'landscapeFxCanvas'],
              `T2.3 ${vp.width}x${vp.height} ${season}`
            );
          }
        });
      }

      await tierSubtest(t, 2, 'Waterfall bushes sit beside both banks without obstructing water chute or plunge center (320x568 & 1440x900)', async () => {
        for (const vp of [EXTRA_VIEWPORTS.phoneUltraCompact, VIEWPORTS.desktop]) {
          await page.setViewport(vp);
          await new Promise((r) => setTimeout(r, 140));
          const landscape = await assertWaterfallClearance(page, `T2.3 ${vp.width}x${vp.height} bush geometry`);
          const wb = landscape.waterfallBounds;
          const cliffSpan = wb.cliffRight - wb.cliffLeft;
          const estCliffU = wb.cliffU || cliffSpan / 2.28;
          const streamW = wb.streamW || Math.max(10, Math.min(estCliffU * 0.25, (landscape.vw || vp.width) * 0.025));

          const leftBushes = landscape.bushes.filter((b) => b.side === 'left');
          const rightBushes = landscape.bushes.filter((b) => b.side === 'right');
          assert.ok(leftBushes.length >= 2, `[${vp.width}x${vp.height}] expected >= 2 left-bank bushes, got ${leftBushes.length}`);
          assert.ok(rightBushes.length >= 2, `[${vp.width}x${vp.height}] expected >= 2 right-bank bushes, got ${rightBushes.length}`);

          for (const b of landscape.bushes) {
            assert.ok(
              b.x >= 0 && b.x <= (landscape.vw || vp.width),
              `[${vp.width}x${vp.height}] bush out of viewport horizontally: ${JSON.stringify(b)}`
            );
            assert.ok(
              Math.abs(b.x - wb.wfX) <= cliffSpan * 1.1,
              `[${vp.width}x${vp.height}] bush too far from waterfall banks: ${JSON.stringify(b)}`
            );
            if (b.y < wb.poolY) {
              const clearsChute =
                b.x + b.r * 0.25 <= wb.wfX - streamW * 0.5 ||
                b.x - b.r * 0.25 >= wb.wfX + streamW * 0.8;
              assert.equal(
                clearsChute,
                true,
                `[${vp.width}x${vp.height}] bush obstructs vertical water chute around wfX=${wb.wfX}: ${JSON.stringify(b)}`
              );
            }
            const distToPlunge = Math.hypot(b.x - wb.wfX, b.y - wb.poolY);
            assert.ok(
              distToPlunge >= streamW * 1.1 + b.r * 0.4,
              `[${vp.width}x${vp.height}] bush sits over plunge pool center (${distToPlunge.toFixed(1)}px): ${JSON.stringify(b)}`
            );
            if (b.side === 'left') {
              assert.ok(b.x + b.r * 0.25 < wb.wfX + streamW * 0.2, `Left bush crosses stream center: ${JSON.stringify(b)}`);
            } else if (b.side === 'right') {
              assert.ok(b.x - b.r * 0.25 > wb.wfX - streamW * 0.2, `Right bush crosses stream center: ${JSON.stringify(b)}`);
            }
          }
          const maxLeftX = Math.max(...leftBushes.map((b) => b.x));
          const minRightX = Math.min(...rightBushes.map((b) => b.x));
          assert.ok(
            maxLeftX < minRightX,
            `[${vp.width}x${vp.height}] left bushes (${maxLeftX.toFixed(1)}) must remain left of right bushes (${minRightX.toFixed(1)})`
          );
        }
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T2.3 end');
      });
    });
  });

  tierTest(2, 'Firefly Pointer & Touch Release Decay', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-07-15T21:45:00+07:00',
        freeze: true,
        viewport: 'desktop'
      });

      await tierSubtest(t, 2, 'Initial firefly mouseActive is false before user pointer input', async () => {
        const fm = await page.evaluate(() => window.__dayNightDebug.getTelemetry().fireflyMetrics);
        assert.equal(fm.mouseActive, false);
        assert.ok(fm.maxSpeed <= 0.55);
      });

      await tierSubtest(t, 2, 'Desktop pointermove activates gentle bounded attraction without swarming spike', async () => {
        await page.evaluate(() => {
          document.dispatchEvent(new PointerEvent('pointermove', { clientX: 720, clientY: 450, bubbles: true }));
        });
        await waitForWithArgs(page, () => window.__dayNightDebug.getTelemetry().fireflyMetrics.mouseActive === true, [], 2000);
        const fm = await page.evaluate(() => window.__dayNightDebug.getTelemetry().fireflyMetrics);
        assert.equal(fm.mouseActive, true);
        assert.ok(fm.pullStrength <= 0.0025, `pullStrength too high: ${fm.pullStrength}`);
        assert.ok(fm.maxSpeed <= 0.55, `maxSpeed too high: ${fm.maxSpeed}`);
      });

      await tierSubtest(t, 2, 'Desktop pointerleave clears mouseActive attraction cleanly', async () => {
        await page.evaluate(() => {
          document.dispatchEvent(new PointerEvent('pointerleave', { bubbles: false }));
        });
        await waitForWithArgs(page, () => window.__dayNightDebug.getTelemetry().fireflyMetrics.mouseActive === false, [], 2500);
      });

      await tierSubtest(t, 2, 'Mobile touch pointerdown/touchstart activates firefly attraction', async () => {
        await page.setViewport('phonePortrait');
        await new Promise((r) => setTimeout(r, 150));
        const pt = await findOpenScenePoint(page);
        await page.evaluate((x, y) => {
          const target = document.getElementById('scene') || document;
          target.dispatchEvent(
            new PointerEvent('pointerdown', {
              pointerType: 'touch',
              clientX: x,
              clientY: y,
              bubbles: true
            })
          );
        }, pt.x, pt.y);
        await waitForWithArgs(page, () => window.__dayNightDebug.getTelemetry().fireflyMetrics.mouseActive === true, [], 2000);
      });

      await tierSubtest(t, 2, 'Mobile touch release (pointerup + CDP tap) decays mouseActive back to false', async () => {
        const pt = await findOpenScenePoint(page);
        await page.evaluate((x, y) => {
          const target = document.getElementById('scene') || document;
          target.dispatchEvent(
            new PointerEvent('pointerup', {
              pointerType: 'touch',
              clientX: x,
              clientY: y,
              bubbles: true
            })
          );
        }, pt.x, pt.y);
        // Also exercise genuine CDP touch tap on an open landscape point
        await page.tap(pt.x, pt.y);
        await waitForWithArgs(page, () => window.__dayNightDebug.getTelemetry().fireflyMetrics.mouseActive === false, [], 3000);
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T2.4 end');
      });
    });
  });

  tierTest(2, 'Sandbox OFF Ignores Stale localStorage & Rejects Overrides + Pomodoro/To-Do Boundary Inputs', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });

      await tierSubtest(t, 2, 'Sandbox OFF ignores stale theme/season/holiday in localStorage on boot', async () => {
        await bootFreshPage(page, baseUrl, {
          clockIso: '2026-07-15T12:00:00+07:00',
          freeze: true,
          viewport: 'desktop',
          clearStorage: true,
          seedStorage: {
            daynight_settings: JSON.stringify({
              sandboxMode: false,
              theme: 'dawn',
              seasonOverride: 'Winter',
              holidayOverride: 'halloween'
            })
          }
        });
        const tel = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
        assert.equal(tel.sandboxMode, false);
        assert.equal(tel.effectiveTheme, 'noon');
        assert.equal(tel.effectiveSeason, 'Summer');
        assert.equal(tel.activeHoliday, null);
      });

      await tierSubtest(t, 2, 'Sandbox OFF rejects UI clicks/changes on manual sky, season, and holiday controls', async () => {
        await openDrawer(page, '#settingsBtn', '#settingsDrawer');
        const pillLock = await inspectControlLockState(page, '.phase-pill-btn[data-phase="night"]');
        if (!pillLock.hidden) await page.click('.phase-pill-btn[data-phase="night"]');
        const cardLock = await inspectControlLockState(page, '#themeCardSelector');
        if (!cardLock.hidden) await page.click('#themeCardSelector');
        await selectDropdownValue(page, '#setSeasonOverride', 'Winter');
        await selectDropdownValue(page, '#setHolidayOverride', 'noel');

        const tel = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
        assert.equal(tel.effectiveTheme, 'noon');
        assert.equal(tel.effectiveSeason, 'Summer');
        assert.equal(tel.activeHoliday, null);
        await closeDrawer(page, '#settingsClose', '#settingsDrawer');
      });

      await tierSubtest(t, 2, 'Pomodoro 00 skip preserves active mode and suppresses completion chime', async () => {
        const chimes0 = await page.evaluate(() => window.__pomoChimeCount || 0);
        await page.click('#pomoModeBreak');
        await page.click('#pomoSkip');
        const state = await page.evaluate(() => ({
          min: document.getElementById('pomoMinInput')?.value,
          sec: document.getElementById('pomoSecInput')?.value,
          breakActive: document.getElementById('pomoModeBreak')?.classList.contains('active'),
          chimes: window.__pomoChimeCount || 0
        }));
        assert.equal(state.min, '00');
        assert.equal(state.sec, '00');
        assert.equal(state.breakActive, true);
        assert.equal(state.chimes, chimes0);
        await page.click('#pomoReset');
        await page.click('#pomoModeWork');
      });

      await tierSubtest(t, 2, 'Pomodoro clamps extreme digit inputs (<= 99 min, <= 59 sec) and strips non-digits', async () => {
        await page.type('#pomoMinInput', 'a9', { clear: true });
        await page.pressKey('Enter');
        const minVal = await page.evaluate(() => document.getElementById('pomoMinInput')?.value);
        assert.equal(minVal, '09', `Expected non-digit "a" stripped and padded to "09", got "${minVal}"`);

        await page.type('#pomoSecInput', '75', { clear: true });
        await page.pressKey('Enter');
        const secVal = await page.evaluate(() => document.getElementById('pomoSecInput')?.value);
        assert.equal(secVal, '59', `Expected seconds "75" clamped to "59", got "${secVal}"`);

        await page.click('#pomoReset');
      });

      await tierSubtest(t, 2, 'To-Do rejects empty or whitespace-only task submissions', async () => {
        await openDrawer(page, '#todoBtn', '#todoPanel');
        const countBefore = await page.evaluate(() => ({
          cards: document.querySelectorAll('#todoListUpNext .task-card').length,
          badge: document.getElementById('todoCountBadge')?.textContent?.trim()
        }));
        await page.type('#todoInput', '   ', { clear: true });
        await page.click('#todoAdd');
        const countAfter = await page.evaluate(() => ({
          cards: document.querySelectorAll('#todoListUpNext .task-card').length,
          badge: document.getElementById('todoCountBadge')?.textContent?.trim()
        }));
        assert.equal(countAfter.cards, countBefore.cards);
        assert.equal(countAfter.badge, countBefore.badge);
        await closeDrawer(page, '#todoClose', '#todoPanel');
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T2.5 end');
      });
    });
  });

  /* ========================================================================
   * TIER 3: CROSS-FEATURE COMBINATIONS (Pairwise Matrix)
   * ======================================================================== */

  tierTest(3, 'Sandbox × Holiday × Season × Sky Phase Pairwise Matrix', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-04-15T12:00:00+07:00',
        freeze: true,
        viewport: 'desktop'
      });

      await openDrawer(page, '#settingsBtn', '#settingsDrawer');
      await setToggleState(page, '#setSandboxMode', true);
      await closeDrawer(page, '#settingsClose', '#settingsDrawer');

      const combos = [
        ['Winter', 'noel', 'night'],
        ['Spring', 'tet', 'dawn'],
        ['Autumn', 'midautumn', 'dusk'],
        ['Summer', 'valentine', 'day'],
        ['Autumn', 'halloween', 'latenight'],
        ['Winter', 'newyear', 'noon']
      ];

      for (const [season, holiday, phase] of combos) {
        await tierSubtest(t, 3, `Pairwise (${season}, ${holiday}, ${phase}) syncs state, waterfall clearance, and zero overflow`, async () => {
          await page.evaluate((s, h) => {
            const sEl = document.getElementById('setSeasonOverride');
            if (sEl) {
              sEl.value = s;
              sEl.dispatchEvent(new Event('change', { bubbles: true }));
            }
            const hEl = document.getElementById('setHolidayOverride');
            if (hEl) {
              hEl.value = h;
              hEl.dispatchEvent(new Event('change', { bubbles: true }));
            }
          }, season, holiday);
          await page.click(`.phase-pill-btn[data-phase="${phase}"]`);
          await waitForWithArgs(
            page,
            (s, h, p) => {
              const tel = window.__dayNightDebug.getTelemetry();
              return (
                tel.effectiveSeason === s &&
                document.documentElement.dataset.season === s.toLowerCase() &&
                tel.activeHoliday === h &&
                document.documentElement.dataset.phase === p &&
                tel.effectiveTheme === p
              );
            },
            [season, holiday, phase],
            5000
          );
          await assertWaterfallClearance(page, `T3.1 (${season},${holiday},${phase})`);
          await assertNoHorizontalOverflow(page, `T3.1 (${season},${holiday},${phase})`);
        });
      }

      await tierSubtest(t, 3, 'Disabling Sandbox after pairwise exploration snaps all 3 axes back to real time', async () => {
        await openDrawer(page, '#settingsBtn', '#settingsDrawer');
        await setToggleState(page, '#setSandboxMode', false);
        await closeDrawer(page, '#settingsClose', '#settingsDrawer');
        await waitForWithArgs(
          page,
          () => {
            const tel = window.__dayNightDebug.getTelemetry();
            return tel.effectiveTheme === 'noon' && tel.effectiveSeason === 'Spring' && tel.activeHoliday === null;
          },
          [],
          5000
        );
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T3.1 end');
      });
    });
  });

  tierTest(3, 'Focus Mode × Active Widgets (Pomodoro Running + Lofi Playing + To-Do + Poetry)', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-04-15T15:00:00+07:00',
        freeze: true,
        viewport: 'desktop'
      });

      await tierSubtest(t, 3, 'Start To-Do, Pomodoro countdown, and Lofi playback before entering Focus Mode', async () => {
        await openDrawer(page, '#todoBtn', '#todoPanel');
        await page.type('#todoInput', 'Focus session milestone', { clear: true });
        await page.click('#todoAdd');
        await closeDrawer(page, '#todoClose', '#todoPanel');

        await page.type('#pomoMinInput', '00', { clear: true });
        await page.type('#pomoSecInput', '15', { clear: true });
        await page.click('#pomoPlay');
        await page.click('#lofiToggle');
        await waitForWithArgs(page, () => document.getElementById('lofiWidget')?.classList.contains('playing'), [], 3000);
      });

      await tierSubtest(t, 3, 'Focus Mode hides HUD chrome while Pomodoro keeps ticking and Lofi stays playing', async () => {
        const beforeSec = await page.evaluate(() => parseInt(document.getElementById('pomoSecInput')?.value || '15', 10));
        await page.click('#focusBtn');
        await new Promise((r) => setTimeout(r, 1250));

        const state = await page.evaluate(() => ({
          focus: document.body.classList.contains('focus-mode'),
          lofiPlaying: document.getElementById('lofiWidget')?.classList.contains('playing'),
          afterSec: parseInt(document.getElementById('pomoSecInput')?.value || '15', 10),
          topLeftHidden: parseFloat(getComputedStyle(document.querySelector('.hud-top-left')).opacity || '1') <= 0.05,
          poemHidden: parseFloat(getComputedStyle(document.getElementById('topPoemBar')).opacity || '1') <= 0.05,
          clockHidden: parseFloat(getComputedStyle(document.getElementById('clockPanel')).opacity || '1') <= 0.05,
          bannerVis: parseFloat(getComputedStyle(document.getElementById('exitFocusBanner')).opacity || '0') > 0.5
        }));
        assert.equal(state.focus, true);
        assert.equal(state.lofiPlaying, true);
        assert.ok(state.afterSec < beforeSec, `Expected Pomodoro to tick down from ${beforeSec}, got ${state.afterSec}`);
        assert.equal(state.topLeftHidden, true);
        assert.equal(state.poemHidden, true);
        assert.equal(state.clockHidden, true);
        assert.equal(state.bannerVis, true);
      });

      await tierSubtest(t, 3, 'Escape exits Focus Mode with 0 HUD overlap and uninterrupted active widgets', async () => {
        await page.pressKey('Escape');
        await new Promise((r) => setTimeout(r, 400));
        assert.equal(await page.evaluate(() => document.body.classList.contains('focus-mode')), false);
        assert.equal(await page.evaluate(() => document.getElementById('lofiWidget')?.classList.contains('playing')), true);
        const guard = await page.evaluate(() => window.__dayNightLayoutGuard.checkLayout());
        assert.equal(guard.ok, true, `LayoutGuard failed after Focus exit: ${JSON.stringify(guard)}`);

        await page.click('#pomoPause');
        await page.click('#pomoReset');
        await page.click('#lofiToggle');
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T3.2 end');
      });
    });
  });

  tierTest(3, 'Pomodoro/Lofi × Mobile Portrait & Landscape × Theme Phase & Glass Intensity', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'phoneCompact' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-04-15T12:00:00+07:00',
        freeze: true,
        viewport: 'phoneCompact'
      });

      await openDrawer(page, '#settingsBtn', '#settingsDrawer', { useTap: true });
      await setToggleState(page, '#setSandboxMode', true, { useTap: true });
      await closeDrawer(page, '#settingsClose', '#settingsDrawer', { useTap: true });

      await page.tapSelector('#lofiToggle');
      await page.tapSelector('#pomoMinimize');
      await page.tapSelector('#lofiMinimizeBtn');

      const mobileViewports = ['phoneCompact', 'phonePortrait', 'phoneLandscape', 'phoneLandscapeCompact'];
      for (const vpName of mobileViewports) {
        await tierSubtest(t, 3, `Mobile ${vpName} keeps minimized widgets compact, non-overlapping, and shell-only backdrop-filter`, async () => {
          await page.setViewport(vpName);
          await new Promise((r) => setTimeout(r, 140));

          for (const [phase, glass] of [['day', 'vibrant'], ['night', 'subtle']]) {
            await page.evaluate((p, g) => {
              const btn = document.querySelector(`.phase-pill-btn[data-phase="${p}"]`);
              btn?.click();
              const rad = document.querySelector(`input[name="glassMode"][value="${g}"]`);
              if (rad) {
                rad.checked = true;
                rad.dispatchEvent(new Event('change', { bubbles: true }));
              }
            }, phase, glass);
            await waitForWithArgs(
              page,
              (p, g) => document.documentElement.dataset.phase === p && document.documentElement.dataset.glass === g,
              [phase, glass],
              3500
            );

            await assertNoHorizontalOverflow(page, `T3.3 ${vpName} ${phase} ${glass}`);
            await assertStrictlyInViewport(page, '#pomodoroWidget', `T3.3 ${vpName} pomo`);
            await assertStrictlyInViewport(page, '#lofiWidget', `T3.3 ${vpName} lofi`);
            await assertElementsDoNotOverlap(page, '#pomodoroWidget', '#lofiWidget', `T3.3 ${vpName} pomo vs lofi`);

            const metrics = await page.evaluate(() => {
              const pRect = document.getElementById('pomodoroWidget').getBoundingClientRect();
              const lRect = document.getElementById('lofiWidget').getBoundingClientRect();
              const shellSelector = ['#clockPanel', '#pomodoroWidget', '#lofiWidget', '.top-btn-group'];
              const nestedBackdrops = [];
              for (const s of shellSelector) {
                const shell = document.querySelector(s);
                if (!shell) continue;
                for (const child of shell.querySelectorAll('button, input, select, a')) {
                  const st = getComputedStyle(child);
                  const bf = st.backdropFilter || st.webkitBackdropFilter || 'none';
                  if (bf && bf !== 'none') {
                    nestedBackdrops.push(`${s} -> ${child.id || child.className}: ${bf}`);
                  }
                }
              }
              return {
                vw: window.innerWidth,
                vh: window.innerHeight,
                pH: pRect.height,
                lH: lRect.height,
                areaRatio: (pRect.width * pRect.height + lRect.width * lRect.height) / (window.innerWidth * window.innerHeight),
                nestedBackdrops
              };
            });
            assert.ok(metrics.pH <= 68, `${vpName} minimized #pomodoroWidget height ${metrics.pH} > 68px`);
            assert.ok(metrics.lH <= 68, `${vpName} minimized #lofiWidget height ${metrics.lH} > 68px`);
            if (metrics.vh > metrics.vw) {
              assert.ok(metrics.areaRatio < 0.2, `${vpName} portrait minimized widget area ratio ${metrics.areaRatio.toFixed(3)} >= 0.20`);
            }
            assert.deepEqual(metrics.nestedBackdrops, [], `Nested backdrop-filter forbidden on child controls: ${metrics.nestedBackdrops.join(', ')}`);
          }
        });
      }

      await page.tapSelector('#lofiMiniPlayBtn');
      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T3.3 end');
    });
  });

  tierTest(3, 'I18N (en / vi / th) × Upgraded Widgets × Sandbox/Holiday UI × Layout Guard & SVG Icon Centering', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-04-15T12:00:00+07:00',
        freeze: true,
        viewport: 'desktop'
      });

      for (const lang of ['en', 'vi', 'th']) {
        await tierSubtest(t, 3, `Language "${lang}" translates HUD, widgets, Sandbox/Holiday UI cleanly with 0 layout/icon errors`, async () => {
          await openDrawer(page, '#settingsBtn', '#settingsDrawer');
          await clickControl(page, `input[name="appLang"][value="${lang}"]`);
          await waitForWithArgs(page, (l) => document.documentElement.lang === l, [lang], 2500);

          const textCheck = await page.evaluate(() => {
            const ids = [
              'lblSettingsTitle', 'lblAtmosphereGroup', 'lblSeasonTitle',
              'pomoTitle', 'pomoModeWork', 'pomoModeBreak', 'pomoSubtitle', 'pomoPlay',
              'lofiTitle', 'lofiPlayLabel', 'greeting', 'clockDate', 'phaseCurrentLabel',
              'focusBtnLabel', 'todoBtnLabel', 'settingsBtnLabel', 'settingsResetBtn'
            ];
            const bad = [];
            for (const id of ids) {
              const el = document.getElementById(id);
              const txt = el?.textContent?.trim() || '';
              if (!txt || /undefined|NaN/i.test(txt)) bad.push(`${id}="${txt}"`);
            }
            const sandboxLabel = document.getElementById('setSandboxMode')?.closest('.settings-row, .settings-row-col')?.textContent?.trim() || '';
            const holidayLabel = document.getElementById('setHolidayOverride')?.closest('.settings-row, .settings-row-col')?.textContent?.trim() || '';
            if (!sandboxLabel || /undefined/i.test(sandboxLabel)) bad.push('sandboxRow empty');
            if (!holidayLabel || /undefined/i.test(holidayLabel)) bad.push('holidayRow empty');
            return {
              bad,
              settingsTitle: document.getElementById('lblSettingsTitle')?.textContent?.trim(),
              pomoWork: document.getElementById('pomoModeWork')?.textContent?.trim(),
              lofiTitle: document.getElementById('lofiTitle')?.textContent?.trim()
            };
          });
          assert.deepEqual(textCheck.bad, [], `[lang=${lang}] Invalid/empty I18N labels: ${textCheck.bad.join('; ')}`);
          if (lang === 'vi') assert.notEqual(textCheck.settingsTitle, 'Settings');
          if (lang === 'th') assert.notEqual(textCheck.settingsTitle, 'Settings');
          await closeDrawer(page, '#settingsClose', '#settingsDrawer');

          for (const vp of ['desktop', 'phoneCompact', 'phoneLandscape']) {
            await page.setViewport(vp);
            await new Promise((r) => setTimeout(r, 140));
            const guard = await page.evaluate(() => window.__dayNightLayoutGuard.checkLayout());
            assert.equal(guard.ok, true, `[lang=${lang}][${vp}] LayoutGuard failed: ${JSON.stringify(guard)}`);
            await assertNoHorizontalOverflow(page, `T3.4 lang=${lang} ${vp}`);

            const iconIssues = await page.evaluate(() => {
              const isVis = (el) => {
                if (!el) return false;
                const st = getComputedStyle(el);
                if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity || '1') <= 0.05) return false;
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0;
              };
              const issues = [];
              const selectors = [
                '#pomoMinimize', '#pomoMiniPlay', '#lofiMinimizeBtn', '#lofiMiniPlayBtn',
                '#poemNextBtn', '#poemDismissBtn', '.pomo-step-btn'
              ];
              for (const sel of selectors) {
                for (const btn of document.querySelectorAll(sel)) {
                  if (!isVis(btn)) continue;
                  const br = btn.getBoundingClientRect();
                  const svg = Array.from(btn.querySelectorAll('svg')).find((s) => getComputedStyle(s).display !== 'none');
                  if (!svg) continue;
                  const sr = svg.getBoundingClientRect();
                  const dx = Math.abs((sr.left + sr.width / 2) - (br.left + br.width / 2));
                  const dy = Math.abs((sr.top + sr.height / 2) - (br.top + br.height / 2));
                  if (dx > 1.6 || dy > 1.6) {
                    issues.push(`${sel} off-center dx=${dx.toFixed(2)}, dy=${dy.toFixed(2)}`);
                  }
                }
              }
              return issues;
            });
            assert.deepEqual(iconIssues, [], `[lang=${lang}][${vp}] Icon alignment issues: ${iconIssues.join('; ')}`);
            await assertNoClippedIcon(page, '#pomoMinimize', '#pomoMinimize svg.icon-min', `T3.4 lang=${lang} ${vp} pomoMin`);
            await assertNoClippedIcon(page, '#lofiMinimizeBtn', '#lofiMinimizeBtn svg.icon-min', `T3.4 lang=${lang} ${vp} lofiMin`);
            const poemVis = await page.evaluate(() => {
              const row = document.querySelector('.hud-poem-row');
              const bar = document.getElementById('topPoemBar');
              return Boolean(
                row && bar &&
                  getComputedStyle(row).display !== 'none' &&
                  getComputedStyle(bar).display !== 'none'
              );
            });
            if (vp === 'phoneLandscape') {
              assert.equal(poemVis, false, `[lang=${lang}][phoneLandscape] .hud-poem-row / #topPoemBar must be hidden`);
            } else {
              assert.equal(poemVis, true, `[lang=${lang}][${vp}] .hud-poem-row / #topPoemBar must be visible`);
              await assertNoClippedIcon(page, '#poemNextBtn', '#poemNextBtn svg', `T3.4 lang=${lang} ${vp} poemNext`);
            }
          }
          await page.setViewport('desktop');
          await new Promise((r) => setTimeout(r, 100));
        });
      }
      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T3.4 end');
    });
  });

  /* ========================================================================
   * TIER 4: REAL-WORLD APPLICATION SCENARIOS (>= 5 complete user workflows)
   * ======================================================================== */

  tierTest(4, 'Scenario 1 — Desktop Workday with Real-Time Progression (Sandbox OFF)', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-04-15T08:30:00+07:00',
        freeze: false,
        viewport: 'desktop'
      });

      await tierSubtest(t, 4, 'Real-time Spring morning boots with Sandbox OFF, sun visible, and non-holiday scene', async () => {
        const boot = await page.evaluate(() => ({
          tel: window.__dayNightDebug.getTelemetry(),
          sunOp: parseFloat(getComputedStyle(document.getElementById('sunWrap')).opacity || '0'),
          greeting: document.getElementById('greeting')?.textContent?.trim() || '',
          digits: document.getElementById('clockDigits')?.textContent?.trim() || ''
        }));
        assert.equal(boot.tel.sandboxMode, false);
        assert.equal(boot.tel.effectiveTheme, 'day');
        assert.equal(boot.tel.effectiveSeason, 'Spring');
        assert.equal(boot.tel.activeHoliday, null);
        assert.ok(boot.sunOp > 0.5);
        assert.match(boot.greeting, /MORNING/i);
        assert.match(boot.digits, /^08:30:/);
      });

      await tierSubtest(t, 4, 'User switches 12H, selects Tokyo timezone, refreshes weather, and persists across reload', async () => {
        await page.click('#seg12h');
        await page.click('#tzPillBtn');
        await waitForWithArgs(page, () => {
          const d = document.getElementById('settingsDrawer');
          if (!d || !d.classList.contains('open')) return false;
          const anims = typeof d.getAnimations === 'function' ? d.getAnimations() : [];
          const r = d.getBoundingClientRect();
          return !anims.some((a) => a.playState === 'running') && r.width > 0 && r.right <= window.innerWidth + 1;
        }, [], 3500);
        await selectDropdownValue(page, '#setTimezone', 'Asia/Tokyo');
        await closeDrawer(page, '#settingsClose', '#settingsDrawer');

        await page.click('#weatherWidget');
        await waitForWithArgs(page, () => document.getElementById('hudToast')?.classList.contains('visible'), [], 2000);

        await page.goto(`${baseUrl}/index.html`, { timeoutMs: 30_000 });
        await page.waitFor(() => Boolean(window.__dayNightDebug?.getTelemetry()?.landscape?.ready), 8000);
        const reloaded = await page.evaluate(() => ({
          tel: window.__dayNightDebug.getTelemetry(),
          seg12Active: document.getElementById('seg12h')?.classList.contains('active'),
          tzText: document.getElementById('tzPillText')?.textContent || ''
        }));
        assert.equal(reloaded.tel.sandboxMode, false);
        assert.equal(reloaded.seg12Active, true);
        assert.match(reloaded.tzText, /Tokyo/i);
      });

      await tierSubtest(t, 4, 'Desktop workday rendering maintains >= 15 FPS on SwiftShader with 0 console/origin errors', async () => {
        await new Promise((r) => setTimeout(r, 350));
        const fps = await page.measureFPS(800);
        assertFpsWithinBounds(fps, { minFps: 15, maxAvgFrameMs: 80, maxP95FrameMs: 120 }, 'T4.1 desktop workday FPS');
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T4.1 end');
      });
    });
  });

  tierTest(4, 'Scenario 2 — Holiday Celebration Evening with Gentle Firefly Interaction', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-02-17T20:30:00+07:00',
        freeze: false,
        viewport: 'desktop'
      });

      await tierSubtest(t, 4, 'Tết 2026 evening auto-activates Winter night scene, moon, firefly spotlight, and Tết accessories', async () => {
        const tel = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
        assert.equal(tel.sandboxMode, false);
        assert.equal(tel.activeHoliday, 'tet');
        assert.equal(tel.effectiveSeason, 'Winter');
        assert.equal(tel.effectiveTheme, 'night');
        const moonOp = parseFloat(await page.evaluate(() => getComputedStyle(document.getElementById('moonWrap')).opacity || '0'));
        assert.ok(moonOp > 0.5);

        await new Promise((r) => setTimeout(r, 200));
        const lightStats = await sampleCanvasStats(page, ['mountainLightCanvas', 'landscapeFxCanvas']);
        assert.ok(lightStats.perCanvas.mountainLightCanvas.nonZeroAlpha > 0, 'Nighttime firefly spotlight expected');
        assert.ok(lightStats.perCanvas.landscapeFxCanvas.nonZeroAlpha > 0, 'Holiday FX layer expected');
      });

      await tierSubtest(t, 4, 'Gentle pointer interaction attracts fireflies softly and decays on leave', async () => {
        await page.evaluate(() => {
          document.dispatchEvent(new PointerEvent('pointermove', { clientX: 680, clientY: 520, bubbles: true }));
        });
        await waitForWithArgs(page, () => window.__dayNightDebug.getTelemetry().fireflyMetrics.mouseActive === true, [], 2000);
        const fm = await page.evaluate(() => window.__dayNightDebug.getTelemetry().fireflyMetrics);
        assert.ok(fm.maxSpeed <= 0.55 && fm.pullStrength <= 0.0025);
        await page.evaluate(() => {
          document.dispatchEvent(new PointerEvent('pointerleave', { bubbles: false }));
        });
        await waitForWithArgs(page, () => window.__dayNightDebug.getTelemetry().fireflyMetrics.mouseActive === false, [], 2500);
      });

      await tierSubtest(t, 4, 'User toggles Fireflies OFF/ON and pauses/resumes Motion cleanly', async () => {
        await openDrawer(page, '#settingsBtn', '#settingsDrawer');
        await setToggleState(page, '#setFireflies', false);
        await new Promise((r) => setTimeout(r, 120));
        assert.equal((await sampleCanvasStats(page, ['particlesCanvas'])).perCanvas.particlesCanvas.nonZeroAlpha, 0);
        await setToggleState(page, '#setFireflies', true);
        await closeDrawer(page, '#settingsClose', '#settingsDrawer');

        await page.click('#motionToggleBtn');
        assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-motion')), 'paused');
        await page.click('#motionToggleBtn');
        assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-motion')), null);
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T4.2 end');
      });
    });
  });

  tierTest(4, 'Scenario 3 — Mobile Portrait & Landscape Responsive Usage & Touch Ergonomics', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'phonePortrait' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-09-25T20:00:00+07:00',
        freeze: true,
        viewport: 'phonePortrait'
      });

      await tierSubtest(t, 4, 'Mid-Autumn 2026 evening boots cleanly on phonePortrait (390x844, hasTouch: true)', async () => {
        const tel = await page.evaluate(() => window.__dayNightDebug.getTelemetry());
        assert.equal(tel.activeHoliday, 'midautumn');
        assert.equal(tel.effectiveSeason, 'Autumn');
        await assertNoHorizontalOverflow(page, 'T4.3 phonePortrait boot');
      });

      await tierSubtest(t, 4, 'Mobile touch controls meet >= 44px touch target ergonomics and support Sandbox + Noel preview', async () => {
        const hudTargets = await page.evaluate(() => {
          const sels = ['#focusBtn', '#todoBtn', '#settingsBtn', '#motionToggleBtn', '#pomoPlay', '#lofiToggle'];
          return sels.map((sel) => {
            const el = document.querySelector(sel);
            const r = el ? el.getBoundingClientRect() : { width: 0, height: 0 };
            return { sel, width: r.width, height: r.height };
          });
        });
        for (const item of hudTargets) {
          assert.ok(
            item.width >= 44 && item.height >= 44,
            `Mobile touch target ${item.sel} below 44x44: ${item.width.toFixed(1)}x${item.height.toFixed(1)}`
          );
        }

        await openDrawer(page, '#settingsBtn', '#settingsDrawer', { useTap: true });
        const alwaysVisibleTargets = await page.evaluate(() => {
          const sels = ['#settingsClose', '#settingsResetBtn'];
          const rows = sels.map((sel) => {
            const el = document.querySelector(sel);
            const r = el ? el.getBoundingClientRect() : { width: 0, height: 0 };
            return { sel, width: r.width, height: r.height };
          });
          const sbLabel = document.getElementById('setSandboxMode')?.closest('label');
          const sbr = sbLabel ? sbLabel.getBoundingClientRect() : { width: 0, height: 0 };
          rows.push({ sel: '#setSandboxMode label', width: sbr.width, height: sbr.height });
          return rows;
        });
        for (const item of alwaysVisibleTargets) {
          assert.ok(
            item.width >= 44 && item.height >= 44,
            `Drawer touch target ${item.sel} below 44x44: ${item.width.toFixed(1)}x${item.height.toFixed(1)}`
          );
        }

        await setToggleState(page, '#setSandboxMode', true, { useTap: true });
        await waitForWithArgs(
          page,
          () => {
            const s = document.getElementById('setSeasonOverride');
            const h = document.getElementById('setHolidayOverride');
            if (!s || !h || s.disabled || h.disabled) return false;
            const sr = s.getBoundingClientRect();
            const hr = h.getBoundingClientRect();
            const sst = getComputedStyle(s);
            const hst = getComputedStyle(h);
            return (
              sst.display !== 'none' &&
              sst.visibility !== 'hidden' &&
              hst.display !== 'none' &&
              hst.visibility !== 'hidden' &&
              sr.width > 0 &&
              sr.height > 0 &&
              hr.width > 0 &&
              hr.height > 0
            );
          },
          [],
          3000
        );
        const sandboxControls = await page.evaluate(() => {
          return ['#setSeasonOverride', '#setHolidayOverride'].map((sel) => {
            const el = document.querySelector(sel);
            const r = el ? el.getBoundingClientRect() : { width: 0, height: 0 };
            return { sel, width: r.width, height: r.height };
          });
        });
        for (const item of sandboxControls) {
          assert.ok(
            item.width >= 44 && item.height >= 44,
            `Post-Sandbox drawer touch target ${item.sel} below 44x44: ${item.width.toFixed(1)}x${item.height.toFixed(1)}`
          );
        }

        await selectDropdownValue(page, '#setHolidayOverride', 'noel');
        await waitForWithArgs(page, () => window.__dayNightDebug.getTelemetry().activeHoliday === 'noel', [], 3000);
        await closeDrawer(page, '#settingsClose', '#settingsDrawer', { useTap: true });
      });

      await tierSubtest(t, 4, 'Touch interaction on open scene triggers firefly attraction/decay and <= 720px drag guard keeps Pomodoro docked', async () => {
        const pt = await findOpenScenePoint(page);
        await page.evaluate((x, y) => {
          const target = document.getElementById('scene') || document;
          target.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
        }, pt.x, pt.y);
        await waitForWithArgs(page, () => window.__dayNightDebug.getTelemetry().fireflyMetrics.mouseActive === true, [], 2000);
        await page.tap(pt.x, pt.y);
        await waitForWithArgs(page, () => window.__dayNightDebug.getTelemetry().fireflyMetrics.mouseActive === false, [], 3000);

        await page.evaluate(() => {
          const handle = document.querySelector('#pomoHeader .drag-title-wrap');
          if (!handle) return;
          const r = handle.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          handle.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', pointerId: 1, clientX: cx, clientY: cy, bubbles: true, cancelable: true }));
          handle.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'touch', pointerId: 1, clientX: cx + 36, clientY: cy - 24, bubbles: true, cancelable: true }));
          handle.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', pointerId: 1, clientX: cx + 36, clientY: cy - 24, bubbles: true, cancelable: true }));
        });
        await page.drag('#pomoHeader .drag-title-wrap', 36, -24);
        await new Promise((r) => setTimeout(r, 80));
        const docked = await page.evaluate(() => {
          const el = document.getElementById('pomodoroWidget');
          return {
            hasOffset: Boolean(el?.classList.contains('has-drag-offset')),
            transform: el?.style?.transform || ''
          };
        });
        assert.equal(docked.hasOffset, false, 'Mobile <= 720px drag guard must block .has-drag-offset on #pomodoroWidget');
        assert.equal(docked.transform, '', 'Mobile <= 720px drag guard must keep inline transform empty on #pomodoroWidget');
      });

      await tierSubtest(t, 4, 'Rotating across tablet (820x1180), phoneLandscape (844x390), and phoneCompact (375x667) maintains 0 overflow, 0 overlap, and 1:1 scale', async () => {
        for (const vp of ['tablet', 'phoneLandscape', 'phoneCompact']) {
          await page.setViewport(vp);
          await new Promise((r) => setTimeout(r, 150));
          await assertNoHorizontalOverflow(page, `T4.3 ${vp}`);
          await assertStrictlyInViewport(page, '#clockPanel', `T4.3 ${vp} clock`);
          await assertStrictlyInViewport(page, '#pomodoroWidget', `T4.3 ${vp} pomo`);
          await assertStrictlyInViewport(page, '#lofiWidget', `T4.3 ${vp} lofi`);
          await assertElementsDoNotOverlap(page, '#pomodoroWidget', '#lofiWidget', `T4.3 ${vp} pomo vs lofi`);
          await assertWaterfallClearance(page, `T4.3 ${vp}`);
          await assertCanvasScaleOneToOne(page, ['landscapeBaseCanvas', 'landscapeFxCanvas'], `T4.3 ${vp}`);
        }
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T4.3 end');
      });
    });
  });

  tierTest(4, 'Scenario 4 — Productive Deep-Focus Session with Natural Pomodoro Completion & Persistence', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktop' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-04-15T14:00:00+07:00',
        freeze: false,
        viewport: 'desktop'
      });

      await tierSubtest(t, 4, 'User plans To-Do task, filters Design category, and starts Lofi playback', async () => {
        await openDrawer(page, '#todoBtn', '#todoPanel');
        await page.type('#todoInput', 'Write design review', { clear: true });
        await page.click('#todoAdd');
        await page.click('.todo-filter-btn[data-filter="Design"]');
        const visibleTasks = await page.evaluate(() =>
          Array.from(document.querySelectorAll('#todoListUpNext .task-title')).map((e) => e.textContent.trim())
        );
        assert.ok(visibleTasks.includes('Write design review'));
        await page.click('.todo-filter-btn[data-filter="all"]');
        await closeDrawer(page, '#todoClose', '#todoPanel');

        await page.click('#lofiToggle');
        await waitForWithArgs(page, () => document.getElementById('lofiWidget')?.classList.contains('playing'), [], 3000);
      });

      await tierSubtest(t, 4, 'Pomodoro completes 00:02 countdown inside Focus Mode, increments session badge, chimes, and toasts', async () => {
        const chimesBefore = await page.evaluate(() => window.__pomoChimeCount || 0);
        await page.type('#pomoMinInput', '00', { clear: true });
        await page.type('#pomoSecInput', '02', { clear: true });
        await page.click('#pomoPlay');
        await page.click('#focusBtn');
        assert.equal(await page.evaluate(() => document.body.classList.contains('focus-mode')), true);

        await waitForWithArgs(page, (prev) => (window.__pomoChimeCount || 0) > prev, [chimesBefore], 5500);
        const afterComplete = await page.evaluate(() => ({
          badge: document.getElementById('pomoSessionBadge')?.textContent?.trim(),
          toastVisible: document.getElementById('hudToast')?.classList.contains('visible'),
          lofiPlaying: document.getElementById('lofiWidget')?.classList.contains('playing')
        }));
        assert.equal(afterComplete.badge, '01');
        assert.equal(afterComplete.toastVisible, true);
        assert.equal(afterComplete.lofiPlaying, true);
      });

      await tierSubtest(t, 4, 'Exit Focus Mode, cycle poetry, complete & clear task, and verify persistence after reload', async () => {
        await page.click('#exitFocusBtn');
        await new Promise((r) => setTimeout(r, 380));
        await page.click('#poemNextBtn');
        await waitForWithArgs(page, () => document.getElementById('poemCounter')?.textContent?.trim() === '02/18', [], 2000);

        await openDrawer(page, '#todoBtn', '#todoPanel');
        await page.click('#todoListUpNext .task-card:first-child .task-check');
        await page.click('#todoClearDone');
        await closeDrawer(page, '#todoClose', '#todoPanel');

        await page.click('#lofiToggle');
        await page.goto(`${baseUrl}/index.html`, { timeoutMs: 30_000 });
        await page.waitFor(() => Boolean(window.__dayNightDebug?.getTelemetry()?.landscape?.ready), 8000);

        const persisted = await page.evaluate(() => ({
          badge: document.getElementById('pomoSessionBadge')?.textContent?.trim(),
          todosRaw: localStorage.getItem('daynight_todos') || '[]',
          pomoRaw: localStorage.getItem('daynight_pomodoro_v3') || '{}'
        }));
        assert.equal(persisted.badge, '01');
        assert.equal(JSON.parse(persisted.pomoRaw).sessionsCompleted, 1);
        assert.equal(
          JSON.parse(persisted.todosRaw).some((item) => item.text === 'Write design review'),
          false,
          'Cleared completed task should stay removed after reload'
        );
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T4.4 end');
      });
    });
  });

  tierTest(4, 'Scenario 5 — Multilingual Seasonal/Holiday Exploration in Sandbox + Reset + Memory Check', async (t) => {
    await withIsolatedBrowser(async ({ baseUrl, session }) => {
      const page = await session.newPage({ viewport: 'desktopCompact' });
      await bootFreshPage(page, baseUrl, {
        clockIso: '2026-04-15T12:00:00+07:00',
        freeze: true,
        viewport: 'desktopCompact'
      });

      const heapBefore = await page.getHeapUsedBytes();

      await tierSubtest(t, 4, 'User switches languages (en -> vi -> th) and explores Sandbox seasonal/holiday combos cleanly', async () => {
        await openDrawer(page, '#settingsBtn', '#settingsDrawer');
        await setToggleState(page, '#setSandboxMode', true);

        const steps = [
          ['vi', 'Spring', 'tet', 'dawn'],
          ['th', 'Autumn', 'halloween', 'dusk'],
          ['en', 'Winter', 'noel', 'night']
        ];

        for (const [lang, season, holiday, phase] of steps) {
          await clickControl(page, `input[name="appLang"][value="${lang}"]`);
          await selectDropdownValue(page, '#setSeasonOverride', season);
          await selectDropdownValue(page, '#setHolidayOverride', holiday);
          await page.evaluate((p) => document.querySelector(`.phase-pill-btn[data-phase="${p}"]`)?.click(), phase);

          await waitForWithArgs(
            page,
            (l, s, h, p) => {
              const tel = window.__dayNightDebug.getTelemetry();
              return (
                document.documentElement.lang === l &&
                tel.effectiveSeason === s &&
                tel.activeHoliday === h &&
                tel.effectiveTheme === p
              );
            },
            [lang, season, holiday, phase],
            4500
          );
          const guard = await page.evaluate(() => window.__dayNightLayoutGuard.checkLayout());
          assert.equal(guard.ok, true, `LayoutGuard failed on (${lang},${season},${holiday},${phase}): ${JSON.stringify(guard)}`);
          await assertNoHorizontalOverflow(page, `T4.5 (${lang},${season},${holiday},${phase})`);
        }
      });

      await tierSubtest(t, 4, 'Clicking #settingsResetBtn restores all defaults, real-time mode, and bounded JS heap', async () => {
        await page.click('#settingsResetBtn');
        await waitForWithArgs(
          page,
          () => {
            const tel = window.__dayNightDebug.getTelemetry();
            return (
              tel.sandboxMode === false &&
              document.documentElement.lang === 'en' &&
              tel.effectiveSeason === 'Spring' &&
              tel.activeHoliday === null &&
              tel.effectiveTheme === 'noon'
            );
          },
          [],
          4500
        );
        assert.equal(await page.evaluate(() => document.getElementById('hudToast')?.classList.contains('visible')), true);
        await closeDrawer(page, '#settingsClose', '#settingsDrawer');

        await new Promise((r) => setTimeout(r, 150));
        const heapAfter = await page.getHeapUsedBytes();
        assertNoMemoryLeak(
          heapBefore,
          heapAfter,
          { maxGrowthBytes: 25 * 1024 * 1024, maxGrowthRatio: 0.9 },
          'T4.5 Scenario 5 heap'
        );
        assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'T4.5 end');
      });
    });
  });
});
