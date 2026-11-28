import { AsyncLocalStorage } from 'node:async_hooks';
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { FUNCTIONS_DIR, SITE_MODES } from './config.mjs';

const HOOK_SYM = Symbol.for('daily_websites.e2e.blobsHookRegistered');
const REG_SYM = Symbol.for('daily_websites.e2e.blobsRegistry');
const ENV_ALS_SYM = Symbol.for('daily_websites.e2e.netlifyEnvAls');

if (!globalThis[REG_SYM]) {
  globalThis[REG_SYM] = new Map();
}
if (!globalThis[ENV_ALS_SYM]) {
  globalThis[ENV_ALS_SYM] = new AsyncLocalStorage();
}

const envAls = globalThis[ENV_ALS_SYM];

function installGlobalNetlifyEnv() {
  if (!globalThis.Netlify) {
    globalThis.Netlify = {};
  }
  if (!globalThis.Netlify.env || !globalThis.Netlify.env.__dwE2eShim) {
    const envFacade = {
      __dwE2eShim: true,
      get(key) {
        const scoped = envAls.getStore();
        if (scoped && Object.hasOwn(scoped, key)) {
          return scoped[key];
        }
        return process.env[key];
      },
      has(key) {
        const scoped = envAls.getStore();
        return Boolean((scoped && Object.hasOwn(scoped, key)) || Object.hasOwn(process.env, key));
      },
      set(key, value) {
        const scoped = envAls.getStore();
        if (scoped) {
          scoped[key] = String(value);
        } else {
          process.env[key] = String(value);
        }
      },
      delete(key) {
        const scoped = envAls.getStore();
        if (scoped) {
          delete scoped[key];
        } else {
          delete process.env[key];
        }
      },
      toObject() {
        const scoped = envAls.getStore();
        return { ...process.env, ...(scoped || {}) };
      }
    };
    globalThis.Netlify.env = envFacade;
  }
}

function installBlobsImportHook() {
  if (globalThis[HOOK_SYM]) return;
  globalThis[HOOK_SYM] = true;

  registerHooks({
    resolve(specifier, context, nextResolve) {
      let serverId = null;
      let gen = '0';
      if (context.parentURL) {
        try {
          const parentUrl = new URL(context.parentURL);
          serverId = parentUrl.searchParams.get('serverId');
          gen = parentUrl.searchParams.get('gen') || '0';
        } catch {
          // ignore non-URL parentURL
        }
      }

      if (serverId && specifier === '@netlify/blobs') {
        return {
          shortCircuit: true,
          url: `virtual:netlify-blobs-shim?serverId=${encodeURIComponent(serverId)}&gen=${encodeURIComponent(gen)}`
        };
      }

      if (serverId && (specifier.startsWith('./') || specifier.startsWith('../'))) {
        const resolved = nextResolve(specifier, context);
        if (resolved?.url?.startsWith('file:')) {
          const u = new URL(resolved.url);
          u.searchParams.set('serverId', serverId);
          u.searchParams.set('gen', gen);
          return { ...resolved, url: u.href };
        }
        return resolved;
      }

      return nextResolve(specifier, context);
    },

    load(url, context, nextLoad) {
      if (url.startsWith('virtual:netlify-blobs-shim')) {
        const source = `
const REG_SYM = Symbol.for('daily_websites.e2e.blobsRegistry');
const shimUrl = new URL(import.meta.url);
const serverId = shimUrl.searchParams.get('serverId');

function getRegistryEntry() {
  const reg = globalThis[REG_SYM];
  const entry = reg && reg.get(serverId);
  if (!entry) {
    const err = new Error('The environment has not been configured to use Netlify Blobs');
    err.name = 'MissingBlobsEnvironmentError';
    throw err;
  }
  return entry;
}

export function getStore(input) {
  return getRegistryEntry().getStore(input, false);
}

export function getDeployStore(input) {
  return getRegistryEntry().getStore(input, true);
}

export async function listStores() {
  return getRegistryEntry().listStores();
}

export function connectLambda() {
  // no-op in local test harness
}

export function setEnvironmentContext() {
  // no-op in local test harness
}
`;
        return {
          format: 'module',
          shortCircuit: true,
          source
        };
      }
      return nextLoad(url, context);
    }
  });
}

