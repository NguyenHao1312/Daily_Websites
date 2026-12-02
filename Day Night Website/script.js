/* =================================================
   Day & Night Cycle — Dynamic Aesthetics & Time Engine
   60-120FPS Delta-Time Canvas · True RAF Sleep · Museum Sync
   ================================================= */
(() => {
"use strict";

if (window.self !== window.top) {
    document.documentElement.dataset.embedded = 'true';
}

const root = document.documentElement;
const scene = document.getElementById('scene');
const sunW = document.getElementById('sunWrap');
const moonW = document.getElementById('moonWrap');
const clockDigits = document.getElementById('clockDigits');
const clockPeriod = document.getElementById('clockPeriod');
const clockDate = document.getElementById('clockDate');
const greetEl = document.getElementById('greeting');
const seasonTint = document.getElementById('seasonTint');

/* ══════════════════════════════════════════
   SETTINGS & SHARED MOTION SYNC
   ══════════════════════════════════════════ */
const SETTINGS_KEY = 'daynight_settings';
const MOTION_KEY = 'daily_websites_museum_motion_v4';
const INTRO_SEEN_KEY = 'clocktime33_intro_seen_v1';

const DEFAULTS = {
    timezone: 'Asia/Ho_Chi_Minh',
    is12h: false,
    showFireflies: true,
    sandboxMode: false,
    tempUnit: 'C',
    focusMode: false,
    theme: 'auto',
    seasonOverride: 'auto',
    holidayOverride: 'auto',
    language: 'en',
    fpsMode: 'auto',
    glassMode: 'vibrant'
};
let settings = { ...DEFAULTS };
let motionPaused = false;
let autoCycleActive = false;
let autoCycleHour = 5.7;
let displayedHour = null;
let simulatedLatencyMs = 0;
let debugMonthOverride = null;
let debugDateOverride = null;
let debugPhaseOverride = null;
let debugHolidayOverride = null;
let currentHolidayObj = null;
let currentHolidayId = null;
let latencyUnitScale = 1;
let activeSeasonUnits = 0;

const PHASE_ORDER = ['dawn', 'day', 'noon', 'afternoon', 'dusk', 'night', 'latenight'];
const THEMES = [
    { id: 'dawn', name: 'Misty Dawn', desc: 'Soft morning awakening', badge: 'Dawn', fixedH: 5.7 },
    { id: 'day', name: 'Clear Sky Morning', desc: 'Vibrant fresh daylight', badge: 'Day', fixedH: 8.8 },
    { id: 'noon', name: 'Golden Sun Noon', desc: 'Radiant midday focus', badge: 'Noon', fixedH: 12.0 },
    { id: 'afternoon', name: 'Warm Afternoon', desc: 'Gentle late-afternoon breeze', badge: 'Afternoon', fixedH: 15.5 },
    { id: 'dusk', name: 'Amber Twilight', desc: 'Warm sunset calm', badge: 'Dusk', fixedH: 18.4 },
    { id: 'night', name: 'Midnight Observatory', desc: 'Your evening escape', badge: 'Night', fixedH: 20.8 },
    { id: 'latenight', name: 'Deep Late Night', desc: 'Quiet hours under starlight', badge: 'Late Night', fixedH: 23.6 },
    { id: 'auto', name: 'Auto Dynamic Cycle', desc: 'Flows with the 24h real clock', badge: 'Auto', fixedH: null }
];

function getPhaseId(hf) {
    const h = ((hf % 24) + 24) % 24;
    if (h >= 4.6 && h < 7.2) return 'dawn';
    if (h >= 7.2 && h < 10.8) return 'day';
    if (h >= 10.8 && h < 14.0) return 'noon';
    if (h >= 14.0 && h < 17.2) return 'afternoon';
    if (h >= 17.2 && h < 19.6) return 'dusk';
    if (h >= 19.6 && h < 22.5) return 'night';
    return 'latenight';
}

function loadLocalSettings() {
    try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (raw) settings = { ...DEFAULTS, ...JSON.parse(raw) };
    } catch {
        settings = { ...DEFAULTS };
    }
    settings.sandboxMode = Boolean(settings.sandboxMode);
    if (!settings.sandboxMode) {
        settings.theme = 'auto';
        settings.seasonOverride = 'auto';
        settings.holidayOverride = 'auto';
    }
    try {
        motionPaused = localStorage.getItem(MOTION_KEY) === 'paused' ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
        motionPaused = false;
    }
}

function saveLocalSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {}
}

function applyUrlOverrides() {
    try {
        const params = new URLSearchParams(window.location.search);
        const qTheme = params.get('theme');
        if (qTheme && THEMES.some(t => t.id === qTheme)) {
            if (qTheme === 'auto') {
                settings.theme = 'auto';
            } else {
                settings.sandboxMode = true;
                settings.theme = qTheme;
            }
        }
        const qLang = params.get('lang');
        if (qLang === 'en' || qLang === 'vi' || qLang === 'th') settings.language = qLang;
        const qFocus = params.get('focus');
        if (qFocus === '1' || qFocus === 'true') settings.focusMode = true;
        else if (qFocus === '0' || qFocus === 'false') settings.focusMode = false;
    } catch {}
}

/* ── TIMEZONE DIRECTORY ── */
const TIMEZONES = [
    { id: 'Asia/Ho_Chi_Minh', label: 'Asia/Ho_Chi_Minh', city: 'Ha Noi', country: 'VN', gmt: '+7', offset: 7, lat: 21.0285, lon: 105.8542 },
    { id: 'Asia/Bangkok', label: 'Asia/Bangkok', city: 'Bangkok', country: 'TH', gmt: '+7', offset: 7, lat: 13.7563, lon: 100.5018 },
    { id: 'Asia/Tokyo', label: 'Asia/Tokyo', city: 'Tokyo', country: 'JP', gmt: '+9', offset: 9, lat: 35.6762, lon: 139.6503 },
    { id: 'Asia/Seoul', label: 'Asia/Seoul', city: 'Seoul', country: 'KR', gmt: '+9', offset: 9, lat: 37.5665, lon: 126.9780 },
    { id: 'Asia/Singapore', label: 'Asia/Singapore', city: 'Singapore', country: 'SG', gmt: '+8', offset: 8, lat: 1.3521, lon: 103.8198 },
    { id: 'Europe/London', label: 'Europe/London', city: 'London', country: 'UK', gmt: '+0', offset: 0, lat: 51.5074, lon: -0.1278 },
    { id: 'Europe/Paris', label: 'Europe/Paris', city: 'Paris', country: 'FR', gmt: '+1', offset: 1, lat: 48.8566, lon: 2.3522 },
    { id: 'America/New_York', label: 'America/New_York', city: 'New York', country: 'US', gmt: '-5', offset: -5, lat: 40.7128, lon: -74.0060 },
    { id: 'America/Los_Angeles', label: 'America/Los_Angeles', city: 'Los Angeles', country: 'US', gmt: '-8', offset: -8, lat: 34.0522, lon: -118.2437 },
    { id: 'Australia/Sydney', label: 'Australia/Sydney', city: 'Sydney', country: 'AU', gmt: '+11', offset: 11, lat: -33.8688, lon: 151.2093 }
];

let currentTimezoneObj = TIMEZONES[0];
let currentOffset = currentTimezoneObj.offset;
let currentSeason = '';
let weatherLat = currentTimezoneObj.lat, weatherLon = currentTimezoneObj.lon;
let cachedTempC = 28;

/* ── POINTER & TOUCH TRACKING (Gentle Firefly attraction + release decay) ── */
const FIREFLY_MAX_SPEED = 0.42;
const FIREFLY_PULL_STRENGTH = 0.0014;
const FIREFLY_ATTRACTION_RADIUS = 210;
const FIREFLY_ORBIT_STRENGTH = 0.35;

let mouseX = -1, mouseY = -1, mouseActive = false;
let pointerReleaseTimer = 0;

function activatePointerAttraction(cx, cy, autoReleaseMs = 0) {
    if (typeof cx === 'number' && typeof cy === 'number') {
        mouseX = cx;
        mouseY = cy;
    }
    mouseActive = true;
    clearTimeout(pointerReleaseTimer);
    if (autoReleaseMs > 0) {
        pointerReleaseTimer = setTimeout(() => {
            mouseActive = false;
        }, autoReleaseMs);
    }
}

function schedulePointerRelease(delayMs = 220) {
    clearTimeout(pointerReleaseTimer);
    if (delayMs <= 0) {
        mouseActive = false;
        return;
    }
    pointerReleaseTimer = setTimeout(() => {
        mouseActive = false;
    }, delayMs);
}

document.addEventListener('pointermove', (e) => {
    activatePointerAttraction(e.clientX, e.clientY, e.pointerType === 'touch' ? 900 : 2800);
}, { passive: true });
document.addEventListener('pointerdown', (e) => {
    activatePointerAttraction(e.clientX, e.clientY, e.pointerType === 'touch' ? 900 : 0);
}, { passive: true });
document.addEventListener('touchstart', (e) => {
    const touch = e.touches && e.touches[0];
    if (touch) activatePointerAttraction(touch.clientX, touch.clientY, 900);
}, { passive: true });
document.addEventListener('touchmove', (e) => {
    const touch = e.touches && e.touches[0];
    if (touch) activatePointerAttraction(touch.clientX, touch.clientY, 900);
}, { passive: true });
document.addEventListener('pointerup', () => schedulePointerRelease(220), { passive: true });
document.addEventListener('pointercancel', () => schedulePointerRelease(160), { passive: true });
document.addEventListener('touchend', () => schedulePointerRelease(220), { passive: true });
document.addEventListener('touchcancel', () => schedulePointerRelease(160), { passive: true });
document.addEventListener('pointerleave', () => schedulePointerRelease(0));

/* ══════════════════════════════════════════
   CACHED CANVAS DIMENSIONS (Zero offsetWidth in RAF)
   ══════════════════════════════════════════ */
const sCvs = document.getElementById('starsCanvas'), sCtx = sCvs.getContext('2d');
const pCvs = document.getElementById('particlesCanvas'), pCtx = pCvs.getContext('2d');
const sCvs2 = document.getElementById('seasonCanvas'), sCtx2 = sCvs2.getContext('2d');

let starsW = 0, starsH = 0;
let partsW = 0, partsH = 0;
let seasonW = 0, seasonH = 0;

function getDpr() {
    return Math.min(window.devicePixelRatio || 1, 2);
}

function getParticleDpr() {
    return 1;
}

function getStarDpr() {
    return 1;
}

/* ── SEASONAL & REAL-TIME / SANDBOX CALENDAR HELPERS ── */
function getEffectiveDate() {
    const d = new Date();
    const utcTime = d.getTime() + (d.getTimezoneOffset() * 60000);
    const targetDate = new Date(utcTime + (3600000 * currentOffset));
    if (debugDateOverride) {
        const plain = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(debugDateOverride).trim());
        if (plain) {
            targetDate.setFullYear(Number(plain[1]), Number(plain[2]) - 1, Number(plain[3]));
        } else {
            const parsed = new Date(debugDateOverride);
            if (!Number.isNaN(parsed.getTime())) {
                return parsed;
            }
        }
    }
    return targetDate;
}

function getSeason(month) {
    if (month >= 2 && month <= 4) return 'Spring';
    if (month >= 5 && month <= 7) return 'Summer';
    if (month >= 8 && month <= 10) return 'Autumn';
    return 'Winter';
}

function getEffectiveSeason(dateObj) {
    if (settings.sandboxMode && settings.seasonOverride && settings.seasonOverride !== 'auto') {
        return settings.seasonOverride;
    }
    const m = debugMonthOverride !== null ? debugMonthOverride : dateObj.getMonth();
    return getSeason(m);
}

function getEffectiveHoliday(dateObj) {
    if (!window.DayNightHolidays?.resolveActiveHoliday) return null;
    if (debugHolidayOverride !== null) {
        return window.DayNightHolidays.resolveActiveHoliday(dateObj, debugHolidayOverride);
    }
    const mode = settings.sandboxMode ? (settings.holidayOverride || 'auto') : 'auto';
    return window.DayNightHolidays.resolveActiveHoliday(dateObj, mode);
}

function getEffectiveThemeId(visualHour) {
    if (debugPhaseOverride) return debugPhaseOverride;
    if (autoCycleActive && typeof visualHour === 'number') return getPhaseId(visualHour);
    if (settings.sandboxMode && settings.theme && settings.theme !== 'auto') return settings.theme;
    if (typeof visualHour === 'number' && !Number.isNaN(visualHour)) return getPhaseId(visualHour);
    const d = getEffectiveDate();
    return getPhaseId(d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600);
}

const seasonSpriteCache = {};

function createLeafSpriteCanvas(targetSize = 64) {
    const size = targetSize === 96 ? 64 : targetSize;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.translate(size * 0.5, size * 0.5);
    const scale = size / 96;
    if (scale !== 1) ctx.scale(scale, scale);
    return { canvas, ctx };
}

function drawSpringPetalSprite(palette) {
    const { canvas, ctx } = createLeafSpriteCanvas(96);
    ctx.save();
    ctx.rotate(palette.tilt || 0);

    // Asymmetric curved sakura blossom petal with apical V-notch
    ctx.beginPath();
    ctx.moveTo(0, 27);
    ctx.bezierCurveTo(-18, 17, -27, -2, -17, -25);
    ctx.bezierCurveTo(-11, -31, -4, -27, 0, -20);
    ctx.bezierCurveTo(4, -27, 11, -31, 17, -25);
    ctx.bezierCurveTo(27, -2, 18, 17, 0, 27);
    ctx.closePath();

    const grad = ctx.createRadialGradient(0, -14, 3, 0, 14, 42);
    grad.addColorStop(0, palette.tip);
    grad.addColorStop(0.42, palette.mid);
    grad.addColorStop(0.82, palette.base);
    grad.addColorStop(1, palette.claw);
    ctx.fillStyle = grad;
    ctx.fill();

    // Soft translucent petal veins radiating from claw
    ctx.strokeStyle = palette.vein;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.1;
    const veinAngles = [-0.42, -0.2, 0, 0.2, 0.42];
    for (const a of veinAngles) {
        ctx.beginPath();
        ctx.moveTo(0, 24);
        ctx.quadraticCurveTo(Math.sin(a) * 14, 2, Math.sin(a) * 20, -19);
        ctx.stroke();
    }

    // Subtle sunlit edge sheen
    ctx.strokeStyle = 'rgba(255, 250, 252, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.bezierCurveTo(-24, -4, -17, 14, -2, 24);
    ctx.stroke();
    ctx.restore();
    return canvas;
}

function drawSpringLeafSprite(palette) {
    const { canvas, ctx } = createLeafSpriteCanvas(96);
    // Petiole stem
    ctx.strokeStyle = palette.stem;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 21);
    ctx.quadraticCurveTo(-1, 28, -2, 34);
    ctx.stroke();

    // Ovate-acuminate young spring blade
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.bezierCurveTo(-20, 14, -22, -10, 1, -29);
    ctx.bezierCurveTo(22, -10, 19, 14, 0, 22);
    ctx.closePath();

    const grad = ctx.createLinearGradient(-16, -24, 18, 22);
    grad.addColorStop(0, palette.light);
    grad.addColorStop(0.5, palette.mid);
    grad.addColorStop(1, palette.dark);
    ctx.fillStyle = grad;
    ctx.fill();

    // Backlit dual-tone lamina split along curved midrib
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(1, -30);
    ctx.quadraticCurveTo(2, 0, 0, 24);
    ctx.lineTo(26, 24);
    ctx.lineTo(26, -30);
    ctx.closePath();
    ctx.fillStyle = palette.shade;
    ctx.fill();
    ctx.restore();

    // Curved midrib & 4 pairs of alternating arcuate lateral veins
    ctx.strokeStyle = palette.vein;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.quadraticCurveTo(2, -2, 1, -26);
    ctx.stroke();

    ctx.lineWidth = 0.85;
    for (let i = 0; i < 4; i++) {
        const y0 = 13 - i * 8.5;
        const span = 12 - i * 2.1;
        ctx.beginPath();
        ctx.moveTo(0.8, y0);
        ctx.quadraticCurveTo(-span * 0.55, y0 - 3, -span, y0 - 7);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(1, y0 - 2.2);
        ctx.quadraticCurveTo(span * 0.55, y0 - 5, span * 0.92, y0 - 9);
        ctx.stroke();
    }
    return canvas;
}

function drawSummerLeafSprite(palette) {
    const { canvas, ctx } = createLeafSpriteCanvas(96);
    const w = palette.lanceolate ? 14 : 21;

    // Curved petiole stem
    ctx.strokeStyle = palette.stem;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 23);
    ctx.quadraticCurveTo(1.5, 29, -1, 35);
    ctx.stroke();

    // Smooth undulating/crenate margin (6 curved segments per side)
    ctx.beginPath();
    ctx.moveTo(0, 24);
    const leftPts = [
        [-w * 0.72, 20, -w * 0.96, 12],
        [-w * 1.06, 6, -w * 0.98, 0],
        [-w * 1.02, -6, -w * 0.84, -12],
        [-w * 0.72, -17, -w * 0.52, -22],
        [-w * 0.36, -26, -w * 0.16, -29],
        [-w * 0.06, -31, 0, -32]
    ];
    for (const [cx, cy, ex, ey] of leftPts) {
        ctx.quadraticCurveTo(cx, cy, ex, ey);
    }
    const rightPts = [
        [w * 0.06, -31, w * 0.16, -29],
        [w * 0.36, -26, w * 0.52, -22],
        [w * 0.72, -17, w * 0.84, -12],
        [w * 1.02, -6, w * 0.98, 0],
        [w * 1.06, 6, w * 0.96, 12],
        [w * 0.72, 20, 0, 24]
    ];
    for (const [cx, cy, ex, ey] of rightPts) {
        ctx.quadraticCurveTo(cx, cy, ex, ey);
    }
    ctx.closePath();

    const grad = ctx.createLinearGradient(-w, -30, w, 24);
    grad.addColorStop(0, palette.light);
    grad.addColorStop(0.45, palette.mid);
    grad.addColorStop(1, palette.dark);
    ctx.fillStyle = grad;
    ctx.fill();

    // Specular sunlit highlight on upper-left lamina
    ctx.save();
    ctx.clip();
    const spec = ctx.createRadialGradient(-w * 0.35, -10, 2, -w * 0.3, -8, w * 0.9);
    spec.addColorStop(0, 'rgba(255, 255, 220, 0.28)');
    spec.addColorStop(1, 'rgba(255, 255, 220, 0)');
    ctx.fillStyle = spec;
    ctx.fillRect(-32, -36, 64, 70);
    ctx.restore();

    // S-curved midrib & 5 tapering lateral vein pairs
    ctx.strokeStyle = palette.vein;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.bezierCurveTo(-2, 8, 2.5, -8, 0, -29);
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
        const y0 = 15 - i * 8.2;
        const reach = w * (0.82 - i * 0.11);
        ctx.lineWidth = 1.1 - i * 0.12;
        ctx.beginPath();
        ctx.moveTo(0, y0);
        ctx.quadraticCurveTo(-reach * 0.55, y0 - 3, -reach, y0 - 7);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, y0 - 2);
        ctx.quadraticCurveTo(reach * 0.55, y0 - 5, reach, y0 - 9);
        ctx.stroke();
    }
    return canvas;
}

