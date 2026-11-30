import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { CHROME_PATH, DEFAULT_TIMEOUT_MS, VIEWPORTS } from './config.mjs';

const KEY_DEFS = {
  Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r', unmodifiedText: '\r' },
  Tab: { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 },
  Escape: { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 },
  Backspace: { key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 },
  Delete: { key: 'Delete', code: 'Delete', windowsVirtualKeyCode: 46 },
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 },
  ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 },
  Home: { key: 'Home', code: 'Home', windowsVirtualKeyCode: 36 },
  End: { key: 'End', code: 'End', windowsVirtualKeyCode: 35 },
  Space: { key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ', unmodifiedText: ' ' },
  ' ': { key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ', unmodifiedText: ' ' }
};

function resolveKeyDescriptor(key) {
  if (Object.hasOwn(KEY_DEFS, key)) {
    return KEY_DEFS[key];
  }
  if (typeof key === 'string' && key.length === 1) {
    const upper = key.toUpperCase();
    const charCode = upper.charCodeAt(0);
    let code = '';
    if (charCode >= 65 && charCode <= 90) {
      code = `Key${upper}`;
    } else if (charCode >= 48 && charCode <= 57) {
      code = `Digit${upper}`;
    }
    return {
      key,
      code,
      windowsVirtualKeyCode: charCode,
      text: key,
      unmodifiedText: key
    };
  }
  return { key, code: key, windowsVirtualKeyCode: 0 };
}

function formatRemoteException(exceptionDetails) {
  if (!exceptionDetails) return 'Unknown evaluation error';
  if (exceptionDetails.exception?.description) {
    return exceptionDetails.exception.description;
  }
  if (exceptionDetails.exception?.value !== undefined) {
    return String(exceptionDetails.exception.value);
  }
  return exceptionDetails.text || 'Evaluation failed';
}

async function discoverWsUrl(chromeProc, userDataDir, timeoutMs = 15_000) {
  const activePortFile = path.join(userDataDir, 'DevToolsActivePort');
  let stderrBuf = '';

  return new Promise((resolve, reject) => {
    let settled = false;
    let pollTimer = null;

    const cleanup = () => {
      if (pollTimer) clearInterval(pollTimer);
      clearTimeout(deadline);
      chromeProc.stderr?.off('data', onStderr);
      chromeProc.off('exit', onExit);
      chromeProc.off('error', onProcError);
    };

    const finish = (err, wsUrl) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (err) reject(err);
      else resolve(wsUrl);
    };

    const onStderr = (chunk) => {
      stderrBuf += chunk.toString('utf8');
      const m = /DevTools listening on (ws:\/\/[^\s\r\n]+)/.exec(stderrBuf);
      if (m) {
        finish(null, m[1]);
      }
    };

    const onExit = (code, signal) => {
      finish(
        new Error(
          `Chrome exited prematurely (code=${code}, signal=${signal}). stderr:\n${stderrBuf}`
        )
      );
    };

    const onProcError = (err) => {
      finish(new Error(`Failed to spawn Chrome: ${err.message}`));
    };

    const deadline = setTimeout(() => {
      finish(
        new Error(
          `Timed out waiting for Chrome DevTools WebSocket after ${timeoutMs}ms. stderr:\n${stderrBuf}`
        )
      );
    }, timeoutMs);

    chromeProc.stderr?.on('data', onStderr);
    chromeProc.once('exit', onExit);
    chromeProc.once('error', onProcError);

    pollTimer = setInterval(async () => {
      if (settled) return;
      try {
        const txt = await fsp.readFile(activePortFile, 'utf8');
        const lines = txt.split(/\r?\n/).filter(Boolean);
        if (lines.length >= 2 && /^\d+$/.test(lines[0])) {
          finish(null, `ws://127.0.0.1:${lines[0]}${lines[1]}`);
        }
      } catch {
        // file not written yet
      }
    }, 25);
  });
}

