# ClockTime33 — Day Night Cycle Dashboard (v4.4)

> An aesthetic, 100% static 60–120FPS ambient dashboard featuring dynamic 7-phase day/night sky cycles, seamless layered alpine mountain vistas, seasonal meadow/snowfield scenery (`js/landscape.js`), a tranquil left-side waterfall gorge, smooth motion-driven firefly background illumination, realistic Canvas shooting stars, Pomodoro timer, Lofi Radio visualizer, To-Do drawer, and EN/VI/TH localization.

[![Netlify Deploy](https://img.shields.io/badge/Hosted_on-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://clock-time-1305.netlify.app/)
[![Museum Hub](https://img.shields.io/badge/AULVEX_Museum-Exhibit_01-CFA76E?style=for-the-badge)](https://museum-frontend-1305.netlify.app/Day%20Night%20Website/index.html)
[![Design System](https://img.shields.io/badge/Spec-DESIGN__SYSTEM.md-2B5B84?style=for-the-badge)](./DESIGN_SYSTEM.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](../LICENSE)

---

## Live Production URLs
- **Standalone ClockTime33:** https://clock-time-1305.netlify.app/
- **AULVEX Museum Exhibit 01:** https://museum-frontend-1305.netlify.app/Day%20Night%20Website/index.html

---

## Key Features (v4.4)

- **7-Phase Dynamic Sky & Photorealistic Celestial Bodies:**
  - Smooth real-time sky interpolation across `Dawn -> Day -> Noon -> Afternoon -> Dusk -> Night -> Late Night` + `Auto` mode & `Cycle 7 Phases`.
  - Multi-stop radial Sun glow with SVG turbulence granulation and realistic SVG Moon with lunar maria, terminator shading, and crater rims.
- **Seamless Alpine Mountains & Realistic Landscape (`js/landscape.js`):**
  - 5-layer alpine mountain silhouettes with 3-stop atmospheric gradients, sunlit `.ridge-lit` / shaded `.ridge-shadow` slopes, snow caps, and double-feathered `.horizon-glow` & `.valley-mist` (`0%` and `100%` transparent edges + `#starsCanvas` vertical fade mask) for zero mid-mountain seams.
  - **Seasonal Field Transformation:** Lush green meadows (`Spring`, `Summer`, `Autumn`) and sculpted wind-swept snowfields with holly/winterberry tufts (`Winter`).
  - **Tranquil Left-Side Waterfall Gorge & Flora:** Multi-tier terraced basalt gorge anchored near bottom-left (`1:1` CSS-to-backing resolution via `getBoundingClientRect()`), sparse slow-flowing filaments/ripples, pine/deciduous trees, and 5 botanical wildflower species.
  - **Smooth Firefly Terrain Lighting & Canvas Meteors:** Offscreen-cached fireflies cast warm motion-driven illumination across mountain slopes and meadows without blocky mosaic artifacts (`smoothLighting: true`), while Canvas meteors (`spawnMeteor`) render curved multi-layer plasma trails, terminal flares, and ablation sparks.
- **Translucent Glass HUD & Companion Widgets:**
  - Segmented glass top menus (`.menu-compartment` separated by `.menu-sep` hairlines), Focus Mode (hides `.hud-top-left` cleanly), Poetry Ribbon (`18` poems in `POEMS_50`), To-Do drawer (`#todoPanel`), Settings drawer (`#settingsDrawer`), and `Alt+F/T/S/M/P/L` shortcuts.
  - GPU `translate3d` draggable **Pomodoro Timer** (`05:00` default, presets, steppers with centered SVGs, session badge) and **LOFI Radio** (`IDLE`/`MP3`/`SYNTH` status, 7 local MP3 tracks + WebAudio synth fallback, 18-bar visualizer).
- **High-DPI PC & Mobile Portrait / Landscape Synchronization:**
  - Desktop shared-stage HUD grid (`@media (min-width: 960px) and (min-height: 541px)`) keeps `#clockPanel` safely centered without covering `#topPoemBar` on `125%–175%` scaled PC displays.
  - Tested across `320×568`, `375×667`, `390×844` (portrait), `568×320`, `667×375`, `844×390` (mobile landscape), tablets, and High-DPI desktops (`1024×580`–`1440×900`), reinforced by `ResponsiveLayoutGuard` (`document.fonts.ready` + `visualViewport` resize listeners).
- **Offline PWA Support:** Cached via `sw.js` (`clocktime33-offline-v4.4`) and multilingual UI (**EN**, **VI**, **TH**).

---

## Architecture & Design Rules

- [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) — CSS tokens, Figma MCP integration rules, compositor `backdrop-filter` guidelines, and icon-axis alignment standards.
- Static deployment configured in [`netlify.toml`](./netlify.toml) (`publish = "."`, explicit `ignore = 'git diff --quiet "$CACHED_COMMIT_REF" "$COMMIT_REF" -- .'` for spaced directory monorepo CI, strict CSP, and `X-Frame-Options = "SAMEORIGIN"` for Museum iframe embedding).

---

## Testing & Verification

Run from the repository root (`Daily_Websites/`):

```bash
# Backend security, Netlify TOML & Service Worker checks (26 tests)
npm run test:backend

# Day Night E2E suite: F5-F10, R3-R6 (6 tests)
node --test tests/e2e/suites/part2-day-night.test.mjs

# Cross-site FPS, JS heap & 5-viewport responsive check (2 tests)
node --test tests/e2e/suites/part5-perf-responsive.test.mjs
```
