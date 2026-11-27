import crypto from 'node:crypto';

export function createMemoryStore(initial = {}) {
  const data = new Map();
  for (const [k, v] of Object.entries(initial)) {
    data.set(k, structuredClone(v));
  }

  return {
    _data: data,
    async get(key, opts = {}) {
      if (!data.has(key)) return null;
      const val = structuredClone(data.get(key));
      if (opts.type === 'json') return val;
      return JSON.stringify(val);
    },
    async setJSON(key, value) {
      data.set(key, structuredClone(value));
      return { modified: true, etag: `"${data.size}"` };
    }
  };
}

export function createThrowingStore({ failOnGet = true, failOnSet = true, initial = {} } = {}) {
  const backing = createMemoryStore(initial);
  return {
    async get(key, opts) {
      if (failOnGet) throw new Error('Simulated Blobs read failure');
      return backing.get(key, opts);
    },
    async setJSON(key, value) {
      if (failOnSet) throw new Error('Simulated Blobs write failure');
      return backing.setJSON(key, value);
    }
  };
}

export function makeJsonRequest(url, body, { method = 'POST', headers = {} } = {}) {
  const serialized = typeof body === 'string' ? body : JSON.stringify(body);
  return new Request(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers
    },
    body: serialized
  });
}

export function sha256Hex(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}
