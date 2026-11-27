import test from 'node:test';
import assert from 'node:assert/strict';
import { setEnvironmentContext } from '@netlify/blobs';
import defaultHandler, { createHandler } from '../../netlify/functions/cards.mjs';
import { createMemoryStore, createThrowingStore, makeJsonRequest } from './_helpers.mjs';

const BASE_URL = 'https://museum-frontend-1305.netlify.app/api/cards';
const STANDALONE_ORIGIN = 'https://birthday-magic-1305.netlify.app';
const MUSEUM_ORIGIN = 'https://museum-frontend-1305.netlify.app';

test('cards: POST creates card (basic cake, special cake, no cake) -> 201 and GET retrieves -> 200', async () => {
  const store = createMemoryStore();
  const handler = createHandler({ getStoreFn: () => store });

  // 1. Basic cake with variants + palette + control chars sanitization
  const resBasic = await handler(
    makeJsonRequest(
      BASE_URL,
      {
        to: 'Lan\u0007 \u0000',
        from: 'Minh\u0001',
        age: 22,
        message: 'Chúc mừng!\r\n\u0008Mãi vui!',
        lang: 'vi',
        trackId: 'track_warm_piano',
        includeCake: true,
        cakeConfig: {
          mode: 'basic',
          tier: 'three_tier',
          base: 'strawberry_cream',
          decor: 'sparkler_gold',
          palette: 'rose-gold',
          variants: { tier: 2, base: 'berry', decor: 4 }
        }
      },
      {
        headers: {
          Origin: STANDALONE_ORIGIN,
          'Sec-Fetch-Site': 'cross-site'
        }
      }
    )
  );

  assert.equal(resBasic.status, 201);
  assert.equal(resBasic.headers.get('cache-control'), 'no-store');
  assert.equal(resBasic.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(resBasic.headers.get('access-control-allow-origin'), STANDALONE_ORIGIN);
  assert.equal(resBasic.headers.get('cross-origin-resource-policy'), 'cross-origin');

  const dataBasic = await resBasic.json();
  assert.equal(dataBasic.ok, true);
  assert.match(dataBasic.id, /^[a-zA-Z0-9_-]{8,32}$/);
  assert.equal(dataBasic.shareUrl, `${STANDALONE_ORIGIN}/?card=${dataBasic.id}`);

  // Fetch back from standalone origin
  const getRes = await handler(
    new Request(`${BASE_URL}?id=${dataBasic.id}`, {
      method: 'GET',
      headers: {
        Origin: STANDALONE_ORIGIN,
        'Sec-Fetch-Site': 'cross-site'
      }
    })
  );
  assert.equal(getRes.status, 200);
  assert.equal(getRes.headers.get('cache-control'), 'no-store');
  assert.equal(getRes.headers.get('access-control-allow-origin'), STANDALONE_ORIGIN);
  assert.equal(getRes.headers.get('cross-origin-resource-policy'), 'cross-origin');

  const getData = await getRes.json();
  assert.equal(getData.ok, true);
  assert.equal(getData.card.to, 'Lan');
  assert.equal(getData.card.from, 'Minh');
  assert.equal(getData.card.age, 22);
  assert.equal(getData.card.message, 'Chúc mừng!\nMãi vui!');
  assert.equal(getData.card.includeCake, true);
  assert.equal(getData.card.cakeConfig.mode, 'basic');
  assert.equal(getData.card.cakeConfig.specialTheme, null);
  assert.deepEqual(getData.card.cakeConfig.variants, { tier: 2, base: 'berry', decor: 4 });

  // 2. Special cake (Christmas & Tet) from museum same-origin
  for (const specialTheme of ['christmas', 'tet']) {
    const resSpecial = await handler(
      makeJsonRequest(
        BASE_URL,
        {
          to: 'Huy',
          includeCake: true,
          cakeConfig: {
            mode: 'special',
            specialTheme,
            tier: 'festive_3',
            base: 'velvet',
            decor: 'lantern_star'
          }
        },
        {
          headers: {
            Origin: MUSEUM_ORIGIN,
            'Sec-Fetch-Site': 'same-origin'
          }
        }
      )
    );
    assert.equal(resSpecial.status, 201);
    const spData = await resSpecial.json();
    assert.equal(spData.shareUrl, `${MUSEUM_ORIGIN}/Happy%20Birthday%20Website/?card=${spData.id}`);
  }

  // 3. No cake + localhost dev origin
  const resNoCake = await handler(
    makeJsonRequest(
      BASE_URL,
      { to: 'Mai', includeCake: false },
      { headers: { Origin: 'http://localhost:8888', 'Sec-Fetch-Site': 'cross-site' } }
    )
  );
  assert.equal(resNoCake.status, 201);
  assert.equal(resNoCake.headers.get('access-control-allow-origin'), 'http://localhost:8888');
});

test('cards: OPTIONS preflight returns 204 for allowlisted origins and 403 for disallowed origins', async () => {
  const handler = createHandler({ getStoreFn: () => createMemoryStore() });

  for (const origin of [STANDALONE_ORIGIN, MUSEUM_ORIGIN, 'http://localhost:8888', 'http://127.0.0.1:5173']) {
    const res = await handler(
      new Request(BASE_URL, {
        method: 'OPTIONS',
        headers: { Origin: origin, 'Sec-Fetch-Site': 'cross-site' }
      })
    );
    assert.equal(res.status, 204);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('access-control-allow-origin'), origin);
    assert.equal(res.headers.get('cross-origin-resource-policy'), 'cross-origin');
  }

  const badOpt = await handler(
    new Request(BASE_URL, {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example', 'Sec-Fetch-Site': 'cross-site' }
    })
  );
  assert.equal(badOpt.status, 403);
  assert.equal(badOpt.headers.get('cache-control'), 'no-store');
});

