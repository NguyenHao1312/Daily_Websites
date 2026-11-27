import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  assertNoHorizontalOverflow,
  assertNoUnexpectedErrors,
  assertPageHealthy
} from '../lib/assertions.mjs';
import { launchChromeSession } from '../lib/chrome-cdp.mjs';
import { startTestServer } from '../lib/static-netlify-server.mjs';

const VIEWPORT_KEYS = ['desktop', 'tablet', 'phonePortrait', 'phoneLandscape'];

describe('Part 4 — Frontend Art Museum & Tutorial E2E [Tier 1][Tier 2][Tier 3][Tier 4]', () => {
  test('F16-F21: Horizontal nav (2048+Time+Tutorial, no project pins), ? diorama cards, 5-step cross-page tutorial with lock/Skip/E/Phone tap across 4 viewports', async () => {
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
      assert.ok(navAndCards.questions.length >= 2 && navAndCards.questions.every((q) => q === '?'),
        `All project diorama cards must display '?', got ${JSON.stringify(navAndCards.questions)}`);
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
      assert.equal(await page.evaluate(() => document.querySelector('#exhibition-hall').classList.contains('tutorial-spotlight-target')), true);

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
      assert.equal(await page.evaluate(() => window.__museumTutorial.getState().active), false,
        'Completed tutorial must NOT auto-open on subsequent visits');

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

      // 8. Responsive check across all 3 Museum pages x 4 viewports + 0 errors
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
});