function drawAutumnMapleSprite(palette) {
    const { canvas, ctx } = createLeafSpriteCanvas(96);

    // Curved petiole stem
    ctx.strokeStyle = palette.stem;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 17);
    ctx.quadraticCurveTo(1.5, 25, -1.5, 34);
    ctx.stroke();

    // Curved 5-lobe maple silhouette (exclusively bezierCurveTo / quadraticCurveTo + U-shaped sinuses)
    ctx.beginPath();
    ctx.moveTo(0, 18);
    // Left basal lobe
    ctx.bezierCurveTo(-6, 19, -15, 22, -21, 16);
    ctx.bezierCurveTo(-18, 12, -16, 9, -18, 6);
    // Left lateral sinus -> left lateral lobe
    ctx.bezierCurveTo(-24, 5, -31, 0, -33, -7);
    ctx.bezierCurveTo(-27, -7, -23, -10, -20, -14);
    // Upper-left U-sinus -> central apical lobe
    ctx.bezierCurveTo(-15, -11, -11, -13, -10, -18);
    ctx.bezierCurveTo(-8, -25, -4, -31, 0, -35);
    ctx.bezierCurveTo(4, -31, 8, -25, 10, -18);
    // Upper-right U-sinus -> right lateral lobe
    ctx.bezierCurveTo(11, -13, 15, -11, 20, -14);
    ctx.bezierCurveTo(23, -10, 27, -7, 33, -7);
    ctx.bezierCurveTo(31, 0, 24, 5, 18, 6);
    // Right basal lobe
    ctx.bezierCurveTo(16, 9, 18, 12, 21, 16);
    ctx.bezierCurveTo(15, 22, 6, 19, 0, 18);
    ctx.closePath();

    const grad = ctx.createRadialGradient(-4, -8, 4, 0, 2, 36);
    grad.addColorStop(0, palette.core);
    grad.addColorStop(0.55, palette.mid);
    grad.addColorStop(1, palette.edge);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(60, 15, 5, 0.28)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // 5 palmate primary veins + secondary forks
    ctx.strokeStyle = palette.vein;
    ctx.lineCap = 'round';
    const lobeTips = [
        [0, -31, 1.4],
        [-28, -6, 1.15],
        [28, -6, 1.15],
        [-17, 15, 0.95],
        [17, 15, 0.95]
    ];
    for (const [tx, ty, lw] of lobeTips) {
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(0, 15);
        ctx.quadraticCurveTo(tx * 0.45, (15 + ty) * 0.45, tx, ty);
        ctx.stroke();

        // Secondary vein fork
        ctx.lineWidth = lw * 0.65;
        ctx.beginPath();
        ctx.moveTo(tx * 0.52, 15 + (ty - 15) * 0.52);
        ctx.quadraticCurveTo(tx * 0.65 - ty * 0.14, (15 + ty) * 0.42, tx * 0.85 - ty * 0.12, ty * 0.72);
        ctx.stroke();
    }
    return canvas;
}

function drawAutumnOakSprite(palette) {
    const { canvas, ctx } = createLeafSpriteCanvas(96);

    ctx.strokeStyle = palette.stem;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 23);
    ctx.quadraticCurveTo(-1, 29, -2, 35);
    ctx.stroke();

    // Rounded alternating sinus oak lobes via bezierCurveTo
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.bezierCurveTo(-10, 22, -13, 15, -8, 12);
    ctx.bezierCurveTo(-19, 10, -23, 2, -13, -1);
    ctx.bezierCurveTo(-23, -5, -22, -15, -11, -16);
    ctx.bezierCurveTo(-15, -24, -7, -32, 0, -33);
    ctx.bezierCurveTo(7, -32, 15, -24, 11, -16);
    ctx.bezierCurveTo(22, -15, 23, -5, 13, -1);
    ctx.bezierCurveTo(23, 2, 19, 10, 8, 12);
    ctx.bezierCurveTo(13, 15, 10, 22, 0, 24);
    ctx.closePath();

    const grad = ctx.createLinearGradient(-18, -30, 18, 24);
    grad.addColorStop(0, palette.core);
    grad.addColorStop(0.55, palette.mid);
    grad.addColorStop(1, palette.edge);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(58, 22, 8, 0.25)';
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Central midrib + lateral veins into each lobe
    ctx.strokeStyle = palette.vein;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 23);
    ctx.quadraticCurveTo(1, -3, 0, -30);
    ctx.stroke();

    ctx.lineWidth = 0.9;
    const oakVeins = [[-14, -10], [14, -10], [-15, 2], [15, 2], [-9, 14], [9, 14]];
    for (const [vx, vy] of oakVeins) {
        ctx.beginPath();
        ctx.moveTo(0, vy + 5);
        ctx.quadraticCurveTo(vx * 0.5, vy + 1, vx, vy);
        ctx.stroke();
    }
    return canvas;
}

function drawWinterCrystalSprite(tint) {
    const { canvas, ctx } = createLeafSpriteCanvas(96);
    const r = 32;
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 24);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    glow.addColorStop(0.45, 'rgba(207, 239, 255, 0.25)');
    glow.addColorStop(1, 'rgba(207, 239, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = tint;
    ctx.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 3);
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.stroke();

        // 2 pairs of angled dendritic barbs per arm
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -13); ctx.lineTo(-7, -20);
        ctx.moveTo(0, -13); ctx.lineTo(7, -20);
        ctx.moveTo(0, -22); ctx.lineTo(-5, -27);
        ctx.moveTo(0, -22); ctx.lineTo(5, -27);
        ctx.stroke();
        ctx.restore();
    }
    return canvas;
}

function drawWinterFluffSprite(innerColor) {
    const { canvas, ctx } = createLeafSpriteCanvas(96);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.48, 'rgba(220, 245, 255, 0.45)');
    g.addColorStop(1, 'rgba(220, 245, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    return canvas;
}

function getSeasonSprites(season) {
    if (seasonSpriteCache[season]) return seasonSpriteCache[season];
    let sprites = [];
    if (season === 'Spring') {
        sprites = [
            { canvas: drawSpringPetalSprite({ tip: '#fff7f9', mid: '#f9b4cc', base: '#ee88ad', claw: '#d95c89', vein: 'rgba(205, 85, 130, 0.28)', tilt: -0.08 }), kind: 'petal' },
            { canvas: drawSpringPetalSprite({ tip: '#fffafd', mid: '#ffc7da', base: '#f49cbb', claw: '#e06b95', vein: 'rgba(210, 95, 140, 0.25)', tilt: 0.1 }), kind: 'petal' },
            { canvas: drawSpringPetalSprite({ tip: '#fff3f6', mid: '#f7a6c2', base: '#e5769d', claw: '#c94c79', vein: 'rgba(190, 70, 115, 0.26)', tilt: 0 }), kind: 'petal' },
            { canvas: drawSpringLeafSprite({ light: '#c5e898', mid: '#8fd276', dark: '#5aa64a', shade: 'rgba(42, 115, 42, 0.22)', stem: '#6a9e48', vein: 'rgba(235, 250, 200, 0.55)' }), kind: 'leaf' },
            { canvas: drawSpringLeafSprite({ light: '#d6f0a8', mid: '#7ec868', dark: '#48943c', shade: 'rgba(34, 96, 34, 0.24)', stem: '#5d8e3e', vein: 'rgba(240, 255, 210, 0.52)' }), kind: 'leaf' }
        ];
    } else if (season === 'Summer') {
        sprites = [
            { canvas: drawSummerLeafSprite({ lanceolate: false, light: '#b4dc78', mid: '#549632', dark: '#27591a', stem: '#4c7524', vein: 'rgba(215, 240, 160, 0.52)' }), kind: 'leaf' },
            { canvas: drawSummerLeafSprite({ lanceolate: false, light: '#8ed18c', mid: '#3a8c45', dark: '#184d23', stem: '#386b35', vein: 'rgba(200, 245, 200, 0.48)' }), kind: 'leaf' },
            { canvas: drawSummerLeafSprite({ lanceolate: true, light: '#c8d65a', mid: '#6ca334', dark: '#2e5c1b', stem: '#5c7c22', vein: 'rgba(235, 245, 165, 0.52)' }), kind: 'leaf' },
            { canvas: drawSummerLeafSprite({ lanceolate: true, light: '#9bd87a', mid: '#45963e', dark: '#1f5925', stem: '#3f7634', vein: 'rgba(215, 245, 195, 0.48)' }), kind: 'leaf' }
        ];
    } else if (season === 'Autumn') {
        sprites = [
            { canvas: drawAutumnMapleSprite({ core: '#ff8a65', mid: '#d8361c', edge: '#6e0f05', stem: '#5d2614', vein: 'rgba(255, 210, 175, 0.45)' }), kind: 'maple' },
            { canvas: drawAutumnMapleSprite({ core: '#ffd54f', mid: '#ef6c00', edge: '#9e2a0b', stem: '#6d3512', vein: 'rgba(255, 236, 170, 0.48)' }), kind: 'maple' },
            { canvas: drawAutumnMapleSprite({ core: '#ffe082', mid: '#e68a1e', edge: '#8d4512', stem: '#6b3e18', vein: 'rgba(255, 240, 190, 0.45)' }), kind: 'maple' },
            { canvas: drawAutumnOakSprite({ core: '#ffb74d', mid: '#d84315', edge: '#5d3020', stem: '#4d281a', vein: 'rgba(255, 224, 178, 0.42)' }), kind: 'oak' },
            { canvas: drawAutumnOakSprite({ core: '#ffcc80', mid: '#b85d19', edge: '#5a2e16', stem: '#4a2614', vein: 'rgba(255, 230, 195, 0.40)' }), kind: 'oak' }
        ];
    } else {
        sprites = [
            { canvas: drawWinterCrystalSprite('#ffffff'), kind: 'crystal' },
            { canvas: drawWinterCrystalSprite('#d6f3ff'), kind: 'crystal' },
            { canvas: drawWinterFluffSprite('rgba(255, 255, 255, 0.95)'), kind: 'fluff' },
            { canvas: drawWinterFluffSprite('rgba(235, 248, 255, 0.92)'), kind: 'fluff' }
        ];
    }
    seasonSpriteCache[season] = sprites;
    return sprites;
}

let seasonParts = [];
let seasonDpr = 1;

function getTargetSeasonBaseCount(season) {
    return season === 'Winter' ? 64 : 38;
}

function initSeasonParticles(season) {
    seasonDpr = getParticleDpr();
    seasonW = sCvs2.offsetWidth || window.innerWidth;
    seasonH = sCvs2.offsetHeight || window.innerHeight;
    sCvs2.width = Math.floor(seasonW * seasonDpr);
    sCvs2.height = Math.floor(seasonH * seasonDpr);
    sCtx2.setTransform(seasonDpr, 0, 0, seasonDpr, 0, 0);

    seasonParts = [];
    const sprites = getSeasonSprites(season);
    const baseCount = getTargetSeasonBaseCount(season);
    const mobileScale = seasonW <= 720 ? 0.72 : 1;
    const modeScale = settings.fpsMode === 'eco' ? 0.35 : (settings.fpsMode === 'high' ? 1.0 : 0.65);
    const count = Math.max(10, Math.round(baseCount * modeScale * mobileScale));
    for (let i = 0; i < count; i++) {
        const isCrystal = season === 'Winter' && i % 4 === 0;
        let spriteIdx;
        if (season === 'Winter') {
            spriteIdx = isCrystal ? (i % 2) : (2 + (i % 2));
        } else if (season === 'Spring') {
            // 70% sakura petals, 30% young spring leaves
            spriteIdx = (i % 10 < 7) ? (i % 3) : (3 + (i % 2));
        } else {
            spriteIdx = i % sprites.length;
        }
        seasonParts.push({
            x: Math.random() * seasonW,
            y: Math.random() * seasonH,
            vx: (Math.random() - 0.5) * (season === 'Winter' ? 0.85 : 1.35),
            vy: season === 'Winter' ? (0.45 + Math.random() * 1.45) : (0.55 + Math.random() * 1.45),
            size: season === 'Winter'
                ? (isCrystal ? 3.2 + Math.random() * 1.8 : 1.8 + Math.random() * 2.2)
                : (3.0 + Math.random() * 2.4),
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * (season === 'Winter' ? 0.03 : 0.042),
            swayOffset: Math.random() * Math.PI * 2,
            swaySpeed: 0.0007 + Math.random() * 0.0018,
            swayAmp: season === 'Winter' ? (0.25 + Math.random() * 0.75) : (0.55 + Math.random() * 1.35),
            flutterPhase: Math.random() * Math.PI * 2,
            flutterSpeed: season === 'Winter' ? (isCrystal ? 0.015 + Math.random() * 0.02 : 0) : (0.028 + Math.random() * 0.042),
            alphaScale: 0.88 + Math.random() * 0.12,
            isCrystal,
            spriteIdx
        });
    }
}

function drawSeasonParticles(t, dayFade, dt) {
    sCtx2.clearRect(0, 0, seasonW, seasonH);
    const isWinter = currentSeason === 'Winter';
    if (!isWinter && dayFade < 0.02) {
        activeSeasonUnits = 0;
        return;
    }

    // Winter keeps falling softly at night with automatically reduced active units until sunrise
    const nightUnitFactor = isWinter ? (0.42 + 0.58 * dayFade) : 1;
    const maxAllowed = seasonParts.length;
    const drawCount = Math.max(isWinter ? 10 : 0, Math.min(maxAllowed, Math.round(maxAllowed * nightUnitFactor * latencyUnitScale)));
    activeSeasonUnits = drawCount;
    if (drawCount <= 0) return;

    const sprites = getSeasonSprites(currentSeason || 'Spring');
    const baseAlpha = isWinter ? (0.42 + 0.58 * Math.min(1, dayFade * 1.6)) : Math.min(1, dayFade * 2);
    const windDrift = isWinter ? 0 : Math.sin(t * 0.00038) * 0.32;

    for (let i = 0; i < drawCount; i++) {
        const p = seasonParts[i];
        p.y += p.vy * dt;
        p.x += (Math.sin(t * p.swaySpeed + p.swayOffset) * p.swayAmp + p.vx + windDrift) * dt;
        p.angle += (p.spin + Math.cos(t * p.swaySpeed + p.swayOffset) * 0.022) * dt;
        p.flutterPhase += p.flutterSpeed * dt;

        if (p.y > seasonH + 34) { p.y = -34; p.x = Math.random() * seasonW; }
        if (p.x > seasonW + 34) p.x = -34;
        if (p.x < -34) p.x = seasonW + 34;

        const sprite = sprites[p.spriteIdx]?.canvas || sprites[0].canvas;
        const drawSize = isWinter ? (p.isCrystal ? p.size * 3.8 : p.size * 3.2) : (p.size * 5.2);
        const cosA = Math.cos(p.angle);
        const sinA = Math.sin(p.angle);
        let scX = seasonDpr;
        let scY = seasonDpr;
        if (!isWinter || p.isCrystal) {
            const cosF = Math.cos(p.flutterPhase);
            scX = seasonDpr * (cosF >= 0 ? 1 : -1) * Math.max(0.18, Math.abs(cosF));
            scY = seasonDpr * (0.88 + 0.12 * Math.sin(p.flutterPhase * 2));
            sCtx2.globalAlpha = baseAlpha * p.alphaScale * (0.85 + 0.15 * Math.abs(cosF));
        } else {
            sCtx2.globalAlpha = baseAlpha * p.alphaScale;
        }
        sCtx2.setTransform(cosA * scX, sinA * scX, -sinA * scY, cosA * scY, p.x * seasonDpr, p.y * seasonDpr);
        sCtx2.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
    }
    sCtx2.setTransform(seasonDpr, 0, 0, seasonDpr, 0, 0);
    sCtx2.globalAlpha = 1;
}

/* ══════════════════════════════════════════
   WEATHER WIDGET (Safe textContent Updates)
   ══════════════════════════════════════════ */
const weatherCodeBadge = document.getElementById('weatherCodeBadge');
const weatherTemp = document.getElementById('weatherTemp');
const weatherDesc = document.getElementById('weatherDesc');
const weatherCity = document.getElementById('weatherCity');

function getWeatherCodeLabel(code, isDay) {
    if (code === 0) return isDay ? 'SUN' : 'CLR';
    if (code <= 3) return 'CLD';
    if (code <= 48) return 'FOG';
    if (code <= 67 || (code >= 80 && code <= 82)) return 'RAIN';
    if (code <= 77 || (code >= 85 && code <= 86)) return 'SNOW';
    if (code <= 99) return 'STRM';
    return 'CLR';
}

function wmoDesc(code) {
    if (code === 0) return 'Clear Sky';
    if (code === 1) return 'Mainly Clear';
    if (code === 2) return 'Partly Cloudy';
    if (code === 3) return 'Overcast';
    if (code <= 48) return 'Foggy';
    if (code <= 57) return 'Drizzle';
    if (code <= 67) return 'Rain';
    if (code <= 77) return 'Snow';
    if (code <= 82) return 'Rain Showers';
    if (code <= 86) return 'Snow Showers';
    if (code <= 99) return 'Thunderstorm';
    return 'Clear Sky';
}

function updateTempDisplay(tempC) {
    cachedTempC = tempC;
    if (!weatherTemp) return;
    if (settings.tempUnit === 'F') {
        weatherTemp.textContent = `${Math.round((tempC * 9 / 5) + 32)}°F`;
    } else {
        weatherTemp.textContent = `${Math.round(tempC)}°C`;
    }
}

