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

describe('Part 3 — Happy Birthday Website E2E [Tier 1][Tier 2][Tier 3][Tier 4]', () => {
  test('F11-F15: 5 AI tracks + prompts, multilingual gift voice, Dual Cake Designer (75 Basic + 30 Special), /api/cards + cake roundtrip, receiver overlay + SFX across 4 viewports', async () => {
    const srv = await startTestServer({ mode: 'root' });
    const session = await launchChromeSession();
    const hbBase = `${srv.baseUrl}/Happy%20Birthday%20Website/index.html`;

    try {
      const page = await session.newPage({ viewport: 'desktop' });
      await page.goto(hbBase);
      await page.waitFor(() => Boolean(window.__birthdayDebug), 6000);
      await assertPageHealthy(page, { sameOriginOnly: true }, 'birthday initial desktop');

      // 1. Catalog counts: Basic 75 (25+25+25), Special Christmas 15 + Tet 15
      const catalogStats = await page.evaluate(() => ({
        counts: window.__birthdayDebug.getCakeCatalogCounts(),
        tracks: window.__birthdayDebug.getTracks(),
        prompts: Object.keys(window.__birthdayDebug.getAiPrompts()),
        hasBasicFrame: Boolean(document.getElementById('cake-frame-basic')),
        hasSpecialFrame: Boolean(document.getElementById('cake-frame-special'))
      }));
      assert.equal(catalogStats.counts.basicTotal, 75);
      assert.equal(catalogStats.counts.christmasTotal, 15);
      assert.equal(catalogStats.counts.tetTotal, 15);
      assert.equal(catalogStats.tracks.length, 5);
      assert.equal(catalogStats.prompts.length, 5);
      assert.equal(catalogStats.hasBasicFrame, true);
      assert.equal(catalogStats.hasSpecialFrame, true);

      // 2. Toggle AI Prompts & switch to Track 5 ('carnival'), verify Music Visualizer plays
      await page.click('#toggle-ai-prompts-btn');
      await page.evaluate(() => {
        const sel = document.getElementById('track-select');
        sel.value = 'carnival';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await page.click('#musicBtn');
      const musicCheck = await page.evaluate(async () => {
        await new Promise((r) => setTimeout(r, 120));
        const panel = document.getElementById('ai-prompts-panel');
        const vis = document.getElementById('musicVisualizer');
        const promptText = document.getElementById('active-ai-prompt-text').textContent;
        return {
          panelHidden: panel.hidden,
          playing: vis.classList.contains('playing'),
          promptHasTrack5: /Neon Carnival/i.test(promptText)
        };
      });
      assert.equal(musicCheck.panelHidden, false);
      assert.equal(musicCheck.playing, true);
      assert.equal(musicCheck.promptHasTrack5, true);
      await page.click('#musicBtn'); // stop music

      // 3. Open Gift Box + Multilingual Voice
      await page.click('#gift-box');
      await page.waitFor(() => {
        const card = document.getElementById('gift-revealed-card');
        return card && getComputedStyle(card).display !== 'none';
      }, 3000);
      const voiceVi = await page.evaluate(() => ({
        utterance: window.__birthdayDebug.getLastVoiceUtterance(),
        caption: document.getElementById('gift-voice-caption').textContent
      }));
      assert.ok(voiceVi.utterance && voiceVi.utterance.text.length > 10);
      assert.ok(voiceVi.caption.length > 10);

      // Switch voice language to Japanese and replay
      await page.evaluate(() => {
        const vs = document.getElementById('gift-voice-lang');
        vs.value = 'ja-JP';
        vs.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await page.click('#replay-gift-voice-btn');
      const voiceJa = await page.evaluate(() => window.__birthdayDebug.getLastVoiceUtterance());
      assert.equal(voiceJa.lang, 'ja-JP');
      assert.match(voiceJa.text, /お誕生日おめでとう/);

      // 4. Design a Special Tet cake in Special frame
      await page.click('#tab-special-tet');
      await page.click('#special-tier-options button[data-value="tet-pagoda-tier"]');
      await page.click('#special-base-options button[data-value="tet-vermilion-silk"]');
      await page.click('#special-decor-options button[data-value="tet-mai-blossom"]');

      const cakeState = await page.evaluate(() => {
        const c = document.getElementById('celebration-cake');
        return {
          cfg: window.__birthdayDebug.getCakeConfig(),
          attrMode: c.getAttribute('data-cake-mode'),
          attrTheme: c.getAttribute('data-special-theme'),
          attrTiers: c.getAttribute('data-tiers'),
          attrTier: c.getAttribute('data-tier')
        };
      });
      assert.equal(cakeState.cfg.mode, 'special');
      assert.equal(cakeState.cfg.specialTheme, 'tet');
      assert.equal(cakeState.cfg.tier, 'tet-pagoda-tier');
      assert.equal(cakeState.attrMode, 'special');
      assert.equal(cakeState.attrTheme, 'tet');
      assert.equal(cakeState.attrTiers, '3');

      // 5. Open Create Card modal, attach cake, submit to /api/cards, open shared ?card= link as receiver!
      await page.click('#open-personalizer-btn');
      await page.waitFor(() => document.getElementById('personalizer-modal').open === true, 3000);
      await page.type('#custom-recipient-name', 'Minh Anh', { clear: true });
      await page.type('#custom-age', '22', { clear: true });
      await page.type('#custom-sender-name', 'Henry', { clear: true });
      await page.type('#custom-wish-message', 'Happy Tet Birthday with custom pagoda cake', { clear: true });

      await page.click('#copy-and-share-btn');
      await page.waitFor(() => {
        const val = document.getElementById('generated-share-link').value || '';
        return /\?card=[a-zA-Z0-9_-]{8,}/.test(val);
      }, 5000);

      const shareUrl = await page.evaluate(() => document.getElementById('generated-share-link').value);
      assert.match(shareUrl, /\?card=/);

      // Navigate as receiver to shared ?card=<id> URL!
      await page.goto(shareUrl);
      await page.waitFor(() => {
        const overlay = document.getElementById('receiver-arrival-overlay');
        return Boolean(window.__birthdayDebug) && overlay && !overlay.hidden;
      }, 6000);

      const arrival = await page.evaluate(() => ({
        fromText: document.getElementById('receiver-overlay-from').textContent,
        cakeText: document.getElementById('receiver-overlay-cake').textContent,
        cakeHidden: document.getElementById('receiver-overlay-cake').hidden
      }));
      assert.match(arrival.fromText, /Henry/);
      assert.match(arrival.fromText, /Minh Anh/);
      assert.equal(arrival.cakeHidden, false);
      assert.match(arrival.cakeText, /Special Tết/);

      // Receiver clicks Open Card -> celebratory SFX ('card_open'), voice & attached cake hydrated!
      await page.click('#open-received-card-btn');
      const afterOpen = await page.evaluate(() => ({
        overlayHidden: document.getElementById('receiver-arrival-overlay').hidden,
        sfxHistory: window.__birthdayDebug.getSfxHistory(),
        voice: window.__birthdayDebug.getLastVoiceUtterance(),
        restoredCake: window.__birthdayDebug.getCakeConfig(),
        recipientShown: document.getElementById('recipient-name-display').textContent,
        wishShown: document.getElementById('wish-body-text-1').textContent
      }));
      assert.equal(afterOpen.overlayHidden, true);
      assert.equal(afterOpen.sfxHistory.includes('card_open'), true,
        `Expected 'card_open' in SFX history, got ${JSON.stringify(afterOpen.sfxHistory)}`);
      assert.ok(afterOpen.voice && afterOpen.voice.text.includes('Minh Anh'));
      assert.equal(afterOpen.restoredCake.mode, 'special');
      assert.equal(afterOpen.restoredCake.specialTheme, 'tet');
      assert.equal(afterOpen.restoredCake.tier, 'tet-pagoda-tier');
      assert.match(afterOpen.recipientShown, /Minh Anh/);
      assert.equal(afterOpen.wishShown, 'Happy Tet Birthday with custom pagoda cake');

      // 6. Responsive 4-viewport overflow & health checks
      for (const vp of VIEWPORT_KEYS) {
        await page.setViewport(vp);
        await new Promise((r) => setTimeout(r, 150));
        await assertNoHorizontalOverflow(page, `birthday ${vp}`);
      }

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'birthday end-to-end');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });
});
