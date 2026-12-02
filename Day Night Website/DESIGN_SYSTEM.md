# ClockTime33 (Day Night Website) — Design System Rules

> Architectural specification for **Figma MCP** (`get_design_context`, `use_figma`, `use_figma_motion`, `figma-design-to-code`) and **SKILL_CUSTOM_1305** (`R-015`, `R-018`, `R-024`, `R-025`, `R-031`, `R-032`, `R-036`–`R-038`).

---

## 1. Token Definitions

All design tokens are defined as CSS Custom Properties in `Day Night Website/style.css` under `:root`, with phase-adaptive overrides (`html[data-phase="..."]`), glass intensity overrides (`html[data-glass="subtle"]`), performance-tier overrides (`html[data-perf="eco|high"]`), and mobile non-Ultra blur opt-out (`@media (max-width: 720px)`).

- **Typography**:
  - `--font-display`: `'Newsreader', Georgia, serif` (titles, dates, poetry)
  - `--font-sans`: `'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, sans-serif` (UI labels, EN/VI/TH)
  - `--font-mono`: `'JetBrains Mono', monospace` (tabular clock digits, telemetry, badges, phase pills)
- **Atmosphere & Sky Tokens**:
  - `--sky-top`, `--sky-mid`, `--sky-bottom`, `--sky-radial`, `--sky-haze-color`, `--star-opacity`, `--ray-color`, `--ray-opacity`, `--horizon-color`, `--horizon-rgb`, `--horizon-opacity`, `--mist-color`, `--mist-rgb`, `--mist-op`
  - Layered 3-stop mountain gradients & alpine lighting: `--l1-peak`/`--l1-mid`/`--l1-body` through `--l5-peak`/`--l5-mid`/`--l5-body`, `--ridge-lit`/`--ridge-lit-op`, `--ridge-shadow`/`--ridge-shadow-op`, `--snow-cap-color`/`--snow-cap-op`, `--gnd-color`
- **Saturated Translucent Glass & Surface Tokens** (`Day Night Website/style.css`):

```css
:root {
    --text-primary: #f4f2ee;
    --text-secondary: rgba(220, 232, 255, 0.80);
    --neon-cyan: #38bdf8;
    --token-accent: #d4a85e;

    --glass-bg: rgba(14, 15, 34, 0.48);
    --glass-bg-strong: rgba(12, 13, 30, 0.66);
    --glass-bg-drawer: rgba(11, 12, 26, 0.88);
    --glass-btn-bg: rgba(255, 255, 255, 0.065);
    --glass-btn-bg-hover: rgba(56, 189, 248, 0.18);
    --glass-btn-bg-active: rgba(56, 189, 248, 0.28);
    --glass-blur: blur(2px) saturate(135%);
    --glass-blur-btn: none;
    --glass-border: rgba(255, 255, 255, 0.15);
    --glass-border-strong: rgba(255, 255, 255, 0.25);
    --glass-inset-light: inset 0 1px 0 rgba(255, 255, 255, 0.20), inset 0 -1px 0 rgba(0, 0, 0, 0.16);
    --divider-hairline: linear-gradient(180deg, transparent, rgba(255, 255, 255, 0.26), transparent);
    --divider-h-hairline: linear-gradient(90deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0.20), rgba(255, 255, 255, 0.04));

    --radius-xs: 6px;
    --radius-sm: 9px;
    --radius-md: 14px;
    --radius-lg: 18px;
    --radius-pill: 999px;
    --ease-spring: cubic-bezier(0.22, 1, 0.36, 1);
}
```

- **Token Transformation**: No build-time preprocessor is used; `Day Night Website/script.js` interpolates sky/mountain RGB tokens in real time across the 7 phases (`dawn`, `day`, `noon`, `afternoon`, `dusk`, `night`, `latenight`) and sets them directly on `document.documentElement.style` and `dataset.phase`.
- **Compositor Rule**: `backdrop-filter` is applied strictly to primary container shells (`.top-btn-group`, `#clockPanel`, `#pomodoroWidget`, `#lofiWidget`, `.drawer-panel`) and never nested on child buttons to avoid multi-pass backdrop readbacks over animated canvases; `--glass-blur` uses a lightweight `blur(2px)` on desktop `Auto`, upgrades to `blur(5px)` on `Ultra`, and is disabled (`none`) in `Eco Saver` (`html[data-perf="eco"]`) and on non-Ultra mobile viewports (`@media (max-width: 720px) html:not([data-perf="high"])`).