async function fetchWeather(lat, lon) {
    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day`;
        const res = await fetch(url);
        const data = await res.json();
        if (data.current) {
            updateTempDisplay(data.current.temperature_2m);
            if (weatherDesc) weatherDesc.textContent = wmoDesc(data.current.weather_code);
            if (weatherCodeBadge) weatherCodeBadge.textContent = getWeatherCodeLabel(data.current.weather_code, data.current.is_day === 1);
            if (weatherCity) weatherCity.textContent = `${currentTimezoneObj.city}, ${currentTimezoneObj.country}`;
        }
    } catch {
        updateTempDisplay(28);
        if (weatherDesc) weatherDesc.textContent = 'Clear Sky';
        if (weatherCodeBadge) weatherCodeBadge.textContent = 'CLR';
        if (weatherCity) weatherCity.textContent = `${currentTimezoneObj.city}, ${currentTimezoneObj.country}`;
    }
}

/* ══════════════════════════════════════════
   COLOR PALETTE FOR 24H CYCLE
   ══════════════════════════════════════════ */
const P = [
    {h:0, skyT:[11,9,40], skyM:[22,17,66], skyB:[38,26,98], rad:'radial-gradient(ellipse at 50% 90%,rgba(65,45,135,.42) 0%,transparent 68%)', haze:'rgba(60,38,120,.08)', l1:[[71,43,132], [50,28,100]], l2:[[57,32,111], [40,20,84]], l3:[[44,22,90], [28,13,64]], l4:[[30,14,65], [19,8,46]], l5:[[19,7,45], [10,4,27]], gnd:[7,3,20], star:1, rayC:'rgba(100,80,180,0)', rayOp:0, hor:[75,48,130], horOp:.2, greet:'GOOD NIGHT'},
    {h:4.5, skyT:[28,20,70], skyM:[65,40,95], skyB:[115,65,115], rad:'radial-gradient(ellipse at 50% 95%,rgba(160,90,110,.25) 0%,transparent 60%)', haze:'rgba(100,50,80,.06)', l1:[[105,65,115], [52,32,78]], l2:[[85,50,95], [42,26,65]], l3:[[65,38,75], [32,20,50]], l4:[[48,28,58], [22,14,38]], l5:[[32,18,42], [15,10,26]], gnd:[15,10,26], star:.35, rayC:'rgba(200,120,80,.08)', rayOp:.2, hor:[160,80,105], horOp:.35, greet:'EARLY MORNING'},
    {h:5.8, skyT:[90,145,215], skyM:[195,145,145], skyB:[255,185,115], rad:'radial-gradient(ellipse at 50% 90%,rgba(255,180,90,.38) 0%,transparent 55%)', haze:'rgba(255,190,130,.08)', l1:[[245,190,150], [150,115,95]], l2:[[200,150,125], [115,90,80]], l3:[[150,115,95], [80,70,68]], l4:[[105,80,72], [52,52,52]], l5:[[68,52,48], [35,38,40]], gnd:[35,38,40], star:0, rayC:'rgba(255,200,100,.25)', rayOp:.65, hor:[255,170,75], horOp:.75, greet:'GOOD MORNING'},
    {h:8, skyT:[55,160,240], skyM:[110,195,248], skyB:[175,225,250], rad:'radial-gradient(ellipse at 50% 80%,rgba(190,225,255,.22) 0%,transparent 60%)', haze:'rgba(160,200,240,.04)', l1:[[230,240,255], [95,160,185]], l2:[[200,225,245], [70,138,160]], l3:[[160,200,235], [50,112,135]], l4:[[115,168,200], [36,90,110]], l5:[[75,132,155], [25,65,80]], gnd:[28,70,85], star:0, rayC:'rgba(255,240,180,.05)', rayOp:.1, hor:[170,212,250], horOp:.1, greet:'GOOD MORNING'},
    {h:12, skyT:[18,130,230], skyM:[50,168,245], skyB:[105,198,250], rad:'radial-gradient(ellipse at 50% 20%,rgba(255,250,210,.18) 0%,transparent 50%)', haze:'rgba(140,195,248,.03)', l1:[[245,250,255], [75,150,188]], l2:[[210,232,250], [50,128,162]], l3:[[170,208,240], [32,102,138]], l4:[[122,168,205], [20,80,108]], l5:[[75,128,158], [14,60,85]], gnd:[14,60,85], star:0, rayC:'rgba(255,245,190,.12)', rayOp:.2, hor:[135,195,245], horOp:.05, greet:'GOOD AFTERNOON'},
    {h:15, skyT:[35,145,235], skyM:[75,178,248], skyB:[130,205,250], rad:'radial-gradient(ellipse at 50% 60%,rgba(215,225,255,.12) 0%,transparent 55%)', haze:'rgba(160,205,245,.03)', l1:[[242,245,255], [85,155,182]], l2:[[208,228,245], [60,132,158]], l3:[[168,202,235], [42,108,132]], l4:[[118,162,198], [28,85,105]], l5:[[70,122,152], [18,65,80]], gnd:[18,65,80], star:0, rayC:'rgba(255,240,180,.05)', rayOp:.1, hor:[148,200,245], horOp:.06, greet:'GOOD AFTERNOON'},
    {h:17, skyT:[68,135,208], skyM:[148,165,200], skyB:[215,188,158], rad:'radial-gradient(ellipse at 50% 85%,rgba(255,190,120,.24) 0%,transparent 55%)', haze:'rgba(230,190,150,.05)', l1:[[245,220,190], [128,128,142]], l2:[[220,195,170], [98,102,118]], l3:[[185,165,145], [70,78,92]], l4:[[138,128,118], [46,55,70]], l5:[[90,95,90], [32,42,50]], gnd:[32,42,50], star:0, rayC:'rgba(255,190,90,.15)', rayOp:.3, hor:[235,172,110], horOp:.32, greet:'GOOD AFTERNOON'},
    {h:18.5, skyT:[115,48,138], skyM:[198,75,95], skyB:[248,138,62], rad:'radial-gradient(ellipse at 50% 92%,rgba(255,140,45,.45) 0%,transparent 50%)', haze:'rgba(255,130,75,.08)', l1:[[245,150,105], [150,70,80]], l2:[[210,112,90], [108,46,70]], l3:[[170,80,70], [70,32,60]], l4:[[112,50,52], [42,18,46]], l5:[[70,28,38], [22,10,32]], gnd:[22,10,32], star:0, rayC:'rgba(255,150,55,.3)', rayOp:.85, hor:[248,108,38], horOp:.9, greet:'GOOD EVENING'},
    {h:20, skyT:[22,22,68], skyM:[65,40,78], skyB:[145,70,52], rad:'radial-gradient(ellipse at 50% 95%,rgba(165,70,35,.28) 0%,transparent 55%)', haze:'rgba(90,45,55,.05)', l1:[[128,80,110], [58,35,68]], l2:[[100,62,90], [40,26,55]], l3:[[76,48,72], [26,18,42]], l4:[[54,35,58], [18,12,32]], l5:[[35,22,40], [10,8,22]], gnd:[10,8,22], star:.3, rayC:'rgba(165,70,25,.08)', rayOp:.3, hor:[165,70,35], horOp:.45, greet:'GOOD EVENING'},
    {h:21.8, skyT:[11,9,40], skyM:[22,17,66], skyB:[38,26,98], rad:'radial-gradient(ellipse at 50% 90%,rgba(65,45,135,.42) 0%,transparent 68%)', haze:'rgba(60,38,120,.08)', l1:[[71,43,132], [50,28,100]], l2:[[57,32,111], [40,20,84]], l3:[[44,22,90], [28,13,64]], l4:[[30,14,65], [19,8,46]], l5:[[19,7,45], [10,4,27]], gnd:[7,3,20], star:1, rayC:'rgba(85,65,145,0)', rayOp:0, hor:[75,48,130], horOp:.2, greet:'GOOD EVENING'},
    {h:24, skyT:[11,9,40], skyM:[22,17,66], skyB:[38,26,98], rad:'radial-gradient(ellipse at 50% 90%,rgba(65,45,135,.42) 0%,transparent 68%)', haze:'rgba(60,38,120,.08)', l1:[[71,43,132], [50,28,100]], l2:[[57,32,111], [40,20,84]], l3:[[44,22,90], [28,13,64]], l4:[[30,14,65], [19,8,46]], l5:[[19,7,45], [10,4,27]], gnd:[7,3,20], star:1, rayC:'rgba(100,80,180,0)', rayOp:0, hor:[75,48,130], horOp:.2, greet:'GOOD NIGHT'}
];

const lerp = (a, b, t) => a + (b - a) * t;
const lerpA = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const lerpA2 = (a, b, t) => [lerpA(a[0], b[0], t), lerpA(a[1], b[1], t)];
const rgb = a => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;

function getC(hf) {
    let p = P[0], n = P[P.length - 1];
    for (let i = 0; i < P.length - 1; i++) {
        if (hf >= P[i].h && hf < P[i + 1].h) { p = P[i]; n = P[i + 1]; break; }
    }
    const t = (hf - p.h) / (n.h - p.h);
    const pick = (a, b) => t < 0.5 ? a : b;
    return {
        skyT: lerpA(p.skyT, n.skyT, t), skyM: lerpA(p.skyM, n.skyM, t), skyB: lerpA(p.skyB, n.skyB, t),
        rad: pick(p.rad, n.rad), haze: pick(p.haze, n.haze),
        l1: lerpA2(p.l1, n.l1, t), l2: lerpA2(p.l2, n.l2, t), l3: lerpA2(p.l3, n.l3, t),
        l4: lerpA2(p.l4, n.l4, t), l5: lerpA2(p.l5, n.l5, t), gnd: lerpA(p.gnd, n.gnd, t),
        star: lerp(p.star, n.star, t), rayC: pick(p.rayC, n.rayC), rayOp: lerp(p.rayOp, n.rayOp, t),
        hor: lerpA(p.hor, n.hor, t), horOp: lerp(p.horOp, n.horOp, t),
        greet: pick(p.greet, n.greet)
    };
}

/* ── Stars & Realistic Meteors Canvas (Offscreen Sprite Cached) ── */
let stars = [];
let starSprite = null;
let meteorHeadSprite = null;
let meteors = [];
let nextMeteorTs = 0;
let lastStarsRenderTs = 0;
let lastStarsHadContent = true;

function buildStarSprite() {
    const sc = document.createElement('canvas');
    sc.width = 16;
    sc.height = 16;
    const gctx = sc.getContext('2d');
    const g = gctx.createRadialGradient(8, 8, 0, 8, 8, 7.5);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.35, 'rgba(215,232,255,0.35)');
    g.addColorStop(1, 'rgba(215,232,255,0)');
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 16, 16);
    starSprite = sc;
}

function buildMeteorHeadSprite() {
    const sc = document.createElement('canvas');
    sc.width = 48;
    sc.height = 48;
    const gctx = sc.getContext('2d');
    const g = gctx.createRadialGradient(24, 24, 0, 24, 24, 23);
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.22, 'rgba(224, 246, 255, 0.85)');
    g.addColorStop(0.50, 'rgba(186, 230, 253, 0.34)');
    g.addColorStop(0.76, 'rgba(253, 224, 148, 0.12)');
    g.addColorStop(1, 'rgba(253, 224, 148, 0)');
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 48, 48);
    meteorHeadSprite = sc;
}

function initStars() {
    const dpr = getStarDpr();
    starsW = sCvs.offsetWidth || window.innerWidth;
    starsH = sCvs.offsetHeight || Math.floor(window.innerHeight * 0.70);
    sCvs.width = Math.floor(starsW * dpr);
    sCvs.height = Math.floor(starsH * dpr);
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!starSprite) buildStarSprite();
    if (!meteorHeadSprite) buildMeteorHeadSprite();
    lastStarsRenderTs = 0;
    lastStarsHadContent = true;

    stars = [];
    const mobileScale = starsW <= 720 ? 0.72 : 1;
    const baseMaxStars = settings.fpsMode === 'eco' ? 60 : (settings.fpsMode === 'high' ? 210 : 120);
    const maxStars = Math.max(36, Math.round(baseMaxStars * mobileScale));
    const starScale = settings.fpsMode === 'eco' ? 4800 : (settings.fpsMode === 'high' ? 2500 : 3600);
    const n = Math.min(maxStars, (starsW * starsH / starScale) | 0);
    for (let i = 0; i < n; i++) {
        stars.push({
            x: Math.random() * starsW,
            y: Math.random() * starsH,
            r: 0.5 + Math.random() * 1.7,
            ph: Math.random() * Math.PI * 2,
            sp: 0.4 + Math.random() * 1.8
        });
    }
}

function spawnMeteor(t, opts = {}) {
    if (!starsW || !starsH || meteors.length >= 3) return null;
    const now = Number.isFinite(t) ? t : performance.now();
    const delayMs = opts.delayMs || 0;
    const dir = opts.dir !== undefined ? opts.dir : (Math.random() < 0.78 ? -1 : 1);
    const angleDeg = opts.angleDeg !== undefined ? opts.angleDeg : (18 + Math.random() * 24);
    const rad = (angleDeg * Math.PI) / 180;
    const speed = opts.speed !== undefined ? opts.speed : (420 + Math.random() * 360); // px/s
    const startX = opts.x !== undefined ? opts.x : starsW * (dir < 0 ? (0.30 + Math.random() * 0.62) : (0.08 + Math.random() * 0.50));
    const startY = opts.y !== undefined ? opts.y : starsH * (0.04 + Math.random() * 0.30);
    const durationMs = opts.durationMs !== undefined ? opts.durationMs : (680 + Math.random() * 670);
    const bright = opts.bright !== undefined ? opts.bright : (Math.random() < 0.42);

    const meteor = {
        x: startX,
        y: startY,
        vx: dir * Math.cos(rad) * speed,
        vy: Math.sin(rad) * speed * (0.85 + Math.random() * 0.28),
        ay: 28 + Math.random() * 36,
        bornAt: now + delayMs,
        durationMs,
        wakeHoldMs: 280 + Math.random() * 180,
        size: bright ? (1.9 + Math.random() * 0.9) : (1.2 + Math.random() * 0.6),
        flickerSeed: Math.random() * 20,
        hasTerminalFlare: bright && Math.random() < 0.65,
        trail: [],
        sparks: [],
        sparkBudget: bright ? (3 + Math.floor(Math.random() * 3)) : 0
    };
    meteors.push(meteor);

    // Subtle 12% companion meteor along nearly parallel radiant vector
    if (!opts.isCompanion && Math.random() < 0.12 && meteors.length < 3) {
        spawnMeteor(now, {
            isCompanion: true,
            delayMs: 250 + Math.random() * 400,
            dir,
            angleDeg: angleDeg + (Math.random() - 0.5) * 3.5,
            speed: speed * (0.82 + Math.random() * 0.22),
            x: Math.max(starsW * 0.06, Math.min(starsW * 0.94, startX + (Math.random() - 0.5) * starsW * 0.14)),
            y: Math.max(starsH * 0.03, Math.min(starsH * 0.36, startY + (Math.random() - 0.5) * starsH * 0.08)),
            durationMs: durationMs * 0.85,
            bright: false
        });
    }
    return meteor;
}

function drawMeteors(t, dt, sOp) {
    if (!meteors.length) return;
    const sec = dt > 0 ? (dt * 16.6667) / 1000 : 0;
    const visMul = Math.min(1, Math.max(0.25, sOp));

    for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        if (t < m.bornAt) continue;

        const ageMs = t - m.bornAt;
        const p = ageMs / m.durationMs;

        if (ageMs > m.durationMs + m.wakeHoldMs) {
            meteors.splice(i, 1);
            continue;
        }

        const isActive = p <= 1;
        if (isActive && sec > 0) {
            m.vy += m.ay * sec;
            m.x += m.vx * sec;
            m.y += m.vy * sec;
            m.trail.push({ x: m.x, y: m.y, bornAt: t });
            if (m.trail.length > 26) m.trail.shift();

            if (m.sparkBudget > 0 && p > 0.22 && p < 0.86 && Math.random() < 0.34) {
                m.sparkBudget--;
                m.sparks.push({
                    x: m.x,
                    y: m.y,
                    vx: m.vx * 0.16 + (Math.random() - 0.5) * 44,
                    vy: m.vy * 0.16 + (Math.random() - 0.5) * 38,
                    life: 1,
                    r: 0.9 + Math.random() * 0.9
                });
            }
        } else if (m.trail.length === 0 && isActive) {
            m.trail.push({ x: m.x, y: m.y, bornAt: t });
        }

        // Physical atmospheric ablation curve: ignition -> flicker incandescence -> terminal flare -> burnout
        let headAlpha = 0;
        if (isActive) {
            if (p < 0.16) headAlpha = p / 0.16;
            else if (p < 0.68) headAlpha = 1;
            else headAlpha = Math.pow(Math.max(0, 1 - (p - 0.68) / 0.32), 1.65);

            const flicker = 0.88 + 0.12 * Math.sin(t * 0.045 + m.flickerSeed) * Math.cos(t * 0.023);
            const flare = m.hasTerminalFlare && p > 0.66 && p < 0.80
                ? 1 + 0.38 * Math.sin(((p - 0.66) / 0.14) * Math.PI)
                : 1;
            headAlpha = Math.min(1, headAlpha * flicker * flare) * visMul;
        }

        const wakeDecay = isActive ? visMul : Math.max(0, 1 - (ageMs - m.durationMs) / m.wakeHoldMs) * visMul * 0.72;

        // Multi-layer tapered curved trail
        if (m.trail.length >= 2 && wakeDecay > 0.01) {
            sCtx.lineCap = 'round';
            const nPts = m.trail.length;
            for (let k = 1; k < nPts; k++) {
                const pt0 = m.trail[k - 1];
                const pt1 = m.trail[k];
                const u = k / (nPts - 1);
                const ptFade = Math.max(0, 1 - (t - pt1.bornAt) / 360);
                const segAlpha = u * u * ptFade * wakeDecay;
                if (segAlpha <= 0.008) continue;

                // Soft outer ionized plasma wake (cool cyan-blue blending to warm trail)
                sCtx.strokeStyle = u > 0.45
                    ? `rgba(186, 230, 253, ${(segAlpha * 0.36).toFixed(3)})`
                    : `rgba(253, 224, 148, ${(segAlpha * 0.26).toFixed(3)})`;
                sCtx.lineWidth = Math.max(0.8, (1.4 + u * 3.8) * m.size * 0.55);
                sCtx.beginPath();
                sCtx.moveTo(pt0.x, pt0.y);
                sCtx.lineTo(pt1.x, pt1.y);
                sCtx.stroke();

                // Crisp tapering incandescent core
                sCtx.strokeStyle = `rgba(255, 255, 255, ${(segAlpha * 0.88).toFixed(3)})`;
                sCtx.lineWidth = Math.max(0.5, u * m.size * 1.15);
                sCtx.beginPath();
                sCtx.moveTo(pt0.x, pt0.y);
                sCtx.lineTo(pt1.x, pt1.y);
                sCtx.stroke();
            }
        }

        // Fading ablation spark droplets
        for (let spIdx = m.sparks.length - 1; spIdx >= 0; spIdx--) {
            const sp = m.sparks[spIdx];
            if (sec > 0) {
                sp.x += sp.vx * sec;
                sp.y += sp.vy * sec + 18 * sec;
                sp.life -= sec * 2.4;
            }
            if (sp.life <= 0) {
                m.sparks.splice(spIdx, 1);
                continue;
            }
            sCtx.globalAlpha = sp.life * 0.78 * visMul;
            sCtx.fillStyle = '#fde68a';
            sCtx.beginPath();
            sCtx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
            sCtx.fill();
        }
        sCtx.globalAlpha = 1;

        // Glowing meteoroid coma & pinpoint nucleus
        if (isActive && headAlpha > 0.02) {
            if (meteorHeadSprite) {
                const haloSz = (16 + m.size * 8) * (m.hasTerminalFlare && p > 0.66 && p < 0.80 ? 1.25 : 1);
                sCtx.globalAlpha = Math.min(1, headAlpha * 0.92);
                sCtx.drawImage(meteorHeadSprite, m.x - haloSz * 0.5, m.y - haloSz * 0.5, haloSz, haloSz);
            }
            sCtx.globalAlpha = Math.min(1, headAlpha);
            sCtx.fillStyle = '#ffffff';
            sCtx.beginPath();
            sCtx.arc(m.x, m.y, m.size * 0.95, 0, Math.PI * 2);
            sCtx.fill();
            sCtx.globalAlpha = 1;
        }
    }
}

function drawStars(t, dt = 0, sOp = 1) {
    if (sOp <= 0.01 && meteors.length === 0) {
        if (lastStarsHadContent) {
            sCtx.clearRect(0, 0, starsW, starsH);
            lastStarsHadContent = false;
        }
        lastStarsRenderTs = t;
        return;
    }
    const starInterval = settings.fpsMode === 'eco' ? 160 : (settings.fpsMode === 'high' ? 85 : 120);
    if (dt > 0 && meteors.length === 0 && lastStarsRenderTs > 0 && (t - lastStarsRenderTs) < starInterval) {
        return;
    }
    lastStarsRenderTs = t;
    lastStarsHadContent = true;
    sCtx.clearRect(0, 0, starsW, starsH);
    for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.5 + 0.5 * Math.sin(t * 0.001 * s.sp + s.ph);
        const a = 0.25 + 0.75 * tw;
        if (s.r > 1.3 && starSprite) {
            const size = s.r * 5.2;
            sCtx.globalAlpha = a * 0.7;
            sCtx.drawImage(starSprite, s.x - size * 0.5, s.y - size * 0.5, size, size);
        }
        sCtx.globalAlpha = a;
        sCtx.fillStyle = '#ffffff';
        sCtx.fillRect(s.x - s.r * 0.5, s.y - s.r * 0.5, s.r * 1.4, s.r * 1.4);
    }
    sCtx.globalAlpha = 1;
    drawMeteors(t, dt, sOp);
}

/* ── Fireflies Particles Canvas (Offscreen Sprite + Delta-Time) ── */
let parts = [];
let fireflySprite = null;
let lastPartsHadContent = true;

function buildFireflySprite() {
    const sc = document.createElement('canvas');
    sc.width = 48;
    sc.height = 48;
    const sctx = sc.getContext('2d');
    const g = sctx.createRadialGradient(24, 24, 0, 24, 24, 21);
    g.addColorStop(0, 'rgba(255, 249, 214, 0.96)');
    g.addColorStop(0.28, 'rgba(217, 249, 157, 0.58)');
    g.addColorStop(0.62, 'rgba(163, 230, 53, 0.22)');
    g.addColorStop(1, 'rgba(163, 230, 53, 0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 48, 48);
    sctx.beginPath();
    sctx.arc(24, 24, 2.4, 0, Math.PI * 2);
    sctx.fillStyle = 'rgba(255, 252, 232, 0.98)';
    sctx.fill();
    fireflySprite = sc;
}

function initParts() {
    const dpr = getParticleDpr();
    partsW = pCvs.offsetWidth || window.innerWidth;
    partsH = pCvs.offsetHeight || window.innerHeight;
    pCvs.width = Math.floor(partsW * dpr);
    pCvs.height = Math.floor(partsH * dpr);
    pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!fireflySprite) buildFireflySprite();
    lastPartsHadContent = true;

    parts = [];
    const mobileScale = partsW <= 720 ? 0.75 : 1;
    const baseMaxParts = settings.fpsMode === 'eco' ? 12 : (settings.fpsMode === 'high' ? 38 : 22);
    const maxParts = Math.max(8, Math.round(baseMaxParts * mobileScale));
    for (let i = 0; i < maxParts; i++) {
        parts.push({
            x: Math.random() * partsW,
            y: Math.random() * partsH,
            vx: 0, vy: 0,
            bx: (Math.random() - 0.5) * 0.18,
            by: (Math.random() - 0.5) * 0.14,
            r: 1.2 + Math.random() * 1.8,
            ph: Math.random() * Math.PI * 2,
            orbit: Math.random() * Math.PI * 2,
            orbitSpeed: 0.008 + Math.random() * 0.018
        });
    }
}

function drawParts(t, sOp, dt) {
    const isN = sOp > 0.3, bOp = isN ? Math.min(1, sOp) : 0.15;
    if (!settings.showFireflies || (!isN && sOp < 0.05)) {
        if (lastPartsHadContent) {
            pCtx.clearRect(0, 0, partsW, partsH);
            lastPartsHadContent = false;
        }
        return;
    }
    lastPartsHadContent = true;
    pCtx.clearRect(0, 0, partsW, partsH);

    const maxDraw = Math.max(8, Math.min(parts.length, Math.round(parts.length * latencyUnitScale)));
    for (let i = 0; i < maxDraw; i++) {
        const p = parts[i];
        let tx = p.bx, ty = p.by;
        if (isN && mouseActive && mouseX >= 0 && mouseY >= 0) {
            const dx = mouseX - p.x, dy = mouseY - p.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < FIREFLY_ATTRACTION_RADIUS) {
                const pull = (1 - dist / FIREFLY_ATTRACTION_RADIUS) * 0.45;
                tx += dx * FIREFLY_PULL_STRENGTH * pull;
                ty += dy * FIREFLY_PULL_STRENGTH * pull;
                if (dist < 95) {
                    p.orbit += p.orbitSpeed * dt;
                    tx += Math.cos(p.orbit) * FIREFLY_ORBIT_STRENGTH;
                    ty += Math.sin(p.orbit) * FIREFLY_ORBIT_STRENGTH;
                }
            }
        }
        p.vx += (tx - p.vx) * 0.032 * dt;
        p.vy += (ty - p.vy) * 0.032 * dt;
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > FIREFLY_MAX_SPEED) {
            const cap = FIREFLY_MAX_SPEED / speed;
            p.vx *= cap;
            p.vy *= cap;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.x < -20) p.x = partsW + 20;
        if (p.x > partsW + 20) p.x = -20;
        if (p.y < -20) p.y = partsH + 20;
        if (p.y > partsH + 20) p.y = -20;

        const gl = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 0.0014 + p.ph));
        p.gl = gl;
        const a = gl * bOp;
        if (isN && fireflySprite) {
            const drawSize = p.r * 16;
            pCtx.globalAlpha = a;
            pCtx.drawImage(fireflySprite, p.x - drawSize * 0.5, p.y - drawSize * 0.5, drawSize, drawSize);
        } else {
            pCtx.globalAlpha = a * 0.3;
            pCtx.fillStyle = '#ffffff';
            pCtx.beginPath();
            pCtx.arc(p.x, p.y, p.r * 0.5, 0, Math.PI * 2);
            pCtx.fill();
        }
    }
    pCtx.globalAlpha = 1;
}

function maybeShoot(t, sOp) {
    if (motionPaused || sOp < 0.25 || settings.fpsMode === 'eco') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (t < nextMeteorTs) return;
    nextMeteorTs = settings.fpsMode === 'high'
        ? (t + 2400 + Math.random() * 3600)
        : (t + 4500 + Math.random() * 6000);
    spawnMeteor(t);
}

/* ── Celestial Positioning (GPU translate3d only) ── */
function posCel(hf) {
    const vw = window.innerWidth, vh = window.innerHeight;
    const isLandscapePhone = vh <= 540 && vw > vh;
    const isPortraitPhone = vw <= 540 && vh > vw;
    const isMobile = vw <= 540 || isLandscapePhone;
    const isTablet = vw <= 900 && !isMobile;
    const gY = isLandscapePhone ? vh * 0.56 : (isPortraitPhone ? vh * 0.44 : (isMobile ? vh * 0.46 : (isTablet ? vh * 0.52 : vh * 0.6)));
    const r = isLandscapePhone ? Math.min(vw * 0.34, vh * 0.44) : (isPortraitPhone ? Math.min(vw * 0.38, vh * 0.27) : (isMobile ? Math.min(vw * 0.40, vh * 0.32) : (isTablet ? Math.min(vw * 0.42, vh * 0.40) : Math.min(vw * 0.44, vh * 0.48))));
    const cx = vw / 2, cy = gY;
    const sunOff = 62;
    const moonOff = 56;

    if (sunW) {
        if (hf >= 5.3 && hf <= 18.7) {
            const p = (hf - 5.3) / 13.4, a = Math.PI * (1 - p);
            const sx = cx + r * Math.cos(a) - sunOff;
            const sy = cy - r * Math.sin(a) - sunOff;
            const elev = Math.sin(p * Math.PI);
            const sc = (isLandscapePhone ? 0.58 : (isPortraitPhone ? 0.62 : (isMobile ? 0.68 : 1))) * (0.68 + 0.32 * elev);
            const op = p < 0.06 ? p / 0.06 : (p > 0.94 ? (1 - p) / 0.06 : 1);
            sunW.style.opacity = String(Math.max(0, Math.min(1, op)).toFixed(3));
            sunW.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
        } else {
            sunW.style.opacity = '0';
        }
    }

    if (moonW) {
        let mp;
        if (hf >= 17.8) mp = (hf - 17.8) / 12.2;
        else if (hf <= 6.0) mp = (hf + 6.2) / 12.2;
        else mp = -1;

        if (mp >= 0 && mp <= 1) {
            const a = Math.PI * (1 - mp);
            const mx = cx + r * Math.cos(a) - moonOff;
            const my = cy - r * Math.sin(a) - moonOff;
            const sc = (isLandscapePhone ? 0.60 : (isPortraitPhone ? 0.66 : (isMobile ? 0.72 : 1))) * (0.72 + 0.28 * Math.sin(mp * Math.PI));
            const op = mp < 0.08 ? mp / 0.08 : (mp > 0.92 ? (1 - mp) / 0.08 : 1);
            moonW.style.opacity = String(Math.max(0, Math.min(1, op)).toFixed(3));
            moonW.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
        } else {
            moonW.style.opacity = '0';
        }
    }
}

/* ══════════════════════════════════════════
   TIMEZONE & SETTINGS UI WIRING
   ══════════════════════════════════════════ */
const setTimezoneSelect = document.getElementById('setTimezone');
const tzPillBtn = document.getElementById('tzPillBtn');
const tzPillText = document.getElementById('tzPillText');
const tzSubCaption = document.getElementById('tzSubCaption');
const seg12h = document.getElementById('seg12h');
const seg24h = document.getElementById('seg24h');
const themeCardSelector = document.getElementById('themeCardSelector');
const themeCardName = document.getElementById('themeCardName');
const themeCardDesc = document.getElementById('themeCardDesc');
const themeCardBadge = document.getElementById('themeCardBadge');

function initTimezoneUI() {
    if (setTimezoneSelect) {
        setTimezoneSelect.replaceChildren();
        TIMEZONES.forEach(tz => {
            const opt = document.createElement('option');
            opt.value = tz.id;
            opt.textContent = `${tz.city} (${tz.label}, GMT${tz.gmt})`;
            setTimezoneSelect.appendChild(opt);
        });

        setTimezoneSelect.value = settings.timezone || 'Asia/Ho_Chi_Minh';
        applyTimezoneSelection(setTimezoneSelect.value);

        setTimezoneSelect.addEventListener('change', () => {
            applyTimezoneSelection(setTimezoneSelect.value);
            saveLocalSettings();
        });
    }

    tzPillBtn?.addEventListener('click', () => {
        const settingsDrawer = document.getElementById('settingsDrawer');
        const settingsOverlay = document.getElementById('settingsOverlay');
        if (settingsDrawer && settingsOverlay) {
            settingsDrawer.classList.add('open');
            settingsDrawer.setAttribute('aria-hidden', 'false');
            settingsOverlay.classList.add('open');
            setTimezoneSelect?.focus();
        }
    });
}

function applyTimezoneSelection(tzId) {
    const found = TIMEZONES.find(t => t.id === tzId);
    if (found) {
        currentTimezoneObj = found;
        currentOffset = found.offset;
        settings.timezone = found.id;
        weatherLat = found.lat;
        weatherLon = found.lon;

        if (tzPillText) tzPillText.textContent = `${found.city}, GMT${found.gmt}`;
        if (tzSubCaption) tzSubCaption.textContent = `${found.city}, ${found.country === 'VN' ? 'Viet Nam' : found.country} • GMT${found.gmt}`;
        if (weatherCity) weatherCity.textContent = `${found.city}, ${found.country}`;

        fetchWeather(weatherLat, weatherLon);
    }
}

/* ══════════════════════════════════════════
   MULTILINGUAL I18N SYSTEM (EN, VI, TH)
   ══════════════════════════════════════════ */
const I18N = {
    en: {
        brandSubtitle: 'YOUR QUIET SPACE',
        museumLinkLabel: 'Museum',
        motionPause: 'Motion',
        motionResume: 'Paused',
        motionTitlePause: 'Pause background motion',
        motionTitleResume: 'Resume background motion',
        focusBtnLabel: 'Focus',
        todoBtnLabel: 'To-Do',
        settingsBtnLabel: 'Settings',
        lblMakeSpace: 'MAKE SPACE',
        lblYourTodo: 'Your To-Do',
        lblTodoSub: "One thing at a time. You've got this.",
        todoPlaceholder: "What's on your mind?",
        lblTodaysWins: "Today's little wins",
        lblUpNext: 'UP NEXT',
        lblCompleted: 'COMPLETED',
        lblTodoFooter: 'Your tasks stay in this quiet little space.',
        lblMakeItYours: 'MAKE IT YOURS',
        lblSettingsTitle: 'Settings',
        lblSettingsSub: 'Small details. Your kind of calm.',
        lblLanguageGroup: 'LANGUAGE / NGÔN NGỮ',
        lblLanguageTitle: 'Interface Language',
        lblLanguageDesc: 'Instantly adapts all text across the space.',
        lblAtmosphereGroup: 'ATMOSPHERE',
        lblFireflies: 'Fireflies',
        lblFirefliesDesc: 'A little light in the landscape.',
        lblClockWeatherGroup: 'CLOCK & WEATHER',
        lblTemperature: 'Temperature',
        lblTemperatureDesc: 'Choose how the weather feels.',
        lblTimeFormat: 'Time format',
        lblTimeFormatDesc: 'A familiar rhythm for your day.',
        lblTimezone: 'Regional timezone',
        lblTimezoneDesc: 'Keep your clock close to home.',
        lblPerfGroup: 'PERFORMANCE & OFFLINE',
        lblFpsModeTitle: 'Frame Rate Target',
        lblFpsModeDesc: 'Switches particle density, light halos & power saving across Auto / Ultra / Eco.',
        fpsModeCaptions: {
            auto: 'Auto 60–120 · Crisp scenes, tuned foliage & smooth PC/phone frame pacing',
            high: 'Ultra · Rich stars/fireflies, tree sway & ambient lighting (more GPU)',
            eco: 'Eco Saver · Baked canopies, zero blur overhead & smooth 30fps cadence'
        },
        lblSettingsFooter: 'Your preferences are saved, quietly.',
        exitFocusText: 'Exit focus',
        pomoTitle: 'Pomodoro',
        pomoModeWork: 'Work',
        pomoModeBreak: 'Break',
        lofiTitle: 'Lofi Radio',
        greetings: {
            'GOOD NIGHT': 'GOOD NIGHT',
            'EARLY MORNING': 'EARLY MORNING',
            'GOOD MORNING': 'GOOD MORNING',
            'GOOD AFTERNOON': 'GOOD AFTERNOON',
            'GOOD EVENING': 'GOOD EVENING'
        },
        themeDesc: {
            dawn: { name: 'Misty Dawn', desc: 'Soft morning awakening' },
            day: { name: 'Clear Sky Morning', desc: 'Vibrant fresh daylight' },
            noon: { name: 'Golden Sun Noon', desc: 'Radiant midday focus' },
            afternoon: { name: 'Warm Afternoon', desc: 'Gentle late-afternoon breeze' },
            dusk: { name: 'Amber Twilight', desc: 'Warm sunset calm' },
            night: { name: 'Midnight Observatory', desc: 'Your evening escape' },
            latenight: { name: 'Deep Late Night', desc: 'Quiet hours under starlight' },
            auto: { name: 'Auto Dynamic Cycle', desc: 'Flows with the 24h real clock' }
        },
        phaseLabels: {
            dawn: 'Dawn', day: 'Day', noon: 'Noon', afternoon: 'Afternoon',
            dusk: 'Dusk', night: 'Night', latenight: 'Late Night', auto: 'Auto'
        },
        lblSeasonTitle: 'Seasonal Atmosphere',
        lblSeasonDesc: 'Auto follows months (3–5 Spring, 6–8 Summer, 9–11 Autumn, 12–2 Winter).',
        lblSandboxTitle: 'Sandbox Mode',
        lblSandboxDesc: 'Off follows real-time clock, season & holidays; turn on to preview manually.',
        sandboxHintLocked: 'Real-time mode active · Enable Sandbox to adjust Sky, Season & Holiday manually',
        sandboxHintActive: 'Sandbox active · Manual Sky, Season & Holiday overrides unlocked',
        lblHolidayTitle: 'Holiday Accessories',
        lblHolidayDesc: 'Activates for 7 days on festival dates; preview manually in Sandbox Mode.',
        holidayLabels: {
            auto: 'Auto (Real Calendar · 7 Days)',
            none: 'None (Clean Scene)',
            newyear: "New Year's Day",
            tet: 'Lunar New Year (Tết)',
            valentine: "Valentine's Day",
            midautumn: 'Mid-Autumn Festival',
            halloween: 'Halloween',
            noel: 'Christmas (Noel)'
        },
        cycleBtnIdle: 'Cycle 7 Phases',
        cycleBtnActive: 'Cycling 7 Phases…',
        lblGlassModeTitle: 'Frosted Glass Intensity',
        lblGlassModeDesc: 'Adjust translucent blur saturation across HUD panels.',
        lblGlassVibrant: 'Vibrant Glass',
        lblGlassSubtle: 'Subtle Frost',
        lblShortcutsTitle: 'Keyboard Shortcuts',
        lblShortcutsDesc: 'Quick controls when using a physical keyboard.',
        scFocus: 'Focus',
        scTodo: 'To-Do',
        scSettings: 'Settings',
        scMotion: 'Motion',
        scPomo: 'Pomodoro',
        scLofi: 'Lofi',
        introGuideBtn: 'Guide',
        introEyebrow: 'CLOCKTIME33 · QUICK OVERVIEW',
        introTitle: 'Your Quiet Space',
        introSubtitle: 'Real-time sky, 4-season living landscape, holiday events & calm focus tools — synced locally on PC and mobile.',
        introFeat1Title: '7-Phase Sky, 4 Seasons & Holidays',
        introFeat1Desc: 'Dawn to late-night sky, animated Spring–Winter foliage, left waterfall & 7-day events (Tết, Noel, Halloween, Valentine...).',
        introFeat2Title: 'Calm Workspace & Sound',
        introFeat2Desc: 'Pomodoro timer, Lofi Radio + offline synth, To-Do checklist, Poetry ribbon & clean Focus mode.',
        introFeat3Title: 'Sandbox & Gentle Fireflies',
        introFeat3Desc: 'Follows live local time & seasons by default; toggle Sandbox in Settings to preview any phase, season, or festival.',
        introFeat4Title: '3 Quality Modes & Offline PWA',
        introFeat4Desc: 'Choose Eco Saver, Auto 60–120, or Ultra in Settings; works offline with automatic local storage.',
        introDismissHint: 'Tap anywhere or press Esc to start',
        settingsResetBtn: 'Reset',
        toastWeatherRefreshed: 'Weather telemetry refreshed',
        toastSettingsReset: 'Preferences restored to defaults',
        toastFocusOn: 'Focus mode enabled · Press ESC to exit',
        toastFocusOff: 'Returned to full space',
        toastTodoCleared: 'Completed tasks cleared'
    },
    vi: {
        brandSubtitle: 'KHÔNG GIAN YÊN TĨNH CỦA BẠN',
        museumLinkLabel: 'Bảo tàng',
        motionPause: 'Hiệu ứng',
        motionResume: 'Tạm dừng',
        motionTitlePause: 'Tạm dừng chuyển động nền',
        motionTitleResume: 'Bật lại chuyển động nền',
        focusBtnLabel: 'Tập trung',
        todoBtnLabel: 'Việc làm',
        settingsBtnLabel: 'Cài đặt',
        lblMakeSpace: 'TẠO KHÔNG GIAN',
        lblYourTodo: 'Việc Cần Làm',
        lblTodoSub: 'Từng việc một thôi. Bạn làm được mà.',
        todoPlaceholder: 'Bạn đang nghĩ gì thế?',
        lblTodaysWins: 'Thành tựu nhỏ hôm nay',
        lblUpNext: 'TIẾP THEO',
        lblCompleted: 'ĐÃ HOÀN THÀNH',
        lblTodoFooter: 'Nhiệm vụ của bạn được lưu an toàn tại đây.',
        lblMakeItYours: 'TÙY BIẾN THEO Ý BẠN',
        lblSettingsTitle: 'Cài Đặt',
        lblSettingsSub: 'Từng chi tiết nhỏ. Bình yên theo cách bạn muốn.',
        lblLanguageGroup: 'NGÔN NGỮ / LANGUAGE',
        lblLanguageTitle: 'Ngôn ngữ giao diện',
        lblLanguageDesc: 'Thay đổi tức thì toàn bộ văn bản trong ứng dụng.',
        lblAtmosphereGroup: 'KHÔNG KHÍ KHÔNG GIAN',
        lblFireflies: 'Đom đóm',
        lblFirefliesDesc: 'Những đốm sáng lung linh trong cảnh đêm.',
        lblClockWeatherGroup: 'ĐỒNG HỒ & THỜI TIẾT',
        lblTemperature: 'Nhiệt độ',
        lblTemperatureDesc: 'Chọn thang đo nhiệt độ phù hợp.',
        lblTimeFormat: 'Định dạng giờ',
        lblTimeFormatDesc: 'Nhịp thời gian quen thuộc cho ngày của bạn.',
        lblTimezone: 'Múi giờ khu vực',
        lblTimezoneDesc: 'Giữ đồng hồ chuẩn xác theo vị trí của bạn.',
        lblPerfGroup: 'HIỆU NĂNG & HOẠT ĐỘNG OFFLINE',
        lblFpsModeTitle: 'Mục tiêu khung hình (FPS)',
        lblFpsModeDesc: 'Thay đổi mật độ hạt, quầng sáng lễ hội & tiết kiệm tài nguyên giữa 3 mức.',
        fpsModeCaptions: {
            auto: 'Auto 60–120 · Mượt cho PC & điện thoại, cân bằng cây lá và ánh sáng',
            high: 'Ultra · Đầy đủ hạt mùa, đom đóm, gió rung tán cây & quầng sáng (tốn GPU hơn)',
            eco: 'Eco Saver · Tán cây tĩnh siêu nhẹ, tắt blur mờ & nhịp 30fps mượt tiết kiệm pin'
        },
        lblSettingsFooter: 'Tùy chọn của bạn được lưu tự động, êm đềm.',
        exitFocusText: 'Thoát tập trung',
        pomoTitle: 'Pomodoro',
        pomoModeWork: 'Làm việc',
        pomoModeBreak: 'Nghỉ ngơi',
        lofiTitle: 'Đài Lofi',
        greetings: {
            'GOOD NIGHT': 'CHÚC NGỦ NGON',
            'EARLY MORNING': 'SÁNG SỚM TINH MƠ',
            'GOOD MORNING': 'CHÀO BUỔI SÁNG',
            'GOOD AFTERNOON': 'CHÀO BUỔI TRƯA',
            'GOOD EVENING': 'CHÀO BUỔI TỐI'
        },
        themeDesc: {
            dawn: { name: 'Bình minh sương mai', desc: 'Đánh thức buổi sáng êm đềm' },
            day: { name: 'Ban ngày trong trẻo', desc: 'Năng lượng ban ngày tươi sáng' },
            noon: { name: 'Trưa nắng vàng rực', desc: 'Tập trung cao độ giữa ngày' },
            afternoon: { name: 'Buổi chiều dịu êm', desc: 'Ánh nắng ngả chiều thư thái' },
            dusk: { name: 'Hoàng hôn hổ phách', desc: 'Phút thư thái lúc chiều tà' },
            night: { name: 'Đài thiên văn buổi tối', desc: 'Không gian tĩnh lặng buổi tối' },
            latenight: { name: 'Khuya thanh vắng', desc: 'Đêm khuya sâu lắng dưới bầu trời sao' },
            auto: { name: 'Chu kỳ 24h tự nhiên', desc: 'Chuyển động nhịp nhàng theo thời gian thực' }
        },
        phaseLabels: {
            dawn: 'Bình minh', day: 'Ban ngày', noon: 'Trưa', afternoon: 'Chiều',
            dusk: 'Hoàng hôn', night: 'Tối', latenight: 'Khuya', auto: 'Tự động'
        },
        lblSeasonTitle: 'Hiệu ứng bốn mùa',
        lblSeasonDesc: 'Tự động theo tháng (3–5 Xuân, 6–8 Hạ, 9–11 Thu, 12–2 Đông).',
        lblSandboxTitle: 'Chế độ Sandbox',
        lblSandboxDesc: 'Tắt để chạy theo thời gian thực; bật để tự chỉnh Ngày/Đêm, Mùa & Lễ hội.',
        sandboxHintLocked: 'Đang chạy thời gian thực · Bật Sandbox để chỉnh thủ công',
        sandboxHintActive: 'Sandbox đang bật · Đã mở khóa Ngày/Đêm, Mùa & Lễ hội',
        lblHolidayTitle: 'Phụ kiện Sự kiện & Lễ hội',
        lblHolidayDesc: 'Tự kích hoạt 7 ngày đúng dịp lễ; có thể xem trước khi bật Sandbox.',
        holidayLabels: {
            auto: 'Tự động (Lịch thực · 7 ngày)',
            none: 'Không hiển thị lễ hội',
            newyear: 'Tết Dương Lịch',
            tet: 'Tết Nguyên Đán',
            valentine: 'Lễ Tình Nhân (Valentine)',
            midautumn: 'Tết Trung Thu',
            halloween: 'Lễ hội Halloween',
            noel: 'Giáng Sinh (Noel)'
        },
        cycleBtnIdle: 'Chạy 7 pha',
        cycleBtnActive: 'Đang chuyển 7 pha…',
        lblGlassModeTitle: 'Độ mờ kính bão hoà',
        lblGlassModeDesc: 'Điều chỉnh độ trong suốt & bão hoà màu trên các khối HUD.',
        lblGlassVibrant: 'Kính bão hoà',
        lblGlassSubtle: 'Mờ dịu nhẹ',
        lblShortcutsTitle: 'Phím tắt nhanh',
        lblShortcutsDesc: 'Thao tác nhanh khi dùng bàn phím vật lý.',
        scFocus: 'Tập trung',
        scTodo: 'Việc làm',
        scSettings: 'Cài đặt',
        scMotion: 'Chuyển động',
        scPomo: 'Pomodoro',
        scLofi: 'Đài Lofi',
        introGuideBtn: 'Giới thiệu',
        introEyebrow: 'CLOCKTIME33 · GIỚI THIỆU NHANH',
        introTitle: 'Không gian yên tĩnh của bạn',
        introSubtitle: 'Bầu trời theo thời gian thực, cảnh sắc 4 mùa, lễ hội 7 ngày và bộ công cụ tập trung gọn nhẹ cho cả PC lẫn điện thoại.',
        introFeat1Title: 'Bầu trời 7 pha, 4 mùa & Lễ hội',
        introFeat1Desc: 'Chuyển sắc bình minh đến khuya, cây cối đổi lá Xuân–Đông, thác suối bên trái và phụ kiện lễ hội (Tết, Noel, Halloween, Valentine...).',
        introFeat2Title: 'Góc tập trung & Âm thanh',
        introFeat2Desc: 'Đồng hồ Pomodoro, Lofi Radio có bộ tổng hợp offline, danh sách To-Do, dải Thơ và chế độ Tập trung tối giản.',
        introFeat3Title: 'Sandbox & Đom đóm dịu nhẹ',
        introFeat3Desc: 'Mặc định chạy theo giờ thật & lịch thực; bật Sandbox trong Cài đặt để thử nhanh mọi khung giờ, mùa và lễ hội.',
        introFeat4Title: '3 mức hiệu năng & Offline PWA',
        introFeat4Desc: 'Chuyển linh hoạt giữa Eco Saver, Auto 60–120 và Ultra trong Cài đặt; lưu cấu hình cục bộ và chạy không cần mạng.',
        introDismissHint: 'Chạm bất kỳ đâu hoặc nhấn Esc để bắt đầu',
        settingsResetBtn: 'Đặt lại',
        toastWeatherRefreshed: 'Đã cập nhật thời tiết mới nhất',
        toastSettingsReset: 'Đã khôi phục cài đặt mặc định',
        toastFocusOn: 'Đã bật chế độ tập trung · Nhấn ESC để thoát',
        toastFocusOff: 'Đã thoát chế độ tập trung',
        toastTodoCleared: 'Đã dọn sạch việc hoàn thành'
    },
    th: {
        brandSubtitle: 'พื้นที่เงียบสงบของคุณ',
        museumLinkLabel: 'พิพิธภัณฑ์',
        motionPause: 'เคลื่อนไหว',
        motionResume: 'หยุดพัก',
        motionTitlePause: 'หยุดภาพเคลื่อนไหวพื้นหลัง',
        motionTitleResume: 'เล่นภาพเคลื่อนไหวพื้นหลัง',
        focusBtnLabel: 'โฟกัส',
        todoBtnLabel: 'สิ่งที่ต้องทำ',
        settingsBtnLabel: 'ตั้งค่า',
        lblMakeSpace: 'สร้างพื้นที่',
        lblYourTodo: 'รายการสิ่งที่ต้องทำ',
        lblTodoSub: 'ทีละขั้นตอน คุณทำได้แน่นอน',
        todoPlaceholder: 'คุณกำลังคิดอะไรอยู่?',
        lblTodaysWins: 'ความสำเร็จเล็กๆ วันนี้',
        lblUpNext: 'ถัดไป',
        lblCompleted: 'เสร็จสิ้นแล้ว',
        lblTodoFooter: 'งานของคุณจะถูกเก็บไว้อย่างปลอดภัยที่นี่',
        lblMakeItYours: 'ปรับแต่งตามใจคุณ',
        lblSettingsTitle: 'การตั้งค่า',
        lblSettingsSub: 'ทุกรายละเอียดเล็กๆ เพื่อความสงบของคุณ',
        lblLanguageGroup: 'ภาษา / LANGUAGE',
        lblLanguageTitle: 'ภาษาของอินเทอร์เฟซ',
        lblLanguageDesc: 'ปรับเปลี่ยนข้อความทั้งหมดในทันที',
        lblAtmosphereGroup: 'บรรยากาศ',
        lblFireflies: 'หิ่งห้อย',
        lblFirefliesDesc: 'แสงระยิบระยับในทิวทัศน์ยามค่ำคืน',
        lblClockWeatherGroup: 'นาฬิกาและสภาพอากาศ',
        lblTemperature: 'อุณหภูมิ',
        lblTemperatureDesc: 'เลือกหน่วยวัดอุณหภูมิที่คุณต้องการ',
        lblTimeFormat: 'รูปแบบเวลา',
        lblTimeFormatDesc: 'จังหวะเวลาที่คุณคุ้นเคย',
        lblTimezone: 'เขตเวลาภูมิภาค',
        lblTimezoneDesc: 'ตั้งนาฬิกาให้ตรงกับที่ที่คุณอยู่',
        lblPerfGroup: 'ประสิทธิภาพและโหมดออฟไลน์',
        lblFpsModeTitle: 'เป้าหมายเฟรมเรต (FPS)',
        lblFpsModeDesc: 'ปรับความหนาแน่นเอฟเฟกต์ แสงเทศกาล และการประหยัดพลังงาน 3 ระดับ',
        fpsModeCaptions: {
            auto: 'Auto 60–120 · ลื่นไหลทั้ง PC และมือถือ สมดุลเอฟเฟกต์และแสงบรรยากาศ',
            high: 'Ultra · เอฟเฟกต์เต็มรูปแบบ พุ่มไม้พลิ้วไหว และแสงฮาโล (ใช้ GPU มากขึ้น)',
            eco: 'Eco Saver · ลดเงาเบลอ ใช้พื้นหลังเบาพิเศษ ประหยัดแบตระดับ 30fps ลื่นไหล'
        },
        lblSettingsFooter: 'การตั้งค่าของคุณถูกบันทึกไว้อย่างเงียบสงบ',
        exitFocusText: 'ออกจากโหมดโฟกัส',
        pomoTitle: 'โพโมโดโร',
        pomoModeWork: 'ทำงาน',
        pomoModeBreak: 'พักผ่อน',
        lofiTitle: 'วิทยุโลไฟ',
        greetings: {
            'GOOD NIGHT': 'ราตรีสวัสดิ์',
            'EARLY MORNING': 'เช้าตรู่',
            'GOOD MORNING': 'สวัสดีตอนเช้า',
            'GOOD AFTERNOON': 'สวัสดีตอนบ่าย',
            'GOOD EVENING': 'สวัสดีตอนเย็น'
        },
        themeDesc: {
            dawn: { name: 'รุ่งอรุณเคล้าหมอก', desc: 'การเริ่มต้นวันใหม่อันอ่อนโยน' },
            day: { name: 'ท้องฟ้าสดใสยามเช้า', desc: 'แสงสว่างยามกลางวันที่สดใส' },
            noon: { name: 'แสงทองยามเที่ยงวัน', desc: 'โฟกัสอย่างเต็มที่ในตอนเที่ยง' },
            afternoon: { name: 'ยามบ่ายอันอบอุ่น', desc: 'สายลมอ่อนๆ ยามบ่ายแก่' },
            dusk: { name: 'สายัณห์สีอำพัน', desc: 'ความสงบยามพระอาทิตย์ตกดิน' },
            night: { name: 'หอดูดาวเที่ยงคืน', desc: 'พื้นที่พักผ่อนยามค่ำคืนของคุณ' },
            latenight: { name: 'ดึกสงัดใต้แสงดาว', desc: 'ช่วงเวลายามดึกอันเงียบสงบ' },
            auto: { name: 'หมุนเวียนอัตโนมัติตามเวลาจริง', desc: 'ลื่นไหลตามเวลาจริงตลอด 24 ชั่วโมง' }
        },
        phaseLabels: {
            dawn: 'รุ่งสาง', day: 'กลางวัน', noon: 'เที่ยง', afternoon: 'บ่าย',
            dusk: 'พลบค่ำ', night: 'กลางคืน', latenight: 'ดึก', auto: 'อัตโนมัติ'
        },
        lblSeasonTitle: 'บรรยากาศตามฤดูกาล',
        lblSeasonDesc: 'อิงตามเดือนอัตโนมัติ (3–5 ใบไม้ผลิ, 6–8 ฤดูร้อน, 9–11 ใบไม้ร่วง, 12–2 ฤดูหนาว)',
        lblSandboxTitle: 'โหมดแซนด์บ็อกซ์',
        lblSandboxDesc: 'ปิดเพื่อใช้เวลาจริงและปฏิทินอัตโนมัติ เปิดเพื่อปรับช่วงเวลา ฤดูกาล และเทศกาลเอง',
        sandboxHintLocked: 'โหมดเวลาจริงทำงานอยู่ · เปิด Sandbox เพื่อปรับเอง',
        sandboxHintActive: 'เปิด Sandbox แล้ว · ปลดล็อกการปรับช่วงเวลา ฤดู และเทศกาล',
        lblHolidayTitle: 'ของตกแต่งเทศกาล',
        lblHolidayDesc: 'แสดงอัตโนมัติ 7 วันเมื่อถึงวันสำคัญ หรือทดลองดูล่วงหน้าในโหมด Sandbox',
        holidayLabels: {
            auto: 'อัตโนมัติ (ปฏิทินจริง · 7 วัน)',
            none: 'ไม่แสดงเทศกาล',
            newyear: 'วันขึ้นปีใหม่',
            tet: 'ตรุษจีน / Tết',
            valentine: 'วันวาเลนไทน์',
            midautumn: 'เทศกาลไหว้พระจันทร์',
            halloween: 'ฮาโลวีน',
            noel: 'คริสต์มาส (Noel)'
        },
        cycleBtnIdle: 'วน 7 ช่วงเวลา',
        cycleBtnActive: 'กำลังวน 7 ช่วงเวลา…',
        lblGlassModeTitle: 'ความเข้มของกระจกฝ้า',
        lblGlassModeDesc: 'ปรับความโปร่งใสและความอิ่มตัวของพื้นผิว HUD',
        lblGlassVibrant: 'กระจกโปร่งใสชัด',
        lblGlassSubtle: 'กระจกฝ้านุ่มนวล',
        lblShortcutsTitle: 'คีย์ลัดแป้นพิมพ์',
        lblShortcutsDesc: 'ควบคุมอย่างรวดเร็วเมื่อใช้คีย์บอร์ด',
        scFocus: 'โฟกัส',
        scTodo: 'สิ่งที่ต้องทำ',
        scSettings: 'ตั้งค่า',
        scMotion: 'แอนิเมชัน',
        scPomo: 'โพโมโดโร',
        scLofi: 'วิทยุโลไฟ',
        introGuideBtn: 'แนะนำ',
        introEyebrow: 'CLOCKTIME33 · ภาพรวมระบบ',
        introTitle: 'พื้นที่เงียบสงบของคุณ',
        introSubtitle: 'ท้องฟ้าตามเวลาจริง วิวธรรมชาติ 4 ฤดู เทศกาล 7 วัน และเครื่องมือโฟกัสครบครันสำหรับทั้ง PC และมือถือ',
        introFeat1Title: 'ท้องฟ้า 7 ช่วงเวลา 4 ฤดู และเทศกาล',
        introFeat1Desc: 'ไล่แสงตั้งแต่เช้าจรดดึก ต้นไม้เปลี่ยนสีตามฤดูกาล น้ำตก และของตกแต่งเทศกาล (ปีใหม่ ตรุษจีน ฮาโลวีน คริสต์มาส...)',
        introFeat2Title: 'พื้นที่โฟกัสและเสียงบรรยากาศ',
        introFeat2Desc: 'ตัวจับเวลา Pomodoro วิทยุ Lofi พร้อมเสียงสังเคราะห์ออฟไลน์ รายการ To-Do บทกวี และโหมดโฟกัสสะอาดตา',
        introFeat3Title: 'โหมด Sandbox และหิ่งห้อยนุ่มนวล',
        introFeat3Desc: 'ทำงานตามเวลาและฤดูกาลจริงเป็นค่าเริ่มต้น เปิด Sandbox ในตั้งค่าเพื่อทดลองช่วงเวลา ฤดู หรือเทศกาลได้ทันที',
        introFeat4Title: 'ประสิทธิภาพ 3 ระดับและ Offline PWA',
        introFeat4Desc: 'เลือก Eco Saver, Auto 60–120 หรือ Ultra ในตั้งค่า พร้อมบันทึกข้อมูลอัตโนมัติและใช้งานออฟไลน์ได้',
        introDismissHint: 'แตะตรงไหนก็ได้หรือกด Esc เพื่อเริ่มต้น',
        settingsResetBtn: 'รีเซ็ต',
        toastWeatherRefreshed: 'อัปเดตข้อมูลสภาพอากาศแล้ว',
        toastSettingsReset: 'รีเซ็ตการตั้งค่าเป็นค่าเริ่มต้นแล้ว',
        toastFocusOn: 'เปิดโหมดโฟกัสแล้ว · กด ESC เพื่อออก',
        toastFocusOff: 'ออกจากโหมดโฟกัสแล้ว',
        toastTodoCleared: 'ล้างงานที่เสร็จสิ้นแล้ว'
    }
};

function updateMotionButtonLabel() {
    const dict = I18N[settings.language || 'en'] || I18N.en;
    const lbl = document.getElementById('motionToggleLabel');
    const btn = document.getElementById('motionToggleBtn');
    if (lbl) lbl.textContent = motionPaused ? dict.motionResume : dict.motionPause;
    if (btn) {
        const desc = motionPaused ? (dict.motionTitleResume || 'Resume background motion') : (dict.motionTitlePause || 'Pause background motion');
        btn.title = desc;
        btn.setAttribute('aria-label', desc);
    }
}

function applyLanguage(lang) {
    const safeLang = (lang === 'vi' || lang === 'th') ? lang : 'en';
    settings.language = safeLang;
    window.appLanguage = safeLang;
    document.documentElement.lang = safeLang;
    const dict = I18N[safeLang] || I18N.en;

    const setText = (id, val) => {
        const el = document.getElementById(id);
        if (el && val !== undefined) el.textContent = val;
    };

    Object.keys(dict).forEach((k) => {
        if (typeof dict[k] === 'string') setText(k, dict[k]);
    });

    const todoInp = document.getElementById('todoInput');
    if (todoInp && dict.todoPlaceholder) todoInp.placeholder = dict.todoPlaceholder;

    updateMotionButtonLabel();
    updateThemeUI();
    syncSandboxLockUI();
    syncFpsQualityUI();
    window.dispatchEvent(new CustomEvent('appLanguageChanged', { detail: { lang: safeLang, dict } }));
}

function syncFpsQualityUI() {
    const mode = (settings.fpsMode === 'eco' || settings.fpsMode === 'high') ? settings.fpsMode : 'auto';
    root.dataset.perf = mode;
    const dict = I18N[settings.language || 'en'] || I18N.en;
    const captionEl = document.getElementById('fpsModeCaption');
    if (captionEl && dict.fpsModeCaptions?.[mode]) {
        captionEl.textContent = dict.fpsModeCaptions[mode];
    }
}

const phaseCurrentLabel = document.getElementById('phaseCurrentLabel');
const phaseAutoCycleBtn = document.getElementById('phaseAutoCycleBtn');

function syncSandboxLockUI() {
    const unlocked = Boolean(settings.sandboxMode);
    root.dataset.sandbox = unlocked ? 'on' : 'off';

    const dict = I18N[settings.language || 'en'] || I18N.en;
    const statusCaption = document.getElementById('sandboxStatusCaption');
    if (statusCaption) {
        statusCaption.textContent = unlocked
            ? (dict.sandboxHintActive || 'Sandbox active · Manual overrides enabled')
            : (dict.sandboxHintLocked || 'Real-time mode active · Manual controls locked');
    }

    const setSandboxMode = document.getElementById('setSandboxMode');
    if (setSandboxMode) setSandboxMode.checked = unlocked;

    const lockTargets = [
        ...document.querySelectorAll('.phase-pill-btn'),
        phaseAutoCycleBtn,
        themeCardSelector,
        document.getElementById('setSeasonOverride'),
        document.getElementById('setHolidayOverride')
    ];
    for (const el of lockTargets) {
        if (!el) continue;
        el.disabled = !unlocked;
        el.setAttribute('aria-disabled', String(!unlocked));
        el.classList.toggle('is-sandbox-locked', !unlocked);
    }

    for (const wrapId of ['phaseCycleStrip', 'seasonOverrideRow', 'holidayOverrideRow']) {
        const w = document.getElementById(wrapId);
        if (w) w.classList.toggle('is-sandbox-locked', !unlocked);
    }
}

function updateThemeUI() {
    const safeLang = settings.language || 'en';
    const dict = I18N[safeLang] || I18N.en;
    const effThemeId = settings.sandboxMode ? (settings.theme || 'auto') : 'auto';
    const themeInfo = dict.themeDesc?.[effThemeId];
    const defaultT = THEMES.find(t => t.id === effThemeId) || THEMES[THEMES.length - 1];

    if (themeCardName) themeCardName.textContent = themeInfo ? themeInfo.name : defaultT.name;
    if (themeCardDesc) themeCardDesc.textContent = themeInfo ? themeInfo.desc : defaultT.desc;
    if (themeCardBadge) themeCardBadge.textContent = dict.phaseLabels?.[defaultT.id] || defaultT.badge;

    document.querySelectorAll('.phase-pill-btn').forEach(btn => {
        const pid = btn.getAttribute('data-phase');
        if (dict.phaseLabels?.[pid]) btn.textContent = dict.phaseLabels[pid];
        const active = !autoCycleActive && effThemeId === pid;
        btn.classList.toggle('active', active);
    });

    if (phaseAutoCycleBtn) {
        phaseAutoCycleBtn.classList.toggle('active', autoCycleActive);
        phaseAutoCycleBtn.setAttribute('aria-pressed', String(autoCycleActive));
        phaseAutoCycleBtn.textContent = autoCycleActive
            ? (dict.cycleBtnActive || 'Cycling 7 Phases…')
            : (dict.cycleBtnIdle || 'Cycle 7 Phases');
    }

    if (phaseCurrentLabel) {
        if (autoCycleActive) {
            const pId = getPhaseId(autoCycleHour);
            const lbl = dict.phaseLabels?.[pId] || pId;
            phaseCurrentLabel.textContent = `${lbl} · 7-Phase`;
        } else {
            const lbl = dict.phaseLabels?.[defaultT.id] || defaultT.badge;
            phaseCurrentLabel.textContent = defaultT.id === 'auto' ? `${lbl} · 24h` : `${lbl} · Fixed`;
        }
    }
}

function setThemePhase(phaseId, opts = {}) {
    if (!THEMES.some(t => t.id === phaseId)) return;
    if (!opts.fromDebug && !settings.sandboxMode) return;
    if (!opts.fromDebug) debugPhaseOverride = null;
    autoCycleActive = false;
    settings.theme = phaseId;
    updateThemeUI();
    lastRenderedSecond = '';
    renderClockAndSky(1);
    if (!opts.fromDebug) saveLocalSettings();
}

function toggleAutoCycle(forceState, opts = {}) {
    const nextState = typeof forceState === 'boolean' ? forceState : !autoCycleActive;
    if (!opts.fromDebug && nextState && !settings.sandboxMode) return;
    if (!opts.fromDebug) debugPhaseOverride = null;
    autoCycleActive = nextState;
    if (autoCycleActive) {
        if (displayedHour !== null && !Number.isNaN(displayedHour)) {
            autoCycleHour = displayedHour;
        } else {
            const cur = THEMES.find(t => t.id === settings.theme);
            autoCycleHour = cur && cur.fixedH !== null ? cur.fixedH : 5.7;
        }
    }
    updateThemeUI();
    lastRenderedSecond = '';
    renderClockAndSky(1);
}

function cycleTheme() {
    if (!settings.sandboxMode) return;
    debugPhaseOverride = null;
    autoCycleActive = false;
    const idx = THEMES.findIndex(t => t.id === settings.theme);
    settings.theme = THEMES[(idx + 1) % THEMES.length].id;
    updateThemeUI();
    lastRenderedSecond = '';
    renderClockAndSky(1);
    saveLocalSettings();
}

function applySettingsToUI() {
    if (settings.is12h) {
        seg12h?.classList.add('active');
        seg24h?.classList.remove('active');
    } else {
        seg24h?.classList.add('active');
        seg12h?.classList.remove('active');
    }

    document.querySelectorAll('input[name="timeFormat"]').forEach(r => { r.checked = (r.value === '12') === settings.is12h; });
    document.querySelectorAll('input[name="tempUnit"]').forEach(r => { r.checked = r.value === settings.tempUnit; });
    document.querySelectorAll('input[name="fpsMode"]').forEach(r => { r.checked = r.value === (settings.fpsMode || 'auto'); });
    document.querySelectorAll('input[name="appLang"]').forEach(r => { r.checked = r.value === (settings.language || 'en'); });
    const glassMode = settings.glassMode === 'subtle' ? 'subtle' : 'vibrant';
    root.dataset.glass = glassMode;
    document.querySelectorAll('input[name="glassMode"]').forEach(r => { r.checked = r.value === glassMode; });

    const setSandboxMode = document.getElementById('setSandboxMode');
    if (setSandboxMode) setSandboxMode.checked = Boolean(settings.sandboxMode);

    const setFireflies = document.getElementById('setFireflies');
    if (setFireflies) setFireflies.checked = settings.showFireflies;

    const setSeasonOverride = document.getElementById('setSeasonOverride');
    if (setSeasonOverride) setSeasonOverride.value = settings.sandboxMode ? (settings.seasonOverride || 'auto') : 'auto';

    const setHolidayOverride = document.getElementById('setHolidayOverride');
    if (setHolidayOverride) setHolidayOverride.value = settings.sandboxMode ? (settings.holidayOverride || 'auto') : 'auto';

    if (setTimezoneSelect) setTimezoneSelect.value = settings.timezone;
    applyTimezoneSelection(settings.timezone);
    applyLanguage(settings.language || 'en');
    updateThemeUI();
    syncSandboxLockUI();
    syncFpsQualityUI();
    updateTempDisplay(cachedTempC);
    lastRenderedSecond = '';
    renderClockAndSky(1);
}

function setMotionPaused(paused, persist = true) {
    motionPaused = Boolean(paused);
    if (motionPaused) root.setAttribute('data-motion', 'paused');
    else root.removeAttribute('data-motion');

    if (persist) {
        try { localStorage.setItem(MOTION_KEY, motionPaused ? 'paused' : 'active'); } catch {}
    }
    updateMotionButtonLabel();
    window.dispatchEvent(new CustomEvent('motionStateChanged', { detail: { paused: motionPaused } }));

    if (motionPaused) {
        stopLoop();
        renderStaticFrame();
    } else {
        startLoop();
    }
}

function initSettingsListeners() {
    seg12h?.addEventListener('click', () => { settings.is12h = true; applySettingsToUI(); saveLocalSettings(); });
    seg24h?.addEventListener('click', () => { settings.is12h = false; applySettingsToUI(); saveLocalSettings(); });

    document.querySelectorAll('.phase-pill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const pid = btn.getAttribute('data-phase');
            if (pid) setThemePhase(pid);
        });
    });

    phaseAutoCycleBtn?.addEventListener('click', () => toggleAutoCycle());

    const setSandboxMode = document.getElementById('setSandboxMode');
    setSandboxMode?.addEventListener('change', () => {
        settings.sandboxMode = Boolean(setSandboxMode.checked);
        if (!settings.sandboxMode) {
            autoCycleActive = false;
            debugPhaseOverride = null;
            debugHolidayOverride = null;
            displayedHour = null;
        }
        currentSeason = '';
        lastRenderedSecond = '';
        applySettingsToUI();
        if (currentSeason) initSeasonParticles(currentSeason);
        const now = performance.now();
        const { c, dayFade } = renderClockAndSky(1);
        window.DayNightLandscape?.renderDynamic(now, 0, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
        saveLocalSettings();
    });

    const setSeasonOverride = document.getElementById('setSeasonOverride');
    setSeasonOverride?.addEventListener('change', () => {
        if (!settings.sandboxMode) {
            setSeasonOverride.value = 'auto';
            return;
        }
        settings.seasonOverride = setSeasonOverride.value || 'auto';
        currentSeason = '';
        lastRenderedSecond = '';
        const now = performance.now();
        const { c, dayFade } = renderClockAndSky(1);
        window.DayNightLandscape?.renderDynamic(now, 0, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
        saveLocalSettings();
    });

    const setHolidayOverride = document.getElementById('setHolidayOverride');
    setHolidayOverride?.addEventListener('change', () => {
        if (!settings.sandboxMode) {
            setHolidayOverride.value = 'auto';
            return;
        }
        settings.holidayOverride = setHolidayOverride.value || 'auto';
        debugHolidayOverride = null;
        lastRenderedSecond = '';
        const now = performance.now();
        const { c, dayFade } = renderClockAndSky(1);
        window.DayNightLandscape?.renderDynamic(now, 0, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
        saveLocalSettings();
    });

    document.querySelectorAll('input[name="timeFormat"]').forEach(r => {
        r.addEventListener('change', () => { settings.is12h = r.value === '12'; applySettingsToUI(); saveLocalSettings(); });
    });
    document.querySelectorAll('input[name="tempUnit"]').forEach(r => {
        r.addEventListener('change', () => { settings.tempUnit = r.value; applySettingsToUI(); saveLocalSettings(); });
    });
    document.querySelectorAll('input[name="fpsMode"]').forEach(r => {
        r.addEventListener('change', () => {
            if (r.checked) {
                settings.fpsMode = r.value;
                latencyUnitScale = 1;
                ecoSlotADt = 0;
                ecoSlotBDt = 0;
                ecoParity = 0;
                syncFpsQualityUI();
                initStars();
                initParts();
                if (currentSeason) initSeasonParticles(currentSeason);
                lastRenderedSecond = '';
                const now = performance.now();
                const { c, dayFade } = renderClockAndSky(1);
                drawStars(now, 0, c.star);
                drawParts(now, c.star, 0);
                drawSeasonParticles(now, dayFade, 0);
                window.DayNightLandscape?.renderDynamic(now, 0, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
                saveLocalSettings();
            }
        });
    });
    document.querySelectorAll('input[name="appLang"]').forEach(r => {
        r.addEventListener('change', () => {
            if (r.checked) {
                applyLanguage(r.value);
                lastRenderedSecond = '';
                renderClockAndSky(1);
                saveLocalSettings();
                requestAnimationFrame(() => window.__dayNightLayoutGuard?.autoRemediate());
            }
        });
    });

    document.querySelectorAll('input[name="glassMode"]').forEach(r => {
        r.addEventListener('change', () => {
            if (r.checked) {
                settings.glassMode = r.value === 'subtle' ? 'subtle' : 'vibrant';
                root.dataset.glass = settings.glassMode;
                saveLocalSettings();
            }
        });
    });

    const setFireflies = document.getElementById('setFireflies');
    setFireflies?.addEventListener('change', () => {
        settings.showFireflies = setFireflies.checked;
        saveLocalSettings();
        const { c, dayFade } = renderClockAndSky(1);
        drawParts(performance.now(), c.star, 0);
        window.DayNightLandscape?.renderDynamic(performance.now(), 0, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
    });

    themeCardSelector?.addEventListener('click', cycleTheme);
    document.getElementById('motionToggleBtn')?.addEventListener('click', () => setMotionPaused(!motionPaused, true));

    const settingsBtn = document.getElementById('settingsBtn');
    const settingsOverlay = document.getElementById('settingsOverlay');
    const settingsDrawer = document.getElementById('settingsDrawer');
    const settingsClose = document.getElementById('settingsClose');
    const settingsResetBtn = document.getElementById('settingsResetBtn');
    const tzPillBtn = document.getElementById('tzPillBtn');
    const tzSelectWrap = document.getElementById('tzSelectWrap');
    const weatherWidget = document.getElementById('weatherWidget');

    const openSettings = () => {
        settingsDrawer?.classList.add('open');
        settingsDrawer?.setAttribute('aria-hidden', 'false');
        settingsOverlay?.classList.add('open');
    };
    const closeSettings = () => {
        settingsDrawer?.classList.remove('open');
        settingsDrawer?.setAttribute('aria-hidden', 'true');
        settingsOverlay?.classList.remove('open');
    };

    settingsBtn?.addEventListener('click', openSettings);
    settingsOverlay?.addEventListener('click', closeSettings);
    settingsClose?.addEventListener('click', closeSettings);

    document.getElementById('introGuideBtn')?.addEventListener('click', () => {
        closeSettings();
        openIntro();
    });

    tzPillBtn?.addEventListener('click', () => {
        openSettings();
        if (setTimezoneSelect) {
            setTimezoneSelect.scrollIntoView({ behavior: 'auto', block: 'center' });
            setTimezoneSelect.focus({ preventScroll: true });
        }
        if (tzSelectWrap) {
            tzSelectWrap.classList.remove('pulse-highlight');
            void tzSelectWrap.offsetWidth;
            tzSelectWrap.classList.add('pulse-highlight');
            setTimeout(() => tzSelectWrap.classList.remove('pulse-highlight'), 1200);
        }
    });

    const refreshWeatherAction = () => {
        if (weatherWidget) {
            weatherWidget.classList.add('refreshing');
            setTimeout(() => weatherWidget.classList.remove('refreshing'), 600);
        }
        fetchWeather(weatherLat, weatherLon);
        const dict = I18N[settings.language || 'en'] || I18N.en;
        window.showHudToast?.(dict.toastWeatherRefreshed || 'Weather telemetry refreshed');
    };
    weatherWidget?.addEventListener('click', refreshWeatherAction);
    weatherWidget?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            refreshWeatherAction();
        }
    });

    settingsResetBtn?.addEventListener('click', () => {
        settings = { ...DEFAULTS };
        autoCycleActive = false;
        debugPhaseOverride = null;
        debugMonthOverride = null;
        debugDateOverride = null;
        debugHolidayOverride = null;
        displayedHour = null;
        currentSeason = '';
        applySettingsToUI();
        initStars();
        initParts();
        if (currentSeason) initSeasonParticles(currentSeason);
        const now = performance.now();
        const { c, dayFade } = renderClockAndSky(1);
        window.DayNightLandscape?.renderDynamic(now, 0, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
        saveLocalSettings();
        const dict = I18N[settings.language || 'en'] || I18N.en;
        window.showHudToast?.(dict.toastSettingsReset || 'Preferences restored to defaults');
    });

    document.addEventListener('keydown', (e) => {
        const introOverlay = document.getElementById('introOverlay');
        if (introOverlay?.classList.contains('open') && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            dismissIntro(true);
            return;
        }
        if (e.key === 'Escape' && settingsDrawer?.classList.contains('open')) {
            closeSettings();
        }
    });
}

function openIntro() {
    const introOverlay = document.getElementById('introOverlay');
    if (!introOverlay) return;
    introOverlay.classList.add('open');
    introOverlay.setAttribute('aria-hidden', 'false');
}

function dismissIntro(persist = true) {
    const introOverlay = document.getElementById('introOverlay');
    if (introOverlay) {
        introOverlay.classList.remove('open');
        introOverlay.setAttribute('aria-hidden', 'true');
    }
    if (persist) {
        try { localStorage.setItem(INTRO_SEEN_KEY, '1'); } catch {}
    }
}

function initIntroOverlay() {
    const introOverlay = document.getElementById('introOverlay');
    if (!introOverlay) return;
    introOverlay.addEventListener('click', (e) => {
        if (!introOverlay.classList.contains('open')) return;
        e.preventDefault();
        e.stopPropagation();
        dismissIntro(true);
    });
    let seen = false;
    try { seen = localStorage.getItem(INTRO_SEEN_KEY) === '1'; } catch {}
    if (!seen) openIntro();
}

/* ══════════════════════════════════════════
   TOAST, GLASS SHEEN, KEYBOARD SHORTCUTS & RESPONSIVE GUARD
   ══════════════════════════════════════════ */
let hudToastTimer = 0;
window.showHudToast = (message) => {
    const toast = document.getElementById('hudToast');
    if (!toast || !message) return;
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(hudToastTimer);
    hudToastTimer = setTimeout(() => {
        toast.classList.remove('visible');
    }, 2200);
};
window.getAppToastText = (key, fallback) => {
    const dict = I18N[settings.language || 'en'] || I18N.en;
    return dict[key] || fallback;
};

function initInteractiveGlassSheen() {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const targets = document.querySelectorAll('.clock-panel, .pomodoro-widget, .lofi-widget');
    targets.forEach((panel) => {
        let pending = false;
        let lastX = 0;
        let lastY = 0;
        panel.addEventListener('pointermove', (e) => {
            if (motionPaused) return;
            lastX = e.clientX;
            lastY = e.clientY;
            if (pending) return;
            pending = true;
            requestAnimationFrame(() => {
                pending = false;
                const r = panel.getBoundingClientRect();
                if (r.width > 0 && r.height > 0) {
                    panel.style.setProperty('--mx', `${(lastX - r.left).toFixed(1)}px`);
                    panel.style.setProperty('--my', `${(lastY - r.top).toFixed(1)}px`);
                }
            });
        }, { passive: true });
    });
}

function initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        if (!e.altKey || e.ctrlKey || e.metaKey) return;
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;

        const key = e.key.toLowerCase();
        if (key === 'f') {
            e.preventDefault();
            document.getElementById('focusBtn')?.click();
        } else if (key === 't') {
            e.preventDefault();
            document.getElementById('todoBtn')?.click();
        } else if (key === 's') {
            e.preventDefault();
            const sd = document.getElementById('settingsDrawer');
            if (sd?.classList.contains('open')) document.getElementById('settingsClose')?.click();
            else document.getElementById('settingsBtn')?.click();
        } else if (key === 'm') {
            e.preventDefault();
            document.getElementById('motionToggleBtn')?.click();
        } else if (key === 'p') {
            e.preventDefault();
            const mini = document.getElementById('pomoMiniPlay');
            const widget = document.getElementById('pomodoroWidget');
            if (widget?.classList.contains('minimized') && mini) {
                mini.click();
            } else {
                const pauseBtn = document.getElementById('pomoPause');
                const playBtn = document.getElementById('pomoPlay');
                if (pauseBtn && getComputedStyle(pauseBtn).display !== 'none') pauseBtn.click();
                else playBtn?.click();
            }
        } else if (key === 'l') {
            e.preventDefault();
            document.getElementById('lofiToggle')?.click();
        }
    });
}

const ResponsiveLayoutGuard = (() => {
    const PAIRS = [
        ['#clockPanel', '#pomodoroWidget'],
        ['#clockPanel', '#lofiWidget'],
        ['#pomodoroWidget', '#lofiWidget'],
        ['#exhibitionHubLink', '#weatherWidget'],
        ['#topBtnGroup', '#topPoemBar'],
        ['#topPoemBar', '#clockPanel']
    ];
    const STRICT_IDS = ['#clockPanel', '#pomodoroWidget', '#lofiWidget', '#topBtnGroup'];

    function isShown(el) {
        if (!el) return false;
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity || '1') <= 0.05) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
    }

    function checkLayout() {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const overflowX = (document.documentElement?.scrollWidth || 0) > vw + 1 ||
            (document.body?.scrollWidth || 0) > vw + 1;

        const outOfBounds = [];
        for (const sel of STRICT_IDS) {
            const el = document.querySelector(sel);
            if (!isShown(el)) continue;
            const r = el.getBoundingClientRect();
            if (r.left < -0.5 || r.top < -0.5 || r.right > vw + 0.5 || r.bottom > vh + 0.5) {
                outOfBounds.push({ sel, rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom } });
            }
        }

        const overlaps = [];
        for (const [selA, selB] of PAIRS) {
            const a = document.querySelector(selA);
            const b = document.querySelector(selB);
            if (!isShown(a) || !isShown(b)) continue;
            const ra = a.getBoundingClientRect();
            const rb = b.getBoundingClientRect();
            const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
            const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
            if (ox > 1 && oy > 1) {
                overlaps.push({ selA, selB, ox: Number(ox.toFixed(1)), oy: Number(oy.toFixed(1)) });
            }
        }

        // Verify top menu bar items stay inside #topBtnGroup without overlapping each other or #brandHeader
        const menuContainer = document.getElementById('topBtnGroup');
        const menuItems = ['#fpsStatusPill', '#motionToggleBtn', '#focusBtn', '#todoBtn', '#settingsBtn']
            .map(sel => [sel, document.querySelector(sel)])
            .filter(([, el]) => isShown(el));
        if (isShown(menuContainer)) {
            const mr = menuContainer.getBoundingClientRect();
            for (const [sel, el] of menuItems) {
                const r = el.getBoundingClientRect();
                if (r.left < mr.left - 0.5 || r.right > mr.right + 0.5 || r.top < mr.top - 0.5 || r.bottom > mr.bottom + 0.5) {
                    outOfBounds.push({ sel: `${sel} (outside #topBtnGroup)`, rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom } });
                }
            }
            for (let i = 0; i < menuItems.length; i++) {
                for (let j = i + 1; j < menuItems.length; j++) {
                    const ra = menuItems[i][1].getBoundingClientRect();
                    const rb = menuItems[j][1].getBoundingClientRect();
                    const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
                    const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
                    if (ox > 0.5 && oy > 0.5) {
                        overlaps.push({ selA: menuItems[i][0], selB: menuItems[j][0], ox: Number(ox.toFixed(1)), oy: Number(oy.toFixed(1)) });
                    }
                }
            }
        }

        const brand = document.getElementById('brandHeader');
        if (isShown(brand)) {
            const br = brand.getBoundingClientRect();
            for (const sel of ['.hud-top-left', '#topBtnGroup']) {
                const el = document.querySelector(sel);
                if (!isShown(el)) continue;
                const r = el.getBoundingClientRect();
                const ox = Math.min(br.right, r.right) - Math.max(br.left, r.left);
                const oy = Math.min(br.bottom, r.bottom) - Math.max(br.top, r.top);
                if (ox > 0.5 && oy > 0.5) {
                    overlaps.push({ selA: '#brandHeader', selB: sel, ox: Number(ox.toFixed(1)), oy: Number(oy.toFixed(1)) });
                }
            }
        }

        const leftBox = document.querySelector('.hud-top-left');
        if (isShown(leftBox)) {
            const lr = leftBox.getBoundingClientRect();
            for (const sel of ['#exhibitionHubLink', '#weatherWidget']) {
                const el = document.querySelector(sel);
                if (!isShown(el)) continue;
                const r = el.getBoundingClientRect();
                if (r.left < lr.left - 0.5 || r.right > lr.right + 0.5 || r.top < lr.top - 0.5 || r.bottom > lr.bottom + 0.5) {
                    outOfBounds.push({ sel: `${sel} (outside .hud-top-left)`, rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom } });
                }
            }
        }

        // Verify icon-only square buttons keep their active SVG icons cleanly inside bounds
        const iconBtns = ['#pomoMinimize', '#pomoMiniPlay', '#lofiMinimizeBtn', '#lofiMiniPlayBtn', '#poemNextBtn', '#poemDismissBtn'];
        for (const sel of iconBtns) {
            const btn = document.querySelector(sel);
            if (!isShown(btn)) continue;
            const br = btn.getBoundingClientRect();
            const activeSvg = Array.from(btn.querySelectorAll('svg')).find((svg) => getComputedStyle(svg).display !== 'none');
            if (!activeSvg) continue;
            const sr = activeSvg.getBoundingClientRect();
            if (sr.left < br.left - 1 || sr.right > br.right + 1 || sr.top < br.top - 1 || sr.bottom > br.bottom + 1) {
                outOfBounds.push({ sel: `${sel} svg (clipped)`, rect: { left: sr.left, top: sr.top, right: sr.right, bottom: sr.bottom } });
            }
        }

        return {
            ok: !overflowX && outOfBounds.length === 0 && overlaps.length === 0,
            vw,
            vh,
            overflowX,
            outOfBounds,
            overlaps,
            density: root.dataset.density || 'normal'
        };
    }

    function autoRemediate() {
        if (root.hasAttribute('data-density')) root.removeAttribute('data-density');
        const first = checkLayout();
        if (first.ok) return first;
        root.dataset.density = 'ultra-compact';
        return checkLayout();
    }

    return { checkLayout, autoRemediate };
})();