test('cards: enforces CORS, Sec-Fetch-Site, and _hp_trap with 403', async () => {
  const handler = createHandler({ getStoreFn: () => createMemoryStore() });

  const foreignGet = await handler(
    new Request(`${BASE_URL}?id=validCardId1`, {
      method: 'GET',
      headers: { Origin: 'https://evil.example', 'Sec-Fetch-Site': 'cross-site' }
    })
  );
  assert.equal(foreignGet.status, 403);

  const crossNoOrigin = await handler(
    makeJsonRequest(
      BASE_URL,
      { to: 'Alice' },
      { headers: { 'Sec-Fetch-Site': 'cross-site' } }
    )
  );
  assert.equal(crossNoOrigin.status, 403);

  const foreignPost = await handler(
    makeJsonRequest(
      BASE_URL,
      { to: 'Alice' },
      { headers: { Origin: 'https://other-site.netlify.app', 'Sec-Fetch-Site': 'cross-site' } }
    )
  );
  assert.equal(foreignPost.status, 403);

  const honeypot = await handler(
    makeJsonRequest(BASE_URL, { to: 'Alice', _hp_trap: 'spam-bot' })
  );
  assert.equal(honeypot.status, 403);
  assert.equal((await honeypot.json()).ok, false);
});

test('cards: validates GET id and POST schema strictly with 400', async () => {
  const handler = createHandler({ getStoreFn: () => createMemoryStore() });

  for (const badId of ['', 'short', 'bad/path!', 'a'.repeat(33)]) {
    const res = await handler(new Request(`${BASE_URL}?id=${encodeURIComponent(badId)}`, { method: 'GET' }));
    assert.equal(res.status, 400, `Expected 400 for id=${badId}`);
    assert.equal((await res.json()).ok, false);
  }

  const badBodies = [
    '{malformed',
    '[]',
    '{"__proto__":{"x":1},"to":"Alice"}',
    { to: 'Alice', unknownKey: 1 },
    { to: '' },
    { to: '   \u0000  ' },
    { to: 'a'.repeat(41) },
    { to: 'Alice', from: 'b'.repeat(41) },
    { to: 'Alice', age: '20' },
    { to: 'Alice', age: 0 },
    { to: 'Alice', age: 121 },
    { to: 'Alice', age: 20.5 },
    { to: 'Alice', message: 'm'.repeat(501) },
    { to: 'Alice', lang: 'xx' },
    { to: 'Alice', trackId: 'Invalid Track!' },
    { to: 'Alice', includeCake: 'true' },
    { to: 'Alice', includeCake: true },
    { to: 'Alice', includeCake: true, cakeConfig: 'bad' },
    {
      to: 'Alice',
      includeCake: true,
      cakeConfig: { mode: 'invalid', tier: 't1', base: 'b1', decor: 'd1' }
    },
    {
      to: 'Alice',
      includeCake: true,
      cakeConfig: { mode: 'special', specialTheme: 'halloween', tier: 't1', base: 'b1', decor: 'd1' }
    },
    {
      to: 'Alice',
      includeCake: true,
      cakeConfig: { mode: 'basic', specialTheme: 'tet', tier: 't1', base: 'b1', decor: 'd1' }
    },
    {
      to: 'Alice',
      includeCake: true,
      cakeConfig: { mode: 'basic', tier: 't1', base: 'b1', decor: 'd1', extraCakeField: 1 }
    }
  ];

  for (const [idx, payload] of badBodies.entries()) {
    const res = await handler(
      makeJsonRequest(BASE_URL, payload, {
        headers: { 'x-nf-client-connection-ip': `198.51.100.${idx + 1}` }
      })
    );
    assert.equal(res.status, 400, `Expected 400 for payload: ${JSON.stringify(payload)}`);
    assert.equal((await res.json()).ok, false);
  }
});

