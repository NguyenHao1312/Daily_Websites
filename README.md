<p align="center">
  <img src="./assets/brand/aulvex-mark.svg" alt="AULVEX Brand Emblem — Athenia · Ultima · Vex" width="148" />
</p>

<h1 align="center">AULVEX — Frontend Art &amp; Kinetic Museum</h1>

> **AULVEX** (**A**thenia · **Ul**tima · **Vex** — *AI & Kinetic Technology*) is a curated architectural showcase uniting **Frontend Art & Kinetic Museum (v5.3)**, **ClockTime33 Day Night Cycle (v4.4)**, **Birthday Magic Celebration (v4.3)**, and **2048 Premium Live** under unified design tokens, compositor-first 60–120FPS motion, hardened Netlify Functions + `@netlify/blobs`, and responsive High-DPI PC, Phone Portrait & Phone Landscape adaptation.

<p align="center">
  <a href="https://museum-frontend-1305.netlify.app/"><img src="https://img.shields.io/badge/AULVEX_Museum-v5.3_Live-CFA76E?style=for-the-badge" alt="AULVEX Museum v5.3" /></a>
  <a href="https://clock-time-1305.netlify.app/"><img src="https://img.shields.io/badge/ClockTime33-v4.4_Live-2B5B84?style=for-the-badge" alt="ClockTime33 v4.4" /></a>
  <a href="https://birthday-magic-1305.netlify.app/"><img src="https://img.shields.io/badge/Birthday_Magic-v4.3_Live-B84A6F?style=for-the-badge" alt="Birthday Magic v4.3" /></a>
  <a href="./netlify.toml"><img src="https://img.shields.io/badge/Deployed_with-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white" alt="Netlify" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-A88948?style=for-the-badge" alt="MIT License" /></a>
  <a href="https://github.com/NguyenHao1312"><img src="https://img.shields.io/badge/Creator-Henry_@NguyenHao1312-181717?style=for-the-badge&logo=github&logoColor=white" alt="Creator" /></a>
</p>

---

## Creator & AULVEX Triad Identity

