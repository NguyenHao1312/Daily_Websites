# 🎂 Birthday Magic — Interactive Celebration & Greeting Platform (v2.0)

> A modern, interactive birthday celebration website featuring a 3D tiered celebration cake with flame-blowing and microphone breath detection, an interactive 3D surprise gift box with unwrapping physics, personalized greeting cards with safe shareable URLs, an online birthday wishes wall (guestbook), a photo memory keepsake booth, a polyphonic Web Audio API music & sound studio, and full 6-language reactive localization.

[![Netlify Status](https://img.shields.io/badge/Deployed_with-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://birthday-magic-1305.netlify.app/)
[![Live Demo](https://img.shields.io/badge/Live_Demo-birthday--magic--1305.netlify.app-ff69b4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://birthday-magic-1305.netlify.app/)
[![QA Test Suite](https://img.shields.io/badge/QA_Tests-E2E_Verified-brightgreen?style=for-the-badge&logo=checkmarx&logoColor=white)](../tests/e2e/suites/part3-happy-birthday.test.mjs)
[![Languages](https://img.shields.io/badge/Languages-VI%20%7C%20EN%20%7C%20TH%20%7C%20ZH%20%7C%20JA%20%7C%20ES-blueviolet?style=for-the-badge)](./script.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](../LICENSE)

---

## ✨ Features

### 🎂 1. Dual-Frame 3D Celebration Cake Designer & Candle Blowing
- **Dual-Frame Cake Customizer:**
  - **Basic Collection (75 combinations):** 5 Tiers × 5 Variants (`v1..v5`) + 5 Cream Bases × 5 Variants (`v1..v5`) + 5 Art Decors × 5 Variants (`v1..v5`), visibly transforming silhouette, hex palette mixing, finishes, and crests.
  - **Special Holiday Editions (30 options):** 15 Christmas (`xmas-*`) + 15 Tết Nguyên Đán (`tet-*`) tiers, bases, and decors with distinct architectural cake silhouettes.
- **Interactive Candle Flames:** Sequential candles with realistic CSS flickering flames, wicks, and smoke particle physics when blown out.
- **Multiple Blowing Modes:**
  - **Click / Tap:** Blow out candles individually with tactile audio feedback.
  - **Blow All:** Auto-blow all candles in a smooth animated cascade with race-condition timeout cancellation.
  - **Microphone Air Detection:** Use your phone or computer's microphone to blow out the candles with real breath (`navigator.mediaDevices.getUserMedia`).
  - **Relight:** Light up all candles again instantly without stale timeout triggers.
- **Cosmic Secret Wish Reveal:** Unlocks an animated congratulatory popup card with fanfare when all candles are extinguished.

### 🎁 2. Interactive 3D Surprise Gift Box
- **Physical Unwrapping Physics:** 3D perspective gift box with tied ribbons and bow.
- **Touch / Click Trigger:** Tapping the box causes the ribbon to untie, the lid to pop off with rotation physics, and confetti to burst.
- **Polaroid Keepsake Card Reveal:** Discloses a personalized Polaroid greeting card with heartfelt wishes and a re-wrap action button.

### 💌 3. Card Personalizer, `/api/cards` Persistence & Safe Shareable URLs
- **Instant Customization Drawer:** Personalize Recipient Name, Custom Age, Sender Name, Background Track (8-track studio), Optional Attached Cake Config, and Heartfelt Wishes.
- **Quick Preset Wishes:** Warm, Funny, Inspirational, and Romantic templates.
- **Serverless Blobs Persistence & Fallback:** Saves cards via `POST /api/cards` (`?card=<id>`) with automatic base64url `?cake=`/`?track=` URL fallback and Receiver Arrival Overlay hydration.
- **OWASP CWE-79 XSS Protection:** Complete HTML entity sanitization (`escapeHtml` and backend sanitization) ensuring zero script injection vulnerabilities.

### 📸 4. Photo Memory Keepsake Booth
- **Upload & Custom Framing:** Upload personal photos to preview inside 4 distinct designer frames: **Polaroid**, **Royal Gold**, **Neon Party**, and **Vintage Film**.
- **Interactive Sticker Palette:** Stamp party hats, sunglasses, crowns, balloons, hearts, and confetti onto photos.
- **HTML5 Canvas Export:** Complete canvas renderer drawing the selected designer frame, user image, all placed stickers at their exact coordinates, and personalized captions into a downloadable PNG.

### 📝 5. Birthday Wishes Wall (Online Guestbook & Full-Stack REST Backend)
- **Interactive Masonry Grid:** Leave warm wishes with customizable avatar emojis (🎂, 🎉, 🌟, 💖, 🥳, 🎁) and 5 aesthetic color themes (Rose, Violet, Sunset, Ocean, Emerald).
- **Heart Like Counters:** Interactive like buttons with counter increments.
- **Full-Stack REST API & LocalStorage Fallback:** Powered by FastAPI, SQLAlchemy, SQLite auto-migrations, and SHA-256 IP hashing with seamless offline fallback.

### 🎵 6. 8-Track Multi-Voice Web Audio Studio & AI Music Prompts
- **100% Native Web Audio API:** Zero external MP3/WAV files required; multi-voice synthesis (melody, harmony/pads, walking/octave bass, arpeggios, and cached-noise percussion) plays directly in the browser offline.
- **3 Basic System Tracks:**
  1. *Classic Music Box & Chimes* (`classic`)
  2. *Lively Celebration Ragtime (Jazz)* (`jazz`)
  3. *Royal Celebration Fanfare* (`fanfare`)
- **5 AI Music Prompt Tracks (verbatim from [`AI_MUSIC_PROMPTS.md`](./AI_MUSIC_PROMPTS.md)):**
  1. *Warm Music Box* (`ai-music-box` — C Major · 92 BPM · 3/4 Waltz)
  2. *Velvet Midnight Jazz Swing* (`ai-midnight-jazz` — F Major · 126 BPM · 4/4 Swing)
  3. *Golden Royal Brass Fanfare* (`ai-royal-fanfare` — G Major · 116 BPM · 4/4 March)
  4. *Starlight Dream Lofi Synth* (`ai-starlight-lofi` — D Major · 78 BPM · 4/4 Chill)
  5. *Neon Carnival Festival Pop* (`ai-neon-carnival` — A Major · 132 BPM · 4/4 Synth-Pop)
- **18-Bar Reactive Rhythm Visualizer:** Equalizer bars that dance in real-time with playback (`AnalyserNode` FFT).
- **Party Soundboard Pad:** Tactile sound effects including Party Horn, Balloon Pop, Applause & Cheers, and Magic Sparkle Chimes.

### 🌐 7. Comprehensive 6-Language Reactive i18n
- **Full Localization:** Instant DOM switching across **Tiếng Việt (VI)**, **English (EN)**, **ไทย (TH)**, **中文 (ZH)**, **日本語 (JA)**, and **Español (ES)**.
- **100% Dictionary Symmetry:** All 6 languages maintain complete parity across all UI strings, toasts, and localized default wishes.

### 📱 8. Ultra-Responsive & Accessible UI/UX
- **Modern Glassmorphism:** Subtle borders, multi-layered drop shadows, and `backdrop-filter: blur(20px)`.
- **Viewport & Inset Aware:** Full support for `viewport-fit=cover` and `env(safe-area-inset-*)`.
- **Accessibility:** Skip-to-content links, ARIA labels, semantic landmark elements, keyboard focus (`tabindex="0"`, `Enter`/`Space`), and `prefers-reduced-motion` compliance.

---

## 🚀 Deployment

- **Production Live URL:** [https://birthday-magic-1305.netlify.app/](https://birthday-magic-1305.netlify.app/)
- Continuous Deployment (CD) connected directly with Git version control.
- Edge CDN caching and automated static site deployment configured via [`netlify.toml`](./netlify.toml):

```toml
[build]
  publish = "."

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "SAMEORIGIN"
    X-XSS-Protection = "1; mode=block"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(), microphone=(self), geolocation=()"
```

---

## 🧪 Testing & Verification

Run the repository backend/config checks and the Happy Birthday E2E Chrome CDP suite from the project root (`d:\Daily_Websites`):

```bash
npm run test:backend
node --test --test-concurrency=1 "tests/e2e/suites/part3-happy-birthday.test.mjs"
```

*(Covers SW/Netlify config validation, 8-track Web Audio synthesis & 5 verbatim AI Music Prompts, Dual-Frame 75-option Basic + 30-option Special cake customization, `lastCardId` invalidation, `/api/cards` + `?cake=` hydration roundtrip, and multi-viewport zero-overflow checks.)*

---

## 🗄️ Database Architecture (SQL Server SSMS 22 & SQLite)

The backend provides dual database support adhering to standard enterprise architectural standards:
- **SQLite Engine (`server/database.py`, `server/models.py`, `server/main.py`)**: Local development and automated testing with auto-migrations.
- **SQL Server SSMS 22 (`server/sql/V001__init_birthday_schema.sql`)**: Production T-SQL migration script for enterprise deployment with indexed audit logs and SHA-256 IP hashing.
- `BirthdayCards`: Stores generated cards and view metrics.
- `GuestbookWishes`: Stores moderated wishes with SHA-256 IP hashing (preventing PII leaks).
- `BirthdayAuditLogs`: High-density security audit logging.

---

## 📋 Tiến Trình Nâng Cấp Chi Tiết (Detailed Upgrade Milestones & Changelog)

Dưới đây là chi tiết các tiến trình nâng cấp kỹ thuật đã hoàn thành cho dự án:

1. **Giai đoạn 1 — Kiến trúc Backend REST API & Cơ sở dữ liệu:**
   - Xây dựng module kết nối và tự động migrate bảng biểu bằng SQLAlchemy (`server/database.py`).
   - Định nghĩa ORM Models (`server/models.py`) cho thiệp chúc mừng, lưu bút khách và nhật ký kiểm toán.
   - Phát triển máy chủ FastAPI (`server/main.py`) với đầy đủ endpoints cho việc lấy/tạo lời chúc, bấm thích, lưu/mở thiệp cá nhân hóa.
   - Tích hợp middleware bảo mật Security Headers (`nosniff`, `SAMEORIGIN`, `1; mode=block`).

2. **Giai đoạn 2 — Hoàn thiện tính năng Photo Booth & Xuất ảnh Canvas Kỷ niệm:**
   - Khắc phục lỗi bảo mật tainted canvas bằng việc thêm `crossorigin="anonymous"` cho ảnh xem trước.
   - Nâng cấp bộ máy vẽ Canvas `exportPhotoKeepsake` trong `script.js`:
     - Tự động áp dụng khung viền theo chủ đề (Polaroid, Royal Gold, Neon Party, Vintage Film).
     - Duyệt qua toàn bộ sticker đã dán trên ảnh và định vị chính xác tỷ lệ phần trăm lên canvas xuất bản.
     - Định dạng typography tiêu đề và lời chúc trang trọng trước khi tải file PNG.

3. **Giai đoạn 3 — Đồng bộ hóa đối xứng Đa ngôn ngữ (i18n):**
   - Hoàn thiện 100% đối xứng bộ từ điển cho 6 ngôn ngữ: **Tiếng Việt (`vi`)**, **Tiếng Anh (`en`)**, **Tiếng Thái (`th`)**, **Tiếng Trung (`zh`)**, **Tiếng Nhật (`ja`)**, **Tiếng Tây Ban Nha (`es`)**.
   - Bổ sung các thông báo toast, danh xưng tuổi, badge và lời chúc mẫu mặc định được bản địa hóa riêng cho từng ngôn ngữ.

4. **Giai đoạn 4 — Khắc phục bất đồng bộ và Race Conditions nến sinh nhật:**
   - Quản lý mảng định thời `candleTimeouts` cho chuỗi hiệu ứng thổi nến.
   - Thêm hàm `clearCandleTimeouts()` giúp triệt tiêu hoàn toàn các timer mồ côi khi người dùng bấm "Thắp lại nến" ngay sau khi chọn "Thổi tất cả nến".

5. **Giai đoạn 5 — Tự động hóa kiểm thử chất lượng (QA Automation):**
   - Mở rộng bộ kiểm thử tự động `test_birthday.py` lên **30/30 test cases** toàn diện, kiểm tra từ tầng database auto-migration, API endpoints, mã hóa ẩn danh IP đến giao diện DOM, Web Audio và chống tấn công XSS.

---

## 📄 License

Distributed under the [MIT License](../LICENSE). © 2026 Daily Websites Project.
