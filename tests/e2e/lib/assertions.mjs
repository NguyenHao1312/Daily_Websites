import assert from 'node:assert/strict';

function prefix(label) {
  return label ? `[${label}] ` : '';
}

export async function assertNoHorizontalOverflow(page, label = '') {
  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    docScrollWidth: document.documentElement ? document.documentElement.scrollWidth : 0,
    bodyScrollWidth: document.body ? document.body.scrollWidth : 0
  }));

  assert.ok(
    metrics.docScrollWidth <= metrics.innerWidth && metrics.bodyScrollWidth <= metrics.innerWidth,
    `${prefix(label)}Horizontal overflow detected: innerWidth=${metrics.innerWidth}, ` +
      `docScrollWidth=${metrics.docScrollWidth}, bodyScrollWidth=${metrics.bodyScrollWidth}`
  );
  return metrics;
}

export function assertZeroConsoleErrors(page, label = '') {
  const consoleErrors = page.getConsoleErrors();
  const pageErrors = page.getPageErrors();
  assert.equal(
    consoleErrors.length,
    0,
    `${prefix(label)}Expected 0 console errors, got ${consoleErrors.length}: ${JSON.stringify(consoleErrors)}`
  );
  assert.equal(
    pageErrors.length,
    0,
    `${prefix(label)}Expected 0 page errors, got ${pageErrors.length}: ${JSON.stringify(pageErrors)}`
  );
}

export function assertZeroUnexpectedFailedRequests(page, opts = {}, label = '') {
  const {
    sameOriginOnly = false,
    allowPaths = [],
    allowStatuses = [],
    ignoreUrlPatterns = []
  } = opts;

  const failed = page.getFailedRequests({ ignoreUrlPatterns }).filter((req) => {
    if (allowStatuses.includes(req.status)) return false;
    if (sameOriginOnly && req.pageOrigin && req.url && !req.url.startsWith(req.pageOrigin)) {
      return false;
    }
    if (allowPaths.length > 0 && req.url) {
      let pathname = req.url;
      try {
        pathname = new URL(req.url).pathname;
      } catch {
        // keep raw string
      }
      const matched = allowPaths.some((p) =>
        p instanceof RegExp ? p.test(pathname) || p.test(req.url) : pathname === p || req.url.includes(p)
      );
      if (matched) return false;
    }
    return true;
  });

  assert.equal(
    failed.length,
    0,
    `${prefix(label)}Expected 0 unexpected failed requests, got ${failed.length}: ${JSON.stringify(failed)}`
  );
}

export function assertNoUnexpectedErrors(page, opts = {}, label = '') {
  assertZeroConsoleErrors(page, label);
  assertZeroUnexpectedFailedRequests(page, opts, label);
}

export async function assertPageHealthy(page, opts = {}, label = '') {
  assertNoUnexpectedErrors(page, opts, label);
  return assertNoHorizontalOverflow(page, label);
}

export function assertSecurityHeaders(headers, expected, label = '') {
  assert.ok(headers && typeof headers === 'object', `${prefix(label)}Headers object is required`);

  const lookup = new Map();
  if (typeof headers.entries === 'function') {
    for (const [k, v] of headers.entries()) {
      lookup.set(String(k).toLowerCase(), String(v));
    }
  } else {
    for (const [k, v] of Object.entries(headers)) {
      if (v !== undefined) {
        lookup.set(String(k).toLowerCase(), Array.isArray(v) ? v.join(', ') : String(v));
      }
    }
  }

  for (const [headerName, matcher] of Object.entries(expected)) {
    const actual = lookup.get(headerName.toLowerCase());
    assert.notEqual(
      actual,
      undefined,
      `${prefix(label)}Missing expected security header "${headerName}"`
    );
    if (matcher instanceof RegExp) {
      assert.match(
        actual,
        matcher,
        `${prefix(label)}Header "${headerName}" value "${actual}" did not match ${matcher}`
      );
    } else {
      assert.equal(
        actual,
        String(matcher),
        `${prefix(label)}Header "${headerName}" mismatch`
      );
    }
  }
}

