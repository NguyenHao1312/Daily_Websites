<p align="center">
  <img src="./assets/aug-logo.jpg" alt="AUG Personal Emblem — Athenia · Ultima · Genema" width="148" />
</p>

<h1 align="center">Daily Websites — AUG Frontend Art &amp; Kinetic Museum</h1>

> A curated architectural showcase uniting **Frontend Art & Kinetic Museum (v5.2)**, **ClockTime33 Day Night Cycle (v4.3)**, **Birthday Magic Celebration (v4.3)**, and **2048 Premium Live** under unified design tokens, compositor-first 60–120FPS motion, hardened Netlify Functions + `@netlify/blobs`, and responsive Phone Portrait & Landscape adaptation.

<p align="center">
  <a href="https://museum-frontend-1305.netlify.app/"><img src="https://img.shields.io/badge/AUG_Museum-v5.2_Live-C99C5B?style=for-the-badge" alt="AUG Museum v5.2" /></a>
  <a href="https://clock-time-1305.netlify.app/"><img src="https://img.shields.io/badge/ClockTime33-v4.3_Live-2B5B84?style=for-the-badge" alt="ClockTime33 v4.3" /></a>
  <a href="https://birthday-magic-1305.netlify.app/"><img src="https://img.shields.io/badge/Birthday_Magic-v4.3_Live-B84A6F?style=for-the-badge" alt="Birthday Magic v4.3" /></a>
  <a href="./netlify.toml"><img src="https://img.shields.io/badge/Deployed_with-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white" alt="Netlify" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-A88948?style=for-the-badge" alt="MIT License" /></a>
  <a href="https://github.com/NguyenHao1312"><img src="https://img.shields.io/badge/Creator-Henry_@NguyenHao1312-181717?style=for-the-badge&logo=github&logoColor=white" alt="Creator" /></a>
</p>

---

## Creator & AUG Triad Identity

