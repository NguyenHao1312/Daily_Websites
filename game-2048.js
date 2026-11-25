/* ============================================================================
   Daily_Websites — 2048 Premium Live Engine & Multi-User Record Sync (game-2048.js)
   - Authentic 4x4 2048 matrix with smooth compositor tile float/glide & merge fade
   - Mini celebratory/consolation fireworks on Game Over (R-010 visibility safe)
   - 4 Premium Themes: Obsidian Brass, Athenia Ivory, Genema Crimson, Ultima Cyber
   - Signed-in player aggregate records synced via /api/records + 5-min auto-refresh
   ============================================================================ */

(function () {
  'use strict';

  const STORAGE_THEME = 'aug_2048_theme_v1';
  const STORAGE_PLAYER = 'aug_2048_active_player_v1';
  const STORAGE_LOCAL_USERS = 'aug_2048_local_users_v1';
  const STORAGE_SOUND = 'aug_2048_sound_v1';
  const RECORD_AUTO_REFRESH_MS = 5 * 60 * 1000;

  const GAME_I18N = {
    en: {
      game_title_doc: '2048 Premium Live — Daily_Websites Museum',
      g_skip: 'Skip to 2048 Board',
      g_eyebrow: 'INTERACTIVE PAVILION · 2048 PREMIUM LIVE',
      g_heading: '2048 Premium Studio',
      g_desc:
        'A tactile 2048 lounge built for the museum. Switch seamlessly across 4 luxury themes, sign in to track your personal aggregate records, and sync scores with players worldwide.',
      g_board_tag: '4×4 KINETIC MATRIX',
      g_score: 'SCORE',
      g_best: 'BEST',
      gt_obsidian: 'Obsidian Brass',
      gt_athenia: 'Athenia Ivory',
      gt_genema: 'Genema Crimson',
      gt_ultima: 'Ultima Cyber',
      g_new: 'New Game',
      g_undo: 'Undo',
      g_sound_on: 'Sound: On',
      g_sound_off: 'Sound: Off',
      g_save_run: 'Save & Sync',
      g_keep_playing: 'Keep Playing',
      g_play_again: 'Play Again',
      g_auth_tag: 'PLAYER ACCOUNT & SYNC',
      g_auth_title: 'Sign In to Save & Sync Records',
      g_auth_hint:
        'Sign in with a Player Name (and optional PIN to protect your nickname) to aggregate your total score and sync across players.',
      g_ph_name: 'Player name (2–24 chars)',
      g_ph_pin: 'PIN (optional)',
      g_signin: 'Sign In',
      g_signout: 'Sign Out',
      g_guest_status: 'Playing as Guest (sign in to save & sync records)',
      g_my_tag: 'PERSONAL AGGREGATE RECORD',
      g_my_title: 'Your Cumulative Standing',
      g_stat_best: 'Best Score',
      g_stat_tile: 'Highest Tile',
      g_stat_games: 'Games',
      g_stat_total: 'Total Score',
      g_lb_tag: 'CROSS-USER GLOBAL LEADERBOARD',
      g_lb_title: 'Synced Player Records',
      g_refresh: 'Refresh',
      g_auto_refresh_prefix: 'Auto-sync every 5 min',
      g_updated_at: 'Updated',
      g_col_player: 'Player',
      g_col_best: 'Best',
      g_col_tile: 'Tile',
      g_col_games: 'Games',
      g_col_total: 'Total',
      g_col_theme: 'Theme',
      g_win_title: '2048 Achieved!',
      g_win_desc: 'Masterful breakthrough. Continue endlessly or start a fresh matrix.',
      g_over_title: 'Matrix Locked',
      g_over_desc: 'No valid merges remain. Your run has been recorded.',
      g_sync_cloud: 'Cloud Sync Active',
      g_sync_local: 'Local Multi-User Sync',
      g_empty_lb: 'No synced player records yet. Sign in and finish a run to claim #1!'
    }
  };

  let grid = [];
  let tileGrid = [];
  let nextTileId = 1;
  let renderGen = 0;
  let score = 0;
  let undoStack = [];
  let currentTheme = 'obsidian';
  let soundEnabled = true;
  let wonAck = false;
  let runRecorded = false;
  let audioCtx = null;
  let activePlayer = null; // { username, pinHash }
  let leaderboard = [];
  let cloudAvailable = true;
  let syncChannel = null;
  let lastLeaderboardUpdatedAt = null;
  let autoRefreshTimerId = 0;
  let pendingVisibilityRefresh = false;

  // Mini Fireworks state for Game Over
  const FIREWORK_PALETTES = {
    obsidian: ['#c99c5b', '#f6d38b', '#f2eee8', '#eab308'],
    athenia: ['#b8860b', '#d97706', '#92400e', '#fef3c7'],
    genema: ['#e11d48', '#fb7185', '#fda4af', '#f6d38b'],
    ultima: ['#38bdf8', '#7dd3fc', '#2dd4bf', '#e0f2fe']
  };
  let fwParticles = [];
  let fwTimeouts = [];
  let fwRafId = 0;
  let fwActiveBursts = 0;

  function t(key) {
    return GAME_I18N.en[key] || key;
  }

  function toast(msg) {
    if (window.AUGMuseum) window.AUGMuseum.showToast(msg);
  }

  function isMotionAllowed() {
    return (
      document.documentElement.getAttribute('data-motion') !== 'paused' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  async function hashPin(pin) {
    const clean = String(pin || '').trim();
    if (!clean) return '';
    const data = new TextEncoder().encode(`aug2048:${clean}`);
    if (window.crypto && window.crypto.subtle) {
      const digest = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    return '';
  }

  function playTone(freq, duration = 0.06, type = 'sine', gainVal = 0.04) {
    if (!soundEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Ignore audio restrictions
    }
  }

  /* --------------------------------------------------------------------------
     1. Mini Fireworks on Game Over (Compositor-Friendly & Idle-Sleep Safe)
     -------------------------------------------------------------------------- */
  function resizeFireworksCanvas() {
    const canvas = document.getElementById('game-fireworks-canvas');
    if (!canvas) return null;
    const width = canvas.clientWidth || 400;
    const height = canvas.clientHeight || 400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { canvas, ctx, width, height };
  }

  function spawnMiniBurst(cx, cy) {
    const palette = FIREWORK_PALETTES[currentTheme] || FIREWORK_PALETTES.obsidian;
    const count = 18;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 1.15 + Math.random() * 2.1;
      fwParticles.push({
        x: cx,
        y: cy,
        prevX: cx,
        prevY: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.5,
        radius: 1.4 + Math.random() * 1.2,
        alpha: 1,
        decay: 0.018 + Math.random() * 0.01,
        color: palette[i % palette.length]
      });
    }
  }

  function tickLossFireworks() {
    if (document.hidden || !isMotionAllowed()) {
      fwRafId = 0;
      return;
    }
    const info = resizeFireworksCanvas();
    if (!info || !info.ctx) {
      fwRafId = 0;
      return;
    }
    const { ctx, width, height } = info;
    ctx.clearRect(0, 0, width, height);

    const alive = [];
    for (let i = 0; i < fwParticles.length; i++) {
      const p = fwParticles[i];
      p.prevX = p.x;
      p.prevY = p.y;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.975;
      p.vy = p.vy * 0.975 + 0.045;
      p.alpha -= p.decay;
      if (p.alpha <= 0.02) continue;

      ctx.globalAlpha = Math.max(0, p.alpha * 0.55);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.radius * 0.9;
      ctx.beginPath();
      ctx.moveTo(p.prevX, p.prevY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      alive.push(p);
    }
    ctx.globalAlpha = 1;
    fwParticles = alive;

    if (fwParticles.length > 0 || fwActiveBursts > 0) {
      fwRafId = requestAnimationFrame(tickLossFireworks);
    } else {
      ctx.clearRect(0, 0, width, height);
      fwRafId = 0;
    }
  }

  function stopLossFireworks() {
    fwTimeouts.forEach((id) => clearTimeout(id));
    fwTimeouts = [];
    fwActiveBursts = 0;
    fwParticles = [];
    if (fwRafId) {
      cancelAnimationFrame(fwRafId);
      fwRafId = 0;
    }
    const canvas = document.getElementById('game-fireworks-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function triggerLossFireworks() {
    stopLossFireworks();
    if (!isMotionAllowed()) return;
    const info = resizeFireworksCanvas();
    if (!info) return;

    const { width, height } = info;
    const burstPoints = [
      [0.24, 0.28],
      [0.76, 0.26],
      [0.5, 0.2],
      [0.28, 0.68],
      [0.74, 0.7]
    ];
    const delays = [0, 320, 680, 1050, 1450];
    fwActiveBursts = burstPoints.length;

    delays.forEach((delay, idx) => {
      const timerId = setTimeout(() => {
        fwActiveBursts = Math.max(0, fwActiveBursts - 1);
        if (!isMotionAllowed()) return;
        const [rx, ry] = burstPoints[idx];
        spawnMiniBurst(rx * width, ry * height);
        if (!fwRafId && !document.hidden) {
          fwRafId = requestAnimationFrame(tickLossFireworks);
        }
      }, delay);
      fwTimeouts.push(timerId);
    });
  }

  /* --------------------------------------------------------------------------
     2. Core 2048 Logic with Tile Identity Tracking
     -------------------------------------------------------------------------- */
  function createEmptyMatrix(fillVal = 0) {
    return Array.from({ length: 4 }, () => [fillVal, fillVal, fillVal, fillVal]);
  }

  function cloneGrid(g) {
    return g.map((row) => row.slice());
  }

  function syncNumericGrid() {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        grid[r][c] = tileGrid[r][c] ? tileGrid[r][c].value : 0;
      }
    }
  }

  function buildTileGridFromMatrix(matrix) {
    const out = createEmptyMatrix(null);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const val = matrix[r][c];
        if (val > 0) {
          out[r][c] = {
            id: ++nextTileId,
            value: val,
            row: r,
            col: c,
            prevRow: r,
            prevCol: c,
            isNew: false,
            mergedFrom: null
          };
        }
      }
    }
    return out;
  }

  function getMaxTile(g = grid) {
    let max = 2;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (g[r][c] > max) max = g[r][c];
      }
    }
    return max;
  }

  function spawnTile() {
    const empty = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (!tileGrid[r][c]) empty.push([r, c]);
      }
    }
    if (empty.length === 0) return false;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    tileGrid[r][c] = {
      id: ++nextTileId,
      value: Math.random() < 0.9 ? 2 : 4,
      row: r,
      col: c,
      prevRow: r,
      prevCol: c,
      isNew: true,
      mergedFrom: null
    };
    syncNumericGrid();
    return true;
  }

  function getLineCoords(direction, lineIdx) {
    const coords = [];
    for (let step = 0; step < 4; step++) {
      if (direction === 'left') coords.push([lineIdx, step]);
      else if (direction === 'right') coords.push([lineIdx, 3 - step]);
      else if (direction === 'up') coords.push([step, lineIdx]);
      else coords.push([3 - step, lineIdx]);
    }
    return coords;
  }

  function hasValidMoves() {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (grid[r][c] === 0) return true;
        if (c < 3 && grid[r][c] === grid[r][c + 1]) return true;
        if (r < 3 && grid[r][c] === grid[r + 1][c]) return true;
      }
    }
    return false;
  }

  function move(direction) {
    if (!['left', 'right', 'up', 'down'].includes(direction)) return;
    const overlay = document.getElementById('board-overlay');
    if (overlay && !overlay.hidden) return;

    const prevGrid = cloneGrid(grid);
    const prevScore = score;
    const nextTileGrid = createEmptyMatrix(null);

    let totalGained = 0;
    let anyMerged = false;
    let changed = false;

    for (let lineIdx = 0; lineIdx < 4; lineIdx++) {
      const coords = getLineCoords(direction, lineIdx);
      const sourceTiles = [];
      for (const [r, c] of coords) {
        const tile = tileGrid[r][c];
        if (tile) {
          sourceTiles.push({
            ...tile,
            prevRow: r,
            prevCol: c,
            isNew: false,
            mergedFrom: null
          });
        }
      }

      let writePos = 0;
      for (let i = 0; i < sourceTiles.length; i++) {
        const [targetR, targetC] = coords[writePos];
        const current = sourceTiles[i];
        const next = i + 1 < sourceTiles.length ? sourceTiles[i + 1] : null;

        if (next && current.value === next.value) {
          const mergedValue = current.value * 2;
          current.targetRow = targetR;
          current.targetCol = targetC;
          next.targetRow = targetR;
          next.targetCol = targetC;

          nextTileGrid[targetR][targetC] = {
            id: ++nextTileId,
            value: mergedValue,
            row: targetR,
            col: targetC,
            prevRow: targetR,
            prevCol: targetC,
            isNew: false,
            mergedFrom: [current, next]
          };
          totalGained += mergedValue;
          anyMerged = true;
          changed = true;
          i++;
        } else {
          if (current.prevRow !== targetR || current.prevCol !== targetC) {
            changed = true;
          }
          current.row = targetR;
          current.col = targetC;
          nextTileGrid[targetR][targetC] = current;
        }
        writePos++;
      }
    }

    if (!changed) return;

    undoStack.push({ grid: prevGrid, score: prevScore });
    if (undoStack.length > 10) undoStack.shift();

    tileGrid = nextTileGrid;
    syncNumericGrid();
    score += totalGained;
    spawnTile();
    renderBoard({ animate: true });

    if (anyMerged) playTone(320 + Math.min(480, totalGained), 0.08, 'triangle', 0.05);
    else playTone(190, 0.04, 'sine', 0.025);

    const maxTile = getMaxTile();
    if (!wonAck && maxTile >= 2048) {
      wonAck = true;
      playTone(587.33, 0.14, 'triangle', 0.06);
      setTimeout(() => playTone(880, 0.18, 'triangle', 0.06), 90);
      showOverlay('win');
      syncCurrentRun(false);
    } else if (!hasValidMoves()) {
      showOverlay('over');
      finalizeAndSyncRun();
    }
  }

  function undoMove() {
    if (undoStack.length === 0) return;
    stopLossFireworks();
    const prev = undoStack.pop();
    grid = cloneGrid(prev.grid);
    tileGrid = buildTileGridFromMatrix(grid);
    score = prev.score;
    hideOverlay();
    renderBoard({ animate: false });
    playTone(240, 0.05, 'sine', 0.03);
  }

  function startNewGame() {
    stopLossFireworks();
    if (score > 0 && !runRecorded && activePlayer) {
      finalizeAndSyncRun();
    }
    grid = createEmptyMatrix(0);
    tileGrid = createEmptyMatrix(null);
    score = 0;
    undoStack = [];
    wonAck = false;
    runRecorded = false;
    hideOverlay();
    spawnTile();
    spawnTile();
    renderBoard({ animate: false });
  }

  function showOverlay(mode) {
    const overlay = document.getElementById('board-overlay');
    const title = document.getElementById('overlay-title');
    const desc = document.getElementById('overlay-desc');
    const contBtn = document.getElementById('overlay-continue-btn');
    if (!overlay || !title || !desc || !contBtn) return;

    if (mode === 'win') {
      title.textContent = t('g_win_title');
      desc.textContent = t('g_win_desc');
      contBtn.hidden = false;
    } else {
      title.textContent = t('g_over_title');
      desc.textContent = t('g_over_desc');
      contBtn.hidden = true;
      triggerLossFireworks();
    }
    overlay.hidden = false;
  }

  function hideOverlay() {
    stopLossFireworks();
    const overlay = document.getElementById('board-overlay');
    if (overlay) overlay.hidden = true;
  }

  function ensureBoardSlots() {
    const boardEl = document.getElementById('board-grid-2048');
    if (!boardEl || boardEl.childElementCount === 16) return;
    boardEl.replaceChildren();
    for (let i = 0; i < 16; i++) {
      const slot = document.createElement('div');
      slot.className = 'tile-slot';
      boardEl.appendChild(slot);
    }
  }

  function createTileNode(value, row, col, floatDelayMs) {
    const entity = document.createElement('div');
    entity.className = 'tile-entity';
    entity.style.setProperty('--row', String(row));
    entity.style.setProperty('--col', String(col));
    entity.style.setProperty('--float-delay', `${floatDelayMs}ms`);

    const inner = document.createElement('div');
    inner.className = `tile-inner ${value <= 2048 ? `tile-${value}` : 'tile-super'}`;
    inner.textContent = String(value);
    entity.appendChild(inner);
    return entity;
  }

  function renderBoard({ animate = false } = {}) {
    ensureBoardSlots();
    const tilesLayer = document.getElementById('board-tiles-layer');
    const scoreEl = document.getElementById('g-score-val');
    const bestEl = document.getElementById('g-best-val');
    if (!tilesLayer) return;

    const shouldAnimate = animate && isMotionAllowed();
    const myGen = ++renderGen;
    const fragment = document.createDocumentFragment();
    const pendingMoves = [];
    const ghostNodes = [];
    const echoNodes = [];

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const tile = tileGrid[r][c];
        if (!tile) continue;

        const floatDelay = ((r * 4 + c) % 7) * 210;

        // 1. Render fading ghost sources gliding into merged destination
        if (shouldAnimate && Array.isArray(tile.mergedFrom)) {
          tile.mergedFrom.forEach((src) => {
            const ghost = createTileNode(src.value, src.prevRow, src.prevCol, 0);
            ghost.classList.add('tile-merging-ghost');
            fragment.appendChild(ghost);
            ghostNodes.push({ el: ghost, targetRow: src.targetRow, targetCol: src.targetCol });
          });
        }

        // 2. Render active tile
        const startMoved =
          shouldAnimate && !tile.isNew && !tile.mergedFrom && (tile.prevRow !== r || tile.prevCol !== c);
        const startRow = startMoved ? tile.prevRow : r;
        const startCol = startMoved ? tile.prevCol : c;
        const entity = createTileNode(tile.value, startRow, startCol, floatDelay);

        if (shouldAnimate && tile.mergedFrom) {
          entity.classList.add('tile-merged-new');
          const echo = document.createElement('span');
          echo.className = 'tile-merge-echo';
          echo.setAttribute('aria-hidden', 'true');
          entity.appendChild(echo);
          echoNodes.push(echo);
        } else if (shouldAnimate && tile.isNew) {
          entity.classList.add('tile-spawn-in');
        }

        if (startMoved) {
          pendingMoves.push({ el: entity, row: r, col: c });
        }

        fragment.appendChild(entity);
      }
    }

    tilesLayer.replaceChildren(fragment);

    if (shouldAnimate && (pendingMoves.length > 0 || ghostNodes.length > 0)) {
      // Force initial position/opacity commit before transitioning on next frame
      void tilesLayer.offsetWidth;
      requestAnimationFrame(() => {
        if (myGen !== renderGen) return;
        pendingMoves.forEach(({ el, row, col }) => {
          el.style.setProperty('--row', String(row));
          el.style.setProperty('--col', String(col));
        });
        ghostNodes.forEach(({ el, targetRow, targetCol }) => {
          el.style.setProperty('--row', String(targetRow));
          el.style.setProperty('--col', String(targetCol));
          el.classList.add('is-fading');
        });
      });

      if (ghostNodes.length > 0) {
        setTimeout(() => {
          if (myGen !== renderGen) return;
          ghostNodes.forEach(({ el }) => el.remove());
        }, 280);
      }
    }

    if (echoNodes.length > 0) {
      setTimeout(() => {
        if (myGen !== renderGen) return;
        echoNodes.forEach((el) => el.remove());
      }, 400);
    }

    if (scoreEl) scoreEl.textContent = String(score);
    const activeRecord = getCurrentUserRecord();
    const personalBest = Math.max(score, activeRecord ? activeRecord.bestScore : 0);
    if (bestEl) bestEl.textContent = String(personalBest);
    updatePersonalStatsUI();
  }

  /* --------------------------------------------------------------------------
     3. Theme Switching
     -------------------------------------------------------------------------- */
  function applyGameTheme(theme) {
    const allowed = ['obsidian', 'athenia', 'genema', 'ultima'];
    currentTheme = allowed.includes(theme) ? theme : 'obsidian';
    const cabinet = document.getElementById('game-cabinet');
    if (cabinet) cabinet.setAttribute('data-game-theme', currentTheme);

    document.querySelectorAll('.theme-pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-gtheme') === currentTheme);
    });

    const labelEl = document.getElementById('active-theme-label');
    if (labelEl) labelEl.textContent = t(`gt_${currentTheme}`);

    try {
      localStorage.setItem(STORAGE_THEME, currentTheme);
    } catch {
      // Ignore storage error
    }
  }

  /* --------------------------------------------------------------------------
     4. Multi-User Records & Cross-User Sync (/api/records + 5-Min Auto-Refresh)
     -------------------------------------------------------------------------- */
  function updateAutoSyncStatusUI(isSyncing = false) {
    const statusEl = document.getElementById('lb-auto-sync-status');
    if (!statusEl) return;
    statusEl.classList.toggle('is-syncing', Boolean(isSyncing));
    const prefix = t('g_auto_refresh_prefix');
    if (!lastLeaderboardUpdatedAt) {
      statusEl.textContent = prefix;
      return;
    }
    const timeStr = lastLeaderboardUpdatedAt.toLocaleTimeString('en-GB', { hour12: false });
    statusEl.textContent = `${prefix} · ${t('g_updated_at')} ${timeStr}`;
  }

  function scheduleAutoRefresh() {
    if (autoRefreshTimerId) clearInterval(autoRefreshTimerId);
    autoRefreshTimerId = setInterval(() => {
      if (document.hidden) {
        pendingVisibilityRefresh = true;
        return;
      }
      fetchLeaderboard({ isAuto: true });
    }, RECORD_AUTO_REFRESH_MS);
  }

  function readLocalUsers() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_LOCAL_USERS) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeLocalUsers(list) {
    const sorted = list
      .slice()
      .sort((a, b) => b.bestScore - a.bestScore || b.totalScore - a.totalScore)
      .slice(0, 100);
    if (window.AUGGuard) window.AUGGuard.safeStorageSet(STORAGE_LOCAL_USERS, sorted, 65536);
    else {
      try {
        localStorage.setItem(STORAGE_LOCAL_USERS, JSON.stringify(sorted));
      } catch {
        // Ignore storage error
      }
    }
    return sorted;
  }

  function getCurrentUserRecord() {
    if (!activePlayer) return null;
    const lower = activePlayer.username.toLowerCase();
    return leaderboard.find((u) => String(u.username || '').toLowerCase() === lower) || null;
  }

  function updatePersonalStatsUI() {
    const rec = getCurrentUserRecord();
    const myBest = document.getElementById('my-best-score');
    const myTile = document.getElementById('my-best-tile');
    const myGames = document.getElementById('my-games-played');
    const myTotal = document.getElementById('my-total-score');
    const banner = document.getElementById('active-player-banner');
    const signoutBtn = document.getElementById('player-signout-btn');
    const modeBadge = document.getElementById('sync-mode-badge');

    if (activePlayer) {
      if (banner) {
        banner.textContent = `Signed in as: ${activePlayer.username}`;
      }
      if (signoutBtn) signoutBtn.hidden = false;
    } else {
      if (banner) banner.textContent = t('g_guest_status');
      if (signoutBtn) signoutBtn.hidden = true;
    }

    if (modeBadge) {
      modeBadge.textContent = cloudAvailable ? t('g_sync_cloud') : t('g_sync_local');
    }

    if (myBest) myBest.textContent = String(rec ? rec.bestScore : score);
    if (myTile) myTile.textContent = String(rec ? Math.max(rec.bestTile, getMaxTile()) : getMaxTile());
    if (myGames) myGames.textContent = String(rec ? rec.gamesPlayed : 0);
    if (myTotal) myTotal.textContent = String(rec ? rec.totalScore : 0);
  }

  function renderLeaderboard() {
    const tbody = document.getElementById('leaderboard-tbody');
    if (!tbody) return;
    tbody.replaceChildren();

    if (leaderboard.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 7;
      td.textContent = t('g_empty_lb');
      tr.appendChild(td);
      tbody.appendChild(tr);
      updatePersonalStatsUI();
      return;
    }

    const activeLower = activePlayer ? activePlayer.username.toLowerCase() : '';
    const fragment = document.createDocumentFragment();

    leaderboard.slice(0, 50).forEach((entry, idx) => {
      const tr = document.createElement('tr');
      if (activeLower && String(entry.username || '').toLowerCase() === activeLower) {
        tr.className = 'is-current-user';
      }

      const cells = [
        String(idx + 1).padStart(2, '0'),
        entry.username,
        String(entry.bestScore || 0),
        String(entry.bestTile || 2),
        String(entry.gamesPlayed || 0),
        String(entry.totalScore || 0),
        t(`gt_${entry.lastTheme || 'obsidian'}`)
      ];

      cells.forEach((val, cellIdx) => {
        const td = document.createElement('td');
        if (cellIdx !== 1 && cellIdx !== 6) td.className = 'tabular-nums';
        td.textContent = val;
        tr.appendChild(td);
      });
      fragment.appendChild(tr);
    });

    tbody.appendChild(fragment);
    updatePersonalStatsUI();
  }

  function upsertLocalRecord(payload) {
    const list = readLocalUsers();
    const lower = payload.username.toLowerCase();
    const idx = list.findIndex((u) => String(u.username || '').toLowerCase() === lower);

    if (idx >= 0) {
      const existing = list[idx];
      if (existing.pinHash && existing.pinHash !== payload.pinHash) {
        return { error: 'Incorrect PIN for this player name', status: 403 };
      }
      const countRun = payload.recordRun && payload.score > 0;
      list[idx] = {
        username: existing.username,
        pinHash: existing.pinHash || payload.pinHash,
        bestScore: Math.max(Number(existing.bestScore) || 0, payload.score),
        totalScore: (Number(existing.totalScore) || 0) + (countRun ? payload.score : 0),
        gamesPlayed: (Number(existing.gamesPlayed) || 0) + (countRun ? 1 : 0),
        bestTile: Math.max(Number(existing.bestTile) || 2, payload.maxTile),
        lastTheme: payload.theme,
        updatedAt: new Date().toISOString()
      };
    } else {
      const countRun = payload.recordRun && payload.score > 0;
      list.push({
        username: payload.username,
        pinHash: payload.pinHash,
        bestScore: payload.score,
        totalScore: countRun ? payload.score : 0,
        gamesPlayed: countRun ? 1 : 0,
        bestTile: payload.maxTile,
        lastTheme: payload.theme,
        updatedAt: new Date().toISOString()
      });
    }

    const sorted = writeLocalUsers(list).map(({ pinHash: _ignored, ...pub }) => pub);
    leaderboard = sorted;
    if (syncChannel) {
      try {
        syncChannel.postMessage({ type: 'RECORDS_UPDATED' });
      } catch {
        // Ignore broadcast error
      }
    }
    return { records: sorted };
  }

  async function fetchLeaderboard({ isAuto = false } = {}) {
    updateAutoSyncStatusUI(true);
    try {
      const res = await fetch('./api/records', { cache: 'no-store' });
      if (!res.ok) throw new Error('Cloud endpoint unavailable');
      const data = await res.json();
      if (Array.isArray(data.records)) {
        cloudAvailable = true;
        leaderboard = data.records;
        lastLeaderboardUpdatedAt = new Date();
        renderLeaderboard();
        updateAutoSyncStatusUI(false);
        if (!isAuto) scheduleAutoRefresh();
        return;
      }
    } catch {
      cloudAvailable = false;
    }

    leaderboard = readLocalUsers().map(({ pinHash: _ignored, ...pub }) => pub);
    lastLeaderboardUpdatedAt = new Date();
    renderLeaderboard();
    updateAutoSyncStatusUI(false);
    if (!isAuto) scheduleAutoRefresh();
  }

  async function postRecordToSync(payload) {
    if (window.AUGGuard && !window.AUGGuard.checkRateLimit('records_sync', 12, 60_000)) {
      toast('Sync throttled briefly to protect server capacity.');
      return { error: 'Rate limited' };
    }

    try {
      const res = await fetch('./api/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 403) {
        return { error: data.error || 'Incorrect PIN' };
      }
      if (!res.ok) throw new Error(data.error || 'Sync failed');
      if (Array.isArray(data.records)) {
        cloudAvailable = true;
        leaderboard = data.records;
        lastLeaderboardUpdatedAt = new Date();
        renderLeaderboard();
        updateAutoSyncStatusUI(false);
        scheduleAutoRefresh();
        return { ok: true };
      }
    } catch {
      cloudAvailable = false;
    }

    const localResult = upsertLocalRecord(payload);
    if (localResult.error) return { error: localResult.error };
    lastLeaderboardUpdatedAt = new Date();
    renderLeaderboard();
    updateAutoSyncStatusUI(false);
    scheduleAutoRefresh();
    return { ok: true };
  }

  async function syncCurrentRun(recordRun) {
    if (!activePlayer) return;
    const payload = {
      username: activePlayer.username,
      pinHash: activePlayer.pinHash,
      score,
      maxTile: getMaxTile(),
      theme: currentTheme,
      recordRun: Boolean(recordRun)
    };
    const res = await postRecordToSync(payload);
    if (res.ok && recordRun) {
      runRecorded = true;
      toast(`Synced run record for ${activePlayer.username}.`);
    }
  }

  function finalizeAndSyncRun() {
    if (!activePlayer || runRecorded || score <= 0) return;
    syncCurrentRun(true);
  }

  /* --------------------------------------------------------------------------
     5. Input & Lifecycle Bindings
     -------------------------------------------------------------------------- */
  function initControls() {
    document.querySelectorAll('.theme-pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyGameTheme(btn.getAttribute('data-gtheme')));
    });

    document.getElementById('g-new-btn')?.addEventListener('click', startNewGame);
    document.getElementById('g-undo-btn')?.addEventListener('click', undoMove);
    document.getElementById('overlay-continue-btn')?.addEventListener('click', hideOverlay);
    document.getElementById('overlay-restart-btn')?.addEventListener('click', startNewGame);
    document.getElementById('refresh-lb-btn')?.addEventListener('click', () => fetchLeaderboard({ isAuto: false }));

    document.getElementById('g-save-run-btn')?.addEventListener('click', () => {
      if (!activePlayer) {
        toast('Please sign in with a Player Name first to sync.');
        document.getElementById('player-name-input')?.focus();
        return;
      }
      if (score === 0) {
        syncCurrentRun(false);
      } else if (!runRecorded) {
        syncCurrentRun(true);
      } else {
        syncCurrentRun(false);
      }
    });

    const soundBtn = document.getElementById('g-sound-btn');
    function updateSoundLabel() {
      if (soundBtn) soundBtn.textContent = soundEnabled ? t('g_sound_on') : t('g_sound_off');
    }
    soundBtn?.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      try {
        localStorage.setItem(STORAGE_SOUND, soundEnabled ? 'on' : 'off');
      } catch {
        // Ignore
      }
      updateSoundLabel();
    });
    soundEnabled = localStorage.getItem(STORAGE_SOUND) !== 'off';
    updateSoundLabel();

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const map = {
        ArrowLeft: 'left', a: 'left', A: 'left',
        ArrowRight: 'right', d: 'right', D: 'right',
        ArrowUp: 'up', w: 'up', W: 'up',
        ArrowDown: 'down', s: 'down', S: 'down'
      };
      if (map[e.key]) {
        e.preventDefault();
        move(map[e.key]);
      }
    });

    // D-pad controls
    document.querySelectorAll('.dpad-btn').forEach((btn) => {
      btn.addEventListener('click', () => move(btn.getAttribute('data-dir')));
    });

    // Touch swipe controls
    const shell = document.getElementById('board-shell');
    if (shell) {
      let startX = 0;
      let startY = 0;
      shell.addEventListener(
        'touchstart',
        (e) => {
          if (e.touches.length !== 1) return;
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
        },
        { passive: true }
      );

      shell.addEventListener(
        'touchend',
        (e) => {
          if (e.changedTouches.length !== 1) return;
          const dx = e.changedTouches[0].clientX - startX;
          const dy = e.changedTouches[0].clientY - startY;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
          if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
          else move(dy > 0 ? 'down' : 'up');
        },
        { passive: true }
      );
    }

    // Player Auth Form
    const authForm = document.getElementById('player-auth-form');
    authForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameInput = document.getElementById('player-name-input');
      const pinInput = document.getElementById('player-pin-input');
      const rawName = (nameInput?.value || '').trim();
      if (!/^[\p{L}\p{N}_\- ]{2,24}$/u.test(rawName)) {
        toast('Player name must be 2–24 letters, numbers, spaces, _ or -.');
        return;
      }

      const pinHash = await hashPin(pinInput?.value || '');
      const candidate = { username: rawName, pinHash };
      const res = await postRecordToSync({
        username: candidate.username,
        pinHash: candidate.pinHash,
        score,
        maxTile: getMaxTile(),
        theme: currentTheme,
        recordRun: false
      });

      if (res.error) {
        toast(res.error);
        return;
      }

      activePlayer = candidate;
      try {
        localStorage.setItem(STORAGE_PLAYER, JSON.stringify(activePlayer));
      } catch {
        // Ignore
      }
      if (pinInput) pinInput.value = '';
      renderLeaderboard();
      renderBoard({ animate: false });
      toast(`Signed in as ${activePlayer.username}. Records are synced!`);
    });

    document.getElementById('player-signout-btn')?.addEventListener('click', () => {
      activePlayer = null;
      localStorage.removeItem(STORAGE_PLAYER);
      updatePersonalStatsUI();
      renderLeaderboard();
      toast('Signed out.');
    });

    document.getElementById('motion-toggle-btn')?.addEventListener('click', () => {
      setTimeout(() => {
        if (!isMotionAllowed()) stopLossFireworks();
      }, 0);
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        if (pendingVisibilityRefresh) {
          pendingVisibilityRefresh = false;
          fetchLeaderboard({ isAuto: true });
        }
        if ((fwParticles.length > 0 || fwActiveBursts > 0) && !fwRafId && isMotionAllowed()) {
          fwRafId = requestAnimationFrame(tickLossFireworks);
        }
      }
    });

    window.addEventListener('pagehide', () => {
      if (autoRefreshTimerId) clearInterval(autoRefreshTimerId);
      stopLossFireworks();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (window.AUGMuseum) {
      window.AUGMuseum.registerI18n(GAME_I18N);
    }

    if ('BroadcastChannel' in window) {
      try {
        syncChannel = new BroadcastChannel('aug_2048_sync');
        syncChannel.addEventListener('message', (e) => {
          if (e.data && e.data.type === 'RECORDS_UPDATED') {
            fetchLeaderboard({ isAuto: true });
          }
        });
      } catch {
        syncChannel = null;
      }
    }

    try {
      const savedPlayer = JSON.parse(localStorage.getItem(STORAGE_PLAYER) || 'null');
      if (savedPlayer && typeof savedPlayer.username === 'string') {
        activePlayer = savedPlayer;
      }
    } catch {
      activePlayer = null;
    }

    applyGameTheme(localStorage.getItem(STORAGE_THEME) || 'obsidian');
    initControls();
    startNewGame();
    fetchLeaderboard({ isAuto: false });
    scheduleAutoRefresh();
  });
})();
