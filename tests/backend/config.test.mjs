import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function parseTomlViaPython(relPath) {
  const fullPath = path.join(ROOT_DIR, relPath);
  const out = execFileSync(
    'python',
    [
      '-c',
      'import json, pathlib, sys, tomllib; print(json.dumps(tomllib.loads(pathlib.Path(sys.argv[1]).read_text("utf-8"))))',
      fullPath
    ],
    { encoding: 'utf-8' }
  );
  return JSON.parse(out);
}

function createSwSandbox(origin, initialCacheNames = []) {
  const listeners = new Map();
  const store = new Map(initialCacheNames.map((name) => [name, new Map()]));
  const sandbox = {
    URL,
    Request,
    Response,
    Promise,
    caches: {
      async open(name) {
        if (!store.has(name)) store.set(name, new Map());
        const bucket = store.get(name);
        return {
          async addAll(urls) {
            for (const u of urls) {
              bucket.set(new URL(u, origin).href, new Response('precached', { status: 200 }));
            }
          },
          async put(req, res) {
            const key = typeof req === 'string' ? new URL(req, origin).href : req.url;
            bucket.set(key, res);
          }
        };
      },
      async keys() {
        return Array.from(store.keys());
      },
      async delete(name) {
        return store.delete(name);
      },
      async match(req, opts = {}) {
        const reqUrl = typeof req === 'string' ? new URL(req, origin) : new URL(req.url, origin);
        for (const bucket of store.values()) {
          if (bucket.has(reqUrl.href)) return bucket.get(reqUrl.href);
          if (opts.ignoreSearch) {
            for (const [k, v] of bucket.entries()) {
              const ku = new URL(k);
              if (ku.origin === reqUrl.origin && ku.pathname === reqUrl.pathname) return v;
            }
          }
        }
        return undefined;
      }
    },
    fetch: async () => new Response('ok', { status: 200 }),
    self: {
      location: { origin },
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
      addEventListener(type, fn) {
        listeners.set(type, fn);
      }
    }
  };
  return { sandbox, listeners, store };
}

function dispatchFetch(listeners, url, { method = 'GET', mode = 'cors' } = {}) {
  const fetchHandler = listeners.get('fetch');
  assert.equal(typeof fetchHandler, 'function', 'Service worker must register a fetch listener');
  let respondedWith = null;
  const event = {
    request: { url, method, mode },
    respondWith(promise) {
      respondedWith = promise;
    }
  };
  fetchHandler(event);
  return respondedWith;
}

test('netlify.toml (root): valid TOML with /api/cards, /tests/* 404, CORP cross-origin, no-store, and hardened CSP', () => {
  const cfg = parseTomlViaPython('netlify.toml');
  assert.equal(cfg.build.publish, '.');
  assert.equal(cfg.build.functions, 'netlify/functions');

  const redirects = cfg.redirects || [];
  assert.ok(redirects.some((r) => r.from === '/api/records' && r.to === '/.netlify/functions/records' && r.status === 200 && r.force === true));
  assert.ok(redirects.some((r) => r.from === '/api/cards' && r.to === '/.netlify/functions/cards' && r.status === 200 && r.force === true));
  assert.ok(redirects.some((r) => r.from === '/tests/*' && r.to === '/404.html' && r.status === 404 && r.force === true));
  assert.ok(redirects.some((r) => r.from === '/netlify/*' && r.to === '/404.html' && r.status === 404 && r.force === true));

  const headersByFor = new Map((cfg.headers || []).map((h) => [h.for, h.values]));
  assert.equal(headersByFor.get('/api/*')['Cache-Control'], 'no-store');
  assert.equal(headersByFor.get('/api/cards')['Cross-Origin-Resource-Policy'], 'cross-origin');
  assert.match(headersByFor.get('/sw.js')['Cache-Control'], /max-age=0/);

  const dnCsp = headersByFor.get('/Day Night Website/*')['Content-Security-Policy'];
  assert.match(dnCsp, /script-src 'self'(?!\s*'unsafe-inline')/);
  assert.match(dnCsp, /form-action 'self'/);

  const hbCsp = headersByFor.get('/Happy Birthday Website/*')['Content-Security-Policy'];
  assert.match(hbCsp, /script-src 'self'(?!\s*'unsafe-inline')/);
  assert.match(hbCsp, /form-action 'self'/);
  assert.match(hbCsp, /connect-src[^;]*https:\/\/museum-frontend-1305\.netlify\.app/);
});

test('Day Night Website/netlify.toml: valid TOML, /api/* 404 before SPA fallback, and strict security headers', () => {
  const cfg = parseTomlViaPython('Day Night Website/netlify.toml');
  const redirects = cfg.redirects || [];
  const apiIdx = redirects.findIndex((r) => r.from === '/api/*' && r.status === 404 && r.force === true);
  const spaIdx = redirects.findIndex((r) => r.from === '/*' && r.status === 200);
  assert.ok(apiIdx >= 0 && spaIdx > apiIdx, '/api/* 404 rule must precede /* SPA fallback');

  const h = (cfg.headers || []).find((x) => x.for === '/*')?.values;
  assert.ok(h);
  assert.ok(h['Permissions-Policy']);
  assert.ok(h['Strict-Transport-Security']);
  assert.ok(h['Cross-Origin-Opener-Policy']);
  assert.equal(h['Cross-Origin-Resource-Policy'], 'same-origin');
  assert.match(h['Content-Security-Policy'], /script-src 'self'(?!\s*'unsafe-inline')/);
  assert.match(h['Content-Security-Policy'], /https:\/\/api\.open-meteo\.com/);
});

