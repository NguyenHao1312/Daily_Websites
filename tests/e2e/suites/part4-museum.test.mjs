import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  assertElementVisible,
  assertNoHorizontalOverflow,
  assertNoUnexpectedErrors,
  assertPageHealthy,
  assertStrictlyInViewport
} from '../lib/assertions.mjs';
import { launchChromeSession } from '../lib/chrome-cdp.mjs';
import { startTestServer } from '../lib/static-netlify-server.mjs';

const VIEWPORT_KEYS = ['desktop', 'tablet', 'phoneCompact', 'phonePortrait', 'phoneLandscape'];

async function assertStyledButtons(page, selectors, label = '') {
  const result = await page.evaluate((sels) => {
    const sheets = Array.from(document.styleSheets || []).map((s) => {
      let ruleCount = 0;
      try {
        ruleCount = s.cssRules ? s.cssRules.length : 0;
      } catch {
        ruleCount = -1;
      }
      return { href: s.href || '', ruleCount };
    });

    const exhibitionSheet = sheets.find((s) => /exhibition\.css/i.test(s.href));
    const versionedAssets = Array.from(
      document.querySelectorAll(
        'link[rel="stylesheet"][href*="exhibition.css"], script[src*="exhibition.js"], script[src*="security-guard.js"], script[src*="game-2048.js"]'
      )
    ).map((el) => ({
      tag: el.tagName,
      ref: el.getAttribute('href') || el.getAttribute('src') || ''
    }));
    const pageType = document.body?.getAttribute('data-page') || '';

    const controls = [];
    for (const sel of sels) {
      const el = document.querySelector(sel);
      if (!el) {
        controls.push({ sel, found: false });
        continue;
      }
      const st = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      controls.push({
        sel,
        found: true,
        tag: el.tagName,
        appearance: st.appearance || '',
        webkitAppearance: st.webkitAppearance || '',
        borderTopStyle: st.borderTopStyle,
        backgroundColor: st.backgroundColor,
        paddingTop: parseFloat(st.paddingTop || '0'),
        paddingBottom: parseFloat(st.paddingBottom || '0'),
        paddingLeft: parseFloat(st.paddingLeft || '0'),
        paddingRight: parseFloat(st.paddingRight || '0'),
        width: rect.width,
        height: rect.height
      });
    }

    return { exhibitionSheet, versionedAssets, pageType, controls };
  }, selectors);

  assert.ok(
    result.exhibitionSheet && result.exhibitionSheet.ruleCount > 0,
    `[${label}] exhibition.css must be loaded with rules, got ${JSON.stringify(result.exhibitionSheet)}`
  );
  assert.ok(
    result.versionedAssets.length >= 3,
    `[${label}] Expected versioned asset tags, got ${JSON.stringify(result.versionedAssets)}`
  );
  if (result.pageType === 'game-2048') {
    assert.ok(
      result.versionedAssets.some((a) => /game-2048\.js\?v=[A-Za-z0-9._-]+/.test(a.ref)),
      `[${label}] game-2048.html must include versioned script[src*="game-2048.js?v="], got ${JSON.stringify(result.versionedAssets)}`
    );
  }
  for (const asset of result.versionedAssets) {
    assert.match(
      asset.ref,
      /\?v=[A-Za-z0-9._-]+/,
      `[${label}] Asset "${asset.ref}" must include ?v= cache-busting query string`
    );
  }

  for (const c of result.controls) {
    assert.equal(c.found, true, `[${label}] Expected styled control "${c.sel}" to exist`);
    assert.ok(c.width > 0 && c.height > 0, `[${label}] Control "${c.sel}" has zero size (${c.width}x${c.height})`);
    assert.ok(
      c.appearance === 'none' || c.webkitAppearance === 'none',
      `[${label}] Control "${c.sel}" must have appearance: none (got appearance="${c.appearance}", webkit="${c.webkitAppearance}")`
    );
    assert.notEqual(
      c.borderTopStyle,
      'outset',
      `[${label}] Control "${c.sel}" fell back to browser default outset border`
    );
    assert.ok(
      c.backgroundColor !== 'rgb(239, 239, 239)' && c.backgroundColor !== 'rgb(240, 240, 240)',
      `[${label}] Control "${c.sel}" fell back to default buttonface background (${c.backgroundColor})`
    );
    assert.ok(
      c.paddingTop + c.paddingBottom > 0 && c.paddingLeft + c.paddingRight > 0,
      `[${label}] Control "${c.sel}" missing explicit CSS padding (${c.paddingTop}/${c.paddingRight}/${c.paddingBottom}/${c.paddingLeft})`
    );
  }
}

