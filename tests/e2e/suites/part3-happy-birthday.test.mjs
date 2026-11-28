import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import {
  assertNoHorizontalOverflow,
  assertNoUnexpectedErrors,
  assertPageHealthy,
  assertZeroConsoleErrors
} from '../lib/assertions.mjs';
import { launchChromeSession } from '../lib/chrome-cdp.mjs';
import { startTestServer } from '../lib/static-netlify-server.mjs';

const VIEWPORT_KEYS = ['desktop', 'tablet', 'phoneCompact', 'phonePortrait', 'phoneLandscape'];

function loadExpectedAiPromptsFromDoc() {
  const mdPath = path.resolve(import.meta.dirname, '..', '..', '..', 'Happy Birthday Website', 'AI_MUSIC_PROMPTS.md');
  const md = fs.readFileSync(mdPath, 'utf8');
  const matches = [...md.matchAll(/^##\s+Track\s+\d+\s+·\s+(.+?)\s+\(`[^`]+`\)[\s\S]*?^\s*>\s*\*"([^"]+)"\*/gm)];
  assert.equal(matches.length, 5, `Expected 5 AI prompt entries in ${mdPath}, found ${matches.length}`);
  const idOrder = ['ai-music-box', 'ai-midnight-jazz', 'ai-royal-fanfare', 'ai-starlight-lofi', 'ai-neon-carnival'];
  return matches.map((m, idx) => ({
    id: idOrder[idx],
    title: m[1].trim(),
    prompt: m[2].trim()
  }));
}

const EXPECTED_AI_PROMPTS = loadExpectedAiPromptsFromDoc();

async function waitForCakeTransitionSettled(page, minWaitMs = 240) {
  await new Promise((r) => setTimeout(r, minWaitMs));
  await page.waitFor(() => {
    const cake = document.getElementById('celebration-cake');
    if (!cake) return true;
    const nodes = [cake, ...cake.querySelectorAll('*')];
    for (const n of nodes) {
      if (typeof n.getAnimations !== 'function') continue;
      for (const a of n.getAnimations()) {
        if (typeof CSSTransition !== 'undefined' && a instanceof CSSTransition && a.playState === 'running') {
          return false;
        }
      }
    }
    return true;
  }, 600);
}

async function captureCakeVisualSignature(page) {
  return page.evaluate(() => {
    const cake = document.getElementById('celebration-cake');
    if (!cake) return null;

    function readEl(el, includePseudos = false) {
      if (!el) return null;
      const st = window.getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const out = {
        display: st.display,
        visibility: st.visibility,
        opacity: st.opacity,
        bgColor: st.backgroundColor,
        bgImage: st.backgroundImage,
        borderColor: st.borderColor,
        borderTopColor: st.borderTopColor,
        borderStyle: st.borderStyle,
        borderRadius: st.borderRadius,
        boxShadow: st.boxShadow,
        transform: st.transform,
        filter: st.filter,
        width: Math.round(r.width * 10) / 10,
        height: Math.round(r.height * 10) / 10,
        childCount: el.children.length
      };
      if (includePseudos) {
        const before = window.getComputedStyle(el, '::before');
        const after = window.getComputedStyle(el, '::after');
        out.before = {
          content: before.content,
          bgColor: before.backgroundColor,
          bgImage: before.backgroundImage,
          borderColor: before.borderColor,
          borderRadius: before.borderRadius,
          transform: before.transform,
          width: before.width,
          height: before.height
        };
        out.after = {
          content: after.content,
          bgColor: after.backgroundColor,
          bgImage: after.backgroundImage,
          borderColor: after.borderColor,
          borderRadius: after.borderRadius,
          transform: after.transform,
          width: after.width,
          height: after.height
        };
      }
      return out;
    }

    const tierTop = cake.querySelector('.cake-tier-top');
    const tierMid = cake.querySelector('.cake-tier-mid');
    const tierBot = cake.querySelector('.cake-tier-bottom');
    const plate = cake.querySelector('.cake-plate');
    const decors = cake.querySelector('.cake-decorations');
    const toppings = cake.querySelector('.cake-toppings');
    const drips = cake.querySelector('.frosting-drips');
    const crest = document.getElementById('cake-special-crest');
    const pearls = Array.from(cake.querySelectorAll('.cake-decorations .pearl'))
      .slice(0, 3)
      .map((p) => {
        const s = readEl(p);
        if (s) {
          delete s.transform;
          delete s.width;
          delete s.height;
        }
        return s;
      });
    const gems = Array.from(cake.querySelectorAll('.cake-toppings .cake-gem'))
      .slice(0, 3)
      .map((g) => {
        const s = readEl(g);
        if (s) {
          delete s.transform;
          delete s.width;
          delete s.height;
        }
        return s;
      });

    const emblems = Array.from(cake.querySelectorAll('.cake-decorations .cake-decor-emblem')).map((em) => {
      const st = window.getComputedStyle(em);
      return {
        text: em.textContent.trim(),
        isCenterCrest: em.classList.contains('is-center-crest'),
        color: st.color,
        fontSize: st.fontSize,
        opacity: st.opacity,
        textShadow: st.textShadow,
        transform: st.transform
      };
    });

    return JSON.stringify({
      tiersAttr: cake.getAttribute('data-tiers') || '',
      cake: readEl(cake, true),
      tierTop: readEl(tierTop, true),
      tierMid: readEl(tierMid, true),
      tierBot: readEl(tierBot, true),
      plate: readEl(plate, true),
      decors: readEl(decors, true),
      toppings: readEl(toppings, true),
      drips: readEl(drips, true),
      crest: crest ? { hidden: crest.hidden, text: crest.textContent.trim(), style: readEl(crest, true) } : null,
      pearls,
      gems,
      emblems
    });
  });
}

describe('Part 3 — Happy Birthday Website E2E', () => {
  test('R2 [Tier 1]: 8 tracks (3 basic + 5 AI), 5 AI Music Prompts visibly rendered in #music, and live WebAudio synthesis across all 8 tracks', async () => {
    const srv = await startTestServer({ mode: 'root' });
    const session = await launchChromeSession();
    const hbBase = `${srv.baseUrl}/Happy%20Birthday%20Website/index.html`;

    try {
      const page = await session.newPage({ viewport: 'desktop' });
      await page.goto(hbBase, { timeoutMs: 30_000 });
      await page.waitFor(() => Boolean(window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug), 10_000);
      await assertPageHealthy(page, { sameOriginOnly: true }, 'birthday R2 Tier 1 initial');

      // 1. Verify catalog counts, 8 tracks (3 basic + 5 AI), and 5 AI prompts
      const catalog = await page.evaluate(() => {
        const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
        const tracks = dbg.getTracks() || [];
        const rawPrompts = dbg.getAiPrompts();
        const prompts = Array.isArray(rawPrompts) ? rawPrompts : Object.values(rawPrompts || {});
        const options = Array.from(document.querySelectorAll('#track-select option')).map((o) => ({
          value: o.value,
          text: o.textContent.trim()
        }));
        return {
          counts: dbg.getCakeCatalogCounts(),
          tracks,
          prompts,
          options,
          hasBasicFrame: Boolean(document.getElementById('cake-frame-basic')),
          hasSpecialFrame: Boolean(document.getElementById('cake-frame-special'))
        };
      });

      assert.equal(catalog.counts.basicTotal, 75);
      assert.equal(catalog.counts.christmasTotal, 15);
      assert.equal(catalog.counts.tetTotal, 15);
      assert.equal(catalog.hasBasicFrame, true);
      assert.equal(catalog.hasSpecialFrame, true);
      assert.equal(catalog.tracks.length, 8, `Expected 8 tracks (3 basic + 5 AI), got ${catalog.tracks.length}`);
      assert.equal(catalog.options.length, 8, `Expected 8 #track-select options, got ${catalog.options.length}`);
      assert.equal(catalog.prompts.length, 5, `Expected 5 AI music prompts, got ${catalog.prompts.length}`);
      const trackIds = catalog.tracks.map((t) => (typeof t === 'string' ? t : t?.id)).filter(Boolean);
      const optionValues = catalog.options.map((o) => o.value);
      assert.equal(new Set(trackIds).size, 8, `Expected 8 unique track IDs, got ${JSON.stringify(trackIds)}`);
      assert.equal(new Set(optionValues).size, 8, `Expected 8 unique option values, got ${JSON.stringify(optionValues)}`);
      for (const reqId of ['classic', 'jazz', 'fanfare', 'ai-music-box', 'ai-midnight-jazz', 'ai-royal-fanfare', 'ai-starlight-lofi', 'ai-neon-carnival']) {
        assert.ok(trackIds.includes(reqId), `Expected track "${reqId}" in getTracks(), got ${JSON.stringify(trackIds)}`);
        assert.ok(optionValues.includes(reqId), `Expected option "${reqId}" in #track-select, got ${JSON.stringify(optionValues)}`);
      }

      // 2. Assert AI prompts panel is visible on initial load (never auto-click toggle)
      //    and all 5 .ai-track-card elements visibly render verbatim prompt text from AI_MUSIC_PROMPTS.md
      const promptPanelInfo = await page.evaluate(() => {
        const panel = document.getElementById('ai-prompts-panel');
        if (!panel) return { found: false };
        panel.scrollIntoView({ behavior: 'instant', block: 'center' });
        const panelStyle = window.getComputedStyle(panel);
        const panelRect = panel.getBoundingClientRect();
        const cards = Array.from(document.querySelectorAll('#ai-tracks-grid .ai-track-card')).map((card) => {
          const st = window.getComputedStyle(card);
          const r = card.getBoundingClientRect();
          const promptEl = card.querySelector('.ai-track-prompt');
          return {
            trackId: card.dataset.trackId || '',
            display: st.display,
            visibility: st.visibility,
            opacity: parseFloat(st.opacity || '1'),
            width: r.width,
            height: r.height,
            titleText: card.querySelector('.ai-track-title')?.textContent?.trim() || '',
            promptText: promptEl ? promptEl.textContent.trim() : ''
          };
        });
        return {
          found: true,
          hiddenAttr: Boolean(panel.hidden),
          display: panelStyle.display,
          opacity: parseFloat(panelStyle.opacity || '1'),
          height: panelRect.height,
          cards
        };
      });

      assert.equal(promptPanelInfo.found, true, '#ai-prompts-panel must exist');
      assert.equal(promptPanelInfo.hiddenAttr, false, '#ai-prompts-panel must be visible on initial load (hidden=false)');
      assert.notEqual(promptPanelInfo.display, 'none', '#ai-prompts-panel display must not be none on initial load');
      assert.ok(promptPanelInfo.opacity > 0 && promptPanelInfo.height > 0, '#ai-prompts-panel must have visible box');
      assert.equal(promptPanelInfo.cards.length, 5, `Expected 5 visible .ai-track-card elements, got ${promptPanelInfo.cards.length}`);

      for (const spec of EXPECTED_AI_PROMPTS) {
        const card = promptPanelInfo.cards.find((c) => c.trackId === spec.id);
        assert.ok(card, `Missing .ai-track-card for "${spec.id}" (${spec.title})`);
        assert.notEqual(card.display, 'none', `Card "${spec.id}" display must not be none`);
        assert.notEqual(card.visibility, 'hidden', `Card "${spec.id}" must not be visibility: hidden`);
        assert.ok(card.opacity > 0 && card.width > 0 && card.height > 0, `Card "${spec.id}" must have visible geometry`);
        assert.ok(card.titleText.includes(spec.title), `Card "${spec.id}" title must include "${spec.title}", got "${card.titleText}"`);
        assert.ok(
          card.promptText.includes(spec.prompt),
          `Card "${spec.id}" .ai-track-prompt must render verbatim prompt prose from AI_MUSIC_PROMPTS.md, got "${card.promptText}"`
        );
      }

      // 3. Install WebAudio spy (AudioContext state, GainNode->destination routing, AnalyserNode FFT, and per-track frequency/timing)
      await page.evaluate(() => {
        if (window.__e2eAudioSpyInstalled) return;
        window.__e2eAudioSpyInstalled = true;
        window.__e2eAudio = {
          contexts: [],
          analysers: [],
          edges: new WeakMap(),
          paramFreqs: new WeakMap(),
          paramEvents: new WeakMap(),
          paramCtx: new WeakMap(),
          oscStops: new WeakMap(),
          totalOscStarts: 0,
          currentNotes: []
        };

        const state = window.__e2eAudio;
        let nextParamSeq = 0;
        function recordParamEvent(param, ev) {
          let entry = state.paramEvents.get(param);
          if (!entry) {
            entry = { events: [] };
            state.paramEvents.set(param, entry);
          }
          entry.events.push({ ...ev, seq: (nextParamSeq += 1) });
        }

        const OrigCtx = window.AudioContext || window.webkitAudioContext;
        if (OrigCtx) {
          const WrappedCtx = function (...args) {
            const ctx = new OrigCtx(...args);
            state.contexts.push(ctx);
            return ctx;
          };
          WrappedCtx.prototype = OrigCtx.prototype;
          Object.setPrototypeOf(WrappedCtx, OrigCtx);
          window.AudioContext = WrappedCtx;
          if (window.webkitAudioContext) window.webkitAudioContext = WrappedCtx;
        }

        const origCreateAnalyser = AudioContext.prototype.createAnalyser;
        AudioContext.prototype.createAnalyser = function (...args) {
          const an = origCreateAnalyser.apply(this, args);
          state.analysers.push(an);
          return an;
        };

        const gainProto =
          typeof BaseAudioContext !== 'undefined' && BaseAudioContext.prototype && BaseAudioContext.prototype.createGain
            ? BaseAudioContext.prototype
            : AudioContext.prototype;
        const origCreateGain = gainProto.createGain;
        gainProto.createGain = function (...args) {
          const g = origCreateGain.apply(this, args);
          if (g && g.gain) state.paramCtx.set(g.gain, this);
          return g;
        };

        const origConnect = AudioNode.prototype.connect;
        AudioNode.prototype.connect = function (dest, ...rest) {
          if (dest && typeof dest === 'object') {
            let list = state.edges.get(this);
            if (!list) {
              list = new Set();
              state.edges.set(this, list);
            }
            list.add(dest);
          }
          return origConnect.apply(this, [dest, ...rest]);
        };

        const origDisconnect = AudioNode.prototype.disconnect;
        AudioNode.prototype.disconnect = function (...args) {
          const list = state.edges.get(this);
          if (list) {
            if (args.length === 0) {
              list.clear();
            } else if (args[0] && typeof args[0] === 'object') {
              list.delete(args[0]);
            } else if (typeof args[0] === 'number' && args.length >= 2 && args[1] && typeof args[1] === 'object') {
              list.delete(args[1]);
            }
          }
          return origDisconnect.apply(this, args);
        };

        const origSetValueAtTime = AudioParam.prototype.setValueAtTime;
        AudioParam.prototype.setValueAtTime = function (val, time) {
          const prev = state.paramFreqs.get(this);
          state.paramFreqs.set(this, { lastVal: val, maxVal: Math.max(prev ? prev.maxVal : 0, Math.abs(val)) });
          recordParamEvent(this, { kind: 'set', time: Number(time), val: Number(val) });
          return origSetValueAtTime.apply(this, [val, time]);
        };

        const origLinearRamp = AudioParam.prototype.linearRampToValueAtTime;
        AudioParam.prototype.linearRampToValueAtTime = function (val, time) {
          const prev = state.paramFreqs.get(this);
          state.paramFreqs.set(this, { lastVal: val, maxVal: Math.max(prev ? prev.maxVal : 0, Math.abs(val)) });
          recordParamEvent(this, { kind: 'linear', time: Number(time), val: Number(val) });
          return origLinearRamp.apply(this, [val, time]);
        };

        const origExpRamp = AudioParam.prototype.exponentialRampToValueAtTime;
        AudioParam.prototype.exponentialRampToValueAtTime = function (val, time) {
          recordParamEvent(this, { kind: 'exp', time: Number(time), val: Number(val) });
          return origExpRamp.apply(this, [val, time]);
        };

        const origSetTarget = AudioParam.prototype.setTargetAtTime;
        AudioParam.prototype.setTargetAtTime = function (target, startTime, timeConstant) {
          recordParamEvent(this, {
            kind: 'target',
            time: Number(startTime),
            val: Number(target),
            tc: Number(timeConstant)
          });
          return origSetTarget.apply(this, [target, startTime, timeConstant]);
        };

        const origSetCurve = AudioParam.prototype.setValueCurveAtTime;
        AudioParam.prototype.setValueCurveAtTime = function (values, startTime, duration) {
          let peak = 0;
          let endVal = 0;
          if (values && typeof values.length === 'number' && values.length > 0) {
            for (let i = 0; i < values.length; i += 1) {
              const av = Math.abs(Number(values[i]) || 0);
              if (av > peak) peak = av;
            }
            endVal = Number(values[values.length - 1]) || 0;
          }
          const stTime = Number(startTime);
          const endTime = stTime + Math.max(0, Number(duration) || 0);
          recordParamEvent(this, { kind: 'curve', time: stTime, endTime, val: peak, endVal });
          return origSetCurve.apply(this, [values, startTime, duration]);
        };

        const origCancelScheduled = AudioParam.prototype.cancelScheduledValues;
        AudioParam.prototype.cancelScheduledValues = function (cancelTime) {
          const entry = state.paramEvents.get(this);
          if (entry) {
            const ct = Number(cancelTime);
            entry.events = entry.events.filter((e) => e.time < ct);
          }
          return origCancelScheduled.apply(this, [cancelTime]);
        };

        if (typeof AudioParam.prototype.cancelAndHoldAtTime === 'function') {
          const origCancelAndHold = AudioParam.prototype.cancelAndHoldAtTime;
          AudioParam.prototype.cancelAndHoldAtTime = function (cancelTime) {
            const entry = state.paramEvents.get(this);
            if (entry) {
              const ct = Number(cancelTime);
              entry.events = entry.events.filter((e) => e.time <= ct);
            }
            return origCancelAndHold.apply(this, [cancelTime]);
          };
        }

        const valDesc = Object.getOwnPropertyDescriptor(AudioParam.prototype, 'value');
        if (valDesc && valDesc.configurable && typeof valDesc.set === 'function') {
          Object.defineProperty(AudioParam.prototype, 'value', {
            configurable: true,
            enumerable: valDesc.enumerable,
            get: valDesc.get,
            set(v) {
              const ctxRef = state.paramCtx.get(this);
              const t = ctxRef ? ctxRef.currentTime : 0;
              recordParamEvent(this, { kind: 'value', time: t, val: Number(v) });
              return valDesc.set.call(this, v);
            }
          });
        }

        const origOscStart = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function (...args) {
          state.totalOscStarts += 1;
          const pInfo = state.paramFreqs.get(this.frequency);
          const freq = pInfo ? pInfo.lastVal : this.frequency.value;
          const when = typeof args[0] === 'number' ? args[0] : (this.context ? this.context.currentTime : 0);
          state.currentNotes.push({
            osc: this,
            ctx: this.context || null,
            freq,
            when,
            type: this.type
          });
          return origOscStart.apply(this, args);
        };

        const origOscStop = OscillatorNode.prototype.stop;
        OscillatorNode.prototype.stop = function (...args) {
          const when = typeof args[0] === 'number' ? args[0] : (this.context ? this.context.currentTime : 0);
          state.oscStops.set(this, when);
          return origOscStop.apply(this, args);
        };
      });

      const trackSignatures = [];
      for (const opt of catalog.options) {
        await page.evaluate((val) => {
          window.__e2eAudio.currentNotes = [];
          const sel = document.getElementById('track-select');
          sel.value = val;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        }, opt.value);

        const beforeStarts = await page.evaluate(() => window.__e2eAudio.totalOscStarts || 0);
        await page.click('#musicBtn');
        await page.waitFor(() => {
          const vis = document.getElementById('musicVisualizer');
          const navBtn = document.getElementById('nav-music-btn');
          const ctx = (window.__e2eAudio?.contexts || [])[0];
          return Boolean(
            vis?.classList.contains('playing') &&
              navBtn?.classList.contains('playing') &&
              ctx &&
              ctx.state === 'running'
          );
        }, 5000);

        await new Promise((r) => setTimeout(r, 200));
        const playDiag = await page.evaluate(() => {
          const st = window.__e2eAudio;
          const notes = st.currentNotes || [];
          const ctx = st.contexts[0] || notes[0]?.ctx || null;
          const dest = ctx ? ctx.destination : null;

          function getGainForWindow(gainNode, winStart, winEnd, now) {
            const entry = st.paramEvents.get(gainNode.gain);
            if (!entry || entry.events.length === 0) {
              return Math.abs(gainNode.gain.value || 0);
            }
            const sorted = [...entry.events].sort((a, b) => a.time - b.time || a.seq - b.seq);
            let activeAtStart = null;
            let maxInWindow = 0;
            for (const ev of sorted) {
              if (ev.time <= winStart) {
                activeAtStart = ev;
              } else if (ev.time <= winEnd) {
                maxInWindow = Math.max(maxInWindow, Math.abs(ev.val || 0));
              }
            }
            if (activeAtStart) {
              const startVal =
                activeAtStart.kind === 'curve' && winStart >= (activeAtStart.endTime ?? activeAtStart.time)
                  ? activeAtStart.endVal
                  : activeAtStart.val;
              maxInWindow = Math.max(maxInWindow, Math.abs(startVal || 0));
            } else if (now < sorted[0].time) {
              maxInWindow = Math.max(maxInWindow, Math.abs(gainNode.gain.value || 0));
            }
            return maxInWindow;
          }

          // Verify scheduled oscillators reach ctx.destination through >= 1 GainNode with multiplicative pathGain > 0.01
          let routedWithGainCount = 0;
          for (const n of notes) {
            const noteCtx = n.ctx || ctx;
            const noteDest = noteCtx ? noteCtx.destination : dest;
            if (!noteDest) continue;
            const now = noteCtx ? noteCtx.currentTime : 0;
            const winStart = Number.isFinite(n.when) ? n.when : now;
            const stopAt = st.oscStops.get(n.osc);
            const winEnd = Number.isFinite(stopAt) && stopAt >= winStart ? stopAt : winStart + 0.5;

            const bestNoGain = new WeakMap();
            const bestWithGain = new WeakMap();
            bestNoGain.set(n.osc, 1);

            const queue = [{ node: n.osc, pathGain: 1, seenGain: false, trail: new Set([n.osc]) }];
            let bestDestGain = 0;
            let steps = 0;
            const MAX_BFS_STEPS = 512;

            while (queue.length > 0 && steps < MAX_BFS_STEPS) {
              steps += 1;
              const { node, pathGain, seenGain, trail } = queue.shift();
              let curGain = pathGain;
              let curSeenGain = seenGain;

              if (typeof GainNode !== 'undefined' && node instanceof GainNode) {
                curGain = pathGain * getGainForWindow(node, winStart, winEnd, now);
                curSeenGain = true;
              }
              if (curGain <= 1e-9) continue;

              if (node === noteDest) {
                if (curSeenGain && curGain > bestDestGain) {
                  bestDestGain = curGain;
                }
                continue;
              }

              const nexts = st.edges.get(node);
              if (!nexts) continue;
              for (const nx of nexts) {
                if (nx !== noteDest && trail.has(nx)) continue;
                const bestMap = curSeenGain ? bestWithGain : bestNoGain;
                const prevBest = bestMap.get(nx) ?? -1;
                if (curGain <= prevBest + 1e-9) continue;
                bestMap.set(nx, curGain);
                const nextTrail = new Set(trail);
                nextTrail.add(nx);
                queue.push({ node: nx, pathGain: curGain, seenGain: curSeenGain, trail: nextTrail });
              }
            }
            if (bestDestGain > 0.01) {
              routedWithGainCount += 1;
            }
          }

          let maxAnalyserByte = 0;
          for (const an of st.analysers || []) {
            const arr = new Uint8Array(an.frequencyBinCount || 32);
            an.getByteFrequencyData(arr);
            for (let i = 0; i < arr.length; i += 1) {
              if (arr[i] > maxAnalyserByte) maxAnalyserByte = arr[i];
            }
          }

          const t0 = notes.length ? Math.min(...notes.map((n) => n.when)) : 0;
          const freqs = [...new Set(notes.map((n) => Math.round(n.freq)).filter((f) => f > 0))].sort((a, b) => a - b);
          const spanMs = notes.length ? Math.round((Math.max(...notes.map((n) => n.when)) - t0) * 1000) : 0;
          const uniqueTypes = [...new Set(notes.map((n) => n.type))].sort();

          const bars = Array.from(document.querySelectorAll('#musicVisualizer .bar'));
          const hasScaleY = bars.some((b) => {
            const tr = b.style.transform || getComputedStyle(b).transform || '';
            return /scaleY\(/i.test(tr) || (tr.startsWith('matrix(') && tr !== 'matrix(1, 0, 0, 1, 0, 0)');
          });

          return {
            oscStarts: st.totalOscStarts || 0,
            trackNoteCount: notes.length,
            audioState: ctx ? ctx.state : 'none',
            routedWithGainCount,
            maxAnalyserByte,
            freqs,
            spanMs,
            uniqueTypes,
            signature: `${freqs.join(',')}|${spanMs}|${uniqueTypes.join(',')}`,
            hasScaleY
          };
        });

        assert.ok(
          playDiag.oscStarts > beforeStarts && playDiag.trackNoteCount >= 4,
          `Track "${opt.value}" (${opt.text}) must schedule WebAudio oscillators (before=${beforeStarts}, after=${playDiag.oscStarts}, notes=${playDiag.trackNoteCount})`
        );
        assert.equal(
          playDiag.audioState,
          'running',
          `Track "${opt.value}" AudioContext must be running, got "${playDiag.audioState}"`
        );
        assert.ok(
          playDiag.routedWithGainCount >= 4,
          `Track "${opt.value}" oscillators must route through non-zero GainNode to AudioContext.destination (routed=${playDiag.routedWithGainCount})`
        );
        assert.ok(playDiag.freqs.length >= 3, `Track "${opt.value}" must schedule multiple distinct pitches`);
        assert.equal(playDiag.hasScaleY, true, `Track "${opt.value}" visualizer bars must animate scaleY`);
        trackSignatures.push(playDiag.signature);

        await page.click('#musicBtn');
        await page.waitFor(() => !document.getElementById('musicVisualizer')?.classList.contains('playing'), 3000);
      }

      assert.equal(
        new Set(trackSignatures).size,
        8,
        `All 8 tracks must schedule distinct oscillator frequency/timing signatures (got ${new Set(trackSignatures).size}/8): ${JSON.stringify(trackSignatures)}`
      );

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'birthday R2 Tier 1 tracks');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });

  test('R2 [Tier 1][Tier 2]: Basic Cake v1..v5 variants produce 5 distinct computed visuals each (tier, base, decor) & Special Christmas vs Tet differ', async () => {
    const srv = await startTestServer({ mode: 'root' });
    const session = await launchChromeSession();
    const hbBase = `${srv.baseUrl}/Happy%20Birthday%20Website/index.html`;

    try {
      const page = await session.newPage({ viewport: 'desktop' });
      await page.goto(hbBase, { timeoutMs: 30_000 });
      await page.waitFor(() => Boolean(window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug), 10_000);

      const variantGroups = ['#basic-tier-variants', '#basic-base-variants', '#basic-decor-variants'];
      for (const groupSel of variantGroups) {
        const count = await page.evaluate((sel) => document.querySelectorAll(`${sel} button`).length, groupSel);
        assert.equal(count, 5, `Expected 5 v1..v5 variant buttons inside ${groupSel}, got ${count}`);
      }

      // Cycle Basic tier v1..v5 -> 5 distinct visual signatures on #celebration-cake
      const tierSigs = [];
      for (const v of ['v1', 'v2', 'v3', 'v4', 'v5']) {
        await page.click(`#basic-tier-variants button[data-variant="${v}"]`);
        await waitForCakeTransitionSettled(page);
        const cfg = await page.evaluate((variant) => {
          const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
          const btn = document.querySelector(`#basic-tier-variants button[data-variant="${variant}"]`);
          return {
            variant: dbg.getCakeConfig()?.variants?.tier,
            activeBtn: Boolean(btn?.classList.contains('active'))
          };
        }, v);
        assert.equal(cfg.variant, v);
        assert.equal(cfg.activeBtn, true, `#basic-tier-variants button[data-variant="${v}"] should be active`);
        tierSigs.push(await captureCakeVisualSignature(page));
      }
      assert.equal(
        new Set(tierSigs).size,
        5,
        `Basic tier variants v1..v5 must produce 5 distinct computed visuals on #celebration-cake (got ${new Set(tierSigs).size})`
      );

      // Cycle Basic base v1..v5 -> 5 distinct visual signatures
      const baseSigs = [];
      for (const v of ['v1', 'v2', 'v3', 'v4', 'v5']) {
        await page.click(`#basic-base-variants button[data-variant="${v}"]`);
        await waitForCakeTransitionSettled(page);
        const cfg = await page.evaluate((variant) => {
          const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
          const btn = document.querySelector(`#basic-base-variants button[data-variant="${variant}"]`);
          return {
            variant: dbg.getCakeConfig()?.variants?.base,
            activeBtn: Boolean(btn?.classList.contains('active'))
          };
        }, v);
        assert.equal(cfg.variant, v);
        assert.equal(cfg.activeBtn, true, `#basic-base-variants button[data-variant="${v}"] should be active`);
        baseSigs.push(await captureCakeVisualSignature(page));
      }
      assert.equal(
        new Set(baseSigs).size,
        5,
        `Basic base variants v1..v5 must produce 5 distinct computed visuals on #celebration-cake (got ${new Set(baseSigs).size})`
      );

      // Cycle Basic decor v1..v5 -> 5 distinct visual signatures
      const decorSigs = [];
      for (const v of ['v1', 'v2', 'v3', 'v4', 'v5']) {
        await page.click(`#basic-decor-variants button[data-variant="${v}"]`);
        await waitForCakeTransitionSettled(page);
        const cfg = await page.evaluate((variant) => {
          const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
          const btn = document.querySelector(`#basic-decor-variants button[data-variant="${variant}"]`);
          return {
            variant: dbg.getCakeConfig()?.variants?.decor,
            activeBtn: Boolean(btn?.classList.contains('active'))
          };
        }, v);
        assert.equal(cfg.variant, v);
        assert.equal(cfg.activeBtn, true, `#basic-decor-variants button[data-variant="${v}"] should be active`);
        decorSigs.push(await captureCakeVisualSignature(page));
      }
      assert.equal(
        new Set(decorSigs).size,
        5,
        `Basic decor variants v1..v5 must produce 5 distinct computed visuals on #celebration-cake (got ${new Set(decorSigs).size})`
      );

      // Non-default Basic combination (triple-tower + matcha-zen + starlight-sprinkles) also keeps v1..v5 distinct
      await page.click('#basic-tier-options button[data-value="triple-tower"]');
      await page.click('#basic-base-options button[data-value="matcha-zen"]');
      await page.click('#basic-decor-options button[data-value="starlight-sprinkles"]');
      const nonDefaultTierSigs = [];
      for (const v of ['v1', 'v2', 'v3', 'v4', 'v5']) {
        await page.click(`#basic-tier-variants button[data-variant="${v}"]`);
        await waitForCakeTransitionSettled(page);
        nonDefaultTierSigs.push(await captureCakeVisualSignature(page));
      }
      assert.equal(
        new Set(nonDefaultTierSigs).size,
        5,
        `Non-default triple-tower tier variants v1..v5 must produce 5 distinct computed visuals (got ${new Set(nonDefaultTierSigs).size})`
      );

      // Special Christmas vs Special Tet produce distinct visual signatures & crest text
      await page.click('#tab-special-christmas');
      await waitForCakeTransitionSettled(page);
      const xmasSig = await captureCakeVisualSignature(page);
      const xmasCfg = await page.evaluate(() => (window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug).getCakeConfig());
      assert.equal(xmasCfg.mode, 'special');
      assert.equal(xmasCfg.specialTheme, 'christmas');

      await page.click('#tab-special-tet');
      await waitForCakeTransitionSettled(page);
      const tetSig = await captureCakeVisualSignature(page);
      const tetCfg = await page.evaluate(() => (window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug).getCakeConfig());
      assert.equal(tetCfg.mode, 'special');
      assert.equal(tetCfg.specialTheme, 'tet');
      assert.notEqual(xmasSig, tetSig, 'Special Christmas and Special Tet cakes must have distinct visual signatures');

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'birthday R2 cake variants');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });

  test('R2 [Tier 2][Tier 3]: lastCardId invalidation on cake/preset edits, /api/cards roundtrip hydrating Basic v3/v4/v5 cake + AI track + Gift voice, and 5-viewport zero overflow', async () => {
    const srv = await startTestServer({ mode: 'root' });
    const session = await launchChromeSession();
    const hbBase = `${srv.baseUrl}/Happy%20Birthday%20Website/index.html`;

    try {
      const page = await session.newPage({ viewport: 'desktop' });
      await page.goto(hbBase, { timeoutMs: 30_000 });
      await page.waitFor(() => Boolean(window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug), 10_000);

      // Customize non-default Basic cake (triple-tower + v3, matcha-zen + v4, starlight-sprinkles + v5) + AI track
      await page.click('#basic-tier-options button[data-value="triple-tower"]');
      await page.click('#basic-tier-variants button[data-variant="v3"]');
      await page.click('#basic-base-options button[data-value="matcha-zen"]');
      await page.click('#basic-base-variants button[data-variant="v4"]');
      await page.click('#basic-decor-options button[data-value="starlight-sprinkles"]');
      await page.click('#basic-decor-variants button[data-variant="v5"]');
      await waitForCakeTransitionSettled(page);

      const senderCakeSig = await captureCakeVisualSignature(page);

      const chosenTrack = await page.evaluate(() => {
        const sel = document.getElementById('track-select');
        const opts = Array.from(sel.options).map((o) => o.value);
        const preferred = opts.find((v) => v === 'ai-starlight-lofi') || opts.find((v) => v.startsWith('ai-')) || opts[opts.length - 1];
        sel.value = preferred;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        return preferred;
      });

      // Open Create Card modal, fill details, save to /api/cards
      await page.click('#open-personalizer-btn');
      await page.waitFor(() => document.getElementById('personalizer-modal').open === true, 3000);
      await page.type('#custom-recipient-name', 'Minh Anh', { clear: true });
      await page.type('#custom-age', '22', { clear: true });
      await page.type('#custom-sender-name', 'Henry', { clear: true });
      await page.type('#custom-wish-message', 'Chuc mung sinh nhat voi banh Matcha 3 tang', { clear: true });

      await page.click('#copy-and-share-btn');
      await page.waitFor(() => {
        const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
        const val = document.getElementById('generated-share-link').value || '';
        return Boolean(dbg?.getCardState()?.lastCardId) && /\?card=[a-zA-Z0-9_-]{8,}/.test(val);
      }, 5000);

      const saved1 = await page.evaluate(() => {
        const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
        return {
          url: document.getElementById('generated-share-link').value,
          lastCardId: dbg.getCardState().lastCardId
        };
      });
      assert.ok(saved1.lastCardId, 'Expected lastCardId after saving card');
      assert.match(saved1.url, /\?card=/);

      // Boundary 1: clicking a preset wish pill (.preset-pill) clears lastCardId and ?card= immediately
      if (!(await page.evaluate(() => document.getElementById('personalizer-modal').open))) {
        await page.click('#open-personalizer-btn');
        await page.waitFor(() => document.getElementById('personalizer-modal').open === true, 3000);
      }
      await page.click('.preset-pill');
      const afterPreset = await page.evaluate(() => {
        const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
        return {
          lastCardId: dbg.getCardState().lastCardId,
          shareUrl: document.getElementById('generated-share-link').value || ''
        };
      });
      assert.equal(afterPreset.lastCardId, null, 'Clicking .preset-pill must immediately set lastCardId = null');
      assert.equal(/\?card=/.test(afterPreset.shareUrl), false, 'Clicking .preset-pill must clear ?card= from #generated-share-link');

      // Re-save, then close modal & edit a cake variant -> clears lastCardId and ?card= immediately
      await page.click('#copy-and-share-btn');
      await page.waitFor(() => {
        const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
        const val = document.getElementById('generated-share-link').value || '';
        return Boolean(dbg?.getCardState()?.lastCardId) && /\?card=[a-zA-Z0-9_-]{8,}/.test(val);
      }, 5000);
      if (await page.evaluate(() => document.getElementById('personalizer-modal').open)) {
        await page.click('#close-modal-btn');
        await page.waitFor(() => document.getElementById('personalizer-modal').open === false, 3000);
      }

      await page.click('#basic-base-variants button[data-variant="v2"]');
      const afterCakeEdit = await page.evaluate(() => {
        const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
        return {
          lastCardId: dbg.getCardState().lastCardId,
          shareUrl: document.getElementById('generated-share-link').value || ''
        };
      });
      assert.equal(afterCakeEdit.lastCardId, null, 'Editing any cake variant must immediately set lastCardId = null');
      assert.equal(/\?card=/.test(afterCakeEdit.shareUrl), false, 'Editing cake option must clear ?card= from #generated-share-link');

      // Restore v4 and save final card
      await page.click('#basic-base-variants button[data-variant="v4"]');
      await page.click('#open-personalizer-btn');
      await page.waitFor(() => document.getElementById('personalizer-modal').open === true, 3000);
      await page.click('#copy-and-share-btn');
      await page.waitFor(() => /\?card=[a-zA-Z0-9_-]{8,}/.test(document.getElementById('generated-share-link').value || ''), 5000);
      const finalCardUrl = await page.evaluate(() => document.getElementById('generated-share-link').value);

      // Navigate as receiver to ?card=<id> URL in fresh page
      const receiverPage = await session.newPage({ viewport: 'desktop' });
      await receiverPage.goto(finalCardUrl);
      await receiverPage.waitFor(() => {
        const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
        const overlay = document.getElementById('receiver-arrival-overlay');
        return Boolean(dbg && overlay && !overlay.hidden);
      }, 6000);

      const arrival = await receiverPage.evaluate(() => ({
        fromText: document.getElementById('receiver-overlay-from').textContent,
        cakeHidden: document.getElementById('receiver-overlay-cake').hidden,
        cakeBadgeText: document.getElementById('receiver-overlay-cake').textContent
      }));
      assert.match(arrival.fromText, /Henry/);
      assert.match(arrival.fromText, /Minh Anh/);
      assert.equal(arrival.cakeHidden, false);
      assert.ok(arrival.cakeBadgeText.trim().length > 5);

      await receiverPage.click('#open-received-card-btn');
      await receiverPage.waitFor(() => document.getElementById('receiver-arrival-overlay').hidden === true, 3000);
      await waitForCakeTransitionSettled(receiverPage, 160);

      const hydrated = await receiverPage.evaluate(() => {
        const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
        return {
          sfxHistory: dbg.getSfxHistory(),
          voice: dbg.getLastVoiceUtterance(),
          trackVal: document.getElementById('track-select').value,
          cakeCfg: dbg.getCakeConfig(),
          recipientShown: document.getElementById('recipient-name-display').textContent
        };
      });
      const receiverCakeSig = await captureCakeVisualSignature(receiverPage);

      assert.equal(hydrated.sfxHistory.includes('card_open'), true);
      assert.ok(hydrated.voice && hydrated.voice.text.includes('Minh Anh'));
      assert.equal(hydrated.trackVal, chosenTrack);
      assert.equal(hydrated.cakeCfg.mode, 'basic');
      assert.equal(hydrated.cakeCfg.tier, 'triple-tower');
      assert.equal(hydrated.cakeCfg.base, 'matcha-zen');
      assert.equal(hydrated.cakeCfg.decor, 'starlight-sprinkles');
      assert.deepEqual(hydrated.cakeCfg.variants, { tier: 'v3', base: 'v4', decor: 'v5' });
      assert.equal(receiverCakeSig, senderCakeSig, 'Receiver #celebration-cake visual signature must match sender customized cake');
      assert.match(hydrated.recipientShown, /Minh Anh/);

      // Gift Box + Japanese voice check
      await receiverPage.click('#gift-box');
      await receiverPage.waitFor(() => {
        const card = document.getElementById('gift-revealed-card');
        return card && getComputedStyle(card).display !== 'none';
      }, 3000);
      await receiverPage.evaluate(() => {
        const vs = document.getElementById('gift-voice-lang');
        vs.value = 'ja-JP';
        vs.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await receiverPage.click('#replay-gift-voice-btn');
      const voiceJa = await receiverPage.evaluate(() => (window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug).getLastVoiceUtterance());
      assert.equal(voiceJa.lang, 'ja-JP');
      assert.match(voiceJa.text, /お誕生日おめでとう/);

      // 5-viewport zero horizontal overflow check (including phoneCompact 375x667)
      for (const vp of VIEWPORT_KEYS) {
        await receiverPage.setViewport(vp);
        await new Promise((r) => setTimeout(r, 150));
        await assertNoHorizontalOverflow(receiverPage, `birthday ${vp}`);
      }
      assertNoUnexpectedErrors(receiverPage, { sameOriginOnly: true }, 'birthday R2 receiver');
      await receiverPage.close();

      // Special Tet /api/cards roundtrip hydration + includeCake: false roundtrip hydration
      if (await page.evaluate(() => document.getElementById('personalizer-modal').open)) {
        await page.click('#close-modal-btn');
        await page.waitFor(() => document.getElementById('personalizer-modal').open === false, 3000);
      }
      await page.click('#tab-special-tet');
      await waitForCakeTransitionSettled(page);
      const senderTetSig = await captureCakeVisualSignature(page);
      await page.click('#open-personalizer-btn');
      await page.waitFor(() => document.getElementById('personalizer-modal').open === true, 3000);
      await page.click('#copy-and-share-btn');
      await page.waitFor(() => /\?card=[a-zA-Z0-9_-]{8,}/.test(document.getElementById('generated-share-link').value || ''), 5000);
      const tetCardUrl = await page.evaluate(() => document.getElementById('generated-share-link').value);

      const tetReceiver = await session.newPage({ viewport: 'desktop' });
      await tetReceiver.goto(tetCardUrl, { timeoutMs: 30_000 });
      await tetReceiver.waitFor(() => {
        const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
        const overlay = document.getElementById('receiver-arrival-overlay');
        return Boolean(dbg && overlay && !overlay.hidden);
      }, 6000);
      assert.equal(await tetReceiver.evaluate(() => document.getElementById('receiver-overlay-cake').hidden), false);
      await tetReceiver.click('#open-received-card-btn');
      await tetReceiver.waitFor(() => document.getElementById('receiver-arrival-overlay').hidden === true, 3000);
      await waitForCakeTransitionSettled(tetReceiver, 160);
      const tetHydrated = await tetReceiver.evaluate(() => (window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug).getCakeConfig());
      assert.equal(tetHydrated.mode, 'special');
      assert.equal(tetHydrated.specialTheme, 'tet');
      assert.equal(await captureCakeVisualSignature(tetReceiver), senderTetSig, 'Special Tet /api/cards must hydrate matching cake visuals');
      assertNoUnexpectedErrors(tetReceiver, { sameOriginOnly: true }, 'birthday R2 tet receiver');
      await tetReceiver.close();

      // Detached cake (includeCake: false) invalidates lastCardId and hydrates receiver with hidden cake badge
      await page.click('#include-cake-toggle');
      const afterDetach = await page.evaluate(() => (window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug).getCardState());
      assert.equal(afterDetach.lastCardId, null, 'Unchecking #include-cake-toggle must clear lastCardId');
      assert.equal(afterDetach.includeCake, false);
      await page.click('#copy-and-share-btn');
      await page.waitFor(() => /\?card=[a-zA-Z0-9_-]{8,}/.test(document.getElementById('generated-share-link').value || ''), 5000);
      const detachedUrl = await page.evaluate(() => document.getElementById('generated-share-link').value);

      const detachedReceiver = await session.newPage({ viewport: 'desktop' });
      await detachedReceiver.goto(detachedUrl, { timeoutMs: 30_000 });
      await detachedReceiver.waitFor(() => {
        const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
        const overlay = document.getElementById('receiver-arrival-overlay');
        return Boolean(dbg && overlay && !overlay.hidden);
      }, 6000);
      assert.equal(await detachedReceiver.evaluate(() => document.getElementById('receiver-overlay-cake').hidden), true);
      await detachedReceiver.click('#open-received-card-btn');
      await detachedReceiver.waitFor(() => document.getElementById('receiver-arrival-overlay').hidden === true, 3000);
      const detachedState = await detachedReceiver.evaluate(() => (window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug).getCardState());
      assert.equal(detachedState.includeCake, false, 'Receiver hydrated from includeCake:false card must preserve includeCake=false');

      assertNoUnexpectedErrors(page, { sameOriginOnly: true }, 'birthday R2 sender');
      assertNoUnexpectedErrors(detachedReceiver, { sameOriginOnly: true }, 'birthday R2 detached receiver');
      await detachedReceiver.close();
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });

  test('R2 [Tier 4]: Standalone ?cake= fallback URL hydrates exact customized Basic cake + v3/v4/v5 variants for recipient', async () => {
    const srv = await startTestServer({ mode: 'happy-birthday' });
    const session = await launchChromeSession();

    try {
      const senderPage = await session.newPage({ viewport: 'desktop' });
      await senderPage.goto(`${srv.baseUrl}/index.html`);
      await senderPage.waitFor(() => Boolean(window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug), 6000);

      await senderPage.click('#basic-tier-options button[data-value="triple-tower"]');
      await senderPage.click('#basic-tier-variants button[data-variant="v3"]');
      await senderPage.click('#basic-base-options button[data-value="matcha-zen"]');
      await senderPage.click('#basic-base-variants button[data-variant="v4"]');
      await senderPage.click('#basic-decor-options button[data-value="starlight-sprinkles"]');
      await senderPage.click('#basic-decor-variants button[data-variant="v5"]');
      await waitForCakeTransitionSettled(senderPage);

      const senderCakeSig = await captureCakeVisualSignature(senderPage);

      await senderPage.click('#open-personalizer-btn');
      await senderPage.waitFor(() => document.getElementById('personalizer-modal').open === true, 3000);
      await senderPage.type('#custom-recipient-name', 'Linh', { clear: true });
      await senderPage.type('#custom-age', '25', { clear: true });
      await senderPage.type('#custom-sender-name', 'Henry', { clear: true });
      await senderPage.type('#custom-wish-message', 'Happy Fallback Cake Birthday!', { clear: true });

      await senderPage.click('#copy-and-share-btn');
      await senderPage.waitFor(() => {
        const val = document.getElementById('generated-share-link').value || '';
        return /[?&]cake=/.test(val);
      }, 5000);

      const fallbackUrl = await senderPage.evaluate(() => document.getElementById('generated-share-link').value);
      assert.match(fallbackUrl, /[?&]cake=/, `Standalone mode must emit ?cake= fallback URL, got ${fallbackUrl}`);

      const receiverPage = await session.newPage({ viewport: 'phoneCompact' });
      await receiverPage.goto(fallbackUrl);
      await receiverPage.waitFor(() => {
        const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
        const overlay = document.getElementById('receiver-arrival-overlay');
        return Boolean(dbg && overlay && !overlay.hidden);
      }, 6000);

      assert.equal(await receiverPage.evaluate(() => document.getElementById('receiver-overlay-cake').hidden), false);
      await receiverPage.click('#open-received-card-btn');
      await receiverPage.waitFor(() => document.getElementById('receiver-arrival-overlay').hidden === true, 3000);
      await waitForCakeTransitionSettled(receiverPage, 160);

      const restored = await receiverPage.evaluate(() => {
        const dbg = window.__AUG_BIRTHDAY_DEBUG__ || window.__birthdayDebug;
        return {
          cakeCfg: dbg.getCakeConfig(),
          recipientShown: document.getElementById('recipient-name-display').textContent
        };
      });

      assert.equal(restored.cakeCfg.mode, 'basic');
      assert.equal(restored.cakeCfg.tier, 'triple-tower');
      assert.equal(restored.cakeCfg.base, 'matcha-zen');
      assert.equal(restored.cakeCfg.decor, 'starlight-sprinkles');
      assert.deepEqual(restored.cakeCfg.variants, { tier: 'v3', base: 'v4', decor: 'v5' });
      assert.match(restored.recipientShown, /Linh/);

      await assertNoHorizontalOverflow(receiverPage, 'birthday fallback phoneCompact');
      await receiverPage.setViewport('desktop');
      await new Promise((r) => setTimeout(r, 120));
      const receiverCakeSig = await captureCakeVisualSignature(receiverPage);
      assert.equal(receiverCakeSig, senderCakeSig, 'Fallback ?cake= link must hydrate identical cake visuals');
      assertZeroConsoleErrors(senderPage, 'birthday fallback sender console');
      assertNoUnexpectedErrors(receiverPage, { sameOriginOnly: true }, 'birthday fallback receiver');
    } finally {
      await Promise.all([session.close(), srv.close()]);
    }
  });
});
