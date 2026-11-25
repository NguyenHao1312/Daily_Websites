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

const rateBuckets = new Map();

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

function isRateLimited(ip, method) {
  const now = Date.now();
  const limit = method === 'POST' ? MAX_POST_PER_MIN : MAX_GET_PER_MIN;
  const key = `${method}:${ip}`;

  if (rateBuckets.size > MAX_RATE_KEYS) {
    for (const [k, stamps] of rateBuckets) {
      const fresh = stamps.filter((t) => now - t < RATE_WINDOW_MS);
      if (fresh.length === 0) rateBuckets.delete(k);
      else rateBuckets.set(k, fresh);
    }
  }

  const recent = (rateBuckets.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= limit) {
    rateBuckets.set(key, recent);
    return true;
  }
  recent.push(now);
  rateBuckets.set(key, recent);
  return false;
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
  const raw = await store.get(BLOB_KEY, { type: 'json' }).catch(() => null);
  return Array.isArray(raw) ? raw : [];
}

function validatePayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Invalid JSON object' };
  }
  const username = typeof body.username === 'string' ? body.username.trim() : '';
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

  const score = Number(body.score ?? 0);
  if (!Number.isInteger(score) || score < 0 || score > 5_000_000) {
    return { error: 'Score must be an integer between 0 and 5,000,000' };
  }

  const maxTile = Number(body.maxTile ?? 2);
  if (!VALID_TILES.has(maxTile)) {
    return { error: 'Invalid tile value' };
  }

  const theme = typeof body.theme === 'string' && VALID_THEMES.has(body.theme) ? body.theme : 'obsidian';
  const recordRun = Boolean(body.recordRun);

  return { username, pinHash, score, maxTile, theme, recordRun };
}

export default async function handler(req) {
  const method = req.method.toUpperCase();
  if (method !== 'GET' && method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, { Allow: 'GET, POST' });
  }

  const ip = getClientIp(req);
  if (isRateLimited(ip, method)) {
    return jsonResponse(
      { error: 'Too many requests. Please wait a moment before retrying.' },
      429,
      { 'Retry-After': '60' }
    );
  }

  let store;
  try {
    const isProd = !process.env.CONTEXT || process.env.CONTEXT === 'production';
    store = isProd
      ? getStore({ name: STORE_NAME, consistency: 'strong' })
      : getDeployStore(STORE_NAME);
  } catch {
    return jsonResponse({ error: 'Cloud leaderboard storage unavailable' }, 503);
  }

  if (method === 'GET') {
    const records = await readRecords(store);
    return jsonResponse({
      records: records.map(sanitizePublicRecord),
      totalUsers: records.length,
      maxUsers: MAX_USERS
    });
  }

  const contentLength = Number(req.headers.get('content-length') || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Payload too large' }, 413);
  }

  let rawText = '';
  try {
    rawText = await req.text();
  } catch {
    return jsonResponse({ error: 'Failed to read request body' }, 400);
  }
  if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Payload exceeds 2048 byte limit' }, 413);
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return jsonResponse({ error: 'Malformed JSON' }, 400);
  }

  const validated = validatePayload(parsed);
  if (validated.error) {
    return jsonResponse({ error: validated.error }, 400);
  }

  const records = await readRecords(store);
  const keyLower = validated.username.toLowerCase();
  const existingIdx = records.findIndex((r) => String(r.username || '').toLowerCase() === keyLower);
  const nowIso = new Date().toISOString();

  let target;
  if (existingIdx >= 0) {
    const existing = records[existingIdx];
    if (existing.pinHash && existing.pinHash !== validated.pinHash) {
      return jsonResponse({ error: 'Incorrect PIN for this player name' }, 403);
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
    return jsonResponse({ error: 'Failed to persist record' }, 503);
  }

  return jsonResponse({
    user: sanitizePublicRecord(target),
    records: capped.map(sanitizePublicRecord),
    totalUsers: capped.length
  });
}