async function assertTutorialBackdropTransparentNoBlur(page, label = '') {
  const info = await page.evaluate(() => {
    const el = document.getElementById('museum-tutorial-backdrop');
    if (!el) return { found: false };
    const st = window.getComputedStyle(el);
    const mainEl = document.querySelector('main');
    const headerEl = document.getElementById('museum-header');
    const mainSt = mainEl ? window.getComputedStyle(mainEl) : null;
    const headerSt = headerEl ? window.getComputedStyle(headerEl) : null;
    const bg = st.backgroundColor || '';
    let alpha = 1;
    if (bg === 'transparent') {
      alpha = 0;
    } else {
      const m = bg.match(/rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+(?:\s*,\s*([\d.]+))?\s*\)/i);
      if (m) alpha = m[1] === undefined ? 1 : parseFloat(m[1]);
    }
    return {
      found: true,
      display: st.display,
      backdropFilter: st.backdropFilter || 'none',
      webkitBackdropFilter: st.webkitBackdropFilter || 'none',
      backgroundColor: bg,
      alpha,
      backgroundImage: st.backgroundImage || 'none',
      mainFilter: mainSt ? (mainSt.filter || 'none') : 'none',
      mainOpacity: mainSt ? parseFloat(mainSt.opacity || '1') : 1,
      headerFilter: headerSt ? (headerSt.filter || 'none') : 'none'
    };
  });

  assert.equal(info.found, true, `[${label}] #museum-tutorial-backdrop not found`);
  assert.notEqual(info.display, 'none', `[${label}] #museum-tutorial-backdrop must be active`);
  assert.equal(info.backdropFilter, 'none', `[${label}] backdropFilter must be 'none', got "${info.backdropFilter}"`);
  assert.ok(
    !info.webkitBackdropFilter || info.webkitBackdropFilter === 'none',
    `[${label}] webkitBackdropFilter must be 'none', got "${info.webkitBackdropFilter}"`
  );
  assert.equal(info.alpha, 0, `[${label}] backdrop backgroundColor must be transparent (alpha=0), got "${info.backgroundColor}"`);
  assert.equal(info.backgroundImage, 'none', `[${label}] backdrop backgroundImage must be 'none', got "${info.backgroundImage}"`);
  assert.equal(info.mainFilter, 'none', `[${label}] <main> filter must be 'none' (no blur), got "${info.mainFilter}"`);
  assert.equal(info.headerFilter, 'none', `[${label}] header filter must be 'none' (no blur), got "${info.headerFilter}"`);
  assert.equal(info.mainOpacity, 1, `[${label}] <main> opacity must stay 1, got ${info.mainOpacity}`);
}