test('cards: returns 404 for unknown card ID and 405 for unsupported methods', async () => {
  const handler = createHandler({ getStoreFn: () => createMemoryStore() });

  const notFound = await handler(new Request(`${BASE_URL}?id=MissingCard12`, { method: 'GET' }));
  assert.equal(notFound.status, 404);
  assert.equal(notFound.headers.get('cache-control'), 'no-store');
  assert.equal((await notFound.json()).ok, false);

  for (const method of ['PUT', 'DELETE', 'PATCH']) {
    const res = await handler(new Request(BASE_URL, { method }));
    assert.equal(res.status, 405);
    assert.equal(res.headers.get('allow'), 'GET, POST, OPTIONS');
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('access-control-allow-origin'), null);

    const corsRes = await handler(
      new Request(BASE_URL, {
        method,
        headers: { Origin: STANDALONE_ORIGIN, 'Sec-Fetch-Site': 'cross-site' }
      })
    );
    assert.equal(corsRes.status, 405);
    assert.equal(corsRes.headers.get('allow'), 'GET, POST, OPTIONS');
    assert.equal(corsRes.headers.get('cache-control'), 'no-store');
    assert.equal(corsRes.headers.get('access-control-allow-origin'), STANDALONE_ORIGIN);
    assert.equal(corsRes.headers.get('cross-origin-resource-policy'), 'cross-origin');
  }
});

test('cards: gates localhost origins by deploy CONTEXT and request hostname', async () => {
  const store = createMemoryStore();
  const handler = createHandler({ getStoreFn: () => store, getDeployStoreFn: () => store });
  const savedCtx = process.env.CONTEXT;

  try {
    // 1. CONTEXT=production against production reqUrl -> rejects localhost origins with 403
    process.env.CONTEXT = 'production';
    for (const localOrigin of ['http://localhost:8888', 'http://127.0.0.1:5173']) {
      const postProd = await handler(
        makeJsonRequest(
          BASE_URL,
          { to: 'Mai' },
          { headers: { Origin: localOrigin, 'Sec-Fetch-Site': 'cross-site' } }
        )
      );
      assert.equal(postProd.status, 403, `Production reqUrl must reject ${localOrigin}`);

      const optProd = await handler(
        new Request(BASE_URL, {
          method: 'OPTIONS',
          headers: { Origin: localOrigin, 'Sec-Fetch-Site': 'cross-site' }
        })
      );
      assert.equal(optProd.status, 403, `Production OPTIONS must reject ${localOrigin}`);
    }

    // 2. CONTEXT=production against localhost reqUrl -> allows localhost origins
    const localReqRes = await handler(
      makeJsonRequest(
        'http://localhost:8888/api/cards',
        { to: 'LocalHostTest' },
        { headers: { Origin: 'http://127.0.0.1:5173', 'Sec-Fetch-Site': 'cross-site' } }
      )
    );
    assert.equal(localReqRes.status, 201);
    assert.equal(localReqRes.headers.get('access-control-allow-origin'), 'http://127.0.0.1:5173');

    // 3. CONTEXT=deploy-preview against production-shaped reqUrl -> allows localhost origins
    process.env.CONTEXT = 'deploy-preview';
    const previewRes = await handler(
      makeJsonRequest(
        BASE_URL,
        { to: 'PreviewTester' },
        { headers: { Origin: 'http://localhost:8888', 'Sec-Fetch-Site': 'cross-site' } }
      )
    );
    assert.equal(previewRes.status, 201);
    assert.equal(previewRes.headers.get('access-control-allow-origin'), 'http://localhost:8888');
  } finally {
    if (savedCtx !== undefined) process.env.CONTEXT = savedCtx;
    else delete process.env.CONTEXT;
  }
});