/* ══════════════════════════════════════════
   POETRY BAR ENGINE
   ══════════════════════════════════════════ */
const POEMS_50 = [
    { text: "Shall I compare thee to a summer's day? Thou art more lovely and more temperate.", author: "William Shakespeare" },
    { text: "Two roads diverged in a wood, and I— I took the one less traveled by, and that has made all the difference.", author: "Robert Frost" },
    { text: "Hope is the thing with feathers that perches in the soul and sings the tune without the words.", author: "Emily Dickinson" },
    { text: "Clouds come floating into my life, no longer to carry rain or usher storm, but to add color to my sunset sky.", author: "Rabindranath Tagore" },
    { text: "A thing of beauty is a joy for ever: Its loveliness increases; it will never pass into nothingness.", author: "John Keats" },
    { text: "Let everything happen to you: beauty and terror. Just keep going. No feeling is final.", author: "Rainer Maria Rilke" },
    { text: "Out beyond ideas of wrongdoing and rightdoing there is a field. I'll meet you there.", author: "Rumi" },
    { text: "If Winter comes, can Spring be far behind?", author: "Percy Bysshe Shelley" },
    { text: "She walks in beauty, like the night of cloudless climes and starry skies.", author: "Lord Byron" },
    { text: "I wandered lonely as a cloud that floats on high o'er vales and hills.", author: "William Wordsworth" },
    { text: "Tell me, what is it you plan to do with your one wild and precious life?", author: "Mary Oliver" },
    { text: "Even the darkest night will end and the sun will rise.", author: "Victor Hugo" },
    { text: "The old pond; a frog leaps into the water, a sound of water.", author: "Matsuo Basho" },
    { text: "To see a World in a Grain of Sand and a Heaven in a Wild Flower, hold Infinity in the palm of your hand.", author: "William Blake" },
    { text: "We are all in the gutter, but some of us are looking at the stars.", author: "Oscar Wilde" },
    { text: "The wound is the place where the Light enters you.", author: "Jalal al-Din Rumi" },
    { text: "Dwell on the beauty of life. Watch the stars, and see yourself running with them.", author: "Marcus Aurelius" },
    { text: "The journey of a thousand miles begins with a single step.", author: "Lao Tzu" }
];

