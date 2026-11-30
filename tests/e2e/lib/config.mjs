import fs from 'node:fs';
import path from 'node:path';

export const WORKSPACE_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
export const FUNCTIONS_DIR = path.join(WORKSPACE_ROOT, 'netlify', 'functions');

export const SITE_MODES = Object.freeze({
  root: WORKSPACE_ROOT,
  'day-night': path.join(WORKSPACE_ROOT, 'Day Night Website'),
  'happy-birthday': path.join(WORKSPACE_ROOT, 'Happy Birthday Website')
});

export function resolveChromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA
      ? path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe')
      : null,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return candidates[0] || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
}

export const CHROME_PATH = resolveChromePath();

export const VIEWPORTS = Object.freeze({
  desktop: Object.freeze({
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
    hasTouch: false
  }),
  desktopCompact: Object.freeze({
    width: 1280,
    height: 800,
    deviceScaleFactor: 1,
    mobile: false,
    hasTouch: false
  }),
  tablet: Object.freeze({
    width: 820,
    height: 1180,
    deviceScaleFactor: 2,
    mobile: true,
    hasTouch: true
  }),
  phoneCompact: Object.freeze({
    width: 375,
    height: 667,
    deviceScaleFactor: 2,
    mobile: true,
    hasTouch: true
  }),
  phonePortrait: Object.freeze({
    width: 390,
    height: 844,
    deviceScaleFactor: 3,
    mobile: true,
    hasTouch: true
  }),
  phoneLandscape: Object.freeze({
    width: 844,
    height: 390,
    deviceScaleFactor: 3,
    mobile: true,
    hasTouch: true
  }),
  phoneLandscapeCompact: Object.freeze({
    width: 667,
    height: 375,
    deviceScaleFactor: 2,
    mobile: true,
    hasTouch: true
  })
});

export const DEFAULT_TIMEOUT_MS = 10_000;