test('cards: rejects payloads exceeding 8192 bytes with 413', async () => {
  const handler = createHandler({ getStoreFn: () => createMemoryStore() });

  const hugeHeader = await handler(
    new Request(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': '9000' },
      body: JSON.stringify({ to: 'Alice' })
    })
  );
  assert.equal(hugeHeader.status, 413);

  const hugeBody = await handler(
    makeJsonRequest(BASE_URL, { to: 'Alice', message: 'a'.repeat(8500) })
  );
  assert.equal(hugeBody.status, 413);
  assert.equal(hugeBody.headers.get('cache-control'), 'no-store');
});

test('cards: enforces per-IP rate limits with 429 and Retry-After: 60', async () => {
  const handler = createHandler({ getStoreFn: () => createMemoryStore() });
  const postIp = { 'x-nf-client-connection-ip': '198.51.100.20' };

  for (let i = 0; i < 15; i += 1) {
    const res = await handler(makeJsonRequest(BASE_URL, { to: `Guest ${i}` }, { headers: postIp }));
    assert.equal(res.status, 201);
  }
  const limitedPost = await handler(makeJsonRequest(BASE_URL, { to: 'Guest 16' }, { headers: postIp }));
  assert.equal(limitedPost.status, 429);
  assert.equal(limitedPost.headers.get('retry-after'), '60');

  const getIp = { 'x-nf-client-connection-ip': '198.51.100.21' };
  for (let i = 0; i < 60; i += 1) {
    const res = await handler(new Request(`${BASE_URL}?id=MissingCard12`, { method: 'GET', headers: getIp }));
    assert.equal(res.status, 404);
  }
  const limitedGet = await handler(
    new Request(`${BASE_URL}?id=MissingCard12`, { method: 'GET', headers: getIp })
  );
  assert.equal(limitedGet.status, 429);
  assert.equal(limitedGet.headers.get('retry-after'), '60');
});

test('cards: returns 503 when Blobs is unavailable or store operations fail', async () => {
  const savedCtx = process.env.CONTEXT;
  const savedBlobsEnv = process.env.NETLIFY_BLOBS_CONTEXT;
  const savedGlobalCtx = globalThis.netlifyBlobsContext;
  delete process.env.CONTEXT;
  delete process.env.NETLIFY_BLOBS_CONTEXT;
  delete globalThis.netlifyBlobsContext;
  try {
    const resUnavail = await defaultHandler(
      new Request(`${BASE_URL}?id=ValidCard123`, {
        method: 'GET',
        headers: { 'x-nf-client-connection-ip': '198.51.100.90' }
      })
    );
    assert.equal(resUnavail.status, 503);
  } finally {
    if (savedCtx !== undefined) process.env.CONTEXT = savedCtx;
    if (savedBlobsEnv !== undefined) process.env.NETLIFY_BLOBS_CONTEXT = savedBlobsEnv;
    if (savedGlobalCtx !== undefined) globalThis.netlifyBlobsContext = savedGlobalCtx;
  }

  const failGet = createHandler({
    getStoreFn: () => createThrowingStore({ failOnGet: true, failOnSet: false })
  });
  assert.equal((await failGet(new Request(`${BASE_URL}?id=ValidCard123`, { method: 'GET' }))).status, 503);

  const failSet = createHandler({
    getStoreFn: () => createThrowingStore({ failOnGet: false, failOnSet: true })
  });
  assert.equal((await failSet(makeJsonRequest(BASE_URL, { to: 'Alice' }))).status, 503);
});