let poemIndex = 0;
let poemDisappearTimer = null;
let poemReappearTimer = null;
const poemBar = document.getElementById('topPoemBar');
const poemText = document.getElementById('topPoemText');
const poemAuthor = document.getElementById('topPoemAuthor');
const poemCounter = document.getElementById('poemCounter');
const poemCycleBtn = document.getElementById('poemCycleBtn');
const poemNextBtn = document.getElementById('poemNextBtn');
const poemDismissBtn = document.getElementById('poemDismissBtn');

function setPoemDisplay(idx) {
    poemIndex = (idx + POEMS_50.length) % POEMS_50.length;
    const p = POEMS_50[poemIndex];
    if (poemText) poemText.textContent = `"${p.text}"`;
    if (poemAuthor) poemAuthor.textContent = `— ${p.author}`;
    if (poemCounter) {
        poemCounter.textContent = `${String(poemIndex + 1).padStart(2, '0')}/${String(POEMS_50.length).padStart(2, '0')}`;
    }
}

function hidePoemAndSchedule() {
    if (!poemBar) return;
    clearTimeout(poemDisappearTimer);
    clearTimeout(poemReappearTimer);
    poemBar.classList.add('fading-out');
    poemReappearTimer = setTimeout(showNextPoem, 5 * 60 * 1000);
}