async function assertSingleSlowPointerArrow(page, targetSelector, { expectPaused = false } = {}, label = '') {
  const count = await page.evaluate(() => document.querySelectorAll('#tutorial-pointer-arrow').length);
  assert.equal(count, 1, `[${label}] Expected exactly 1 #tutorial-pointer-arrow, got ${count}`);

  await assertElementVisible(page, '#tutorial-pointer-arrow', `${label} pointer arrow`);

  const info = await page.evaluate((tSel) => {
    const arrow = document.getElementById('tutorial-pointer-arrow');
    const target = document.querySelector(tSel);
    const aStyle = window.getComputedStyle(arrow);
    const aRect = arrow.getBoundingClientRect();
    const tRect = target ? target.getBoundingClientRect() : null;

    function parseDurationMs(raw) {
      if (!raw) return 0;
      let maxMs = 0;
      for (const part of String(raw).split(',')) {
        const s = part.trim();
        if (s.endsWith('ms')) {
          maxMs = Math.max(maxMs, parseFloat(s) || 0);
        } else if (s.endsWith('s')) {
          maxMs = Math.max(maxMs, (parseFloat(s) || 0) * 1000);
        }
      }
      return maxMs;
    }

    const animNodes = [arrow, ...arrow.querySelectorAll('*')];
    const cssAnims = [];
    const waapiAnims = [];

    for (const node of animNodes) {
      const st = window.getComputedStyle(node);
      if (st.animationName && st.animationName !== 'none') {
        cssAnims.push({
          tag: node.tagName,
          name: st.animationName,
          durationMs: parseDurationMs(st.animationDuration),
          iterationCount: st.animationIterationCount,
          playState: st.animationPlayState
        });
      }
      if (typeof node.getAnimations === 'function') {
        for (const anim of node.getAnimations()) {
          const timing = anim.effect?.getTiming?.() || {};
          const dur = typeof timing.duration === 'number' ? timing.duration : 0;
          waapiAnims.push({
            playState: anim.playState,
            durationMs: dur,
            iterations: timing.iterations
          });
        }
      }
    }

    return {
      pointerEvents: aStyle.pointerEvents,
      vw: window.innerWidth,
      vh: window.innerHeight,
      scrollX: window.scrollX,
      scrollY: window.scrollY,
      arrowRect: {
        left: aRect.left,
        top: aRect.top,
        right: aRect.right,
        bottom: aRect.bottom,
        width: aRect.width,
        height: aRect.height,
        cx: aRect.left + aRect.width / 2,
        cy: aRect.top + aRect.height / 2
      },
      targetRect: tRect
        ? {
            left: tRect.left,
            top: tRect.top,
            right: tRect.right,
            bottom: tRect.bottom,
            width: tRect.width,
            height: tRect.height
          }
        : null,
      cssAnims,
      waapiAnims
    };
  }, targetSelector);

  assert.equal(info.pointerEvents, 'none', `[${label}] #tutorial-pointer-arrow must have pointer-events: none`);
  assert.ok(
    info.arrowRect.width >= 8 && info.arrowRect.height >= 8,
    `[${label}] #tutorial-pointer-arrow too small (${info.arrowRect.width}x${info.arrowRect.height})`
  );
  assert.ok(
    info.arrowRect.cx >= 0 && info.arrowRect.cx <= info.vw && info.arrowRect.cy >= 0 && info.arrowRect.cy <= info.vh,
    `[${label}] #tutorial-pointer-arrow center (${info.arrowRect.cx}, ${info.arrowRect.cy}) outside viewport ${info.vw}x${info.vh}`
  );
  assert.ok(info.targetRect, `[${label}] Spotlight target "${targetSelector}" missing`);

  const dx = Math.max(0, info.targetRect.left - info.arrowRect.right, info.arrowRect.left - info.targetRect.right);
  const dy = Math.max(0, info.targetRect.top - info.arrowRect.bottom, info.arrowRect.top - info.targetRect.bottom);
  const edgeDistance = Math.hypot(dx, dy);
  assert.ok(
    edgeDistance <= 240,
    `[${label}] #tutorial-pointer-arrow too far from "${targetSelector}" (distance=${edgeDistance.toFixed(1)}px)`
  );

  if (expectPaused) {
    const runningCss = info.cssAnims.filter((a) => a.playState === 'running');
    const runningWaapi = info.waapiAnims.filter((a) => a.playState === 'running' && a.iterations === Infinity);
    assert.equal(
      runningCss.length,
      0,
      `[${label}] Pointer arrow CSS animation should be paused/disabled under data-motion="paused", got ${JSON.stringify(runningCss)}`
    );
    assert.equal(
      runningWaapi.length,
      0,
      `[${label}] Pointer arrow infinite WAAPI animation should be paused under data-motion="paused", got ${JSON.stringify(runningWaapi)}`
    );
  } else {
    const infiniteCssAnims = info.cssAnims.filter(
      (a) => a.playState === 'running' && String(a.iterationCount).split(',').some((v) => v.trim() === 'infinite')
    );
    const infiniteWaapiAnims = info.waapiAnims.filter(
      (a) => a.playState === 'running' && a.iterations === Infinity
    );
    const maxDurationMs = Math.max(
      0,
      ...infiniteCssAnims.map((a) => a.durationMs),
      ...infiniteWaapiAnims.map((a) => a.durationMs)
    );
    assert.ok(
      maxDurationMs >= 1200,
      `[${label}] Expected slow infinite running pointer-arrow animation (>= 1200ms), got css=${JSON.stringify(info.cssAnims)}, waapi=${JSON.stringify(info.waapiAnims)}`
    );
  }

  return info;
}

