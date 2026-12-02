# Changelog

All notable changes to **AULVEX — Frontend Art & Kinetic Museum** (`kinetic-web-showcase`) are documented in this file.

## [5.3.0] - 2026-12-02

### Added
- **AULVEX Brand Identity & Colophon (`assets/brand/`, `credits.html`, `README.md`)**:
  - Rebranded the showcase under **AULVEX** (**A**thenia · **Ul**tima · **Vex** — *AI & Kinetic Technology*) with precision SVG assets (`aulvex-mark.svg`, `aulvex-wordmark.svg`), updated descriptions, and streamlined Exhibits matrix.
- **ClockTime33 — Day Night Cycle (`v4.4`)**:
  - Added seasonal trees (Spring, Summer, Autumn, Winter snowdrifts), 7-day holiday events, a 3-tier lightweight performance engine, quick overview card, and realistic alpine landscape (`js/landscape.js` + `script.js`) with seamless horizon/valley mist, fireflies, tranquil waterfall, and offscreen-cached Canvas meteors.
  - Added runtime `ResponsiveLayoutGuard`, sandbox lock, and explicit Netlify build ignore rule for spaced base directories.
- **Birthday Magic — Celebration (`v4.3`)**:
  - Restored 3D cake & microphone candle interactions, Dual Cake Designer, 5 WebAudio AI tracks, offline Photo Booth PNG export, and backend `/api/cards` sync.
- **2048 Premium Live (`v3.2`) & Security/PWA**:
  - 4 luxury themes, Undo stack, WebAudio SFX, and cross-user `@netlify/blobs` leaderboard (`netlify/functions/records.mjs`).
  - Enforced strict CSP/COOP/CORP/HSTS headers (`netlify.toml`), client tamper lockdown (`security-guard.js`), and synchronized Museum Service Worker `daily-websites-museum-v5.3` (`sw.js`).
- **Release & Staging Workflow**:
  - Synchronized `package.json` to `5.3.0`, added `CHANGELOG.md`, and introduced the `dev-test` staging branch from `DL_01`.

### Fixed
- Prevented scaled PC (`125%–175%` DPI) clock-over-poetry overlap on `#topPoemBar`, unlocked widget dragging, aligned desktop/mobile menu bars, and repaired Museum tutorial/arrow navigation.

---

## [5.2.0] - 2026-11-29

### Added & Improved
- Full UI/UX upgrade across **Frontend Art & Kinetic Museum (`v5.2`)**, **ClockTime33 (`v4.3`)**, and **Birthday Magic (`v4.3`)**.
- Added glassmorphic 3-tier `.hud-frame`, segmented `.menu-compartment` controls, portrait/landscape layout guard, backend `/api/cards` API, and automated multi-viewport Chrome CDP E2E & backend security test suites.