function showNextPoem() {
    if (!poemBar) return;
    clearTimeout(poemDisappearTimer);
    clearTimeout(poemReappearTimer);
    setPoemDisplay(poemIndex + 1);
    poemBar.classList.remove('fading-out');
    poemDisappearTimer = setTimeout(hidePoemAndSchedule, 30 * 1000);
}

function cyclePoemImmediate() {
    if (!poemBar) return;
    clearTimeout(poemDisappearTimer);
    clearTimeout(poemReappearTimer);
    poemBar.classList.add('swapping');
    setTimeout(() => {
        setPoemDisplay(poemIndex + 1);
        poemBar.classList.remove('swapping', 'fading-out');
    }, 120);
    poemDisappearTimer = setTimeout(hidePoemAndSchedule, 30 * 1000);
}

function initPoemBar() {
    if (!poemBar) return;
    setPoemDisplay(0);
    poemBar.classList.remove('fading-out');
    poemDisappearTimer = setTimeout(hidePoemAndSchedule, 30 * 1000);
    poemCycleBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        cyclePoemImmediate();
    });
    poemNextBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        cyclePoemImmediate();
    });
    poemDismissBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        hidePoemAndSchedule();
    });
}

/* ══════════════════════════════════════════
   MAIN 60-120FPS ENGINE & TRUE RAF SLEEP
   ══════════════════════════════════════════ */