function createBlobsRegistryEntry() {
  const stores = new Map();
  const faults = new Map();

  function checkFault(op) {
    const err = faults.get(op) || faults.get('*');
    if (err) {
      throw err instanceof Error ? err : new Error(String(err));
    }
  }

  function validateKey(key) {
    if (typeof key !== 'string' || key.length === 0) {
      throw new Error('Blob key must be a non-empty string');
    }
    if (key.startsWith('/')) {
      throw new Error('Blob key cannot start with "/"');
    }
    if (Buffer.byteLength(key, 'utf8') > 600) {
      throw new Error('Blob key cannot exceed 600 bytes');
    }
  }

  function normalizeStoreName(input, isDeploy) {
    const name = typeof input === 'string' ? input : input?.name;
    if (!name || typeof name !== 'string') {
      throw new Error('Store name is required');
    }
    return `${isDeploy ? 'deploy' : 'prod'}:${name}`;
  }

  function getOrCreateBucket(bucketKey) {
    let bucket = stores.get(bucketKey);
    if (!bucket) {
      bucket = new Map();
      stores.set(bucketKey, bucket);
    }
    return bucket;
  }

  function toReadableType(buf, type) {
    if (type === 'text' || type === undefined) {
      return buf.toString('utf8');
    }
    if (type === 'json') {
      return JSON.parse(buf.toString('utf8'));
    }
    if (type === 'arrayBuffer') {
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    }
    if (type === 'blob') {
      return new Blob([buf]);
    }
    if (type === 'stream') {
      return new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array(buf));
          controller.close();
        }
      });
    }
    throw new Error(`Unsupported blob get type: ${type}`);
  }

  function getStore(input, isDeploy = false) {
    checkFault(isDeploy ? 'getDeployStore' : 'getStore');
    const bucketKey = normalizeStoreName(input, isDeploy);

    const storeApi = {
      async get(key, options = {}) {
        checkFault('get');
        validateKey(key);
        const bucket = stores.get(bucketKey);
        const record = bucket?.get(key);
        if (!record) return null;
        return toReadableType(record.data, options?.type ?? 'text');
      },

      async getMetadata(key) {
        checkFault('getMetadata');
        validateKey(key);
        const bucket = stores.get(bucketKey);
        const record = bucket?.get(key);
        if (!record) return null;
        return {
          etag: record.etag,
          metadata: { ...record.metadata }
        };
      },

      async getWithMetadata(key, options = {}) {
        checkFault('getWithMetadata');
        validateKey(key);
        const bucket = stores.get(bucketKey);
        const record = bucket?.get(key);
        if (!record) return null;
        if (options?.etag && options.etag === record.etag) {
          return { data: null, etag: record.etag, metadata: { ...record.metadata } };
        }
        return {
          data: toReadableType(record.data, options?.type ?? 'text'),
          etag: record.etag,
          metadata: { ...record.metadata }
        };
      },

      async set(key, data, options = {}) {
        checkFault('set');
        validateKey(key);
        let buf;
        if (typeof data === 'string') {
          buf = Buffer.from(data, 'utf8');
        } else if (Buffer.isBuffer(data)) {
          buf = Buffer.from(data);
        } else if (data instanceof ArrayBuffer) {
          buf = Buffer.from(new Uint8Array(data));
        } else if (ArrayBuffer.isView(data)) {
          buf = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
        } else if (data instanceof Blob) {
          buf = Buffer.from(await data.arrayBuffer());
        } else {
          throw new Error('Unsupported blob data type');
        }
        const etag = crypto.createHash('sha256').update(buf).digest('hex');
        const metadata = options?.metadata ? { ...options.metadata } : {};
        getOrCreateBucket(bucketKey).set(key, { data: buf, metadata, etag });
        return { etag, modified: true };
      },

      async setJSON(key, data, options = {}) {
        checkFault('setJSON');
        return storeApi.set(key, JSON.stringify(data), options);
      },

      async delete(key) {
        checkFault('delete');
        validateKey(key);
        stores.get(bucketKey)?.delete(key);
      },

      async list(options = {}) {
        checkFault('list');
        const prefix = options?.prefix || '';
        const directories = Boolean(options?.directories);
        const bucket = stores.get(bucketKey);
        const blobs = [];
        const dirSet = new Set();

        if (bucket) {
          for (const [k, rec] of bucket.entries()) {
            if (!k.startsWith(prefix)) continue;
            if (directories) {
              const rest = k.slice(prefix.length);
              const slashIdx = rest.indexOf('/');
              if (slashIdx >= 0) {
                dirSet.add(prefix + rest.slice(0, slashIdx + 1));
                continue;
              }
            }
            blobs.push({ key: k, etag: rec.etag });
          }
        }

        const page = {
          blobs,
          directories: Array.from(dirSet).sort()
        };

        if (options?.paginate) {
          return {
            async *[Symbol.asyncIterator]() {
              yield page;
            }
          };
        }
        return page;
      }
    };

    return storeApi;
  }

  async function listStores() {
    checkFault('listStores');
    const names = [];
    for (const bucketKey of stores.keys()) {
      const idx = bucketKey.indexOf(':');
      names.push(idx >= 0 ? bucketKey.slice(idx + 1) : bucketKey);
    }
    return { stores: names };
  }

  return {
    getStore,
    listStores,
    clear() {
      stores.clear();
    },
    snapshot() {
      const out = {};
      for (const [bucketKey, bucket] of stores.entries()) {
        const entries = {};
        for (const [k, rec] of bucket.entries()) {
          const text = rec.data.toString('utf8');
          let parsed = text;
          try {
            parsed = JSON.parse(text);
          } catch {
            // keep text
          }
          entries[k] = {
            value: parsed,
            metadata: { ...rec.metadata },
            etag: rec.etag
          };
        }
        out[bucketKey] = entries;
      }
      return out;
    },
    getRawStore(name, { deploy = false } = {}) {
      return getOrCreateBucket(`${deploy ? 'deploy' : 'prod'}:${name}`);
    },
    setFault(op, errorOrNull) {
      if (errorOrNull === null || errorOrNull === undefined) {
        faults.delete(op);
      } else {
        faults.set(op, errorOrNull);
      }
    }
  };
}