function buildClockMockScript(baseMs, freeze) {
  return `(() => {
    const dateSym = Symbol.for('__dwE2eRealDate');
    const RealDate = globalThis[dateSym] || globalThis.Date;
    globalThis[dateSym] = RealDate;

    const fmtDescSym = Symbol.for('__dwE2eRealIntlDateTimeFormatDesc');
    const realFormatDesc =
      globalThis[fmtDescSym] ||
      Object.getOwnPropertyDescriptor(Intl.DateTimeFormat.prototype, 'format');
    globalThis[fmtDescSym] = realFormatDesc;

    const partsDescSym = Symbol.for('__dwE2eRealIntlDateTimeFormatToPartsDesc');
    const realPartsDesc =
      globalThis[partsDescSym] ||
      Object.getOwnPropertyDescriptor(Intl.DateTimeFormat.prototype, 'formatToParts');
    globalThis[partsDescSym] = realPartsDesc;

    const startRealNow = RealDate.now();
    const baseTime = ${Number(baseMs)};
    const isFrozen = ${Boolean(freeze)};
    const currentNow = () => isFrozen ? baseTime : baseTime + (RealDate.now() - startRealNow);

    const DateProxy = new Proxy(RealDate, {
      construct(target, args, newTarget) {
        if (args.length === 0) {
          return Reflect.construct(target, [currentNow()], newTarget);
        }
        return Reflect.construct(target, args, newTarget);
      },
      apply() {
        return new RealDate(currentNow()).toString();
      },
      get(target, prop, receiver) {
        if (prop === 'now') {
          return () => currentNow();
        }
        const val = Reflect.get(target, prop, receiver);
        return typeof val === 'function' ? val.bind(target) : val;
      }
    });

    globalThis.Date = DateProxy;

    if (realFormatDesc) {
      if (typeof realFormatDesc.get === 'function') {
        Object.defineProperty(Intl.DateTimeFormat.prototype, 'format', {
          configurable: true,
          enumerable: Boolean(realFormatDesc.enumerable),
          get() {
            const boundOriginal = realFormatDesc.get.call(this);
            return function format(date) {
              if (arguments.length === 0 || date === undefined) {
                return boundOriginal(currentNow());
              }
              return boundOriginal.apply(this, arguments);
            };
          }
        });
      } else if (typeof realFormatDesc.value === 'function') {
        Object.defineProperty(Intl.DateTimeFormat.prototype, 'format', {
          configurable: true,
          enumerable: Boolean(realFormatDesc.enumerable),
          writable: true,
          value: function format(date) {
            if (arguments.length === 0 || date === undefined) {
              return realFormatDesc.value.call(this, currentNow());
            }
            return realFormatDesc.value.apply(this, arguments);
          }
        });
      }
    }

    if (realPartsDesc && typeof realPartsDesc.value === 'function') {
      Object.defineProperty(Intl.DateTimeFormat.prototype, 'formatToParts', {
        configurable: true,
        enumerable: Boolean(realPartsDesc.enumerable),
        writable: true,
        value: function formatToParts(date) {
          if (arguments.length === 0 || date === undefined) {
            return realPartsDesc.value.call(this, currentNow());
          }
          return realPartsDesc.value.apply(this, arguments);
        }
      });
    }
  })();`;
}

const SESSIONS_SYM = Symbol.for('daily_websites.e2e.activeChromeCleanup');
const SIGNAL_HOOK_SYM = Symbol.for('daily_websites.e2e.chromeSignalHooksInstalled');

if (!globalThis[SESSIONS_SYM]) {
  globalThis[SESSIONS_SYM] = new Set();
}

function runAllEmergencyCleanups() {
  for (const fn of Array.from(globalThis[SESSIONS_SYM])) {
    try {
      fn();
    } catch {
      // ignore
    }
  }
}

function ensureProcessCleanupHooks() {
  if (globalThis[SIGNAL_HOOK_SYM]) return;
  globalThis[SIGNAL_HOOK_SYM] = true;

  process.on('exit', runAllEmergencyCleanups);
  process.on('SIGINT', () => {
    runAllEmergencyCleanups();
    process.exit(130);
  });
  process.on('SIGTERM', () => {
    runAllEmergencyCleanups();
    process.exit(143);
  });
}

