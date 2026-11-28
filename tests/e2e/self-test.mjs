import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import {
  assertElementsDoNotOverlap,
  assertElementVisible,
  assertFpsSmooth,
  assertFpsWithinBounds,
  assertInViewport,
  assertNoClippedIcon,
  assertNoHorizontalOverflow,
  assertNoMemoryLeak,
  assertNoUnexpectedErrors,
  assertPageHealthy,
  assertSecurityHeaders,
  assertStrictlyInViewport,
  assertZeroConsoleErrors,
  assertZeroUnexpectedFailedRequests
} from './lib/assertions.mjs';
import { launchChromeSession } from './lib/chrome-cdp.mjs';
import {
  CHROME_PATH,
  DEFAULT_TIMEOUT_MS,
  FUNCTIONS_DIR,
  SITE_MODES,
  VIEWPORTS,
  WORKSPACE_ROOT
} from './lib/config.mjs';
import { parseNetlifyToml, startTestServer } from './lib/static-netlify-server.mjs';

function startFixtureHttpServer() {
  const indexHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="icon" href="data:,">
  <title>CDP Self-Test Fixture</title>
  <style>
    html, body { margin: 0; padding: 0; font-family: sans-serif; }
    #wrap { padding: 12px; max-width: 100%; box-sizing: border-box; }
  </style>
</head>
<body>
  <div id="wrap">
    <input id="txt" type="text" value="">
    <button id="btn" type="button">Action</button>
    <a id="nav" href="/page2.html">Go Page 2</a>
    <div id="icon-box" style="width:32px;height:32px;overflow:hidden;display:flex;align-items:center;justify-content:center;">
      <span id="icon" style="display:inline-block;width:16px;height:16px;background:#09f;"></span>
    </div>
    <div id="hidden-box" style="display:none;width:10px;height:10px;"></div>
    <div id="offscreen-box" style="position:absolute;left:0;top:5000px;width:20px;height:20px;"></div>
    <div id="clipped-box" style="width:12px;height:12px;overflow:hidden;">
      <span id="clipped-icon" style="display:inline-block;width:30px;height:30px;background:#f00;"></span>
    </div>
    <div id="out"></div>
  </div>
  <script src="/app.js"></script>
</body>
</html>`;

  const appJs = `
window.__events = [];
const btn = document.getElementById('btn');
btn.addEventListener('pointerdown', (e) => window.__events.push('pointerdown:' + e.pointerType));
btn.addEventListener('touchstart', () => window.__events.push('touchstart'), { passive: true });
btn.addEventListener('click', () => window.__events.push('click'));
window.addEventListener('keydown', (e) => window.__events.push('keydown:' + e.key));
document.getElementById('out').textContent = new Date().toISOString();
`;

  const page2Html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="icon" href="data:,">
  <title>Fixture Page 2</title>
</head>
<body>
  <div id="p2-ready">Page 2</div>
  <script src="/app2.js"></script>
</body>
</html>`;

  const app2Js = `window.__p2Iso = new Date().toISOString();`;

  const overflowHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="icon" href="data:,">
  <title>Overflow Fixture</title>
</head>
<body style="margin:0;">
  <div style="width:2600px;height:20px;background:#333;">Wide</div>
</body>
</html>`;

  const badHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="icon" href="data:,">
  <title>Bad Fixture</title>
</head>
<body>
  <script src="/bad.js"></script>
</body>
</html>`;

  const badJs = `
console.error('self-test-console-error');
setTimeout(() => { throw new Error('self-test-uncaught-error'); }, 0);
fetch('/missing-404').catch(() => {});
fetch('http://127.0.0.1:1/fail').catch(() => {});
`;

  const server = http.createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0];
    const csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'";
    if (reqPath === '/' || reqPath === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': csp });
      res.end(indexHtml);
    } else if (reqPath === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(appJs);
    } else if (reqPath === '/page2.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': csp });
      res.end(page2Html);
    } else if (reqPath === '/app2.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(app2Js);
    } else if (reqPath === '/overflow.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': csp });
      res.end(overflowHtml);
    } else if (reqPath === '/bad.html') {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': "default-src 'self'; script-src 'self'; connect-src *"
      });
      res.end(badHtml);
    } else if (reqPath === '/bad.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(badJs);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
    }
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        close: () =>
          new Promise((r) => {
            server.closeAllConnections?.();
            server.close(() => r());
          })
      });
    });
  });
}