describe('Part 4 — Frontend Art Museum & Tutorial E2E', () => {
  test('F16-F21 [Tier 1][Tier 4]: Horizontal nav (2048+Time+Tutorial, no project pins), ? diorama cards, 5-step cross-page tutorial with lock/Skip/E/Phone tap across 5 viewports', async () => {
    const srv = await startTestServer({ mode: 'root' });
    const session = await launchChromeSession();

    try {
      const page = await session.newPage({ viewport: 'desktop' });

      // 1. Fresh visit on index.html -> Step 1 auto-opens!
      await page.goto(`${srv.baseUrl}/index.html`);
      await page.waitFor(() => Boolean(window.__museumTutorial?.getState().active), 6000);

      // Verify nav structure, ? diorama cards, and zero security lockdown
      const navAndCards = await page.evaluate(() => {
        const nav = document.querySelector('.museum-nav');
        const navText = nav?.textContent || '';
        const hrefs = Array.from(nav?.querySelectorAll('a') || []).map((a) => a.getAttribute('href') || '');
        const questions = Array.from(document.querySelectorAll('.diorama-question-mark')).map((el) => el.textContent.trim());
        const celestials = document.querySelectorAll('.diorama-celestial, .diorama-celebration').length;
        return {
          navText,
          hrefs,
          hasLiveTime: /^\d{2}:\d{2}:\d{2}$/.test((document.getElementById('nav-live-time')?.textContent || '').trim()),
          hasTutorialBtn: Boolean(document.getElementById('nav-tutorial-btn')),
          questions,
          celestials,
          lockdown: Boolean(document.getElementById('aug-lockdown-overlay')),
          tutState: window.__museumTutorial.getState()
        };
      });
      assert.equal(navAndCards.lockdown, false, 'security-guard.js must NOT trigger lockdown');
      assert.equal(navAndCards.navText.includes('Day Night'), false, 'Day Night link must be removed from .museum-nav');
      assert.equal(navAndCards.navText.includes('Happy Birthday'), false, 'Happy Birthday link must be removed from .museum-nav');
      assert.equal(navAndCards.hrefs.some((h) => h.includes('game-2048.html')), true, '2048 Live must remain in .museum-nav');
      assert.equal(navAndCards.hasLiveTime, true, 'Live HH:MM:SS Time clock must render in .museum-nav');
      assert.equal(navAndCards.hasTutorialBtn, true);
      assert.ok(
        navAndCards.questions.length >= 2 && navAndCards.questions.every((q) => q === '?'),
        `All project diorama cards must display '?', got ${JSON.stringify(navAndCards.questions)}`
      );
      assert.equal(navAndCards.celestials, 0, 'Old project-specific diorama themes must be replaced by Mystery ?');
      assert.equal(navAndCards.tutState.step, 1);

      // 2. Interaction lock check: clicking outside (#open-register-btn) must NOT open register-dialog while tutorial is active
      await page.click('#open-register-btn');
      const lockCheck = await page.evaluate(() => ({
        registerOpen: Boolean(document.getElementById('register-dialog')?.open),
        tutStep: window.__museumTutorial.getState().step
      }));
      assert.equal(lockCheck.registerOpen, false, 'Tutorial lock must block clicking outside buttons');
      assert.equal(lockCheck.tutStep, 1);

      // 3. Press 'E' -> Step 2 (#exhibition-hall)
      await page.pressKey('e');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 2, 3000);
      assert.equal(
        await page.evaluate(() => document.querySelector('#exhibition-hall').classList.contains('tutorial-spotlight-target')),
        true
      );

      // 4. Click #museum-tutorial-card -> Step 3 (#motion-atelier + #curatorial-manifesto)
      await page.click('#museum-tutorial-card');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 3, 3000);
      const step3Targets = await page.evaluate(() => ({
        wing3: document.querySelector('#motion-atelier')?.classList.contains('tutorial-spotlight-target'),
        wing4: document.querySelector('#curatorial-manifesto')?.classList.contains('tutorial-spotlight-target')
      }));
      assert.equal(step3Targets.wing3, true);
      assert.equal(step3Targets.wing4, true);

      // 5. Advance Step 3 -> auto-navigates to game-2048.html at Step 4 (#game-cabinet)!
      await Promise.all([
        page.waitFor(() => window.location.pathname.endsWith('/game-2048.html'), 6000),
        page.pressKey('E')
      ]);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 4, 6000);
      const step4Info = await page.evaluate(() => ({
        cabinetHighlighted: document.querySelector('#game-cabinet')?.classList.contains('tutorial-spotlight-target'),
        navText: document.querySelector('.museum-nav')?.textContent || '',
        lockdown: Boolean(document.getElementById('aug-lockdown-overlay'))
      }));
      assert.equal(step4Info.lockdown, false);
      assert.equal(step4Info.cabinetHighlighted, true);
      assert.equal(step4Info.navText.includes('Day Night'), false);

      // 6. Advance Step 4 -> auto-navigates back to index.html at Step 5!
      await Promise.all([
        page.waitFor(() => window.location.pathname.endsWith('/index.html') || window.location.pathname === '/', 6000),
        page.click('#museum-tutorial-card')
      ]);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 5, 6000);

      // Finish Step 5 -> marks completed in localStorage & unlocks page interactions
      await page.pressKey('e');
      await page.waitFor(() => window.__museumTutorial?.getState().active === false, 3000);
      const afterFinish = await page.evaluate(() => ({
        doneState: localStorage.getItem('aug_museum_tutorial_v1'),
        active: window.__museumTutorial.getState().active
      }));
      assert.equal(afterFinish.doneState, 'completed');
      assert.equal(afterFinish.active, false);

      // Reload index.html -> tutorial stays closed automatically; #nav-tutorial-btn reopens; #tutorial-skip-btn skips!
      await page.goto(`${srv.baseUrl}/index.html`);
      await page.waitFor(() => Boolean(window.__museumTutorial), 6000);
      assert.equal(
        await page.evaluate(() => window.__museumTutorial.getState().active),
        false,
        'Completed tutorial must NOT auto-open on subsequent visits'
      );

      await page.click('#nav-tutorial-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 1, 3000);
      await page.click('#tutorial-skip-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().active === false, 3000);
      assert.equal(await page.evaluate(() => localStorage.getItem('aug_museum_tutorial_v1')), 'skipped');

      // 7. Phone rule: reopen tutorial in phonePortrait (390x844), tap empty top-left (30, 30) outside tutorial card -> advances Step 1 -> Step 2!
      await page.setViewport('phonePortrait');
      await new Promise((r) => setTimeout(r, 120));
      await page.click('#nav-tutorial-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 1, 3000);
      await page.tap(30, 30);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 2, 3000);
      await page.click('#tutorial-skip-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().active === false, 3000);

      // 8. Responsive check across all 3 Museum pages x 5 viewports + 0 errors
      for (const route of ['/index.html', '/game-2048.html', '/credits.html']) {
        await page.goto(`${srv.baseUrl}${route}`);
        await page.waitFor(() => Boolean(window.__museumTutorial), 6000);
        assert.equal(await page.evaluate(() => Boolean(document.getElementById('aug-lockdown-overlay'))), false);
        for (const vp of VIEWPORT_KEYS) {
          await page.setViewport(vp);
          await new Promise((r) => setTimeout(r, 120));
          await assertNoHorizontalOverflow(page, `${route} ${vp}`);
        }
      }

      await assertPageHealthy(page, { sameOriginOnly: true }, 'museum end-to-end');
      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'museum errors');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });

  test('R1 [Tier 1]: Clean first-visit styled buttons, ?v= asset links, transparent no-blur backdrop, and single slow #tutorial-pointer-arrow across Steps 1-5', async () => {
    const srv = await startTestServer({ mode: 'root' });
    const session = await launchChromeSession();

    try {
      const page = await session.newPage({ viewport: 'desktop' });
      await page.goto(`${srv.baseUrl}/index.html`);
      await page.waitFor(() => Boolean(window.__museumTutorial?.getState().active), 6000);
      await new Promise((r) => setTimeout(r, 120));

      await assertStyledButtons(
        page,
        ['#nav-tutorial-btn', '#motion-toggle-btn', '#theme-toggle-btn', '#open-register-btn', '.filter-btn', '#tutorial-skip-btn'],
        'clean first-visit index Step 1'
      );
      await assertTutorialBackdropTransparentNoBlur(page, 'Step 1 backdrop');
      const step1Arrow = await assertSingleSlowPointerArrow(page, '.hero-editorial', {}, 'Step 1 .hero-editorial');

      await page.pressKey('e');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 2, 3000);
      await page.waitFor(() => {
        const el = document.querySelector('#exhibition-hall');
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return window.scrollY > 80 && r.top < window.innerHeight && r.bottom > 0;
      }, 3000);
      await new Promise((r) => setTimeout(r, 250));
      await assertTutorialBackdropTransparentNoBlur(page, 'Step 2 backdrop');
      const step2Arrow = await assertSingleSlowPointerArrow(page, '#exhibition-hall', {}, 'Step 2 #exhibition-hall');
      const docStep1X = step1Arrow.arrowRect.cx + step1Arrow.scrollX;
      const docStep1Y = step1Arrow.arrowRect.cy + step1Arrow.scrollY;
      const docStep2X = step2Arrow.arrowRect.cx + step2Arrow.scrollX;
      const docStep2Y = step2Arrow.arrowRect.cy + step2Arrow.scrollY;
      assert.ok(
        Math.hypot(docStep2X - docStep1X, docStep2Y - docStep1Y) > 40,
        `Pointer arrow document position should update between Step 1 (.hero-editorial) and Step 2 (#exhibition-hall): ` +
          `(${docStep1X}, ${docStep1Y}) -> (${docStep2X}, ${docStep2Y})`
      );

      await page.click('#museum-tutorial-card');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 3, 3000);
      await new Promise((r) => setTimeout(r, 180));
      await assertTutorialBackdropTransparentNoBlur(page, 'Step 3 backdrop');
      const step3Arrow = await assertSingleSlowPointerArrow(page, '.atelier-panel', {}, 'Step 3 .atelier-panel');
      const docStep3X = step3Arrow.arrowRect.cx + step3Arrow.scrollX;
      const docStep3Y = step3Arrow.arrowRect.cy + step3Arrow.scrollY;
      assert.ok(
        Math.hypot(docStep3X - docStep2X, docStep3Y - docStep2Y) > 40,
        `Pointer arrow document position should update between Step 2 and Step 3 (.atelier-panel): ` +
          `(${docStep2X}, ${docStep2Y}) -> (${docStep3X}, ${docStep3Y})`
      );

      await Promise.all([
        page.waitFor(() => window.location.pathname.endsWith('/game-2048.html'), 6000),
        page.pressKey('e')
      ]);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 4, 6000);
      await new Promise((r) => setTimeout(r, 180));

      await assertStyledButtons(
        page,
        ['#nav-tutorial-btn', '#motion-toggle-btn', '#theme-toggle-btn', '#g-new-btn', '.theme-pill-btn', '#tutorial-skip-btn'],
        'game-2048 Step 4'
      );
      await assertTutorialBackdropTransparentNoBlur(page, 'Step 4 backdrop');
      const step4Arrow = await assertSingleSlowPointerArrow(page, '#game-cabinet', {}, 'Step 4 #game-cabinet');

      await Promise.all([
        page.waitFor(() => window.location.pathname.endsWith('/index.html') || window.location.pathname === '/', 6000),
        page.click('#museum-tutorial-card')
      ]);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 5, 6000);
      await new Promise((r) => setTimeout(r, 180));

      await assertTutorialBackdropTransparentNoBlur(page, 'Step 5 backdrop');
      const step5Arrow = await assertSingleSlowPointerArrow(page, '.tutorial-spotlight-target', {}, 'Step 5 target');
      assert.ok(
        Math.hypot(step5Arrow.arrowRect.cx - step4Arrow.arrowRect.cx, step5Arrow.arrowRect.cy - step4Arrow.arrowRect.cy) > 10,
        `Pointer arrow position should update between Step 4 (#game-cabinet) and Step 5 (#hero)`
      );

      await page.pressKey('e');
      await page.waitFor(() => window.__museumTutorial?.getState().active === false, 3000);
      assert.equal(await page.evaluate(() => localStorage.getItem('aug_museum_tutorial_v1')), 'completed');
      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'R1 Tier 1');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });

  test('R1 [Tier 2]: Mid-tutorial exit (Step 1 & Step 4 game-2048) -> Credits -> Museum clears stale step & preserves styling, Escape skips, data-motion="paused" pauses arrow, and 375x667 bounds', async () => {
    const srv = await startTestServer({ mode: 'root' });
    const session = await launchChromeSession();

    try {
      const page = await session.newPage({ viewport: 'desktop' });

      // Clean first visit: Step 1 active -> exit directly to credits.html
      await page.goto(`${srv.baseUrl}/index.html`);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 1, 6000);

      await page.goto(`${srv.baseUrl}/credits.html`);
      await page.waitFor(() => Boolean(window.__museumTutorial), 6000);
      const creditsFromStep1 = await page.evaluate(() => ({
        active: window.__museumTutorial.getState().active,
        staleStep: sessionStorage.getItem('aug_museum_tutorial_step'),
        lockdown: Boolean(document.getElementById('aug-lockdown-overlay'))
      }));
      assert.equal(creditsFromStep1.active, false, 'credits.html must not wedge tutorial active');
      assert.equal(creditsFromStep1.staleStep, null, 'Stale aug_museum_tutorial_step must be cleared on credits.html');
      assert.equal(creditsFromStep1.lockdown, false);
      await assertStyledButtons(
        page,
        ['#nav-tutorial-btn', '#motion-toggle-btn', '#theme-toggle-btn', '.btn-primary', '.btn-ghost'],
        'credits.html after Step 1 exit'
      );

      // Return to index.html -> tutorial was not completed, so Step 1 starts cleanly
      await page.goto(`${srv.baseUrl}/index.html`);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 1, 6000);
      await assertStyledButtons(
        page,
        ['#nav-tutorial-btn', '#motion-toggle-btn', '#theme-toggle-btn', '#open-register-btn', '#tutorial-skip-btn'],
        'index.html return after Step 1 exit'
      );

      // Advance to Step 4 (game-2048.html) -> exit to credits.html -> return to index.html
      await page.pressKey('e');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 2, 3000);
      await page.pressKey('e');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 3, 3000);
      await Promise.all([
        page.waitFor(() => window.location.pathname.endsWith('/game-2048.html'), 6000),
        page.pressKey('e')
      ]);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 4, 6000);

      await page.goto(`${srv.baseUrl}/credits.html`);
      await page.waitFor(() => Boolean(window.__museumTutorial), 6000);
      const creditsFromStep4 = await page.evaluate(() => ({
        active: window.__museumTutorial.getState().active,
        staleStep: sessionStorage.getItem('aug_museum_tutorial_step')
      }));
      assert.equal(creditsFromStep4.active, false, 'credits.html must not wedge after Step 4 exit');
      assert.equal(creditsFromStep4.staleStep, null, 'Stale aug_museum_tutorial_step from Step 4 must be cleared on credits.html');
      await assertStyledButtons(
        page,
        ['#nav-tutorial-btn', '#motion-toggle-btn', '#theme-toggle-btn', '.btn-primary', '.btn-ghost'],
        'credits.html after Step 4 exit'
      );

      await page.goto(`${srv.baseUrl}/index.html`);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 1, 6000);
      await assertStyledButtons(
        page,
        ['#nav-tutorial-btn', '#motion-toggle-btn', '#theme-toggle-btn', '#open-register-btn', '#tutorial-skip-btn'],
        'index.html return after Step 4 exit'
      );

      // Escape key skips tutorial cleanly
      await page.pressKey('Escape');
      await page.waitFor(() => window.__museumTutorial?.getState().active === false, 3000);
      assert.equal(await page.evaluate(() => localStorage.getItem('aug_museum_tutorial_v1')), 'skipped');

      // Pause motion via #motion-toggle-btn -> reopen tutorial -> arrow visible & animation paused
      await page.click('#motion-toggle-btn');
      await page.waitFor(() => document.documentElement.dataset.motion === 'paused', 3000);
      await page.click('#nav-tutorial-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 1, 3000);
      await new Promise((r) => setTimeout(r, 120));
      await assertSingleSlowPointerArrow(page, '#hero', { expectPaused: true }, 'Step 1 data-motion=paused');

      // Resume motion and verify compact portrait 375x667 active-tutorial bounds
      await page.click('#tutorial-skip-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().active === false, 3000);
      await page.click('#motion-toggle-btn');
      await page.waitFor(() => document.documentElement.dataset.motion !== 'paused', 3000);

      await page.setViewport('phoneCompact');
      await new Promise((r) => setTimeout(r, 140));
      await page.click('#nav-tutorial-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 1, 3000);
      await page.waitFor(() => {
        const card = document.getElementById('museum-tutorial-card');
        return Boolean(card && parseFloat(getComputedStyle(card).opacity || '0') > 0.5);
      }, 3000);

      await assertNoHorizontalOverflow(page, 'phoneCompact active tutorial');
      await assertStrictlyInViewport(page, '#museum-tutorial-card', 'phoneCompact tutorial card');
      await assertStrictlyInViewport(page, '#tutorial-skip-btn', 'phoneCompact tutorial skip');
      await assertSingleSlowPointerArrow(page, '.hero-editorial', {}, 'phoneCompact Step 1 arrow');

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'R1 Tier 2');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });

  test('R1 [Tier 3]: Light/dark theme x tutorial, 375x667 tap advance, and active SW reload + Museum -> Credits -> Museum nav-link round-trip', async () => {
    const srv = await startTestServer({ mode: 'root' });
    const session = await launchChromeSession();

    try {
      const page = await session.newPage({ viewport: 'desktop' });
      await page.goto(`${srv.baseUrl}/index.html`);
      await page.waitFor(() => window.__museumTutorial?.getState().active === true, 6000);
      await page.click('#tutorial-skip-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().active === false, 3000);

      // Toggle light theme & verify tutorial backdrop/arrow/buttons
      await page.click('#theme-toggle-btn');
      await page.waitFor(() => document.documentElement.getAttribute('data-theme') === 'light', 3000);
      await page.click('#nav-tutorial-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 1, 3000);
      await new Promise((r) => setTimeout(r, 120));
      await assertStyledButtons(
        page,
        ['#nav-tutorial-btn', '#motion-toggle-btn', '#theme-toggle-btn', '#open-register-btn', '#tutorial-skip-btn'],
        'light theme tutorial'
      );
      await assertTutorialBackdropTransparentNoBlur(page, 'light theme backdrop');
      await assertSingleSlowPointerArrow(page, '#hero', {}, 'light theme arrow');
      await page.click('#tutorial-skip-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().active === false, 3000);

      // 375x667 (phoneCompact) tap outside card advances Step 1 -> Step 2
      await page.setViewport('phoneCompact');
      await new Promise((r) => setTimeout(r, 120));
      await page.click('#nav-tutorial-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 1, 3000);
      await page.tap(24, 24);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 2, 3000);
      await page.click('#tutorial-skip-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().active === false, 3000);

      // Active Service Worker readiness + nav-link round-trip Museum -> Credits -> Museum + reload
      await page.setViewport('desktop');
      await new Promise((r) => setTimeout(r, 120));
      const swReady = await page.evaluate(async () => {
        if (!('serviceWorker' in navigator)) return false;
        const reg = await Promise.race([
          navigator.serviceWorker.ready.then(() => true),
          new Promise((res) => setTimeout(() => res(false), 4000))
        ]);
        return reg;
      });
      assert.equal(swReady, true, 'Service Worker must become ready on museum root');

      await Promise.all([
        page.waitFor(() => window.location.pathname.endsWith('/credits.html'), 6000),
        page.click('nav a[href="./credits.html"]')
      ]);
      await page.waitFor(() => Boolean(window.__museumTutorial), 6000);
      assert.equal(await page.evaluate(() => window.__museumTutorial.getState().active), false);
      await assertStyledButtons(
        page,
        ['#nav-tutorial-btn', '#motion-toggle-btn', '#theme-toggle-btn', '.btn-primary', '.btn-ghost'],
        'credits via nav link'
      );

      await Promise.all([
        page.waitFor(() => window.location.pathname.endsWith('/index.html') || window.location.pathname === '/', 6000),
        page.click('nav a[href*="./index.html"]')
      ]);
      await page.waitFor(() => Boolean(window.__museumTutorial), 6000);

      // Clicking #nav-tutorial-btn directly from credits.html starts Step 1 cleanly on index.html
      await Promise.all([
        page.waitFor(() => window.location.pathname.endsWith('/credits.html'), 6000),
        page.click('nav a[href="./credits.html"]')
      ]);
      await page.waitFor(() => Boolean(window.__museumTutorial), 6000);
      await Promise.all([
        page.waitFor(() => window.location.pathname.endsWith('/index.html') || window.location.pathname === '/', 6000),
        page.click('#nav-tutorial-btn')
      ]);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 1, 6000);
      await assertStyledButtons(
        page,
        ['#nav-tutorial-btn', '#motion-toggle-btn', '#theme-toggle-btn', '#open-register-btn', '#tutorial-skip-btn'],
        'index tutorial started from credits #nav-tutorial-btn'
      );
      await assertTutorialBackdropTransparentNoBlur(page, 'credits-started Step 1 backdrop');
      await assertSingleSlowPointerArrow(page, '.hero-editorial', {}, 'credits-started Step 1 arrow');
      await page.click('#tutorial-skip-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().active === false, 3000);

      // Reload under active SW and verify CSS/JS/tutorial integrity
      await page.goto(`${srv.baseUrl}/index.html`);
      await page.waitFor(() => Boolean(window.__museumTutorial), 6000);
      assert.equal(await page.evaluate(() => window.__museumTutorial.getState().active), false);
      await assertStyledButtons(
        page,
        ['#nav-tutorial-btn', '#motion-toggle-btn', '#theme-toggle-btn', '#open-register-btn', '.filter-btn'],
        'index after SW reload'
      );
      await assertPageHealthy(page, { sameOriginOnly: true }, 'R1 Tier 3 SW reload');
      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'R1 Tier 3');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });

  test('R1 [Tier 4]: First-time visitor completes full tour, visits Credits via nav and returns to Museum, reopens tutorial, and checks 375x667 across all pages', async () => {
    const srv = await startTestServer({ mode: 'root' });
    const session = await launchChromeSession();

    try {
      const page = await session.newPage({ viewport: 'desktop' });
      await page.goto(`${srv.baseUrl}/index.html`);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 1, 6000);

      await assertStyledButtons(page, ['#nav-tutorial-btn', '#open-register-btn', '#tutorial-skip-btn'], 'Tier 4 initial');
      await assertTutorialBackdropTransparentNoBlur(page, 'Tier 4 initial backdrop');
      await assertSingleSlowPointerArrow(page, '.hero-editorial', {}, 'Tier 4 Step 1');

      await page.click('#museum-tutorial-card');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 2, 3000);
      await page.click('#museum-tutorial-card');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 3, 3000);
      await Promise.all([
        page.waitFor(() => window.location.pathname.endsWith('/game-2048.html'), 6000),
        page.click('#museum-tutorial-card')
      ]);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 4, 6000);
      await Promise.all([
        page.waitFor(() => window.location.pathname.endsWith('/index.html') || window.location.pathname === '/', 6000),
        page.click('#museum-tutorial-card')
      ]);
      await page.waitFor(() => window.__museumTutorial?.getState().step === 5, 6000);
      await page.click('#museum-tutorial-card');
      await page.waitFor(() => window.__museumTutorial?.getState().active === false, 3000);

      // Post-completion Museum -> Credits -> Museum round-trip
      await Promise.all([
        page.waitFor(() => window.location.pathname.endsWith('/credits.html'), 6000),
        page.click('nav a[href="./credits.html"]')
      ]);
      await page.waitFor(() => Boolean(window.__museumTutorial), 6000);
      await assertStyledButtons(page, ['#nav-tutorial-btn', '.btn-primary', '.btn-ghost'], 'Tier 4 credits');

      await Promise.all([
        page.waitFor(() => window.location.pathname.endsWith('/index.html') || window.location.pathname === '/', 6000),
        page.click('nav a[href*="./index.html"]')
      ]);
      await page.waitFor(() => Boolean(window.__museumTutorial), 6000);
      await assertStyledButtons(page, ['#nav-tutorial-btn', '#open-register-btn'], 'Tier 4 return index');

      // Reopen tutorial on compact portrait (375x667)
      await page.setViewport('phoneCompact');
      await new Promise((r) => setTimeout(r, 120));
      await page.click('#nav-tutorial-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().step === 1, 3000);
      await page.waitFor(() => {
        const card = document.getElementById('museum-tutorial-card');
        return Boolean(card && parseFloat(getComputedStyle(card).opacity || '0') > 0.5);
      }, 3000);
      await assertNoHorizontalOverflow(page, 'Tier 4 phoneCompact tutorial');
      await assertStrictlyInViewport(page, '#museum-tutorial-card', 'Tier 4 phoneCompact card');
      await page.click('#tutorial-skip-btn');
      await page.waitFor(() => window.__museumTutorial?.getState().active === false, 3000);

      for (const route of ['/index.html', '/game-2048.html', '/credits.html']) {
        await page.goto(`${srv.baseUrl}${route}`);
        await page.waitFor(() => Boolean(window.__museumTutorial), 6000);
        await assertNoHorizontalOverflow(page, `Tier 4 ${route} phoneCompact`);
      }

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'R1 Tier 4');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });
});
