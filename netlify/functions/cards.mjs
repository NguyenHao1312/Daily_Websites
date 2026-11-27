import crypto from 'node:crypto';
import { getStore, getDeployStore } from '@netlify/blobs';

const STORE_NAME = 'aug-birthday-cards';
const MAX_BODY_BYTES = 8192;
const RATE_WINDOW_MS = 60_000;
const MAX_GET_PER_MIN = 60;
const MAX_POST_PER_MIN = 15;
const MAX_RATE_KEYS = 2000;

const CARD_ID_RE = /^[a-zA-Z0-9_-]{8,32}$/;
const VALID_LANGS = new Set(['vi', 'en', 'th', 'zh', 'ja', 'es']);
const SLUG_RE = /^[a-z0-9_-]{1,40}$/;
const PALETTE_RE = /^[a-z0-9_#-]{1,32}$/i;
const VARIANT_STR_RE = /^[a-z0-9_-]{1,24}$/i;

const ALLOWED_ORIGINS = new Set([
  'https://birthday-magic-1305.netlify.app',
  'https://museum-frontend-1305.netlify.app'
]);
const LOCAL_DEV_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/i;

const ALLOWED_CARD_KEYS = new Set([
  'to',
  'from',
  'age',
  'message',
  'lang',
  'trackId',
  'includeCake',
  'cakeConfig',
  '_hp_trap'
]);
const ALLOWED_CAKE_KEYS = new Set([
  'mode',
  'specialTheme',
  'tier',
  'base',
  'decor',
  'palette',
  'tierVariant',
  'baseVariant',
  'decorVariant',
  'variants'
]);
const ALLOWED_VARIANT_KEYS = new Set(['tier', 'base', 'decor']);
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function hasPrototypePollutionKeys(obj) {
  for (const key of Object.getOwnPropertyNames(obj)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
  }
  return false;
}

function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function getClientIp(req) {
  const nfIp = req.headers.get('x-nf-client-connection-ip');
  if (nfIp) return nfIp.trim().slice(0, 64);
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim().slice(0, 64);
  return 'unknown';
}

function isLocalDevAllowed(reqUrl) {
  const ctx = getDeployContext() || 'dev';
  if (ctx !== 'production') return true;
  const host = (reqUrl?.hostname || '').toLowerCase();
  return host === 'localhost' || host === '127.0.0.1';
}

function isOriginAllowed(origin, reqUrl) {
  if (!origin || origin === 'null') return false;
  let parsedOrigin;
  try {
    parsedOrigin = new URL(origin).origin;
  } catch {
    return false;
  }
  if (parsedOrigin !== origin) return false;
  if (origin === reqUrl.origin) return true;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (LOCAL_DEV_ORIGIN_RE.test(origin) && isLocalDevAllowed(reqUrl)) return true;
  return false;
}

function buildCorsHeaders(origin, reqUrl) {
  if (origin && isOriginAllowed(origin, reqUrl)) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      Vary: 'Origin'
    };
  }
  return {
    'Cross-Origin-Resource-Policy': 'same-origin',
    Vary: 'Origin'
  };
}

function isRequestAllowed(req, reqUrl, origin) {
  if (origin !== null && !isOriginAllowed(origin, reqUrl)) {
    return false;
  }

  const secFetchSite = (req.headers.get('sec-fetch-site') || '').trim().toLowerCase();
  if (secFetchSite) {
    if (secFetchSite === 'cross-site') {
      return Boolean(origin && isOriginAllowed(origin, reqUrl));
    }
    if (secFetchSite !== 'same-origin' && secFetchSite !== 'same-site' && secFetchSite !== 'none') {
      return false;
    }
  }

  return true;
}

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

function sanitizeSingleLine(str) {
  return str.replace(/[\x00-\x1F\x7F]/g, '').trim();
}

function sanitizeMultiLine(str) {
  return str.replace(/\r\n?/g, '\n').replace(/[\x00-\x09\x0B-\x1F\x7F]/g, '').trim();
}

function validateVariantValue(val, fieldName) {
  if (typeof val === 'number') {
    if (!Number.isInteger(val) || val < 0 || val > 9) {
      return { error: `${fieldName} integer must be between 0 and 9` };
    }
    return { value: val };
  }
  if (typeof val === 'string') {
    const cleaned = sanitizeSingleLine(val);
    if (!VARIANT_STR_RE.test(cleaned)) {
      return { error: `${fieldName} has invalid format` };
    }
    return { value: cleaned };
  }
  return { error: `${fieldName} must be a string or integer` };
}

