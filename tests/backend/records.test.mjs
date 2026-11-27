import test from 'node:test';
import assert from 'node:assert/strict';
import { setEnvironmentContext } from '@netlify/blobs';
import defaultHandler, { createHandler } from '../../netlify/functions/records.mjs';
import { createMemoryStore, createThrowingStore, makeJsonRequest, sha256Hex } from './_helpers.mjs';

const BASE_URL = 'https://museum-frontend-1305.netlify.app/api/records';

test('records: GET returns 200 with ok:true and security headers on empty store', async () => {
  const store = createMemoryStore();
  const handler = createHandler({ getStoreFn: () => store });

  const res = await handler(new Request(BASE_URL, { method: 'GET' }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');

  const body = await res.json();
  assert.equal(body.ok, true);
  assert.deepEqual(body.records, []);
  assert.equal(body.totalUsers, 0);
  assert.equal(body.maxUsers, 100);
});

test('records: POST creates, updates with matching PIN, and preserves game-2048.js record shape', async () => {
  const store = createMemoryStore();
  const handler = createHandler({ getStoreFn: () => store });
  const pinHash = sha256Hex('1234');

  // Exact game-2048.js payload shape (omits _hp_trap)
  const res1 = await handler(
    makeJsonRequest(
      BASE_URL,
      {
        username: 'Alice',
        pinHash,
        score: 1200,
        maxTile: 256,
        theme: 'obsidian',
        recordRun: true
      },
      {
        headers: {
          Origin: 'https://museum-frontend-1305.netlify.app',
          'Sec-Fetch-Site': 'same-origin'
        }
      }
    )
  );
  assert.equal(res1.status, 200);
  const body1 = await res1.json();
  assert.equal(body1.ok, true);
  assert.equal(body1.records.length, 1);
  assert.equal(body1.records[0].username, 'Alice');
  assert.equal(body1.records[0].bestScore, 1200);
  assert.equal(body1.records[0].totalScore, 1200);
  assert.equal(body1.records[0].gamesPlayed, 1);
  assert.equal(body1.records[0].bestTile, 256);
  assert.equal(body1.records[0].lastTheme, 'obsidian');
  assert.equal(body1.records[0].hasPin, true);
  assert.equal('pinHash' in body1.records[0], false);

  // Update with empty _hp_trap and matching PIN (case-insensitive username)
  const res2 = await handler(
    makeJsonRequest(BASE_URL, {
      username: 'alice',
      pinHash,
      score: 2400,
      maxTile: 512,
      theme: 'ultima',
      recordRun: true,
      _hp_trap: ''
    })
  );
  assert.equal(res2.status, 200);
  const body2 = await res2.json();
  assert.equal(body2.ok, true);
  assert.equal(body2.user.bestScore, 2400);
  assert.equal(body2.user.totalScore, 3600);
  assert.equal(body2.user.gamesPlayed, 2);
  assert.equal(body2.user.bestTile, 512);
  assert.equal(body2.user.lastTheme, 'ultima');

  const resGet = await handler(new Request(BASE_URL, { method: 'GET' }));
  assert.equal(resGet.status, 200);
  const bodyGet = await resGet.json();
  assert.equal(bodyGet.ok, true);
  assert.equal(bodyGet.totalUsers, 1);
  assert.equal(bodyGet.records[0].bestScore, 2400);
});

test('records: POST rejects wrong PIN with 403', async () => {
  const store = createMemoryStore();
  const handler = createHandler({ getStoreFn: () => store });
  const pin1 = sha256Hex('1111');
  const pin2 = sha256Hex('2222');

  await handler(
    makeJsonRequest(BASE_URL, {
      username: 'Bob',
      pinHash: pin1,
      score: 500,
      maxTile: 64,
      theme: 'athenia',
      recordRun: true
    })
  );

  const res = await handler(
    makeJsonRequest(BASE_URL, {
      username: 'Bob',
      pinHash: pin2,
      score: 900,
      maxTile: 128,
      theme: 'athenia',
      recordRun: true
    })
  );
  assert.equal(res.status, 403);
  const body = await res.json();
  assert.equal(body.ok, false);
});

test('records: blocks cross-site Sec-Fetch-Site, foreign Origin, and _hp_trap with 403', async () => {
  const store = createMemoryStore();
  const handler = createHandler({ getStoreFn: () => store });

  const rCrossGet = await handler(
    new Request(BASE_URL, {
      method: 'GET',
      headers: { 'Sec-Fetch-Site': 'cross-site' }
    })
  );
  assert.equal(rCrossGet.status, 403);
  assert.equal((await rCrossGet.json()).ok, false);

  const rCrossPost = await handler(
    makeJsonRequest(
      BASE_URL,
      { username: 'Alice', score: 10 },
      { headers: { 'Sec-Fetch-Site': 'cross-site', Origin: 'https://museum-frontend-1305.netlify.app' } }
    )
  );
  assert.equal(rCrossPost.status, 403);

  const rForeignOrigin = await handler(
    makeJsonRequest(
      BASE_URL,
      { username: 'Alice', score: 10 },
      { headers: { Origin: 'https://evil.example' } }
    )
  );
  assert.equal(rForeignOrigin.status, 403);

  const rNullOrigin = await handler(
    new Request(BASE_URL, {
      method: 'GET',
      headers: { Origin: 'null' }
    })
  );
  assert.equal(rNullOrigin.status, 403);

  const rHoneypot = await handler(
    makeJsonRequest(BASE_URL, {
      username: 'Alice',
      score: 10,
      _hp_trap: 'i-am-a-bot'
    })
  );
  assert.equal(rHoneypot.status, 403);
  assert.equal((await rHoneypot.json()).ok, false);
});

test('records: validates non-coercive types, bounds, unknown keys, and prototype pollution with 400', async () => {
  const store = createMemoryStore();
  const handler = createHandler({ getStoreFn: () => store });

  const badInputs = [
    '{bad json',
    '[]',
    '"just-a-string"',
    '{"__proto__":{"admin":true},"username":"Alice"}',
    '{"constructor":{},"username":"Alice"}',
    '{"prototype":{},"username":"Alice"}',
    { username: 'Alice', extraField: 'nope' },
    { username: 'A' },
    { username: 'Bad@User!' },
    { username: 'Alice', pinHash: 'not-a-sha256' },
    { username: 'Alice', score: true },
    { username: 'Alice', score: '100' },
    { username: 'Alice', score: 12.5 },
    { username: 'Alice', score: -1 },
    { username: 'Alice', score: 5_000_001 },
    { username: 'Alice', maxTile: '2048' },
    { username: 'Alice', maxTile: 3 },
    { username: 'Alice', theme: 'unknown-theme' },
    { username: 'Alice', recordRun: 'false' },
    { username: 'Alice', recordRun: 1 }
  ];

  for (const [idx, payload] of badInputs.entries()) {
    const res = await handler(
      makeJsonRequest(BASE_URL, payload, {
        headers: { 'x-nf-client-connection-ip': `198.51.100.${idx + 1}` }
      })
    );
    assert.equal(res.status, 400, `Expected 400 for payload: ${JSON.stringify(payload)}`);
    const body = await res.json();
    assert.equal(body.ok, false);
  }
});

test('records: rejects unsupported HTTP methods with 405', async () => {
  const handler = createHandler({ getStoreFn: () => createMemoryStore() });
  for (const method of ['PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
    const res = await handler(new Request(BASE_URL, { method }));
    assert.equal(res.status, 405);
    assert.equal(res.headers.get('allow'), 'GET, POST');
    assert.equal((await res.json()).ok, false);
  }
});

test('records: rejects payloads exceeding 2048 bytes with 413', async () => {
  const handler = createHandler({ getStoreFn: () => createMemoryStore() });

  const hugeHeaderRes = await handler(
    new Request(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': '3000' },
      body: JSON.stringify({ username: 'Alice', score: 10 })
    })
  );
  assert.equal(hugeHeaderRes.status, 413);

  const oversizedBody = JSON.stringify({ username: 'Alice', score: 10, padding: 'x'.repeat(2100) });
  const hugeBodyRes = await handler(makeJsonRequest(BASE_URL, oversizedBody));
  assert.equal(hugeBodyRes.status, 413);
  assert.equal(hugeBodyRes.headers.get('cache-control'), 'no-store');
  assert.equal((await hugeBodyRes.json()).ok, false);
});

test('records: enforces per-IP rate limits with 429 and Retry-After: 60', async () => {
  const handler = createHandler({ getStoreFn: () => createMemoryStore() });
  const ipHeaders = { 'x-nf-client-connection-ip': '203.0.113.10' };

  for (let i = 0; i < 12; i += 1) {
    const okRes = await handler(
      makeJsonRequest(BASE_URL, { username: 'Alice', score: i }, { headers: ipHeaders })
    );
    assert.equal(okRes.status, 200);
  }
  const limitedPost = await handler(
    makeJsonRequest(BASE_URL, { username: 'Alice', score: 99 }, { headers: ipHeaders })
  );
  assert.equal(limitedPost.status, 429);
  assert.equal(limitedPost.headers.get('retry-after'), '60');
  assert.equal((await limitedPost.json()).ok, false);

  // Separate IP can still GET up to 40/min, 41st is 429
  const getHeaders = { 'x-nf-client-connection-ip': '203.0.113.11' };
  for (let i = 0; i < 40; i += 1) {
    const okGet = await handler(new Request(BASE_URL, { method: 'GET', headers: getHeaders }));
    assert.equal(okGet.status, 200);
  }
  const limitedGet = await handler(new Request(BASE_URL, { method: 'GET', headers: getHeaders }));
  assert.equal(limitedGet.status, 429);
  assert.equal(limitedGet.headers.get('retry-after'), '60');
});

test('records: returns 503 when Blobs is unavailable or read/write throws (never wipes leaderboard)', async () => {
  // Missing Blobs environment on default export
  const savedCtx = process.env.CONTEXT;
  const savedBlobsEnv = process.env.NETLIFY_BLOBS_CONTEXT;
  const savedGlobalCtx = globalThis.netlifyBlobsContext;
  delete process.env.CONTEXT;
  delete process.env.NETLIFY_BLOBS_CONTEXT;
  delete globalThis.netlifyBlobsContext;
  try {
    const unavailRes = await defaultHandler(
      new Request(BASE_URL, {
        method: 'GET',
        headers: { 'x-nf-client-connection-ip': '198.51.100.1' }
      })
    );
    assert.equal(unavailRes.status, 503);
    assert.equal((await unavailRes.json()).ok, false);
  } finally {
    if (savedCtx !== undefined) process.env.CONTEXT = savedCtx;
    if (savedBlobsEnv !== undefined) process.env.NETLIFY_BLOBS_CONTEXT = savedBlobsEnv;
    if (savedGlobalCtx !== undefined) globalThis.netlifyBlobsContext = savedGlobalCtx;
  }

  // Throwing get on GET -> 503
  const failReadHandler = createHandler({
    getStoreFn: () => createThrowingStore({ failOnGet: true, failOnSet: false })
  });
  const resGet503 = await failReadHandler(new Request(BASE_URL, { method: 'GET' }));
  assert.equal(resGet503.status, 503);

  // Throwing get on POST -> 503 (must NOT call setJSON and wipe leaderboard)
  let setCalled = false;
  const failReadSpyHandler = createHandler({
    getStoreFn: () => ({
      async get() {
        throw new Error('Blobs transient 500');
      },
      async setJSON() {
        setCalled = true;
      }
    })
  });
  const resPostRead503 = await failReadSpyHandler(
    makeJsonRequest(BASE_URL, { username: 'Alice', score: 100 })
  );
  assert.equal(resPostRead503.status, 503);
  assert.equal(setCalled, false);

  // Throwing setJSON on POST -> 503
  const failWriteHandler = createHandler({
    getStoreFn: () => createThrowingStore({ failOnGet: false, failOnSet: true })
  });
  const resPostWrite503 = await failWriteHandler(
    makeJsonRequest(BASE_URL, { username: 'Alice', score: 100 })
  );
  assert.equal(resPostWrite503.status, 503);
});

test('records: real @netlify/blobs SDK wire roundtrip via setEnvironmentContext and mocked fetch', async (t) => {
  const savedCtx = process.env.CONTEXT;
  const savedBlobsEnv = process.env.NETLIFY_BLOBS_CONTEXT;
  const savedGlobalCtx = globalThis.netlifyBlobsContext;

  const wireStore = new Map();
  const fetchMock = t.mock.method(globalThis, 'fetch', async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init.method || (typeof input === 'object' && input.method) || 'GET').toUpperCase();
    if (method === 'GET') {
      if (!wireStore.has(url)) {
        return new Response('Not Found', { status: 404 });
      }
      return new Response(wireStore.get(url), {
        status: 200,
        headers: { 'content-type': 'application/json', etag: '"wire-1"' }
      });
    }
    if (method === 'PUT') {
      wireStore.set(url, String(init.body || ''));
      return new Response(null, { status: 200, headers: { etag: '"wire-2"' } });
    }
    return new Response('Method Not Allowed', { status: 405 });
  });

  try {
    process.env.CONTEXT = 'production';
    setEnvironmentContext({
      siteID: 'site-records-test',
      token: 'token-records-test',
      edgeURL: 'https://blobs.wire.test',
      uncachedEdgeURL: 'https://blobs.wire.test'
    });

    const postRes = await defaultHandler(
      makeJsonRequest(
        BASE_URL,
        { username: 'WirePlayer', score: 4096, maxTile: 1024, theme: 'genema', recordRun: true },
        { headers: { 'x-nf-client-connection-ip': '198.51.100.77' } }
      )
    );
    assert.equal(postRes.status, 200);
    const postData = await postRes.json();
    assert.equal(postData.ok, true);
    assert.equal(postData.records[0].username, 'WirePlayer');

    const getRes = await defaultHandler(
      new Request(BASE_URL, {
        method: 'GET',
        headers: { 'x-nf-client-connection-ip': '198.51.100.77' }
      })
    );
    assert.equal(getRes.status, 200);
    const getData = await getRes.json();
    assert.equal(getData.ok, true);
    assert.equal(getData.records[0].bestScore, 4096);
    assert.ok(fetchMock.mock.callCount() >= 3);
  } finally {
    fetchMock.mock.restore();
    if (savedCtx !== undefined) process.env.CONTEXT = savedCtx;
    else delete process.env.CONTEXT;
    if (savedBlobsEnv !== undefined) process.env.NETLIFY_BLOBS_CONTEXT = savedBlobsEnv;
    else delete process.env.NETLIFY_BLOBS_CONTEXT;
    if (savedGlobalCtx !== undefined) globalThis.netlifyBlobsContext = savedGlobalCtx;
    else delete globalThis.netlifyBlobsContext;
  }
});