Created and maintained by **Henry** ([`@NguyenHao1312`](https://github.com/NguyenHao1312)) around the **A · U · G** emblem:

| Pillar | Concept | Core Meaning | Architectural Expression |
|---|---|---|---|
| **A** | **Athenia** | Compassion & Tolerance (*Lòng nhân hậu và bao dung*) | Champagne-gold framing (`#d4a85e` / `#c99c5b`), accessible contrast, and inclusive WCAG controls. |
| **U** | **Ultima** | Breakthrough & Growth (*Sự đột phá và phát triển*) | Smooth 60–120FPS compositor motion, `dt`-normalized canvas physics, and multi-device Scale Frames. |
| **G** | **Genema** | Discipline & Resilience (*Kỷ luật và bản lĩnh*) | Strict CSP/COOP/CORP security headers, DOM mutation tamper lockdown (`security-guard.js`), and offline resilience. |

**Philosophy:** *Simple — Framed — Useful*

---

## System Architecture & Cross-Site Topology

Every exhibit operates independently as a deployable static site while connecting seamlessly back to the Museum Hub through shared motion state (`daily_websites_museum_motion_v4`), cross-iframe `postMessage` synchronization (`AUG_MOTION_SYNC`), and deep-linked mode URLs:

```mermaid
flowchart LR
  Hub["Museum Hub (index.html v5.0)"] -->|"Scale Frame Vitrine + AUG_MOTION_SYNC"| DN["Day Night Cycle (ClockTime33 v4.0)"]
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
| 01 | [Day Night Cycle — ClockTime33](./Day%20Night%20Website/index.html) | [`./Day%20Night%20Website/index.html`](./Day%20Night%20Website/index.html) | [clock-time-1305.netlify.app](https://clock-time-1305.netlify.app/) | 7-phase Sun/Moon continuous cycle (`Dawn -> Day -> Noon -> Afternoon -> Dusk -> Night -> Late Night`), Pomodoro `05:00` default / free digits / silent `00` / chime, LOFI FFT visualizer + unclipped SVG icons, 4 seasonal leaves/snow + Eco/Auto latency throttling & Winter night snow | Live (v4.3) |
| 02 | [Happy Birthday — Birthday Magic](./Happy%20Birthday%20Website/index.html) | [`./Happy%20Birthday%20Website/index.html`](./Happy%20Birthday%20Website/index.html) | [birthday-magic-1305.netlify.app](https://birthday-magic-1305.netlify.app/) | 5 AI Music prompts & 5 playable WebAudio tracks, multilingual Gift Opening Voice (`speechSynthesis` + captions), Dual Cake Designer (Basic 75 options + Special Christmas 15 & Tet 15), `/api/cards` card+cake sync & Receiver Arrival Overlay/SFX, 6 languages | Live (v4.3) |
| 03 | [2048 Premium Live](./game-2048.html) | [`./game-2048.html`](./game-2048.html) | [museum-frontend-1305.netlify.app/game-2048.html](https://museum-frontend-1305.netlify.app/game-2048.html) | 4×4 matrix with 4 themes, Undo stack, WebAudio SFX, hardened `/api/records` + `@netlify/blobs` leaderboard sync | Live (v3.2) |
| 04 | [Creator & AUG Credits](./credits.html) | [`./credits.html`](./credits.html) | [museum-frontend-1305.netlify.app/credits.html](https://museum-frontend-1305.netlify.app/credits.html) | AUG emblem breakdown, author identity (`Henry` / `@NguyenHao1312`), triad principles, live Time/Tutorial nav, Colophon links | Live (v3.2) |

---

## Architectural & Performance Engineering Highlights

### Frontend Art & Kinetic Museum (v5.0)
- **Scale Frame Live Preview Vitrines:** Each pedestal toggles a sandboxed same-origin `<iframe>` with an interactive viewport switcher (`Desktop 1440×900`, `Tablet 820×1024`, `Phone 390×844`) dynamically scaled via `ResizeObserver` and cleaned up cleanly on re-render.
- **Direct Mode Dossier & Synced Navigation:** Shared `.museum-nav` and `.footer-links` across `index.html`, `game-2048.html`, and `credits.html`; exhibition Dossier `<dialog>` launches direct deep links (`?theme=auto`, `?focus=1`, `?theme=dusk`, etc.).
- **Motion Pause & True `rAF` Sleep:** Top-bar Pause Motion propagates `AUG_MOTION_SYNC` via `postMessage` into active iframes and persists under `daily_websites_museum_motion_v4`; canvas telemetry sleeps when `document.hidden === true` and reports live `${fps} FPS · ${avgMs}ms`.
- **Hardened Static Security & Offline Cache:** [`netlify.toml`](./netlify.toml) enforces CSP, COOP/CORP, HSTS, and Netlify Function rate limits; [`security-guard.js`](./security-guard.js) locks down tampered DOM/inline handlers; [`sw.js`](./sw.js) uses cache `daily-websites-museum-v5.0`.

### Day Night Cycle — ClockTime33 (v4.0)
- **3-Tier `.hud-frame` Layout:** Unified editorial typography (`Newsreader`, `Be Vietnam Pro`, `JetBrains Mono`), top bar (`#exhibitionHubLink` auto-hidden inside iframes via `data-embedded="true"`, weather plate, `#fpsStatusPill`, `#motionToggleBtn`, Focus/To-Do/Settings triggers), poetry ribbon, central clock (`12H`/`24H`), and bottom widget dock.
- **60–120FPS Compositor & Canvas Engine:** Eliminated loop-time `offsetWidth` reads and `MutationObserver` allocation; uses delta-time (`dt`) physics, pre-baked offscreen `starSprite` / `fireflySprite`, GPU `translate3d` celestial placement, 1Hz DOM text updates, and true `rAF` sleep when paused or hidden.
- **Complete Interactive Companion Suite:** Pointer Events + `translate3d` draggable widgets (double-click dock reset), persistent Pomodoro (`daynight_pomodoro_v2`) and Lofi state (`daynight_lofi_v2`) where the volume slider ramps offline `synthMasterGain`, To-Do drawer synced with `#todoCountBadge`, Escape-dismissible drawers, deep links (`?theme=&focus=&lang=`), inline SVG favicon, and SW `clocktime33-offline-v4.0`.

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
| **Phone Portrait** | `390 × 844` | Mobile (`touch: true`, DPR `3`) | 5/5 pages pass (`scrollWidth <= innerWidth`, tap-anywhere Tutorial, 0 errors) |
| **Phone Landscape** | `844 × 390` | Mobile Landscape (`touch: true`, DPR `3`) | 5/5 pages pass (`scrollWidth <= innerWidth`, unclipped icons, 0 errors) |
| **Tablet** | `820 × 1180` | Tablet (`touch: true`, DPR `2`) | 5/5 pages pass (`scrollWidth <= innerWidth`, 0 errors) |
| **Desktop** | `1440 × 900` | Pointer Desktop + E2E Suites | 5/5 pages pass + all E2E & backend security suites pass |

### Automated Verification Commands

```bash
# Backend security, Blobs CRUD, TOML & Service Worker regression tests (26 tests)
npm run test:backend

# Chrome CDP harness self-test (6 tests)
node tests/e2e/run-e2e.mjs --self-test

# Full E2E suites (Day Night v4.3, Happy Birthday v4.3, Museum v5.2, Perf & 4-Viewport Responsive)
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
├── manifest.json / sw.js         # Museum PWA manifest & SW (v5.0)
├── netlify.toml                  # Root headers, CSP & /api/records redirect
├── package.json                  # @netlify/blobs dependency
├── assets/aug-logo.jpg           # AUG emblem
├── netlify/functions/records.mjs # Cross-user 2048 leaderboard serverless endpoint
├── Day Night Website/
│   ├── index.html                # 3-tier HUD ClockTime33 v4.0
│   ├── style.css                 # Day/Dusk/Night tokens & opt-in motion
│   ├── css/widgets.css           # Pomodoro, Lofi, To-Do & Settings panels
│   ├── script.js                 # dt physics, offscreen sprites, 1Hz clock, AUG_MOTION_SYNC
│   ├── js/                       # draggable.js, focus.js, lofi.js, pomodoro.js, quote.js, todo.js
│   ├── assets/music/             # 7 Lofi MP3 ambient tracks
│   ├── manifest.json / sw.js     # Standalone PWA & SW (v4.0)
│   └── netlify.toml              # Standalone headers + X-Frame-Options = "SAMEORIGIN"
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

---

## License

Distributed under the [MIT License](./LICENSE). © 2026 **Henry** ([`@NguyenHao1312`](https://github.com/NguyenHao1312)).