let lastRenderedSecond = '';
let lastPhaseId = '';
let fpsFrameCount = 0;
let fpsLastSampleTs = 0;
let prevTs = 0;
let ecoSlotADt = 0;
let ecoSlotBDt = 0;
let ecoParity = 0;
let currentFps = 60;
let rafId = 0;
const fpsValueDisplay = document.getElementById('fpsValueDisplay');

function applySkyVisuals(c, dayFade, season, visualHour) {
    let tintC = 'transparent', tintO = 0;
    if (season === 'Autumn') { tintC = '#FFB300'; tintO = 0.14; }
    if (season === 'Winter') { tintC = '#FFFFFF'; tintO = 0.22; }
    seasonTint.style.background = tintC;
    seasonTint.style.opacity = String(season === 'Winter' ? Math.max(0.08, tintO * (0.4 + 0.6 * dayFade)) : tintO * dayFade);

    const blendS = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const isGolden = (visualHour >= 4.8 && visualHour < 7.6) || (visualHour >= 16.8 && visualHour < 19.6);
    if (season === 'Winter') {
        const baseSnow = blendS([48, 60, 96], [240, 248, 255], dayFade);
        const snowC = isGolden ? blendS(baseSnow, [246, 186, 152], 0.42) : baseSnow;
        c.l1[0] = blendS(c.l1[0], snowC, 0.80);
        c.l2[0] = blendS(c.l2[0], snowC, 0.84);
        c.l3[0] = blendS(c.l3[0], snowC, 0.88);
        c.l4[0] = blendS(c.l4[0], snowC, 0.90);
        c.l5[0] = blendS(c.l5[0], snowC, 0.94);
        const snowBody = isGolden ? blendS([68, 54, 88], [218, 166, 152], 0.42) : blendS([32, 44, 78], [186, 206, 232], dayFade);
        c.l1[1] = blendS(c.l1[1], snowBody, 0.48);
        c.l2[1] = blendS(c.l2[1], snowBody, 0.44);
        c.l3[1] = blendS(c.l3[1], snowBody, 0.40);
        c.l4[1] = blendS(c.l4[1], snowBody, 0.36);
    } else if (season === 'Spring') {
        c.l4[0] = blendS(c.l4[0], [44, 108, 74], 0.28 * dayFade);
        c.l5[0] = blendS(c.l5[0], [52, 134, 72], 0.44 * dayFade);
    } else if (season === 'Summer') {
        c.l4[0] = blendS(c.l4[0], [34, 96, 60], 0.30 * dayFade);
        c.l5[0] = blendS(c.l5[0], [42, 122, 62], 0.46 * dayFade);
    } else if (season === 'Autumn') {
        c.l4[0] = blendS(c.l4[0], [88, 106, 52], 0.28 * dayFade);
        c.l5[0] = blendS(c.l5[0], [92, 124, 54], 0.42 * dayFade);
    }

    const skyLower = blendS(c.skyB, c.hor, Math.min(0.45, c.horOp * 0.55));
    scene.style.background = `linear-gradient(180deg, ${rgb(c.skyT)} 0%, ${rgb(c.skyM)} 42%, ${rgb(c.skyB)} 74%, ${rgb(skyLower)} 100%)`;
    document.getElementById('skyRadial').style.background = c.rad;
    document.getElementById('skyHaze').style.background = c.haze;

    const ridgeRgb = isGolden ? [255, 206, 146] : (dayFade > 0.35 ? [228, 242, 255] : [148, 184, 248]);
    const ridgeOp = dayFade > 0.35 ? (isGolden ? 0.28 : 0.19) : 0.14;
    const ridgeShadowRgb = isGolden ? [36, 18, 42] : (dayFade > 0.35 ? [14, 34, 62] : [6, 8, 24]);
    const ridgeShadowOp = dayFade > 0.35 ? (isGolden ? 0.20 : 0.15) : 0.24;
    const snowCapRgb = isGolden ? [255, 224, 198] : (dayFade > 0.35 ? [246, 250, 255] : [172, 200, 238]);
    const snowCapOp = season === 'Winter' ? (0.52 + 0.38 * dayFade) : (0.16 + 0.24 * dayFade);
    const mistRgb = season === 'Winter'
        ? (isGolden ? blendS([160, 118, 140], [244, 186, 152], 0.55) : blendS([76, 98, 144], [228, 240, 255], dayFade))
        : (isGolden ? [248, 174, 134] : blendS([68, 54, 140], [206, 226, 248], dayFade));
    const mistOp = isGolden ? 0.42 : (0.24 + 0.14 * dayFade);

    const midStop = (pair) => blendS(pair[0], pair[1], 0.50);
    const horRgbStr = `${c.hor[0] | 0}, ${c.hor[1] | 0}, ${c.hor[2] | 0}`;
    const mistRgbStr = `${mistRgb[0] | 0}, ${mistRgb[1] | 0}, ${mistRgb[2] | 0}`;

    const s = root.style;
    root.dataset.season = season.toLowerCase();
    s.setProperty('--star-opacity', c.star);
    s.setProperty('--ray-color', c.rayC);
    s.setProperty('--ray-opacity', c.rayOp);
    s.setProperty('--horizon-color', rgb(c.hor));
    s.setProperty('--horizon-rgb', horRgbStr);
    s.setProperty('--horizon-opacity', c.horOp);
    s.setProperty('--l1-peak', rgb(c.l1[0])); s.setProperty('--l1-mid', rgb(midStop(c.l1))); s.setProperty('--l1-body', rgb(c.l1[1]));
    s.setProperty('--l2-peak', rgb(c.l2[0])); s.setProperty('--l2-mid', rgb(midStop(c.l2))); s.setProperty('--l2-body', rgb(c.l2[1]));
    s.setProperty('--l3-peak', rgb(c.l3[0])); s.setProperty('--l3-mid', rgb(midStop(c.l3))); s.setProperty('--l3-body', rgb(c.l3[1]));
    s.setProperty('--l4-peak', rgb(c.l4[0])); s.setProperty('--l4-mid', rgb(midStop(c.l4))); s.setProperty('--l4-body', rgb(c.l4[1]));
    s.setProperty('--l5-peak', rgb(c.l5[0])); s.setProperty('--l5-mid', rgb(midStop(c.l5))); s.setProperty('--l5-body', rgb(c.l5[1]));
    s.setProperty('--gnd-color', rgb(c.gnd));
    s.setProperty('--ridge-lit', `rgba(${ridgeRgb[0]},${ridgeRgb[1]},${ridgeRgb[2]},1)`);
    s.setProperty('--ridge-lit-op', ridgeOp.toFixed(2));
    s.setProperty('--ridge-shadow', `rgba(${ridgeShadowRgb[0]},${ridgeShadowRgb[1]},${ridgeShadowRgb[2]},1)`);
    s.setProperty('--ridge-shadow-op', ridgeShadowOp.toFixed(2));
    s.setProperty('--snow-cap-color', `rgba(${snowCapRgb[0]},${snowCapRgb[1]},${snowCapRgb[2]},1)`);
    s.setProperty('--snow-cap-op', snowCapOp.toFixed(2));
    s.setProperty('--mist-color', `rgba(${mistRgbStr},0.34)`);
    s.setProperty('--mist-rgb', mistRgbStr);
    s.setProperty('--mist-op', mistOp.toFixed(2));

    window.DayNightLandscape?.renderStatic(season, dayFade, visualHour, currentHolidayId, settings.fpsMode);

    const phaseId = getPhaseId(visualHour);
    if (phaseId !== lastPhaseId) {
        lastPhaseId = phaseId;
        root.dataset.phase = phaseId;
        if (autoCycleActive && phaseCurrentLabel) {
            const dict = I18N[settings.language || 'en'] || I18N.en;
            const lbl = dict.phaseLabels?.[phaseId] || phaseId;
            phaseCurrentLabel.textContent = `${lbl} · 7-Phase`;
        }
    }

    posCel(visualHour);
}