function validateCakeConfig(raw) {
  if (!isPlainObject(raw)) {
    return { error: 'cakeConfig must be a plain object' };
  }
  if (hasPrototypePollutionKeys(raw)) {
    return { error: 'Invalid keys in cakeConfig' };
  }
  for (const key of Object.keys(raw)) {
    if (!ALLOWED_CAKE_KEYS.has(key)) {
      return { error: `Unexpected field in cakeConfig: ${key}` };
    }
  }

  if (raw.mode !== 'basic' && raw.mode !== 'special') {
    return { error: 'cakeConfig.mode must be "basic" or "special"' };
  }

  let specialTheme = null;
  if (raw.mode === 'special') {
    if (raw.specialTheme !== 'christmas' && raw.specialTheme !== 'tet') {
      return { error: 'cakeConfig.specialTheme must be "christmas" or "tet" for special mode' };
    }
    specialTheme = raw.specialTheme;
  } else if (raw.specialTheme !== undefined && raw.specialTheme !== null) {
    return { error: 'cakeConfig.specialTheme must be omitted or null for basic mode' };
  }

  for (const part of ['tier', 'base', 'decor']) {
    if (typeof raw[part] !== 'string' || !SLUG_RE.test(raw[part])) {
      return { error: `cakeConfig.${part} must match /^[a-z0-9_-]{1,40}$/` };
    }
  }

  const normalized = {
    mode: raw.mode,
    specialTheme,
    tier: raw.tier,
    base: raw.base,
    decor: raw.decor
  };

  if (raw.palette !== undefined && raw.palette !== null) {
    if (typeof raw.palette !== 'string' || !PALETTE_RE.test(raw.palette)) {
      return { error: 'cakeConfig.palette has invalid format' };
    }
    normalized.palette = raw.palette;
  }

  for (const vKey of ['tierVariant', 'baseVariant', 'decorVariant']) {
    if (raw[vKey] !== undefined && raw[vKey] !== null) {
      const checked = validateVariantValue(raw[vKey], `cakeConfig.${vKey}`);
      if (checked.error) return checked;
      normalized[vKey] = checked.value;
    }
  }

  if (raw.variants !== undefined && raw.variants !== null) {
    if (!isPlainObject(raw.variants)) {
      return { error: 'cakeConfig.variants must be a plain object' };
    }
    if (hasPrototypePollutionKeys(raw.variants)) {
      return { error: 'Invalid keys in cakeConfig.variants' };
    }
    for (const k of Object.keys(raw.variants)) {
      if (!ALLOWED_VARIANT_KEYS.has(k)) {
        return { error: `Unexpected field in cakeConfig.variants: ${k}` };
      }
    }
    const variantsOut = {};
    for (const part of ['tier', 'base', 'decor']) {
      if (raw.variants[part] !== undefined && raw.variants[part] !== null) {
        const checked = validateVariantValue(raw.variants[part], `cakeConfig.variants.${part}`);
        if (checked.error) return checked;
        variantsOut[part] = checked.value;
      }
    }
    normalized.variants = variantsOut;
  }

  return { value: normalized };
}