---

## 2. Component Library

All components live in `Day Night Website/index.html` and are styled in `Day Night Website/style.css` and `Day Night Website/css/widgets.css`:

1. **Segmented Top HUD Bar (`.hud-top-bar`)**:
   - **Left Cluster (`.hud-top-left`)**: `#exhibitionHubLink` (Museum back pill) + `.hud-divider` + `#weatherWidget` (interactive click/keyboard weather refresh plate).
   - **Right Segmented Menu (`.top-btn-group`)**: Wrapped in frosted glass tray with `.menu-sep` vertical dividers separating:
     - `data-segment="telemetry"`: `#fpsStatusPill` + `#motionToggleBtn`
     - `data-segment="workspace"`: `#focusBtn` + `#todoBtn` (with `#todoCountBadge`)
     - `data-segment="system"`: `#settingsBtn`
2. **Poetry Ribbon (`.top-poem-bar` / `#topPoemBar`)**:
   - Clickable `.poem-cycle-trigger` + `.poem-sep` + `#poemCounter` + `#poemNextBtn` + `#poemDismissBtn`.
3. **Center Clock Stage (`#clockPanel`)**:
   - Architectural glass card with `.glass-sheen` radial pointer spotlight, `.corner-mark`, `.holiday-chip` (`#holidayStatusBadge`, hidden outside active 7-day windows or when hidden), container-query responsive `.clock-time` (`clamp(..., 11cqi, ...)`), `.clock-bottom-bar` (`#formatSegmented` + `.clock-bar-divider` + `#tzPillBtn`), and `.phase-cycle-strip` (8 phase pills grouped via `data-group="day|night|auto"`).
4. **Companion Draggable Dock (`.hud-bottom-dock`)**:
   - **Pomodoro (`#pomodoroWidget`)**: Mode toggle (`Work`/`Break`), direct numeric digit inputs (`#pomoMinInput`:`#pomoSecInput`), GPU `scaleX` progress bar (`#pomoProgressFill`), daily session badge (`#pomoSessionBadge`), quick presets, steppers, and compact minimized header pill. Mobile drag guard (`window.innerWidth <= 720` in `js/draggable.js` `pointerdown`) keeps widgets docked on portrait/compact touch screens.
   - **Lofi Radio (`#lofiWidget`)**: Signal state pill (`#lofiSignalBadge`: `IDLE`/`MP3`/`SYNTH`), 3-bar CSS equalizer, 18-bar GPU `scaleY` rhythm visualizer, Prev/Play/Next, mute toggle (`#lofiMuteBtn`) + volume slider, channel select, and compact minimized header pill.
5. **Frosted Right Drawers (`#todoPanel`, `#settingsDrawer`)**:
   - `#todoPanel`: Quick-add pill, progress bar, horizontal category filter menu (`#todoFilterBar`), `UP NEXT` & `COMPLETED` sections separated by dashed divider + `#todoClearDone`.
   - `#settingsDrawer`: Sectioned `.settings-group` cards with `.settings-group-header` icon + title + `.settings-group-rule`, EN/VI/TH switcher, **Sandbox Mode** toggle (`#setSandboxMode` inside `.sandbox-toggle-label`, **OFF by default** so Day/Night, season, and holidays follow real time while manual controls carry `.is-sandbox-locked` + `disabled`/`aria-disabled`), Fireflies toggle, Theme card, Season selector (`#seasonOverrideRow` / `#setSeasonOverride`), Holiday selector (`#holidayOverrideRow` / `#setHolidayOverride`), Temp/Format/Timezone controls, FPS Guard, Frosted Glass Intensity (`glassMode`), Keyboard Shortcuts grid, footer `#introGuideBtn`, and `#settingsResetBtn`.
   - **Mobile Touch Ergonomics (`css/widgets.css`)**: `@media (pointer: coarse)` enforces `44×44px` minimum hit targets for Settings drawer controls (`#settingsDrawer .drawer-close`, `#introGuideBtn`, `#settingsResetBtn`, `#settingsDrawer .custom-select-wrap`, `#setSeasonOverride`, `#setHolidayOverride`, `.sandbox-toggle-label`), while `@media (pointer: coarse) and (min-height: 741px)` enforces `44×44px` touch targets on primary HUD & widget actions (`#focusBtn`, `#todoBtn`, `#settingsBtn`, `#motionToggleBtn`, `#pomoPlay`, `#lofiToggle`) on `phonePortrait` (`390×844`) without overflowing compact (`375×667`, `320×568`) or landscape viewports.