function stripTomlComment(line) {
  let quote = null;
  let escaped = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote === '"') {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        quote = null;
      }
    } else if (quote === "'") {
      if (ch === "'") {
        quote = null;
      }
    } else {
      if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '#') {
        return line.slice(0, i);
      }
    }
  }
  return line;
}

function splitKeyPath(raw) {
  const parts = [];
  let i = 0;
  while (i < raw.length) {
    while (i < raw.length && (raw[i] === ' ' || raw[i] === '\t' || raw[i] === '.')) i += 1;
    if (i >= raw.length) break;
    const ch = raw[i];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i += 1;
      let buf = '';
      while (i < raw.length && raw[i] !== quote) {
        if (quote === '"' && raw[i] === '\\' && i + 1 < raw.length) {
          i += 1;
          buf += raw[i];
        } else {
          buf += raw[i];
        }
        i += 1;
      }
      i += 1; // closing quote
      parts.push(buf);
    } else {
      let start = i;
      while (i < raw.length && raw[i] !== '.' && raw[i] !== ' ' && raw[i] !== '\t') i += 1;
      parts.push(raw.slice(start, i));
    }
  }
  return parts;
}

function findAssignmentEquals(line) {
  let quote = null;
  let escaped = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote === '"') {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') quote = null;
    } else if (quote === "'") {
      if (ch === "'") quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '=') {
      return i;
    }
  }
  return -1;
}

function isArrayLiteralComplete(raw) {
  let quote = null;
  let escaped = false;
  let depth = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (quote === '"') {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') quote = null;
    } else if (quote === "'") {
      if (ch === "'") quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '[') {
      depth += 1;
    } else if (ch === ']') {
      depth -= 1;
      if (depth === 0) return true;
    }
  }
  return depth <= 0;
}

function parseTomlValue(raw) {
  const s = raw.trim();
  if (!s) return '';
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (/^[+-]?\d+$/.test(s)) return Number.parseInt(s, 10);
  if (/^[+-]?\d+\.\d+$/.test(s)) return Number.parseFloat(s);

  if (s.startsWith('"') && s.endsWith('"') && s.length >= 2) {
    let out = '';
    for (let i = 1; i < s.length - 1; i += 1) {
      const ch = s[i];
      if (ch === '\\' && i + 1 < s.length - 1) {
        const next = s[i + 1];
        i += 1;
        if (next === 'n') out += '\n';
        else if (next === 'r') out += '\r';
        else if (next === 't') out += '\t';
        else if (next === '"') out += '"';
        else if (next === '\\') out += '\\';
        else out += next;
      } else {
        out += ch;
      }
    }
    return out;
  }

  if (s.startsWith("'") && s.endsWith("'") && s.length >= 2) {
    return s.slice(1, -1);
  }

  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    const items = [];
    let current = '';
    let quote = null;
    let escaped = false;
    let depth = 0;
    for (let i = 0; i < inner.length; i += 1) {
      const ch = inner[i];
      if (quote === '"') {
        current += ch;
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') quote = null;
      } else if (quote === "'") {
        current += ch;
        if (ch === "'") quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
        current += ch;
      } else if (ch === '[') {
        depth += 1;
        current += ch;
      } else if (ch === ']') {
        depth -= 1;
        current += ch;
      } else if (ch === ',' && depth === 0) {
        if (current.trim()) items.push(parseTomlValue(current));
        current = '';
      } else {
        current += ch;
      }
    }
    if (current.trim()) items.push(parseTomlValue(current));
    return items;
  }

  return s;
}