test('Happy Birthday Website/netlify.toml: valid TOML, /api/* 404 before SPA fallback, and strict CSP allowing museum API', () => {
  const cfg = parseTomlViaPython('Happy Birthday Website/netlify.toml');
  const redirects = cfg.redirects || [];
  const apiIdx = redirects.findIndex((r) => r.from === '/api/*' && r.status === 404 && r.force === true);
  const spaIdx = redirects.findIndex((r) => r.from === '/*' && r.status === 200);
  assert.ok(apiIdx >= 0 && spaIdx > apiIdx, '/api/* 404 rule must precede /* SPA fallback');

  const h = (cfg.headers || []).find((x) => x.for === '/*')?.values;
  assert.ok(h);
  assert.ok(h['Permissions-Policy']);
  assert.ok(h['Strict-Transport-Security']);
  assert.ok(h['Cross-Origin-Opener-Policy']);
  assert.equal(h['Cross-Origin-Resource-Policy'], 'same-origin');
  assert.match(h['Content-Security-Policy'], /script-src 'self'(?!\s*'unsafe-inline')/);
  assert.match(h['Content-Security-Policy'], /connect-src 'self' https:\/\/museum-frontend-1305\.netlify\.app/);
});

test('Service Workers (all 3): bumped CACHE_NAME and bypasses /api/*, /.netlify/*, /tests/*, and foreign origins', async () => {
  const specs = [
    {
      file: 'sw.js',
      origin: 'https://museum-frontend-1305.netlify.app',
      oldCache: 'daily-websites-museum-v5.2',
      expectedCache: 'daily-websites-museum-v5.3',
      handleOpenMeteo: false
    },
    {
      file: 'Day Night Website/sw.js',
      origin: 'https://clock-time-1305.netlify.app',
      oldCache: 'clocktime33-offline-v4.3',
      expectedCache: 'clocktime33-offline-v4.4',
      handleOpenMeteo: true
    },
    {
      file: 'Happy Birthday Website/sw.js',
      origin: 'https://birthday-magic-1305.netlify.app',
      oldCache: 'birthday-magic-offline-v4.3',
      expectedCache: 'birthday-magic-offline-v4.4',
      handleOpenMeteo: false
    }
  ];

  for (const spec of specs) {
    const code = fs.readFileSync(path.join(ROOT_DIR, spec.file), 'utf-8');
    assert.equal(code.includes(spec.oldCache), false, `${spec.file} must bump CACHE_NAME past ${spec.oldCache}`);
    assert.equal(code.includes(spec.expectedCache), true, `${spec.file} must define ${spec.expectedCache}`);

    const { sandbox, listeners, store } = createSwSandbox(spec.origin, [spec.oldCache]);
    vm.runInNewContext(code, sandbox, { filename: spec.file });

    const waitPromises = [];
    const makeLifecycleEvent = () => ({ waitUntil(p) { waitPromises.push(p); } });
    const installHandler = listeners.get('install');
    const activateHandler = listeners.get('activate');
    assert.equal(typeof installHandler, 'function', `${spec.file} must register an install listener`);
    assert.equal(typeof activateHandler, 'function', `${spec.file} must register an activate listener`);
    installHandler(makeLifecycleEvent());
    await Promise.all(waitPromises.splice(0));
    activateHandler(makeLifecycleEvent());
    await Promise.all(waitPromises.splice(0));
    assert.deepEqual(
      Array.from(store.keys()),
      [spec.expectedCache],
      `${spec.file} activate must purge ${spec.oldCache} while retaining ${spec.expectedCache}`
    );

    const bypassPaths = [
      `${spec.origin}/api/records`,
      `${spec.origin}/api/cards?id=abc12345`,
      `${spec.origin}/.netlify/functions/cards`,
      `${spec.origin}/Day%20Night%20Website/api/ping`,
      `${spec.origin}/Happy%20Birthday%20Website/api/ping`,
      `${spec.origin}/tests/backend/records.test.mjs`,
      'https://evil.example/payload.js'
    ];
    for (const url of bypassPaths) {
      const res = dispatchFetch(listeners, url);
      assert.equal(res, null, `${spec.file} must bypass ${url}`);
    }

    if (spec.handleOpenMeteo) {
      const meteo = dispatchFetch(listeners, 'https://api.open-meteo.com/v1/forecast?latitude=10');
      assert.ok(meteo instanceof Promise, `${spec.file} must handle api.open-meteo.com requests`);

      const geo = dispatchFetch(listeners, 'https://geocoding-api.open-meteo.com/v1/search?name=Hanoi');
      assert.ok(geo instanceof Promise, `${spec.file} must handle geocoding-api.open-meteo.com requests`);

      const spoofedMeteo = dispatchFetch(listeners, 'https://open-meteo.com.evil.example/api/cards');
      assert.equal(spoofedMeteo, null, `${spec.file} must NOT intercept spoofed open-meteo.com.evil.example`);

      const spoofedMeteoPrefix = dispatchFetch(listeners, 'https://evil-open-meteo.com/v1/forecast');
      assert.equal(spoofedMeteoPrefix, null, `${spec.file} must NOT intercept spoofed evil-open-meteo.com`);
    }

    const staticAsset = dispatchFetch(listeners, `${spec.origin}/index.html`, { mode: 'navigate' });
    assert.ok(staticAsset instanceof Promise, `${spec.file} must serve static/navigation requests`);
  }
});
