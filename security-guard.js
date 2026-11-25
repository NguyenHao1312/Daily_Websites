/* ============================================================================
   Daily_Websites — Client Security Guard & Anti-DDoS Throttle (security-guard.js)
   - Allowlist enforcement for scripts, frames, links, and forms
   - Basic client rate limiting & storage caps to prevent flood/overflow
   - Automatic non-interactive Lockdown on tampering, Trojan, or unknown links
   ============================================================================ */
(function () {
  'use strict';

  const ALLOWED_EXTERNAL_HOSTS = Object.freeze([
    'fonts.googleapis.com',
    'fonts.gstatic.com',
    'clock-time-1305.netlify.app',
    'birthday-magic-1305.netlify.app',
    'museum-frontend-1305.netlify.app'
  ]);
  const ALLOWED_LOCAL_SCRIPTS = Object.freeze([
    '/security-guard.js',
    '/exhibition.js',
    '/game-2048.js'
  ]);
  const TROJAN_PATTERNS = [
    /\beval\s*\(/i,
    /\bnew\s+Function\b/i,
    /\bdocument\.write\s*\(/i,
    /\bWebSocket\s*\(/i,
    /coinhive|cryptonight|miner/i
  ];
  const DANGEROUS_SCHEME_RE = /^(javascript|vbscript|data\s*:\s*text\/html)/i;
  const BLOCKED_EVENTS = Object.freeze([
    'click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup',
    'touchstart', 'touchend', 'keydown', 'keyup', 'keypress', 'submit',
    'contextmenu', 'input', 'change'
  ]);

  const rateStore = new Map();
  let isLockedDown = false;
  let observer = null;
  let channel = null;

  function isSafeUrl(raw, allowDataImage = false) {
    const val = String(raw || '').trim();
    if (!val || val.startsWith('#')) return true;
    if (DANGEROUS_SCHEME_RE.test(val)) return false;
    if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|svg\+xml);/i.test(val)) return true;
    if (/^(blob:|data:)/i.test(val)) return false;

    let parsed;
    try {
      parsed = new URL(val, window.location.href);
    } catch {
      return false;
    }

    if (parsed.origin === window.location.origin) return true;
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;

    const host = parsed.hostname.toLowerCase();
    if (host === 'github.com') {
      return /^\/NguyenHao1312(\/|$)/i.test(parsed.pathname);
    }
    return ALLOWED_EXTERNAL_HOSTS.includes(host);
  }

  function isAllowedScriptNode(el) {
    const src = el.getAttribute('src');
    if (src) {
      try {
        const parsed = new URL(src, window.location.href);
        if (parsed.origin !== window.location.origin) return false;
        return ALLOWED_LOCAL_SCRIPTS.some((path) => parsed.pathname.endsWith(path));
      } catch {
        return false;
      }
    }
    const code = el.textContent || '';
    if (code.trim().length > 0) {
      return !TROJAN_PATTERNS.some((re) => re.test(code));
    }
    return true;
  }

  function inspectNode(node) {
    if (isLockedDown || !node || node.nodeType !== 1) return;
    if (node.id === 'aug-lockdown-overlay' || node.closest?.('#aug-lockdown-overlay')) return;

    const tag = node.tagName;
    if (tag === 'OBJECT' || tag === 'EMBED' || tag === 'BASE') {
      triggerLockdown(`BLOCKED_ELEMENT_${tag}`);
      return;
    }
    if (tag === 'SCRIPT' && !isAllowedScriptNode(node)) {
      triggerLockdown('UNAUTHORIZED_SCRIPT');
      return;
    }
    if (tag === 'IFRAME') {
      const src = node.getAttribute('src');
      if (src && !isSafeUrl(src, false)) {
        triggerLockdown('UNAUTHORIZED_FRAME');
        return;
      }
      if (src) {
        try {
          const parsed = new URL(src, window.location.href);
          if (parsed.origin !== window.location.origin) {
            triggerLockdown('EXTERNAL_FRAME');
            return;
          }
        } catch {
          triggerLockdown('INVALID_FRAME');
          return;
        }
      }
    }
    if ((tag === 'A' || tag === 'AREA') && node.hasAttribute('href')) {
      if (!isSafeUrl(node.getAttribute('href'), false)) {
        triggerLockdown('UNAUTHORIZED_LINK');
        return;
      }
    }
    if (tag === 'FORM' && node.hasAttribute('action')) {
      if (!isSafeUrl(node.getAttribute('action'), false)) {
        triggerLockdown('UNAUTHORIZED_FORM_ACTION');
        return;
      }
    }

    if (node.attributes) {
      for (let i = 0; i < node.attributes.length; i++) {
        const attrName = node.attributes[i].name.toLowerCase();
        const attrVal = node.attributes[i].value || '';
        if (attrName.startsWith('on')) {
          triggerLockdown('INLINE_HANDLER_INJECTION');
          return;
        }
        if ((attrName === 'href' || attrName === 'src' || attrName === 'action') && DANGEROUS_SCHEME_RE.test(attrVal)) {
          triggerLockdown('DANGEROUS_URI_SCHEME');
          return;
        }
      }
    }

    if (node.children && node.children.length > 0) {
      for (let i = 0; i < node.children.length; i++) {
        inspectNode(node.children[i]);
      }
    }
  }

  function blockEvent(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    return false;
  }

  function triggerLockdown(reasonCode, fromBroadcast = false) {
    if (isLockedDown) return;
    isLockedDown = true;

    if (observer) {
      observer.disconnect();
      observer = null;
    }

    if (!fromBroadcast && channel) {
      try {
        channel.postMessage({ type: 'AUG_LOCKDOWN', code: reasonCode });
      } catch {
        // Ignore channel failures
      }
    }

    try {
      if (typeof document.getAnimations === 'function') {
        document.getAnimations().forEach((anim) => anim.cancel());
      }
    } catch {
      // Ignore animation cancel errors
    }

    BLOCKED_EVENTS.forEach((evt) => {
      window.addEventListener(evt, blockEvent, { capture: true, passive: false });
      document.addEventListener(evt, blockEvent, { capture: true, passive: false });
    });

    const renderLockScreen = () => {
      if (!document.body) return;
      document.body.replaceChildren();
      document.body.style.margin = '0';
      document.body.style.background = '#09090b';
      document.body.style.color = '#f4f4f5';
      document.body.style.overflow = 'hidden';
      document.body.style.pointerEvents = 'none';
      document.body.style.userSelect = 'none';

      const overlay = document.createElement('div');
      overlay.id = 'aug-lockdown-overlay';
      overlay.setAttribute('role', 'alertdialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.style.cssText =
        'position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:24px;' +
        'background:radial-gradient(circle at 50% 35%,rgba(190,18,60,0.26),#09090b 70%);' +
        'font-family:system-ui,-apple-system,sans-serif;text-align:center;pointer-events:none;';

      const card = document.createElement('div');
      card.style.cssText =
        'max-width:560px;padding:32px 28px;border:1px solid rgba(244,63,94,0.55);' +
        'background:#121014;box-shadow:0 24px 64px rgba(0,0,0,0.75);';

      const badge = document.createElement('div');
      badge.textContent = 'SECURITY LOCKDOWN · WEBSITE CLOSED';
      badge.style.cssText =
        'display:inline-block;padding:4px 12px;margin-bottom:14px;font-size:11px;font-weight:700;' +
        'letter-spacing:0.16em;color:#fda4af;border:1px solid rgba(244,63,94,0.45);background:rgba(190,18,60,0.18);';

      const h1 = document.createElement('h1');
      h1.textContent = 'Integrity Breach Detected — Access Suspended';
      h1.style.cssText = 'font-size:22px;font-weight:700;margin:0 0 12px;color:#fff1f2;';

      const descEn = document.createElement('p');
      descEn.textContent =
        'Unauthorized code injection, external redirect, or tampering was detected. All interactions have been permanently disabled for this session to protect visitors.';
      descEn.style.cssText = 'font-size:14px;line-height:1.6;color:#d4d4d8;margin:0 0 18px;';

      const meta = document.createElement('div');
      const safeCode = String(reasonCode || 'INTEGRITY_ALERT').replace(/[^A-Z0-9_]/g, '').slice(0, 32);
      meta.textContent = `INCIDENT: ${safeCode} · ${new Date().toISOString()}`;
      meta.style.cssText =
        'font-family:monospace;font-size:12px;color:#fda4af;padding-top:12px;' +
        'border-top:1px solid rgba(255,255,255,0.12);';

      card.append(badge, h1, descEn, meta);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
    };

    if (document.body) {
      renderLockScreen();
    } else {
      document.addEventListener('DOMContentLoaded', renderLockScreen, { once: true });
    }
  }

  function checkRateLimit(bucket, maxOps = 12, windowMs = 60_000) {
    if (isLockedDown) return false;
    const now = Date.now();
    const key = String(bucket || 'default');
    const history = (rateStore.get(key) || []).filter((t) => now - t < windowMs);
    if (history.length >= maxOps) {
      rateStore.set(key, history);
      return false;
    }
    history.push(now);
    rateStore.set(key, history);
    return true;
  }

  function safeStorageSet(key, value, maxBytes = 65536) {
    try {
      const serialized = typeof value === 'string' ? value : JSON.stringify(value);
      if (serialized.length > maxBytes) return false;
      localStorage.setItem(key, serialized);
      return true;
    } catch {
      return false;
    }
  }

  if ('BroadcastChannel' in window) {
    try {
      channel = new BroadcastChannel('aug_security_lock');
      channel.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'AUG_LOCKDOWN') {
          triggerLockdown(event.data.code || 'SYNCED_LOCKDOWN', true);
        }
      });
    } catch {
      channel = null;
    }
  }

  document.addEventListener('securitypolicyviolation', (e) => {
    if (e.disposition === 'enforce') {
      triggerLockdown('CSP_VIOLATION');
    }
  });

  if (typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'childList') {
          m.addedNodes.forEach((n) => inspectNode(n));
        } else if (m.type === 'attributes') {
          inspectNode(m.target);
        }
      }
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src', 'href', 'action', 'onload', 'onerror', 'onclick', 'onmouseover']
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    inspectNode(document.documentElement);
  });

  Object.defineProperty(window, 'AUGGuard', {
    value: Object.freeze({
      isSafeUrl,
      checkRateLimit,
      safeStorageSet,
      isLocked: () => isLockedDown
    }),
    writable: false,
    configurable: false
  });
})();