export function parseNetlifyToml(tomlText) {
  const result = {
    build: {},
    functions: {},
    redirects: [],
    headers: []
  };

  let currentTarget = result;
  let currentHeader = null;
  const lines = String(tomlText || '').split(/\r?\n/);

  for (let idx = 0; idx < lines.length; idx += 1) {
    const cleaned = stripTomlComment(lines[idx]).trim();
    if (!cleaned) continue;

    if (cleaned.startsWith('[[') && cleaned.endsWith(']]')) {
      const tableName = cleaned.slice(2, -2).trim();
      const parts = splitKeyPath(tableName);
      if (parts.length === 1 && parts[0] === 'redirects') {
        const entry = {};
        result.redirects.push(entry);
        currentTarget = entry;
        currentHeader = null;
      } else if (parts.length === 1 && parts[0] === 'headers') {
        const entry = { values: {} };
        result.headers.push(entry);
        currentHeader = entry;
        currentTarget = entry;
      } else {
        const arrKey = parts.join('.');
        if (!Array.isArray(result[arrKey])) result[arrKey] = [];
        const entry = {};
        result[arrKey].push(entry);
        currentTarget = entry;
        currentHeader = null;
      }
      continue;
    }

    if (cleaned.startsWith('[') && cleaned.endsWith(']')) {
      const tableName = cleaned.slice(1, -1).trim();
      const parts = splitKeyPath(tableName);
      if (parts.length === 2 && parts[0] === 'headers' && parts[1] === 'values' && currentHeader) {
        if (!currentHeader.values || typeof currentHeader.values !== 'object') {
          currentHeader.values = {};
        }
        currentTarget = currentHeader.values;
      } else {
        currentHeader = null;
        let obj = result;
        for (const p of parts) {
          if (!obj[p] || typeof obj[p] !== 'object' || Array.isArray(obj[p])) {
            obj[p] = {};
          }
          obj = obj[p];
        }
        currentTarget = obj;
      }
      continue;
    }

    const eqIdx = findAssignmentEquals(cleaned);
    if (eqIdx === -1) continue;

    const rawKey = cleaned.slice(0, eqIdx).trim();
    let rawVal = cleaned.slice(eqIdx + 1).trim();

    if (rawVal.startsWith('[')) {
      while (!isArrayLiteralComplete(rawVal) && idx + 1 < lines.length) {
        idx += 1;
        const nextCleaned = stripTomlComment(lines[idx]).trim();
        if (nextCleaned) rawVal += ' ' + nextCleaned;
      }
    }

    const keyParts = splitKeyPath(rawKey);
    let targetObj = currentTarget;
    for (let k = 0; k < keyParts.length - 1; k += 1) {
      const part = keyParts[k];
      if (!targetObj[part] || typeof targetObj[part] !== 'object') {
        targetObj[part] = {};
      }
      targetObj = targetObj[part];
    }
    const leafKey = keyParts[keyParts.length - 1];
    targetObj[leafKey] = parseTomlValue(rawVal);
  }

  return result;
}

function compileNetlifyPattern(pattern) {
  const paramNames = [];
  let regexStr = '^';
  let i = 0;
  while (i < pattern.length) {
    const ch = pattern[i];
    if (ch === '*') {
      paramNames.push('splat');
      regexStr += '(.*)';
      i += 1;
    } else if (ch === ':' && i + 1 < pattern.length && /[A-Za-z_]/.test(pattern[i + 1])) {
      let j = i + 1;
      while (j < pattern.length && /[A-Za-z0-9_]/.test(pattern[j])) j += 1;
      const name = pattern.slice(i + 1, j);
      paramNames.push(name);
      regexStr += '([^/]+)';
      i = j;
    } else {
      regexStr += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      i += 1;
    }
  }
  regexStr += '$';
  const re = new RegExp(regexStr);

  return (targetPath) => {
    const m = re.exec(targetPath);
    if (!m) return null;
    const params = {};
    for (let idx = 0; idx < paramNames.length; idx += 1) {
      params[paramNames[idx]] = m[idx + 1] ?? '';
    }
    return params;
  };
}