describe('E2E Harness Self-Test', () => {
  test('config.mjs exports valid workspace paths, Chrome binary, and 5 viewports including phoneCompact', () => {
    assert.ok(fs.existsSync(WORKSPACE_ROOT), `WORKSPACE_ROOT missing: ${WORKSPACE_ROOT}`);
    assert.ok(fs.existsSync(FUNCTIONS_DIR), `FUNCTIONS_DIR missing: ${FUNCTIONS_DIR}`);
    assert.ok(fs.existsSync(CHROME_PATH), `CHROME_PATH missing: ${CHROME_PATH}`);
    assert.ok(DEFAULT_TIMEOUT_MS > 0);

    for (const [modeName, modeDir] of Object.entries(SITE_MODES)) {
      assert.ok(fs.existsSync(modeDir), `SITE_MODES.${modeName} missing: ${modeDir}`);
    }

    assert.deepEqual(VIEWPORTS.desktop, {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
      hasTouch: false
    });
    assert.deepEqual(VIEWPORTS.tablet, {
      width: 820,
      height: 1180,
      deviceScaleFactor: 2,
      mobile: true,
      hasTouch: true
    });
    assert.deepEqual(VIEWPORTS.phoneCompact, {
      width: 375,
      height: 667,
      deviceScaleFactor: 2,
      mobile: true,
      hasTouch: true
    });
    assert.deepEqual(VIEWPORTS.phonePortrait, {
      width: 390,
      height: 844,
      deviceScaleFactor: 3,
      mobile: true,
      hasTouch: true
    });
    assert.deepEqual(VIEWPORTS.phoneLandscape, {
      width: 844,
      height: 390,
      deviceScaleFactor: 3,
      mobile: true,
      hasTouch: true
    });
  });

  test('static-netlify-server.mjs serves root, day-night, happy-birthday modes with dynamic netlify.toml headers & 404 blocks', async () => {
    const rootSrv = await startTestServer({ mode: 'root' });
    const dnSrv = await startTestServer({ mode: 'day-night' });
    const hbSrv = await startTestServer({ mode: 'happy-birthday' });

    try {
      const rootRes = await fetch(`${rootSrv.baseUrl}/`);
      assert.equal(rootRes.status, 200);
      assert.match(rootRes.headers.get('content-type') || '', /text\/html/);
      assertSecurityHeaders(rootRes.headers, {
        'X-Frame-Options': 'SAMEORIGIN',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': /script-src 'self'/
      });

      const dnUnderRoot = await fetch(`${rootSrv.baseUrl}/Day%20Night%20Website/index.html`);
      assert.equal(dnUnderRoot.status, 200);
      assertSecurityHeaders(dnUnderRoot.headers, {
        'X-Frame-Options': 'SAMEORIGIN',
        'Content-Security-Policy': /api\.open-meteo\.com/
      });

      const hbUnderRoot = await fetch(`${rootSrv.baseUrl}/Happy%20Birthday%20Website/index.html`);
      assert.equal(hbUnderRoot.status, 200);
      assertSecurityHeaders(hbUnderRoot.headers, {
        'X-Frame-Options': 'SAMEORIGIN',
        'Content-Security-Policy': /museum-frontend-1305\.netlify\.app/
      });

      const dnStandalone = await fetch(`${dnSrv.baseUrl}/`);
      assert.equal(dnStandalone.status, 200);
      assert.match(await dnStandalone.text(), /<!doctype html>|<html/i);

      const hbStandalone = await fetch(`${hbSrv.baseUrl}/`);
      assert.equal(hbStandalone.status, 200);
      assert.match(await hbStandalone.text(), /<!doctype html>|<html/i);

      // Standalone sites block /api/* with 404 per their netlify.toml
      const dnApiBlocked = await fetch(`${dnSrv.baseUrl}/api/records`);
      assert.equal(dnApiBlocked.status, 404);

      const blockedPaths = [
        '/package.json',
        '/package-lock.json',
        '/SKILL_CUSTOM_1305.md',
        '/Package.json',
        '/%70ackage.json',
        '/tests/../package.json',
        '/tests/e2e/run-e2e.mjs',
        '/.git/HEAD',
        '/.netlify/state.json'
      ];
      for (const p of blockedPaths) {
        const res = await fetch(`${rootSrv.baseUrl}${p}`);
        assert.equal(res.status, 404, `Expected 404 for ${p}, got ${res.status}`);
      }

      for (const bad of ['/%ZZ', '/%00']) {
        const res = await fetch(`${rootSrv.baseUrl}${bad}`);
        assert.equal(res.status, 400, `Expected 400 for ${bad}, got ${res.status}`);
      }

      // MIME types & Range support on real workspace audio asset
      const musicDir = path.join(WORKSPACE_ROOT, 'Day Night Website', 'assets', 'music');
      const mp3File = fs.readdirSync(musicDir).find((f) => f.endsWith('.mp3'));
      assert.ok(mp3File, 'Expected at least one .mp3 asset in Day Night Website/assets/music');
      const mp3Res = await fetch(
        `${rootSrv.baseUrl}/Day%20Night%20Website/assets/music/${encodeURIComponent(mp3File)}`,
        { headers: { Range: 'bytes=0-127' } }
      );
      assert.equal(mp3Res.status, 206);
      assert.equal(mp3Res.headers.get('content-type'), 'audio/mpeg');
      assert.match(mp3Res.headers.get('content-range') || '', /^bytes 0-127\/\d+$/);
      const mp3Chunk = new Uint8Array(await mp3Res.arrayBuffer());
      assert.equal(mp3Chunk.byteLength, 128);
    } finally {
      await Promise.all([rootSrv.close(), dnSrv.close(), hbSrv.close()]);
    }
  });

  test('static-netlify-server.mjs parses custom temp-dir netlify.toml (/tests/* block, :splat, MIME types)', async () => {
    const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dw-e2e-toml-'));
    let srv = null;
    try {
      await fsp.mkdir(path.join(tmpDir, 'tests'), { recursive: true });
      await fsp.writeFile(path.join(tmpDir, 'tests', 'secret.txt'), 'secret-data', 'utf8');
      await fsp.writeFile(path.join(tmpDir, 'hello.html'), '<h1>Hello</h1>', 'utf8');
      await fsp.writeFile(path.join(tmpDir, 'mod.mjs'), 'export const x = 1;', 'utf8');
      await fsp.writeFile(path.join(tmpDir, 'data.json'), '{"ok":true}', 'utf8');
      await fsp.writeFile(
        path.join(tmpDir, 'netlify.toml'),
        `
[build]
  publish = "."

[[redirects]]
  from = "/tests/*"
  to = "/404.html"
  status = 404
  force = true

[[redirects]]
  from = "/alias/*"
  to = "/:splat"
  status = 200
  force = true

[[headers]]
  for = "/*"
  [headers.values]
    X-Custom-Header = "e2e-toml-ok"
`,
        'utf8'
      );

      const parsed = parseNetlifyToml(await fsp.readFile(path.join(tmpDir, 'netlify.toml'), 'utf8'));
      assert.equal(parsed.redirects.length, 2);
      assert.equal(parsed.headers[0].values['X-Custom-Header'], 'e2e-toml-ok');

      srv = await startTestServer({ rootDir: tmpDir });

      const blocked = await fetch(`${srv.baseUrl}/tests/secret.txt`);
      assert.equal(blocked.status, 404);

      const htmlRes = await fetch(`${srv.baseUrl}/hello.html`);
      assert.equal(htmlRes.status, 200);
      assert.equal(htmlRes.headers.get('x-custom-header'), 'e2e-toml-ok');
      assert.match(htmlRes.headers.get('content-type') || '', /text\/html/);

      const splatRes = await fetch(`${srv.baseUrl}/alias/mod.mjs`);
      assert.equal(splatRes.status, 200);
      assert.match(splatRes.headers.get('content-type') || '', /application\/javascript/);

      const jsonRes = await fetch(`${srv.baseUrl}/data.json`);
      assert.equal(jsonRes.status, 200);
      assert.match(jsonRes.headers.get('content-type') || '', /application\/json/);
    } finally {
      if (srv) await srv.close();
      await fsp.rm(tmpDir, { recursive: true, force: true });
    }
  });

  test('static-netlify-server.mjs isolates @netlify/blobs, rateBuckets, and Netlify.env across concurrent servers', async () => {
    const s1 = await startTestServer({ mode: 'root', env: { CONTEXT: 'production' } });
    const s2 = await startTestServer({ mode: 'root', env: { CONTEXT: 'deploy-preview' } });

    try {
      const post1 = await fetch(`${s1.baseUrl}/api/records`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'PlayerOne',
          score: 1200,
          maxTile: 128,
          theme: 'obsidian',
          recordRun: true
        })
      });
      assert.equal(post1.status, 200);
      assert.equal(post1.headers.get('cache-control'), 'no-store');
      const body1 = await post1.json();
      assert.equal(body1.ok, true);
      assert.equal(body1.records.length, 1);

      // Verify /.netlify/functions/records also sees s1's blob
      const fnGet1 = await fetch(`${s1.baseUrl}/.netlify/functions/records`);
      assert.equal(fnGet1.status, 200);
      const fnBody1 = await fnGet1.json();
      assert.equal(fnBody1.records.length, 1);
      assert.equal(fnBody1.records[0].username, 'PlayerOne');

      // s2 must have zero records (complete blobs isolation)
      const get2 = await fetch(`${s2.baseUrl}/api/records`);
      assert.equal(get2.status, 200);
      const body2 = await get2.json();
      assert.equal(body2.records.length, 0);

      // s1 used prod getStore, s2 used deploy getDeployStore (via Netlify.env.get('CONTEXT'))
      assert.ok(Object.keys(s1.blobsStore.snapshot()).some((k) => k.startsWith('prod:')));
      const post2Check = await fetch(`${s2.baseUrl}/api/records`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'PlayerTwo',
          score: 400,
          maxTile: 32,
          theme: 'athenia',
          recordRun: true
        })
      });
      assert.equal(post2Check.status, 200);
      assert.ok(Object.keys(s2.blobsStore.snapshot()).some((k) => k.startsWith('deploy:')));

      // Exhaust s1 POST rate limit (12/min -> 1 already used, 11 more = 200, 13th = 429)
      for (let i = 0; i < 11; i += 1) {
        const r = await fetch(`${s1.baseUrl}/api/records`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: 'PlayerOne',
            score: 1200 + i,
            maxTile: 128,
            theme: 'obsidian'
          })
        });
        assert.equal(r.status, 200);
      }
      const rateLimited = await fetch(`${s1.baseUrl}/api/records`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'PlayerOne',
          score: 1300,
          maxTile: 128,
          theme: 'obsidian'
        })
      });
      assert.equal(rateLimited.status, 429);

      // s2 rateBuckets must be completely unaffected
      const s2Allowed = await fetch(`${s2.baseUrl}/api/records`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'PlayerTwo',
          score: 500,
          maxTile: 64,
          theme: 'athenia'
        })
      });
      assert.equal(s2Allowed.status, 200);

      // resetFunctions() resets s1 rateBuckets while keeping s1 blobsStore intact
      s1.resetFunctions();
      const s1AfterReset = await fetch(`${s1.baseUrl}/api/records`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'PlayerOne',
          score: 1400,
          maxTile: 256,
          theme: 'obsidian'
        })
      });
      assert.equal(s1AfterReset.status, 200);
      const afterResetJson = await s1AfterReset.json();
      assert.equal(afterResetJson.records[0].bestScore, 1400);

      // Fault injection test
      s1.blobsStore.setFault('get', new Error('Simulated blob outage'));
      const faultRes = await fetch(`${s1.baseUrl}/api/records`);
      assert.equal(faultRes.status, 503);
      s1.blobsStore.setFault('get', null);
      const recoveredRes = await fetch(`${s1.baseUrl}/api/records`);
      assert.equal(recoveredRes.status, 200);
    } finally {
      await Promise.all([s1.close(), s2.close()]);
    }
  });

  test('chrome-cdp.mjs & assertions.mjs handle viewports, CSP-safe clock mock, inputs, errors, FPS, heap, and cleanup', async () => {
    const fixture = await startFixtureHttpServer();
    const session = await launchChromeSession();
    const userDataDir = session.userDataDir;

    try {
      const page = await session.newPage({ viewport: 'desktop' });
      assert.ok(fs.existsSync(userDataDir), 'Chrome userDataDir should exist while session is open');

      // Clock mock under strict CSP (script-src 'self'), frozen first
      const frozenIso = '2026-04-15T12:30:00.000Z';
      await page.setClockMock(frozenIso, { freeze: true });
      await page.goto(`${fixture.baseUrl}/index.html`);

      await assertPageHealthy(page, {}, 'fixture desktop');

      const clockCheck = await page.evaluate(() => {
        const d1 = new Date();
        const dArg = new Date(2020, 0, 1);
        const callStr = Date();
        const formatted = new Intl.DateTimeFormat('en-US', {
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC'
        }).format(d1);
        return {
          iso: d1.toISOString(),
          now: Date.now(),
          argYear: dArg.getFullYear(),
          isInstance: d1 instanceof Date,
          callHas2026: callStr.includes('2026'),
          formatted
        };
      });
      assert.equal(clockCheck.iso, frozenIso);
      assert.equal(clockCheck.now, Date.parse(frozenIso));
      assert.equal(clockCheck.argYear, 2020);
      assert.equal(clockCheck.isInstance, true);
      assert.equal(clockCheck.callHas2026, true);
      assert.equal(clockCheck.formatted, 'Apr 2026');

      // Date-object input preserves sub-second ms AND mocks no-arg Intl.DateTimeFormat.format/formatToParts
      const msDate = new Date('2026-12-21T23:30:00.456Z');
      await page.setClockMock(msDate, { freeze: true });
      await page.goto(`${fixture.baseUrl}/index.html`);
      const msClockCheck = await page.evaluate(() => {
        const dtf = new Intl.DateTimeFormat('en-US', {
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC'
        });
        const { format } = dtf;
        return {
          now: Date.now(),
          iso: new Date().toISOString(),
          intlNoArgs: dtf.format(),
          intlUndefined: dtf.format(undefined),
          intlDestructured: format(),
          intlPartsNoArgs: dtf.formatToParts().map((p) => `${p.type}:${p.value}`),
          intlPartsUndefined: dtf.formatToParts(undefined).map((p) => `${p.type}:${p.value}`)
        };
      });
      assert.equal(msClockCheck.now, msDate.getTime());
      assert.equal(msClockCheck.iso, '2026-12-21T23:30:00.456Z');
      assert.equal(msClockCheck.intlNoArgs, 'Dec 2026');
      assert.equal(msClockCheck.intlUndefined, 'Dec 2026');
      assert.equal(msClockCheck.intlDestructured, 'Dec 2026');
      assert.ok(msClockCheck.intlPartsNoArgs.includes('month:Dec'));
      assert.ok(msClockCheck.intlPartsNoArgs.includes('year:2026'));
      assert.ok(msClockCheck.intlPartsUndefined.includes('month:Dec'));
      assert.ok(msClockCheck.intlPartsUndefined.includes('year:2026'));

      // Advancing clock mock (freeze: false)
      await page.setClockMock('2026-06-01T08:00:00.000Z', { freeze: false });
      await page.goto(`${fixture.baseUrl}/index.html`);
      const tBefore = await page.evaluate(() => Date.now());
      await new Promise((r) => setTimeout(r, 80));
      const tAfter = await page.evaluate(() => Date.now());
      assert.ok(tAfter > tBefore, `Expected advancing clock mock: ${tAfter} > ${tBefore}`);

      // Clock mock persists across client navigation
      await Promise.all([
        page.waitFor(() => window.location.pathname === '/page2.html' && typeof window.__p2Iso === 'string', 5000),
        page.click('#nav')
      ]);
      const p2Iso = await page.evaluate(() => window.__p2Iso);
      assert.ok(p2Iso.startsWith('2026-06-01T'), `Expected 2026-06-01 after nav, got ${p2Iso}`);

      // Clear clock mock -> restores real year for Date and Intl.DateTimeFormat
      await page.setClockMock(null);
      await page.goto(`${fixture.baseUrl}/index.html`);
      const realClock = await page.evaluate(() => ({
        dateYear: new Date().getFullYear(),
        intlYear: new Intl.DateTimeFormat('en-US', { year: 'numeric' }).format()
      }));
      assert.equal(realClock.dateYear, new Date().getFullYear());
      assert.equal(realClock.intlYear, String(new Date().getFullYear()));

      // Viewports & media queries
      const desktopMq = await page.evaluate(() => ({
        w: window.innerWidth,
        h: window.innerHeight,
        landscape: window.matchMedia('(orientation: landscape)').matches,
        fine: window.matchMedia('(pointer: fine)').matches
      }));
      assert.equal(desktopMq.w, 1440);
      assert.equal(desktopMq.h, 900);
      assert.equal(desktopMq.landscape, true);
      assert.equal(desktopMq.fine, true);

      await page.setViewport('tablet');
      const tabletMq = await page.evaluate(() => ({
        w: window.innerWidth,
        h: window.innerHeight,
        portrait: window.matchMedia('(orientation: portrait)').matches,
        coarse: window.matchMedia('(pointer: coarse)').matches
      }));
      assert.equal(tabletMq.w, 820);
      assert.equal(tabletMq.h, 1180);
      assert.equal(tabletMq.portrait, true);
      assert.equal(tabletMq.coarse, true);

      await page.setViewport('phoneCompact');
      const pcMq = await page.evaluate(() => ({
        w: window.innerWidth,
        h: window.innerHeight,
        portrait: window.matchMedia('(orientation: portrait)').matches,
        coarse: window.matchMedia('(pointer: coarse)').matches
      }));
      assert.equal(pcMq.w, 375);
      assert.equal(pcMq.h, 667);
      assert.equal(pcMq.portrait, true);
      assert.equal(pcMq.coarse, true);

      await page.setViewport('phonePortrait');
      const ppMq = await page.evaluate(() => ({
        w: window.innerWidth,
        h: window.innerHeight,
        portrait: window.matchMedia('(orientation: portrait)').matches,
        coarse: window.matchMedia('(pointer: coarse)').matches
      }));
      assert.equal(ppMq.w, 390);
      assert.equal(ppMq.h, 844);
      assert.equal(ppMq.portrait, true);
      assert.equal(ppMq.coarse, true);

      await page.setViewport('phoneLandscape');
      const plMq = await page.evaluate(() => ({
        w: window.innerWidth,
        h: window.innerHeight,
        landscape: window.matchMedia('(orientation: landscape)').matches,
        coarse: window.matchMedia('(pointer: coarse)').matches
      }));
      assert.equal(plMq.w, 844);
      assert.equal(plMq.h, 390);
      assert.equal(plMq.landscape, true);
      assert.equal(plMq.coarse, true);

      // Inputs: click, tapSelector, tap, type, pressKey, waitFor
      await page.setViewport('desktop');
      await page.goto(`${fixture.baseUrl}/index.html`);
      await page.click('#btn');
      await page.tapSelector('#btn');
      const btnCenter = await page.evaluate(() => {
        const r = document.getElementById('btn').getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await page.tap(btnCenter.x, btnCenter.y);
      await page.type('#txt', 'hi');
      await page.waitFor(() => document.getElementById('txt').value === 'hi');
      await page.click('#btn');
      await page.pressKey('e');
      const events = await page.evaluate(() => window.__events);
      assert.ok(events.includes('pointerdown:mouse'));
      assert.ok(events.includes('touchstart'));
      assert.ok(events.includes('click'));
      assert.ok(events.includes('keydown:e'));

      // localStorage helpers
      await page.setLocalStorage({ k1: 'v1', k2: 'v2' });
      assert.equal(await page.getLocalStorage('k1'), 'v1');
      assert.deepEqual(await page.getLocalStorage(), { k1: 'v1', k2: 'v2' });
      await page.clearLocalStorage();
      assert.equal(await page.getLocalStorage('k1'), null);

      // FPS & Heap
      const fpsMetrics = await page.measureFPS(300);
      assert.ok(fpsMetrics.frameCount >= 5);
      assert.ok(fpsMetrics.elapsedMs >= 250);
      assertFpsWithinBounds(fpsMetrics, { minFps: 15, maxAvgFrameMs: 80, maxP95FrameMs: 120 });
      assertFpsSmooth(fpsMetrics, { minFps: 15, maxAvgFrameMs: 80, maxP95FrameMs: 120 });

      const heapBefore = await page.getHeapUsedBytes();
      assert.ok(Number.isFinite(heapBefore) && heapBefore > 0);
      assertNoMemoryLeak(heapBefore, heapBefore + 1024);

      // Positive element/icon assertions
      await assertElementVisible(page, '#btn', 'button visible');
      await assertInViewport(page, '#btn', 'button in viewport');
      await assertStrictlyInViewport(page, '#btn', 'button strictly in viewport');
      await assertElementsDoNotOverlap(page, '#btn', '#nav', 'btn and nav non-overlapping');
      await assertNoClippedIcon(page, '#icon-box', '#icon', 'unclipped icon');

      // Negative element/icon/overflow assertions
      await assert.rejects(() => assertElementVisible(page, '#hidden-box'), /display: none/);
      await assert.rejects(() => assertInViewport(page, '#offscreen-box'), /outside viewport/);
      await assert.rejects(() => assertStrictlyInViewport(page, '#offscreen-box'), /outside strict viewport/);
      await assert.rejects(() => assertElementsDoNotOverlap(page, '#clipped-box', '#clipped-icon'), /overlap/);
      await assert.rejects(() => assertNoClippedIcon(page, '#clipped-box', '#clipped-icon'), /smaller|clipped/);

      assert.throws(() => assertSecurityHeaders({}, { 'X-Frame-Options': 'SAMEORIGIN' }), /Missing expected/);
      assert.throws(() => assertFpsWithinBounds({ fps: 5, avgFrameMs: 200, p95FrameMs: 250 }, { minFps: 30 }), /below minimum/);
      assert.throws(() => assertFpsSmooth({ fps: 60, avgFrameMs: 16, p95FrameMs: 20, droppedFrames: 10 }, { maxDroppedFrames: 2 }), /droppedFrames/);
      assert.throws(() => assertNoMemoryLeak(10_000_000, 40_000_000), /Potential memory leak/);
      assert.throws(
        () => assertNoMemoryLeak(1 * 1024 * 1024, 25 * 1024 * 1024, { maxGrowthBytes: 25 * 1024 * 1024, maxGrowthRatio: 0.9 }),
        /Potential memory leak/
      );
      assert.throws(
        () => assertNoMemoryLeak(1024 * 1024 * 1024, 1.49 * 1024 * 1024 * 1024),
        /Potential memory leak/
      );
      assert.doesNotThrow(() => assertNoMemoryLeak(1_500_000, 3_500_000));

      await page.goto(`${fixture.baseUrl}/overflow.html`);
      await assert.rejects(() => assertNoHorizontalOverflow(page), /Horizontal overflow/);

      // Error capture positive/negative on /bad.html
      page.clearCapturedErrors();
      await page.goto(`${fixture.baseUrl}/bad.html`);
      await page.waitFor(
        () => true,
        100
      );
      await new Promise((r) => setTimeout(r, 250));

      assert.ok(page.getConsoleErrors().length >= 1, 'Expected console error capture');
      assert.ok(page.getPageErrors().length >= 1, 'Expected page error capture');
      const failedReqs = page.getFailedRequests();
      assert.ok(failedReqs.some((r) => r.status === 404), 'Expected 404 request capture');
      assert.ok(failedReqs.some((r) => r.failed === true), 'Expected loadingFailed capture');

      assert.throws(() => assertZeroConsoleErrors(page), /Expected 0 console errors/);
      assert.throws(() => assertZeroUnexpectedFailedRequests(page), /Expected 0 unexpected failed requests/);
      assert.throws(() => assertNoUnexpectedErrors(page), /Expected 0/);

      page.clearCapturedErrors();
      assert.equal(page.getConsoleErrors().length, 0);
      assert.equal(page.getPageErrors().length, 0);
      assert.equal(page.getFailedRequests().length, 0);
    } finally {
      await session.close();
      await fixture.close();
    }

    assert.equal(fs.existsSync(userDataDir), false, 'userDataDir must be deleted after session.close()');
  });

  test('chrome-cdp.mjs emergencySyncCleanup removes userDataDir and Chrome process on abrupt process.exit(1)', async () => {
    const cdpModuleUrl = pathToFileURL(
      path.resolve(import.meta.dirname, 'lib', 'chrome-cdp.mjs')
    ).href;
    const childCode = `
      import { launchChromeSession } from ${JSON.stringify(cdpModuleUrl)};
      const session = await launchChromeSession();
      const page = await session.newPage();
      await page.evaluate(() => 1 + 1);
      process.stdout.write(JSON.stringify({ userDataDir: session.userDataDir, chromePid: session.chromePid }) + '\\n');
      process.exit(1);
    `;

    const result = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, ['--input-type=module', '-e', childCode], {
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true
      });
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (d) => {
        stdout += d.toString('utf8');
      });
      child.stderr.on('data', (d) => {
        stderr += d.toString('utf8');
      });
      child.on('error', reject);
      child.on('close', (code) => {
        resolve({ code, stdout, stderr });
      });
    });

    assert.equal(result.code, 1, `Expected abrupt child exit code 1, stderr: ${result.stderr}`);
    const parsed = JSON.parse(result.stdout.trim().split(/\r?\n/).pop());
    assert.ok(parsed.userDataDir, 'Child should emit userDataDir');
    assert.ok(Number.isInteger(parsed.chromePid) && parsed.chromePid > 0, 'Child should emit chromePid');

    const childDirName = path.basename(parsed.userDataDir);
    assert.ok(
      childDirName.startsWith('dw-e2e-chrome-'),
      `Expected child userDataDir to use dw-e2e-chrome-* prefix, got ${parsed.userDataDir}`
    );
    assert.equal(
      fs.existsSync(parsed.userDataDir),
      false,
      `Emergency cleanup left Chrome temp dir behind: ${parsed.userDataDir}`
    );
    assert.equal(
      fs.readdirSync(os.tmpdir()).includes(childDirName),
      false,
      `Child temp dir ${childDirName} still present in os.tmpdir()`
    );

    // Verify Chrome PID is terminated
    let pidAlive = true;
    try {
      process.kill(parsed.chromePid, 0);
    } catch {
      pidAlive = false;
    }
    assert.equal(pidAlive, false, `Stray Chrome process still alive at PID ${parsed.chromePid}`);

    if (process.platform === 'win32') {
      const tasklistOut = execFileSync(
        'tasklist',
        ['/FI', `PID eq ${parsed.chromePid}`, '/FO', 'CSV', '/NH'],
        { encoding: 'utf8', windowsHide: true }
      );
      assert.equal(
        tasklistOut.includes(String(parsed.chromePid)),
        false,
        `tasklist still reports Chrome PID ${parsed.chromePid}: ${tasklistOut}`
      );
    }
  });
});
