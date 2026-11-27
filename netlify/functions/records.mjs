import { getStore, getDeployStore } from '@netlify/blobs';

const STORE_NAME = 'aug-2048-records';
const BLOB_KEY = 'leaderboard_v1';
const MAX_USERS = 100;
const MAX_BODY_BYTES = 2048;
const RATE_WINDOW_MS = 60_000;
const MAX_GET_PER_MIN = 40;
const MAX_POST_PER_MIN = 12;
const MAX_RATE_KEYS = 2000;

const VALID_THEMES = new Set(['obsidian', 'athenia', 'genema', 'ultima']);
const VALID_TILES = new Set([2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072]);
const USERNAME_RE = /^[\p{L}\p{N}_\- ]{2,24}$/u;
const PIN_HASH_RE = /^[a-f0-9]{64}$/;
const ALLOWED_KEYS = new Set(['username', 'pinHash', 'score', 'maxTile', 'theme', 'recordRun', '_hp_trap']);
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}

function getClientIp(req) {
  const nfIp = req.headers.get('x-nf-client-connection-ip');
  if (nfIp) return nfIp.trim().slice(0, 64);
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim().slice(0, 64);
  return 'unknown';
}

function isAllowedRequestOrigin(req, method) {
  let reqUrl;
  try {
    reqUrl = new URL(req.url);
  } catch {
    return false;
  }

  const secFetchSite = (req.headers.get('sec-fetch-site') || '').trim().toLowerCase();
  if (secFetchSite) {
    if (method === 'POST' && secFetchSite !== 'same-origin') {
      return false;
    }
    if (method === 'GET' && secFetchSite !== 'same-origin' && secFetchSite !== 'same-site' && secFetchSite !== 'none') {
      return false;
    }
  }

  const rawOrigin = req.headers.get('origin');
  if (rawOrigin !== null) {
    const origin = rawOrigin.trim();
    if (!origin || origin === 'null') return false;
    let parsedOrigin;
    try {
      parsedOrigin = new URL(origin).origin;
    } catch {
      return false;
    }
    if (parsedOrigin !== origin || parsedOrigin !== reqUrl.origin) {
      return false;
    }
  }

  return true;
}

function sanitizePublicRecord(entry) {
  return {
    username: entry.username,
    bestScore: entry.bestScore,
    totalScore: entry.totalScore,
    gamesPlayed: entry.gamesPlayed,
    bestTile: entry.bestTile,
    lastTheme: entry.lastTheme,
    hasPin: Boolean(entry.pinHash),
    updatedAt: entry.updatedAt
  };
}

async function readRecords(store) {
  const raw = await store.get(BLOB_KEY, { type: 'json' });
  if (raw === null || raw === undefined) return [];
  if (!Array.isArray(raw)) {
    throw new Error('Invalid leaderboard payload in store');
  }
  return raw;
}

function hasPrototypePollutionKeys(obj) {
  for (const key of Object.getOwnPropertyNames(obj)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
  }
  return false;
}

function validatePayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Invalid JSON object' };
  }
  if (hasPrototypePollutionKeys(body)) {
    return { error: 'Invalid keys in payload' };
  }

  if (Object.hasOwn(body, '_hp_trap') && body._hp_trap !== '' && body._hp_trap !== null && body._hp_trap !== undefined) {
    return { forbidden: true };
  }

  for (const key of Object.keys(body)) {
    if (!ALLOWED_KEYS.has(key)) {
      return { error: `Unexpected field: ${key}` };
    }
  }

  if (typeof body.username !== 'string') {
    return { error: 'Username must be a string' };
  }
  const username = body.username.trim();
  if (!USERNAME_RE.test(username)) {
    return { error: 'Username must be 2–24 letters, numbers, spaces, _ or -' };
  }

  let pinHash = '';
  if (body.pinHash !== undefined && body.pinHash !== '') {
    if (typeof body.pinHash !== 'string' || !PIN_HASH_RE.test(body.pinHash)) {
      return { error: 'Invalid PIN hash format' };
    }
    pinHash = body.pinHash;
  }

  let score = 0;
  if (body.score !== undefined) {
    if (typeof body.score !== 'number' || !Number.isInteger(body.score) || body.score < 0 || body.score > 5_000_000) {
      return { error: 'Score must be an integer between 0 and 5,000,000' };
    }
    score = body.score;
  }

  let maxTile = 2;
  if (body.maxTile !== undefined) {
    if (typeof body.maxTile !== 'number' || !VALID_TILES.has(body.maxTile)) {
      return { error: 'Invalid tile value' };
    }
    maxTile = body.maxTile;
  }

  let theme = 'obsidian';
  if (body.theme !== undefined) {
    if (typeof body.theme !== 'string' || !VALID_THEMES.has(body.theme)) {
      return { error: 'Invalid theme value' };
    }
    theme = body.theme;
  }

  let recordRun = false;
  if (body.recordRun !== undefined) {
    if (typeof body.recordRun !== 'boolean') {
      return { error: 'recordRun must be a boolean' };
    }
    recordRun = body.recordRun;
  }

  return { username, pinHash, score, maxTile, theme, recordRun };
}

function getDeployContext() {
  if (typeof Netlify !== 'undefined' && Netlify?.env && typeof Netlify.env.get === 'function') {
    return Netlify.env.get('CONTEXT') || process.env.CONTEXT;
  }
  return process.env.CONTEXT;
}