export async function launchChromeSession(options = {}) {
  ensureProcessCleanupHooks();

  const chromePath = options.chromePath || CHROME_PATH;
  if (!chromePath || !fs.existsSync(chromePath)) {
    throw new Error(`Chrome executable not found at: ${chromePath}`);
  }

  const userDataDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dw-e2e-chrome-'));
  const launchArgs = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    ...(options.args || []),
    'about:blank'
  ];

  const chromeProc = spawn(chromePath, launchArgs, {
    stdio: ['ignore', 'ignore', 'pipe'],
    windowsHide: true
  });

  let ws = null;
  let nextId = 1;
  const pending = new Map();
  const sessionListeners = new Map();
  const openPages = new Set();
  let closingPromise = null;
  let closed = false;

  const emergencySyncCleanup = () => {
    globalThis[SESSIONS_SYM].delete(emergencySyncCleanup);
    try {
      if (chromeProc.exitCode === null && chromeProc.pid) {
        if (process.platform === 'win32') {
          execFileSync('taskkill', ['/PID', String(chromeProc.pid), '/T', '/F'], {
            stdio: 'ignore',
            windowsHide: true
          });
        } else {
          chromeProc.kill('SIGKILL');
        }
      }
    } catch {
      try {
        if (chromeProc.exitCode === null) chromeProc.kill('SIGKILL');
      } catch {
        // ignore
      }
    }
    try {
      fs.rmSync(userDataDir, {
        recursive: true,
        force: true,
        maxRetries: 15,
        retryDelay: 100
      });
    } catch {
      // ignore
    }
    if (fs.existsSync(userDataDir)) {
      const deadline = Date.now() + 1500;
      const waitBuf = new Int32Array(new SharedArrayBuffer(4));
      while (fs.existsSync(userDataDir) && Date.now() < deadline) {
        try {
          Atomics.wait(waitBuf, 0, 0, 100);
          fs.rmSync(userDataDir, {
            recursive: true,
            force: true,
            maxRetries: 5,
            retryDelay: 50
          });
        } catch {
          // ignore
        }
      }
    }
  };

  globalThis[SESSIONS_SYM].add(emergencySyncCleanup);

  try {
    const wsUrl = await discoverWsUrl(chromeProc, userDataDir, options.launchTimeoutMs ?? 15_000);
    ws = new WebSocket(wsUrl);

    await new Promise((resolve, reject) => {
      const onOpen = () => {
        cleanupWsInit();
        resolve();
      };
      const onError = (ev) => {
        cleanupWsInit();
        reject(new Error(`CDP WebSocket error: ${ev?.message || 'connection failed'}`));
      };
      const cleanupWsInit = () => {
        ws.removeEventListener('open', onOpen);
        ws.removeEventListener('error', onError);
      };
      ws.addEventListener('open', onOpen);
      ws.addEventListener('error', onError);
    });

    ws.addEventListener('message', (event) => {
      let msg;
      try {
        msg = JSON.parse(typeof event.data === 'string' ? event.data : event.data.toString());
      } catch {
        return;
      }

      if (msg.id !== undefined) {
        const entry = pending.get(msg.id);
        if (entry) {
          pending.delete(msg.id);
          clearTimeout(entry.timer);
          if (msg.error) {
            entry.reject(new Error(`CDP ${entry.method} failed: ${msg.error.message} (${msg.error.code})`));
          } else {
            entry.resolve(msg.result ?? {});
          }
        }
        return;
      }

      if (msg.method && msg.sessionId) {
        const listeners = sessionListeners.get(msg.sessionId);
        if (listeners) {
          for (const fn of listeners) {
            try {
              fn(msg.method, msg.params || {});
            } catch {
              // ignore listener errors
            }
          }
        }
      }
    });

    ws.addEventListener('close', () => {
      for (const [id, entry] of pending.entries()) {
        clearTimeout(entry.timer);
        entry.reject(new Error(`CDP WebSocket closed before ${entry.method} completed`));
        pending.delete(id);
      }
    });
  } catch (err) {
    emergencySyncCleanup();
    throw err;
  }

  function send(method, params = {}, sessionId = undefined, timeoutMs = DEFAULT_TIMEOUT_MS) {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error(`Cannot send CDP ${method}: WebSocket is not open`));
    }
    const id = nextId;
    nextId += 1;

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`CDP ${method} timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      pending.set(id, { resolve, reject, timer, method });
      const payload = sessionId ? { id, sessionId, method, params } : { id, method, params };
      ws.send(JSON.stringify(payload));
    });
  }

  function addSessionListener(sessionId, fn) {
    let set = sessionListeners.get(sessionId);
    if (!set) {
      set = new Set();
      sessionListeners.set(sessionId, set);
    }
    set.add(fn);
    return () => {
      set.delete(fn);
      if (set.size === 0) sessionListeners.delete(sessionId);
    };
  }

  async function close() {
    if (closingPromise) return closingPromise;
    closingPromise = (async () => {
      if (closed) return;
      closed = true;
      globalThis[SESSIONS_SYM].delete(emergencySyncCleanup);

      for (const page of Array.from(openPages)) {
        try {
          await page.close();
        } catch {
          // ignore
        }
      }

      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          await send('Browser.close', {}, undefined, 1500);
        } catch {
          // ignore
        }
        try {
          ws.close();
        } catch {
          // ignore
        }
      }

      const waitForExit = (ms) =>
        new Promise((resolve) => {
          if (chromeProc.exitCode !== null) {
            resolve(true);
            return;
          }
          const t = setTimeout(() => {
            chromeProc.off('exit', onExit);
            resolve(false);
          }, ms);
          const onExit = () => {
            clearTimeout(t);
            resolve(true);
          };
          chromeProc.once('exit', onExit);
        });

      let exited = await waitForExit(1500);
      if (!exited && chromeProc.exitCode === null) {
        try {
          chromeProc.kill();
        } catch {
          // ignore
        }
        exited = await waitForExit(500);
      }

      if (!exited && chromeProc.exitCode === null && chromeProc.pid) {
        try {
          if (process.platform === 'win32') {
            execFileSync('taskkill', ['/PID', String(chromeProc.pid), '/T', '/F'], {
              stdio: 'ignore'
            });
          } else {
            chromeProc.kill('SIGKILL');
          }
        } catch {
          // ignore
        }
        await waitForExit(500);
      }

      await fsp.rm(userDataDir, {
        recursive: true,
        force: true,
        maxRetries: 10,
        retryDelay: 100
      });
    })();

    return closingPromise;
  }

  async function newPage(pageOptions = {}) {
    if (closed) {
      throw new Error('Cannot create page: Chrome session is closed');
    }

    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });

    const pageSend = (method, params = {}, timeoutMs = DEFAULT_TIMEOUT_MS) =>
      send(method, params, sessionId, timeoutMs);

    await pageSend('Page.enable');
    await pageSend('Runtime.enable');
    await pageSend('Network.enable');
    await pageSend('Performance.enable');

    const consoleErrors = [];
    const pageErrors = [];
    const requestMap = new Map();
    const failedRequests = [];
    const loadWaiters = new Set();
    const domReadyWaiters = new Set();
    let currentOrigin = '';
    let clockScriptId = null;
    let pageClosed = false;

    const removeListener = addSessionListener(sessionId, (method, params) => {
      if (method === 'Page.loadEventFired') {
        for (const w of Array.from(loadWaiters)) {
          loadWaiters.delete(w);
          w.resolve();
        }
      } else if (method === 'Page.domContentEventFired') {
        for (const w of Array.from(domReadyWaiters)) {
          domReadyWaiters.delete(w);
          w.resolve();
        }
      } else if (method === 'Runtime.consoleAPICalled') {
        if (params.type === 'error' || params.type === 'assert') {
          const textParts = (params.args || []).map((a) => {
            if (a.value !== undefined) return String(a.value);
            if (a.description) return a.description;
            return a.type || '';
          });
          consoleErrors.push({
            type: params.type,
            text: textParts.join(' '),
            timestamp: params.timestamp || Date.now()
          });
        }
      } else if (method === 'Runtime.exceptionThrown') {
        const det = params.exceptionDetails || {};
        pageErrors.push({
          text: det.text || 'Uncaught exception',
          description: formatRemoteException(det),
          lineNumber: det.lineNumber,
          columnNumber: det.columnNumber,
          url: det.url || '',
          timestamp: params.timestamp || Date.now()
        });
      } else if (method === 'Network.requestWillBeSent') {
        if (requestMap.size >= 2000) {
          const firstKey = requestMap.keys().next().value;
          if (firstKey !== undefined) requestMap.delete(firstKey);
        }
        requestMap.set(params.requestId, {
          url: params.request?.url || '',
          method: params.request?.method || 'GET',
          resourceType: params.type || 'Other'
        });
      } else if (method === 'Network.responseReceived') {
        const status = params.response?.status ?? 0;
        if (status >= 400) {
          const reqInfo = requestMap.get(params.requestId);
          failedRequests.push({
            url: params.response?.url || reqInfo?.url || '',
            status,
            statusText: params.response?.statusText || '',
            method: reqInfo?.method || 'GET',
            resourceType: params.type || reqInfo?.resourceType || 'Other',
            failed: false,
            pageOrigin: currentOrigin
          });
        }
      } else if (method === 'Network.loadingFailed') {
        if (!params.canceled || params.blockedReason) {
          const reqInfo = requestMap.get(params.requestId);
          failedRequests.push({
            url: reqInfo?.url || '',
            status: 0,
            errorText: params.errorText || params.blockedReason || 'Network loading failed',
            blockedReason: params.blockedReason || null,
            method: reqInfo?.method || 'GET',
            resourceType: params.type || reqInfo?.resourceType || 'Other',
            failed: true,
            pageOrigin: currentOrigin
          });
        }
      }
    });

    async function setViewport(presetOrConfig) {
      const vp =
        typeof presetOrConfig === 'string'
          ? VIEWPORTS[presetOrConfig]
          : presetOrConfig;
      if (!vp || !vp.width || !vp.height) {
        throw new Error(`Invalid viewport preset/config: ${JSON.stringify(presetOrConfig)}`);
      }
      const screenOrientation =
        vp.width >= vp.height
          ? { type: 'landscapePrimary', angle: 90 }
          : { type: 'portraitPrimary', angle: 0 };

      await pageSend('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: vp.deviceScaleFactor ?? 1,
        mobile: Boolean(vp.mobile),
        screenWidth: vp.width,
        screenHeight: vp.height,
        positionX: 0,
        positionY: 0,
        screenOrientation
      });

      const touchParams = vp.hasTouch
        ? { enabled: true, maxTouchPoints: 5 }
        : { enabled: false };
      await pageSend('Emulation.setTouchEmulationEnabled', touchParams);
    }

    async function evaluate(fnOrExpr, ...args) {
      const expression =
        typeof fnOrExpr === 'function'
          ? `(${fnOrExpr.toString()})(...${JSON.stringify(args)})`
          : String(fnOrExpr);

      const res = await pageSend('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true
      });

      if (res.exceptionDetails) {
        throw new Error(`Page evaluate error: ${formatRemoteException(res.exceptionDetails)}`);
      }
      return res.result ? res.result.value : undefined;
    }

    async function goto(url, { waitUntil = 'load', timeoutMs = 15_000 } = {}) {
      try {
        const parsed = new URL(url);
        currentOrigin = parsed.origin === 'null' ? '' : parsed.origin;
      } catch {
        currentOrigin = '';
      }

      const waiterSet = waitUntil === 'domcontentloaded' ? domReadyWaiters : loadWaiters;
      let settled = false;
      let waiterObj;

      const waitPromise = new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          if (settled) return;
          settled = true;
          waiterSet.delete(waiterObj);
          reject(new Error(`Timed out waiting for ${waitUntil} on ${url} after ${timeoutMs}ms`));
        }, timeoutMs);

        waiterObj = {
          resolve: () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve();
          },
          reject: (err) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            reject(err);
          }
        };
        waiterSet.add(waiterObj);
      });

      const navResult = await pageSend('Page.navigate', { url }, timeoutMs);
      if (navResult.errorText) {
        waiterSet.delete(waiterObj);
        waiterObj.reject(new Error(`Navigation to ${url} failed: ${navResult.errorText}`));
      }
      await waitPromise;
    }

    async function getCenterForSelector(selector) {
      const rect = await evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        el.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'center' });
        const r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, width: r.width, height: r.height };
      }, selector);

      if (!rect) {
        throw new Error(`Element not found for selector: ${selector}`);
      }
      if (rect.width <= 0 || rect.height <= 0) {
        throw new Error(`Element "${selector}" has zero bounding box (${rect.width}x${rect.height})`);
      }
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
      };
    }

    async function click(selector) {
      const { x, y } = await getCenterForSelector(selector);
      await pageSend('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x,
        y
      });
      await pageSend('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x,
        y,
        button: 'left',
        clickCount: 1
      });
      await pageSend('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x,
        y,
        button: 'left',
        clickCount: 1
      });
    }

    async function drag(selector, dx, dy, steps = 8) {
      const { x, y } = await getCenterForSelector(selector);
      await pageSend('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x,
        y
      });
      await pageSend('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x,
        y,
        button: 'left',
        clickCount: 1
      });
      const count = Math.max(1, steps);
      for (let i = 1; i <= count; i += 1) {
        await pageSend('Input.dispatchMouseEvent', {
          type: 'mouseMoved',
          x: x + (dx * i) / count,
          y: y + (dy * i) / count,
          button: 'left',
          buttons: 1
        });
      }
      await pageSend('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: x + dx,
        y: y + dy,
        button: 'left',
        clickCount: 1
      });
    }

    async function dblclick(selector) {
      const { x, y } = await getCenterForSelector(selector);
      await pageSend('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await pageSend('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await pageSend('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
      await pageSend('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 2 });
      await pageSend('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 2 });
    }

    async function tap(x, y) {
      await pageSend('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x, y, id: 0 }]
      });
      await pageSend('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: []
      });
    }

    async function tapSelector(selector) {
      const { x, y } = await getCenterForSelector(selector);
      await tap(x, y);
    }

    async function pressKey(key) {
      const desc = resolveKeyDescriptor(key);
      await pageSend('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: desc.key,
        code: desc.code,
        windowsVirtualKeyCode: desc.windowsVirtualKeyCode,
        ...(desc.text ? { text: desc.text, unmodifiedText: desc.unmodifiedText || desc.text } : {})
      });
      await pageSend('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: desc.key,
        code: desc.code,
        windowsVirtualKeyCode: desc.windowsVirtualKeyCode
      });
    }

    async function type(selector, text, { clear = false } = {}) {
      await click(selector);
      if (clear) {
        await evaluate((sel) => {
          const el = document.querySelector(sel);
          if (el && 'value' in el) {
            el.focus();
            el.value = '';
            el.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }, selector);
      }
      for (const ch of String(text)) {
        if (ch === '\n') {
          await pressKey('Enter');
        } else {
          await pressKey(ch);
        }
      }
    }

    async function waitFor(fnOrSelector, timeoutMs = 5000, pollMs = 50) {
      const deadline = Date.now() + timeoutMs;
      while (Date.now() <= deadline) {
        const res =
          typeof fnOrSelector === 'string'
            ? await evaluate((sel) => Boolean(document.querySelector(sel)), fnOrSelector)
            : await evaluate(fnOrSelector);
        if (res) return res;
        await new Promise((r) => setTimeout(r, pollMs));
      }
      throw new Error(
        `waitFor timed out after ${timeoutMs}ms for ${typeof fnOrSelector === 'string' ? fnOrSelector : 'predicate'}`
      );
    }

    async function measureFPS(durationMs = 1000) {
      return evaluate(
        (dur) =>
          new Promise((resolve) => {
            const deltas = [];
            let startTs = 0;
            let lastTs = 0;
            function tick(ts) {
              if (!startTs) {
                startTs = ts;
                lastTs = ts;
                requestAnimationFrame(tick);
                return;
              }
              const delta = ts - lastTs;
              deltas.push(delta);
              lastTs = ts;
              if (ts - startTs >= dur && deltas.length >= 2) {
                const elapsedMs = ts - startTs;
                const frameCount = deltas.length;
                const sorted = [...deltas].sort((a, b) => a - b);
                const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
                const maxFrameMs = sorted[sorted.length - 1];
                const droppedFrames = deltas.filter((d) => d > 25).length;
                resolve({
                  fps: elapsedMs > 0 ? (frameCount / elapsedMs) * 1000 : 0,
                  frameCount,
                  elapsedMs,
                  avgFrameMs: frameCount > 0 ? elapsedMs / frameCount : 0,
                  p95FrameMs: sorted[p95Idx],
                  maxFrameMs,
                  droppedFrames
                });
                return;
              }
              requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
          }),
        durationMs
      );
    }

    async function getHeapUsedBytes() {
      const { metrics } = await pageSend('Performance.getMetrics');
      const item = (metrics || []).find((m) => m.name === 'JSHeapUsedSize');
      return item ? item.value : 0;
    }

    async function setClockMock(isoOrEpochMs, { freeze = false } = {}) {
      if (clockScriptId) {
        try {
          await pageSend('Page.removeScriptToEvaluateOnNewDocument', {
            identifier: clockScriptId
          });
        } catch {
          // ignore
        }
        clockScriptId = null;
      }

      if (isoOrEpochMs === null || isoOrEpochMs === undefined) {
        try {
          await evaluate(() => {
            const dateSym = Symbol.for('__dwE2eRealDate');
            if (globalThis[dateSym]) {
              globalThis.Date = globalThis[dateSym];
            }
            const fmtDescSym = Symbol.for('__dwE2eRealIntlDateTimeFormatDesc');
            if (globalThis[fmtDescSym]) {
              Object.defineProperty(
                Intl.DateTimeFormat.prototype,
                'format',
                globalThis[fmtDescSym]
              );
            }
            const partsDescSym = Symbol.for('__dwE2eRealIntlDateTimeFormatToPartsDesc');
            if (globalThis[partsDescSym]) {
              Object.defineProperty(
                Intl.DateTimeFormat.prototype,
                'formatToParts',
                globalThis[partsDescSym]
              );
            }
          });
        } catch {
          // ignore if page not ready
        }
        return;
      }

      let baseMs;
      if (isoOrEpochMs instanceof Date) {
        baseMs = isoOrEpochMs.getTime();
      } else if (typeof isoOrEpochMs === 'number') {
        baseMs = isoOrEpochMs;
      } else {
        baseMs = Date.parse(String(isoOrEpochMs));
      }
      if (!Number.isFinite(baseMs)) {
        throw new Error(`Invalid clock mock timestamp: ${isoOrEpochMs}`);
      }

      const source = buildClockMockScript(baseMs, freeze);
      const { identifier } = await pageSend('Page.addScriptToEvaluateOnNewDocument', { source });
      clockScriptId = identifier;
    }

    async function getLocalStorage(key) {
      return evaluate(
        (k) => {
          if (k === undefined || k === null) {
            const out = {};
            for (let i = 0; i < window.localStorage.length; i += 1) {
              const name = window.localStorage.key(i);
              if (name !== null) out[name] = window.localStorage.getItem(name);
            }
            return out;
          }
          return window.localStorage.getItem(k);
        },
        key === undefined ? null : key
      );
    }

    async function setLocalStorage(entries) {
      await evaluate((obj) => {
        for (const [k, v] of Object.entries(obj)) {
          window.localStorage.setItem(k, String(v));
        }
      }, entries);
    }

    async function clearLocalStorage() {
      await evaluate(() => {
        window.localStorage.clear();
      });
    }

    function getConsoleErrors() {
      return consoleErrors.map((e) => ({ ...e }));
    }

    function getPageErrors() {
      return pageErrors.map((e) => ({ ...e }));
    }

    function getFailedRequests({ ignoreUrlPatterns = [] } = {}) {
      return failedRequests
        .filter((req) => {
          if (!ignoreUrlPatterns.length) return true;
          return !ignoreUrlPatterns.some((pat) =>
            pat instanceof RegExp ? pat.test(req.url) : req.url.includes(String(pat))
          );
        })
        .map((r) => ({ ...r }));
    }

    function clearCapturedErrors() {
      consoleErrors.length = 0;
      pageErrors.length = 0;
      failedRequests.length = 0;
    }

    async function pageClose() {
      if (pageClosed) return;
      pageClosed = true;
      openPages.delete(page);
      removeListener();
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          await send('Target.closeTarget', { targetId }, undefined, 1500);
        } catch {
          // ignore
        }
      }
    }

    const page = {
      targetId,
      sessionId,
      goto,
      setViewport,
      evaluate,
      click,
      drag,
      dblclick,
      tap,
      tapSelector,
      type,
      pressKey,
      waitFor,
      getConsoleErrors,
      getPageErrors,
      getFailedRequests,
      clearCapturedErrors,
      measureFPS,
      getHeapUsedBytes,
      setClockMock,
      getLocalStorage,
      setLocalStorage,
      clearLocalStorage,
      close: pageClose
    };

    openPages.add(page);

    if (pageOptions.viewport) {
      await setViewport(pageOptions.viewport);
    }

    return page;
  }

  return {
    userDataDir,
    chromePid: chromeProc.pid,
    newPage,
    close
  };
}