export function assertFpsWithinBounds(metrics, bounds = {}, label = '') {
  const {
    minFps = 25,
    maxAvgFrameMs = 45,
    maxP95FrameMs = 70,
    maxFrameMs = Infinity
  } = bounds;

  assert.ok(metrics && typeof metrics === 'object', `${prefix(label)}FPS metrics object required`);
  assert.ok(
    Number.isFinite(metrics.fps) && metrics.fps >= minFps,
    `${prefix(label)}FPS ${metrics.fps} below minimum ${minFps}`
  );
  assert.ok(
    Number.isFinite(metrics.avgFrameMs) && metrics.avgFrameMs <= maxAvgFrameMs,
    `${prefix(label)}avgFrameMs ${metrics.avgFrameMs} exceeded max ${maxAvgFrameMs}`
  );
  if (Number.isFinite(metrics.p95FrameMs)) {
    assert.ok(
      metrics.p95FrameMs <= maxP95FrameMs,
      `${prefix(label)}p95FrameMs ${metrics.p95FrameMs} exceeded max ${maxP95FrameMs}`
    );
  }
  if (Number.isFinite(maxFrameMs) && Number.isFinite(metrics.maxFrameMs)) {
    assert.ok(
      metrics.maxFrameMs <= maxFrameMs,
      `${prefix(label)}maxFrameMs ${metrics.maxFrameMs} exceeded max ${maxFrameMs}`
    );
  }
}

export function assertFpsSmooth(metrics, bounds = {}, label = '') {
  assertFpsWithinBounds(metrics, bounds, label);
  if (bounds.maxDroppedFrames !== undefined && Number.isFinite(metrics.droppedFrames)) {
    assert.ok(
      metrics.droppedFrames <= bounds.maxDroppedFrames,
      `${prefix(label)}droppedFrames ${metrics.droppedFrames} exceeded max ${bounds.maxDroppedFrames}`
    );
  }
}

export function assertNoMemoryLeak(beforeBytes, afterBytes, bounds = {}, label = '') {
  const {
    maxGrowthBytes = 15 * 1024 * 1024,
    maxGrowthRatio = 0.5,
    minNoiseFloorBytes = 4 * 1024 * 1024
  } = bounds;

  assert.ok(
    Number.isFinite(beforeBytes) && beforeBytes > 0,
    `${prefix(label)}Invalid beforeBytes: ${beforeBytes}`
  );
  assert.ok(
    Number.isFinite(afterBytes) && afterBytes > 0,
    `${prefix(label)}Invalid afterBytes: ${afterBytes}`
  );

  const growthBytes = afterBytes - beforeBytes;
  const growthRatio = growthBytes / beforeBytes;
  const withinNoiseFloor = growthBytes <= minNoiseFloorBytes;
  const withinBothBounds = growthBytes <= maxGrowthBytes && growthRatio <= maxGrowthRatio;

  assert.ok(
    withinNoiseFloor || withinBothBounds,
    `${prefix(label)}Potential memory leak: before=${beforeBytes}, after=${afterBytes}, ` +
      `growth=${growthBytes} bytes (${(growthRatio * 100).toFixed(1)}%)`
  );
}

export async function assertElementVisible(page, selector, label = '') {
  const info = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { found: false };
    const style = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      found: true,
      display: style.display,
      visibility: style.visibility,
      opacity: parseFloat(style.opacity || '1'),
      width: rect.width,
      height: rect.height
    };
  }, selector);

  assert.ok(info.found, `${prefix(label)}Element not found: ${selector}`);
  assert.notEqual(info.display, 'none', `${prefix(label)}Element "${selector}" has display: none`);
  assert.notEqual(info.visibility, 'hidden', `${prefix(label)}Element "${selector}" has visibility: hidden`);
  assert.ok(info.opacity > 0, `${prefix(label)}Element "${selector}" has opacity 0`);
  assert.ok(
    info.width > 0 && info.height > 0,
    `${prefix(label)}Element "${selector}" has zero dimensions (${info.width}x${info.height})`
  );
  return info;
}