Created and maintained by **Henry** ([`@NguyenHao1312`](https://github.com/NguyenHao1312)) under the **AULVEX** brand (**A**thenia · **Ul**tima · **Vex**) — featuring the precision interlocked `A/V` vector kit ([`aulvex-mark.svg`](./assets/brand/aulvex-mark.svg) & [`aulvex-wordmark.svg`](./assets/brand/aulvex-wordmark.svg)):

| Pillar | Concept | Core Meaning | Architectural Expression |
|---|---|---|---|
| **A** | **Athenia** | Compassion & Clarity (*Lòng nhân hậu & sự minh triết*) | Titanium champagne-gold framing (`#F6E8CC` / `#CFA76E`), accessible contrast, and inclusive WCAG controls. |
| **U** | **Ultima** | Breakthrough & Growth (*Sự đột phá & phát triển*) | Ascending prism geometry, 60–120FPS compositor motion, `dt`-normalized canvas physics, and multi-device Scale Frames. |
| **V** | **Vex** | Vector, Vertex & Precision (*Độ chuẩn xác kiến trúc & AI*) | Aerospace platinum blades (`#F3F6FB` / `#B6C0D2`) converging at the central diamond vertex, strict CSP/COOP/CORP headers, and tamper lockdown (`security-guard.js`). |

**Philosophy:** *Simple — Framed — Intelligent*

---

## System Architecture & Cross-Site Topology

Every exhibit operates independently as a deployable static site while connecting seamlessly back to the Museum Hub through shared motion state (`daily_websites_museum_motion_v4`), cross-iframe `postMessage` synchronization (`AUG_MOTION_SYNC`), and deep-linked mode URLs:

```mermaid
flowchart LR
  Hub["Museum Hub (index.html v5.2)"] -->|"Scale Frame Vitrine + AUG_MOTION_SYNC"| DN["Day Night Cycle (ClockTime33 v4.4)"]
  Hub -->|"Scale Frame Vitrine + AUG_MOTION_SYNC"| HB["Happy Birthday (Birthday Magic v4.0)"]
  Hub -->|"Nav + Gallery Link"| G2048["2048 Premium Live (game-2048.html)"]
  Hub -->|"Nav + Footer Link"| Cred["Creator & AUG Credits (credits.html)"]
  DN -->|"Deep Links (?theme=&focus=&lang=) / Museum Return"| Hub
  HB -->|"Museum Return (?guest, ?lang)"| Hub
  Cred -->|"Clickable Colophon + Live URLs"| DN
  Cred -->|"Clickable Colophon + Live URLs"| HB
  G2048 -->|"POST/GET /api/records"| Fn["Netlify Function (records.mjs + @netlify/blobs)"]
  HB -->|"POST/GET /api/cards (+ cakeConfig)"| FnCards["Netlify Function (cards.mjs + @netlify/blobs)"]
```

---

## Exhibits & Live Entry Matrix

| # | Exhibit / Wing | Local Entry | Production URL | Core Capabilities | Edition |
|---|---|---|---|---|---|
| 00 | [Frontend Art & Kinetic Museum](./index.html) | [`./index.html`](./index.html) | [museum-frontend-1305.netlify.app](https://museum-frontend-1305.netlify.app/) | `?` Mystery Diorama cards, Live Preview Vitrines (`Desktop`/`Tablet`/`Phone`), `.museum-nav` (`2048 Live`, live `Time`, `Tutorial`), 5-step cross-page Tutorial (interaction lock, `E`/Click/Phone tap anywhere, `Skip`) | Live (v5.2) |
| 01 | [Day Night Cycle — ClockTime33](./Day%20Night%20Website/index.html) | [`./Day%20Night%20Website/index.html`](./Day%20Night%20Website/index.html) | [clock-time-1305.netlify.app](https://clock-time-1305.netlify.app/) | Translucent saturated glass HUD & segmented menus (`.menu-sep`), 7-phase Sun/Moon cycle, seamless 3-stop alpine mountains + `js/landscape.js` (Spring/Summer/Autumn meadow vs Winter snowfield, 5 wildflower species, serene left waterfall, smooth motion-driven firefly terrain illumination), realistic Canvas meteors, draggable Pomodoro (`05:00`) + LOFI FFT visualizer, High-DPI PC & Phone Portrait/Landscape sync (`ResponsiveLayoutGuard`) | Live (v4.4) |
| 02 | [Happy Birthday — Birthday Magic](./Happy%20Birthday%20Website/index.html) | [`./Happy%20Birthday%20Website/index.html`](./Happy%20Birthday%20Website/index.html) | [birthday-magic-1305.netlify.app](https://birthday-magic-1305.netlify.app/) | 5 AI Music prompts & 5 playable WebAudio tracks, multilingual Gift Opening Voice (`speechSynthesis` + captions), Dual Cake Designer (Basic 75 options + Special Christmas 15 & Tet 15), `/api/cards` card+cake sync & Receiver Arrival Overlay/SFX, 6 languages | Live (v4.3) |
| 03 | [2048 Premium Live](./game-2048.html) | [`./game-2048.html`](./game-2048.html) | [museum-frontend-1305.netlify.app/game-2048.html](https://museum-frontend-1305.netlify.app/game-2048.html) | 4×4 matrix with 4 themes, Undo stack, WebAudio SFX, hardened `/api/records` + `@netlify/blobs` leaderboard sync | Live (v3.2) |
| 04 | [Creator & AULVEX Credits](./credits.html) | [`./credits.html`](./credits.html) | [museum-frontend-1305.netlify.app/credits.html](https://museum-frontend-1305.netlify.app/credits.html) | AULVEX emblem breakdown, author identity (`Henry` / `@NguyenHao1312`), triad principles, live Time/Tutorial nav, Colophon links | Live (v5.3) |

---

## Architectural & Performance Engineering Highlights

### Frontend Art & Kinetic Museum (v5.0)
- **Scale Frame Live Preview Vitrines:** Each pedestal toggles a sandboxed same-origin `<iframe>` with an interactive viewport switcher (`Desktop 1440×900`, `Tablet 820×1024`, `Phone 390×844`) dynamically scaled via `ResizeObserver` and cleaned up cleanly on re-render.
- **Direct Mode Dossier & Synced Navigation:** Shared `.museum-nav` and `.footer-links` across `index.html`, `game-2048.html`, and `credits.html`; exhibition Dossier `<dialog>` launches direct deep links (`?theme=auto`, `?focus=1`, `?theme=dusk`, etc.).
- **Motion Pause & True `rAF` Sleep:** Top-bar Pause Motion propagates `AUG_MOTION_SYNC` via `postMessage` into active iframes and persists under `daily_websites_museum_motion_v4`; canvas telemetry sleeps when `document.hidden === true` and reports live `${fps} FPS · ${avgMs}ms`.
- **Hardened Static Security & Offline Cache:** [`netlify.toml`](./netlify.toml) enforces CSP, COOP/CORP, HSTS, and Netlify Function rate limits; [`security-guard.js`](./security-guard.js) locks down tampered DOM/inline handlers; [`sw.js`](./sw.js) uses cache `daily-websites-museum-v5.3` and precaches `./assets/brand/aulvex-mark.svg`.

### Day Night Cycle — ClockTime33 (v4.4)
- **3-Tier `.hud-frame` & High-DPI Shared Stage:** Unified editorial typography (`Newsreader`, `Be Vietnam Pro`, `JetBrains Mono`), translucent saturated glass surfaces, segmented `.menu-compartment` groups separated by `.menu-sep` hairlines, compact `DESIGN_SYSTEM.md` tokens, top bar (`#exhibitionHubLink` + `.hud-top-left` hidden cleanly in Focus Mode, weather plate, `#fpsStatusPill`, `#motionToggleBtn`, Focus/To-Do/Settings), poetry ribbon (`#topPoemBar`), central clock (`12H`/`24H`), and shared-stage bottom widget dock (`>= 960px` stops `#clockPanel` from overlapping `#topPoemBar` on `125%–175%` scaled PC displays), backed by runtime `ResponsiveLayoutGuard` (`data-density="ultra-compact"` fallback, `document.fonts.ready` + `visualViewport` resize listeners).
- **Seamless Alpine Landscape & 60–120FPS Canvas Engine (`js/landscape.js` + `script.js`):** Replaced hard sky/mountain seams with double-feathered `.horizon-glow` / `.valley-mist` (`0%` & `100%` transparent fades), `#starsCanvas` vertical mask, 3-stop alpine gradients locked at `180ms–220ms linear`, Winter alpenglow tinting, and portrait SVG expansion (`width: 164%`). `js/landscape.js` renders seasonal green meadows (Spring/Summer/Autumn) vs sculpted snowdrifts (Winter), 5 botanical wildflower species, conifer/deciduous trees, a tranquil multi-tier left waterfall, and smooth motion-driven nighttime firefly terrain illumination—paired with realistic offscreen-cached Canvas shooting stars/meteors (`spawnMeteor`), delta-time physics, 1Hz DOM clock updates, and true `rAF` sleep.
- **Complete Interactive Companion Suite:** Pointer Events + `translate3d` draggable Pomodoro (`daynight_pomodoro_v2`) and Lofi Radio (`daynight_lofi_v2`, with centered inline SVGs on `.pomo-step-btn`/`.task-delete-btn` and double-click dock reset), To-Do drawer synced with `#todoCountBadge`, Settings drawer, Escape-dismissible overlays, deep links (`?theme=&focus=&lang=`), inline SVG favicon, and SW `clocktime33-offline-v4.4`.

### Happy Birthday — Birthday Magic (v4.0)
- **Minimal-Icon Architectural Framing:** Warm obsidian canvas paired with champagne gold (`#d4a85e`) and festive rose (`#df5d86`), geometric section indices (`01`–`06`), CSS-sculpted candle flames & gift ribbon bow, and SVG/text UI controls without emoji clutter.
- **Accessible Motion & Native `<dialog>`:** Replaced legacy `animation-duration: 0.01ms !important` hacks with opt-in `@media (prefers-reduced-motion: no-preference)` plus `#motion-toggle-btn` (WCAG 2.2.2); upgraded Personalizer to `<dialog id="personalizer-modal" closedby="any">` with `overscroll-behavior: contain` on `:modal` and `::backdrop`.
- **100% Offline Photo Booth PNG & Interactive Flow:** Generates crisp Canvas artwork (`data:image/png;base64,...`) locally by default to guarantee taint-free PNG exports, supports Pointer-draggable removable vector stamps, XSS-safe Guestbook posts with like toggles (`birthday_liked_wishes_v2`) and user post deletion, localized `#polaroid-date-display`, 6-language i18n, inline SVG favicon, and SW `birthday-magic-offline-v4.0`.

### 2048 Premium Live (v3.1)
- Responsive mobile grid repaired (`grid-template-columns: minmax(0, 1fr)` + `min-width: 0`) so small phone screens remain crisp with zero horizontal overflow while preserving 4 themes, Undo history, WebAudio SFX, and Netlify Blobs leaderboard sync via [`netlify/functions/records.mjs`](./netlify/functions/records.mjs).

---

## Multi-Viewport Scale Frame & Automated QA Matrix

All layouts enforce `100dvh`, `container-type: inline-size` where appropriate, `viewport-fit=cover` safe-area padding, and `44×44px` minimum touch targets under `@media (pointer: coarse)`, adapting cleanly across Phone Portrait & Phone Landscape. Verified via backend unit/security tests + Headless Chrome CDP E2E suites:

| Scale Frame | Dimensions | Input Profile | Verified Status |
|---|---|---|---|
| **Phone Compact / Portrait** | `375 × 667`, `390 × 844` (down to `320 × 568`) | Mobile (`touch: true`, DPR `2–3`) | All pages pass (`scrollWidth <= innerWidth`, centered SVGs `<= 1.6px`, 1:1 canvas scale, 0 errors) |
| **Phone Landscape** | `667 × 375`, `844 × 390` (down to `568 × 320`) | Mobile Landscape (`touch: true`, DPR `2–3`) | All pages pass (`scrollWidth <= innerWidth`, unclipped compact widgets, 0 errors) |
| **Tablet** | `820 × 1180` (`768 × 1024`) | Tablet (`touch: true`, DPR `2`) | All pages pass (`scrollWidth <= innerWidth`, 0 errors) |
| **High-DPI Scaled PC & Desktop** | `1024 × 580`, `1280 × 580`, `1366 × 620`, `1440 × 900` | Pointer Desktop (`1.0×–1.75×` DPR) + E2E Suites | Zero Poetry overlap, bounded JS heap, min FPS >= 15 on SwiftShader, all backend/E2E suites pass |

### Automated Verification Commands

```bash
# Backend security, Blobs CRUD, TOML & Service Worker regression tests (26 tests)
npm run test:backend

# Chrome CDP harness self-test (6 tests)
node tests/e2e/run-e2e.mjs --self-test

# Full E2E suites (Day Night v4.4, Happy Birthday v4.3, Museum v5.2, Perf & 5-Viewport + Scaled-PC Responsive)
node tests/e2e/run-e2e.mjs
```

---

## Repository Structure

```text
Daily_Websites/
├── index.html                    # Museum Hub v5.0 entry
├── exhibition.css                # Architectural palette tokens, 2048 & Scale Frame CSS
├── exhibition.js                 # Exhibit catalog, ResizeObserver vitrines, Motion Sync & Telemetry
├── game-2048.html / .js          # 2048 Premium Live pavilion
├── credits.html                  # Creator & AUG Triad Colophon
├── security-guard.js             # Client DOM/CSP tamper lockdown shield
├── manifest.json / sw.js         # Museum PWA manifest & SW (v5.3)
├── netlify.toml                  # Root headers, CSP & /api/records redirect
├── package.json                  # aulvex-kinetic-museum & @netlify/blobs
├── assets/brand/
│   ├── aulvex-mark.svg           # Official AULVEX Titanium Champagne SVG emblem
│   └── aulvex-wordmark.svg       # Horizontal AULVEX AI · Kinetic Technology banner
├── netlify/functions/records.mjs # Cross-user 2048 leaderboard serverless endpoint
├── Day Night Website/
│   ├── index.html                # 3-tier HUD & alpine massif SVGs — ClockTime33 v4.4
│   ├── style.css                 # Day/Dusk/Night tokens, shared-stage PC grid & mobile frames
│   ├── css/widgets.css           # Segmented menus, Poetry, Pomodoro, Lofi, drawers
│   ├── DESIGN_SYSTEM.md          # Token & Figma MCP design system rules
│   ├── script.js                 # dt physics, meteors, fireflies, 1Hz clock, LayoutGuard
│   ├── js/                       # draggable.js, focus.js, landscape.js, lofi.js, pomodoro.js, quote.js, todo.js
│   ├── assets/music/             # 7 Lofi MP3 ambient tracks
│   ├── manifest.json / sw.js     # Standalone PWA & SW (clocktime33-offline-v4.4)
│   └── netlify.toml              # Standalone headers, explicit build ignore & SAMEORIGIN
├── Happy Birthday Website/
│   ├── index.html                # Minimal-icon cake, gift box, studio, native <dialog>
│   ├── style.css                 # Obsidian-gold-rose design system & responsive frames
│   ├── script.js                 # dt fireworks, offline Photo Booth PNG, Guestbook, 6-lang i18n
│   ├── manifest.json / sw.js     # Standalone PWA & SW (v4.0)
│   └── netlify.toml              # Standalone headers + X-Frame-Options = "SAMEORIGIN"
├── SKILL_CUSTOM_1305.md          # Active AI engineering & QA workflow rules (v2.0 + R-016..R-019)
└── LICENSE                       # MIT License
```

---

## How to Run Locally & Deploy

1. **Clone the repository:**
   ```bash
   git clone https://github.com/NguyenHao1312/Daily_Websites.git
   cd Daily_Websites
   ```

2. **Run locally as pure static sites:**
   ```bash
   python -m http.server 8099
   ```
   Open in browser:
   - Museum Hub: `http://localhost:8099/index.html`
   - Day Night Cycle: `http://localhost:8099/Day%20Night%20Website/index.html`
   - Happy Birthday: `http://localhost:8099/Happy%20Birthday%20Website/index.html`
   - 2048 Live: `http://localhost:8099/game-2048.html`
   - Credits: `http://localhost:8099/credits.html`

3. **Run with Netlify Functions & `@netlify/blobs` (for `/api/records` cloud sync):**
   ```bash
   npm install
   npx netlify-cli dev
   ```

---

## Tech Stack

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![WebAudio](https://img.shields.io/badge/Web_Audio_API-6366F1?style=for-the-badge&logo=webaudio&logoColor=white)
![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)
![Netlify Blobs](https://img.shields.io/badge/Netlify_Blobs-00AD9F?style=for-the-badge&logo=netlify&logoColor=white)

---

## Project Milestones & Changelog

| Milestone | Scope | Status | Technical Highlights |
|---|---|---|---|
| **Mốc 1–2: Celebration Foundation & Web Audio** | 3D cake, mic/click candles, gift box, synth & SFX | Completed | CSS 3D ribbon/lid physics, polyphonic Web Audio tracks + 4 procedural SFX |
| **Mốc 3–4: Photo Booth & Multilingual System** | Offline PNG studio & symmetric i18n | Completed | Local Canvas artwork + vector stamps + PNG export; 6 languages (Birthday) & EN/VI/TH (Day Night) |
| **Mốc 5–7: Museum Hub, Security Shield & 60FPS** | Gallery framing, CSP/Rate Limit & scroll physics | Completed | Double-framed pedestals, spotlight tracking, `security-guard.js`, offscreen canvas sprites |
| **Mốc 8–9: 2048 Live & AUG Triad Credits** | 4-theme 2048 lounge & Creator recognition | Completed | Undo stack, `/api/records` + `@netlify/blobs`, `credits.html` AUG Colophon |
| **Mốc 10: Architectural Framing, FPS & Scale Frames** | Unified v4.0/v5.0 Museum + Sub-sites + QA | Completed | `ResizeObserver` Desktop/Tablet/Phone vitrines, `AUG_MOTION_SYNC`, Pointer Events `translate3d`, native `<dialog>`, `minmax(0, 1fr)` mobile fix |
| **Mốc 11: Full-Stack & Interactive Pro Upgrade** | Backend `/api/cards`, v4.3 Sub-sites, v5.2 Museum + E2E | Completed | 7-phase Sun/Moon & Pomodoro/LOFI/Seasons, 5 AI Music tracks & [`AI_MUSIC_PROMPTS.md`](./Happy%20Birthday%20Website/AI_MUSIC_PROMPTS.md), Dual Basic 75 + Special 30 Cake Designer, `?` cards & 5-step Tutorial, Phone Portrait/Landscape sync, full CDP & Blobs tests |
| **Mốc 12: ClockTime33 v4.4 Realism, Glass HUD & High-DPI Sync** | Seamless alpine scenery, `js/landscape.js` & multi-device polish | Completed | Translucent saturated glass & `.menu-sep` menus (`DESIGN_SYSTEM.md`), double-feathered horizon/mist (0 seam), seasonal green meadow vs winter snowfield, 5 wildflower species, serene left waterfall, smooth motion-driven firefly terrain light, realistic Canvas meteors, High-DPI PC shared-stage (`#topPoemBar` clear), `320×568`–`1440×900` E2E (`R4`–`R6`) & spaced-dir Netlify build fix |
| **Mốc 13: AULVEX Brand Identity & Precision Vector Mark** | Official `AULVEX` rebrand across Museum Hub, PWA, Credits & Docs | Completed | Streamlined 180°-symmetric `A/V` prism SVG mark (`assets/brand/aulvex-mark.svg`) & wordmark (`aulvex-wordmark.svg`) in Titanium Champagne + Aerospace Platinum, unified meta descriptions, updated `manifest.json`, `sw.js`, `package.json`, `credits.html`, and READMEs |

---

## License

Distributed under the [MIT License](./LICENSE). © 2026 **Henry** ([`@NguyenHao1312`](https://github.com/NguyenHao1312)).