export function createHandler({ getStoreFn = getStore, getDeployStoreFn = getDeployStore } = {}) {
  const rateBuckets = new Map();
  let lastPruneAt = Date.now();

  function isRateLimited(ip, method) {
    const now = Date.now();
    const limit = method === 'POST' ? MAX_POST_PER_MIN : MAX_GET_PER_MIN;
    const key = `${method}:${ip}`;

    if (now < lastPruneAt || now - lastPruneAt >= RATE_WINDOW_MS) {
      lastPruneAt = now;
      for (const [k, stamps] of rateBuckets) {
        const fresh = stamps.filter((t) => now - t < RATE_WINDOW_MS);
        if (fresh.length === 0) rateBuckets.delete(k);
        else rateBuckets.set(k, fresh);
      }
    }

    const existing = rateBuckets.get(key);
    const recent = existing ? existing.filter((t) => now - t < RATE_WINDOW_MS) : [];
    if (existing !== undefined) {
      rateBuckets.delete(key);
    } else {
      while (rateBuckets.size >= MAX_RATE_KEYS) {
        const oldestKey = rateBuckets.keys().next().value;
        if (oldestKey === undefined) break;
        rateBuckets.delete(oldestKey);
      }
    }

    if (recent.length >= limit) {
      rateBuckets.set(key, recent);
      return true;
    }
    recent.push(now);
    rateBuckets.set(key, recent);
    return false;
  }

  async function handler(req) {
    const method = (req.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Method not allowed' }, 405, { Allow: 'GET, POST' });
    }

    if (!isAllowedRequestOrigin(req, method)) {
      return jsonResponse({ ok: false, error: 'Cross-origin request forbidden' }, 403);
    }

    const ip = getClientIp(req);
    if (isRateLimited(ip, method)) {
      return jsonResponse(
        { ok: false, error: 'Too many requests. Please wait a moment before retrying.' },
        429,
        { 'Retry-After': '60' }
      );
    }

    let validated;
    if (method === 'POST') {
      const contentLengthHeader = req.headers.get('content-length');
      if (contentLengthHeader !== null) {
        const contentLength = Number(contentLengthHeader);
        if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
          return jsonResponse({ ok: false, error: 'Payload too large' }, 413);
        }
      }

      let rawText = '';
      try {
        rawText = await req.text();
      } catch {
        return jsonResponse({ ok: false, error: 'Failed to read request body' }, 400);
      }
      if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
        return jsonResponse({ ok: false, error: 'Payload exceeds 2048 byte limit' }, 413);
      }

      let parsed;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        return jsonResponse({ ok: false, error: 'Malformed JSON' }, 400);
      }

      validated = validatePayload(parsed);
      if (validated.forbidden) {
        return jsonResponse({ ok: false, error: 'Forbidden' }, 403);
      }
      if (validated.error) {
        return jsonResponse({ ok: false, error: validated.error }, 400);
      }
    }

    let store;
    try {
      const ctx = getDeployContext();
      const isProd = !ctx || ctx === 'production';
      store = isProd
        ? getStoreFn({ name: STORE_NAME, consistency: 'strong' })
        : getDeployStoreFn(STORE_NAME);
    } catch {
      return jsonResponse({ ok: false, error: 'Cloud leaderboard storage unavailable' }, 503);
    }

    let records;
    try {
      records = await readRecords(store);
    } catch {
      return jsonResponse({ ok: false, error: 'Failed to read leaderboard storage' }, 503);
    }

    if (method === 'GET') {
      return jsonResponse({
        ok: true,
        records: records.map(sanitizePublicRecord),
        totalUsers: records.length,
        maxUsers: MAX_USERS
      });
    }

    const keyLower = validated.username.toLowerCase();
    const existingIdx = records.findIndex((r) => String(r.username || '').toLowerCase() === keyLower);
    const nowIso = new Date().toISOString();

    let target;
    if (existingIdx >= 0) {
      const existing = records[existingIdx];
      if (existing.pinHash && existing.pinHash !== validated.pinHash) {
        return jsonResponse({ ok: false, error: 'Incorrect PIN for this player name' }, 403);
      }
      const shouldCountRun = validated.recordRun && validated.score > 0;
      target = {
        username: existing.username,
        pinHash: existing.pinHash || validated.pinHash,
        bestScore: Math.max(Number(existing.bestScore) || 0, validated.score),
        totalScore: (Number(existing.totalScore) || 0) + (shouldCountRun ? validated.score : 0),
        gamesPlayed: (Number(existing.gamesPlayed) || 0) + (shouldCountRun ? 1 : 0),
        bestTile: Math.max(Number(existing.bestTile) || 2, validated.maxTile),
        lastTheme: validated.theme,
        updatedAt: nowIso
      };
      records[existingIdx] = target;
    } else {
      const shouldCountRun = validated.recordRun && validated.score > 0;
      target = {
        username: validated.username,
        pinHash: validated.pinHash,
        bestScore: validated.score,
        totalScore: shouldCountRun ? validated.score : 0,
        gamesPlayed: shouldCountRun ? 1 : 0,
        bestTile: validated.maxTile,
        lastTheme: validated.theme,
        updatedAt: nowIso
      };
      records.push(target);
    }

    records.sort((a, b) => (b.bestScore - a.bestScore) || (b.totalScore - a.totalScore));
    const capped = records.slice(0, MAX_USERS);

    try {
      await store.setJSON(BLOB_KEY, capped);
    } catch {
      return jsonResponse({ ok: false, error: 'Failed to persist record' }, 503);
    }

    return jsonResponse({
      ok: true,
      user: sanitizePublicRecord(target),
      records: capped.map(sanitizePublicRecord),
      totalUsers: capped.length
    });
  }

  handler.getRateBucketCount = () => rateBuckets.size;
  return handler;
}

export default createHandler();