6. **Non-Blocking Toast (`#hudToast`)**: `window.showHudToast(message)` fixed bottom-center pill.
7. **Quick Feature Overview Overlay (`#introOverlay`)**: Auto-opens on first visit (`clocktime33_intro_seen_v1 !== '1'`), localized across EN/VI/TH, summarizing 7-phase/4-season/7-day holiday sky, Focus workspace widgets, Sandbox/fireflies, and 3 quality modes + offline PWA. Clicking or tapping anywhere (`#introOverlay` or `.intro-card`), or pressing `Esc`/`Enter`/`Space`, dismisses it immediately and persists the seen flag; users can re-open it anytime via `#introGuideBtn` in `#settingsDrawer` footer.

---

## 3. Frameworks & Libraries

- **UI Runtime**: Pure Vanilla HTML5, CSS3, and modular ES6 IIFE JavaScript (zero runtime frameworks, zero bundler step).
- **Fonts**: Google Fonts (`Newsreader`, `Be Vietnam Pro`, `JetBrains Mono`) preconnected in `Day Night Website/index.html`.
- **Audio & Offline**: Native HTML5 `<audio>` + Web Audio API (`AnalyserNode` + offline polyphonic Lofi synth fallback & Pomodoro chime), plus `Day Night Website/sw.js` (`clocktime33-offline-v4.4`) and `manifest.json`.
- **Hosting & Tests**: Pure static Netlify deployment (`Day Night Website/netlify.toml`, `X-Frame-Options = "SAMEORIGIN"`), verified with Node `node:test` + Chrome CDP (`tests/e2e/`).

---

## 4. Asset Management