function applyTargetSubstitution(toPattern, params) {
  return String(toPattern || '').replace(/:([A-Za-z0-9_]+)/g, (_, name) =>
    Object.hasOwn(params, name) ? params[name] : `:${name}`
  );
}

const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.htm', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'application/javascript; charset=utf-8'],
  ['.mjs', 'application/javascript; charset=utf-8'],
  ['.cjs', 'application/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.gif', 'image/gif'],
  ['.ico', 'image/x-icon'],
  ['.mp3', 'audio/mpeg'],
  ['.wav', 'audio/wav'],
  ['.ogg', 'audio/ogg'],
  ['.m4a', 'audio/mp4'],
  ['.mp4', 'video/mp4'],
  ['.webm', 'video/webm'],
  ['.woff2', 'font/woff2'],
  ['.woff', 'font/woff'],
  ['.ttf', 'font/ttf'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.md', 'text/markdown; charset=utf-8']
]);

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES.get(ext) || 'application/octet-stream';
}

function hasExactCaseOnDisk(baseDir, relPath) {
  if (process.platform !== 'win32') return true;
  const segments = relPath.split('/').filter(Boolean);
  let cur = baseDir;
  for (const seg of segments) {
    let entries;
    try {
      entries = fs.readdirSync(cur);
    } catch {
      return false;
    }
    if (!entries.includes(seg)) {
      return false;
    }
    cur = path.join(cur, seg);
  }
  return true;
}

function resolveStaticFile(publishRoot, normalizedPath) {
  const rel = normalizedPath.replace(/^\/+/, '');
  const segments = rel.split('/').filter(Boolean);
  if (segments.some((s) => s === '.git' || s === '.netlify')) {
    return null;
  }

  const candidate = path.resolve(publishRoot, rel || '.');
  if (candidate !== publishRoot && !candidate.startsWith(publishRoot + path.sep)) {
    return null;
  }

  if (rel && !hasExactCaseOnDisk(publishRoot, rel)) {
    return null;
  }

  let stat;
  try {
    stat = fs.statSync(candidate);
  } catch {
    return null;
  }

  if (stat.isDirectory()) {
    const indexRel = rel ? `${rel}/index.html` : 'index.html';
    if (!hasExactCaseOnDisk(publishRoot, indexRel)) {
      return null;
    }
    const indexPath = path.join(candidate, 'index.html');
    try {
      const indexStat = fs.statSync(indexPath);
      if (indexStat.isFile()) {
        return { filePath: indexPath, stat: indexStat };
      }
    } catch {
      return null;
    }
    return null;
  }

  if (stat.isFile()) {
    return { filePath: candidate, stat };
  }
  return null;
}