test('records: bounds rateBuckets to MAX_RATE_KEYS (2000) under >2500 unique IPs without O(N^2) degradation', async () => {
  const store = createMemoryStore();
  const handler = createHandler({ getStoreFn: () => store });

  const startAll = performance.now();
  let tFirst2000 = 0;
  const totalUniqueIps = 2800;

  for (let i = 0; i < totalUniqueIps; i += 1) {
    const o3 = Math.floor(i / 256);
    const o4 = i % 256;
    const res = await handler(
      new Request(BASE_URL, {
        method: 'GET',
        headers: { 'x-nf-client-connection-ip': `198.51.${o3}.${o4}` }
      })
    );
    assert.equal(res.status, 200);
    assert.ok(handler.getRateBucketCount() <= 2000, `rateBuckets exceeded 2000 at i=${i}: ${handler.getRateBucketCount()}`);
    if (i === 1999) tFirst2000 = performance.now() - startAll;
  }

  const totalMs = performance.now() - startAll;
  const tail800Ms = totalMs - tFirst2000;

  assert.equal(handler.getRateBucketCount(), 2000);
  assert.ok(tail800Ms < 1500, `Expected bounded O(1) tail beyond 2000 IPs, got ${tail800Ms.toFixed(1)}ms`);

  // Verify an active IP amid churn is still rate-limited on 13th POST
  const activeHeaders = { 'x-nf-client-connection-ip': '203.0.113.250' };
  for (let i = 0; i < 12; i += 1) {
    const r = await handler(makeJsonRequest(BASE_URL, { username: 'ActiveUser', score: i }, { headers: activeHeaders }));
    assert.equal(r.status, 200);
  }
  const limited = await handler(makeJsonRequest(BASE_URL, { username: 'ActiveUser', score: 99 }, { headers: activeHeaders }));
  assert.equal(limited.status, 429);
});