export async function assertInViewport(page, selector, label = '') {
  const info = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { found: false };
    const style = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      found: true,
      display: style.display,
      visibility: style.visibility,
      opacity: parseFloat(style.opacity || '1'),
      top: rect.top,
      left: rect.left,
      bottom: rect.bottom,
      right: rect.right,
      width: rect.width,
      height: rect.height,
      vw: window.innerWidth,
      vh: window.innerHeight
    };
  }, selector);

  assert.ok(info.found, `${prefix(label)}Element not found: ${selector}`);
  assert.notEqual(info.display, 'none', `${prefix(label)}Element "${selector}" has display: none`);
  assert.notEqual(info.visibility, 'hidden', `${prefix(label)}Element "${selector}" has visibility: hidden`);
  assert.ok(info.opacity > 0, `${prefix(label)}Element "${selector}" has opacity 0`);
  assert.ok(info.width > 0 && info.height > 0, `${prefix(label)}Element "${selector}" has zero size`);
  assert.ok(
    info.left >= -1 && info.top >= -1 && info.right <= info.vw + 1 && info.bottom <= info.vh + 1,
    `${prefix(label)}Element "${selector}" outside viewport (${info.vw}x${info.vh}): ` +
      `[${info.left}, ${info.top}, ${info.right}, ${info.bottom}]`
  );
  return info;
}

export async function assertNoClippedIcon(page, containerSelector, iconSelector, label = '') {
  const info = await page.evaluate((cSel, iSel) => {
    const container = document.querySelector(cSel);
    if (!container) return { error: `Container not found: ${cSel}` };
    const icon = container.querySelector(iSel) || document.querySelector(iSel);
    if (!icon) return { error: `Icon not found: ${iSel}` };

    const cStyle = window.getComputedStyle(container);
    const iStyle = window.getComputedStyle(icon);
    const cRect = container.getBoundingClientRect();
    const iRect = icon.getBoundingClientRect();

    return {
      cDisplay: cStyle.display,
      cOverflowX: cStyle.overflowX,
      cOverflowY: cStyle.overflowY,
      iDisplay: iStyle.display,
      iVisibility: iStyle.visibility,
      iOpacity: parseFloat(iStyle.opacity || '1'),
      cRect: {
        left: cRect.left,
        top: cRect.top,
        right: cRect.right,
        bottom: cRect.bottom,
        width: cRect.width,
        height: cRect.height
      },
      iRect: {
        left: iRect.left,
        top: iRect.top,
        right: iRect.right,
        bottom: iRect.bottom,
        width: iRect.width,
        height: iRect.height
      },
      iScrollWidth: icon.scrollWidth,
      iClientWidth: icon.clientWidth,
      iScrollHeight: icon.scrollHeight,
      iClientHeight: icon.clientHeight
    };
  }, containerSelector, iconSelector);

  assert.ok(!info.error, `${prefix(label)}${info.error}`);
  assert.notEqual(info.iDisplay, 'none', `${prefix(label)}Icon "${iconSelector}" is display: none`);
  assert.notEqual(info.iVisibility, 'hidden', `${prefix(label)}Icon "${iconSelector}" is visibility: hidden`);
  assert.ok(info.iOpacity > 0, `${prefix(label)}Icon "${iconSelector}" has opacity 0`);
  assert.ok(
    info.iRect.width >= 2 && info.iRect.height >= 2,
    `${prefix(label)}Icon "${iconSelector}" collapsed (${info.iRect.width}x${info.iRect.height})`
  );
  assert.ok(
    info.cRect.width >= info.iRect.width - 1 && info.cRect.height >= info.iRect.height - 1,
    `${prefix(label)}Container "${containerSelector}" (${info.cRect.width}x${info.cRect.height}) ` +
      `is smaller than icon "${iconSelector}" (${info.iRect.width}x${info.iRect.height})`
  );
  assert.ok(
    info.iRect.left >= info.cRect.left - 1 &&
      info.iRect.top >= info.cRect.top - 1 &&
      info.iRect.right <= info.cRect.right + 1 &&
      info.iRect.bottom <= info.cRect.bottom + 1,
    `${prefix(label)}Icon "${iconSelector}" clipped/overflows container "${containerSelector}": ` +
      `icon=${JSON.stringify(info.iRect)}, container=${JSON.stringify(info.cRect)}`
  );
  return info;
}