function sendStaticFile(req, res, resolved, extraHeaders) {
  const { filePath, stat } = resolved;
  const total = stat.size;
  const mime = getMimeType(filePath);
  const baseHeaders = {
    ...extraHeaders,
    'Content-Type': mime,
    'Accept-Ranges': 'bytes'
  };

  const rangeHeader = req.headers.range;
  if (rangeHeader && typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
    const spec = rangeHeader.slice(6).split(',')[0].trim();
    const dashIdx = spec.indexOf('-');
    if (dashIdx !== -1) {
      const startRaw = spec.slice(0, dashIdx).trim();
      const endRaw = spec.slice(dashIdx + 1).trim();
      let start;
      let end;

      if (startRaw === '' && endRaw !== '') {
        const suffix = Number.parseInt(endRaw, 10);
        if (Number.isFinite(suffix) && suffix > 0) {
          start = Math.max(0, total - suffix);
          end = total - 1;
        }
      } else {
        start = Number.parseInt(startRaw, 10);
        end = endRaw === '' ? total - 1 : Number.parseInt(endRaw, 10);
      }

      if (
        Number.isFinite(start) &&
        Number.isFinite(end) &&
        start >= 0 &&
        start <= end &&
        start < total
      ) {
        end = Math.min(end, total - 1);
        const chunkLen = end - start + 1;
        res.writeHead(206, {
          ...baseHeaders,
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Content-Length': String(chunkLen)
        });
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }

      res.writeHead(416, {
        ...baseHeaders,
        'Content-Range': `bytes */${total}`
      });
      res.end();
      return;
    }
  }

  res.writeHead(200, {
    ...baseHeaders,
    'Content-Length': String(total)
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

function send404Html(res, headers, customFile = null) {
  let body;
  if (customFile) {
    try {
      body = fs.readFileSync(customFile);
    } catch {
      body = null;
    }
  }
  if (!body) {
    body = Buffer.from(
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>404 Not Found</title></head><body><h1>404 Not Found</h1></body></html>',
      'utf8'
    );
  }
  res.writeHead(404, {
    ...headers,
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': String(body.length)
  });
  res.end(body);
}

function sanitizeRequestUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { error: 'Missing URL' };
  }
  if (rawUrl.includes('\0') || /%00/i.test(rawUrl)) {
    return { error: 'Null byte in URL' };
  }

  let pathAndQuery = rawUrl;
  if (/^https?:\/\//i.test(pathAndQuery)) {
    try {
      const u = new URL(pathAndQuery);
      pathAndQuery = u.pathname + u.search;
    } catch {
      return { error: 'Malformed absolute URL' };
    }
  }

  const qIdx = pathAndQuery.indexOf('?');
  const rawPathname = qIdx >= 0 ? pathAndQuery.slice(0, qIdx) : pathAndQuery;
  const rawSearch = qIdx >= 0 ? pathAndQuery.slice(qIdx) : '';

  const slashPath = rawPathname.replace(/\\/g, '/');
  let decoded;
  try {
    decoded = decodeURIComponent(slashPath);
  } catch {
    return { error: 'Malformed percent-encoding' };
  }

  if (decoded.includes('\0')) {
    return { error: 'Null byte in decoded URL' };
  }

  const normalizedRaw = decoded.replace(/\\/g, '/');
  let normalizedPath = path.posix.normalize(normalizedRaw).replace(/^\/+/, '/');
  if (!normalizedPath.startsWith('/')) {
    normalizedPath = '/' + normalizedPath;
  }

  return { normalizedPath, rawSearch };
}

async function readBodyBuffer(req, maxBytes = 2 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      return { tooLarge: true };
    }
    chunks.push(buf);
  }
  return { buffer: Buffer.concat(chunks) };
}