function validateCardPayload(body) {
  if (!isPlainObject(body)) {
    return { error: 'Invalid JSON object' };
  }
  if (hasPrototypePollutionKeys(body)) {
    return { error: 'Invalid keys in payload' };
  }

  if (Object.hasOwn(body, '_hp_trap') && body._hp_trap !== '' && body._hp_trap !== null && body._hp_trap !== undefined) {
    return { forbidden: true };
  }

  for (const key of Object.keys(body)) {
    if (!ALLOWED_CARD_KEYS.has(key)) {
      return { error: `Unexpected field: ${key}` };
    }
  }

  if (typeof body.to !== 'string') {
    return { error: 'Recipient "to" must be a string' };
  }
  const to = sanitizeSingleLine(body.to);
  if (to.length < 1 || to.length > 40) {
    return { error: 'Recipient "to" must be 1–40 characters' };
  }

  let from = '';
  if (body.from !== undefined && body.from !== null) {
    if (typeof body.from !== 'string') {
      return { error: 'Sender "from" must be a string' };
    }
    from = sanitizeSingleLine(body.from);
    if (from.length > 40) {
      return { error: 'Sender "from" must be at most 40 characters' };
    }
  }

  let age = null;
  if (body.age !== undefined && body.age !== null && body.age !== '') {
    if (typeof body.age !== 'number' || !Number.isInteger(body.age) || body.age < 1 || body.age > 120) {
      return { error: '"age" must be an integer between 1 and 120' };
    }
    age = body.age;
  }

  let message = '';
  if (body.message !== undefined && body.message !== null) {
    if (typeof body.message !== 'string') {
      return { error: '"message" must be a string' };
    }
    message = sanitizeMultiLine(body.message);
    if (message.length > 500) {
      return { error: '"message" must be at most 500 characters' };
    }
  }

  let lang = 'vi';
  if (body.lang !== undefined) {
    if (typeof body.lang !== 'string' || !VALID_LANGS.has(body.lang)) {
      return { error: 'Invalid "lang" value' };
    }
    lang = body.lang;
  }

  let trackId = 'classic';
  if (body.trackId !== undefined) {
    if (typeof body.trackId !== 'string' || !SLUG_RE.test(body.trackId)) {
      return { error: 'Invalid "trackId" format' };
    }
    trackId = body.trackId;
  }

  let includeCake = false;
  if (body.includeCake !== undefined) {
    if (typeof body.includeCake !== 'boolean') {
      return { error: '"includeCake" must be a boolean' };
    }
    includeCake = body.includeCake;
  }

  let cakeConfig = null;
  if (includeCake) {
    if (body.cakeConfig === undefined || body.cakeConfig === null) {
      return { error: '"cakeConfig" is required when "includeCake" is true' };
    }
    const checkedCake = validateCakeConfig(body.cakeConfig);
    if (checkedCake.error) return checkedCake;
    cakeConfig = checkedCake.value;
  } else if (body.cakeConfig !== undefined && body.cakeConfig !== null) {
    const checkedCake = validateCakeConfig(body.cakeConfig);
    if (checkedCake.error) return checkedCake;
  }

  return {
    to,
    from,
    age,
    message,
    lang,
    trackId,
    includeCake,
    cakeConfig
  };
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
    let reqUrl;
    try {
      reqUrl = new URL(req.url);
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid request URL' }, 400);
    }

    const rawOrigin = req.headers.get('origin');
    const origin = rawOrigin !== null ? rawOrigin.trim() : null;
    const corsHeaders = buildCorsHeaders(origin, reqUrl);

    const method = (req.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'POST' && method !== 'OPTIONS') {
      return jsonResponse(
        { ok: false, error: 'Method not allowed' },
        405,
        { Allow: 'GET, POST, OPTIONS', ...corsHeaders }
      );
    }

    if (!isRequestAllowed(req, reqUrl, origin)) {
      return jsonResponse({ ok: false, error: 'Origin or cross-site request forbidden' }, 403, corsHeaders);
    }

    if (method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          ...corsHeaders
        }
      });
    }

    const ip = getClientIp(req);
    if (isRateLimited(ip, method)) {
      return jsonResponse(
        { ok: false, error: 'Too many requests. Please wait a moment before retrying.' },
        429,
        { 'Retry-After': '60', ...corsHeaders }
      );
    }

    if (method === 'GET') {
      const cardId = (reqUrl.searchParams.get('id') || '').trim();
      if (!CARD_ID_RE.test(cardId)) {
        return jsonResponse({ ok: false, error: 'Invalid or missing card ID' }, 400, corsHeaders);
      }

      let store;
      try {
        const ctx = getDeployContext();
        const isProd = !ctx || ctx === 'production';
        store = isProd
          ? getStoreFn({ name: STORE_NAME, consistency: 'strong' })
          : getDeployStoreFn(STORE_NAME);
      } catch {
        return jsonResponse({ ok: false, error: 'Card storage unavailable' }, 503, corsHeaders);
      }

      let card;
      try {
        card = await store.get(cardId, { type: 'json' });
      } catch {
        return jsonResponse({ ok: false, error: 'Failed to read card storage' }, 503, corsHeaders);
      }

      if (!card || typeof card !== 'object') {
        return jsonResponse({ ok: false, error: 'Card not found' }, 404, corsHeaders);
      }

      return jsonResponse({ ok: true, card }, 200, corsHeaders);
    }

    // POST /api/cards
    const contentLengthHeader = req.headers.get('content-length');
    if (contentLengthHeader !== null) {
      const contentLength = Number(contentLengthHeader);
      if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
        return jsonResponse({ ok: false, error: 'Payload too large' }, 413, corsHeaders);
      }
    }

    let rawText = '';
    try {
      rawText = await req.text();
    } catch {
      return jsonResponse({ ok: false, error: 'Failed to read request body' }, 400, corsHeaders);
    }
    if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: 'Payload exceeds 8192 byte limit' }, 413, corsHeaders);
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return jsonResponse({ ok: false, error: 'Malformed JSON' }, 400, corsHeaders);
    }

    const validated = validateCardPayload(parsed);
    if (validated.forbidden) {
      return jsonResponse({ ok: false, error: 'Forbidden' }, 403, corsHeaders);
    }
    if (validated.error) {
      return jsonResponse({ ok: false, error: validated.error }, 400, corsHeaders);
    }

    let store;
    try {
      const ctx = getDeployContext();
      const isProd = !ctx || ctx === 'production';
      store = isProd
        ? getStoreFn({ name: STORE_NAME, consistency: 'strong' })
        : getDeployStoreFn(STORE_NAME);
    } catch {
      return jsonResponse({ ok: false, error: 'Card storage unavailable' }, 503, corsHeaders);
    }

    const id = crypto.randomBytes(9).toString('base64url');
    const cardRecord = {
      id,
      to: validated.to,
      from: validated.from,
      age: validated.age,
      message: validated.message,
      lang: validated.lang,
      trackId: validated.trackId,
      includeCake: validated.includeCake,
      cakeConfig: validated.cakeConfig,
      createdAt: new Date().toISOString()
    };

    try {
      await store.setJSON(id, cardRecord);
    } catch {
      return jsonResponse({ ok: false, error: 'Failed to store card' }, 503, corsHeaders);
    }

    const shareUrl = origin === 'https://birthday-magic-1305.netlify.app'
      ? `https://birthday-magic-1305.netlify.app/?card=${id}`
      : `${reqUrl.origin}/Happy%20Birthday%20Website/?card=${id}`;

    return jsonResponse({ ok: true, id, shareUrl }, 201, corsHeaders);
  }

  handler.getRateBucketCount = () => rateBuckets.size;
  return handler;
}

export default createHandler();