export async function assertStrictlyInViewport(page, selector, label = '') {
  const info = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { found: false };
    const style = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      found: true,
      display: style.display,
      visibility: style.visibility,
      opacity: parseFloat(style.opacity || '1'),
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
      vw: window.innerWidth,
      vh: window.innerHeight
    };
  }, selector);

  assert.ok(info.found, `${prefix(label)}Element not found: ${selector}`);
  assert.notEqual(info.display, 'none', `${prefix(label)}Element "${selector}" has display: none`);
  assert.notEqual(info.visibility, 'hidden', `${prefix(label)}Element "${selector}" has visibility: hidden`);
  assert.ok(info.opacity > 0, `${prefix(label)}Element "${selector}" has opacity 0`);
  assert.ok(
    info.width > 0 && info.height > 0,
    `${prefix(label)}Element "${selector}" has zero dimensions (${info.width}x${info.height})`
  );
  assert.ok(
    info.left >= 0 &&
      info.top >= 0 &&
      info.right <= info.vw + 0.5 &&
      info.bottom <= info.vh + 0.5,
    `${prefix(label)}Element "${selector}" outside strict viewport (${info.vw}x${info.vh}): ` +
      `[${info.left.toFixed(1)}, ${info.top.toFixed(1)}, ${info.right.toFixed(1)}, ${info.bottom.toFixed(1)}]`
  );
  return info;
}

export async function assertElementsDoNotOverlap(page, selectorA, selectorB, label = '') {
  const info = await page.evaluate((selA, selB) => {
    function readBox(sel) {
      const el = document.querySelector(sel);
      if (!el) return { found: false };
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return {
        found: true,
        display: style.display,
        visibility: style.visibility,
        opacity: parseFloat(style.opacity || '1'),
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height
      };
    }
    return { a: readBox(selA), b: readBox(selB) };
  }, selectorA, selectorB);

  for (const [sel, box] of [
    [selectorA, info.a],
    [selectorB, info.b]
  ]) {
    assert.ok(box.found, `${prefix(label)}Element not found: ${sel}`);
    assert.notEqual(box.display, 'none', `${prefix(label)}Element "${sel}" has display: none`);
    assert.notEqual(box.visibility, 'hidden', `${prefix(label)}Element "${sel}" has visibility: hidden`);
    assert.ok(box.opacity > 0, `${prefix(label)}Element "${sel}" has opacity 0`);
    assert.ok(
      box.width > 0 && box.height > 0,
      `${prefix(label)}Element "${sel}" has zero dimensions (${box.width}x${box.height})`
    );
  }

  const overlapX = Math.min(info.a.right, info.b.right) - Math.max(info.a.left, info.b.left);
  const overlapY = Math.min(info.a.bottom, info.b.bottom) - Math.max(info.a.top, info.b.top);
  assert.ok(
    overlapX <= 1 || overlapY <= 1,
    `${prefix(label)}Elements "${selectorA}" and "${selectorB}" overlap by ` +
      `${overlapX.toFixed(1)}x${overlapY.toFixed(1)}px: ` +
      `A=[${info.a.left.toFixed(1)},${info.a.top.toFixed(1)},${info.a.right.toFixed(1)},${info.a.bottom.toFixed(1)}] ` +
      `B=[${info.b.left.toFixed(1)},${info.b.top.toFixed(1)},${info.b.right.toFixed(1)},${info.b.bottom.toFixed(1)}]`
  );
  return info;
}
