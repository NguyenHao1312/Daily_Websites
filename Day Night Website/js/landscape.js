/* ============================================================================
   Day & Night Cycle — Realistic Multi-Seasonal Landscape, Waterfall Gorge,
   Botanical Meadow, Multi-Species Wildflowers & Nighttime Firefly Spotlight
   Engine (60-120FPS Offscreen Cached, Zero-Alloc Per-Frame)
   ============================================================================ */
(() => {
    'use strict';

    let baseCvs = null, baseCtx = null;
    let lightCvs = null, lightCtx = null;
    let fxCvs = null, fxCtx = null;

    let vw = 0, vh = 0, dpr = 1;
    let baseW = 0, baseH = 0, baseTopY = 0;
    let fxW = 0, fxH = 0, fxTopY = 0;
    let lightW = 0, lightH = 0, lightTopY = 0, lightScale = 0.5;

    let mistSprite = null;
    let foamSprite = null;
    let fireflySpotSprite = null;
    let mountainLitSprite = null;

    let lastStaticKey = '';
    let lastLitKey = '';
    let lastLightWasActive = false;
    let lastLightRenderTs = 0;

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
        sc.width = 128;
        sc.height = 128;
        const gctx = sc.getContext('2d');
        const g = gctx.createRadialGradient(64, 64, 1, 64, 64, 62);
        g.addColorStop(0, 'rgba(255, 255, 255, 1)');
        g.addColorStop(0.18, 'rgba(255, 255, 255, 0.78)');
        g.addColorStop(0.42, 'rgba(255, 255, 255, 0.42)');
        g.addColorStop(0.70, 'rgba(255, 255, 255, 0.14)');
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        gctx.fillStyle = g;
        gctx.fillRect(0, 0, 128, 128);
        fireflySpotSprite = sc;
    }

    // Pre-baked 0.5x smooth depth-attenuated illuminated alpine terrain & meadow (y = 46%..100%)
    function buildMountainLitSprite(season) {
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

        // Paint each mountain range back-to-front with smooth depth-attenuated warm lantern glow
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
            if (season === 'Winter') {
                lg.addColorStop(0, `rgba(218, 240, 255, ${(0.58 * depthBoost).toFixed(3)})`);
                lg.addColorStop(0.42, `rgba(176, 218, 252, ${(0.44 * depthBoost).toFixed(3)})`);
                lg.addColorStop(1, `rgba(148, 198, 242, ${(0.28 * depthBoost).toFixed(3)})`);
            } else if (season === 'Autumn') {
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

            // Soft ridge slope highlight band & illuminated crest contour
            const slopeGrad = ctx.createLinearGradient(0, topY, lightW * 0.25, topY + layerH * 0.55);
            slopeGrad.addColorStop(0, season === 'Winter'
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
            ctx.strokeStyle = season === 'Winter'
                ? `rgba(232, 246, 255, ${(0.36 + lIdx * 0.11).toFixed(2)})`
                : `rgba(244, 250, 182, ${(0.32 + lIdx * 0.11).toFixed(2)})`;
            ctx.lineWidth = Math.max(1.2, 1.4 + lIdx * 0.35);
            ctx.lineJoin = 'round';
            ctx.stroke();
        });

        // Smooth top-feathered warm-lit foreground meadow / snowfield band (no hard seam)
        const meadowStartY = (vh * 0.78 - lightTopY) * lightScale;
        const meadowH = Math.max(1, lightH - meadowStartY);
        const mg = ctx.createLinearGradient(0, meadowStartY, 0, lightH);
        if (season === 'Winter') {
            mg.addColorStop(0, 'rgba(224, 242, 254, 0)');
            mg.addColorStop(0.22, 'rgba(218, 240, 255, 0.52)');
            mg.addColorStop(1, 'rgba(240, 249, 255, 0.72)');
        } else if (season === 'Autumn') {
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
        lastLitKey = `${lightW}x${lightH}:${season}`;
    }

    function getSeasonMeadowPalette(season, dayFade, visualHour) {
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

        const far = mixRgb(mixRgb(nightFar, dayFar, dayFade), warmTint, warmMix * 0.9);
        const top = mixRgb(mixRgb(nightTop, dayTop, dayFade), warmTint, warmMix);
        const mid = mixRgb(mixRgb(nightMid, dayMid, dayFade), warmTint, warmMix * 0.65);
        const deep = mixRgb(nightDeep, dayDeep, dayFade);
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

    // Realistic feathered alpine pine tree with curved asymmetric boughs & ground shadow
    function drawPineTree(ctx, x, y, h, season, dayFade, seed = 1) {
        const rand = mulberry32(seed * 7919);
        const w = h * 0.56;
        const trunkW = Math.max(2.2, h * 0.085);

        drawGroundShadow(ctx, x, y + 1, w * 0.58, Math.max(2.5, h * 0.075), dayFade);

        // Tapered textured trunk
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

        const deepCol = season === 'Winter'
            ? mixRgb([14, 26, 42], [24, 54, 54], dayFade)
            : (season === 'Autumn' ? mixRgb([16, 30, 26], [32, 64, 36], dayFade) : mixRgb([10, 26, 28], [16, 62, 36], dayFade));
        const midCol = season === 'Winter'
            ? mixRgb([24, 42, 62], [44, 86, 80], dayFade)
            : (season === 'Autumn' ? mixRgb([26, 46, 34], [58, 98, 48], dayFade) : mixRgb([16, 40, 38], [30, 98, 54], dayFade));
        const litCol = season === 'Winter'
            ? mixRgb([46, 68, 92], [86, 134, 122], dayFade)
            : (season === 'Autumn' ? mixRgb([44, 68, 44], [98, 142, 62], dayFade) : mixRgb([28, 60, 52], [62, 152, 78], dayFade));
        const snowCol = mixRgb([124, 152, 192], [246, 252, 255], dayFade);

        const tiers = 6;
        for (let i = tiers - 1; i >= 0; i--) {
            const frac = i / (tiers - 1);
            const tierTop = y - h + frac * h * 0.68;
            const tierSpan = h * (0.17 + frac * 0.13);
            const tierBot = tierTop + tierSpan;
            const halfW = w * (0.16 + frac * 0.46) * (0.92 + rand() * 0.16);
            const skew = (rand() - 0.5) * halfW * 0.16;

            // Back shaded bough silhouette with scalloped evergreen needles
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

            // Mid needle body
            ctx.beginPath();
            ctx.moveTo(x + skew * 0.25, tierTop + 1);
            ctx.quadraticCurveTo(x + halfW * 0.44, tierTop + tierSpan * 0.48, x + halfW * 0.78, tierBot - 2);
            ctx.quadraticCurveTo(x, tierBot + 1.8, x - halfW * 0.88, tierBot - 1.5);
            ctx.quadraticCurveTo(x - halfW * 0.52, tierTop + tierSpan * 0.46, x + skew * 0.25, tierTop + 1);
            ctx.closePath();
            ctx.fillStyle = rgbStr(midCol, 0.92);
            ctx.fill();

            // Directional sunlit left-upper bough needles
            ctx.beginPath();
            ctx.moveTo(x + skew * 0.2, tierTop);
            ctx.quadraticCurveTo(x - halfW * 0.1, tierTop + tierSpan * 0.55, x - halfW * 0.18, tierBot - 1.5);
            ctx.quadraticCurveTo(x - halfW * 0.56, tierBot + 1.5, x - halfW * 0.94, tierBot - 1.5);
            ctx.quadraticCurveTo(x - halfW * 0.54, tierTop + tierSpan * 0.46, x + skew * 0.2, tierTop);
            ctx.closePath();
            ctx.fillStyle = rgbStr(litCol, 0.78);
            ctx.fill();

            if (season === 'Winter') {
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
    }

    // Realistic painterly deciduous tree with forked limbs, dappled leaf canopy & seasonal blooms
    function drawDeciduousTree(ctx, x, y, h, season, dayFade, variant) {
        const rand = mulberry32(31337 + variant * 491 + Math.round(x));
        const trunkW = Math.max(2.6, h * 0.088);

        drawGroundShadow(ctx, x, y + 1, h * 0.42, Math.max(2.5, h * 0.075), dayFade);

        const barkDark = mixRgb([20, 16, 22], [68, 44, 34], dayFade);
        const barkLit = mixRgb([38, 30, 36], [108, 76, 58], dayFade);

        // Tapered trunk with root flare
        ctx.fillStyle = rgbStr(barkDark);
        ctx.beginPath();
        ctx.moveTo(x - trunkW * 0.85, y + 1.5);
        ctx.quadraticCurveTo(x - trunkW * 0.45, y - h * 0.25, x - trunkW * 0.28, y - h * 0.55);
        ctx.lineTo(x + trunkW * 0.26, y - h * 0.55);
        ctx.quadraticCurveTo(x + trunkW * 0.42, y - h * 0.25, x + trunkW * 0.82, y + 1.5);
        ctx.closePath();
        ctx.fill();

        // Sunlit bark edge
        ctx.strokeStyle = rgbStr(barkLit, 0.72);
        ctx.lineWidth = Math.max(1.2, trunkW * 0.26);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - trunkW * 0.42, y);
        ctx.quadraticCurveTo(x - trunkW * 0.32, y - h * 0.26, x - trunkW * 0.16, y - h * 0.52);
        ctx.stroke();

        // Forked primary & secondary boughs
        ctx.strokeStyle = rgbStr(barkDark);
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
            // Bare frosted limbs + snow cushions resting on branch forks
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

        // 1. Deep canopy shadow volume
        ctx.fillStyle = rgbStr(cDark, 0.94);
        for (const [ox, oy, rad] of canopyClusters) {
            ctx.beginPath();
            ctx.ellipse(x + (ox + 0.02) * h, y + (oy + 0.03) * h, rad * h * 1.06, rad * h * 0.92, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        // 2. Mid foliage clusters
        ctx.fillStyle = rgbStr(cMid, 0.92);
        for (const [ox, oy, rad] of canopyClusters) {
            ctx.beginPath();
            ctx.ellipse(x + ox * h, y + oy * h, rad * h * 0.96, rad * h * 0.84, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        // 3. Sunlit upper-left leaf dapples
        ctx.fillStyle = rgbStr(cLit, 0.82);
        for (const [ox, oy, rad] of canopyClusters) {
            ctx.beginPath();
            ctx.ellipse(x + (ox - rad * 0.22) * h, y + (oy - rad * 0.22) * h, rad * h * 0.64, rad * h * 0.56, -0.25, 0, Math.PI * 2);
            ctx.fill();
        }
        // 4. Fine outer leaf-cluster dapple highlights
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

            // Pinnae leaflets along frond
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

    // 5 Realistic Botanical Wildflower Species (Daisy, Lavender Spire, Poppy/Buttercup, Cosmos, Forget-me-not)
    function drawBotanicalFlower(ctx, x, y, scale, season, dayFade, species, colorIdx) {
        const stemDark = mixRgb([14, 38, 30], [42, 114, 52], dayFade);
        const stemLit = mixRgb([24, 58, 42], [78, 164, 78], dayFade);

        if (season === 'Winter') {
            // Frosted alpine winter sedge clump + tiny snow-capped tufts (no floating red dots)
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
                // Subtle evergreen holly leaf + frost-dusted winterberry cluster tucked low in sedge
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

        // Subtle shadow at base of stem
        ctx.fillStyle = `rgba(8, 20, 14, ${(0.18 + 0.1 * dayFade).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(x, y + 0.6, 3.2 * scale, 1.1 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        const tilt = ((colorIdx % 3) - 1) * 1.8 * scale;
        const h = (11 + (species === 1 ? 5 : 0)) * scale;
        const fx = x + tilt;
        const fy = y - h;

        // Curved botanical stem + pair of slender leaves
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
            // 1. Meadow Daisy / Chamomile: 8 elongated petals + shaded golden center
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
            // 2. Wild Lavender / Lupine Spire: layered tapering violet florets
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
            // 3. Wild Poppy / Buttercup: cup-shaped layered petals + dark stamen eye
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
            // 4. Branching Wild Cosmos: twin airy blooms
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
            // 5. Delicate Streamside Forget-me-nots / Bellflower spray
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

    // Aspect-safe waterfall gorge metrics (unobstructed beside Pomodoro on desktop; never tall-squished on portrait phones)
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

    // Organic clustered alpine moss/turf or snow pillow tufts along rocky ledges (never a flat uniform outline)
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

    // Realistic Multi-Faceted Terraced Alpine Waterfall Gorge ("Tháp suối"), Plunge Pool & Winding Rocky Brook
    function drawStaticWaterfallGorge(ctx, w, h, season, dayFade, visualHour) {
        const yOff = baseTopY;
        const m = getWaterfallMetrics(w, h, yOff);
        const { wfX, topY, midLedgeY, lowLedgeY, poolY, fallH, cliffU, streamW } = m;
        const botY = h - yOff;

        const isGolden = (visualHour >= 4.8 && visualHour < 7.5) || (visualHour >= 16.8 && visualHour < 19.6);
        const warmLift = isGolden ? [246, 178, 124] : [255, 255, 255];
        const warmK = isGolden ? 0.22 * dayFade : 0;

        // Natural granite / alpine slate tones (warmer sunlit limestone + cool shadowed blue-slate)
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

        // 1. Ambient grounding shadow beneath rock massif
        drawGroundShadow(ctx, wfX - cliffU * 0.05, poolY + fallH * 0.06, cliffU * 1.18, Math.max(8, fallH * 0.14), dayFade);

        // 2. Stepped asymmetric alpine rock promontory (irregular craggy outcrop blending into hill)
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

        // 3. Recessed glossy dark wet basalt chute directly behind the cascade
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

        // 4. Multi-plane sculpted granite facets (sunlit left ledges + shaded right crevices)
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

        // 5. Geological horizontal strata fissures, vertical fractures & crisp sunlit rock rims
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
        // Subtle procedural rock surface grain speckles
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

        // 6. Protruding mid-cliff split rock shelf & lower boulder step breaking the waterfall into 3 tiers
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

        // 7. Natural organic mossy turf clumps / drifted winter snow pillows draped along ledges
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

        // 8. Multi-Depth Crystal Turquoise Plunge Pool & Natural S-Curved Pebble Brook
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

        // S-curved winding brook flowing toward the lower-left foreground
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

        // Smooth submerged river pebbles along shallow pool edge & brook banks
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

        // 9. Sculpted angular shoreline boulders with sunlit granite faces & mossy/snowy caps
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

        // 10. Streamside ferns framing the gorge, cliff shoulders & brook banks
        const fernScale = Math.max(0.68, Math.min(1.22, cliffU / 115));
        drawFernCluster(ctx, wfX - cliffU * 0.82, poolY + poolRy * 0.72, fernScale * 1.05, season, dayFade);
        drawFernCluster(ctx, wfX + cliffU * 0.80, poolY + poolRy * 0.74, fernScale * 1.0, season, dayFade);
        drawFernCluster(ctx, wfX - cliffU * 0.48, midBrookY1 + 2, fernScale * 0.88, season, dayFade);
        drawFernCluster(ctx, wfX + cliffU * 0.40, midBrookY1 - 4, fernScale * 0.85, season, dayFade);
        drawFernCluster(ctx, wfX - cliffU * 0.72, topY + fallH * 0.06, fernScale * 0.72, season, dayFade);
        drawFernCluster(ctx, wfX + cliffU * 0.54, topY + fallH * 0.14, fernScale * 0.70, season, dayFade);
    }

    // Soft distant treeline silhouettes along the foothill crest bridging mountains into the meadow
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

    // Delicate layered organic meadow grass blades (replaces sparse cartoon V marks)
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

    function renderStatic(season, dayFade, visualHour = 12) {
        if (!baseCtx || !baseW || !baseH) return;
        const fadeStep = Math.round(dayFade * 32) / 32;
        const goldenKey = ((visualHour >= 4.8 && visualHour < 7.5) || (visualHour >= 16.8 && visualHour < 19.6)) ? 'g' : 'n';
        const key = `${baseW}x${baseH}:${dpr}:${season}:${fadeStep}:${goldenKey}`;
        if (key === lastStaticKey) return;
        lastStaticKey = key;

        if (lastLitKey !== `${lightW}x${lightH}:${season}`) {
            buildMountainLitSprite(season);
        }

        const ctx = baseCtx;
        ctx.clearRect(0, 0, baseW, baseH);

        const pal = getSeasonMeadowPalette(season, dayFade, visualHour);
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

        // 1A. Plane 1 — Distant foothill meadow ridge (softly bridges mountains into the field)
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

        // 1C. Plane 3 — Mid-foreground rolling slope & sunlit contour dapples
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

        // Sunlit organic radial-gradient meadow contour washes / soft winter powder snowdrifts
        const rand = mulberry32(13052026);
        if (season === 'Winter') {
            const driftBright = mixRgb([146, 174, 218], [255, 255, 255], dayFade);
            const driftShade = mixRgb([56, 78, 118], [182, 206, 236], dayFade);
            for (let d = 0; d < 7; d++) {
                const dx = vw * (0.08 + d * 0.145);
                const dy = vh * (0.856 + (d % 3) * 0.036) - yOff;
                const rad = vw * 0.13;
                ctx.save();
                ctx.translate(dx, dy);
                ctx.scale(1, 0.17);
                const dg = ctx.createRadialGradient(0, 0, rad * 0.06, 0, 0, rad);
                dg.addColorStop(0, rgbStr(d % 2 === 0 ? driftBright : driftShade, 0.36));
                dg.addColorStop(0.55, rgbStr(d % 2 === 0 ? driftBright : driftShade, 0.14));
                dg.addColorStop(1, rgbStr(driftBright, 0));
                ctx.fillStyle = dg;
                ctx.beginPath();
                ctx.arc(0, 0, rad, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
            // Subtle wind-swept snow crest ripples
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
            for (let i = 0; i < 85; i++) {
                const sx = rand() * vw;
                const sy = fieldTopY + rand() * (baseH - fieldTopY);
                const sz = rand() < 0.75 ? 1.5 : 2.2;
                ctx.fillRect(sx, sy, sz, sz);
            }
        } else {
            // Soft feathered sunlit meadow washes
            const dappleCol = mixRgb(pal.top, pal.isGolden ? [252, 212, 122] : [188, 238, 132], 0.36 * dayFade);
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

            // Dense layered fine painterly grass carpet (back-to-front depth scaling)
            const tuftCount = Math.min(310, Math.max(115, Math.round(vw / 4.8)));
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

            // Mid-ground atmospheric wildflower micro-specks for realistic botanical depth of field
            const speckCols = season === 'Autumn'
                ? [[253, 224, 71], [251, 146, 60], [254, 243, 199]]
                : [[255, 255, 255], [254, 240, 138], [249, 168, 212], [196, 181, 253]];
            const speckCount = Math.min(95, Math.max(36, Math.round(vw / 16)));
            for (let i = 0; i < speckCount; i++) {
                const sx = rand() * vw;
                const sy = fieldTopY + 6 + rand() * (baseH - fieldTopY) * 0.46;
                const sc = mixRgb([54, 68, 92], speckCols[i % speckCols.length], 0.26 + 0.74 * dayFade);
                ctx.fillStyle = rgbStr(sc, 0.52 + rand() * 0.28);
                ctx.beginPath();
                ctx.arc(sx, sy, 0.9 + rand() * 1.1, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 2. Left-side realistic asymmetric tiered waterfall gorge, plunge pool & winding brook
        drawStaticWaterfallGorge(ctx, vw, vh, season, dayFade, visualHour);

        // 3. Multi-depth alpine pines & painterly deciduous trees framing the waterfall gorge & hills
        const scaleH = Math.min(vh * 0.148, Math.max(46, vw * 0.084));
        const wfM = getWaterfallMetrics(vw, vh, yOff);
        const wfX = wfM.wfX;
        const cU = wfM.cliffU;
        const trees = [
            // Far treeline accents (smaller, softer depth)
            { kind: 'pine', x: vw * 0.022, y: vh * 0.822 - yOff, h: scaleH * 0.72, s: 1 },
            { kind: 'pine', x: Math.max(vw * 0.075, wfX - cU * 1.16), y: vh * 0.824 - yOff, h: scaleH * 0.72, s: 2 },
            { kind: 'pine', x: Math.min(vw * 0.44, wfX + cU * 1.08), y: vh * 0.824 - yOff, h: scaleH * 0.70, s: 3 },
            { kind: 'pine', x: vw * 0.710, y: vh * 0.818 - yOff, h: scaleH * 0.68, s: 4 },
            { kind: 'pine', x: vw * 0.976, y: vh * 0.822 - yOff, h: scaleH * 0.74, s: 10 },
            // Primary framing grove
            { kind: 'pine', x: vw * 0.056, y: vh * 0.848 - yOff, h: scaleH * 0.94, s: 5 },
            { kind: 'decid', x: Math.max(vw * 0.098, wfX - cU * 1.06), y: vh * 0.858 - yOff, h: scaleH * 0.84, v: 0 },
            { kind: 'pine', x: Math.min(vw * 0.42, wfX + cU * 0.98), y: vh * 0.850 - yOff, h: scaleH * 0.92, s: 6 },
            { kind: 'decid', x: Math.min(vw * 0.47, wfX + cU * 1.38), y: vh * 0.866 - yOff, h: scaleH * 0.80, v: 1 },
            { kind: 'pine', x: vw * 0.752, y: vh * 0.840 - yOff, h: scaleH * 0.88, s: 7 },
            { kind: 'decid', x: vw * 0.798, y: vh * 0.854 - yOff, h: scaleH * 0.98, v: 2 },
            { kind: 'pine', x: vw * 0.852, y: vh * 0.846 - yOff, h: scaleH * 1.08, s: 8 },
            { kind: 'decid', x: vw * 0.908, y: vh * 0.858 - yOff, h: scaleH * 0.92, v: 0 },
            { kind: 'pine', x: vw * 0.955, y: vh * 0.848 - yOff, h: scaleH * 1.00, s: 9 }
        ];
        for (const tr of trees) {
            if (tr.kind === 'pine') drawPineTree(ctx, tr.x, tr.y, tr.h, season, dayFade, tr.s);
            else drawDeciduousTree(ctx, tr.x, tr.y, tr.h, season, dayFade, tr.v);
        }

        // 4. Organic Multi-Species Botanical Wildflower Drifts (sorted back-to-front by Y, avoiding water surface)
        const flowerSpecs = [];
        const flowerCount = Math.min(112, Math.max(40, Math.round(vw / 13.0)));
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
            // Keep flowers on dry ground, never floating inside the turquoise plunge pool
            if (Math.abs(fx - wfX) < cU * 0.76 && fy < wfM.poolY + Math.max(18, wfM.fallH * 0.24)) continue;
            const depthScale = 0.70 + ((fyRatio - 0.854) / 0.132) * 0.76;
            const species = rand() < 0.54 ? drift.sp : ((i + Math.floor(rand() * 5)) % 5);
            flowerSpecs.push({ fx, fy, sc: depthScale * (0.86 + rand() * 0.36), species, idx: i });
        }
        flowerSpecs.sort((a, b) => a.fy - b.fy);
        for (const fl of flowerSpecs) {
            drawBotanicalFlower(ctx, fl.fx, fl.fy, fl.sc, season, dayFade, fl.species, fl.idx);
        }

        // Foreground grounding grass blades interwoven in front of closest flowers
        if (season !== 'Winter') {
            const fgColDark = rgbStr(mixRgb(pal.deep, pal.mid, 0.45), 0.52);
            const fgColLit = rgbStr(mixRgb(pal.mid, pal.top, 0.85), 0.58);
            const fgCount = Math.min(68, Math.max(24, Math.round(vw / 22)));
            for (let i = 0; i < fgCount; i++) {
                const gx = rand() * vw;
                const gy = vh * (0.935 + rand() * 0.062) - yOff;
                if (Math.abs(gx - (wfX - cU * 0.35)) < cU * 0.42) continue;
                drawGrassTuft(ctx, gx, gy, 7.5 + rand() * 6.5, fgColDark, fgColLit, (rand() - 0.35) * 4.8);
            }
        }
    }

    function renderDynamic(t, dt, dayFade, starOp, season, fireflies, showFireflies, motionPaused) {
        if (!fxCtx || !fxW || !fxH) return;

        // 1. Animated Left-Side Multi-Tiered Waterfall, Spray Mist, Plunge Ripples & Brook Glints
        fxCtx.clearRect(0, 0, fxW, fxH);

        const m = getWaterfallMetrics(vw, vh, fxTopY);
        const { wfX, topY, midLedgeY, lowLedgeY, poolY, fallH, cliffU, streamW } = m;
        const phase = motionPaused ? 0.35 : ((t * 0.00042) % 1);
        const slowPhase = motionPaused ? 0.42 : ((t * 0.00024) % 1);
        const brookPhase = motionPaused ? 0.28 : ((t * 0.00028) % 1);

        const waterDeep = season === 'Winter'
            ? mixRgb([46, 102, 162], [116, 204, 242], dayFade)
            : mixRgb([36, 88, 144], [92, 188, 226], dayFade);
        const waterMid = season === 'Winter'
            ? mixRgb([96, 154, 210], [186, 234, 255], dayFade)
            : mixRgb([76, 138, 194], [156, 224, 248], dayFade);
        const foamCol = mixRgb([166, 210, 246], [248, 253, 255], dayFade);

        // Main gentle translucent water veil (top lip -> plunge basin)
        fxCtx.beginPath();
        fxCtx.moveTo(wfX - streamW * 0.46, topY);
        fxCtx.lineTo(wfX + streamW * 0.34, topY);
        fxCtx.quadraticCurveTo(wfX + streamW * 0.46, midLedgeY, wfX + streamW * 0.56, poolY);
        fxCtx.lineTo(wfX - streamW * 0.60, poolY);
        fxCtx.quadraticCurveTo(wfX - streamW * 0.52, midLedgeY, wfX - streamW * 0.46, topY);
        fxCtx.closePath();
        fxCtx.fillStyle = rgbStr(waterDeep, 0.54);
        fxCtx.fill();

        // Inner clear water core
        fxCtx.beginPath();
        fxCtx.moveTo(wfX - streamW * 0.28, topY);
        fxCtx.lineTo(wfX + streamW * 0.16, topY);
        fxCtx.quadraticCurveTo(wfX + streamW * 0.24, midLedgeY, wfX + streamW * 0.30, poolY);
        fxCtx.lineTo(wfX - streamW * 0.34, poolY);
        fxCtx.closePath();
        fxCtx.fillStyle = rgbStr(waterMid, 0.42);
        fxCtx.fill();

        // Secondary delicate right-side trickle split by the mid rock ledge
        fxCtx.beginPath();
        fxCtx.moveTo(wfX + streamW * 0.28, topY + fallH * 0.04);
        fxCtx.lineTo(wfX + streamW * 0.52, topY + fallH * 0.06);
        fxCtx.quadraticCurveTo(wfX + streamW * 0.82, midLedgeY + 4, wfX + streamW * 0.96, poolY);
        fxCtx.lineTo(wfX + streamW * 0.64, poolY);
        fxCtx.quadraticCurveTo(wfX + streamW * 0.54, midLedgeY + 2, wfX + streamW * 0.28, topY + fallH * 0.04);
        fxCtx.closePath();
        fxCtx.fillStyle = rgbStr(waterMid, 0.36);
        fxCtx.fill();

        // Sparse, slow-drifting delicate whitewater filaments with smooth entry/exit fade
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

        // Secondary ribbon sparse gentle trickles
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

        // Soft tranquil crest shimmer, ledge mist foam & plunge collar
        if (foamSprite) {
            const pulseA = 0.93 + 0.07 * Math.sin(t * 0.0022);
            const pulseB = 0.93 + 0.07 * Math.cos(t * 0.0018 + 1.4);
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

        // Sparse slow-rising backlit stream mist wisps
        if (mistSprite) {
            for (let mIdx = 0; mIdx < 3; mIdx++) {
                const mp = (slowPhase + mIdx * 0.333) % 1;
                const mx = wfX + Math.sin(t * 0.00045 + mIdx * 2.1) * streamW * 0.72;
                const my = poolY + 2 - mp * fallH * 0.24;
                const mSize = streamW * (1.6 + mp * 1.45);
                fxCtx.globalAlpha = (1 - mp) * Math.sin(mp * Math.PI) * (0.24 + 0.20 * dayFade);
                fxCtx.drawImage(mistSprite, mx - mSize * 0.5, my - mSize * 0.5, mSize, mSize);
            }
            fxCtx.globalAlpha = 1;
        }

        // Calm slow-expanding plunge pool ripples
        for (let r = 0; r < 2; r++) {
            const rp = (slowPhase + r * 0.5) % 1;
            fxCtx.strokeStyle = rgbStr(foamCol, Math.min(1, rp * 5) * (1 - rp) * 0.38);
            fxCtx.lineWidth = 1.05 - rp * 0.35;
            fxCtx.beginPath();
            fxCtx.ellipse(wfX, poolY + Math.max(5, fallH * 0.06), streamW * (0.65 + rp * 1.95), 2.5 + rp * 6.2, 0, 0, Math.PI * 2);
            fxCtx.stroke();
        }

        // Sparse gentle winding brook current shimmers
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

        // 2. Nighttime Firefly Motion-Driven Background Illumination (#mountainLightCanvas 0.5x cropped band)
        if (!lightCtx || !lightW || !lightH) return;
        const activeNightSpot = starOp > 0.22 && showFireflies && Array.isArray(fireflies) && fireflies.length > 0;
        if (!activeNightSpot) {
            if (lastLightWasActive) {
                lightCtx.clearRect(0, 0, lightW, lightH);
                lastLightWasActive = false;
            }
            return;
        }

        if (lastLightWasActive && !motionPaused && (t - lastLightRenderTs) < 30) {
            return;
        }
        lastLightRenderTs = t;
        lastLightWasActive = true;

        lightCtx.imageSmoothingEnabled = true;
        lightCtx.globalCompositeOperation = 'source-over';
        lightCtx.clearRect(0, 0, lightW, lightH);

        if (fireflySpotSprite && mountainLitSprite) {
            const nightBoost = Math.min(1, (starOp - 0.18) / 0.6);
            const maxSpots = Math.min(fireflies.length, 32);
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

        // Read exact rendered CSS layout boxes so canvas backing coordinates ALWAYS align 1:1 with CSS pixels
        const baseRect = baseCvs.getBoundingClientRect();
        baseW = Math.max(1, Math.round(baseRect.width || vw));
        baseH = Math.max(1, Math.round(baseRect.height || Math.round(vh * 0.46)));
        baseTopY = vh - baseH;
        baseCvs.width = Math.max(1, Math.round(baseW * dpr));
        baseCvs.height = Math.max(1, Math.round(baseH * dpr));
        baseCtx.setTransform(baseCvs.width / baseW, 0, 0, baseCvs.height / baseH, 0, 0);

        const fxRect = fxCvs.getBoundingClientRect();
        fxW = Math.max(1, Math.round(fxRect.width || Math.min(vw, Math.max(160, Math.round(vw * 0.44)))));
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
            nightSpotlightActive: lastLightWasActive,
            flowerSpeciesCount: 5,
            waterfallTiers: 3,
            smoothLighting: true
        })
    };
})();