function renderClockAndSky(dt = 1) {
    const targetDate = getEffectiveDate();

    const season = getEffectiveSeason(targetDate);
    if (currentSeason !== season) {
        currentSeason = season;
        initSeasonParticles(season);
    }

    const nextHolidayObj = getEffectiveHoliday(targetDate);
    currentHolidayObj = nextHolidayObj;
    currentHolidayId = nextHolidayObj ? nextHolidayObj.id : null;
    if (currentHolidayId) root.dataset.holiday = currentHolidayId;
    else root.removeAttribute('data-holiday');

    const activeThemeKey = debugPhaseOverride || (settings.sandboxMode ? (settings.theme || 'auto') : 'auto');
    const currentT = THEMES.find(t => t.id === activeThemeKey) || THEMES[THEMES.length - 1];
    const realHour = targetDate.getHours() + targetDate.getMinutes() / 60 + targetDate.getSeconds() / 3600;
    let targetHour;

    if (autoCycleActive && !debugPhaseOverride) {
        autoCycleHour = (autoCycleHour + 0.011 * dt) % 24;
        displayedHour = autoCycleHour;
        targetHour = autoCycleHour;
    } else {
        targetHour = currentT.fixedH !== null ? currentT.fixedH : realHour;
        if (displayedHour === null || Number.isNaN(displayedHour) || motionPaused || debugPhaseOverride) {
            displayedHour = targetHour;
        } else {
            let diff = targetHour - displayedHour;
            if (diff > 12) diff -= 24;
            if (diff < -12) diff += 24;
            if (Math.abs(diff) < 0.015) displayedHour = targetHour;
            else displayedHour = ((displayedHour + diff * Math.min(1, 0.14 * dt)) % 24 + 24) % 24;
        }
    }

    const visualHour = displayedHour;
    const isTransitioning = (autoCycleActive && !debugPhaseOverride) || Math.abs(targetHour - visualHour) > 0.02;
    const c = getC(visualHour);
    const dayFade = Math.max(0, Math.min(1, 1 - Math.abs(visualHour - 12) / 5.5));

    const hours24 = targetDate.getHours();
    const mm = String(targetDate.getMinutes()).padStart(2, '0');
    const ss = String(targetDate.getSeconds()).padStart(2, '0');
    const clockKey = `${hours24}:${mm}:${ss}:${settings.is12h}:${activeThemeKey}:${settings.language}:${currentSeason}:${currentHolidayId || 'none'}:${settings.sandboxMode ? 1 : 0}`;

    if (isTransitioning) {
        applySkyVisuals(c, dayFade, currentSeason, visualHour);
    }

    if (clockKey !== lastRenderedSecond) {
        lastRenderedSecond = clockKey;
        if (!isTransitioning) {
            applySkyVisuals(c, dayFade, currentSeason, visualHour);
        }

        const curDict = I18N[settings.language] || I18N.en;
        const holidayBadge = document.getElementById('holidayStatusBadge');
        if (holidayBadge) {
            if (currentHolidayId) {
                holidayBadge.textContent = curDict.holidayLabels?.[currentHolidayId] || currentHolidayObj?.name || currentHolidayId;
                holidayBadge.hidden = false;
            } else {
                holidayBadge.textContent = '';
                holidayBadge.hidden = true;
            }
        }
        const holidayCaption = document.getElementById('holidayActiveCaption');
        if (holidayCaption) {
            const hLabel = currentHolidayId
                ? (curDict.holidayLabels?.[currentHolidayId] || currentHolidayObj?.name || currentHolidayId)
                : (curDict.holidayLabels?.[settings.sandboxMode ? (settings.holidayOverride || 'auto') : 'auto'] || 'Auto');
            holidayCaption.textContent = currentHolidayId ? hLabel : `${hLabel}`;
        }
        const seasonCaption = document.getElementById('seasonActiveCaption');
        if (seasonCaption) {
            seasonCaption.textContent = settings.sandboxMode && settings.seasonOverride !== 'auto'
                ? `${season} (Sandbox)`
                : `${season} (Auto)`;
        }

        if (settings.is12h) {
            const period = hours24 >= 12 ? 'PM' : 'AM';
            const h12 = hours24 % 12 || 12;
            if (clockDigits) clockDigits.textContent = `${String(h12).padStart(2, '0')}:${mm}:${ss}`;
            if (clockPeriod) {
                clockPeriod.textContent = period;
                clockPeriod.hidden = false;
            }
        } else {
            if (clockDigits) clockDigits.textContent = `${String(hours24).padStart(2, '0')}:${mm}:${ss}`;
            if (clockPeriod) clockPeriod.hidden = true;
        }

        const dateLocales = { en: 'en-US', vi: 'vi-VN', th: 'th-TH' };
        const dateOptions = { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' };
        if (clockDate) clockDate.textContent = targetDate.toLocaleDateString(dateLocales[settings.language] || 'en-US', dateOptions);

        if (greetEl) greetEl.textContent = curDict.greetings?.[c.greet] || c.greet;
    }

    return { c, dayFade };
}

function renderStaticFrame() {
    const { c, dayFade } = renderClockAndSky(1);
    const now = performance.now();
    drawStars(now, 0, c.star);
    drawParts(now, c.star, 0);
    drawSeasonParticles(now, dayFade, 0);
    window.DayNightLandscape?.renderDynamic(now, 0, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
    if (fpsValueDisplay) fpsValueDisplay.textContent = 'PAUSED';
}

function update(ts) {
    if (document.hidden || motionPaused) {
        rafId = 0;
        return;
    }

    const dt = prevTs ? Math.min((ts - prevTs) / 16.6667, 2.5) : 1;
    prevTs = ts;

    fpsFrameCount++;
    if (!fpsLastSampleTs) fpsLastSampleTs = ts;
    const elapsed = ts - fpsLastSampleTs;
    if (elapsed >= 1000) {
        currentFps = Math.min(120, Math.max(1, Math.round((fpsFrameCount * 1000) / elapsed)));
        const avgMsNum = simulatedLatencyMs > 0 ? simulatedLatencyMs : (elapsed / fpsFrameCount);
        const avgMs = avgMsNum.toFixed(1);
        fpsFrameCount = 0;
        fpsLastSampleTs = ts;
        if (fpsValueDisplay) fpsValueDisplay.textContent = `${currentFps} FPS`;
        const fpsPillEl = document.getElementById('fpsStatusPill');
        if (fpsPillEl) fpsPillEl.title = `Frame Rate: ${currentFps} FPS (${avgMs}ms) • Offline Service Worker Telemetry`;

        if (settings.fpsMode === 'auto' || settings.fpsMode === 'eco') {
            if (elapsed < 2200 && (avgMsNum > 26 && currentFps < 44)) {
                latencyUnitScale = Math.max(0.42, Number((latencyUnitScale * 0.72).toFixed(2)));
            } else if (avgMsNum <= 18 && currentFps >= 52 && latencyUnitScale < 1) {
                latencyUnitScale = Math.min(1, Number((latencyUnitScale + 0.14).toFixed(2)));
            }
        } else {
            latencyUnitScale = 1;
        }
    }

    const { c, dayFade } = renderClockAndSky(dt);

    if (settings.fpsMode === 'eco') {
        ecoSlotADt = Math.min(2.5, ecoSlotADt + dt);
        ecoSlotBDt = Math.min(2.5, ecoSlotBDt + dt);
        ecoParity = 1 - ecoParity;
        if (ecoParity === 0) {
            const dtA = ecoSlotADt;
            ecoSlotADt = 0;
            maybeShoot(ts, c.star);
            drawStars(ts, dtA, c.star);
            drawParts(ts, c.star, dtA);
        } else {
            const dtB = ecoSlotBDt;
            ecoSlotBDt = 0;
            drawSeasonParticles(ts, dayFade, dtB);
            window.DayNightLandscape?.renderDynamic(ts, dtB, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
        }
    } else {
        maybeShoot(ts, c.star);
        drawStars(ts, dt, c.star);
        drawParts(ts, c.star, dt);
        drawSeasonParticles(ts, dayFade, dt);
        window.DayNightLandscape?.renderDynamic(ts, dt, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
    }

    rafId = requestAnimationFrame(update);
}

function startLoop() {
    if (!rafId && !document.hidden && !motionPaused) {
        prevTs = 0;
        ecoSlotADt = 0;
        ecoSlotBDt = 0;
        ecoParity = 0;
        fpsLastSampleTs = 0;
        fpsFrameCount = 0;
        rafId = requestAnimationFrame(update);
    }
}

function stopLoop() {
    if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
    }
}

/* ══════════════════════════════════════════
   OFFLINE SERVICE WORKER & NETWORK TELEMETRY
   ══════════════════════════════════════════ */
function initOfflineAndNetworkTelemetry() {
    const netText = document.getElementById('netStatusText');
    const fpsPill = document.getElementById('fpsStatusPill');
    const swStatus = document.getElementById('swOfflineStatus');

    const updateNetBadge = () => {
        const online = navigator.onLine !== false;
        if (netText) netText.textContent = online ? 'ONLINE' : 'OFFLINE READY';
        if (fpsPill) fpsPill.classList.toggle('offline', !online);
    };
    window.addEventListener('online', updateNetBadge);
    window.addEventListener('offline', updateNetBadge);
    updateNetBadge();

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
        navigator.serviceWorker.register('sw.js').then(() => {
            if (swStatus) swStatus.textContent = 'Service Worker Active (clocktime33-offline-v4.4) • 100% Offline Ready';
        }).catch(() => {});
    }
}

/* ══════════════════════════════════════════
   INITIALIZATION
   ══════════════════════════════════════════ */
function init() {
    loadLocalSettings();
    applyUrlOverrides();
    initTimezoneUI();
    initSettingsListeners();
    window.DayNightLandscape?.init();
    applySettingsToUI();
    initPoemBar();
    initInteractiveGlassSheen();
    initKeyboardShortcuts();
    initIntroOverlay();
    initOfflineAndNetworkTelemetry();

    initStars();
    initParts();
    renderStaticFrame();
    setMotionPaused(motionPaused, false);
    requestAnimationFrame(() => ResponsiveLayoutGuard.autoRemediate());
    document.fonts?.ready?.then(() => ResponsiveLayoutGuard.autoRemediate()).catch(() => {});
    setTimeout(() => ResponsiveLayoutGuard.autoRemediate(), 160);

    const host = window.location.hostname.toLowerCase();
    const isStandaloneNetlify = /\.netlify\.app$/i.test(host) && host !== 'museum-frontend-1305.netlify.app';
    if (isStandaloneNetlify) {
        const hubLink = document.getElementById('exhibitionHubLink');
        if (hubLink) hubLink.href = 'https://museum-frontend-1305.netlify.app/';
    }

    // 1Hz clock safety tick when motion/RAF is paused
    setInterval(() => {
        if (!document.hidden && motionPaused) {
            renderClockAndSky();
        }
    }, 1000);

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopLoop();
        else startLoop();
    });

    window.addEventListener('storage', (e) => {
        if (e.key === MOTION_KEY) setMotionPaused(e.newValue === 'paused', false);
    });

    window.addEventListener('message', (e) => {
        if (e.origin !== window.location.origin) return;
        if (e.data && e.data.type === 'AUG_MOTION_SYNC') {
            setMotionPaused(Boolean(e.data.paused), false);
        }
    });

    const handleResize = () => {
        initStars();
        initParts();
        window.DayNightLandscape?.resize();
        if (currentSeason) initSeasonParticles(currentSeason);
        lastRenderedSecond = '';
        renderStaticFrame();
        requestAnimationFrame(() => ResponsiveLayoutGuard.autoRemediate());
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));
    window.visualViewport?.addEventListener('resize', () => ResponsiveLayoutGuard.autoRemediate());

    fetchWeather(weatherLat, weatherLon);
    setInterval(() => {
        if (!document.hidden) fetchWeather(weatherLat, weatherLon);
    }, 15 * 60 * 1000);

    // One-time cleanup of any injected Netlify badge without heavy ongoing observer
    window.addEventListener('load', () => {
        ResponsiveLayoutGuard.autoRemediate();
        document.querySelectorAll('#netlify-drawer, #netlify-drawer-iframe, netlify-drawer, .netlify-badge, [data-netlify-drawer]').forEach(el => el.remove());
    });
}

window.__dayNightDebug = {
    getPhaseOrder: () => [...PHASE_ORDER],
    setSandboxMode: (enabled) => {
        settings.sandboxMode = Boolean(enabled);
        if (!settings.sandboxMode) {
            autoCycleActive = false;
            debugPhaseOverride = null;
            debugHolidayOverride = null;
            displayedHour = null;
        }
        currentSeason = '';
        lastRenderedSecond = '';
        applySettingsToUI();
        if (currentSeason) initSeasonParticles(currentSeason);
        const now = performance.now();
        const { c, dayFade } = renderClockAndSky(1);
        window.DayNightLandscape?.renderDynamic(now, 0, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
        saveLocalSettings();
    },
    setPhase: (phaseId) => {
        if (!phaseId) {
            debugPhaseOverride = null;
            autoCycleActive = false;
            displayedHour = null;
        } else if (THEMES.some(t => t.id === phaseId)) {
            debugPhaseOverride = phaseId;
            autoCycleActive = false;
            if (settings.sandboxMode) settings.theme = phaseId;
            updateThemeUI();
        }
        lastRenderedSecond = '';
        const now = performance.now();
        const { c, dayFade } = renderClockAndSky(1);
        window.DayNightLandscape?.renderDynamic(now, 0, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
    },
    startAutoCycle: () => toggleAutoCycle(true, { fromDebug: true }),
    stopAutoCycle: () => toggleAutoCycle(false, { fromDebug: true }),
    setDate: (isoOrNull) => {
        debugDateOverride = isoOrNull || null;
        debugMonthOverride = null;
        currentSeason = '';
        lastRenderedSecond = '';
        const now = performance.now();
        const { c, dayFade } = renderClockAndSky(1);
        drawSeasonParticles(now, dayFade, 0);
        window.DayNightLandscape?.renderDynamic(now, 0, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
    },
    setHoliday: (idOrAuto) => {
        debugHolidayOverride = (!idOrAuto || idOrAuto === 'auto') ? null : idOrAuto;
        if (settings.sandboxMode) {
            settings.holidayOverride = idOrAuto || 'auto';
            const sel = document.getElementById('setHolidayOverride');
            if (sel) sel.value = settings.holidayOverride;
        }
        lastRenderedSecond = '';
        const now = performance.now();
        const { c, dayFade } = renderClockAndSky(1);
        window.DayNightLandscape?.renderDynamic(now, 0, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
    },
    setMonth: (monthZeroBased) => {
        debugMonthOverride = monthZeroBased === null ? null : ((Number(monthZeroBased) % 12) + 12) % 12;
        if (settings.sandboxMode) {
            settings.seasonOverride = 'auto';
            const sel = document.getElementById('setSeasonOverride');
            if (sel) sel.value = 'auto';
        }
        currentSeason = '';
        lastRenderedSecond = '';
        const now = performance.now();
        const { c, dayFade } = renderClockAndSky(1);
        drawSeasonParticles(now, dayFade, 0);
        window.DayNightLandscape?.renderDynamic(now, 0, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
    },
    setFpsMode: (mode) => {
        settings.fpsMode = mode;
        latencyUnitScale = 1;
        ecoSlotADt = 0;
        ecoSlotBDt = 0;
        ecoParity = 0;
        syncFpsQualityUI();
        document.querySelectorAll('input[name="fpsMode"]').forEach(r => { r.checked = r.value === (settings.fpsMode || 'auto'); });
        initStars();
        initParts();
        if (currentSeason) initSeasonParticles(currentSeason);
        lastRenderedSecond = '';
        const now = performance.now();
        const { c, dayFade } = renderClockAndSky(1);
        drawSeasonParticles(now, dayFade, 0);
        window.DayNightLandscape?.renderDynamic(now, 0, dayFade, c.star, currentSeason, parts, settings.showFireflies, motionPaused, currentHolidayId, settings.fpsMode);
    },
    setSimulatedLatencyMs: (ms) => {
        simulatedLatencyMs = Number(ms) || 0;
        if (simulatedLatencyMs > 22 && (settings.fpsMode === 'auto' || settings.fpsMode === 'eco')) {
            latencyUnitScale = 0.45;
        } else if (simulatedLatencyMs === 0) {
            latencyUnitScale = 1;
        }
        const { dayFade } = renderClockAndSky(1);
        drawSeasonParticles(performance.now(), dayFade, 0);
    },
    spawnShootingStar: () => Boolean(spawnMeteor(performance.now())),
    openIntro: () => { openIntro(); return true; },
    dismissIntro: (persist = true) => { dismissIntro(persist); return true; },
    getTelemetry: () => ({
        phase: root.dataset.phase || '',
        introVisible: Boolean(document.getElementById('introOverlay')?.classList.contains('open')),
        theme: settings.theme,
        effectiveTheme: getEffectiveThemeId(displayedHour),
        autoCycleActive,
        displayedHour,
        season: currentSeason,
        effectiveSeason: currentSeason,
        sandboxMode: Boolean(settings.sandboxMode),
        activeHoliday: currentHolidayId || null,
        holidayOverride: settings.sandboxMode ? (settings.holidayOverride || 'auto') : 'auto',
        fpsMode: settings.fpsMode,
        latencyUnitScale,
        seasonPartsAllocated: seasonParts.length,
        activeSeasonUnits,
        fireflyPartsAllocated: parts.length,
        fireflyMetrics: {
            count: parts.length,
            maxSpeed: FIREFLY_MAX_SPEED,
            pullStrength: FIREFLY_PULL_STRENGTH,
            attractionRadius: FIREFLY_ATTRACTION_RADIUS,
            orbitStrength: FIREFLY_ORBIT_STRENGTH,
            mouseActive
        },
        activeMeteors: meteors.length,
        landscape: window.DayNightLandscape?.getTelemetry() || null
    })
};

window.__dayNightLayoutGuard = ResponsiveLayoutGuard;

init();
})();