export async function startTestServer({
  rootDir,
  mode = 'root',
  functionsDir,
  env = {}
} = {}) {
  installGlobalNetlifyEnv();
  installBlobsImportHook();

  if (!rootDir && !Object.hasOwn(SITE_MODES, mode)) {
    throw new Error(`Invalid site mode: ${mode}. Expected one of ${Object.keys(SITE_MODES).join(', ')}`);
  }

  const baseDir = path.resolve(rootDir || SITE_MODES[mode]);
  const tomlPath = path.join(baseDir, 'netlify.toml');
  let tomlConfig = { build: {}, functions: {}, redirects: [], headers: [] };
  if (fs.existsSync(tomlPath)) {
    const tomlText = await fsp.readFile(tomlPath, 'utf8');
    tomlConfig = parseNetlifyToml(tomlText);
  }

  const publishSub = tomlConfig.build?.publish;
  const publishRoot = publishSub && publishSub !== '.' ? path.resolve(baseDir, publishSub) : baseDir;

  let resolvedFunctionsDir = null;
  if (functionsDir) {
    resolvedFunctionsDir = path.resolve(functionsDir);
  } else if (tomlConfig.build?.functions) {
    resolvedFunctionsDir = path.resolve(baseDir, tomlConfig.build.functions);
  } else if (mode === 'root') {
    resolvedFunctionsDir = FUNCTIONS_DIR;
  }

  const compiledRedirects = (tomlConfig.redirects || []).map((rule) => ({
    ...rule,
    status: rule.status !== undefined ? Number(rule.status) : 301,
    force: Boolean(rule.force),
    match: compileNetlifyPattern(String(rule.from || ''))
  }));

  const compiledHeaders = (tomlConfig.headers || []).map((rule) => ({
    for: String(rule.for || ''),
    values: rule.values || {},
    match: compileNetlifyPattern(String(rule.for || ''))
  }));

  function computeStaticHeaders(targetPath) {
    const headers = {};
    for (const rule of compiledHeaders) {
      if (rule.match(targetPath)) {
        for (const [k, v] of Object.entries(rule.values)) {
          headers[k] = String(v);
        }
      }
    }
    return headers;
  }

  const serverId = crypto.randomUUID();
  let loadGen = 1;
  const fnCache = new Map();
  const blobsEntry = createBlobsRegistryEntry();
  globalThis[REG_SYM].set(serverId, blobsEntry);
  const serverEnv = { ...env };

  async function dispatchFunction(req, res, fnName, targetPath, rawSearch, staticHeaders, baseUrl) {
    if (!resolvedFunctionsDir || !/^[a-zA-Z0-9_-]+$/.test(fnName)) {
      send404Html(res, staticHeaders);
      return;
    }

    const fileName = `${fnName}.mjs`;
    if (!hasExactCaseOnDisk(resolvedFunctionsDir, fileName)) {
      send404Html(res, staticHeaders);
      return;
    }

    const fnPath = path.join(resolvedFunctionsDir, fileName);
    if (!fs.existsSync(fnPath)) {
      send404Html(res, staticHeaders);
      return;
    }

    const cacheKey = `${fnName}:${loadGen}`;
    let handler = fnCache.get(cacheKey);
    if (!handler) {
      const moduleUrl = `${pathToFileURL(fnPath).href}?serverId=${encodeURIComponent(serverId)}&gen=${loadGen}`;
      const mod = await import(moduleUrl);
      handler = mod.default || mod.handler;
      if (typeof handler !== 'function') {
        throw new Error(`Function ${fnName}.mjs does not export a default handler function`);
      }
      fnCache.set(cacheKey, handler);
    }

    const method = (req.method || 'GET').toUpperCase();
    let bodyBuffer = null;
    if (method !== 'GET' && method !== 'HEAD') {
      const readRes = await readBodyBuffer(req);
      if (readRes.tooLarge) {
        const msg = JSON.stringify({ ok: false, error: 'Payload too large' });
        res.writeHead(413, {
          ...staticHeaders,
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': String(Buffer.byteLength(msg))
        });
        res.end(msg);
        return;
      }
      bodyBuffer = readRes.buffer;
    }

    const incomingHeaders = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (v === undefined) continue;
      if (Array.isArray(v)) {
        for (const item of v) incomingHeaders.append(k, item);
      } else {
        incomingHeaders.set(k, v);
      }
    }
    if (!incomingHeaders.has('x-nf-client-connection-ip') && !incomingHeaders.has('x-forwarded-for')) {
      incomingHeaders.set('x-nf-client-connection-ip', req.socket?.remoteAddress || '127.0.0.1');
    }

    const fullUrl = `${baseUrl}${targetPath}${rawSearch}`;
    const webReq = new Request(fullUrl, {
      method,
      headers: incomingHeaders,
      body: bodyBuffer && bodyBuffer.length > 0 ? bodyBuffer : undefined
    });

    const clientIp =
      incomingHeaders.get('x-nf-client-connection-ip') ||
      incomingHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      '127.0.0.1';

    const context = {
      ip: clientIp,
      requestId: crypto.randomUUID(),
      site: { id: serverId, name: mode },
      deploy: { id: `deploy-${serverId.slice(0, 8)}`, context: serverEnv.CONTEXT || process.env.CONTEXT || 'production' },
      geo: {},
      json: (data, init = {}) => Response.json(data, init),
      next: () => new Response(null, { status: 404 })
    };

    const webRes = await envAls.run(serverEnv, () => handler(webReq, context));

    const mergedHeaders = {};
    const lowerIndex = new Map();
    for (const [k, v] of Object.entries(staticHeaders)) {
      mergedHeaders[k] = v;
      lowerIndex.set(k.toLowerCase(), k);
    }
    for (const [k, v] of webRes.headers.entries()) {
      if (k.toLowerCase() === 'transfer-encoding') continue;
      const existingKey = lowerIndex.get(k.toLowerCase());
      if (existingKey && existingKey !== k) {
        delete mergedHeaders[existingKey];
      }
      mergedHeaders[k] = v;
      lowerIndex.set(k.toLowerCase(), k);
    }

    const outBuf = Buffer.from(await webRes.arrayBuffer());
    mergedHeaders['Content-Length'] = String(outBuf.length);

    res.writeHead(webRes.status, mergedHeaders);
    if (method === 'HEAD') {
      res.end();
      return;
    }
    res.end(outBuf);
  }

  function extractFunctionName(targetPath) {
    let m = /^\/\.netlify\/functions\/([a-zA-Z0-9_-]+)$/.exec(targetPath);
    if (m) return m[1];
    m = /^\/api\/([a-zA-Z0-9_-]+)$/.exec(targetPath);
    if (m) return m[1];
    return null;
  }

  let baseUrl = '';

  const server = http.createServer(async (req, res) => {
    try {
      const sanitized = sanitizeRequestUrl(req.url);
      if (sanitized.error) {
        const msg = Buffer.from(`400 Bad Request: ${sanitized.error}`, 'utf8');
        res.writeHead(400, {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Length': String(msg.length)
        });
        res.end(msg);
        return;
      }

      const { normalizedPath, rawSearch } = sanitized;
      const staticHeaders = computeStaticHeaders(normalizedPath);

      // Step 3: Forced redirects (force = true)
      for (const rule of compiledRedirects) {
        if (!rule.force) continue;
        const params = rule.match(normalizedPath);
        if (!params) continue;

        const targetRaw = applyTargetSubstitution(rule.to, params);
        const [targetPathOnly] = targetRaw.split('?');

        if (rule.status === 404) {
          const customResolved = resolveStaticFile(publishRoot, targetPathOnly);
          send404Html(res, staticHeaders, customResolved?.filePath || null);
          return;
        }

        if (rule.status === 200) {
          const fnName = extractFunctionName(targetPathOnly);
          if (fnName) {
            await dispatchFunction(req, res, fnName, normalizedPath, rawSearch, staticHeaders, baseUrl);
            return;
          }
          const rewritten = resolveStaticFile(publishRoot, targetPathOnly);
          if (rewritten) {
            const targetHeaders = computeStaticHeaders(targetPathOnly);
            sendStaticFile(req, res, rewritten, targetHeaders);
            return;
          }
          send404Html(res, staticHeaders);
          return;
        }

        if ([301, 302, 303, 307, 308].includes(rule.status)) {
          res.writeHead(rule.status, {
            ...staticHeaders,
            Location: targetRaw
          });
          res.end();
          return;
        }
      }

      // Step 4: Direct function routes (/api/<fn> or /.netlify/functions/<fn>)
      const directFnName = extractFunctionName(normalizedPath);
      if (directFnName) {
        await dispatchFunction(req, res, directFnName, normalizedPath, rawSearch, staticHeaders, baseUrl);
        return;
      }

      // Step 5: Static files
      if (req.method === 'GET' || req.method === 'HEAD') {
        const resolved = resolveStaticFile(publishRoot, normalizedPath);
        if (resolved) {
          sendStaticFile(req, res, resolved, staticHeaders);
          return;
        }
      }

      // Step 6: Non-forced redirects (e.g., SPA fallback)
      for (const rule of compiledRedirects) {
        if (rule.force) continue;
        const params = rule.match(normalizedPath);
        if (!params) continue;

        const targetRaw = applyTargetSubstitution(rule.to, params);
        const [targetPathOnly] = targetRaw.split('?');

        if (rule.status === 200) {
          const fnName = extractFunctionName(targetPathOnly);
          if (fnName) {
            await dispatchFunction(req, res, fnName, normalizedPath, rawSearch, staticHeaders, baseUrl);
            return;
          }
          const rewritten = resolveStaticFile(publishRoot, targetPathOnly);
          if (rewritten) {
            sendStaticFile(req, res, rewritten, computeStaticHeaders(targetPathOnly));
            return;
          }
        } else if (rule.status === 404) {
          const customResolved = resolveStaticFile(publishRoot, targetPathOnly);
          send404Html(res, staticHeaders, customResolved?.filePath || null);
          return;
        } else if ([301, 302, 303, 307, 308].includes(rule.status)) {
          res.writeHead(rule.status, {
            ...staticHeaders,
            Location: targetRaw
          });
          res.end();
          return;
        }
      }

      send404Html(res, staticHeaders);
    } catch (err) {
      const msg = Buffer.from(`500 Internal Server Error: ${err?.message || err}`, 'utf8');
      if (!res.headersSent) {
        res.writeHead(500, {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Length': String(msg.length)
        });
      }
      res.end(msg);
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve();
    });
  });

  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  baseUrl = `http://127.0.0.1:${port}`;

  let closed = false;
  return {
    baseUrl,
    port,
    blobsStore: blobsEntry,
    tomlConfig,
    resetFunctions() {
      loadGen += 1;
      fnCache.clear();
    },
    async close() {
      if (closed) return;
      closed = true;
      fnCache.clear();
      globalThis[REG_SYM].delete(serverId);
      if (typeof server.closeAllConnections === 'function') {
        server.closeAllConnections();
      }
      await new Promise((resolve) => server.close(() => resolve()));
    }
  };
}