test('cards: real @netlify/blobs SDK wire roundtrip via setEnvironmentContext and mocked fetch', async (t) => {
  const savedCtx = process.env.CONTEXT;
  const savedBlobsEnv = process.env.NETLIFY_BLOBS_CONTEXT;
  const savedGlobalCtx = globalThis.netlifyBlobsContext;

  const wireStore = new Map();
  const fetchMock = t.mock.method(globalThis, 'fetch', async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init.method || (typeof input === 'object' && input.method) || 'GET').toUpperCase();
    if (method === 'PUT') {
      wireStore.set(url, String(init.body || ''));
      return new Response(null, { status: 200, headers: { etag: '"card-wire-1"' } });
    }
    if (method === 'GET') {
      if (!wireStore.has(url)) {
        return new Response('Not Found', { status: 404 });
      }
      return new Response(wireStore.get(url), {
        status: 200,
        headers: { 'content-type': 'application/json', etag: '"card-wire-1"' }
      });
    }
    return new Response('Method Not Allowed', { status: 405 });
  });

  try {
    process.env.CONTEXT = 'production';
    setEnvironmentContext({
      siteID: 'site-cards-test',
      token: 'token-cards-test',
      edgeURL: 'https://blobs.wire.test',
      uncachedEdgeURL: 'https://blobs.wire.test'
    });

    const postRes = await defaultHandler(
      makeJsonRequest(
        BASE_URL,
        {
          to: 'WireFriend',
          from: 'WireSender',
          includeCake: true,
          cakeConfig: { mode: 'special', specialTheme: 'tet', tier: 't1', base: 'b1', decor: 'd1' }
        },
        {
          headers: {
            Origin: STANDALONE_ORIGIN,
            'Sec-Fetch-Site': 'cross-site',
            'x-nf-client-connection-ip': '198.51.100.88'
          }
        }
      )
    );
    assert.equal(postRes.status, 201);
    const created = await postRes.json();
    assert.equal(created.ok, true);

    const getRes = await defaultHandler(
      new Request(`${BASE_URL}?id=${created.id}`, {
        method: 'GET',
        headers: {
          Origin: STANDALONE_ORIGIN,
          'Sec-Fetch-Site': 'cross-site',
          'x-nf-client-connection-ip': '198.51.100.88'
        }
      })
    );
    assert.equal(getRes.status, 200);
    const fetched = await getRes.json();
    assert.equal(fetched.ok, true);
    assert.equal(fetched.card.to, 'WireFriend');
    assert.equal(fetched.card.cakeConfig.specialTheme, 'tet');
    assert.ok(fetchMock.mock.callCount() >= 2);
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

test('cards: bounds rateBuckets to MAX_RATE_KEYS (2000) under >2500 unique IPs without O(N^2) degradation', async () => {
  const store = createMemoryStore();
  const handler = createHandler({ getStoreFn: () => store });

  const startAll = performance.now();
  let tFirst2000 = 0;
  const totalUniqueIps = 2800;

  for (let i = 0; i < totalUniqueIps; i += 1) {
    const o3 = Math.floor(i / 256);
    const o4 = i % 256;
    const res = await handler(
      new Request(`${BASE_URL}?id=MissingCard12`, {
        method: 'GET',
        headers: { 'x-nf-client-connection-ip': `198.51.${o3}.${o4}` }
      })
    );
    assert.equal(res.status, 404);
    assert.ok(handler.getRateBucketCount() <= 2000, `rateBuckets exceeded 2000 at i=${i}: ${handler.getRateBucketCount()}`);
    if (i === 1999) tFirst2000 = performance.now() - startAll;
  }

  const totalMs = performance.now() - startAll;
  const tail800Ms = totalMs - tFirst2000;

  assert.equal(handler.getRateBucketCount(), 2000);
  assert.ok(tail800Ms < 1500, `Expected bounded O(1) tail beyond 2000 IPs, got ${tail800Ms.toFixed(1)}ms`);

  // Verify an active IP amid churn is still rate-limited on 16th POST
  const activeHeaders = { 'x-nf-client-connection-ip': '203.0.113.251' };
  for (let i = 0; i < 15; i += 1) {
    const r = await handler(makeJsonRequest(BASE_URL, { to: `Guest ${i}` }, { headers: activeHeaders }));
    assert.equal(r.status, 201);
  }
  const limited = await handler(makeJsonRequest(BASE_URL, { to: 'Guest 16' }, { headers: activeHeaders }));
  assert.equal(limited.status, 429);
});