- **Botanical & Snow Seasonal Particles**: Drawn procedurally onto lightweight offscreen `64×64` canvases (`seasonSpriteCache` via scaled `createLeafSpriteCanvas`, plus `16×16` star sprites and `48×48` firefly sprites in `Day Night Website/script.js`), rendered with `1.0×` backing scale (`getParticleDpr()` / `getStarDpr()`) to avoid both HiDPI bloat and bilinear upscaling, and positioned via single `setTransform(...)` calls (zero per-particle `save()`/`restore()`) on `#seasonCanvas`.
- **Layered Alpine, Seasonal Trees, Bushes & Holiday Landscape (`js/landscape.js`, `js/holidays.js`)**:
  - `.horizon-glow` and `.valley-mist` use double-feathered vertical gradients (`alpha = 0` at both `0%` and `100%`) plus `#starsCanvas` vertical mask fade to eliminate mid-mountain cut seams, paired with `180ms–220ms linear` sky-mountain transition lock and portrait `.land-layer` relief (`width: 164%; left: -32%` at `max-width: 540px` portrait).
  - `#landscapeBaseCanvas` (`landscape-base`) and full-width `#landscapeFxCanvas` (`landscape-fx`) read exact `getBoundingClientRect()` bounds in `resize()` to lock CSS-vs-backing scale 1:1 across all viewports (`320×568`–`1440×900`), while `#mountainLightCanvas` (`0.35×` cropped terrain band, disabled on `Eco`) renders nighttime firefly spotlights over pre-baked offscreen terrain sprites cleanly decoupled from heavy `#landscapeFxCanvas` full-repaint frames.
  - **4-Season Trees & Waterfall-Safe Bushes (`js/landscape.js`)**: Animated offscreen-cached canopies (`rebuildTreeCanopyCache` on `Auto`/`Ultra`; baked once onto `#landscapeBaseCanvas` when `staticCanopies: true` on `Eco`) with distinct Spring sakura blossoms/buds, Summer sunlit leaves, Autumn orange/amber foliage & shedding leaves, and Winter bare boughs/snow caps, plus 8 streamside bushes anchoring both banks of the left waterfall/brook; `getWaterfallExclusionBounds()` + `buildTreeLayout()` enforce `overlapsWaterfall === false` for every tree.
  - **7-Day Holiday Engine, Hero Trees, Garlands & Reactive Meadows (`js/holidays.js`, `js/landscape.js`)**:
    - Pure Gregorian + Meeus Vietnamese lunisolar calendar engine (`window.DayNightHolidays`) activating 7-day festival windows with overlap precedence (`newyear` Jan 1–7, `tet` Lunar 1/1, `valentine` Feb 14–20, `midautumn` Lunar 8/15, `halloween` Oct 31–Nov 6, `noel` Dec 25–31).
    - Right-side hero centerpiece trees exclusively for `noel` (giant 8-tier Christmas spruce with 5/8/11 gift boxes, `heroTree.kind === 'pine'`) and `halloween` (gnarled dead tree with glowing trunk hollow eyes, cobwebs, perched raven, scattered candies & jack-o'-lanterns, `heroTree.kind === 'dead'`); `tet` and all other holidays intentionally omit an extra hero tree (`heroTree === null`).
    - All placed trees receive per-tree holiday ornaments/candies/blossoms/red envelopes (`drawTreeStaticHolidayDetails`) plus sway-synced overlays (`drawTreeHolidayOverlay`). Static connecting wires and detailed hanging charms are baked onto `#landscapeBaseCanvas` (`drawStaticTreeConnectionCords`), while `#landscapeFxCanvas` draws only lightweight twinkling bulbs (`drawTreeConnectionGarlands`, `>= 2` spans), and `getSeasonMeadowPalette()` shifts the meadow & ground accents across all 6 events.
  - **3-Tier Resource & Visual Quality Profiles (`eco` / `auto` / `high` in `script.js` & `js/landscape.js`)**:
    - Synced to `root.dataset.perf` and `#fpsModeCaption` across EN/VI/TH: **Eco Saver** (`eco`: `staticCanopies: true`, `lightEnabled: false`, `bulbGlow: false`, `moteCount = 4`, no auto meteors, `fxMinIntervalMs = 66`, staggered A/B canvas frame pacing via `ecoSlotADt`/`ecoSlotBDt`, pauses ambient CSS celestial pulses via `html[data-perf="eco"]`, zero CSS `backdrop-filter`), **Auto 60–120** (`auto`: balanced counts with `0.72×–0.75×` phone scaling, `moteCount = 10`, `lightMaxSpots = 12`, `fxMinIntervalMs = 24`, adaptive FPS guard), and **Ultra** (`high`: maximum foliage/firefly/star richness, `moteCount = 20`, full `bulbGlow` halos, `lightMaxSpots = 22`, unthrottled `fxMinIntervalMs = 0`, `blur(5px)` glass, higher meteor cadence).
  - **Gentle Firefly Physics (`script.js`)**: Slower drift and reduced pointer/touch pull (`FIREFLY_MAX_SPEED = 0.42`, `FIREFLY_PULL_STRENGTH = 0.0014`, `FIREFLY_ATTRACTION_RADIUS = 210`, `FIREFLY_ORBIT_STRENGTH = 0.35`) with unified pointer/touch tracking and `220ms` release decay.
- **Celestial Artwork**:
  - Sun (`#sunWrap`): Multi-stop CSS radial gradients + SVG fractalNoise granulation filter (no `conic-gradient`).
  - Moon (`#moonWrap`): Inline `<svg viewBox="0 0 200 200">` with multi-stop radial gradients, limb/terminator shading, lunar maria, and ≥10 crater primitives.
- **Audio Assets**: Local MP3 tracks stored in `Day Night Website/assets/music/` (`Window.mp3`, `Chill Lofi.mp3`, `Cafe Lofi.mp3`, `Beats Lofi.mp3`, `Lanterns.mp3`, `Loop Lofi.mp3`, `Tech Lofi.mp3`), backed by WebAudio synthesis when offline or blocked.

---

## 5. Icon System

- **No Raw Emoji or Misaligned Unicode Glyphs (`R-018`)**: All UI icons—including `.pomo-step-btn` (`−`/`+`) and `.task-delete-btn` (`×`)—are crisp inline monochrome `<svg>` vectors (`stroke="currentColor"` or `fill="currentColor"`) sized `10×10` to `14×14`, centered via `inline-flex` (`<= 1.6px` X/Y axis tolerance verified by `R6`).
- **State-Toggle Icon Convention**: Dual-state action buttons embed `.icon-play` + `.icon-pause` or `.icon-min` + `.icon-max` SVG siblings toggled via `syncButtonIcon(btn, activeFirst)` in `js/pomodoro.js` and `js/lofi.js`.
- **Favicon**: Inline SVG data-URI `<link rel="icon">` in `index.html` preventing `/favicon.ico` 404 errors (`R-037`).

---

## 6. Styling Approach & Responsive Matrix

- **Layout Architecture**: 3-tier viewport-locked CSS Grid (`height: 100dvh`, `grid-template-columns: minmax(0, 1fr)`, `grid-template-rows: auto auto minmax(0, 1fr) auto`) preventing horizontal overflow (`R-037`).
- **Motion Discipline (`R-036`, `R-038`)**:
  - Compositor-only animations (`transform: translate3d(...)`, `scaleY(...)`, `scaleX(...)`, `opacity`).
  - Entrance & ambient animations opt-in inside `@media (prefers-reduced-motion: no-preference)` and pause when `html[data-motion="paused"]` or `document.hidden === true`.
- **Responsive Breakpoints & Auto-Remediation**:
  - Desktop (`>= 1061px`), Tablet (`<= 1060px`), Mobile Portrait (`<= 720px` and compact `<= 480px && max-height: 740px`), Mobile Landscape (`orientation: landscape && max-height: 540px`).
  - Runtime `window.__dayNightLayoutGuard` (`ResponsiveLayoutGuard`) automatically activates `html[data-density="ultra-compact"]` if any viewport or font scale causes horizontal overflow or element overlap.

---

## 7. Project Structure & Figma Integration Rules

```text
Day Night Website/
├── index.html          # Semantic 3-tier HUD, celestial/alpine SVGs, landscape canvases, widgets, drawers
├── style.css           # Design tokens, sky/celestial/alpine ridge layers, glass surfaces, layout grid & media queries
├── css/
│   └── widgets.css     # Segmented menu bar, poetry ribbon, Pomodoro, Lofi, drawers, responsive overrides
├── script.js           # Time/sky engine, Sandbox lock, canvas particles, I18N (EN/VI/TH), toast, shortcuts, LayoutGuard
├── js/
│   ├── holidays.js     # Gregorian + Meeus Vietnamese lunisolar 7-day holiday calendar & overlap priority engine
│   ├── landscape.js    # 4-season animated trees, waterfall-safe placement, bank bushes, holiday accessories & night spotlight
│   ├── focus.js        # Focus mode toggle & URL/localStorage persistence
│   ├── draggable.js    # Pointer-events GPU translate3d drag with viewport clamping & <=720px mobile guard
│   ├── pomodoro.js     # Timer engine, presets, session badge, progress bar, chime
│   ├── todo.js         # Task CRUD, category filter menu, clear completed, localStorage
│   ├── lofi.js         # Audio + AnalyserNode spectrum + offline synth + mute/signal badge
│   └── quote.js        # Legacy quote helper
├── sw.js               # Offline-first service worker (clocktime33-offline-v4.4, caches ./js/holidays.js)
├── manifest.json       # PWA manifest
├── netlify.toml        # Static headers (SAMEORIGIN)
└── DESIGN_SYSTEM.md    # This Figma MCP design system specification
```

### Rules for Figma MCP (`use_figma` / `figma-design-to-code`)
1. Always map Figma variables to existing tokens in `style.css` (`--glass-bg`, `--glass-btn-bg`, `--neon-cyan`, `--token-accent`) instead of hard-coding hex values (`R-031`).
2. Keep every new menu bar grouped in `.menu-compartment` separated by `.menu-sep` hairlines (`R-025`).
3. Preserve all SVG icon classes and test IDs (`#clockPanel`, `#pomodoroWidget`, `#lofiWidget`, `#settingsDrawer`, `#todoPanel`, `#topPoemBar`, `#topBtnGroup`, `#setSandboxMode`, `#setHolidayOverride`, `#holidayStatusBadge`, `#introOverlay`, `#introGuideBtn`) and verify desktop + mobile viewports via `tests/e2e/suites/part2-day-night.test.mjs`, `part5-perf-responsive.test.mjs`, and `clocktime33-e2e.test.mjs`.
