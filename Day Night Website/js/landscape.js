/* ============================================================================
   Day & Night Cycle — Realistic Multi-Seasonal Landscape, Waterfall Gorge,
   Botanical Meadow, Seasonal Canopy Animations, Holiday Accessories &
   Nighttime Firefly Spotlight Engine (Offscreen Cached, Zero-Alloc Per-Frame)
   ============================================================================ */
(() => {
    'use strict';

    let baseCvs = null, baseCtx = null;
    let lightCvs = null, lightCtx = null;
    let fxCvs = null, fxCtx = null;

    let vw = 0, vh = 0, dpr = 1;
    let baseW = 0, baseH = 0, baseTopY = 0;
    let fxW = 0, fxH = 0, fxTopY = 0;
    let lightW = 0, lightH = 0, lightTopY = 0, lightScale = 0.35;

    let mistSprite = null;
    let foamSprite = null;
    let fireflySpotSprite = null;
    let mountainLitSprite = null;
    let warmGlowSprite = null;
    let roseGlowSprite = null;
    let coolSparkSprite = null;

    let lastStaticKey = '';
    let lastLitKey = '';
    let lastLightWasActive = false;
    let lastLightRenderTs = 0;
    let frozenAnimT = 0;

    let lastFxRenderTs = 0;
    let lastFxCallTs = 0;
    let fxSlowCooldown = 0;
    let lastFxSeason = '';
    let lastFxHolidayId = undefined;
    let lastFxQualityTier = 'auto';
    let lastFxMotionPaused = false;
    let lastFxDayFade = -1;

    let lastCanopySeason = 'Spring';
    let lastCanopyDayFade = 1;
    let lastCanopyHolidayId = null;
    let lastCanopyQualityTier = 'auto';

    let activeHolidayId = null;
    let activeQualityTier = 'auto';
    let staticRepaints = 0;
    let staticCacheHits = 0;
    let lastWaterfallBounds = null;
    let activeTrees = [];
    let activeHeroTree = null;
    let activeTreeSpans = [];
    let activeBushes = [];
    let activeWaterLanternPts = [];

    const VALID_HOLIDAYS = new Set(['newyear', 'tet', 'valentine', 'midautumn', 'halloween', 'noel']);
    const QUALITY_PROFILES = {
        eco: {
            tier: 'eco',
            moteCount: 4,
            staticCanopies: true,
            extraProps: 0,
            bulbStep: 2,
            bulbGlow: false,
            glowEvery: 99,
            fxMinIntervalMs: 66,
            lightEnabled: false,
            lightMaxSpots: 0,
            lightIntervalMs: 250,
            dynamicScale: 0.40,
            flowerDensity: 0.45,
            grassDensity: 0.40
        },
        auto: {
            tier: 'auto',
            moteCount: 10,
            staticCanopies: false,
            extraProps: 1,
            bulbStep: 1,
            bulbGlow: false,
            glowEvery: 4,
            fxMinIntervalMs: 24,
            lightEnabled: true,
            lightMaxSpots: 12,
            lightIntervalMs: 95,
            dynamicScale: 0.85,
            flowerDensity: 0.80,
            grassDensity: 0.75
        },
        high: {
            tier: 'high',
            moteCount: 20,
            staticCanopies: false,
            extraProps: 2,
            bulbStep: 1,
            bulbGlow: true,
            glowEvery: 2,
            fxMinIntervalMs: 0,
            lightEnabled: true,
            lightMaxSpots: 22,
            lightIntervalMs: 45,
            dynamicScale: 1.25,
            flowerDensity: 1.10,
            grassDensity: 1.05
        }
    };

    function normalizeQualityTier(mode) {
        if (mode === 'eco' || mode === 'high' || mode === 'auto') return mode;
        return 'auto';
    }

    function getQualityProfile(mode) {
        return QUALITY_PROFILES[normalizeQualityTier(mode)];
    }

    const treeCanopyCache = [];
    const TREE_MOTE_COUNT = 20;
    const treeMotes = Array.from({ length: TREE_MOTE_COUNT }, (_, i) => ({
        treeIdx: 0,
        ox: ((i * 37) % 100) / 100 - 0.5,
        oy: ((i * 53) % 100) / 100,
        phase: (i * 0.41) % 1,
        speed: 0.14 + ((i * 19) % 10) * 0.015,
        size: 1.6 + (i % 3) * 0.7,
        variant: i
    }));

    function normalizeHolidayId(h) {
        return (typeof h === 'string' && VALID_HOLIDAYS.has(h)) ? h : null;
    }

    // Synchronized mountain silhouette paths matching index.html l1..l4 alpine SVGs
    const MOUNTAIN_SILHOUETTES = [
        {
            heightPct: 0.44, bottomPct: 0.08, vw: 1440, vh: 320,
            pts: [[-40, 320], [-40, 202], [14, 176], [58, 158], [98, 164], [138, 118], [174, 78], [196, 62], [218, 74], [256, 112], [294, 132], [334, 114], [366, 124], [402, 150], [446, 104], [484, 68], [512, 48], [538, 64], [578, 104], [622, 126], [662, 102], [704, 138], [742, 154], [788, 96], [830, 52], [858, 34], [886, 58], [926, 102], [974, 134], [1022, 108], [1068, 136], [1116, 96], [1158, 64], [1186, 50], [1220, 76], [1264, 118], [1312, 138], [1364, 96], [1404, 68], [1446, 104], [1480, 136], [1480, 320]]
        },
        {
            heightPct: 0.37, bottomPct: 0.08, vw: 1440, vh: 280,
            pts: [[-40, 280], [-40, 162], [24, 132], [78, 104], [126, 76], [168, 96], [218, 132], [272, 126], [326, 96], [376, 122], [428, 154], [484, 114], [536, 80], [588, 108], [644, 142], [702, 118], [758, 86], [806, 62], [856, 94], [916, 136], [972, 114], [1028, 90], [1086, 126], [1144, 150], [1202, 106], [1256, 74], [1310, 104], [1368, 134], [1426, 102], [1480, 128], [1480, 280]]
        },
        {
            heightPct: 0.30, bottomPct: 0.08, vw: 1440, vh: 230,
            pts: [[-40, 230], [-40, 136], [26, 108], [86, 86], [152, 66], [208, 82], [264, 96], [328, 128], [394, 144], [462, 104], [524, 74], [588, 104], [656, 132], [724, 108], [792, 84], [864, 62], [934, 98], [1006, 130], [1076, 104], [1148, 78], [1218, 94], [1292, 134], [1364, 96], [1428, 114], [1480, 132], [1480, 230]]
        },
        {
            heightPct: 0.23, bottomPct: 0.08, vw: 1440, vh: 180,
            pts: [[-40, 180], [-40, 106], [34, 82], [106, 64], [182, 78], [254, 96], [332, 114], [418, 120], [504, 90], [586, 64], [668, 88], [748, 104], [828, 82], [908, 60], [996, 88], [1082, 108], [1168, 82], [1254, 58], [1342, 88], [1422, 104], [1480, 118], [1480, 180]]
        }
    ];

    function mulberry32(seed) {
        let a = seed >>> 0;
        return () => {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function mixRgb(c1, c2, t) {
        const k = Math.max(0, Math.min(1, t));
        return [
            Math.round(c1[0] + (c2[0] - c1[0]) * k),
            Math.round(c1[1] + (c2[1] - c1[1]) * k),
            Math.round(c1[2] + (c2[2] - c1[2]) * k)
        ];
    }

    function rgbStr(c, alpha = 1) {
        return alpha >= 0.999 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${alpha.toFixed(3)})`;
    }

    function getDpr() {
        return Math.min(window.devicePixelRatio || 1, 1.5);
    }

    function cubicVal(p0, p1, p2, p3, t) {
        const u = 1 - t;
        return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
    }

    function buildMistSprite() {
        const sc = document.createElement('canvas');
        sc.width = 72;
        sc.height = 72;
        const gctx = sc.getContext('2d');
        const g = gctx.createRadialGradient(36, 36, 2, 36, 36, 34);
        g.addColorStop(0, 'rgba(240, 250, 255, 0.54)');
        g.addColorStop(0.42, 'rgba(210, 236, 255, 0.22)');
        g.addColorStop(0.76, 'rgba(190, 224, 252, 0.06)');
        g.addColorStop(1, 'rgba(190, 224, 252, 0)');
        gctx.fillStyle = g;
        gctx.fillRect(0, 0, 72, 72);
        mistSprite = sc;
    }

    function buildFoamSprite() {
        const sc = document.createElement('canvas');
        sc.width = 48;
        sc.height = 48;
        const gctx = sc.getContext('2d');
        const g = gctx.createRadialGradient(24, 24, 1, 24, 24, 22);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        g.addColorStop(0.45, 'rgba(226, 246, 255, 0.45)');
        g.addColorStop(1, 'rgba(200, 236, 255, 0)');
        gctx.fillStyle = g;
        gctx.fillRect(0, 0, 48, 48);
        foamSprite = sc;
    }

    function buildFireflySpotSprite() {
        const sc = document.createElement('canvas');
        sc.width = 96;
        sc.height = 96;
        const gctx = sc.getContext('2d');
        const g = gctx.createRadialGradient(48, 48, 1, 48, 48, 46);
        g.addColorStop(0, 'rgba(255, 255, 255, 1)');
        g.addColorStop(0.18, 'rgba(255, 255, 255, 0.78)');
        g.addColorStop(0.42, 'rgba(255, 255, 255, 0.42)');
        g.addColorStop(0.70, 'rgba(255, 255, 255, 0.14)');
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        gctx.fillStyle = g;
        gctx.fillRect(0, 0, 96, 96);
        fireflySpotSprite = sc;
    }

    function buildHolidaySprites() {
        if (!warmGlowSprite) {
            const sc = document.createElement('canvas');
            sc.width = 40;
            sc.height = 40;
            const gctx = sc.getContext('2d');
            const g = gctx.createRadialGradient(20, 20, 1, 20, 20, 18);
            g.addColorStop(0, 'rgba(255, 242, 178, 0.96)');
            g.addColorStop(0.32, 'rgba(255, 200, 96, 0.56)');
            g.addColorStop(0.68, 'rgba(251, 146, 60, 0.18)');
            g.addColorStop(1, 'rgba(251, 146, 60, 0)');
            gctx.fillStyle = g;
            gctx.fillRect(0, 0, 40, 40);
            warmGlowSprite = sc;
        }
        if (!roseGlowSprite) {
            const sc = document.createElement('canvas');
            sc.width = 36;
            sc.height = 36;
            const gctx = sc.getContext('2d');
            const g = gctx.createRadialGradient(18, 18, 1, 18, 18, 16);
            g.addColorStop(0, 'rgba(255, 214, 232, 0.92)');
            g.addColorStop(0.38, 'rgba(251, 113, 133, 0.46)');
            g.addColorStop(0.72, 'rgba(244, 114, 182, 0.14)');
            g.addColorStop(1, 'rgba(244, 114, 182, 0)');
            gctx.fillStyle = g;
            gctx.fillRect(0, 0, 36, 36);
            roseGlowSprite = sc;
        }
        if (!coolSparkSprite) {
            const sc = document.createElement('canvas');
            sc.width = 36;
            sc.height = 36;
            const gctx = sc.getContext('2d');
            const g = gctx.createRadialGradient(18, 18, 1, 18, 18, 16);
            g.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
            g.addColorStop(0.35, 'rgba(165, 243, 252, 0.52)');
            g.addColorStop(0.72, 'rgba(125, 211, 252, 0.14)');
            g.addColorStop(1, 'rgba(125, 211, 252, 0)');
            gctx.fillStyle = g;
            gctx.fillRect(0, 0, 36, 36);
            coolSparkSprite = sc;
        }
    }

    // Pre-baked 0.5x smooth depth-attenuated illuminated alpine terrain & meadow (y = 46%..100%)
    function buildMountainLitSprite(season, holidayId = null) {
        if (!lightW || !lightH) return;
        const sc = mountainLitSprite || document.createElement('canvas');
        sc.width = lightW;
        sc.height = lightH;
        const ctx = sc.getContext('2d');
        ctx.clearRect(0, 0, lightW, lightH);
        ctx.imageSmoothingEnabled = true;

        const isNarrowPortrait = vw <= 540 && vh > vw;
        const projX = (px, lvw) => isNarrowPortrait
            ? ((px / lvw) * 1.64 - 0.32) * lightW
            : (px / lvw) * lightW;

        MOUNTAIN_SILHOUETTES.forEach((layer, lIdx) => {
            const topY = (vh * (1 - layer.bottomPct - layer.heightPct) - lightTopY) * lightScale;
            const layerH = vh * layer.heightPct * lightScale;
            const depthBoost = 0.42 + (lIdx / (MOUNTAIN_SILHOUETTES.length - 1)) * 0.58;

            ctx.save();
            ctx.beginPath();
            layer.pts.forEach(([px, py], idx) => {
                const x = projX(px, layer.vw);
                const y = topY + (py / layer.vh) * layerH;
                if (idx === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            });
            ctx.closePath();
            ctx.clip();

            const lg = ctx.createLinearGradient(0, topY, 0, topY + layerH);
            if (season === 'Winter' || holidayId === 'noel') {
                lg.addColorStop(0, `rgba(218, 240, 255, ${(0.58 * depthBoost).toFixed(3)})`);
                lg.addColorStop(0.42, `rgba(176, 218, 252, ${(0.44 * depthBoost).toFixed(3)})`);
                lg.addColorStop(1, `rgba(148, 198, 242, ${(0.28 * depthBoost).toFixed(3)})`);
            } else if (holidayId === 'halloween') {
                lg.addColorStop(0, `rgba(244, 182, 128, ${(0.54 * depthBoost).toFixed(3)})`);
                lg.addColorStop(0.45, `rgba(176, 134, 178, ${(0.42 * depthBoost).toFixed(3)})`);
                lg.addColorStop(1, `rgba(98, 86, 134, ${(0.26 * depthBoost).toFixed(3)})`);
            } else if (holidayId === 'valentine') {
                lg.addColorStop(0, `rgba(255, 214, 232, ${(0.54 * depthBoost).toFixed(3)})`);
                lg.addColorStop(0.45, `rgba(222, 158, 194, ${(0.42 * depthBoost).toFixed(3)})`);
                lg.addColorStop(1, `rgba(136, 124, 148, ${(0.26 * depthBoost).toFixed(3)})`);
            } else if (season === 'Autumn' || holidayId === 'midautumn') {
                lg.addColorStop(0, `rgba(254, 224, 138, ${(0.56 * depthBoost).toFixed(3)})`);
                lg.addColorStop(0.45, `rgba(218, 178, 92, ${(0.42 * depthBoost).toFixed(3)})`);
                lg.addColorStop(1, `rgba(154, 128, 66, ${(0.26 * depthBoost).toFixed(3)})`);
            } else {
                lg.addColorStop(0, `rgba(232, 248, 174, ${(0.54 * depthBoost).toFixed(3)})`);
                lg.addColorStop(0.45, `rgba(146, 214, 138, ${(0.42 * depthBoost).toFixed(3)})`);
                lg.addColorStop(1, `rgba(88, 168, 120, ${(0.26 * depthBoost).toFixed(3)})`);
            }
            ctx.fillStyle = lg;
            ctx.fillRect(0, topY, lightW, layerH);

            const slopeGrad = ctx.createLinearGradient(0, topY, lightW * 0.25, topY + layerH * 0.55);
            slopeGrad.addColorStop(0, season === 'Winter' || holidayId === 'noel'
                ? `rgba(242, 249, 255, ${(0.24 * depthBoost).toFixed(3)})`
                : `rgba(255, 246, 186, ${(0.22 * depthBoost).toFixed(3)})`);
            slopeGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = slopeGrad;
            ctx.fillRect(0, topY, lightW, layerH);
            ctx.restore();

            ctx.beginPath();
            layer.pts.forEach(([px, py], idx) => {
                const x = projX(px, layer.vw);
                const y = topY + (py / layer.vh) * layerH;
                if (idx === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            });
            ctx.strokeStyle = season === 'Winter' || holidayId === 'noel'
                ? `rgba(232, 246, 255, ${(0.36 + lIdx * 0.11).toFixed(2)})`
                : `rgba(244, 250, 182, ${(0.32 + lIdx * 0.11).toFixed(2)})`;
            ctx.lineWidth = Math.max(1.2, 1.4 + lIdx * 0.35);
            ctx.lineJoin = 'round';
            ctx.stroke();
        });

        const meadowStartY = (vh * 0.78 - lightTopY) * lightScale;
        const meadowH = Math.max(1, lightH - meadowStartY);
        const mg = ctx.createLinearGradient(0, meadowStartY, 0, lightH);
        if (season === 'Winter' || holidayId === 'noel') {
            mg.addColorStop(0, 'rgba(224, 242, 254, 0)');
            mg.addColorStop(0.22, 'rgba(218, 240, 255, 0.52)');
            mg.addColorStop(1, 'rgba(240, 249, 255, 0.72)');
        } else if (holidayId === 'halloween') {
            mg.addColorStop(0, 'rgba(212, 152, 92, 0)');
            mg.addColorStop(0.22, 'rgba(182, 128, 96, 0.46)');
            mg.addColorStop(1, 'rgba(116, 92, 134, 0.64)');
        } else if (season === 'Autumn' || holidayId === 'midautumn') {
            mg.addColorStop(0, 'rgba(232, 198, 108, 0)');
            mg.addColorStop(0.22, 'rgba(224, 196, 98, 0.48)');
            mg.addColorStop(1, 'rgba(186, 152, 74, 0.66)');
        } else {
            mg.addColorStop(0, 'rgba(154, 224, 134, 0)');
            mg.addColorStop(0.22, 'rgba(158, 228, 132, 0.48)');
            mg.addColorStop(1, 'rgba(104, 196, 112, 0.66)');
        }
        ctx.fillStyle = mg;
        ctx.fillRect(0, meadowStartY, lightW, meadowH);

        mountainLitSprite = sc;
        lastLitKey = `${lightW}x${lightH}:${season}:${holidayId || 'none'}`;
    }

    function getSeasonMeadowPalette(season, dayFade, visualHour, holidayId = null) {
        const isGolden = (visualHour >= 4.8 && visualHour < 7.5) || (visualHour >= 16.8 && visualHour < 19.6);
        const warmTint = isGolden ? [246, 172, 98] : [255, 255, 255];
        const warmMix = isGolden ? 0.18 * dayFade : 0;

        let dayFar, dayTop, dayMid, dayDeep, nightFar, nightTop, nightMid, nightDeep;
        if (season === 'Winter') {
            dayFar = [228, 240, 255]; dayTop = [245, 250, 255]; dayMid = [222, 236, 252]; dayDeep = [174, 200, 232];
            nightFar = [74, 96, 134]; nightTop = [96, 118, 158]; nightMid = [68, 90, 128]; nightDeep = [38, 54, 88];
        } else if (season === 'Autumn') {
            dayFar = [110, 138, 72]; dayTop = [126, 162, 62]; dayMid = [78, 126, 52]; dayDeep = [40, 74, 34];
            nightFar = [26, 48, 42]; nightTop = [30, 58, 44]; nightMid = [18, 40, 34]; nightDeep = [10, 24, 22];
        } else if (season === 'Summer') {
            dayFar = [72, 146, 92]; dayTop = [82, 170, 80]; dayMid = [42, 128, 60]; dayDeep = [20, 72, 40];
            nightFar = [18, 46, 46]; nightTop = [18, 56, 44]; nightMid = [11, 36, 34]; nightDeep = [6, 20, 24];
        } else {
            dayFar = [84, 158, 102]; dayTop = [94, 184, 92]; dayMid = [50, 142, 70]; dayDeep = [22, 80, 46];
            nightFar = [20, 50, 48]; nightTop = [20, 60, 48]; nightMid = [12, 38, 36]; nightDeep = [7, 22, 26];
        }

        let far = mixRgb(mixRgb(nightFar, dayFar, dayFade), warmTint, warmMix * 0.9);
        let top = mixRgb(mixRgb(nightTop, dayTop, dayFade), warmTint, warmMix);
        let mid = mixRgb(mixRgb(nightMid, dayMid, dayFade), warmTint, warmMix * 0.65);
        let deep = mixRgb(nightDeep, dayDeep, dayFade);

        // Holiday Meadow Tone Shifts ("và cả cánh đồng cũng thay đổi theo")
        if (holidayId === 'noel') {
            const frostFar = mixRgb([96, 122, 164], [228, 242, 255], dayFade);
            const frostTop = mixRgb([112, 138, 180], [244, 250, 255], dayFade);
            const frostMid = mixRgb([76, 102, 142], [210, 232, 250], dayFade);
            const frostDeep = mixRgb([44, 64, 98], [164, 196, 228], dayFade);
            far = mixRgb(far, frostFar, season === 'Winter' ? 0.35 : 0.76);
            top = mixRgb(top, frostTop, season === 'Winter' ? 0.35 : 0.78);
            mid = mixRgb(mid, frostMid, season === 'Winter' ? 0.35 : 0.72);
            deep = mixRgb(deep, frostDeep, season === 'Winter' ? 0.35 : 0.68);
        } else if (holidayId === 'halloween') {
            const hFar = mixRgb([42, 28, 62], [116, 98, 64], dayFade);
            const hTop = mixRgb([52, 36, 68], [142, 108, 58], dayFade);
            const hMid = mixRgb([32, 24, 48], [94, 72, 42], dayFade);
            const hDeep = mixRgb([16, 12, 28], [54, 38, 28], dayFade);
            far = mixRgb(far, hFar, 0.74);
            top = mixRgb(top, hTop, 0.78);
            mid = mixRgb(mid, hMid, 0.74);
            deep = mixRgb(deep, hDeep, 0.72);
        } else if (holidayId === 'tet') {
            const tFar = mixRgb([42, 66, 46], [136, 182, 90], dayFade);
            const tTop = mixRgb([56, 78, 42], [166, 206, 86], dayFade);
            const tMid = mixRgb([34, 54, 36], [96, 156, 68], dayFade);
            const tDeep = mixRgb([18, 32, 26], [46, 96, 44], dayFade);
            far = mixRgb(far, tFar, 0.56);
            top = mixRgb(top, tTop, 0.62);
            mid = mixRgb(mid, tMid, 0.54);
            deep = mixRgb(deep, tDeep, 0.48);
        } else if (holidayId === 'valentine') {
            const vFar = mixRgb([68, 42, 68], [166, 148, 146], dayFade);
            const vTop = mixRgb([84, 48, 76], [192, 164, 152], dayFade);
            const vMid = mixRgb([48, 32, 54], [122, 128, 96], dayFade);
            const vDeep = mixRgb([26, 18, 34], [64, 78, 62], dayFade);
            far = mixRgb(far, vFar, 0.58);
            top = mixRgb(top, vTop, 0.62);
            mid = mixRgb(mid, vMid, 0.50);
            deep = mixRgb(deep, vDeep, 0.44);
        } else if (holidayId === 'midautumn') {
            const mFar = mixRgb([62, 56, 38], [168, 166, 82], dayFade);
            const mTop = mixRgb([78, 68, 40], [196, 186, 82], dayFade);
            const mMid = mixRgb([44, 44, 32], [132, 142, 62], dayFade);
            const mDeep = mixRgb([22, 24, 24], [68, 84, 38], dayFade);
            far = mixRgb(far, mFar, 0.60);
            top = mixRgb(top, mTop, 0.64);
            mid = mixRgb(mid, mMid, 0.56);
            deep = mixRgb(deep, mDeep, 0.50);
        } else if (holidayId === 'newyear') {
            const nFar = mixRgb([38, 54, 96], [148, 190, 178], dayFade);
            const nTop = mixRgb([46, 66, 112], [174, 212, 168], dayFade);
            const nMid = mixRgb([26, 42, 78], [108, 158, 126], dayFade);
            const nDeep = mixRgb([12, 22, 48], [52, 92, 82], dayFade);
            far = mixRgb(far, nFar, 0.58);
            top = mixRgb(top, nTop, 0.62);
            mid = mixRgb(mid, nMid, 0.54);
            deep = mixRgb(deep, nDeep, 0.48);
        }

        return { far, top, mid, deep, isGolden };
    }

    function drawGroundShadow(ctx, x, y, rx, ry, dayFade) {
        ctx.save();
        ctx.fillStyle = `rgba(6, 14, 24, ${(0.22 + 0.14 * dayFade).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(x + rx * 0.18, y + ry * 0.1, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawStarShape(ctx, cx, cy, outerR, innerR, points = 5, rot = -Math.PI / 2) {
        ctx.beginPath();
        for (let i = 0; i < points * 2; i++) {
            const ang = rot + (i * Math.PI) / points;
            const r = i % 2 === 0 ? outerR : innerR;
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
    }

    function drawFivePetalBlossom(ctx, cx, cy, r, petalCol, centerCol) {
        ctx.fillStyle = petalCol;
        for (let p = 0; p < 5; p++) {
            const ang = (p * Math.PI * 2) / 5 - Math.PI / 2;
            ctx.beginPath();
            ctx.ellipse(
                cx + Math.cos(ang) * r * 0.54,
                cy + Math.sin(ang) * r * 0.54,
                r * 0.44,
                r * 0.30,
                ang,
                0,
                Math.PI * 2
            );
            ctx.fill();
        }
        ctx.fillStyle = centerCol;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0.8, r * 0.24), 0, Math.PI * 2);
        ctx.fill();
    }

    function drawMiniHeartShape(ctx, cx, cy, s, col) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(cx, cy + s * 0.6);
        ctx.bezierCurveTo(cx - s * 1.1, cy - s * 0.15, cx - s * 0.65, cy - s * 0.95, cx, cy - s * 0.30);
        ctx.bezierCurveTo(cx + s * 0.65, cy - s * 0.95, cx + s * 1.1, cy - s * 0.15, cx, cy + s * 0.6);
        ctx.closePath();
        ctx.fill();
    }

    function drawWrappedCandy(ctx, x, y, r, bodyCol, stripeCol, angle = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.fillStyle = stripeCol;
        ctx.beginPath();
        ctx.moveTo(-r * 0.72, 0);
        ctx.lineTo(-r * 1.38, -r * 0.48);
        ctx.lineTo(-r * 1.30, r * 0.48);
        ctx.closePath();
        ctx.moveTo(r * 0.72, 0);
        ctx.lineTo(r * 1.38, -r * 0.48);
        ctx.lineTo(r * 1.30, r * 0.48);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.78, r * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = stripeCol;
        ctx.fillRect(-r * 0.18, -r * 0.48, r * 0.36, r * 0.96);
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(-r * 0.25, -r * 0.20, r * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawMiniPumpkin(ctx, x, y, r) {
        ctx.fillStyle = '#4d7c0f';
        ctx.fillRect(x - r * 0.14, y - r * 0.96, r * 0.28, r * 0.34);
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.ellipse(x - r * 0.36, y - r * 0.28, r * 0.48, r * 0.46, 0, 0, Math.PI * 2);
        ctx.ellipse(x + r * 0.36, y - r * 0.28, r * 0.48, r * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.ellipse(x, y - r * 0.28, r * 0.46, r * 0.50, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x - r * 0.28, y - r * 0.38, r * 0.18, r * 0.16);
        ctx.fillRect(x + r * 0.10, y - r * 0.38, r * 0.18, r * 0.16);
        ctx.fillRect(x - r * 0.24, y - r * 0.16, r * 0.48, r * 0.12);
    }

    function drawRedEnvelope(ctx, x, y, sc, angle = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, -sc * 1.15);
        ctx.lineTo(0, -sc * 0.72);
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-sc * 0.48, -sc * 0.72, sc * 0.96, sc * 1.32);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(-sc * 0.48, -sc * 0.72, sc * 0.96, sc * 1.32);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, -sc * 0.20, sc * 0.20, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawTreeStaticHolidayDetails(ctx, x, y, h, kind, variant, holidayId, qualityTier, isHero = false) {
        if (!holidayId) return;
        const isEco = qualityTier === 'eco';
        const isHigh = qualityTier === 'high';
        const topBase = kind === 'pine' ? y - h * 0.56 : (kind === 'dead' ? y - h * 0.64 : y - h * 0.68);
        const spanX = kind === 'pine' ? h * 0.24 : h * 0.28;

        if (holidayId === 'noel' && kind !== 'pine') {
            // Frosted red bows & golden bells on deciduous trees
            const spots = isEco ? [[-0.18, -0.58], [0.16, -0.60]] : [[-0.22, -0.58], [0.02, -0.74], [0.22, -0.59], [-0.12, -0.68]];
            for (let i = 0; i < spots.length; i++) {
                const [ox, oy] = spots[i];
                const bx = x + ox * h;
                const by = y + oy * h;
                ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#fde047';
                ctx.beginPath();
                ctx.arc(bx, by, Math.max(2.0, h * 0.032), 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (holidayId === 'halloween') {
            // Wrapped striped candies & mini carved pumpkins on EVERY tree
            const candyCols = [['#fb923c', '#fde047'], ['#a855f7', '#f0abfc'], ['#84cc16', '#ecfccb'], ['#f43f5e', '#fecdd3']];
            const spots = isEco
                ? [[-0.16, -0.52], [0.15, -0.60]]
                : (isHigh || isHero
                    ? [[-0.24, -0.50], [0.22, -0.54], [-0.14, -0.70], [0.14, -0.72], [0.0, -0.58], [-0.28, -0.34], [0.26, -0.36]]
                    : [[-0.20, -0.52], [0.19, -0.56], [-0.10, -0.72], [0.12, -0.68], [0.0, -0.42]]);
            for (let i = 0; i < spots.length; i++) {
                const [ox, oy] = spots[i];
                const px = x + ox * h * (kind === 'pine' ? 0.85 : 1.0);
                const py = y + oy * h;
                if (i % 2 === 0) {
                    const pair = candyCols[(i + variant) % candyCols.length];
                    drawWrappedCandy(ctx, px, py, Math.max(2.8, h * 0.036), pair[0], pair[1], (i % 3 - 1) * 0.45);
                } else {
                    drawMiniPumpkin(ctx, px, py + 2, Math.max(3.2, h * 0.042));
                }
            }
            if (!isEco && kind !== 'dead') {
                // Fine silvery cobweb arc across bough tips
                ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
                ctx.lineWidth = 0.75;
                ctx.beginPath();
                ctx.moveTo(x - spanX * 0.75, topBase);
                ctx.quadraticCurveTo(x, topBase + h * 0.09, x + spanX * 0.75, topBase + 2);
                ctx.stroke();
            }
        } else if (holidayId === 'tet') {
            // Hoa mai / Hoa dao blossoms + crimson Li Xi red envelopes on EVERY tree (including pines)
            const isMai = variant % 2 === 1;
            const pCol = isMai ? '#fde047' : '#f9a8d4';
            const cCol = isMai ? '#d97706' : '#fef08a';
            const spots = isEco
                ? [[-0.16, -0.56], [0.15, -0.58], [0.0, -0.74]]
                : (isHigh
                    ? [[-0.24, -0.56], [0.23, -0.58], [0.0, -0.78], [-0.15, -0.70], [0.16, -0.70], [-0.20, -0.36], [0.18, -0.38], [0.02, -0.52]]
                    : [[-0.22, -0.58], [0.22, -0.59], [0.0, -0.76], [-0.14, -0.68], [0.15, -0.67], [0.02, -0.52]]);
            for (let i = 0; i < spots.length; i++) {
                const [ox, oy] = spots[i];
                const px = x + ox * h * (kind === 'pine' ? 0.78 : 1.0);
                const py = y + oy * h;
                if (i % 3 === 2 && i > 0) {
                    drawRedEnvelope(ctx, px, py + 3, Math.max(3.4, h * 0.048), (i % 2 === 0 ? 1 : -1) * 0.14);
                } else {
                    drawFivePetalBlossom(ctx, px, py, Math.max(2.6, h * 0.042), pCol, cCol);
                }
            }
        } else if (holidayId === 'valentine') {
            const spots = isEco
                ? [[-0.16, -0.58], [0.16, -0.60]]
                : (isHigh
                    ? [[-0.22, -0.56], [0.21, -0.58], [0.0, -0.76], [-0.14, -0.69], [0.14, -0.68], [0.0, -0.44]]
                    : [[-0.20, -0.58], [0.20, -0.58], [0.0, -0.74], [-0.12, -0.66]]);
            for (let i = 0; i < spots.length; i++) {
                const [ox, oy] = spots[i];
                const px = x + ox * h * (kind === 'pine' ? 0.78 : 1.0);
                const py = y + oy * h;
                drawMiniHeartShape(ctx, px, py, Math.max(2.6, h * 0.040), i % 2 === 0 ? '#fb7185' : '#f43f5e');
            }
        } else if (holidayId === 'midautumn') {
            const spots = isEco
                ? [[-0.16, -0.56], [0.16, -0.58]]
                : [[-0.20, -0.56], [0.20, -0.58], [0.0, -0.74], [-0.14, -0.68]];
            for (let i = 0; i < spots.length; i++) {
                const [ox, oy] = spots[i];
                const px = x + ox * h * (kind === 'pine' ? 0.78 : 1.0);
                const py = y + oy * h;
                ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#fde047';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 0.85;
                drawStarShape(ctx, px, py, Math.max(2.6, h * 0.036), Math.max(1.2, h * 0.016), 5);
                ctx.fill();
                ctx.stroke();
            }
        } else if (holidayId === 'newyear') {
            const cols = ['#fde047', '#38bdf8', '#fb7185', '#f8fafc'];
            const spots = isEco
                ? [[-0.16, -0.58], [0.16, -0.60]]
                : [[-0.22, -0.56], [0.21, -0.58], [0.0, -0.76], [-0.14, -0.68], [0.14, -0.68]];
            for (let i = 0; i < spots.length; i++) {
                const [ox, oy] = spots[i];
                const px = x + ox * h * (kind === 'pine' ? 0.78 : 1.0);
                const py = y + oy * h;
                ctx.fillStyle = cols[(i + variant) % cols.length];
                ctx.beginPath();
                ctx.arc(px, py, Math.max(1.8, h * 0.028), 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    // Dead Gnarled Halloween Hero Tree (right-side centerpiece trunk on baseCvs + spooky canopy on offscreen cache)
    function drawDeadHeroTrunk(ctx, x, y, h, dayFade) {
        const trunkW = Math.max(5.5, h * 0.098);
        drawGroundShadow(ctx, x, y + 2, h * 0.48, Math.max(4, h * 0.09), dayFade);

        const barkDark = mixRgb([16, 12, 22], [44, 30, 32], dayFade);
        const barkRim = mixRgb([46, 36, 58], [96, 70, 66], dayFade);

        ctx.fillStyle = rgbStr(barkDark);
        ctx.beginPath();
        ctx.moveTo(x - trunkW * 1.45, y + 3);
        ctx.quadraticCurveTo(x - trunkW * 0.72, y - h * 0.14, x - trunkW * 0.44, y - h * 0.42);
        ctx.lineTo(x + trunkW * 0.36, y - h * 0.42);
        ctx.quadraticCurveTo(x + trunkW * 0.68, y - h * 0.14, x + trunkW * 1.42, y + 3);
        ctx.quadraticCurveTo(x + trunkW * 0.35, y - 2, x, y + 1);
        ctx.quadraticCurveTo(x - trunkW * 0.38, y - 2, x - trunkW * 1.45, y + 3);
        ctx.closePath();
        ctx.fill();

        // Gnarled bark edge rim highlight
        ctx.strokeStyle = rgbStr(barkRim, 0.72);
        ctx.lineWidth = Math.max(1.3, trunkW * 0.18);
        ctx.beginPath();
        ctx.moveTo(x - trunkW * 1.1, y + 1);
        ctx.quadraticCurveTo(x - trunkW * 0.56, y - h * 0.18, x - trunkW * 0.34, y - h * 0.40);
        ctx.stroke();

        // Spooky carved trunk hollow with warm glowing amber eyes
        ctx.fillStyle = '#090710';
        ctx.beginPath();
        ctx.ellipse(x - trunkW * 0.06, y - h * 0.24, trunkW * 0.28, trunkW * 0.38, 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(x - trunkW * 0.14, y - h * 0.26, Math.max(1.3, trunkW * 0.08), 0, Math.PI * 2);
        ctx.arc(x + trunkW * 0.04, y - h * 0.25, Math.max(1.3, trunkW * 0.08), 0, Math.PI * 2);
        ctx.fill();
    }

    function drawDeadHeroCanopy(ctx, x, y, h, dayFade, qualityTier) {
        const barkDark = mixRgb([18, 14, 24], [46, 32, 34], dayFade);
        const barkRim = mixRgb([56, 44, 72], [108, 80, 74], dayFade);
        const trunkW = Math.max(5.5, h * 0.098);

        // Upper gnarled trunk & jagged skeletal limbs
        ctx.fillStyle = rgbStr(barkDark);
        ctx.beginPath();
        ctx.moveTo(x - trunkW * 0.46, y - h * 0.36);
        ctx.lineTo(x + trunkW * 0.38, y - h * 0.36);
        ctx.lineTo(x + trunkW * 0.18, y - h * 0.64);
        ctx.lineTo(x - trunkW * 0.20, y - h * 0.64);
        ctx.closePath();
        ctx.fill();

        const limbs = [
            // Primary forks
            { w: trunkW * 0.44, p: [[x - 2, y - h * 0.42], [x - h * 0.18, y - h * 0.56], [x - h * 0.36, y - h * 0.72]] },
            { w: trunkW * 0.42, p: [[x + 2, y - h * 0.46], [x + h * 0.19, y - h * 0.58], [x + h * 0.37, y - h * 0.74]] },
            { w: trunkW * 0.38, p: [[x, y - h * 0.58], [x - h * 0.06, y - h * 0.78], [x + h * 0.05, y - h * 0.98]] },
            // Secondary twisted sub-branches
            { w: trunkW * 0.24, p: [[x - h * 0.19, y - h * 0.56], [x - h * 0.25, y - h * 0.74], [x - h * 0.22, y - h * 0.88]] },
            { w: trunkW * 0.22, p: [[x + h * 0.18, y - h * 0.58], [x + h * 0.26, y - h * 0.78], [x + h * 0.22, y - h * 0.90]] },
            { w: trunkW * 0.20, p: [[x - h * 0.28, y - h * 0.65], [x - h * 0.40, y - h * 0.62]] },
            { w: trunkW * 0.20, p: [[x + h * 0.28, y - h * 0.67], [x + h * 0.41, y - h * 0.63]] },
            { w: trunkW * 0.18, p: [[x - h * 0.04, y - h * 0.78], [x - h * 0.15, y - h * 0.92]] }
        ];

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const lb of limbs) {
            ctx.strokeStyle = rgbStr(barkDark);
            ctx.lineWidth = Math.max(1.4, lb.w);
            ctx.beginPath();
            lb.p.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
            ctx.stroke();

            ctx.strokeStyle = rgbStr(barkRim, 0.50);
            ctx.lineWidth = Math.max(0.8, lb.w * 0.32);
            ctx.beginPath();
            lb.p.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px - 0.8, py - 0.8) : ctx.lineTo(px - 0.8, py - 0.8)));
            ctx.stroke();
        }

        // Cobwebs slung between skeletal forks (auto & high)
        if (qualityTier !== 'eco') {
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
            ctx.lineWidth = 0.75;
            const webs = [
                [x - h * 0.18, y - h * 0.56, x - h * 0.32, y - h * 0.68, x - h * 0.22, y - h * 0.80],
                [x + h * 0.19, y - h * 0.58, x + h * 0.34, y - h * 0.70, x + h * 0.24, y - h * 0.82]
            ];
            for (const [ax, ay, bx, by, cx, cy] of webs) {
                ctx.beginPath();
                ctx.moveTo(bx, by);
                ctx.quadraticCurveTo(ax + 4, ay - 6, cx, cy);
                ctx.moveTo(ax, ay);
                ctx.lineTo((bx + cx) * 0.5, (by + cy) * 0.5);
                ctx.moveTo(ax, ay);
                ctx.lineTo(bx, by);
                ctx.moveTo(ax, ay);
                ctx.lineTo(cx, cy);
                ctx.stroke();
            }
        }

        // Perched raven silhouette on upper left fork
        const rx = x - h * 0.22;
        const ry = y - h * 0.88;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(rx, ry - 2.5, 4.2, 2.5, -0.35, 0, Math.PI * 2);
        ctx.arc(rx + 3.2, ry - 5.2, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(rx + 4.8, ry - 5.6);
        ctx.lineTo(rx + 7.4, ry - 4.8);
        ctx.lineTo(rx + 4.8, ry - 4.0);
        ctx.closePath();
        ctx.fill();

        // Hanging candies & mini glowing pumpkins along dead boughs
        drawTreeStaticHolidayDetails(ctx, x, y, h, 'dead', 7, 'halloween', qualityTier, true);
    }

    // Pine tree split: static trunk/shadow on baseCvs + offscreen cached canopy on fxCvs
    function drawPineTrunk(ctx, x, y, h, dayFade) {
        const w = h * 0.56;
        const trunkW = Math.max(2.2, h * 0.085);
        drawGroundShadow(ctx, x, y + 1, w * 0.58, Math.max(2.5, h * 0.075), dayFade);

        const barkDark = mixRgb([18, 14, 20], [58, 38, 30], dayFade);
        const barkLit = mixRgb([34, 26, 32], [94, 66, 50], dayFade);
        ctx.fillStyle = rgbStr(barkDark);
        ctx.beginPath();
        ctx.moveTo(x - trunkW * 0.6, y + 1);
        ctx.lineTo(x + trunkW * 0.6, y + 1);
        ctx.lineTo(x + trunkW * 0.25, y - h * 0.35);
        ctx.lineTo(x - trunkW * 0.25, y - h * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = rgbStr(barkLit, 0.72);
        ctx.fillRect(x - trunkW * 0.52, y - h * 0.24, trunkW * 0.42, h * 0.24);
    }

    function drawPineCanopy(ctx, x, y, h, season, dayFade, seed = 1, isNoelDecorated = false, holidayId = null, qualityTier = 'auto', isHeroNoel = false) {
        const rand = mulberry32(seed * 7919);
        const w = h * (isHeroNoel ? 0.62 : 0.56);

        const isSnowy = season === 'Winter' || holidayId === 'noel';
        const deepCol = isSnowy
            ? mixRgb([14, 26, 42], [24, 54, 54], dayFade)
            : (season === 'Autumn' ? mixRgb([16, 30, 26], [32, 64, 36], dayFade) : mixRgb([10, 26, 28], [16, 62, 36], dayFade));
        const midCol = isSnowy
            ? mixRgb([24, 42, 62], [44, 86, 80], dayFade)
            : (season === 'Autumn' ? mixRgb([26, 46, 34], [58, 98, 48], dayFade) : mixRgb([16, 40, 38], [30, 98, 54], dayFade));
        const litCol = isSnowy
            ? mixRgb([46, 68, 92], [86, 134, 122], dayFade)
            : (season === 'Autumn' ? mixRgb([44, 68, 44], [98, 142, 62], dayFade) : mixRgb([28, 60, 52], [62, 152, 78], dayFade));
        const snowCol = mixRgb([124, 152, 192], [246, 252, 255], dayFade);

        const tiers = isHeroNoel ? 8 : 6;
        const tierGeoms = [];
        for (let i = tiers - 1; i >= 0; i--) {
            const frac = i / (tiers - 1);
            const tierTop = y - h + frac * h * (isHeroNoel ? 0.72 : 0.68);
            const tierSpan = h * ((isHeroNoel ? 0.14 : 0.17) + frac * 0.13);
            const tierBot = tierTop + tierSpan;
            const halfW = w * (0.16 + frac * 0.46) * (0.92 + rand() * 0.16);
            const skew = (rand() - 0.5) * halfW * 0.14;
            tierGeoms.push({ frac, tierTop, tierSpan, tierBot, halfW, skew });

            ctx.beginPath();
            ctx.moveTo(x + skew * 0.3, tierTop);
            ctx.quadraticCurveTo(x + halfW * 0.56, tierTop + tierSpan * 0.52, x + halfW, tierBot - 1);
            ctx.quadraticCurveTo(x + halfW * 0.52, tierBot + 3.5, x + halfW * 0.24, tierBot - 1.5);
            ctx.quadraticCurveTo(x, tierBot + 4.2, x - halfW * 0.24, tierBot - 1.2);
            ctx.quadraticCurveTo(x - halfW * 0.55, tierBot + 3.5, x - halfW, tierBot - 1);
            ctx.quadraticCurveTo(x - halfW * 0.56, tierTop + tierSpan * 0.52, x + skew * 0.3, tierTop);
            ctx.closePath();
            ctx.fillStyle = rgbStr(deepCol);
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(x + skew * 0.25, tierTop + 1);
            ctx.quadraticCurveTo(x + halfW * 0.44, tierTop + tierSpan * 0.48, x + halfW * 0.78, tierBot - 2);
            ctx.quadraticCurveTo(x, tierBot + 1.8, x - halfW * 0.88, tierBot - 1.5);
            ctx.quadraticCurveTo(x - halfW * 0.52, tierTop + tierSpan * 0.46, x + skew * 0.25, tierTop + 1);
            ctx.closePath();
            ctx.fillStyle = rgbStr(midCol, 0.92);
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(x + skew * 0.2, tierTop);
            ctx.quadraticCurveTo(x - halfW * 0.1, tierTop + tierSpan * 0.55, x - halfW * 0.18, tierBot - 1.5);
            ctx.quadraticCurveTo(x - halfW * 0.56, tierBot + 1.5, x - halfW * 0.94, tierBot - 1.5);
            ctx.quadraticCurveTo(x - halfW * 0.54, tierTop + tierSpan * 0.46, x + skew * 0.2, tierTop);
            ctx.closePath();
            ctx.fillStyle = rgbStr(litCol, 0.78);
            ctx.fill();

            if (isSnowy) {
                ctx.beginPath();
                ctx.moveTo(x + skew * 0.2, tierTop);
                ctx.quadraticCurveTo(x + halfW * 0.42, tierTop + tierSpan * 0.32, x + halfW * 0.72, tierTop + tierSpan * 0.52);
                ctx.quadraticCurveTo(x + halfW * 0.22, tierTop + tierSpan * 0.44, x, tierTop + tierSpan * 0.56);
                ctx.quadraticCurveTo(x - halfW * 0.34, tierTop + tierSpan * 0.42, x - halfW * 0.78, tierTop + tierSpan * 0.54);
                ctx.quadraticCurveTo(x - halfW * 0.42, tierTop + tierSpan * 0.30, x + skew * 0.2, tierTop);
                ctx.closePath();
                ctx.fillStyle = rgbStr(snowCol, 0.94);
                ctx.fill();
            }
        }

        if (isNoelDecorated) {
            const ornCols = ['#ef4444', '#fde047', '#38bdf8', '#fb7185', '#f8fafc'];
            ctx.lineCap = 'round';
            const maxGarlandIdx = tierGeoms.length - 1;
            for (let tIdx = 0; tIdx < tierGeoms.length; tIdx++) {
                const tg = tierGeoms[tIdx];
                if (tIdx < maxGarlandIdx && (qualityTier !== 'eco' || tIdx % 2 === 0)) {
                    const gy = tg.tierTop + tg.tierSpan * 0.70;
                    const gxSpan = tg.halfW * 0.80;
                    ctx.strokeStyle = tIdx % 2 === 0 ? 'rgba(250, 204, 21, 0.88)' : 'rgba(239, 68, 68, 0.84)';
                    ctx.lineWidth = Math.max(1.1, h * (isHeroNoel ? 0.014 : 0.016));
                    ctx.beginPath();
                    ctx.moveTo(x - gxSpan, gy - 1.5);
                    ctx.quadraticCurveTo(x, gy + tg.tierSpan * 0.28, x + gxSpan, gy + 0.5);
                    ctx.stroke();

                    const ornCount = isHeroNoel ? (tIdx <= 2 ? 4 : 3) : (tIdx <= 1 ? 3 : 2);
                    for (let o = 0; o < ornCount; o++) {
                        const u = ornCount === 1 ? 0 : (o / (ornCount - 1)) * 2 - 1;
                        const ox = x + u * gxSpan * 0.74;
                        const oy = gy + (1 - u * u) * tg.tierSpan * 0.20 + 1.5;
                        const or = Math.max(1.8, h * (isHeroNoel ? 0.022 : 0.025));
                        ctx.fillStyle = ornCols[(tIdx + o) % ornCols.length];
                        ctx.beginPath();
                        ctx.arc(ox, oy, or, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.fillStyle = 'rgba(255,255,255,0.75)';
                        ctx.beginPath();
                        ctx.arc(ox - or * 0.3, oy - or * 0.3, or * 0.3, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }

            // Golden 5-point star topper (extra large radiant star on Hero Noel tree)
            const starY = y - h - Math.max(2.5, h * 0.036);
            const starR = Math.max(4.5, h * (isHeroNoel ? 0.088 : 0.068));
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = isHeroNoel ? 1.3 : 1;
            drawStarShape(ctx, x, starY, starR, starR * 0.44, 5);
            ctx.fill();
            ctx.stroke();
        } else if (holidayId) {
            drawTreeStaticHolidayDetails(ctx, x, y, h, 'pine', seed, holidayId, qualityTier, false);
        }
    }

    // Deciduous tree split: static lower trunk on baseCvs + upper limbs & canopy on offscreen cache
    function drawDeciduousTrunk(ctx, x, y, h, dayFade) {
        const trunkW = Math.max(2.6, h * 0.088);
        drawGroundShadow(ctx, x, y + 1, h * 0.42, Math.max(2.5, h * 0.075), dayFade);

        const barkDark = mixRgb([20, 16, 22], [68, 44, 34], dayFade);
        const barkLit = mixRgb([38, 30, 36], [108, 76, 58], dayFade);

        ctx.fillStyle = rgbStr(barkDark);
        ctx.beginPath();
        ctx.moveTo(x - trunkW * 0.85, y + 1.5);
        ctx.quadraticCurveTo(x - trunkW * 0.45, y - h * 0.22, x - trunkW * 0.30, y - h * 0.44);
        ctx.lineTo(x + trunkW * 0.28, y - h * 0.44);
        ctx.quadraticCurveTo(x + trunkW * 0.42, y - h * 0.22, x + trunkW * 0.82, y + 1.5);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = rgbStr(barkLit, 0.72);
        ctx.lineWidth = Math.max(1.2, trunkW * 0.26);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - trunkW * 0.42, y);
        ctx.quadraticCurveTo(x - trunkW * 0.33, y - h * 0.22, x - trunkW * 0.20, y - h * 0.42);
        ctx.stroke();
    }

    function drawDeciduousCanopy(ctx, x, y, h, season, dayFade, variant, seedX, isTetDecorated = false, holidayId = null, qualityTier = 'auto') {
        const rand = mulberry32(31337 + variant * 491 + Math.round(seedX));
        const trunkW = Math.max(2.6, h * 0.088);
        const barkDark = mixRgb([20, 16, 22], [68, 44, 34], dayFade);

        // Upper trunk overlap + forked primary & secondary boughs
        ctx.fillStyle = rgbStr(barkDark);
        ctx.beginPath();
        ctx.moveTo(x - trunkW * 0.32, y - h * 0.38);
        ctx.lineTo(x + trunkW * 0.30, y - h * 0.38);
        ctx.lineTo(x + trunkW * 0.24, y - h * 0.56);
        ctx.lineTo(x - trunkW * 0.26, y - h * 0.56);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = rgbStr(barkDark);
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(1.6, trunkW * 0.48);
        ctx.beginPath();
        ctx.moveTo(x - 1, y - h * 0.38);
        ctx.quadraticCurveTo(x - h * 0.12, y - h * 0.49, x - h * 0.23, y - h * 0.62);
        ctx.moveTo(x + 1, y - h * 0.42);
        ctx.quadraticCurveTo(x + h * 0.12, y - h * 0.52, x + h * 0.22, y - h * 0.65);
        ctx.moveTo(x, y - h * 0.48);
        ctx.quadraticCurveTo(x + h * 0.02, y - h * 0.62, x - h * 0.03, y - h * 0.74);
        ctx.stroke();

        ctx.lineWidth = Math.max(1, trunkW * 0.26);
        ctx.beginPath();
        ctx.moveTo(x - h * 0.14, y - h * 0.52);
        ctx.lineTo(x - h * 0.26, y - h * 0.54);
        ctx.moveTo(x + h * 0.14, y - h * 0.55);
        ctx.lineTo(x + h * 0.26, y - h * 0.57);
        ctx.stroke();

        if (season === 'Winter') {
            const frostC = mixRgb([128, 152, 190], [244, 250, 255], dayFade);
            ctx.strokeStyle = rgbStr(frostC, 0.82);
            ctx.lineWidth = Math.max(1.2, trunkW * 0.3);
            ctx.beginPath();
            ctx.moveTo(x - h * 0.22, y - h * 0.63);
            ctx.quadraticCurveTo(x - h * 0.11, y - h * 0.52, x - 2, y - h * 0.40);
            ctx.moveTo(x + h * 0.21, y - h * 0.66);
            ctx.quadraticCurveTo(x + h * 0.11, y - h * 0.54, x + 2, y - h * 0.44);
            ctx.stroke();

            ctx.fillStyle = rgbStr(frostC, 0.9);
            const snowNodes = [[-0.18, -0.60, 0.11], [0.17, -0.62, 0.10], [-0.02, -0.73, 0.12], [0.06, -0.56, 0.08]];
            for (const [ox, oy, rad] of snowNodes) {
                ctx.beginPath();
                ctx.ellipse(x + ox * h, y + oy * h, rad * h, rad * h * 0.45, 0, Math.PI, Math.PI * 2);
                ctx.fill();
            }

            if (holidayId) {
                drawTreeStaticHolidayDetails(ctx, x, y, h, 'decid', variant, holidayId, qualityTier, false);
            }
            return;
        }

        let darkC, midC, litC, specC;
        if (season === 'Spring') {
            if (variant % 2 === 0) {
                darkC = [142, 58, 98]; midC = [238, 146, 186]; litC = [255, 208, 228]; specC = [255, 240, 246];
            } else {
                darkC = [26, 88, 48]; midC = [68, 166, 84]; litC = [144, 218, 114]; specC = [208, 244, 166];
            }
        } else if (season === 'Autumn') {
            if (variant % 3 === 0) {
                darkC = [122, 34, 22]; midC = [212, 76, 36]; litC = [248, 144, 62]; specC = [255, 206, 112];
            } else if (variant % 3 === 1) {
                darkC = [134, 78, 18]; midC = [226, 158, 38]; litC = [252, 212, 92]; specC = [255, 240, 162];
            } else {
                darkC = [46, 78, 28]; midC = [108, 142, 44]; litC = [178, 194, 68]; specC = [226, 232, 118];
            }
        } else {
            darkC = [16, 68, 38]; midC = [40, 126, 60]; litC = [88, 182, 86]; specC = [152, 220, 124];
        }

        const cDark = mixRgb([14, 28, 34], darkC, 0.24 + 0.76 * dayFade);
        const cMid = mixRgb([24, 44, 46], midC, 0.24 + 0.76 * dayFade);
        const cLit = mixRgb([38, 64, 64], litC, 0.22 + 0.78 * dayFade);
        const cSpec = mixRgb([56, 84, 82], specC, 0.2 + 0.8 * dayFade);

        const canopyClusters = [
            [-0.22, -0.58, 0.17], [0.23, -0.57, 0.17],
            [-0.12, -0.51, 0.16], [0.13, -0.50, 0.16],
            [0.0, -0.60, 0.20], [-0.17, -0.69, 0.16],
            [0.16, -0.68, 0.16], [0.0, -0.76, 0.19],
            [-0.08, -0.79, 0.14], [0.09, -0.77, 0.14]
        ];

        ctx.fillStyle = rgbStr(cDark, 0.94);
        for (const [ox, oy, rad] of canopyClusters) {
            ctx.beginPath();
            ctx.ellipse(x + (ox + 0.02) * h, y + (oy + 0.03) * h, rad * h * 1.06, rad * h * 0.92, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = rgbStr(cMid, 0.92);
        for (const [ox, oy, rad] of canopyClusters) {
            ctx.beginPath();
            ctx.ellipse(x + ox * h, y + oy * h, rad * h * 0.96, rad * h * 0.84, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = rgbStr(cLit, 0.82);
        for (const [ox, oy, rad] of canopyClusters) {
            ctx.beginPath();
            ctx.ellipse(x + (ox - rad * 0.22) * h, y + (oy - rad * 0.22) * h, rad * h * 0.64, rad * h * 0.56, -0.25, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = rgbStr(cSpec, 0.65);
        for (let d = 0; d < 16; d++) {
            const ang = rand() * Math.PI * 2;
            const dist = (0.06 + rand() * 0.24) * h;
            const lx = x - h * 0.05 + Math.cos(ang) * dist;
            const ly = y - h * 0.68 + Math.sin(ang) * dist * 0.72;
            const lr = (0.022 + rand() * 0.03) * h;
            ctx.beginPath();
            ctx.arc(lx, ly, lr, 0, Math.PI * 2);
            ctx.fill();
        }

        if (holidayId) {
            drawTreeStaticHolidayDetails(ctx, x, y, h, 'decid', variant, holidayId, qualityTier, false);
        }
    }

    // Lush streamside fern frond cluster
    function drawFernCluster(ctx, x, y, scale, season, dayFade) {
        const frondBase = season === 'Winter'
            ? mixRgb([86, 112, 148], [198, 220, 242], dayFade)
            : (season === 'Autumn'
                ? mixRgb([44, 52, 28], [136, 112, 42], dayFade)
                : mixRgb([16, 44, 34], [48, 138, 66], dayFade));
        const frondTip = season === 'Winter'
            ? mixRgb([124, 152, 192], [240, 248, 255], dayFade)
            : (season === 'Autumn'
                ? mixRgb([68, 72, 34], [186, 152, 58], dayFade)
                : mixRgb([28, 68, 48], [94, 184, 92], dayFade));

        const angles = [-1.15, -0.68, -0.22, 0.26, 0.72, 1.12];
        for (let i = 0; i < angles.length; i++) {
            const a = angles[i];
            const len = (11 + (i % 2) * 4) * scale;
            const ex = x + Math.sin(a) * len;
            const ey = y - Math.cos(a) * len * 0.78;
            const cx = x + Math.sin(a) * len * 0.5;
            const cy = y - Math.cos(a) * len * 0.95;

            ctx.strokeStyle = rgbStr(frondBase, 0.88);
            ctx.lineWidth = Math.max(0.9, 1.2 * scale);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(cx, cy, ex, ey);
            ctx.stroke();

            ctx.fillStyle = rgbStr(i % 2 === 0 ? frondTip : frondBase, 0.84);
            for (let p = 1; p <= 4; p++) {
                const t = p / 5;
                const px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * cx + t * t * ex;
                const py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy + t * t * ey;
                const r = (2.2 - t * 1.1) * scale;
                ctx.beginPath();
                ctx.ellipse(px, py, r, r * 0.42, a + 0.7, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    // Organic multi-lobe seasonal shrub for waterfall & brook banks
    function drawBush(ctx, x, y, r, season, dayFade, seed = 1) {
        const rand = mulberry32(seed * 6151 + 19);
        drawGroundShadow(ctx, x, y + r * 0.14, r * 1.12, Math.max(2, r * 0.34), dayFade);

        let darkC, midC, litC;
        if (season === 'Winter') {
            darkC = mixRgb([16, 36, 46], [42, 74, 68], dayFade);
            midC = mixRgb([32, 56, 68], [74, 114, 104], dayFade);
            litC = mixRgb([56, 84, 96], [116, 154, 140], dayFade);
        } else if (season === 'Autumn') {
            darkC = mixRgb([28, 44, 24], [92, 98, 36], dayFade);
            midC = mixRgb([52, 66, 32], [156, 128, 42], dayFade);
            litC = mixRgb([84, 88, 44], [218, 168, 58], dayFade);
        } else if (season === 'Summer') {
            darkC = mixRgb([14, 52, 34], [24, 92, 46], dayFade);
            midC = mixRgb([26, 82, 46], [48, 138, 64], dayFade);
            litC = mixRgb([54, 124, 68], [102, 186, 92], dayFade);
        } else {
            darkC = mixRgb([18, 56, 36], [34, 102, 52], dayFade);
            midC = mixRgb([34, 90, 50], [66, 152, 74], dayFade);
            litC = mixRgb([62, 134, 72], [124, 204, 108], dayFade);
        }

        const lobes = [
            [-0.58, -0.18, 0.56],
            [0.56, -0.16, 0.54],
            [-0.26, -0.46, 0.62],
            [0.28, -0.44, 0.58],
            [0.0, -0.58, 0.60],
            [0.0, -0.14, 0.52]
        ];

        ctx.fillStyle = rgbStr(darkC, 0.95);
        for (const [ox, oy, lr] of lobes) {
            ctx.beginPath();
            ctx.ellipse(x + (ox + 0.04) * r, y + (oy + 0.05) * r, lr * r * 1.06, lr * r * 0.88, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = rgbStr(midC, 0.94);
        for (const [ox, oy, lr] of lobes) {
            ctx.beginPath();
            ctx.ellipse(x + ox * r, y + oy * r, lr * r * 0.94, lr * r * 0.78, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = rgbStr(litC, 0.84);
        for (let i = 0; i < lobes.length - 1; i++) {
            const [ox, oy, lr] = lobes[i];
            ctx.beginPath();
            ctx.ellipse(x + (ox - 0.10) * r, y + (oy - 0.12) * r, lr * r * 0.60, lr * r * 0.48, -0.22, 0, Math.PI * 2);
            ctx.fill();
        }

        // Fine outer leaf tufts
        for (let t = 0; t < 8; t++) {
            const ang = -Math.PI + (t / 7) * Math.PI + (rand() - 0.5) * 0.25;
            const dist = r * (0.72 + rand() * 0.34);
            const lx = x + Math.cos(ang) * dist;
            const ly = y - r * 0.24 + Math.sin(ang) * dist * 0.76;
            ctx.fillStyle = rgbStr(t % 2 === 0 ? litC : midC, 0.82);
            ctx.beginPath();
            ctx.arc(lx, ly, r * (0.14 + rand() * 0.09), 0, Math.PI * 2);
            ctx.fill();
        }

        if (season === 'Winter') {
            const snowCap = mixRgb([124, 152, 192], [246, 252, 255], dayFade);
            ctx.fillStyle = rgbStr(snowCap, 0.92);
            const caps = [[-0.42, -0.34, 0.36], [0.0, -0.68, 0.44], [0.40, -0.32, 0.34]];
            for (const [cx, cy, cr] of caps) {
                ctx.beginPath();
                ctx.ellipse(x + cx * r, y + cy * r, cr * r, cr * r * 0.50, 0, Math.PI, Math.PI * 2);
                ctx.fill();
            }
        } else if (season === 'Spring') {
            const blPink = mixRgb([126, 86, 114], [251, 207, 232], 0.3 + 0.7 * dayFade);
            const blWhite = mixRgb([144, 146, 168], [255, 242, 248], 0.3 + 0.7 * dayFade);
            for (let b = 0; b < 5; b++) {
                const bx = x + (rand() - 0.5) * r * 1.25;
                const by = y - r * (0.20 + rand() * 0.62);
                ctx.fillStyle = rgbStr(b % 2 === 0 ? blPink : blWhite, 0.92);
                ctx.beginPath();
                ctx.arc(bx, by, Math.max(1.2, r * 0.13), 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (season === 'Autumn') {
            const berry = mixRgb([96, 36, 36], [198, 54, 42], 0.3 + 0.7 * dayFade);
            ctx.fillStyle = rgbStr(berry, 0.90);
            for (let b = 0; b < 4; b++) {
                const bx = x + (rand() - 0.5) * r * 1.15;
                const by = y - r * (0.22 + rand() * 0.52);
                ctx.beginPath();
                ctx.arc(bx, by, Math.max(1.1, r * 0.11), 0, Math.PI * 2);
                ctx.fill();
            }
        } else {
            const bud = mixRgb([46, 86, 62], [186, 232, 128], 0.3 + 0.7 * dayFade);
            ctx.fillStyle = rgbStr(bud, 0.75);
            for (let b = 0; b < 4; b++) {
                const bx = x + (rand() - 0.5) * r * 1.15;
                const by = y - r * (0.26 + rand() * 0.52);
                ctx.beginPath();
                ctx.arc(bx, by, Math.max(1.0, r * 0.10), 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    // 5 Realistic Botanical Wildflower Species (Daisy, Lavender Spire, Poppy/Buttercup, Cosmos, Forget-me-not)
    function drawBotanicalFlower(ctx, x, y, scale, season, dayFade, species, colorIdx) {
        const stemDark = mixRgb([14, 38, 30], [42, 114, 52], dayFade);
        const stemLit = mixRgb([24, 58, 42], [78, 164, 78], dayFade);

        if (season === 'Winter') {
            const frostStem = mixRgb([76, 98, 132], [176, 198, 224], dayFade);
            const snowTip = mixRgb([146, 174, 212], [248, 252, 255], dayFade);
            ctx.strokeStyle = rgbStr(frostStem, 0.72);
            ctx.lineWidth = Math.max(0.8, 0.95 * scale);
            ctx.lineCap = 'round';
            for (let b = -1; b <= 1; b++) {
                const bh = (6.5 + (b === 0 ? 3.5 : 0)) * scale;
                ctx.beginPath();
                ctx.moveTo(x + b * 1.4 * scale, y);
                ctx.quadraticCurveTo(x + b * 3.2 * scale, y - bh * 0.55, x + b * 4.4 * scale, y - bh);
                ctx.stroke();
            }
            ctx.fillStyle = rgbStr(snowTip, 0.82);
            ctx.beginPath();
            ctx.ellipse(x, y - 0.6 * scale, 4.2 * scale, 1.5 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
            if (species === 2 && (colorIdx % 3 === 0)) {
                const hollyLeaf = mixRgb([18, 42, 38], [38, 86, 62], dayFade);
                const berry = mixRgb([96, 30, 44], [192, 46, 60], dayFade);
                ctx.fillStyle = rgbStr(hollyLeaf, 0.85);
                ctx.beginPath();
                ctx.ellipse(x - 2.2 * scale, y - 4.2 * scale, 2.8 * scale, 1.1 * scale, -0.5, 0, Math.PI * 2);
                ctx.ellipse(x + 2.4 * scale, y - 4.0 * scale, 2.6 * scale, 1.1 * scale, 0.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = rgbStr(berry, 0.9);
                ctx.beginPath();
                ctx.arc(x, y - 5.2 * scale, 1.25 * scale, 0, Math.PI * 2);
                ctx.arc(x + 1.5 * scale, y - 4.3 * scale, 1.05 * scale, 0, Math.PI * 2);
                ctx.fill();
            }
            return;
        }

        ctx.fillStyle = `rgba(8, 20, 14, ${(0.18 + 0.1 * dayFade).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(x, y + 0.6, 3.2 * scale, 1.1 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        const tilt = ((colorIdx % 3) - 1) * 1.8 * scale;
        const h = (11 + (species === 1 ? 5 : 0)) * scale;
        const fx = x + tilt;
        const fy = y - h;

        ctx.strokeStyle = rgbStr(stemDark, 0.92);
        ctx.lineWidth = Math.max(0.95, 1.25 * scale);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x - tilt * 0.45, y - h * 0.52, fx, fy);
        ctx.stroke();

        ctx.fillStyle = rgbStr(stemLit, 0.86);
        ctx.beginPath();
        ctx.ellipse(x - 2.6 * scale, y - h * 0.34, 3.2 * scale, 1.0 * scale, -0.58, 0, Math.PI * 2);
        ctx.ellipse(x + 2.4 * scale, y - h * 0.44, 2.7 * scale, 0.9 * scale, 0.52, 0, Math.PI * 2);
        ctx.fill();

        const seasonPal = {
            Spring: {
                daisy: [252, 252, 255],
                spire: [[167, 139, 250], [192, 132, 252], [129, 140, 248]],
                cup: [[251, 207, 232], [253, 224, 71], [244, 114, 182]],
                cosmos: [[249, 168, 212], [254, 240, 138], [255, 228, 230]],
                spray: [147, 197, 253]
            },
            Summer: {
                daisy: [255, 253, 245],
                spire: [[129, 140, 248], [96, 165, 250], [167, 139, 250]],
                cup: [[239, 68, 68], [250, 204, 21], [251, 146, 60]],
                cosmos: [[244, 114, 182], [253, 224, 71], [255, 255, 255]],
                spray: [125, 211, 252]
            },
            Autumn: {
                daisy: [254, 243, 199],
                spire: [[192, 132, 252], [217, 119, 6], [168, 85, 247]],
                cup: [[234, 88, 12], [245, 158, 11], [220, 38, 38]],
                cosmos: [[251, 146, 60], [253, 224, 71], [248, 113, 113]],
                spray: [252, 211, 77]
            }
        }[season] || {
            daisy: [252, 252, 255],
            spire: [[167, 139, 250]],
            cup: [[253, 224, 71]],
            cosmos: [[249, 168, 212]],
            spray: [147, 197, 253]
        };

        const nightBase = [64, 76, 102];
        const dayK = 0.28 + 0.72 * dayFade;

        if (species === 0) {
            const pCol = mixRgb(nightBase, seasonPal.daisy, dayK);
            const pShade = mixRgb([44, 54, 76], [214, 220, 232], dayK);
            const pr = 2.8 * scale;
            for (let p = 0; p < 8; p++) {
                const ang = (p * Math.PI * 2) / 8 + 0.2;
                const px = fx + Math.cos(ang) * pr * 0.92;
                const py = fy + Math.sin(ang) * pr * 0.66;
                ctx.fillStyle = rgbStr(p > 3 ? pShade : pCol, 0.94);
                ctx.beginPath();
                ctx.ellipse(px, py, pr * 0.72, pr * 0.28, ang, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = rgbStr(mixRgb([110, 86, 32], [234, 179, 8], dayK));
            ctx.beginPath();
            ctx.ellipse(fx, fy, pr * 0.44, pr * 0.34, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = rgbStr(mixRgb([148, 122, 54], [254, 240, 138], dayK), 0.85);
            ctx.beginPath();
            ctx.arc(fx - pr * 0.12, fy - pr * 0.08, pr * 0.18, 0, Math.PI * 2);
            ctx.fill();
        } else if (species === 1) {
            const list = seasonPal.spire;
            const cMain = mixRgb(nightBase, list[colorIdx % list.length], dayK);
            const cLight = mixRgb([96, 108, 140], [238, 228, 255], dayK);
            for (let k = 0; k < 6; k++) {
                const frac = k / 5;
                const ly = fy + frac * 6.5 * scale;
                const lx = fx - tilt * frac * 0.35;
                const spread = (1.1 + frac * 1.4) * scale;
                const r = (1.15 + frac * 0.55) * scale;
                ctx.fillStyle = rgbStr(k < 2 ? cLight : cMain, 0.92);
                ctx.beginPath();
                ctx.ellipse(lx - spread * 0.65, ly, r, r * 0.72, -0.3, 0, Math.PI * 2);
                ctx.ellipse(lx + spread * 0.65, ly + 0.4 * scale, r, r * 0.72, 0.3, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (species === 2) {
            const list = seasonPal.cup;
            const cBase = mixRgb(nightBase, list[colorIdx % list.length], dayK);
            const cRim = mixRgb(cBase, [255, 252, 236], 0.36);
            const r = 3.2 * scale;
            ctx.fillStyle = rgbStr(cBase, 0.95);
            for (let p = 0; p < 5; p++) {
                const ang = (p * Math.PI * 2) / 5 - Math.PI / 2;
                ctx.beginPath();
                ctx.ellipse(fx + Math.cos(ang) * r * 0.58, fy + Math.sin(ang) * r * 0.46, r * 0.58, r * 0.44, ang, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = rgbStr(cRim, 0.58);
            ctx.beginPath();
            ctx.ellipse(fx - r * 0.25, fy - r * 0.25, r * 0.42, r * 0.26, -0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = rgbStr(mixRgb([24, 18, 22], [58, 30, 18], dayK), 0.92);
            ctx.beginPath();
            ctx.arc(fx, fy, r * 0.26, 0, Math.PI * 2);
            ctx.fill();
        } else if (species === 3) {
            const list = seasonPal.cosmos;
            const cMain = mixRgb(nightBase, list[colorIdx % list.length], dayK);
            const blooms = [[fx, fy, 1.0], [fx + (tilt >= 0 ? -3.4 : 3.4) * scale, fy + 2.8 * scale, 0.74]];
            ctx.strokeStyle = rgbStr(stemDark, 0.85);
            ctx.lineWidth = Math.max(0.75, 0.9 * scale);
            ctx.beginPath();
            ctx.moveTo(x + tilt * 0.4, y - h * 0.55);
            ctx.lineTo(blooms[1][0], blooms[1][1]);
            ctx.stroke();

            for (const [bx, by, bs] of blooms) {
                const br = 2.6 * scale * bs;
                ctx.fillStyle = rgbStr(cMain, 0.92);
                for (let p = 0; p < 6; p++) {
                    const ang = (p * Math.PI * 2) / 6;
                    ctx.beginPath();
                    ctx.ellipse(bx + Math.cos(ang) * br * 0.72, by + Math.sin(ang) * br * 0.56, br * 0.54, br * 0.30, ang, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.fillStyle = rgbStr(mixRgb([124, 102, 42], [250, 204, 21], dayK));
                ctx.beginPath();
                ctx.arc(bx, by, br * 0.32, 0, Math.PI * 2);
                ctx.fill();
            }
        } else {
            const cBlue = mixRgb(nightBase, seasonPal.spray, dayK);
            const offsets = [[0, 0], [-2.5, 1.4], [2.4, 1.8], [0.6, 3.2]];
            for (const [ox, oy] of offsets) {
                const bx = fx + ox * scale;
                const by = fy + oy * scale;
                const br = 1.55 * scale;
                ctx.fillStyle = rgbStr(cBlue, 0.92);
                for (let p = 0; p < 5; p++) {
                    const ang = (p * Math.PI * 2) / 5;
                    ctx.beginPath();
                    ctx.arc(bx + Math.cos(ang) * br * 0.75, by + Math.sin(ang) * br * 0.68, br * 0.52, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.fillStyle = rgbStr(mixRgb([160, 148, 86], [254, 249, 195], dayK));
                ctx.beginPath();
                ctx.arc(bx, by, br * 0.34, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    // Aspect-safe waterfall gorge metrics
    function getWaterfallMetrics(w, h, yOff) {
        const wfX = w >= 1120 ? w * 0.258 : (w >= 900 ? w * 0.238 : w * 0.205);
        const poolY = h * 0.864 - yOff;
        const fallH = Math.min(h * 0.208, Math.max(h * 0.135, w * 0.285));
        const topY = poolY - fallH;
        const midLedgeY = topY + fallH * 0.44;
        const lowLedgeY = topY + fallH * 0.74;
        const cliffU = Math.min(w * 0.118, Math.max(w * 0.072, fallH * 0.66));
        const streamW = Math.max(10, Math.min(cliffU * 0.25, w * 0.025));
        return { wfX, topY, midLedgeY, lowLedgeY, poolY, fallH, cliffU, streamW };
    }

    function getWaterfallExclusionBounds(w, h, yOff) {
        const m = getWaterfallMetrics(w, h, yOff);
        const { wfX, topY, poolY, fallH, cliffU, streamW } = m;
        const cliffLeft = wfX - cliffU * 1.24;
        const cliffRight = wfX + cliffU * 1.04;
        const pad = Math.max(6, cliffU * 0.06);
        const exclLeft = cliffLeft - pad;
        const exclRight = cliffRight + pad;
        const poolLeft = wfX - cliffU * 0.92;
        const poolRight = wfX + cliffU * 1.00;
        const brookLeft = Math.max(0, wfX - cliffU * 0.82);
        const brookRight = Math.max(wfX + cliffU * 0.34, Math.max(w * 0.05, wfX + cliffU * 0.05) + cliffU * 0.14);
        return {
            wfX, poolY, fallH, topY, cliffU, streamW,
            cliffLeft, cliffRight, exclLeft, exclRight,
            poolLeft, poolRight, brookLeft, brookRight
        };
    }

    function getTreeCrownHalfW(kind, h) {
        if (kind === 'dead') return h * 0.44;
        return kind === 'pine' ? h * 0.38 : h * 0.435;
    }

    function buildTreeLayout(w, h, yOff, bounds, holidayId = null) {
        const scaleH = Math.min(h * 0.148, Math.max(46, w * 0.084));
        const baseH = Math.max(120, h - yOff);

        // Determine right-side Hero centerpiece ONLY for Noel (giant pine) and Halloween (giant gnarled dead tree).
        // Explicitly omitted for Tết ("còn Tết thì không cần cây lớn") and other holidays.
        let heroCandidate = null;
        if (holidayId === 'noel') {
            const heroH = Math.min(baseH * 0.62, Math.max(88, scaleH * 1.62));
            const heroHW = getTreeCrownHalfW('pine', heroH);
            const heroX = Math.max(bounds.exclRight + heroHW + 18, Math.min(w * 0.84, w - heroHW - 10));
            if (heroX - heroHW >= bounds.exclRight + 4 && heroX + heroHW <= w - 2) {
                heroCandidate = {
                    kind: 'pine', side: 'right', x: heroX, y: h * 0.874 - yOff, h: heroH, s: 99,
                    crownHalfW: heroHW, isHeroNoel: true, isHeroHalloween: false
                };
            }
        } else if (holidayId === 'halloween') {
            const heroH = Math.min(baseH * 0.60, Math.max(86, scaleH * 1.56));
            const heroHW = getTreeCrownHalfW('dead', heroH);
            const heroX = Math.max(bounds.exclRight + heroHW + 18, Math.min(w * 0.835, w - heroHW - 10));
            if (heroX - heroHW >= bounds.exclRight + 4 && heroX + heroHW <= w - 2) {
                heroCandidate = {
                    kind: 'dead', side: 'right', x: heroX, y: h * 0.874 - yOff, h: heroH, s: 66,
                    crownHalfW: heroHW, isHeroNoel: false, isHeroHalloween: true
                };
            }
        }

        const candidates = [
            // Left of waterfall (omitted rather than clamped onto cliff on narrow mobile portraits)
            { kind: 'pine', side: 'left', x: w * 0.022, y: h * 0.822 - yOff, h: scaleH * 0.72, s: 1 },
            { kind: 'pine', side: 'left', x: Math.min(w * 0.112, bounds.exclLeft - scaleH * 0.72 * 0.38 - 6), y: h * 0.826 - yOff, h: scaleH * 0.72, s: 2 },
            { kind: 'pine', side: 'left', x: w * 0.056, y: h * 0.848 - yOff, h: scaleH * 0.94, s: 5 },
            { kind: 'decid', side: 'left', x: bounds.exclLeft - scaleH * 0.84 * 0.435 - 10, y: h * 0.858 - yOff, h: scaleH * 0.84, v: 0 },
            // Right of waterfall (pushed outward past exclRight)
            { kind: 'pine', side: 'wfRight', x: Math.max(w * 0.355, bounds.exclRight + scaleH * 0.70 * 0.38 + 8), y: h * 0.824 - yOff, h: scaleH * 0.70, s: 3 },
            { kind: 'pine', side: 'wfRight', x: Math.max(w * 0.385, bounds.exclRight + scaleH * 0.90 * 0.38 + 18), y: h * 0.850 - yOff, h: scaleH * 0.90, s: 6 },
            { kind: 'decid', side: 'wfRight', x: Math.max(w * 0.435, bounds.exclRight + scaleH * 0.80 * 0.435 + 46), y: h * 0.864 - yOff, h: scaleH * 0.80, v: 1 },
            // Right hillside grove
            { kind: 'pine', side: 'right', x: w * 0.710, y: h * 0.818 - yOff, h: scaleH * 0.68, s: 4 },
            { kind: 'pine', side: 'right', x: w * 0.976, y: h * 0.822 - yOff, h: scaleH * 0.74, s: 10 },
            { kind: 'pine', side: 'right', x: w * 0.752, y: h * 0.840 - yOff, h: scaleH * 0.88, s: 7 },
            { kind: 'decid', side: 'right', x: w * 0.798, y: h * 0.854 - yOff, h: scaleH * 0.98, v: 2 },
            { kind: 'pine', side: 'right', x: w * 0.852, y: h * 0.846 - yOff, h: scaleH * 1.08, s: 8 },
            { kind: 'decid', side: 'right', x: w * 0.908, y: h * 0.858 - yOff, h: scaleH * 0.92, v: 0 },
            { kind: 'pine', side: 'right', x: w * 0.955, y: h * 0.848 - yOff, h: scaleH * 1.00, s: 9 }
        ];

        const placed = [];
        const leftPlaced = [];

        for (let i = 0; i < candidates.length; i++) {
            const c = candidates[i];
            const hw = getTreeCrownHalfW(c.kind, c.h);
            let x = c.x;

            if (c.side === 'left') {
                if (x + hw > bounds.exclLeft) x = bounds.exclLeft - hw - 4;
                if (x < hw * 0.45 || x + hw > bounds.exclLeft) continue;
                let tooClose = false;
                for (let j = 0; j < leftPlaced.length; j++) {
                    const ex = leftPlaced[j];
                    if (Math.abs(x - ex.x) < Math.max(hw, ex.crownHalfW) * 0.75) {
                        tooClose = true;
                        break;
                    }
                }
                if (tooClose) continue;
            } else if (c.side === 'wfRight') {
                if (x - hw < bounds.exclRight) x = bounds.exclRight + hw + 6;
                if (x + hw > w * 0.66) continue;
            } else {
                if (x - hw < bounds.exclRight) continue;
                if (heroCandidate && Math.abs(x - heroCandidate.x) < heroCandidate.crownHalfW * 0.58) continue;
            }

            const leftEdge = x - hw;
            const rightEdge = x + hw;
            const overlapsWaterfall = !(rightEdge <= bounds.exclLeft || leftEdge >= bounds.exclRight);
            const tr = {
                kind: c.kind,
                side: c.side,
                x,
                y: c.y,
                h: c.h,
                s: c.s,
                v: c.v,
                crownHalfW: hw,
                leftEdge,
                rightEdge,
                overlapsWaterfall,
                pivotOffset: c.kind === 'pine' ? c.h * 0.18 : c.h * 0.38,
                isHeroNoel: false,
                isHeroHalloween: false,
                isDecoratedNoel: false,
                isDecoratedTet: false
            };
            placed.push(tr);
            if (c.side === 'left') leftPlaced.push(tr);
        }

        if (heroCandidate) {
            const leftEdge = heroCandidate.x - heroCandidate.crownHalfW;
            const rightEdge = heroCandidate.x + heroCandidate.crownHalfW;
            placed.push({
                kind: heroCandidate.kind,
                side: 'right',
                x: heroCandidate.x,
                y: heroCandidate.y,
                h: heroCandidate.h,
                s: heroCandidate.s,
                v: 0,
                crownHalfW: heroCandidate.crownHalfW,
                leftEdge,
                rightEdge,
                overlapsWaterfall: !(rightEdge <= bounds.exclLeft || leftEdge >= bounds.exclRight),
                pivotOffset: heroCandidate.kind === 'pine' ? heroCandidate.h * 0.16 : heroCandidate.h * 0.34,
                isHeroNoel: heroCandidate.isHeroNoel,
                isHeroHalloween: heroCandidate.isHeroHalloween,
                isDecoratedNoel: heroCandidate.isHeroNoel,
                isDecoratedTet: false
            });
        }

        placed.sort((a, b) => a.y - b.y);
        return placed;
    }

    function buildTreeConnectionSpans(trees, wfBounds, w) {
        const spans = [];
        const leftGroup = trees.filter((tr) => tr.rightEdge <= wfBounds.exclLeft).sort((a, b) => a.x - b.x);
        const rightGroup = trees.filter((tr) => tr.leftEdge >= wfBounds.exclRight).sort((a, b) => a.x - b.x);

        const pushGroup = (grp) => {
            for (let i = 0; i < grp.length - 1; i++) {
                const a = grp[i];
                const b = grp[i + 1];
                const dx = b.x - a.x;
                if (dx < 16 || dx > w * 0.48) continue;
                spans.push({
                    x0: a.x,
                    y0: a.y - a.h * (a.kind === 'pine' ? 0.56 : 0.62),
                    x1: b.x,
                    y1: b.y - b.h * (b.kind === 'pine' ? 0.56 : 0.62),
                    sag: Math.min(26, Math.max(8, dx * 0.16)),
                    idx: spans.length
                });
            }
        };
        pushGroup(leftGroup);
        pushGroup(rightGroup);
        return spans;
    }

    function drawMossTufts(ctx, pts, colDark, colMid, colLit, radiusBase, seed = 11) {
        const rand = mulberry32(seed * 9973);
        for (let i = 0; i < pts.length - 1; i++) {
            const [x0, y0] = pts[i];
            const [x1, y1] = pts[i + 1];
            const dist = Math.hypot(x1 - x0, y1 - y0);
            const steps = Math.max(2, Math.round(dist / Math.max(4, radiusBase * 0.95)));
            for (let s = 0; s <= steps; s++) {
                const t = s / steps;
                const cx = x0 + (x1 - x0) * t + (rand() - 0.5) * radiusBase * 0.45;
                const cy = y0 + (y1 - y0) * t + (rand() - 0.35) * radiusBase * 0.35;
                const rx = radiusBase * (0.68 + rand() * 0.62);
                const ry = radiusBase * (0.42 + rand() * 0.38);

                ctx.fillStyle = colDark;
                ctx.beginPath();
                ctx.ellipse(cx + 0.6, cy + ry * 0.45, rx * 1.05, ry * 0.92, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = colMid;
                ctx.beginPath();
                ctx.ellipse(cx, cy, rx * 0.92, ry * 0.80, (rand() - 0.5) * 0.3, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = colLit;
                ctx.beginPath();
                ctx.ellipse(cx - rx * 0.16, cy - ry * 0.22, rx * 0.54, ry * 0.45, -0.2, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    // Realistic Multi-Faceted Terraced Alpine Waterfall Gorge, Plunge Pool, Winding Brook & Streamside Bushes
    function drawStaticWaterfallGorge(ctx, w, h, season, dayFade, visualHour) {
        const yOff = baseTopY;
        const m = getWaterfallMetrics(w, h, yOff);
        const { wfX, topY, midLedgeY, lowLedgeY, poolY, fallH, cliffU } = m;
        const botY = h - yOff;

        const isGolden = (visualHour >= 4.8 && visualHour < 7.5) || (visualHour >= 16.8 && visualHour < 19.6);
        const warmLift = isGolden ? [246, 178, 124] : [255, 255, 255];
        const warmK = isGolden ? 0.22 * dayFade : 0;

        const rockWet = mixRgb([10, 16, 30], [28, 36, 48], dayFade);
        const rockDeep = mixRgb([18, 24, 42], [54, 60, 72], dayFade);
        const rockMid = mixRgb(mixRgb([34, 40, 62], [96, 100, 108], dayFade), warmLift, warmK * 0.6);
        const rockLit = mixRgb(mixRgb([62, 70, 96], [148, 146, 142], dayFade), warmLift, warmK);
        const rockRim = mixRgb(mixRgb([96, 106, 134], [192, 188, 178], dayFade), warmLift, warmK);

        const mossDark = season === 'Winter'
            ? mixRgb([88, 114, 156], [186, 208, 236], dayFade)
            : (season === 'Autumn' ? mixRgb([34, 46, 24], [88, 108, 38], dayFade) : mixRgb([14, 38, 28], [28, 86, 42], dayFade));
        const mossMid = season === 'Winter'
            ? mixRgb([124, 152, 194], [224, 238, 252], dayFade)
            : (season === 'Autumn' ? mixRgb([52, 68, 34], [128, 148, 52], dayFade) : mixRgb([22, 54, 38], [56, 128, 60], dayFade));
        const mossLit = season === 'Winter'
            ? mixRgb([164, 190, 224], [250, 253, 255], dayFade)
            : (season === 'Autumn' ? mixRgb([76, 92, 46], [174, 182, 78], dayFade) : mixRgb([36, 76, 52], [96, 172, 84], dayFade));

        drawGroundShadow(ctx, wfX - cliffU * 0.05, poolY + fallH * 0.06, cliffU * 1.18, Math.max(8, fallH * 0.14), dayFade);

        const cliffGrad = ctx.createLinearGradient(wfX - cliffU * 1.05, topY - fallH * 0.12, wfX + cliffU * 0.92, poolY + fallH * 0.06);
        cliffGrad.addColorStop(0, rgbStr(rockLit));
        cliffGrad.addColorStop(0.36, rgbStr(rockMid));
        cliffGrad.addColorStop(0.72, rgbStr(rockDeep));
        cliffGrad.addColorStop(1, rgbStr(rockWet));

        ctx.beginPath();
        ctx.moveTo(wfX - cliffU * 1.24, poolY + fallH * 0.10);
        ctx.lineTo(wfX - cliffU * 1.14, lowLedgeY + fallH * 0.04);
        ctx.lineTo(wfX - cliffU * 0.96, midLedgeY - fallH * 0.02);
        ctx.lineTo(wfX - cliffU * 0.78, topY + fallH * 0.10);
        ctx.lineTo(wfX - cliffU * 0.62, topY - fallH * 0.07);
        ctx.lineTo(wfX - cliffU * 0.38, topY - fallH * 0.12);
        ctx.lineTo(wfX - cliffU * 0.22, topY - fallH * 0.02);
        ctx.lineTo(wfX - cliffU * 0.14, topY + fallH * 0.02);
        ctx.lineTo(wfX + cliffU * 0.16, topY + fallH * 0.03);
        ctx.lineTo(wfX + cliffU * 0.34, topY - fallH * 0.05);
        ctx.lineTo(wfX + cliffU * 0.56, topY + fallH * 0.14);
        ctx.lineTo(wfX + cliffU * 0.76, midLedgeY + fallH * 0.06);
        ctx.lineTo(wfX + cliffU * 0.92, lowLedgeY + fallH * 0.10);
        ctx.lineTo(wfX + cliffU * 1.04, poolY + fallH * 0.08);
        ctx.closePath();
        ctx.fillStyle = cliffGrad;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(wfX - cliffU * 0.22, topY + fallH * 0.01);
        ctx.lineTo(wfX + cliffU * 0.24, topY + fallH * 0.02);
        ctx.lineTo(wfX + cliffU * 0.40, midLedgeY + fallH * 0.03);
        ctx.lineTo(wfX + cliffU * 0.48, poolY + fallH * 0.04);
        ctx.lineTo(wfX - cliffU * 0.36, poolY + fallH * 0.04);
        ctx.lineTo(wfX - cliffU * 0.30, midLedgeY);
        ctx.closePath();
        ctx.fillStyle = rgbStr(rockWet, 0.94);
        ctx.fill();

        const facets = [
            { col: rgbStr(rockLit, 0.86), pts: [[wfX - cliffU * 0.78, topY + fallH * 0.10], [wfX - cliffU * 0.62, topY - fallH * 0.07], [wfX - cliffU * 0.38, topY - fallH * 0.12], [wfX - cliffU * 0.24, topY + fallH * 0.14], [wfX - cliffU * 0.56, midLedgeY + fallH * 0.02]] },
            { col: rgbStr(rockDeep, 0.66), pts: [[wfX - cliffU * 0.96, midLedgeY - fallH * 0.02], [wfX - cliffU * 0.56, midLedgeY + fallH * 0.02], [wfX - cliffU * 0.34, poolY + fallH * 0.05], [wfX - cliffU * 1.14, poolY + fallH * 0.08]] },
            { col: rgbStr(rockMid, 0.82), pts: [[wfX - cliffU * 1.14, lowLedgeY + fallH * 0.04], [wfX - cliffU * 0.82, lowLedgeY - fallH * 0.04], [wfX - cliffU * 0.58, lowLedgeY + fallH * 0.08], [wfX - cliffU * 0.78, poolY + fallH * 0.08], [wfX - cliffU * 1.24, poolY + fallH * 0.10]] },
            { col: rgbStr(rockMid, 0.84), pts: [[wfX + cliffU * 0.22, topY + fallH * 0.03], [wfX + cliffU * 0.34, topY - fallH * 0.05], [wfX + cliffU * 0.56, topY + fallH * 0.14], [wfX + cliffU * 0.74, midLedgeY + fallH * 0.06], [wfX + cliffU * 0.44, midLedgeY + fallH * 0.08]] },
            { col: rgbStr(rockLit, 0.56), pts: [[wfX + cliffU * 0.44, midLedgeY + fallH * 0.08], [wfX + cliffU * 0.76, midLedgeY + fallH * 0.06], [wfX + cliffU * 0.92, lowLedgeY + fallH * 0.10], [wfX + cliffU * 0.56, lowLedgeY + fallH * 0.12]] },
            { col: rgbStr(rockDeep, 0.76), pts: [[wfX + cliffU * 0.42, lowLedgeY + fallH * 0.04], [wfX + cliffU * 0.92, lowLedgeY + fallH * 0.10], [wfX + cliffU * 1.04, poolY + fallH * 0.08], [wfX + cliffU * 0.46, poolY + fallH * 0.05]] }
        ];
        for (const f of facets) {
            ctx.beginPath();
            f.pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
            ctx.closePath();
            ctx.fillStyle = f.col;
            ctx.fill();
        }

        const rockRand = mulberry32(44921);
        ctx.strokeStyle = rgbStr(rockWet, 0.72);
        ctx.lineWidth = 1.1;
        const strata = [
            [wfX - cliffU * 0.82, topY + fallH * 0.22, wfX - cliffU * 0.26, topY + fallH * 0.18],
            [wfX - cliffU * 0.94, midLedgeY + fallH * 0.02, wfX - cliffU * 0.30, midLedgeY + fallH * 0.08],
            [wfX - cliffU * 1.06, lowLedgeY + fallH * 0.06, wfX - cliffU * 0.36, lowLedgeY - fallH * 0.02],
            [wfX + cliffU * 0.28, topY + fallH * 0.22, wfX + cliffU * 0.62, topY + fallH * 0.28],
            [wfX + cliffU * 0.36, midLedgeY + fallH * 0.09, wfX + cliffU * 0.78, midLedgeY + fallH * 0.04],
            [wfX + cliffU * 0.42, lowLedgeY + fallH * 0.09, wfX + cliffU * 0.94, lowLedgeY + fallH * 0.14]
        ];
        for (const [x1, y1, x2, y2] of strata) {
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 - 2.4);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }
        for (let g = 0; g < 36; g++) {
            const side = g % 2 === 0 ? -1 : 1;
            const gx = wfX + side * cliffU * (0.28 + rockRand() * 0.68);
            const gy = topY + fallH * (0.14 + rockRand() * 0.80);
            ctx.fillStyle = rgbStr(g % 3 === 0 ? rockRim : rockWet, 0.28);
            ctx.fillRect(gx, gy, 1.5 + rockRand() * 2.5, 1 + rockRand() * 1.5);
        }
        ctx.strokeStyle = rgbStr(rockRim, 0.55);
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(wfX - cliffU * 0.78, topY + fallH * 0.10);
        ctx.lineTo(wfX - cliffU * 0.62, topY - fallH * 0.07);
        ctx.lineTo(wfX - cliffU * 0.38, topY - fallH * 0.12);
        ctx.lineTo(wfX - cliffU * 0.22, topY - fallH * 0.02);
        ctx.moveTo(wfX + cliffU * 0.18, topY + fallH * 0.03);
        ctx.lineTo(wfX + cliffU * 0.34, topY - fallH * 0.05);
        ctx.lineTo(wfX + cliffU * 0.56, topY + fallH * 0.14);
        ctx.stroke();

        ctx.fillStyle = rgbStr(rockDeep);
        ctx.beginPath();
        ctx.moveTo(wfX - cliffU * 0.26, midLedgeY + fallH * 0.04);
        ctx.lineTo(wfX - cliffU * 0.12, midLedgeY - fallH * 0.04);
        ctx.lineTo(wfX + cliffU * 0.10, midLedgeY - fallH * 0.02);
        ctx.lineTo(wfX + cliffU * 0.20, midLedgeY + fallH * 0.05);
        ctx.lineTo(wfX + cliffU * 0.14, midLedgeY + fallH * 0.10);
        ctx.lineTo(wfX - cliffU * 0.24, midLedgeY + fallH * 0.09);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = rgbStr(rockLit, 0.65);
        ctx.beginPath();
        ctx.moveTo(wfX - cliffU * 0.16, midLedgeY);
        ctx.lineTo(wfX - cliffU * 0.10, midLedgeY - fallH * 0.04);
        ctx.lineTo(wfX + cliffU * 0.09, midLedgeY - fallH * 0.02);
        ctx.lineTo(wfX + cliffU * 0.03, midLedgeY + fallH * 0.02);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = rgbStr(rockDeep);
        ctx.beginPath();
        ctx.moveTo(wfX - cliffU * 0.02, lowLedgeY + fallH * 0.01);
        ctx.lineTo(wfX + cliffU * 0.22, lowLedgeY - fallH * 0.03);
        ctx.lineTo(wfX + cliffU * 0.36, lowLedgeY + fallH * 0.04);
        ctx.lineTo(wfX + cliffU * 0.28, lowLedgeY + fallH * 0.09);
        ctx.lineTo(wfX - cliffU * 0.04, lowLedgeY + fallH * 0.07);
        ctx.closePath();
        ctx.fill();

        const tuftR = Math.max(3.6, cliffU * 0.075);
        drawMossTufts(ctx, [
            [wfX - cliffU * 0.90, midLedgeY - fallH * 0.02],
            [wfX - cliffU * 0.74, topY + fallH * 0.10],
            [wfX - cliffU * 0.60, topY - fallH * 0.07],
            [wfX - cliffU * 0.38, topY - fallH * 0.12],
            [wfX - cliffU * 0.20, topY - fallH * 0.01]
        ], rgbStr(mossDark, 0.92), rgbStr(mossMid, 0.94), rgbStr(mossLit, 0.90), tuftR, 17);

        drawMossTufts(ctx, [
            [wfX + cliffU * 0.22, topY + fallH * 0.01],
            [wfX + cliffU * 0.34, topY - fallH * 0.05],
            [wfX + cliffU * 0.56, topY + fallH * 0.14],
            [wfX + cliffU * 0.72, midLedgeY + fallH * 0.05]
        ], rgbStr(mossDark, 0.90), rgbStr(mossMid, 0.92), rgbStr(mossLit, 0.88), tuftR * 0.92, 23);

        drawMossTufts(ctx, [
            [wfX - cliffU * 0.16, midLedgeY - fallH * 0.02],
            [wfX - cliffU * 0.04, midLedgeY - fallH * 0.05],
            [wfX + cliffU * 0.10, midLedgeY - fallH * 0.02]
        ], rgbStr(mossDark, 0.86), rgbStr(mossMid, 0.88), rgbStr(mossLit, 0.85), tuftR * 0.62, 31);

        if (season === 'Winter') {
            const iceCol = mixRgb([144, 198, 244], [238, 250, 255], dayFade);
            ctx.fillStyle = rgbStr(iceCol, 0.88);
            const icicles = [
                [wfX - cliffU * 0.56, topY - fallH * 0.02, 2.0, fallH * 0.12],
                [wfX - cliffU * 0.42, topY - fallH * 0.05, 2.3, fallH * 0.15],
                [wfX - cliffU * 0.28, topY + fallH * 0.01, 1.8, fallH * 0.11],
                [wfX + cliffU * 0.32, topY + fallH * 0.02, 2.1, fallH * 0.13],
                [wfX + cliffU * 0.48, topY + fallH * 0.12, 1.8, fallH * 0.11],
                [wfX - cliffU * 0.58, midLedgeY + fallH * 0.01, 1.9, fallH * 0.10]
            ];
            for (const [ix, iy, iw, ih] of icicles) {
                ctx.beginPath();
                ctx.moveTo(ix - iw, iy);
                ctx.lineTo(ix + iw, iy);
                ctx.lineTo(ix, iy + ih);
                ctx.closePath();
                ctx.fill();
            }
        }

        const bankCol = season === 'Winter'
            ? mixRgb([86, 108, 144], [192, 214, 240], dayFade)
            : mixRgb([14, 28, 28], [46, 72, 46], dayFade);
        const poolDeep = mixRgb([8, 26, 56], [16, 78, 122], dayFade);
        const poolMid = mixRgb([20, 56, 98], [44, 146, 186], dayFade);
        const poolLight = mixRgb([56, 112, 166], [134, 218, 244], dayFade);
        const poolRx = cliffU * 0.88;
        const poolRy = Math.max(10, fallH * 0.16);

        ctx.fillStyle = rgbStr(bankCol, 0.88);
        ctx.beginPath();
        ctx.ellipse(wfX + cliffU * 0.04, poolY + poolRy * 0.42, poolRx * 1.09, poolRy * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();

        const brookEndLeft = Math.max(0, wfX - cliffU * 0.82);
        const brookEndRight = Math.max(w * 0.05, wfX + cliffU * 0.05);
        const midBrookY1 = poolY + (botY - poolY) * 0.36;
        const midBrookY2 = poolY + (botY - poolY) * 0.68;

        ctx.beginPath();
        ctx.moveTo(wfX - cliffU * 0.34, poolY + poolRy * 0.65);
        ctx.bezierCurveTo(wfX - cliffU * 0.18, midBrookY1, wfX - cliffU * 0.58, midBrookY2, brookEndLeft, botY);
        ctx.lineTo(brookEndRight + cliffU * 0.14, botY);
        ctx.bezierCurveTo(wfX - cliffU * 0.04, midBrookY2, wfX + cliffU * 0.24, midBrookY1, wfX + cliffU * 0.34, poolY + poolRy * 0.72);
        ctx.closePath();
        ctx.fillStyle = rgbStr(bankCol, 0.82);
        ctx.fill();

        const brookGrad = ctx.createLinearGradient(wfX, poolY, brookEndLeft, botY);
        brookGrad.addColorStop(0, rgbStr(poolMid, 0.95));
        brookGrad.addColorStop(0.5, rgbStr(poolDeep, 0.92));
        brookGrad.addColorStop(1, rgbStr(poolMid, 0.88));
        ctx.beginPath();
        ctx.moveTo(wfX - cliffU * 0.26, poolY + poolRy * 0.65);
        ctx.bezierCurveTo(wfX - cliffU * 0.12, midBrookY1, wfX - cliffU * 0.50, midBrookY2, brookEndLeft + cliffU * 0.08, botY);
        ctx.lineTo(brookEndRight, botY);
        ctx.bezierCurveTo(wfX - cliffU * 0.12, midBrookY2, wfX + cliffU * 0.16, midBrookY1, wfX + cliffU * 0.26, poolY + poolRy * 0.72);
        ctx.closePath();
        ctx.fillStyle = brookGrad;
        ctx.fill();

        const poolGrad = ctx.createRadialGradient(wfX, poolY + poolRy * 0.18, 2, wfX + cliffU * 0.04, poolY + poolRy * 0.36, poolRx);
        poolGrad.addColorStop(0, rgbStr(poolLight, 0.96));
        poolGrad.addColorStop(0.40, rgbStr(poolMid, 0.96));
        poolGrad.addColorStop(0.76, rgbStr(poolDeep, 0.96));
        poolGrad.addColorStop(1, rgbStr(poolDeep, 0.78));
        ctx.fillStyle = poolGrad;
        ctx.beginPath();
        ctx.ellipse(wfX + cliffU * 0.04, poolY + poolRy * 0.38, poolRx, poolRy, 0, 0, Math.PI * 2);
        ctx.fill();

        const pebRand = mulberry32(88421);
        for (let i = 0; i < 22; i++) {
            const ang = pebRand() * Math.PI * 2;
            const dist = 0.68 + pebRand() * 0.36;
            const px = wfX + cliffU * 0.04 + Math.cos(ang) * poolRx * dist;
            const py = poolY + poolRy * 0.40 + Math.sin(ang) * poolRy * dist;
            ctx.fillStyle = rgbStr(i % 2 === 0 ? rockMid : rockDeep, 0.76);
            ctx.beginPath();
            ctx.ellipse(px, py, 1.8 + pebRand() * 2.8, 1.1 + pebRand() * 1.5, pebRand(), 0, Math.PI * 2);
            ctx.fill();
        }

        const boulders = [
            [wfX - cliffU * 0.76, poolY + poolRy * 0.34, cliffU * 0.22, poolRy * 0.48],
            [wfX - cliffU * 0.52, poolY + poolRy * 0.80, cliffU * 0.16, poolRy * 0.38],
            [wfX - cliffU * 0.38, midBrookY1 + 6, cliffU * 0.14, poolRy * 0.34],
            [wfX + cliffU * 0.76, poolY + poolRy * 0.38, cliffU * 0.23, poolRy * 0.48],
            [wfX + cliffU * 0.50, poolY + poolRy * 0.84, cliffU * 0.16, poolRy * 0.36],
            [wfX + cliffU * 0.26, midBrookY1, cliffU * 0.13, poolRy * 0.30]
        ];
        for (const [bx, by, rx, ry] of boulders) {
            drawGroundShadow(ctx, bx, by + ry * 0.4, rx * 1.05, ry * 0.55, dayFade);
            ctx.fillStyle = rgbStr(rockDeep);
            ctx.beginPath();
            ctx.moveTo(bx - rx, by + ry * 0.35);
            ctx.lineTo(bx - rx * 0.75, by - ry * 0.65);
            ctx.lineTo(bx - rx * 0.1, by - ry * 0.95);
            ctx.lineTo(bx + rx * 0.68, by - ry * 0.55);
            ctx.lineTo(bx + rx, by + ry * 0.35);
            ctx.quadraticCurveTo(bx, by + ry * 0.95, bx - rx, by + ry * 0.35);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = rgbStr(rockMid);
            ctx.beginPath();
            ctx.moveTo(bx - rx * 0.85, by + ry * 0.25);
            ctx.lineTo(bx - rx * 0.68, by - ry * 0.58);
            ctx.lineTo(bx - rx * 0.08, by - ry * 0.88);
            ctx.lineTo(bx + rx * 0.32, by - ry * 0.22);
            ctx.lineTo(bx - rx * 0.12, by + ry * 0.45);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = rgbStr(mossLit, 0.84);
            ctx.beginPath();
            ctx.moveTo(bx - rx * 0.68, by - ry * 0.58);
            ctx.lineTo(bx - rx * 0.08, by - ry * 0.92);
            ctx.lineTo(bx + rx * 0.48, by - ry * 0.56);
            ctx.lineTo(bx + rx * 0.15, by - ry * 0.32);
            ctx.lineTo(bx - rx * 0.35, by - ry * 0.38);
            ctx.closePath();
            ctx.fill();
        }

        // 10. Balanced small bushes beside waterfall cliff skirts, pool shoulders & exact cubic-Bezier brook banks
        const bushR = Math.max(7, Math.min(18, cliffU * 0.145));
        const lMid1 = cubicVal(wfX - cliffU * 0.34, wfX - cliffU * 0.18, wfX - cliffU * 0.58, brookEndLeft, 0.36);
        const lMid2 = cubicVal(wfX - cliffU * 0.34, wfX - cliffU * 0.18, wfX - cliffU * 0.58, brookEndLeft, 0.68);
        const rMid1 = cubicVal(wfX + cliffU * 0.34, wfX + cliffU * 0.24, wfX - cliffU * 0.04, brookEndRight + cliffU * 0.14, 0.36);
        const rMid2 = cubicVal(wfX + cliffU * 0.34, wfX + cliffU * 0.24, wfX - cliffU * 0.04, brookEndRight + cliffU * 0.14, 0.68);

        const bushes = [
            { x: wfX - cliffU * 1.16, y: poolY + fallH * 0.04, r: bushR * 1.05, side: 'left', seed: 101 },
            { x: wfX - cliffU * 0.98, y: poolY + poolRy * 0.55, r: bushR * 0.85, side: 'left', seed: 102 },
            { x: Math.max(bushR + 3, lMid1 - bushR * 1.15), y: midBrookY1 + 4, r: bushR * 0.88, side: 'left', seed: 103 },
            { x: Math.max(bushR + 3, lMid2 - bushR * 1.25), y: midBrookY2 + 4, r: bushR * 0.80, side: 'left', seed: 104 },
            { x: wfX + cliffU * 1.00, y: poolY + fallH * 0.05, r: bushR * 1.05, side: 'right', seed: 105 },
            { x: wfX + cliffU * 0.90, y: poolY + poolRy * 0.60, r: bushR * 0.85, side: 'right', seed: 106 },
            { x: rMid1 + bushR * 1.15, y: midBrookY1 + 2, r: bushR * 0.88, side: 'right', seed: 107 },
            { x: rMid2 + bushR * 1.30, y: midBrookY2 + 4, r: bushR * 0.80, side: 'right', seed: 108 }
        ];
        activeBushes = bushes.map((b) => ({ x: b.x, y: b.y, r: b.r, side: b.side }));
        for (let i = 0; i < bushes.length; i++) {
            const b = bushes[i];
            drawBush(ctx, b.x, b.y, b.r, season, dayFade, b.seed);
        }

        // Calm shore water lantern anchor coordinates (outside plunge turbulence)
        activeWaterLanternPts = [
            { x: rMid1 - cliffU * 0.06, y: midBrookY1 + 3 },
            { x: (lMid2 + rMid2) * 0.5, y: midBrookY2 + 2 },
            { x: wfX + cliffU * 0.52, y: poolY + poolRy * 0.55 }
        ];

        // 11. Streamside ferns framing the gorge, cliff shoulders & brook banks
        const fernScale = Math.max(0.68, Math.min(1.22, cliffU / 115));
        drawFernCluster(ctx, wfX - cliffU * 0.82, poolY + poolRy * 0.72, fernScale * 1.05, season, dayFade);
        drawFernCluster(ctx, wfX + cliffU * 0.80, poolY + poolRy * 0.74, fernScale * 1.0, season, dayFade);
        drawFernCluster(ctx, wfX - cliffU * 0.48, midBrookY1 + 2, fernScale * 0.88, season, dayFade);
        drawFernCluster(ctx, wfX + cliffU * 0.40, midBrookY1 - 4, fernScale * 0.85, season, dayFade);
        drawFernCluster(ctx, wfX - cliffU * 0.72, topY + fallH * 0.06, fernScale * 0.72, season, dayFade);
        drawFernCluster(ctx, wfX + cliffU * 0.54, topY + fallH * 0.14, fernScale * 0.70, season, dayFade);
    }

    function drawDistantFoothillTreeline(ctx, w, topY, season, dayFade, pal) {
        const rand = mulberry32(60719);
        const col = season === 'Winter'
            ? mixRgb([66, 86, 122], [174, 198, 224], dayFade)
            : mixRgb(pal.far, pal.deep, 0.46);
        ctx.fillStyle = rgbStr(col, 0.56);
        const count = Math.min(54, Math.max(22, Math.round(w / 28)));
        for (let i = 0; i < count; i++) {
            const tx = (i / count) * w + (rand() - 0.5) * 18;
            const wave = Math.sin((tx / w) * Math.PI * 3.1) * 5;
            const ty = topY + wave + 2;
            const th = 7 + rand() * 11;
            const tw = 3.2 + rand() * 3.4;
            ctx.beginPath();
            ctx.moveTo(tx, ty - th);
            ctx.lineTo(tx + tw, ty + 2);
            ctx.lineTo(tx - tw, ty + 2);
            ctx.closePath();
            ctx.fill();
        }
    }

    function drawGrassTuft(ctx, x, y, h, colDark, colLit, sway) {
        const blades = 6;
        ctx.lineCap = 'round';
        for (let b = 0; b < blades; b++) {
            const frac = (b / (blades - 1)) - 0.5;
            const bh = h * (0.58 + ((b * 5 + 2) % 5) * 0.11);
            const spread = frac * h * 0.92;
            const tipX = x + spread + sway;
            const tipY = y - bh;
            ctx.strokeStyle = b % 2 === 0 ? colDark : colLit;
            ctx.lineWidth = Math.max(0.65, h * 0.068);
            ctx.beginPath();
            ctx.moveTo(x + frac * 2.4, y + 0.5);
            ctx.quadraticCurveTo(x + spread * 0.4 + sway * 0.25, y - bh * 0.58, tipX, tipY);
            ctx.stroke();
        }
    }

    function rebuildTreeCanopyCache(trees, season, dayFade, holidayId, qualityTier = 'auto') {
        for (let idx = 0; idx < trees.length; idx++) {
            const tr = trees[idx];
            const halfW = Math.ceil(tr.crownHalfW + 8);
            const extraTop = tr.kind === 'pine' && holidayId === 'noel' && tr.isDecoratedNoel ? (tr.isHeroNoel ? 22 : 14) : 6;
            const topPad = Math.ceil(tr.h + extraTop);
            const botPad = tr.kind === 'pine' ? 8 : (tr.kind === 'dead' ? -Math.floor(tr.h * 0.30) : -Math.floor(tr.h * 0.28));
            const logicalW = halfW * 2;
            const pivotLocalY = topPad - tr.pivotOffset;
            const logicalH = Math.max(Math.ceil(pivotLocalY + 10), topPad + botPad);
            const pxW = Math.max(8, logicalW);
            const pxH = Math.max(8, logicalH);

            let slot = treeCanopyCache[idx];
            if (!slot) {
                const canvas = document.createElement('canvas');
                slot = { canvas, ctx: canvas.getContext('2d'), logicalW: 0, logicalH: 0, localCx: 0, pivotLocalY: 0 };
                treeCanopyCache[idx] = slot;
            }
            if (slot.canvas.width !== pxW || slot.canvas.height !== pxH) {
                slot.canvas.width = pxW;
                slot.canvas.height = pxH;
            }
            slot.logicalW = logicalW;
            slot.logicalH = logicalH;
            slot.localCx = halfW;
            slot.pivotLocalY = pivotLocalY;

            const cctx = slot.ctx;
            cctx.setTransform(1, 0, 0, 1, 0, 0);
            cctx.clearRect(0, 0, logicalW, logicalH);

            if (tr.kind === 'dead') {
                drawDeadHeroCanopy(cctx, halfW, topPad, tr.h, dayFade, qualityTier);
            } else if (tr.kind === 'pine') {
                drawPineCanopy(cctx, halfW, topPad, tr.h, season, dayFade, tr.s, holidayId === 'noel' && tr.isDecoratedNoel, holidayId, qualityTier, tr.isHeroNoel);
            } else {
                drawDeciduousCanopy(cctx, halfW, topPad, tr.h, season, dayFade, tr.v, tr.x, holidayId === 'tet' && tr.isDecoratedTet, holidayId, qualityTier);
            }
        }
    }

    function getTreeSwayAngle(tr, idx, t, season, motionPaused) {
        if (motionPaused) return 0;
        const speedMul = season === 'Autumn' ? 0.0018 : (season === 'Winter' ? 0.0011 : 0.0014);
        const amp = season === 'Autumn' ? 0.026 : (season === 'Winter' ? 0.010 : (season === 'Summer' ? 0.017 : 0.022));
        const heightScale = Math.min(1.15, Math.max(0.75, 95 / Math.max(40, tr.h)));
        const gust = season === 'Autumn' ? 0.007 * Math.sin(t * 0.0041 + idx * 2.3) : 0;
        return (amp * Math.sin(t * speedMul + idx * 1.37) + gust) * heightScale;
    }

    // =========================================================================
    // R3 Holiday Static Accessories (rendered on baseCvs, waterfall-safe)
    // =========================================================================
    function drawGiftBox(ctx, x, y, w, h, boxCol, ribbonCol) {
        ctx.fillStyle = 'rgba(6, 12, 22, 0.30)';
        ctx.beginPath();
        ctx.ellipse(x + 1, y + 1, w * 0.65, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = boxCol;
        ctx.fillRect(x - w * 0.5, y - h, w, h);
        ctx.fillStyle = ribbonCol;
        ctx.fillRect(x - w * 0.12, y - h, w * 0.24, h);
        ctx.fillRect(x - w * 0.5, y - h * 0.58, w, h * 0.18);

        ctx.beginPath();
        ctx.ellipse(x - w * 0.18, y - h - 1.5, w * 0.18, 2.0, -0.35, 0, Math.PI * 2);
        ctx.ellipse(x + w * 0.18, y - h - 1.5, w * 0.18, 2.0, 0.35, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawJackOLantern(ctx, x, y, r, dayFade) {
        drawGroundShadow(ctx, x, y + 1, r * 1.1, Math.max(2, r * 0.32), dayFade);
        const outer = mixRgb([124, 45, 18], [234, 88, 12], 0.38 + 0.62 * dayFade);
        const rib = mixRgb([90, 32, 14], [194, 65, 12], 0.38 + 0.62 * dayFade);
        const stem = mixRgb([26, 46, 26], [77, 124, 15], 0.35 + 0.65 * dayFade);

        // Stem
        ctx.fillStyle = rgbStr(stem);
        ctx.beginPath();
        ctx.moveTo(x - r * 0.14, y - r * 0.72);
        ctx.lineTo(x + r * 0.12, y - r * 0.72);
        ctx.lineTo(x + r * 0.22, y - r * 1.06);
        ctx.lineTo(x - r * 0.06, y - r * 1.06);
        ctx.closePath();
        ctx.fill();

        // Ribbed pumpkin body
        ctx.fillStyle = rgbStr(rib);
        ctx.beginPath();
        ctx.ellipse(x - r * 0.42, y - r * 0.38, r * 0.66, r * 0.56, 0, 0, Math.PI * 2);
        ctx.ellipse(x + r * 0.42, y - r * 0.38, r * 0.66, r * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = rgbStr(outer);
        ctx.beginPath();
        ctx.ellipse(x, y - r * 0.38, r * 0.62, r * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();

        // Carved glowing eyes & jagged grin
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(x - r * 0.42, y - r * 0.46);
        ctx.lineTo(x - r * 0.24, y - r * 0.64);
        ctx.lineTo(x - r * 0.10, y - r * 0.46);
        ctx.closePath();
        ctx.moveTo(x + r * 0.10, y - r * 0.46);
        ctx.lineTo(x + r * 0.24, y - r * 0.64);
        ctx.lineTo(x + r * 0.42, y - r * 0.46);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(x - r * 0.44, y - r * 0.26);
        ctx.lineTo(x - r * 0.24, y - r * 0.15);
        ctx.lineTo(x - r * 0.06, y - r * 0.26);
        ctx.lineTo(x + r * 0.08, y - r * 0.15);
        ctx.lineTo(x + r * 0.28, y - r * 0.26);
        ctx.lineTo(x + r * 0.44, y - r * 0.22);
        ctx.lineTo(x + r * 0.30, y - r * 0.08);
        ctx.lineTo(x - r * 0.30, y - r * 0.08);
        ctx.closePath();
        ctx.fill();
    }

    function drawGroundLanternPost(ctx, x, y, postH, bodyCol, glowCol, dayFade) {
        const wood = mixRgb([26, 20, 24], [82, 54, 38], dayFade);
        ctx.strokeStyle = rgbStr(wood);
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - postH);
        ctx.lineTo(x + 9, y - postH);
        ctx.stroke();

        const lx = x + 9;
        const ly = y - postH + 7;
        ctx.strokeStyle = 'rgba(20, 20, 26, 0.8)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx, y - postH);
        ctx.lineTo(lx, ly - 4);
        ctx.stroke();

        ctx.fillStyle = bodyCol;
        ctx.fillRect(lx - 4.5, ly - 4, 9, 10);
        ctx.fillStyle = glowCol;
        ctx.fillRect(lx - 2.6, ly - 2, 5.2, 6);
    }

    function drawStarLanternProp(ctx, x, y, r, stakeH, dayFade) {
        const stake = mixRgb([36, 28, 22], [116, 86, 52], dayFade);
        ctx.strokeStyle = rgbStr(stake);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - stakeH);
        ctx.stroke();

        const cy = y - stakeH - r * 0.55;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.88)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.3;
        drawStarShape(ctx, x, cy, r, r * 0.42, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(253, 224, 71, 0.92)';
        ctx.beginPath();
        ctx.arc(x, cy, r * 0.30, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawStaticHolidayAccessories(ctx, w, h, yOff, season, dayFade, holidayId, wfBounds, trees, qualityTier = 'auto') {
        if (!holidayId) return;
        const prof = getQualityProfile(qualityTier);
        const rightStart = Math.max(w * 0.44, wfBounds.exclRight + 22);
        const spanW = Math.max(40, w * 0.92 - rightStart);
        const heroTr = trees.find((tr) => tr.isHeroNoel || tr.isHeroHalloween) || null;

        if (holidayId === 'noel') {
            // Gift boxes around the right-side hero Christmas tree (5 in eco, 8 in auto, 11 in high)
            if (heroTr) {
                const gifts = [
                    [-26, 2, 11, 9, '#dc2626', '#fde047'],
                    [-15, 4, 9, 7, '#2563eb', '#f8fafc'],
                    [-5, 3, 12, 8, '#16a34a', '#fde047'],
                    [7, 4, 10, 8, '#9333ea', '#f8fafc'],
                    [19, 2, 11, 9, '#ea580c', '#fde047'],
                    [-34, 4, 8, 6, '#e11d48', '#f8fafc'],
                    [28, 4, 8, 6, '#0284c7', '#fde047'],
                    [-10, 7, 8, 5, '#ca8a04', '#dc2626'],
                    [13, 7, 9, 6, '#dc2626', '#f8fafc'],
                    [-22, 6, 7, 5, '#0f766e', '#fde047'],
                    [2, 8, 9, 5, '#1d4ed8', '#fde047']
                ];
                const count = prof.tier === 'eco' ? 5 : (prof.tier === 'high' ? gifts.length : 8);
                for (let g = 0; g < count; g++) {
                    const [ox, oy, gw, gh, bCol, rCol] = gifts[g];
                    const gx = Math.max(rightStart, Math.min(w - 10, heroTr.x + ox));
                    drawGiftBox(ctx, gx, heroTr.y + oy, gw, gh, bCol, rCol);
                }
            }
            // Small gift boxes under other decorated pine trees on left/right meadow
            for (let i = 0; i < trees.length; i++) {
                const tr = trees[i];
                if (tr.isDecoratedNoel && !tr.isHeroNoel) {
                    const gy = tr.y + 1;
                    drawGiftBox(ctx, tr.x - 8, gy, 8, 6, '#dc2626', '#fde047');
                    drawGiftBox(ctx, tr.x + 6, gy + 1, 7, 5, '#2563eb', '#f8fafc');
                    if (prof.tier !== 'eco') drawGiftBox(ctx, tr.x, gy + 2, 6, 4.5, '#16a34a', '#fde047');
                }
            }
        } else if (holidayId === 'halloween') {
            const pScale = Math.max(7, Math.min(13, w * 0.011));
            const heroX = heroTr ? heroTr.x : Math.min(w * 0.86, rightStart + spanW * 0.65);
            const heroY = heroTr ? heroTr.y : (h * 0.888 - yOff);
            const pumpkinSpots = [
                [heroX - 24, heroY + 2, pScale * 1.15],
                [heroX + 20, heroY + 3, pScale * 1.05],
                [Math.max(rightStart, w * 0.48), h * 0.896 - yOff, pScale * 0.96],
                [Math.min(w * 0.90, rightStart + spanW * 0.34), h * 0.908 - yOff, pScale * 0.88],
                [heroX - 42, heroY + 4, pScale * 0.82],
                [heroX + 36, heroY + 4, pScale * 0.86],
                [Math.min(w * 0.68, rightStart + spanW * 0.22), h * 0.884 - yOff, pScale * 0.78]
            ];
            const pCount = prof.tier === 'eco' ? 3 : (prof.tier === 'high' ? pumpkinSpots.length : 5);
            for (let i = 0; i < pCount; i++) {
                const [px, py, pr] = pumpkinSpots[i];
                drawJackOLantern(ctx, px, py, pr, dayFade);
            }
            // Ground wrapped candies scattered around right-side meadow & trees
            const candyCols = [['#fb923c', '#fde047'], ['#a855f7', '#f0abfc'], ['#84cc16', '#ecfccb'], ['#f43f5e', '#fecdd3']];
            const candyCount = prof.tier === 'eco' ? 3 : (prof.tier === 'high' ? 10 : 6);
            for (let c = 0; c < candyCount; c++) {
                const cx = rightStart + ((c * 0.14 + 0.06) % 0.92) * spanW;
                const cy = h * (0.902 + (c % 3) * 0.022) - yOff;
                const pair = candyCols[c % candyCols.length];
                drawWrappedCandy(ctx, cx, cy, 4.0 + (c % 2) * 0.8, pair[0], pair[1], (c % 5 - 2) * 0.25);
            }
            drawGroundLanternPost(ctx, Math.min(w * 0.88, rightStart + spanW * 0.46), h * 0.888 - yOff, Math.max(24, h * 0.042), '#27272a', '#fb923c', dayFade);
        } else if (holidayId === 'valentine') {
            const spots = [
                { x: Math.max(rightStart, w * 0.50), y: h * 0.894 - yOff, r: 10 },
                { x: Math.min(w * 0.89, rightStart + spanW * 0.42), y: h * 0.902 - yOff, r: 11 },
                { x: Math.min(w * 0.92, rightStart + spanW * 0.76), y: h * 0.886 - yOff, r: 10 },
                { x: Math.min(w * 0.94, rightStart + spanW * 0.86), y: h * 0.912 - yOff, r: 9 }
            ];
            const sCount = prof.tier === 'eco' ? 2 : (prof.tier === 'high' ? 4 : 3);
            for (let i = 0; i < sCount; i++) {
                const sp = spots[i];
                drawBush(ctx, sp.x, sp.y, sp.r, 'Spring', dayFade, 500 + i);
                const roseCols = ['#e11d48', '#fb7185', '#f43f5e'];
                for (let b = 0; b < 5; b++) {
                    const bx = sp.x + ((b - 2) * sp.r * 0.38);
                    const by = sp.y - sp.r * (0.35 + (b % 2) * 0.32);
                    ctx.fillStyle = roseCols[b % roseCols.length];
                    ctx.beginPath();
                    ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            drawGroundLanternPost(ctx, Math.max(rightStart + 14, w * 0.60), h * 0.888 - yOff, Math.max(22, h * 0.036), '#9f1239', '#fda4af', dayFade);
            drawGroundLanternPost(ctx, Math.min(w * 0.86, rightStart + spanW * 0.64), h * 0.882 - yOff, Math.max(22, h * 0.036), '#9f1239', '#fda4af', dayFade);
        } else if (holidayId === 'newyear') {
            drawGroundLanternPost(ctx, Math.max(rightStart, w * 0.56), h * 0.886 - yOff, Math.max(24, h * 0.04), '#b91c1c', '#fde047', dayFade);
            drawGroundLanternPost(ctx, Math.min(w * 0.88, rightStart + spanW * 0.66), h * 0.882 - yOff, Math.max(24, h * 0.04), '#b91c1c', '#fde047', dayFade);
        } else if (holidayId === 'tet') {
            const tufts = [
                { x: Math.max(rightStart, w * 0.49), y: h * 0.892 - yOff, mai: true },
                { x: Math.min(w * 0.86, rightStart + spanW * 0.34), y: h * 0.902 - yOff, mai: false },
                { x: Math.min(w * 0.91, rightStart + spanW * 0.68), y: h * 0.886 - yOff, mai: true },
                { x: Math.min(w * 0.94, rightStart + spanW * 0.84), y: h * 0.908 - yOff, mai: false }
            ];
            const tCount = prof.tier === 'eco' ? 2 : (prof.tier === 'high' ? 4 : 3);
            for (let i = 0; i < tCount; i++) {
                const tf = tufts[i];
                drawBush(ctx, tf.x, tf.y, 10, 'Spring', dayFade, 701 + i);
                const pCol = tf.mai ? '#fde047' : '#f9a8d4';
                const cCol = tf.mai ? '#d97706' : '#fef08a';
                drawFivePetalBlossom(ctx, tf.x - 4, tf.y - 6, 3.4, pCol, cCol);
                drawFivePetalBlossom(ctx, tf.x + 4, tf.y - 8, 3.1, pCol, cCol);
                drawFivePetalBlossom(ctx, tf.x, tf.y - 4, 2.9, pCol, cCol);
            }
            drawGroundLanternPost(ctx, Math.max(rightStart + 10, w * 0.56), h * 0.886 - yOff, Math.max(23, h * 0.038), '#dc2626', '#fde047', dayFade);
            drawGroundLanternPost(ctx, Math.min(w * 0.89, rightStart + spanW * 0.72), h * 0.884 - yOff, Math.max(23, h * 0.038), '#dc2626', '#fde047', dayFade);
        } else if (holidayId === 'midautumn') {
            const sr = Math.max(7.5, Math.min(11, w * 0.009));
            const stakeH = Math.max(18, h * 0.028);
            drawStarLanternProp(ctx, Math.max(rightStart, w * 0.52), h * 0.892 - yOff, sr, stakeH, dayFade);
            drawStarLanternProp(ctx, Math.min(w * 0.84, rightStart + spanW * 0.42), h * 0.898 - yOff, sr * 0.95, stakeH * 0.9, dayFade);
            if (prof.tier !== 'eco') {
                drawStarLanternProp(ctx, Math.min(w * 0.91, rightStart + spanW * 0.78), h * 0.884 - yOff, sr * 1.05, stakeH * 1.05, dayFade);
            }

            // Water lanterns (den hoa dang) along calm lower brook outer shore
            for (let i = 0; i < activeWaterLanternPts.length; i++) {
                const wl = activeWaterLanternPts[i];
                ctx.fillStyle = '#f43f5e';
                ctx.beginPath();
                ctx.ellipse(wl.x, wl.y, 5.2, 2.4, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fde68a';
                ctx.beginPath();
                ctx.arc(wl.x, wl.y - 1.5, 2.2, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    function drawStaticTreeConnectionCords(ctx, spans, holidayId, prof) {
        if (!holidayId || !spans.length) return;
        const wireCol = holidayId === 'halloween'
            ? 'rgba(30, 27, 46, 0.82)'
            : (holidayId === 'valentine'
                ? 'rgba(244, 114, 182, 0.68)'
                : (holidayId === 'tet' ? 'rgba(217, 119, 6, 0.74)' : 'rgba(203, 213, 225, 0.56)'));
        const itemCount = prof?.tier === 'eco' ? 3 : (prof?.tier === 'high' ? 7 : 5);

        ctx.strokeStyle = wireCol;
        ctx.lineWidth = 1.05;
        for (let sIdx = 0; sIdx < spans.length; sIdx++) {
            const sp = spans[sIdx];
            const cx = (sp.x0 + sp.x1) * 0.5;
            const cy = (sp.y0 + sp.y1) * 0.5 + sp.sag;
            ctx.beginPath();
            ctx.moveTo(sp.x0, sp.y0);
            ctx.quadraticCurveTo(cx, cy, sp.x1, sp.y1);
            ctx.stroke();

            if (holidayId === 'noel' || holidayId === 'newyear') continue;
            for (let k = 1; k <= itemCount; k++) {
                const u = k / (itemCount + 1);
                const mu = 1 - u;
                const px = mu * mu * sp.x0 + 2 * mu * u * cx + u * u * sp.x1;
                const py = mu * mu * sp.y0 + 2 * mu * u * cy + u * u * sp.y1;
                if (holidayId === 'halloween') {
                    if (k % 2 === 1) {
                        drawMiniPumpkin(ctx, px, py + 4.5, 3.0);
                    } else {
                        drawWrappedCandy(ctx, px, py + 3.2, 2.6, k % 4 === 0 ? '#a855f7' : '#fb923c', '#fde047', 0.25);
                    }
                } else if (holidayId === 'tet') {
                    if (k % 2 === 1) {
                        ctx.fillStyle = '#dc2626';
                        ctx.beginPath();
                        ctx.ellipse(px, py + 4.2, 2.4, 3.0, 0, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.fillStyle = '#fde047';
                        ctx.fillRect(px - 1.5, py + 1.2, 3.0, 0.9);
                    } else {
                        drawRedEnvelope(ctx, px, py + 4.5, 2.8, 0.08);
                    }
                } else if (holidayId === 'valentine') {
                    drawMiniHeartShape(ctx, px, py + 3.0, 2.5, k % 2 === 0 ? '#fb7185' : '#f43f5e');
                } else if (holidayId === 'midautumn') {
                    ctx.fillStyle = k % 2 === 0 ? '#ef4444' : '#fde047';
                    ctx.strokeStyle = '#fde047';
                    ctx.lineWidth = 0.8;
                    drawStarShape(ctx, px, py + 3.2, 2.9, 1.3, 5);
                    ctx.fill();
                    ctx.stroke();
                }
            }
        }
    }

    function drawTreeConnectionGarlands(ctx, spans, t, dayFade, motionPaused, holidayId, prof) {
        if (!holidayId || !spans.length) return;
        const nightFactor = Math.max(0.45, 1 - dayFade * 0.52);
        const itemCount = prof.tier === 'eco' ? 3 : (prof.tier === 'high' ? 7 : 5);
        const noelCols = ['#ef4444', '#fde047', '#38bdf8', '#22c55e', '#f8fafc'];
        const nyCols = ['#fde047', '#38bdf8', '#fb7185'];

        for (let sIdx = 0; sIdx < spans.length; sIdx++) {
            const sp = spans[sIdx];
            const cx = (sp.x0 + sp.x1) * 0.5;
            const cy = (sp.y0 + sp.y1) * 0.5 + sp.sag;

            for (let k = 1; k <= itemCount; k++) {
                const u = k / (itemCount + 1);
                const mu = 1 - u;
                const px = mu * mu * sp.x0 + 2 * mu * u * cx + u * u * sp.x1;
                const py = mu * mu * sp.y0 + 2 * mu * u * cy + u * u * sp.y1;
                const tw = motionPaused ? 0.82 : (0.52 + 0.48 * Math.sin(t * 0.0038 + k * 1.4 + sIdx * 1.9));

                if (holidayId === 'noel') {
                    if (prof.bulbGlow && warmGlowSprite && (k % prof.glowEvery === 0)) {
                        ctx.globalAlpha = tw * 0.54 * nightFactor;
                        ctx.drawImage(warmGlowSprite, px - 6, py - 4, 12, 12);
                    }
                    ctx.globalAlpha = 0.76 + 0.24 * tw;
                    ctx.fillStyle = noelCols[(k + sIdx) % noelCols.length];
                    ctx.fillRect(px - 1.7, py + 0.3, 3.4, 3.4);
                } else if (holidayId === 'halloween') {
                    if (k % 2 === 1 && prof.bulbGlow && warmGlowSprite && (k % prof.glowEvery === 0)) {
                        ctx.globalAlpha = tw * 0.48 * nightFactor;
                        ctx.drawImage(warmGlowSprite, px - 6, py - 4, 12, 12);
                    }
                } else if (holidayId === 'tet') {
                    if (k % 2 === 1 && prof.bulbGlow && warmGlowSprite && (k % prof.glowEvery === 0)) {
                        ctx.globalAlpha = 0.52 * nightFactor;
                        ctx.drawImage(warmGlowSprite, px - 6, py - 4, 12, 12);
                    }
                } else if (holidayId === 'valentine') {
                    if (prof.bulbGlow && roseGlowSprite && (k % prof.glowEvery === 0)) {
                        ctx.globalAlpha = tw * 0.50 * nightFactor;
                        ctx.drawImage(roseGlowSprite, px - 6, py - 4, 12, 12);
                    }
                } else if (holidayId === 'midautumn') {
                    if (prof.bulbGlow && warmGlowSprite && (k % prof.glowEvery === 0)) {
                        ctx.globalAlpha = tw * 0.54 * nightFactor;
                        ctx.drawImage(warmGlowSprite, px - 6, py - 4, 12, 12);
                    }
                } else {
                    if (prof.bulbGlow && coolSparkSprite && (k % prof.glowEvery === 0)) {
                        ctx.globalAlpha = tw * 0.48 * nightFactor;
                        ctx.drawImage(coolSparkSprite, px - 6, py - 4, 12, 12);
                    }
                    ctx.globalAlpha = 0.80 + 0.20 * tw;
                    ctx.fillStyle = nyCols[(k + sIdx) % nyCols.length];
                    ctx.fillRect(px - 1.7, py + 0.5, 3.4, 3.4);
                }
            }
        }
        ctx.globalAlpha = 1;
    }

    // =========================================================================
    // R3 Holiday Dynamic Effects (rendered on fxCvs, ZERO ctx.shadowBlur)
    // =========================================================================
    function drawDynamicHolidayAccessories(ctx, t, dayFade, starOp, season, motionPaused, holidayId, wfM, prof) {
        if (!holidayId) return;
        const rightStart = Math.max(vw * 0.46, wfM.wfX + wfM.cliffU * 1.12 + 22);
        const spanW = Math.max(40, vw * 0.92 - rightStart);
        const nightFactor = Math.max(0.42, 1 - dayFade * 0.55);
        const dScale = prof ? prof.dynamicScale : 1.0;

        if (holidayId === 'noel') {
            const sparkCount = prof?.tier === 'eco' ? 3 : (prof?.tier === 'high' ? 12 : 6);
            for (let i = 0; i < sparkCount; i++) {
                const p = ((t * 0.00011 + i * (1 / sparkCount)) % 1);
                const sx = (0.08 + ((i * 0.115) % 0.86)) * vw + Math.sin(t * 0.0014 + i * 2.1) * 14;
                const sy = fxH * (0.12 + p * 0.78);
                const alpha = Math.sin(p * Math.PI) * 0.78;
                if (coolSparkSprite && prof?.bulbGlow) {
                    ctx.globalAlpha = alpha;
                    ctx.drawImage(coolSparkSprite, sx - 9, sy - 9, 18, 18);
                } else {
                    ctx.fillStyle = `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
                    ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
                }
            }
            ctx.globalAlpha = 1;
        } else if (holidayId === 'halloween') {
            const glowPts = [
                [Math.max(rightStart, vw * 0.48), vh * 0.896 - fxTopY - 4],
                [Math.min(vw * 0.90, rightStart + spanW * 0.34), vh * 0.908 - fxTopY - 4],
                [Math.min(vw * 0.88, rightStart + spanW * 0.46) + 9, vh * 0.888 - fxTopY - Math.max(24, vh * 0.042) + 7]
            ];
            if (warmGlowSprite && prof?.bulbGlow) {
                for (let i = 0; i < glowPts.length; i++) {
                    const [gx, gy] = glowPts[i];
                    const flick = 0.72 + 0.28 * Math.sin(t * 0.009 + i * 2.1);
                    ctx.globalAlpha = flick * nightFactor * 0.85;
                    ctx.drawImage(warmGlowSprite, gx - 16, gy - 16, 32, 32);
                }
                ctx.globalAlpha = 1;
            }

            const batCount = prof?.tier === 'eco' ? 2 : (prof?.tier === 'high' ? 5 : 3);
            ctx.strokeStyle = `rgba(18, 16, 28, ${(0.55 + 0.35 * nightFactor).toFixed(2)})`;
            ctx.lineWidth = 1.6;
            ctx.lineCap = 'round';
            for (let b = 0; b < batCount; b++) {
                const bp = ((t * 0.00008 + b * (1 / batCount)) % 1);
                const bx = vw * (0.12 + bp * 0.78);
                const by = fxH * (0.09 + (b % 3) * 0.08) + Math.sin(t * 0.0028 + b) * 7;
                const flap = Math.sin(t * 0.012 + b * 1.9) * 3.5;
                ctx.beginPath();
                ctx.moveTo(bx - 7, by - flap);
                ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
                ctx.quadraticCurveTo(bx + 3, by - 4, bx + 7, by - flap);
                ctx.stroke();
            }

            const wispCount = prof?.tier === 'eco' ? 0 : (prof?.tier === 'high' ? 6 : 3);
            if (roseGlowSprite && wispCount > 0) {
                for (let w = 0; w < wispCount; w++) {
                    const wp = ((t * 0.00014 + w * (1 / wispCount)) % 1);
                    const wx = rightStart + spanW * ((w * 0.23) % 0.92) + Math.sin(t * 0.0018 + w) * 10;
                    const wy = fxH * (0.76 - wp * 0.26);
                    ctx.globalAlpha = Math.sin(wp * Math.PI) * 0.55 * nightFactor;
                    ctx.drawImage(roseGlowSprite, wx - 11, wy - 11, 22, 22);
                }
                ctx.globalAlpha = 1;
            }
        } else if (holidayId === 'valentine') {
            const lPts = [
                [Math.max(rightStart + 14, vw * 0.60) + 9, vh * 0.888 - fxTopY - Math.max(22, vh * 0.036) + 7],
                [Math.min(vw * 0.86, rightStart + spanW * 0.64) + 9, vh * 0.882 - fxTopY - Math.max(22, vh * 0.036) + 7]
            ];
            if (roseGlowSprite && prof?.bulbGlow) {
                for (let i = 0; i < lPts.length; i++) {
                    const [lx, ly] = lPts[i];
                    ctx.globalAlpha = (0.65 + 0.25 * Math.sin(t * 0.003 + i)) * nightFactor;
                    ctx.drawImage(roseGlowSprite, lx - 16, ly - 16, 32, 32);
                }
            }
            const heartCount = prof?.tier === 'eco' ? 3 : (prof?.tier === 'high' ? 12 : 6);
            for (let i = 0; i < heartCount; i++) {
                const hp = ((t * 0.00011 + i * (1 / heartCount)) % 1);
                const hx = rightStart * 0.92 + ((i * 0.11) % 0.95) * (vw * 0.95 - rightStart * 0.92) + Math.sin(t * 0.0014 + i) * 12;
                const hy = fxH * (0.82 - hp * 0.66);
                const alpha = Math.sin(hp * Math.PI) * 0.86;
                if (roseGlowSprite && prof?.bulbGlow) {
                    ctx.globalAlpha = alpha * 0.52;
                    ctx.drawImage(roseGlowSprite, hx - 10, hy - 10, 20, 20);
                }
                ctx.globalAlpha = alpha;
                drawMiniHeartShape(ctx, hx, hy, 3.2 + (i % 3) * 0.7, i % 2 === 0 ? '#fb7185' : '#f472b6');
            }
            ctx.globalAlpha = 1;
        } else if (holidayId === 'newyear') {
            const allBursts = [
                { cx: vw * 0.24, cy: fxH * 0.22, offset: 0.0, col: '#fde047', spr: warmGlowSprite },
                { cx: vw * 0.56, cy: fxH * 0.16, offset: 0.34, col: '#38bdf8', spr: coolSparkSprite },
                { cx: vw * 0.80, cy: fxH * 0.26, offset: 0.68, col: '#fb7185', spr: roseGlowSprite },
                { cx: vw * 0.38, cy: fxH * 0.19, offset: 0.18, col: '#a855f7', spr: roseGlowSprite }
            ];
            const bCount = prof?.tier === 'eco' ? 1 : (prof?.tier === 'high' ? 4 : 2);
            const rays = prof?.tier === 'eco' ? 8 : (prof?.tier === 'high' ? 16 : 12);
            const maxR = Math.max(22, Math.min(48, Math.min(vw, fxH) * 0.11));
            ctx.lineCap = 'round';
            for (let b = 0; b < bCount; b++) {
                const br = allBursts[b];
                const p = ((t * 0.00034 + br.offset) % 1);
                if (p < 0.26) {
                    const rp = p / 0.26;
                    const ty = fxH * 0.56 + (br.cy - fxH * 0.56) * rp;
                    ctx.strokeStyle = `rgba(253, 224, 71, ${(0.80 * nightFactor).toFixed(2)})`;
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.moveTo(br.cx, ty + 10);
                    ctx.lineTo(br.cx, ty);
                    ctx.stroke();
                } else {
                    const ep = (p - 0.26) / 0.74;
                    const rad = maxR * Math.sin(Math.min(1, ep * 1.15) * Math.PI * 0.5);
                    const fade = (1 - ep) * nightFactor;
                    if (br.spr && prof?.bulbGlow && ep < 0.45) {
                        ctx.globalAlpha = (1 - ep / 0.45) * 0.82 * nightFactor;
                        ctx.drawImage(br.spr, br.cx - 24, br.cy - 24, 48, 48);
                        ctx.globalAlpha = 1;
                    }
                    ctx.strokeStyle = br.col;
                    ctx.globalAlpha = fade;
                    ctx.lineWidth = 1.4;
                    for (let r = 0; r < rays; r++) {
                        const ang = (r * Math.PI * 2) / rays + b * 0.2;
                        const r0 = rad * 0.45;
                        const r1 = rad * (0.92 + (r % 2) * 0.14);
                        const grav = ep * ep * 8;
                        ctx.beginPath();
                        ctx.moveTo(br.cx + Math.cos(ang) * r0, br.cy + Math.sin(ang) * r0 + grav * 0.5);
                        ctx.lineTo(br.cx + Math.cos(ang) * r1, br.cy + Math.sin(ang) * r1 + grav);
                        ctx.stroke();
                    }
                    ctx.globalAlpha = 1;
                }
            }
        } else if (holidayId === 'tet') {
            const lanternCount = prof?.tier === 'eco' ? 2 : (prof?.tier === 'high' ? 6 : 4);
            for (let i = 0; i < lanternCount; i++) {
                const lp = ((t * 0.000075 + i * (1 / lanternCount)) % 1);
                const lx = vw * (0.14 + ((i * 0.115) % 0.78)) + Math.sin(t * 0.001 + i * 1.9) * 10;
                const ly = fxH * (0.48 - lp * 0.40);
                const alpha = Math.sin(lp * Math.PI) * 0.90;
                if (warmGlowSprite && prof?.bulbGlow) {
                    ctx.globalAlpha = alpha * 0.72;
                    ctx.drawImage(warmGlowSprite, lx - 14, ly - 14, 28, 28);
                }
                ctx.globalAlpha = alpha;
                ctx.fillStyle = '#ea580c';
                ctx.fillRect(lx - 3.2, ly - 4.4, 6.4, 8.2);
                ctx.fillStyle = '#fde047';
                ctx.fillRect(lx - 1.8, ly - 1.5, 3.6, 4.2);
            }
            ctx.globalAlpha = 1;
        } else if (holidayId === 'midautumn') {
            if (nightFactor > 0.45 && prof?.tier !== 'eco') {
                ctx.fillStyle = `rgba(253, 224, 71, ${(0.06 * nightFactor).toFixed(3)})`;
                ctx.fillRect(0, 0, fxW, fxH * 0.55);
            }
            const sr = Math.max(7.5, Math.min(11, vw * 0.009));
            const stakeH = Math.max(18, vh * 0.028);
            const starCoords = [
                [Math.max(rightStart, vw * 0.52), vh * 0.892 - fxTopY - stakeH - sr * 0.55],
                [Math.min(vw * 0.84, rightStart + spanW * 0.42), vh * 0.898 - fxTopY - stakeH * 0.9 - sr * 0.52],
                [Math.min(vw * 0.91, rightStart + spanW * 0.78), vh * 0.884 - fxTopY - stakeH * 1.05 - sr * 0.58]
            ];
            if (warmGlowSprite && prof?.bulbGlow) {
                for (let i = 0; i < starCoords.length; i++) {
                    const [sx, sy] = starCoords[i];
                    ctx.globalAlpha = (0.62 + 0.28 * Math.sin(t * 0.0026 + i * 1.4)) * nightFactor;
                    ctx.drawImage(warmGlowSprite, sx - 16, sy - 16, 32, 32);
                }
                for (let i = 0; i < activeWaterLanternPts.length; i++) {
                    const wl = activeWaterLanternPts[i];
                    const bobY = wl.y + Math.sin(t * 0.0024 + i * 1.8) * 1.4;
                    ctx.globalAlpha = (0.65 + 0.25 * Math.sin(t * 0.0031 + i)) * nightFactor;
                    ctx.drawImage(warmGlowSprite, wl.x - 13, bobY - 13, 26, 26);
                }
            }
            const skyCount = prof?.tier === 'eco' ? 1 : (prof?.tier === 'high' ? 4 : 2);
            for (let i = 0; i < skyCount; i++) {
                const p = ((t * 0.000065 + i * (1 / skyCount)) % 1);
                const px = vw * (0.20 + ((i * 0.14) % 0.68)) + Math.sin(t * 0.001 + i) * 9;
                const py = fxH * (0.42 - p * 0.30);
                const a = Math.sin(p * Math.PI) * 0.85;
                if (warmGlowSprite && prof?.bulbGlow) {
                    ctx.globalAlpha = a * 0.68;
                    ctx.drawImage(warmGlowSprite, px - 13, py - 13, 26, 26);
                }
                ctx.globalAlpha = a;
                ctx.fillStyle = '#fb923c';
                ctx.fillRect(px - 2.6, py - 3.6, 5.2, 6.8);
            }
            ctx.globalAlpha = 1;
        }
    }

    function drawTreeHolidayOverlay(ctx, tr, idx, t, dayFade, motionPaused, holidayId, prof) {
        const bulbGlow = Boolean(prof?.bulbGlow);
        const step = prof?.bulbStep || 1;
        const glowEvery = prof?.glowEvery || 2;

        if (holidayId === 'noel' && tr.isDecoratedNoel) {
            const bulbCols = ['#fef08a', '#fb7185', '#7dd3fc', '#fde047'];
            const bulbPts = [
                [-0.14, -0.78], [0.12, -0.76],
                [-0.20, -0.58], [0.02, -0.54], [0.18, -0.56],
                [-0.25, -0.36], [0.0, -0.33], [0.24, -0.35]
            ];
            for (let b = 0; b < bulbPts.length; b += step) {
                const [ox, oy] = bulbPts[b];
                const bx = tr.x + ox * tr.h;
                const by = tr.y + oy * tr.h;
                const tw = 0.45 + 0.55 * Math.sin(t * 0.0035 + b * 1.15 + idx);
                if (bulbGlow && warmGlowSprite && (b % glowEvery === 0)) {
                    ctx.globalAlpha = tw * 0.62;
                    ctx.drawImage(warmGlowSprite, bx - 8, by - 8, 16, 16);
                }
                ctx.globalAlpha = 0.72 + 0.28 * tw;
                ctx.fillStyle = bulbCols[b % bulbCols.length];
                ctx.beginPath();
                ctx.arc(bx, by, tr.isHeroNoel ? 2.2 : 1.7, 0, Math.PI * 2);
                ctx.fill();
            }
            const starY = tr.y - tr.h - Math.max(2.5, tr.h * 0.036);
            const pulse = 0.65 + 0.35 * Math.sin(t * 0.003 + idx);
            if (bulbGlow && warmGlowSprite) {
                const halo = tr.isHeroNoel ? 36 : 26;
                ctx.globalAlpha = pulse * 0.80;
                ctx.drawImage(warmGlowSprite, tr.x - halo * 0.5, starY - halo * 0.5, halo, halo);
            }
            ctx.globalAlpha = 1;
        } else if (holidayId === 'tet') {
            const anchors = tr.kind === 'pine' ? [[-0.16, -0.58], [0.16, -0.56]] : [[-0.23, -0.56], [0.22, -0.57], [0.02, -0.46]];
            for (let l = 0; l < anchors.length; l += step) {
                const [ox, oy] = anchors[l];
                const ax = tr.x + ox * tr.h;
                const ay = tr.y + oy * tr.h;
                const swing = motionPaused ? 0 : 0.12 * Math.sin(t * 0.0024 + l * 1.6 + idx);
                ctx.save();
                ctx.translate(ax, ay);
                ctx.rotate(swing);
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 0.9;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(0, 4);
                ctx.stroke();
                if (bulbGlow && warmGlowSprite && (l % glowEvery === 0)) {
                    ctx.globalAlpha = 0.58;
                    ctx.drawImage(warmGlowSprite, -10, -2, 20, 20);
                    ctx.globalAlpha = 1;
                }
                ctx.fillStyle = '#dc2626';
                ctx.beginPath();
                ctx.ellipse(0, 7.5, 3.4, 4.2, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fde047';
                ctx.fillRect(-2.1, 3.3, 4.2, 1.1);
                ctx.fillRect(-1.9, 11.0, 3.8, 1.1);
                ctx.restore();
            }
        } else if (holidayId === 'halloween') {
            const anchors = tr.isHeroHalloween
                ? [[-0.32, -0.68], [0.33, -0.70], [-0.20, -0.52], [0.22, -0.54]]
                : [[-0.16, -0.54], [0.16, -0.56]];
            for (let k = 0; k < anchors.length; k += step) {
                const [ox, oy] = anchors[k];
                const ax = tr.x + ox * tr.h;
                const ay = tr.y + oy * tr.h;
                const flick = 0.65 + 0.35 * Math.sin(t * 0.006 + k * 1.9 + idx);
                if (bulbGlow && warmGlowSprite && (k % glowEvery === 0)) {
                    ctx.globalAlpha = flick * 0.65;
                    ctx.drawImage(warmGlowSprite, ax - 9, ay - 9, 18, 18);
                }
                ctx.globalAlpha = 0.85 + 0.15 * flick;
                drawMiniPumpkin(ctx, ax, ay + 4, tr.isHeroHalloween ? 4.2 : 3.0);
            }
            ctx.globalAlpha = 1;
        } else if (holidayId === 'valentine') {
            const pts = [[-0.16, -0.58], [0.16, -0.56]];
            for (let k = 0; k < pts.length; k += step) {
                const [ox, oy] = pts[k];
                const bx = tr.x + ox * tr.h;
                const by = tr.y + oy * tr.h;
                const tw = 0.55 + 0.45 * Math.sin(t * 0.003 + k + idx);
                if (bulbGlow && roseGlowSprite && (k % glowEvery === 0)) {
                    ctx.globalAlpha = tw * 0.56;
                    ctx.drawImage(roseGlowSprite, bx - 8, by - 8, 16, 16);
                }
                ctx.globalAlpha = 0.88;
                drawMiniHeartShape(ctx, bx, by, 2.6, '#fb7185');
            }
            ctx.globalAlpha = 1;
        } else if (holidayId === 'midautumn' || holidayId === 'newyear') {
            const pts = [[-0.16, -0.58], [0.16, -0.56]];
            for (let k = 0; k < pts.length; k += step) {
                const [ox, oy] = pts[k];
                const bx = tr.x + ox * tr.h;
                const by = tr.y + oy * tr.h;
                const tw = 0.55 + 0.45 * Math.sin(t * 0.0034 + k + idx);
                if (bulbGlow && warmGlowSprite && (k % glowEvery === 0)) {
                    ctx.globalAlpha = tw * 0.58;
                    ctx.drawImage(warmGlowSprite, bx - 8, by - 8, 16, 16);
                }
                ctx.globalAlpha = 0.85 + 0.15 * tw;
                ctx.fillStyle = holidayId === 'midautumn' ? '#fde047' : (k % 2 === 0 ? '#38bdf8' : '#fde047');
                drawStarShape(ctx, bx, by, 2.8, 1.2, 5);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        }
    }

    function drawSeasonalTreeMotes(ctx, t, dayFade, season, motionPaused, prof) {
        if (!activeTrees.length) return;
        const effT = motionPaused ? frozenAnimT : t;
        const count = Math.min(TREE_MOTE_COUNT, prof ? prof.moteCount : 18);
        for (let i = 0; i < count; i++) {
            const m = treeMotes[i];
            const tr = activeTrees[m.treeIdx % activeTrees.length];
            if (!tr) continue;

            if (season === 'Spring') {
                const p = (effT * 0.00018 * m.speed * 5 + m.phase) % 1;
                const sx = tr.x + m.ox * tr.crownHalfW * 1.4 + p * 26 + Math.sin(effT * 0.002 + i) * 5;
                const sy = tr.y - tr.h * (0.82 - p * 0.72);
                const a = Math.sin(p * Math.PI) * 0.78;
                ctx.fillStyle = i % 2 === 0 ? `rgba(255, 208, 228, ${a.toFixed(2)})` : `rgba(255, 244, 250, ${a.toFixed(2)})`;
                ctx.beginPath();
                ctx.ellipse(sx, sy, m.size * 1.1, m.size * 0.55, effT * 0.003 + i, 0, Math.PI * 2);
                ctx.fill();
            } else if (season === 'Summer') {
                const p = (effT * 0.00014 * m.speed * 4 + m.phase) % 1;
                const sx = tr.x + m.ox * tr.crownHalfW * 1.3 + Math.sin(effT * 0.0018 + i * 1.7) * 6;
                const sy = tr.y - tr.h * (0.55 + p * 0.45);
                const a = Math.sin(p * Math.PI) * (0.30 + 0.55 * dayFade);
                ctx.fillStyle = `rgba(254, 240, 138, ${a.toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(sx, sy, m.size * 0.72, 0, Math.PI * 2);
                ctx.fill();
            } else if (season === 'Autumn') {
                const p = (effT * 0.00020 * m.speed * 5 + m.phase) % 1;
                const sx = tr.x + m.ox * tr.crownHalfW * 1.5 + Math.sin(p * Math.PI * 3 + i) * 11;
                const sy = tr.y - tr.h * (0.84 - p * 0.82);
                const a = Math.sin(p * Math.PI) * 0.84;
                const col = i % 3 === 0 ? '248,144,62' : (i % 3 === 1 ? '252,212,92' : '220,38,38');
                ctx.fillStyle = `rgba(${col}, ${a.toFixed(2)})`;
                ctx.beginPath();
                ctx.ellipse(sx, sy, m.size * 1.25, m.size * 0.62, effT * 0.004 + i, 0, Math.PI * 2);
                ctx.fill();
            } else {
                const p = (effT * 0.00016 * m.speed * 4 + m.phase) % 1;
                const sx = tr.x + m.ox * tr.crownHalfW * 1.3 + p * 12;
                const sy = tr.y - tr.h * (0.86 - p * 0.52);
                const a = Math.sin(p * Math.PI) * 0.82;
                if (i % 3 === 0) {
                    const sz = m.size * 1.15;
                    ctx.fillStyle = `rgba(224, 242, 254, ${(a * 0.86).toFixed(2)})`;
                    ctx.fillRect(sx - sz, sy - 0.6, sz * 2, 1.2);
                    ctx.fillRect(sx - 0.6, sy - sz, 1.2, sz * 2);
                } else {
                    const r = m.size * 0.72;
                    ctx.fillStyle = `rgba(240, 249, 255, ${a.toFixed(2)})`;
                    ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
                }
            }
        }
    }

    function renderStatic(season, dayFade, visualHour = 12, holidayId = null, fpsMode = 'auto') {
        if (!baseCtx || !baseW || !baseH) return;
        const hId = normalizeHolidayId(holidayId);
        const qTier = normalizeQualityTier(fpsMode);
        const prof = getQualityProfile(qTier);
        activeHolidayId = hId;
        activeQualityTier = qTier;

        const fadeStep = Math.round(dayFade * 32) / 32;
        const goldenKey = ((visualHour >= 4.8 && visualHour < 7.5) || (visualHour >= 16.8 && visualHour < 19.6)) ? 'g' : 'n';
        const key = `${baseW}x${baseH}:${dpr}:${season}:${fadeStep}:${goldenKey}:${hId || 'none'}:${qTier}`;
        if (key === lastStaticKey) {
            staticCacheHits += 1;
            return;
        }
        lastStaticKey = key;
        staticRepaints += 1;

        if (lastLitKey !== `${lightW}x${lightH}:${season}:${hId || 'none'}`) {
            buildMountainLitSprite(season, hId);
        }

        const ctx = baseCtx;
        ctx.clearRect(0, 0, baseW, baseH);

        const pal = getSeasonMeadowPalette(season, dayFade, visualHour, hId);
        const yOff = baseTopY;
        const farTopY = vh * 0.802 - yOff;
        const fieldTopY = vh * 0.826 - yOff;

        // 0. Soft atmospheric valley haze cushion blending mountain bases into the distant meadow
        const hazeCol = season === 'Winter'
            ? mixRgb([84, 108, 150], [234, 244, 255], dayFade)
            : (pal.isGolden ? mixRgb([120, 74, 82], [248, 190, 138], dayFade) : mixRgb([56, 52, 108], [198, 224, 240], dayFade));
        const hazeGrad = ctx.createLinearGradient(0, farTopY - vh * 0.055, 0, fieldTopY + vh * 0.045);
        hazeGrad.addColorStop(0, rgbStr(hazeCol, 0));
        hazeGrad.addColorStop(0.55, rgbStr(hazeCol, 0.24));
        hazeGrad.addColorStop(1, rgbStr(hazeCol, 0));
        ctx.fillStyle = hazeGrad;
        ctx.fillRect(0, farTopY - vh * 0.055, vw, vh * 0.12);

        // 0B. Distant alpine conifer treeline along the foothill ridge
        drawDistantFoothillTreeline(ctx, vw, farTopY + 3, season, dayFade, pal);

        // 1A. Plane 1 — Distant foothill meadow ridge
        const farGrad = ctx.createLinearGradient(0, farTopY - vh * 0.02, 0, vh * 0.90 - yOff);
        farGrad.addColorStop(0, rgbStr(pal.far));
        farGrad.addColorStop(1, rgbStr(pal.top));
        ctx.beginPath();
        ctx.moveTo(0, baseH);
        ctx.lineTo(0, farTopY + vh * 0.008);
        ctx.bezierCurveTo(vw * 0.18, farTopY - vh * 0.020, vw * 0.36, farTopY + vh * 0.014, vw * 0.56, farTopY - vh * 0.012);
        ctx.bezierCurveTo(vw * 0.76, farTopY - vh * 0.026, vw * 0.90, farTopY + vh * 0.010, vw, farTopY - vh * 0.008);
        ctx.lineTo(vw, baseH);
        ctx.closePath();
        ctx.fillStyle = farGrad;
        ctx.fill();

        // 1B. Plane 2 — Main sunlit undulating meadow / sculpted winter snowfield
        const fieldGrad = ctx.createLinearGradient(0, fieldTopY - vh * 0.02, 0, baseH);
        fieldGrad.addColorStop(0, rgbStr(pal.top));
        fieldGrad.addColorStop(0.46, rgbStr(pal.mid));
        fieldGrad.addColorStop(1, rgbStr(pal.deep));

        ctx.beginPath();
        ctx.moveTo(0, baseH);
        ctx.lineTo(0, fieldTopY + vh * 0.012);
        ctx.bezierCurveTo(vw * 0.22, fieldTopY - vh * 0.022, vw * 0.45, fieldTopY + vh * 0.022, vw * 0.67, fieldTopY - vh * 0.014);
        ctx.bezierCurveTo(vw * 0.83, fieldTopY - vh * 0.026, vw * 0.94, fieldTopY + vh * 0.010, vw, fieldTopY - vh * 0.008);
        ctx.lineTo(vw, baseH);
        ctx.closePath();
        ctx.fillStyle = fieldGrad;
        ctx.fill();

        // 1C. Plane 3 — Mid-foreground rolling slope
        const rollGrad = ctx.createLinearGradient(0, vh * 0.865 - yOff, 0, baseH);
        rollGrad.addColorStop(0, rgbStr(mixRgb(pal.top, pal.mid, 0.50), 0.76));
        rollGrad.addColorStop(0.55, rgbStr(pal.mid, 0.82));
        rollGrad.addColorStop(1, rgbStr(pal.deep, 0.92));
        ctx.beginPath();
        ctx.moveTo(0, baseH);
        ctx.lineTo(0, vh * 0.892 - yOff);
        ctx.bezierCurveTo(vw * 0.25, vh * 0.858 - yOff, vw * 0.52, vh * 0.914 - yOff, vw * 0.78, vh * 0.884 - yOff);
        ctx.quadraticCurveTo(vw * 0.90, vh * 0.870 - yOff, vw, vh * 0.895 - yOff);
        ctx.lineTo(vw, baseH);
        ctx.closePath();
        ctx.fillStyle = rollGrad;
        ctx.fill();

        // 1D. Plane 4 — Close foreground framing embankment
        ctx.beginPath();
        ctx.moveTo(0, baseH);
        ctx.lineTo(0, vh * 0.948 - yOff);
        ctx.quadraticCurveTo(vw * 0.30, vh * 0.922 - yOff, vw * 0.62, vh * 0.956 - yOff);
        ctx.quadraticCurveTo(vw * 0.84, vh * 0.972 - yOff, vw, vh * 0.938 - yOff);
        ctx.lineTo(vw, baseH);
        ctx.closePath();
        ctx.fillStyle = rgbStr(pal.deep, 0.52);
        ctx.fill();

        const rand = mulberry32(13052026);
        if (season === 'Winter' || hId === 'noel') {
            const driftBright = mixRgb([146, 174, 218], [255, 255, 255], dayFade);
            const driftShade = mixRgb([56, 78, 118], [182, 206, 236], dayFade);
            const driftCount = season === 'Winter' ? 7 : 5;
            for (let d = 0; d < driftCount; d++) {
                const dx = vw * (0.08 + d * 0.145);
                const dy = vh * (0.856 + (d % 3) * 0.036) - yOff;
                const rad = vw * 0.13;
                ctx.save();
                ctx.translate(dx, dy);
                ctx.scale(1, 0.17);
                const dg = ctx.createRadialGradient(0, 0, rad * 0.06, 0, 0, rad);
                dg.addColorStop(0, rgbStr(d % 2 === 0 ? driftBright : driftShade, season === 'Winter' ? 0.36 : 0.28));
                dg.addColorStop(0.55, rgbStr(d % 2 === 0 ? driftBright : driftShade, 0.12));
                dg.addColorStop(1, rgbStr(driftBright, 0));
                ctx.fillStyle = dg;
                ctx.beginPath();
                ctx.arc(0, 0, rad, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
            ctx.strokeStyle = rgbStr(driftShade, 0.24);
            ctx.lineWidth = 1.2;
            for (let r = 0; r < 6; r++) {
                const ry = fieldTopY + (0.22 + r * 0.13) * (baseH - fieldTopY);
                const rx = vw * (0.30 + (r % 3) * 0.20);
                ctx.beginPath();
                ctx.moveTo(rx - vw * 0.08, ry);
                ctx.quadraticCurveTo(rx, ry - 4, rx + vw * 0.09, ry + 1.5);
                ctx.stroke();
            }
            ctx.fillStyle = rgbStr(mixRgb([186, 214, 246], [255, 255, 255], dayFade), 0.72);
            const snowSpeckCount = Math.round(85 * prof.grassDensity);
            for (let i = 0; i < snowSpeckCount; i++) {
                const sx = rand() * vw;
                const sy = fieldTopY + rand() * (baseH - fieldTopY);
                const sz = rand() < 0.75 ? 1.5 : 2.2;
                ctx.fillRect(sx, sy, sz, sz);
            }
        } else {
            const dappleTint = hId === 'halloween'
                ? [168, 108, 178]
                : (hId === 'valentine' ? [244, 152, 184] : (hId === 'tet' || hId === 'midautumn' ? [252, 212, 122] : [188, 238, 132]));
            const dappleCol = mixRgb(pal.top, pal.isGolden ? [252, 212, 122] : dappleTint, (hId ? 0.42 : 0.36) * dayFade);
            for (let p = 0; p < 8; p++) {
                const px = vw * (0.08 + p * 0.125 + (rand() - 0.5) * 0.05);
                const py = fieldTopY + (0.14 + (p % 3) * 0.22) * (baseH - fieldTopY);
                const rad = vw * (0.085 + rand() * 0.06);
                ctx.save();
                ctx.translate(px, py);
                ctx.scale(1, 0.21);
                const pg = ctx.createRadialGradient(0, 0, rad * 0.06, 0, 0, rad);
                pg.addColorStop(0, rgbStr(dappleCol, 0.26));
                pg.addColorStop(0.58, rgbStr(dappleCol, 0.09));
                pg.addColorStop(1, rgbStr(dappleCol, 0));
                ctx.fillStyle = pg;
                ctx.beginPath();
                ctx.arc(0, 0, rad, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            const tuftCount = Math.round(Math.min(220, Math.max(80, Math.round(vw / 6.5))) * prof.grassDensity);
            const colDark = rgbStr(mixRgb(pal.deep, pal.mid, 0.56), 0.44);
            const colLit = rgbStr(mixRgb(pal.mid, pal.top, 0.90), 0.56);
            for (let i = 0; i < tuftCount; i++) {
                const depth = Math.pow(rand(), 0.85);
                const gx = rand() * vw;
                const gy = fieldTopY + 4 + depth * (baseH - fieldTopY - 4);
                const gh = (3.4 + depth * 8.6) * (0.76 + rand() * 0.42);
                const sway = (rand() - 0.32) * 4.4;
                drawGrassTuft(ctx, gx, gy, gh, colDark, colLit, sway);
            }

            let speckCols = season === 'Autumn'
                ? [[253, 224, 71], [251, 146, 60], [254, 243, 199]]
                : [[255, 255, 255], [254, 240, 138], [249, 168, 212], [196, 181, 253]];
            if (hId === 'halloween') speckCols = [[249, 115, 22], [192, 132, 252], [251, 146, 60]];
            else if (hId === 'tet') speckCols = [[253, 224, 71], [249, 168, 212], [239, 68, 68]];
            else if (hId === 'valentine') speckCols = [[251, 113, 133], [244, 114, 182], [255, 228, 230]];
            else if (hId === 'midautumn') speckCols = [[253, 224, 71], [251, 146, 60], [254, 243, 199]];
            else if (hId === 'newyear') speckCols = [[253, 224, 71], [56, 189, 248], [251, 113, 133], [248, 250, 252]];

            const speckCount = Math.round(Math.min(72, Math.max(28, Math.round(vw / 20))) * prof.flowerDensity);
            for (let i = 0; i < speckCount; i++) {
                const sx = rand() * vw;
                const sy = fieldTopY + 6 + rand() * (baseH - fieldTopY) * 0.46;
                const sc = mixRgb([54, 68, 92], speckCols[i % speckCols.length], 0.26 + 0.74 * dayFade);
                ctx.fillStyle = rgbStr(sc, 0.56 + rand() * 0.28);
                ctx.beginPath();
                ctx.arc(sx, sy, 0.9 + rand() * 1.15, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 2. Waterfall gorge, plunge pool, winding brook & 8 balanced streamside bushes
        drawStaticWaterfallGorge(ctx, vw, vh, season, dayFade, visualHour);

        // 3. Waterfall-safe multi-depth alpine pines, deciduous trees & holiday hero tree (static trunks on baseCvs; canopies offscreen-cached for fxCvs)
        const wfBounds = getWaterfallExclusionBounds(vw, vh, yOff);
        lastWaterfallBounds = wfBounds;
        const wfM = getWaterfallMetrics(vw, vh, yOff);
        const wfX = wfM.wfX;
        const cU = wfM.cliffU;

        const placedTrees = buildTreeLayout(vw, vh, yOff, wfBounds, hId);

        // Mark decorated trees for Noel / Tet so canopies & sway-synced overlays match
        let noelMarked = 0;
        for (let i = placedTrees.length - 1; i >= 0; i--) {
            const tr = placedTrees[i];
            if (tr.isHeroNoel) {
                tr.isDecoratedNoel = true;
            } else if (tr.kind === 'pine' && tr.x > wfBounds.exclRight + 14 && noelMarked < 3) {
                tr.isDecoratedNoel = true;
                noelMarked += 1;
            }
            if (tr.kind === 'decid' && tr.x > wfBounds.exclRight + 14) {
                tr.isDecoratedTet = true;
            }
        }

        activeTrees = placedTrees;
        activeHeroTree = placedTrees.find((tr) => tr.isHeroNoel || tr.isHeroHalloween) || null;
        activeTreeSpans = buildTreeConnectionSpans(placedTrees, wfBounds, vw);

        for (let i = 0; i < activeTrees.length; i++) {
            const tr = activeTrees[i];
            if (tr.kind === 'dead') drawDeadHeroTrunk(ctx, tr.x, tr.y, tr.h, dayFade);
            else if (tr.kind === 'pine') drawPineTrunk(ctx, tr.x, tr.y, tr.h, dayFade);
            else drawDeciduousTrunk(ctx, tr.x, tr.y, tr.h, dayFade);
        }

        if (prof.staticCanopies) {
            for (let i = 0; i < activeTrees.length; i++) {
                const tr = activeTrees[i];
                if (tr.kind === 'dead') drawDeadHeroCanopy(ctx, tr.x, tr.y, tr.h, dayFade, qTier);
                else if (tr.kind === 'pine') drawPineCanopy(ctx, tr.x, tr.y, tr.h, season, dayFade, tr.s, hId === 'noel' && tr.isDecoratedNoel, hId, qTier, tr.isHeroNoel);
                else drawDeciduousCanopy(ctx, tr.x, tr.y, tr.h, season, dayFade, tr.v, tr.x, hId === 'tet' && tr.isDecoratedTet, hId, qTier);
                if (hId) drawTreeHolidayOverlay(ctx, tr, i, 0, dayFade, true, hId, prof);
            }
        } else {
            rebuildTreeCanopyCache(activeTrees, season, dayFade, hId, qTier);
        }
        lastCanopySeason = season;
        lastCanopyDayFade = dayFade;
        lastCanopyHolidayId = hId;
        lastCanopyQualityTier = qTier;
        lastFxRenderTs = 0;

        // Bind pre-allocated seasonal motes deterministically to active trees
        if (activeTrees.length > 0) {
            const decidIndices = [];
            for (let i = 0; i < activeTrees.length; i++) {
                if (activeTrees[i].kind === 'decid') decidIndices.push(i);
            }
            for (let i = 0; i < TREE_MOTE_COUNT; i++) {
                if ((season === 'Autumn' || season === 'Spring') && decidIndices.length > 0) {
                    treeMotes[i].treeIdx = decidIndices[i % decidIndices.length];
                } else {
                    treeMotes[i].treeIdx = i % activeTrees.length;
                }
            }
        }

        // 4. Organic Multi-Species Botanical Wildflower Drifts (scaled by qualityTier)
        const flowerSpecs = [];
        const flowerCount = Math.round(Math.min(84, Math.max(30, Math.round(vw / 17.5))) * prof.flowerDensity);
        const driftCenters = [
            { x: 0.08, y: 0.916, rx: 0.055, sp: 4 },
            { x: 0.34, y: 0.912, rx: 0.068, sp: 0 },
            { x: 0.42, y: 0.946, rx: 0.082, sp: 1 },
            { x: 0.54, y: 0.952, rx: 0.125, sp: 2 },
            { x: 0.66, y: 0.930, rx: 0.095, sp: 3 },
            { x: 0.76, y: 0.906, rx: 0.085, sp: 0 },
            { x: 0.87, y: 0.928, rx: 0.082, sp: 2 },
            { x: 0.94, y: 0.948, rx: 0.048, sp: 1 }
        ];

        for (let i = 0; i < flowerCount; i++) {
            const drift = driftCenters[i % driftCenters.length];
            const jitterX = (rand() - 0.5) * 2 * drift.rx;
            const fx = Math.max(vw * 0.015, Math.min(vw * 0.985, (drift.x + jitterX) * vw));
            const fyRatio = Math.min(0.986, Math.max(0.854, drift.y + (rand() - 0.5) * 0.080));
            const fy = vh * fyRatio - yOff;
            if (Math.abs(fx - wfX) < cU * 0.76 && fy < wfM.poolY + Math.max(18, wfM.fallH * 0.24)) continue;
            const depthScale = 0.70 + ((fyRatio - 0.854) / 0.132) * 0.76;
            const species = rand() < 0.54 ? drift.sp : ((i + Math.floor(rand() * 5)) % 5);
            flowerSpecs.push({ fx, fy, sc: depthScale * (0.86 + rand() * 0.36), species, idx: i });
        }
        flowerSpecs.sort((a, b) => a.fy - b.fy);
        const effFlowerSeason = hId === 'noel' ? 'Winter' : (hId === 'halloween' || hId === 'midautumn' ? 'Autumn' : (hId === 'valentine' || hId === 'tet' ? 'Spring' : season));
        for (const fl of flowerSpecs) {
            drawBotanicalFlower(ctx, fl.fx, fl.fy, fl.sc, effFlowerSeason, dayFade, fl.species, fl.idx);
        }

        if (season !== 'Winter') {
            const fgColDark = rgbStr(mixRgb(pal.deep, pal.mid, 0.45), 0.52);
            const fgColLit = rgbStr(mixRgb(pal.mid, pal.top, 0.85), 0.58);
            const fgCount = Math.round(Math.min(68, Math.max(24, Math.round(vw / 22))) * prof.grassDensity);
            for (let i = 0; i < fgCount; i++) {
                const gx = rand() * vw;
                const gy = vh * (0.935 + rand() * 0.062) - yOff;
                if (Math.abs(gx - (wfX - cU * 0.35)) < cU * 0.42) continue;
                drawGrassTuft(ctx, gx, gy, 7.5 + rand() * 6.5, fgColDark, fgColLit, (rand() - 0.35) * 4.8);
            }
        }

        // 5. Static Holiday Scene Accessories & Continuous Connecting Garlands
        drawStaticHolidayAccessories(ctx, vw, vh, yOff, season, dayFade, hId, wfBounds, activeTrees, qTier);
        if (hId && activeTreeSpans.length > 0) {
            drawStaticTreeConnectionCords(ctx, activeTreeSpans, hId, prof);
        }
    }

    let lastFxPainted = false;

    function renderDynamic(t, dt, dayFade, starOp, season, fireflies, showFireflies, motionPaused, holidayId = undefined, fpsMode = undefined) {
        if (!fxCtx || !fxW || !fxH) return;

        const hId = holidayId === undefined ? activeHolidayId : normalizeHolidayId(holidayId);
        const qTier = fpsMode === undefined ? activeQualityTier : normalizeQualityTier(fpsMode);
        const prof = getQualityProfile(qTier);
        if (holidayId !== undefined) activeHolidayId = hId;
        if (fpsMode !== undefined) activeQualityTier = qTier;
        if (activeTrees.length > 0 && (hId !== lastCanopyHolidayId || qTier !== lastCanopyQualityTier)) {
            lastStaticKey = '';
            if (!prof.staticCanopies) {
                rebuildTreeCanopyCache(
                    activeTrees,
                    season || lastCanopySeason,
                    typeof dayFade === 'number' ? dayFade : lastCanopyDayFade,
                    hId,
                    qTier
                );
            }
            lastCanopyHolidayId = hId;
            lastCanopyQualityTier = qTier;
            lastFxRenderTs = 0;
        }
        if (!motionPaused) frozenAnimT = t;
        const effT = motionPaused ? frozenAnimT : t;

        const callGapMs = (lastFxCallTs > 0 && t > lastFxCallTs) ? (t - lastFxCallTs) : 0;
        if (dt > 0) lastFxCallTs = t;
        if (dt > 1.85 || callGapMs > 34) {
            fxSlowCooldown = 45;
        } else if (fxSlowCooldown > 0) {
            fxSlowCooldown -= 1;
        }

        const stateChanged =
            lastFxRenderTs === 0 ||
            t < lastFxRenderTs ||
            dt === 0 ||
            season !== lastFxSeason ||
            hId !== lastFxHolidayId ||
            qTier !== lastFxQualityTier ||
            Boolean(motionPaused) !== lastFxMotionPaused ||
            Math.abs(dayFade - lastFxDayFade) > 0.03;

        const fxElapsed = t - lastFxRenderTs;
        const shouldSkipEco = prof.fxMinIntervalMs > 0 && !motionPaused && fxElapsed < prof.fxMinIntervalMs;
        const shouldSkipSlow = fxSlowCooldown > 0 && !motionPaused && (fxElapsed < 44 || (lastFxPainted && fxElapsed < 56));
        const shouldPaintFx = stateChanged || (!motionPaused && !shouldSkipEco && !shouldSkipSlow);

        if (shouldPaintFx) {
            const fxStartMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;

            // 1. Animated Left-Side Multi-Tiered Waterfall, Spray Mist, Plunge Ripples & Brook Glints
            fxCtx.clearRect(0, 0, fxW, fxH);

            const m = getWaterfallMetrics(vw, vh, fxTopY);
            const { wfX, topY, midLedgeY, lowLedgeY, poolY, fallH, cliffU, streamW } = m;
            const phase = motionPaused ? 0.35 : ((effT * 0.00042) % 1);
            const slowPhase = motionPaused ? 0.42 : ((effT * 0.00024) % 1);
            const brookPhase = motionPaused ? 0.28 : ((effT * 0.00028) % 1);

            const waterDeep = season === 'Winter'
                ? mixRgb([46, 102, 162], [116, 204, 242], dayFade)
                : mixRgb([36, 88, 144], [92, 188, 226], dayFade);
            const waterMid = season === 'Winter'
                ? mixRgb([96, 154, 210], [186, 234, 255], dayFade)
                : mixRgb([76, 138, 194], [156, 224, 248], dayFade);
            const foamCol = mixRgb([166, 210, 246], [248, 253, 255], dayFade);

            fxCtx.beginPath();
            fxCtx.moveTo(wfX - streamW * 0.46, topY);
            fxCtx.lineTo(wfX + streamW * 0.34, topY);
            fxCtx.quadraticCurveTo(wfX + streamW * 0.46, midLedgeY, wfX + streamW * 0.56, poolY);
            fxCtx.lineTo(wfX - streamW * 0.60, poolY);
            fxCtx.quadraticCurveTo(wfX - streamW * 0.52, midLedgeY, wfX - streamW * 0.46, topY);
            fxCtx.closePath();
            fxCtx.fillStyle = rgbStr(waterDeep, 0.54);
            fxCtx.fill();

            fxCtx.beginPath();
            fxCtx.moveTo(wfX - streamW * 0.28, topY);
            fxCtx.lineTo(wfX + streamW * 0.16, topY);
            fxCtx.quadraticCurveTo(wfX + streamW * 0.24, midLedgeY, wfX + streamW * 0.30, poolY);
            fxCtx.lineTo(wfX - streamW * 0.34, poolY);
            fxCtx.closePath();
            fxCtx.fillStyle = rgbStr(waterMid, 0.42);
            fxCtx.fill();

            fxCtx.beginPath();
            fxCtx.moveTo(wfX + streamW * 0.28, topY + fallH * 0.04);
            fxCtx.lineTo(wfX + streamW * 0.52, topY + fallH * 0.06);
            fxCtx.quadraticCurveTo(wfX + streamW * 0.82, midLedgeY + 4, wfX + streamW * 0.96, poolY);
            fxCtx.lineTo(wfX + streamW * 0.64, poolY);
            fxCtx.quadraticCurveTo(wfX + streamW * 0.54, midLedgeY + 2, wfX + streamW * 0.28, topY + fallH * 0.04);
            fxCtx.closePath();
            fxCtx.fillStyle = rgbStr(waterMid, 0.36);
            fxCtx.fill();

            fxCtx.lineCap = 'round';
            const strandCount = 4;
            for (let s = 0; s < strandCount; s++) {
                const u = s / (strandCount - 1);
                const sxTop = wfX - streamW * 0.36 + u * streamW * 0.72;
                const sxBot = wfX - streamW * 0.48 + u * streamW * 0.96;
                fxCtx.lineWidth = s % 2 === 0 ? 1.45 : 1.0;
                for (let seg = 0; seg < 2; seg++) {
                    const rawP = (phase + seg * 0.5 + s * 0.23) % 1;
                    const p0 = rawP * (0.55 + 0.45 * rawP);
                    const p1 = Math.min(1, p0 + 0.14 + 0.08 * rawP);
                    const x0 = sxTop + (sxBot - sxTop) * p0;
                    const y0 = topY + p0 * fallH;
                    const x1 = sxTop + (sxBot - sxTop) * p1;
                    const y1 = topY + p1 * fallH;
                    fxCtx.strokeStyle = rgbStr(foamCol, 0.54 * Math.sin(rawP * Math.PI));
                    fxCtx.beginPath();
                    fxCtx.moveTo(x0, y0);
                    fxCtx.lineTo(x1, y1);
                    fxCtx.stroke();
                }
            }

            fxCtx.lineWidth = 0.95;
            for (let seg = 0; seg < 2; seg++) {
                const rawP = (phase + seg * 0.5 + 0.31) % 1;
                const p0 = rawP * (0.58 + 0.42 * rawP);
                const p1 = Math.min(1, p0 + 0.16);
                const x0 = wfX + streamW * (0.42 + p0 * 0.40);
                const y0 = topY + fallH * 0.05 + p0 * fallH * 0.95;
                const x1 = wfX + streamW * (0.42 + p1 * 0.40);
                const y1 = topY + fallH * 0.05 + p1 * fallH * 0.95;
                fxCtx.strokeStyle = rgbStr(foamCol, 0.42 * Math.sin(rawP * Math.PI));
                fxCtx.beginPath();
                fxCtx.moveTo(x0, y0);
                fxCtx.lineTo(x1, y1);
                fxCtx.stroke();
            }

            if (foamSprite) {
                const pulseA = 0.93 + 0.07 * Math.sin(effT * 0.0022);
                const pulseB = 0.93 + 0.07 * Math.cos(effT * 0.0018 + 1.4);
                fxCtx.globalAlpha = 0.46 * pulseA;
                fxCtx.drawImage(foamSprite, wfX - streamW * 0.68, topY - 6, streamW * 1.32, 13);

                fxCtx.globalAlpha = 0.50 * pulseB;
                fxCtx.drawImage(foamSprite, wfX - streamW * 0.72, midLedgeY - 8, streamW * 1.42, 16);

                fxCtx.globalAlpha = 0.42 * pulseA;
                fxCtx.drawImage(foamSprite, wfX - streamW * 0.18, lowLedgeY - 7, streamW * 1.24, 15);

                fxCtx.globalAlpha = 0.58 * pulseB;
                fxCtx.drawImage(foamSprite, wfX - streamW * 1.15, poolY - 9, streamW * 2.35, 22);
                fxCtx.globalAlpha = 1;
            }

            if (mistSprite) {
                for (let mIdx = 0; mIdx < 3; mIdx++) {
                    const mp = (slowPhase + mIdx * 0.333) % 1;
                    const mx = wfX + Math.sin(effT * 0.00045 + mIdx * 2.1) * streamW * 0.72;
                    const my = poolY + 2 - mp * fallH * 0.24;
                    const mSize = streamW * (1.6 + mp * 1.45);
                    fxCtx.globalAlpha = (1 - mp) * Math.sin(mp * Math.PI) * (0.24 + 0.20 * dayFade);
                    fxCtx.drawImage(mistSprite, mx - mSize * 0.5, my - mSize * 0.5, mSize, mSize);
                }
                fxCtx.globalAlpha = 1;
            }

            for (let r = 0; r < 2; r++) {
                const rp = (slowPhase + r * 0.5) % 1;
                fxCtx.strokeStyle = rgbStr(foamCol, Math.min(1, rp * 5) * (1 - rp) * 0.38);
                fxCtx.lineWidth = 1.05 - rp * 0.35;
                fxCtx.beginPath();
                fxCtx.ellipse(wfX, poolY + Math.max(5, fallH * 0.06), streamW * (0.65 + rp * 1.95), 2.5 + rp * 6.2, 0, 0, Math.PI * 2);
                fxCtx.stroke();
            }

            fxCtx.lineWidth = 1.1;
            for (let k = 0; k < 3; k++) {
                const kp = (brookPhase + k * 0.333) % 1;
                const kx = wfX - cliffU * (0.04 + kp * 0.42) + Math.sin(kp * Math.PI * 2 + k) * 3.5;
                const ky = poolY + Math.max(12, fallH * 0.12) + kp * Math.max(16, fxH - poolY - Math.max(14, fallH * 0.14));
                fxCtx.strokeStyle = rgbStr(foamCol, Math.sin(kp * Math.PI) * 0.42);
                fxCtx.beginPath();
                fxCtx.moveTo(kx, ky);
                fxCtx.quadraticCurveTo(kx - 5, ky + 2.5, kx - 10, ky + 5.5);
                fxCtx.stroke();
            }

            // 2. Animated 4-Season Tree Canopies (reused 1x offscreen cache blits on auto/ultra; baked into baseCvs on eco)
            if (!prof.staticCanopies) {
                for (let idx = 0; idx < activeTrees.length; idx++) {
                    const tr = activeTrees[idx];
                    const slot = treeCanopyCache[idx];
                    if (!slot) continue;

                    const swayAngle = getTreeSwayAngle(tr, idx, effT, season, motionPaused);
                    const pivotY = tr.y - tr.pivotOffset;

                    fxCtx.save();
                    fxCtx.translate(tr.x, pivotY);
                    if (swayAngle !== 0) fxCtx.rotate(swayAngle);
                    if (season === 'Summer' && !motionPaused) {
                        fxCtx.scale(1 + 0.012 * Math.sin(effT * 0.0021 + idx * 1.7), 1);
                    }
                    fxCtx.drawImage(slot.canvas, -slot.localCx, -slot.pivotLocalY);
                    if (hId) {
                        fxCtx.translate(-tr.x, -pivotY);
                        drawTreeHolidayOverlay(fxCtx, tr, idx, effT, dayFade, motionPaused, hId, prof);
                    }
                    fxCtx.restore();
                }
            }

            // 2B. Lightweight Twinkling Holiday Lights along Static Connecting Garlands
            if (hId && activeTreeSpans.length > 0) {
                drawTreeConnectionGarlands(fxCtx, activeTreeSpans, effT, dayFade, motionPaused, hId, prof);
            }

            // 3. Seasonal Tree Motes (Spring petals, Summer pollen, Autumn falling leaves, Winter frost glints)
            drawSeasonalTreeMotes(fxCtx, effT, dayFade, season, motionPaused, prof);

            // 4. Dynamic Holiday Scene Accessories (fireworks, sky lanterns, bats, hearts, water lanterns, snow glints)
            if (hId) {
                drawDynamicHolidayAccessories(fxCtx, effT, dayFade, starOp, season, motionPaused, hId, m, prof);
            }

            if (fxStartMs > 0 && (performance.now() - fxStartMs) > 11) {
                fxSlowCooldown = 45;
            }
            lastFxRenderTs = t;
            lastFxSeason = season;
            lastFxHolidayId = hId;
            lastFxQualityTier = qTier;
            lastFxMotionPaused = Boolean(motionPaused);
            lastFxDayFade = dayFade;
            lastFxPainted = true;
        } else {
            lastFxPainted = false;
        }

        // 5. Nighttime Firefly Motion-Driven Background Illumination (#mountainLightCanvas 0.35x cropped band)
        if (!lightCtx || !lightW || !lightH) return;
        const activeNightSpot = prof.lightEnabled && starOp > 0.22 && showFireflies && Array.isArray(fireflies) && fireflies.length > 0;
        if (!activeNightSpot) {
            if (lastLightWasActive) {
                lightCtx.clearRect(0, 0, lightW, lightH);
                lastLightWasActive = false;
            }
            return;
        }

        const lightInterval = fxSlowCooldown > 0 ? Math.max(85, prof.lightIntervalMs) : prof.lightIntervalMs;
        if (lastLightWasActive && !motionPaused && ((shouldPaintFx && !stateChanged) || (t - lastLightRenderTs) < lightInterval)) {
            return;
        }
        lastLightRenderTs = t;
        lastLightWasActive = true;

        lightCtx.imageSmoothingEnabled = true;
        lightCtx.globalCompositeOperation = 'source-over';
        lightCtx.clearRect(0, 0, lightW, lightH);

        if (fireflySpotSprite && mountainLitSprite) {
            const nightBoost = Math.min(1, (starOp - 0.18) / 0.6);
            const maxSpots = Math.min(fireflies.length, fxSlowCooldown > 0 ? Math.min(10, prof.lightMaxSpots) : prof.lightMaxSpots);
            for (let i = 0; i < maxSpots; i++) {
                const p = fireflies[i];
                if (p.y < lightTopY - 64) continue;
                const gl = typeof p.gl === 'number' ? p.gl : 0.75;
                const radius = (62 + p.r * 22) * lightScale;
                lightCtx.globalAlpha = Math.min(0.95, gl * nightBoost * 0.90);
                lightCtx.drawImage(
                    fireflySpotSprite,
                    p.x * lightScale - radius,
                    (p.y - lightTopY) * lightScale - radius,
                    radius * 2,
                    radius * 2
                );
            }
            lightCtx.globalAlpha = 1;
            lightCtx.globalCompositeOperation = 'source-in';
            lightCtx.drawImage(mountainLitSprite, 0, 0);
            lightCtx.globalCompositeOperation = 'source-over';
        }
    }

    function resize() {
        if (!baseCvs) return;
        dpr = getDpr();
        vw = window.innerWidth || 1440;
        vh = window.innerHeight || 900;

        const baseRect = baseCvs.getBoundingClientRect();
        baseW = Math.max(1, Math.round(baseRect.width || vw));
        baseH = Math.max(1, Math.round(baseRect.height || Math.round(vh * 0.46)));
        baseTopY = vh - baseH;
        baseCvs.width = Math.max(1, Math.round(baseW * dpr));
        baseCvs.height = Math.max(1, Math.round(baseH * dpr));
        baseCtx.setTransform(baseCvs.width / baseW, 0, 0, baseCvs.height / baseH, 0, 0);

        const fxRect = fxCvs.getBoundingClientRect();
        fxW = Math.max(1, Math.round(fxRect.width || vw));
        fxH = Math.max(1, Math.round(fxRect.height || baseH));
        fxTopY = vh - fxH;
        fxCvs.width = Math.max(1, Math.round(fxW * dpr));
        fxCvs.height = Math.max(1, Math.round(fxH * dpr));
        fxCtx.setTransform(fxCvs.width / fxW, 0, 0, fxCvs.height / fxH, 0, 0);

        lightTopY = Math.floor(vh * 0.46);
        const lightBandH = Math.max(80, vh - lightTopY);
        lightW = Math.max(140, Math.floor(vw * lightScale));
        lightH = Math.max(60, Math.floor(lightBandH * lightScale));
        lightCvs.width = lightW;
        lightCvs.height = lightH;

        lastStaticKey = '';
        lastLitKey = '';
        lastFxRenderTs = 0;
    }

    function init() {
        baseCvs = document.getElementById('landscapeBaseCanvas');
        lightCvs = document.getElementById('mountainLightCanvas');
        fxCvs = document.getElementById('landscapeFxCanvas');
        if (!baseCvs || !lightCvs || !fxCvs) return;

        baseCtx = baseCvs.getContext('2d');
        lightCtx = lightCvs.getContext('2d');
        fxCtx = fxCvs.getContext('2d');

        if (!mistSprite) buildMistSprite();
        if (!foamSprite) buildFoamSprite();
        if (!fireflySpotSprite) buildFireflySpotSprite();
        buildHolidaySprites();
        resize();
    }

    window.DayNightLandscape = {
        init,
        resize,
        renderStatic,
        renderDynamic,
        getTelemetry: () => ({
            ready: Boolean(baseCvs && lightCvs && fxCvs),
            vw,
            vh,
            lightW,
            lightH,
            staticKey: lastStaticKey,
            staticRepaints,
            staticCacheHits,
            baseCanvas: { w: baseW, h: baseH, width: baseW, height: baseH },
            fxCanvas: { w: fxW, h: fxH, width: fxW, height: fxH },
            mountainLight: { w: lightW, h: lightH, width: lightW, height: lightH, active: lastLightWasActive },
            nightSpotlightActive: lastLightWasActive,
            flowerSpeciesCount: 5,
            waterfallTiers: 3,
            smoothLighting: true,
            waterfallBounds: lastWaterfallBounds ? { ...lastWaterfallBounds } : null,
            trees: activeTrees.map((t) => ({
                kind: t.kind,
                x: t.x,
                y: t.y,
                h: t.h,
                crownHalfW: t.crownHalfW,
                leftEdge: t.leftEdge,
                rightEdge: t.rightEdge,
                overlapsWaterfall: t.overlapsWaterfall
            })),
            bushes: activeBushes.map((b) => ({ x: b.x, y: b.y, r: b.r, side: b.side })),
            activeHoliday: activeHolidayId || null,
            qualityTier: activeQualityTier,
            moteBudget: QUALITY_PROFILES[activeQualityTier].moteCount,
            treeConnections: activeTreeSpans.length,
            heroTree: activeHeroTree ? {
                holiday: activeHolidayId,
                kind: activeHeroTree.kind,
                x: activeHeroTree.x,
                y: activeHeroTree.y,
                h: activeHeroTree.h,
                leftEdge: activeHeroTree.leftEdge,
                rightEdge: activeHeroTree.rightEdge,
                overlapsWaterfall: activeHeroTree.overlapsWaterfall
            } : null
        })
    };
})();
