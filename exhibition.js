/* ============================================================================
   Daily_Websites — Frontend Art & Kinetic Museum Core (exhibition.js)
   Shared across index.html, game-2048.html, and credits.html
   - English-only museum interface across all pages & dynamic widgets
   - Bidirectional scroll-synced reveal fallback, active Table spotlight observer
   - Hover & click-toggle elevation for description cards
   - 2.2x zoomed-out Live Preview iframe vitrines (2 core website exhibits)
   ============================================================================ */

(function () {
  'use strict';

  const STORAGE_KEY_EXHIBITS = 'daily_websites_museum_registry_v4';
  const STORAGE_KEY_THEME = 'daily_websites_museum_theme_v4';
  const STORAGE_KEY_MOTION = 'daily_websites_museum_motion_v4';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const DEFAULT_EXHIBITS = [
    {
      id: 'builtin-day-night',
      catalogNo: '01',
      slug: 'day-night-website',
      title: 'ClockTime33 — Celestial Workspace & Lofi',
      category: 'atmosphere',
      folderPath: 'Day Night Website',
      entryUrl: './Day%20Night%20Website/index.html',
      liveUrl: 'https://clock-time-1305.netlify.app/',
      summary:
        'Real-time celestial workspace featuring a multi-layer SVG moon, delta-time 60–120FPS offscreen firefly sprites, offline WebAudio Lofi synth, and Scale Frame HUD.',
      year: '2026',
      medium: 'HTML · CSS · SVG · Offscreen Canvas · WebAudio',
      tags: ['Offscreen Sprites', '1Hz Clock', 'WebAudio Synth'],
      accent: 'celestial',
      isBuiltIn: true,
      quickLinks: [
        { label: 'Auto 24h Cycle', url: 'https://clock-time-1305.netlify.app/?theme=auto' },
        { label: 'Focus Space', url: 'https://clock-time-1305.netlify.app/?focus=1' },
        { label: 'Amber Dusk', url: 'https://clock-time-1305.netlify.app/?theme=dusk' }
      ],
      dossier: [
        '60–120FPS stabilization via delta-time physics, DPR cap <= 2, offscreen firefly sprites, and true RAF sleep on document.hidden.',
        'Throttled 1Hz DOM clock updates using pure textContent and container-query responsive typography.',
        'Pointer-event GPU transform dragging for Pomodoro and Lofi companion widgets across Phone, iPad, Tablet, and Desktop.',
        'Deep-link query presets (?theme=, ?focus=, ?lang=) and synced WCAG 2.2.2 motion pause with the Museum.'
      ]
    },
    {
      id: 'builtin-happy-birthday',
      catalogNo: '02',
      slug: 'happy-birthday-website',
      title: 'Birthday Magic — 3D Celebration & Keepsake Studio',
      category: 'celebration',
      folderPath: 'Happy Birthday Website',
      entryUrl: './Happy%20Birthday%20Website/index.html',
      liveUrl: 'https://birthday-magic-1305.netlify.app/',
      summary:
        'Architectural celebration studio with sculpted CSS candles & mic detection, 3D gift reveal, draggable-stamp Photo Booth PNG export, polyphonic WebAudio synth, and 6-language guestbook.',
      year: '2026',
      medium: 'HTML · 3D CSS · Delta-Time Canvas · WebAudio',
      tags: ['Sculpted 3D Cake', '6-Lang i18n', 'Offline PNG Studio'],
      accent: 'brass',
      isBuiltIn: true,
      quickLinks: [
        { label: '3D Cake Stage', url: 'https://birthday-magic-1305.netlify.app/#cake-showcase' },
        { label: 'Photo Studio', url: 'https://birthday-magic-1305.netlify.app/#photo-booth' },
        { label: 'Sound Studio', url: 'https://birthday-magic-1305.netlify.app/#music' }
      ],
      dossier: [
        'Delta-time Canvas confetti and Offscreen-sprite fireworks that sleep completely when idle or document.hidden.',
        'Accessible button-based 3D candles with CSS sculpted flames, WebAudio microphone blow detection, and native <dialog> card personalizer.',
        '100% offline Photo Keepsake Booth with local generated canvas art, draggable geometric stamps, and direct PNG export.',
        '6-language reactive i18n, safe DOM guestbook with toggleable likes, and Scale Frame responsiveness across Phone/iPad/Tablet.'
      ]
    }
  ];

  const VIEWPORT_PRESETS = Object.freeze({
    desktop: { w: 1440, h: 900, label: 'Desktop' },
    tablet: { w: 820, h: 1024, label: 'Tablet' },
    phone: { w: 390, h: 844, label: 'Phone' }
  });

  const I18N = {
    en: {
      page_title: 'Daily_Websites — Frontend Art & Kinetic Museum',
      skip_link: 'Skip to main Exhibition Hall',
      brand_sub: 'AUG · FRONTEND ART MUSEUM',
      nav_hall: 'Exhibition Hall',
      nav_daynight: 'Day Night',
      nav_birthday: 'Happy Birthday',
      nav_atelier: 'Motion Atelier',
      nav_game: '2048 Live',
      nav_credits: 'Credits',
      nav_tutorial: 'Tutorial',
      fps_title: 'Live Compositor Frame Rate',
      theme_title: 'Toggle Nocturne / Daylight lighting',
      btn_pause_motion: 'Pause motion',
      btn_resume_motion: 'Resume motion',
      btn_add_exhibit: '+ Curate Work',
      hero_kicker: 'PERMANENT COLLECTION · FRONTEND ART MUSEUM',
      hero_lead:
        'An editorial exhibition space where each interactive website rests on a double-framed museum table and single-column architectural pedestal. Honoring mathematical typography, honest materials, and 60FPS compositor motion on Netlify.',
      hero_cta_hall: 'Enter Exhibition Hall',
      hero_cta_game: 'Play 2048 Premium',
      plate_label: 'GALLERY CURATORIAL INDEX',
      metric_exhibits: 'Exhibited Works',
      metric_compositor: 'Frame Budget',
      metric_deploy: 'Deployment Model',
      metric_deploy_val: 'Static HTML · CSS · JS (Netlify)',
      plate_direct: 'DIRECT GALLERY LINKS',
      hall_eyebrow: 'WING II · SINGLE-COLUMN PEDESTAL HALL',
      hall_desc:
        'Each website rests on a double-framed exhibition tabletop supported by a centered single-column architectural pedestal. Toggle Live Preview and switch Scale Frames (Desktop 1440 · Tablet 820 · Phone 390) inside the vitrine.',
      search_placeholder: 'Search works, techniques...',
      filter_all: 'All Works',
      filter_atmo: 'Atmosphere & Space',
      filter_celeb: '3D & Celebration',
      filter_custom: 'Curated Additions',
      btn_reset_custom: 'Reset Defaults',
      atelier_eyebrow: 'WING III · KINETIC & MOTION ATELIER',
      atelier_desc:
        'Motion earns its place by conveying physical weight and spatial relationships. Audition four compositor-safe easing curves alongside the 1.250 Major Third typographic scale.',
      lab_tag: 'KINETIC CHOREOGRAPHY LAB',
      lab_title: 'Physical Easing Audition',
      lab_replay: 'Replay All',
      spec_tag: 'MATERIAL & TYPOGRAPHIC SCALE',
      spec_title: '1.250 Type Scale & OKLCH Materials',
      spec_row1: 'Newsreader — Exhibition Display',
      spec_row2: 'Be Vietnam Pro — Curatorial Plaque',
      spec_row3: '8px Baseline Rhythm · 52–68ch Measure',
      mani_eyebrow: 'STATIC DEPLOYMENT ARCHITECTURE',
      pillar1_title: 'Pure Static HTML · CSS · JS on Netlify',
      pillar1_desc:
        'Zero runtime backend required for core exhibits, backed by a lightweight Netlify Blobs endpoint for cross-user 2048 leaderboard sync and offline Service Worker caching.',
      pillar2_title: 'Compositor Motion & WCAG Accessibility',
      pillar2_desc:
        'Bidirectional scroll-driven reveals and floating architectural blocks stay strictly on transform and opacity, sleep when hidden, and honor WCAG 2.2.2 pause controls.',
      pillar3_title: 'Anti-DDoS & Tamper Hygiene',
      pillar3_desc:
        'Enforces strict CSP headers, rate-limited serverless records with storage caps, safe DOM construction via textContent, and automatic session lockdown on script or link tampering.',
      dossier_heading: 'Curatorial Dossier',
      reg_kicker: 'CURATE NEW PEDESTAL',
      reg_title: 'Mount New Website onto Pedestal',
      reg_hint:
        'Add a website inside Daily_Websites to the Exhibition Hall. Saved locally in your browser and mounted onto a double-framed single-column pedestal.',
      lbl_title: 'Exhibit Title *',
      lbl_cat: 'Gallery Category *',
      lbl_folder: 'Folder inside Daily_Websites *',
      lbl_url: 'Entry URL *',
      lbl_summary: 'Artistic & Frontend Description *',
      lbl_tags: 'Craft Tags (comma-separated)',
      lbl_accent: 'Vitrine Frame Tone',
      ph_title: 'e.g., Botanical Archive — Quiet Space',
      ph_folder: 'e.g., Botanical Archive Website',
      ph_url: 'e.g., ./Botanical Archive Website/index.html',
      ph_summary: 'Describe the design concept, 60FPS motion, and interactive craft...',
      cat_custom: 'Curated Addition (Custom)',
      cat_atmo: 'Atmosphere & Space',
      cat_celeb: '3D & Celebration',
      acc_brass: 'Architectural Brass',
      acc_celestial: 'Celestial Slate',
      acc_jade: 'Patina Jade',
      btn_cancel: 'Cancel',
      btn_save_exhibit: 'Mount Pedestal',
      btn_close: 'Close',
      btn_open_work: 'Open Full Exhibit',
      footer_note: 'Pure static HTML · CSS · JS exhibition curated by Henry · Nocturne & Daylight lighting modes.',
      footer_top: 'Back to top',
      enter_work: 'Enter Exhibit ↗',
      dossier_btn: 'Dossier',
      live_open: 'Live Preview',
      live_close: 'Close Preview',
      remove_btn: 'Remove',
      empty_hall: 'No matching exhibits found in this gallery wing.',
      // Credits page keys
      credits_title_doc: 'Credits & AUG Identity — Daily_Websites',
      credits_kicker: 'CREATOR & IDENTITY · FINAL GALLERY',
      credits_heading: 'Henry — Architect of <em>Daily_Websites</em>',
      credits_bio:
        'Creator of the Daily_Websites collection and Frontend Art & Kinetic Museum. Every project blends architectural discipline, tactile interaction, and resilient web craftsmanship under the AUG emblem.',
      credits_github_btn: 'Visit GitHub (@NguyenHao1312)',
      credits_play_btn: 'Open 2048 Premium',
      triad_eyebrow: 'PERSONAL EMBLEM PHILOSOPHY',
      triad_heading: 'The <em>AUG</em> Triad — Compassion, Breakthrough & Chaos',
      triad_a_title: 'Athenia — Compassion & Tolerance',
      triad_a_desc:
        'Warm champagne-gold protective arcs cradling the center. Represents empathy, calm clarity, accessible user care, and patient craftsmanship in every detail.',
      triad_u_title: 'Ultima — Breakthrough & Growth',
      triad_u_desc:
        'The ascending central spire and diagonal arrow breaking beyond the outer circle. Symbolizes continuous evolution, 60FPS technical mastery, and pushing boundaries.',
      triad_g_title: 'Genema — Ruthlessness & Chaos',
      triad_g_desc:
        'Razor-sharp fractured crimson and obsidian shards on the right flank. Embodies decisive execution, fearless contrast, and strict defense against tampering or mediocrity.',
      credits_table_eyebrow: 'EXHIBITION COLOPHON & CREDITS',
      credits_table_title: 'Works, Creator & Licensing',
      col_work: 'Component / Work',
      col_role: 'Role & Craft',
      col_tech: 'Stack & Architecture',
      col_license: 'Attribution'
    }
  };

  let exhibits = [];
  let activeFilter = 'all';
  let searchQuery = '';
  const liveSlugs = new Set();
  const liveViewportMap = new Map();
  const stageObservers = new Map();
  let scrollFallbackObserver = null;
  let spotlightObserver = null;

  function syncMotionToIframes(paused) {
    document.querySelectorAll('iframe.vitrine-iframe').forEach((iframe) => {
      try {
        if (iframe.contentWindow) {
          iframe.contentWindow.postMessage({ type: 'AUG_MOTION_SYNC', paused }, window.location.origin);
        }
      } catch {
        // Ignore cross-origin or unloaded frames
      }
    });
  }

  function isSafeExhibitUrl(rawUrl) {
    if (window.AUGGuard && typeof window.AUGGuard.isSafeUrl === 'function') {
      return window.AUGGuard.isSafeUrl(rawUrl, false);
    }
    const trimmed = String(rawUrl || '').trim();
    return Boolean(trimmed) && !/^(javascript|data|vbscript):/i.test(trimmed) && /^(\.\/|\/|https?:\/\/)/i.test(trimmed);
  }

  function createSvgIcon(paths, size = 16) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.5');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.classList.add('ui-icon');
    paths.forEach((d) => {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    });
    return svg;
  }

  function showToast(message) {
    const container = document.getElementById('museum-toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'museum-toast';
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3400);
  }

  function setMixedHeading(selector, prefix, emText, suffix) {
    const el = document.querySelector(selector);
    if (!el) return;
    const em = document.createElement('em');
    em.textContent = emText;
    el.replaceChildren(document.createTextNode(prefix), em, document.createTextNode(suffix));
  }

  /* --------------------------------------------------------------------------
     1. Storage Registry & Pedestal Hall (Only on Exhibition Hall page)
     -------------------------------------------------------------------------- */
  function loadExhibitsFromStorage() {
    let customItems = [];
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY_EXHIBITS) || '[]');
      if (Array.isArray(raw)) {
        customItems = raw.filter((item) => item && !item.isBuiltIn && isSafeExhibitUrl(item.entryUrl)).slice(0, 12);
      }
    } catch {
      customItems = [];
    }
    exhibits = [...DEFAULT_EXHIBITS, ...customItems].map((item, idx) => ({
      ...item,
      catalogNo: String(idx + 1).padStart(2, '0')
    }));
  }

  function saveCustomExhibits() {
    const customOnly = exhibits.filter((item) => !item.isBuiltIn).slice(0, 12);
    if (window.AUGGuard && typeof window.AUGGuard.safeStorageSet === 'function') {
      window.AUGGuard.safeStorageSet(STORAGE_KEY_EXHIBITS, customOnly, 32768);
    } else {
      try {
        localStorage.setItem(STORAGE_KEY_EXHIBITS, JSON.stringify(customOnly));
      } catch {
        // Ignore quota errors
      }
    }
  }

  function buildDioramaScene(item) {
    const scene = document.createElement('div');
    scene.className = 'diorama-scene diorama-mystery';

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 360 200');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('diorama-svg');

    [
      ['rect', { x: '76', y: '34', width: '208', height: '132', stroke: 'currentColor', 'stroke-opacity': '0.28', 'stroke-width': '1' }],
      ['circle', { cx: '180', cy: '100', r: '62', stroke: 'currentColor', 'stroke-opacity': '0.35', 'stroke-width': '1', 'stroke-dasharray': '3 4' }],
      ['circle', { cx: '180', cy: '100', r: '44', stroke: 'currentColor', 'stroke-opacity': '0.2', 'stroke-width': '1' }]
    ].forEach(([tag, attrs]) => {
      const el = document.createElementNS(SVG_NS, tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
      svg.appendChild(el);
    });
    scene.appendChild(svg);

    const qMark = document.createElement('span');
    qMark.className = 'diorama-question-mark';
    qMark.setAttribute('aria-hidden', 'true');
    qMark.textContent = '?';
    scene.appendChild(qMark);

    const cap = document.createElement('div');
    cap.className = 'diorama-caption tabular-nums';
    cap.textContent = `EXHIBIT NO. ${item.catalogNo} · MYSTERY PREVIEW`;
    scene.appendChild(cap);

    return scene;
  }

  function createPedestalElement(item) {
    const dict = I18N.en;
    const isLive = liveSlugs.has(item.slug);

    const article = document.createElement('article');
    article.className = 'pedestal-exhibit spotlight-table scroll-sync';
    article.setAttribute('data-category', item.category);
    article.setAttribute('data-slug', item.slug);
    article.setAttribute('data-accent', item.accent || 'brass');

    const spotlight = document.createElement('div');
    spotlight.className = 'exhibit-spotlight';
    spotlight.setAttribute('aria-hidden', 'true');

    const tableTop = document.createElement('div');
    tableTop.className = 'exhibit-table-top';

    const vitrineFrame = document.createElement('div');
    vitrineFrame.className = 'vitrine-frame';
    ['cm-tl', 'cm-tr', 'cm-bl', 'cm-br'].forEach((cls) => {
      const mark = document.createElement('span');
      mark.className = `corner-mark ${cls}`;
      mark.setAttribute('aria-hidden', 'true');
      vitrineFrame.appendChild(mark);
    });

    const bezel = document.createElement('div');
    bezel.className = 'vitrine-bezel';

    const bar = document.createElement('div');
    bar.className = 'vitrine-bar';

    const badge = document.createElement('span');
    badge.className = 'catalog-badge tabular-nums';
    badge.textContent = `EXHIBIT NO. ${item.catalogNo}`;

    const barActions = document.createElement('div');
    barActions.className = 'vitrine-bar-actions';

    const liveToggleBtn = document.createElement('button');
    liveToggleBtn.type = 'button';
    liveToggleBtn.className = 'mode-toggle-btn';
    liveToggleBtn.setAttribute('data-live-active', isLive ? 'true' : 'false');
    liveToggleBtn.textContent = isLive ? dict.live_close : dict.live_open;

    const vpSwitcher = document.createElement('div');
    vpSwitcher.className = 'viewport-switcher';
    vpSwitcher.setAttribute('role', 'group');
    vpSwitcher.setAttribute('aria-label', 'Preview Scale Frame');
    vpSwitcher.hidden = !isLive;

    const getVpMode = () => liveViewportMap.get(item.slug) || 'desktop';

    const stage = document.createElement('div');
    stage.className = 'vitrine-stage';

    const sheen = document.createElement('div');
    sheen.className = 'vitrine-glass-sheen';
    sheen.setAttribute('aria-hidden', 'true');

    function disconnectStageObserver() {
      const prevObs = stageObservers.get(item.slug);
      if (prevObs) {
        prevObs.disconnect();
        stageObservers.delete(item.slug);
      }
    }

    function applyPreviewScale(shell, viewportBox, metaEl, iframeEl) {
      const preset = VIEWPORT_PRESETS[getVpMode()] || VIEWPORT_PRESETS.desktop;
      const stageW = Math.max(220, stage.clientWidth - 20);
      const stageH = Math.max(150, stage.clientHeight - 40);
      const scale = Math.min(stageW / preset.w, stageH / preset.h);
      const scaledW = Math.round(preset.w * scale);
      const scaledH = Math.round(preset.h * scale);

      viewportBox.style.width = `${scaledW}px`;
      viewportBox.style.height = `${scaledH}px`;
      iframeEl.style.width = `${preset.w}px`;
      iframeEl.style.height = `${preset.h}px`;
      iframeEl.style.setProperty('--preview-scale', scale.toFixed(4));
      shell.style.width = `${scaledW + 2}px`;
      metaEl.textContent = `${preset.label.toUpperCase()} · ${preset.w} × ${preset.h} · ${Math.round(scale * 100)}%`;
    }

    function populateStage(liveMode) {
      disconnectStageObserver();
      stage.replaceChildren();
      stage.classList.toggle('is-live-stage', liveMode);
      if (liveMode) {
        const shell = document.createElement('div');
        shell.className = 'vitrine-device-shell';

        const metaEl = document.createElement('div');
        metaEl.className = 'vitrine-frame-meta tabular-nums';

        const viewportBox = document.createElement('div');
        viewportBox.className = 'vitrine-device-viewport';

        const iframe = document.createElement('iframe');
        iframe.className = 'vitrine-iframe';
        iframe.src = item.entryUrl;
        iframe.loading = 'lazy';
        iframe.title = item.titleEn || item.title;
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-downloads');
        iframe.addEventListener('load', () => {
          const isPaused = document.documentElement.getAttribute('data-motion') === 'paused';
          try {
            iframe.contentWindow?.postMessage({ type: 'AUG_MOTION_SYNC', paused: isPaused }, window.location.origin);
          } catch {
            // Ignore sandbox cross-origin notice
          }
        });

        viewportBox.appendChild(iframe);
        shell.append(metaEl, viewportBox);
        stage.appendChild(shell);

        requestAnimationFrame(() => applyPreviewScale(shell, viewportBox, metaEl, iframe));
        if ('ResizeObserver' in window) {
          const ro = new ResizeObserver(() => applyPreviewScale(shell, viewportBox, metaEl, iframe));
          ro.observe(stage);
          stageObservers.set(item.slug, ro);
        }
      } else {
        stage.appendChild(buildDioramaScene(item));
      }
      stage.appendChild(sheen);
    }

    Object.entries(VIEWPORT_PRESETS).forEach(([key, preset]) => {
      const vpBtn = document.createElement('button');
      vpBtn.type = 'button';
      vpBtn.className = 'vp-btn';
      vpBtn.textContent = preset.label;
      vpBtn.setAttribute('data-vp', key);
      vpBtn.setAttribute('aria-pressed', getVpMode() === key ? 'true' : 'false');
      vpBtn.addEventListener('click', () => {
        liveViewportMap.set(item.slug, key);
        vpSwitcher.querySelectorAll('.vp-btn').forEach((b) => {
          b.setAttribute('aria-pressed', b.getAttribute('data-vp') === key ? 'true' : 'false');
        });
        const shell = stage.querySelector('.vitrine-device-shell');
        const viewportBox = stage.querySelector('.vitrine-device-viewport');
        const metaEl = stage.querySelector('.vitrine-frame-meta');
        const iframe = stage.querySelector('iframe.vitrine-iframe');
        if (shell && viewportBox && metaEl && iframe) {
          applyPreviewScale(shell, viewportBox, metaEl, iframe);
        }
      });
      vpSwitcher.appendChild(vpBtn);
    });

    populateStage(isLive);

    const reloadBtn = document.createElement('button');
    reloadBtn.type = 'button';
    reloadBtn.className = 'reload-live-btn';
    reloadBtn.hidden = !isLive;
    reloadBtn.title = 'Reload preview';
    reloadBtn.setAttribute('aria-label', reloadBtn.title);
    reloadBtn.textContent = 'Reload';
    reloadBtn.addEventListener('click', () => {
      const iframe = stage.querySelector('iframe.vitrine-iframe');
      if (iframe) iframe.src = item.entryUrl;
    });

    liveToggleBtn.addEventListener('click', () => {
      const nowLive = !liveSlugs.has(item.slug);
      if (nowLive) liveSlugs.add(item.slug);
      else liveSlugs.delete(item.slug);

      liveToggleBtn.setAttribute('data-live-active', nowLive ? 'true' : 'false');
      liveToggleBtn.textContent = nowLive ? I18N.en.live_close : I18N.en.live_open;
      reloadBtn.hidden = !nowLive;
      vpSwitcher.hidden = !nowLive;
      populateStage(nowLive);
    });

    barActions.append(vpSwitcher, reloadBtn, liveToggleBtn);

    if (!item.isBuiltIn) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'remove-exhibit-btn';
      delBtn.textContent = dict.remove_btn;
      delBtn.addEventListener('click', () => {
        exhibits = exhibits.filter((x) => x.id !== item.id);
        liveSlugs.delete(item.slug);
        saveCustomExhibits();
        loadExhibitsFromStorage();
        renderPedestalHall();
        showToast('Removed custom exhibit.');
      });
      barActions.appendChild(delBtn);
    }

    bar.append(badge, barActions);
    bezel.append(bar, stage);
    vitrineFrame.appendChild(bezel);

    // Description Plaque (Elevatable on hover & click)
    const plaque = document.createElement('div');
    plaque.className = 'curatorial-plaque elevatable-card';

    const meta = document.createElement('div');
    meta.className = 'plaque-meta';
    const folderEl = document.createElement('span');
    folderEl.className = 'plaque-folder';
    folderEl.textContent = item.folderPath;
    const yearEl = document.createElement('span');
    yearEl.className = 'plaque-year tabular-nums';
    yearEl.textContent = item.year || '2026';
    meta.append(folderEl, yearEl);

    const titleEl = document.createElement('h3');
    titleEl.className = 'plaque-title';
    titleEl.textContent = item.titleEn || item.title;

    const sumEl = document.createElement('p');
    sumEl.className = 'plaque-summary';
    sumEl.textContent = item.summary || item.summaryEn || '';

    const tagsEl = document.createElement('div');
    tagsEl.className = 'plaque-tags';
    (item.tags || []).forEach((t) => {
      const chip = document.createElement('span');
      chip.className = 'craft-tag';
      chip.textContent = t;
      tagsEl.appendChild(chip);
    });

    const actions = document.createElement('div');
    actions.className = 'plaque-actions';

    const enterLink = document.createElement('a');
    enterLink.className = 'btn-enter-work';
    const enterTargetUrl = item.liveUrl || item.entryUrl;
    enterLink.href = enterTargetUrl;
    if (/^https:\/\//i.test(enterTargetUrl)) {
      enterLink.target = '_blank';
      enterLink.rel = 'noopener noreferrer';
    }
    enterLink.textContent = dict.enter_work;

    const dossierBtn = document.createElement('button');
    dossierBtn.type = 'button';
    dossierBtn.className = 'btn-dossier';
    dossierBtn.textContent = dict.dossier_btn;
    dossierBtn.addEventListener('click', () => openDossierDialog(item));

    actions.append(enterLink, dossierBtn);

    const nodesToAppend = [meta, titleEl, sumEl, tagsEl];
    if (Array.isArray(item.quickLinks) && item.quickLinks.length > 0) {
      const quickBar = document.createElement('div');
      quickBar.className = 'plaque-quick-modes';
      const qlbl = document.createElement('span');
      qlbl.className = 'quick-modes-label';
      qlbl.textContent = 'Direct Modes';
      quickBar.appendChild(qlbl);
      item.quickLinks.forEach((ql) => {
        if (!isSafeExhibitUrl(ql.url)) return;
        const a = document.createElement('a');
        a.className = 'quick-mode-link';
        a.href = ql.url;
        if (/^https:\/\//i.test(ql.url)) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        a.textContent = ql.label;
        quickBar.appendChild(a);
      });
      nodesToAppend.push(quickBar);
    }
    nodesToAppend.push(actions);
    plaque.append(...nodesToAppend);

    tableTop.append(vitrineFrame, plaque);

    const pedestalBase = document.createElement('div');
    pedestalBase.className = 'pedestal-base';
    pedestalBase.setAttribute('aria-hidden', 'true');

    const neck = document.createElement('div');
    neck.className = 'pedestal-neck';
    const col = document.createElement('div');
    col.className = 'pedestal-column';
    const plinth = document.createElement('div');
    plinth.className = 'pedestal-plinth';
    const upper = document.createElement('span');
    upper.className = 'plinth-upper';
    const lower = document.createElement('span');
    lower.className = 'plinth-lower';
    plinth.append(upper, lower);
    const shadow = document.createElement('div');
    shadow.className = 'pedestal-shadow';

    pedestalBase.append(neck, col, plinth, shadow);
    article.append(spotlight, tableTop, pedestalBase);

    attachVitrineTilt(article);
    return article;
  }

  function renderPedestalHall() {
    const grid = document.getElementById('exhibit-grid');
    const countEl = document.getElementById('metric-exhibit-count');
    const resetBtn = document.getElementById('reset-custom-btn');
    if (!grid) return;

    const hasCustom = exhibits.some((x) => !x.isBuiltIn);
    if (resetBtn) resetBtn.hidden = !hasCustom;
    if (countEl) countEl.textContent = String(exhibits.length).padStart(2, '0');

    const q = searchQuery.trim().toLowerCase();
    const filtered = exhibits.filter((item) => {
      if (activeFilter !== 'all' && item.category !== activeFilter) return false;
      if (!q) return true;
      const haystack = `${item.title} ${item.titleEn || ''} ${item.folderPath} ${item.summary || ''} ${item.summaryEn || ''} ${(item.tags || []).join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });

    stageObservers.forEach((obs) => obs.disconnect());
    stageObservers.clear();
    grid.replaceChildren();
    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-hall-notice';
      empty.textContent = I18N.en.empty_hall;
      grid.appendChild(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    filtered.forEach((item) => {
      const el = createPedestalElement(item);
      fragment.appendChild(el);
    });
    grid.appendChild(fragment);

    observeDynamicElements(grid);
  }

  function attachVitrineTilt(pedestalEl) {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    let rafId = 0;

    pedestalEl.addEventListener('pointermove', (e) => {
      if (
        document.documentElement.getAttribute('data-motion') === 'paused' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }
      if (rafId) return;
      const rect = pedestalEl.getBoundingClientRect();
      const clientX = e.clientX;
      const clientY = e.clientY;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const normX = (clientX - rect.left) / rect.width - 0.5;
        const normY = (clientY - rect.top) / rect.height - 0.5;
        pedestalEl.style.setProperty('--tilt-y', `${(normX * 4).toFixed(2)}deg`);
        pedestalEl.style.setProperty('--tilt-x', `${(-normY * 3).toFixed(2)}deg`);
      });
    });

    pedestalEl.addEventListener('pointerleave', () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      pedestalEl.style.setProperty('--tilt-x', '0deg');
      pedestalEl.style.setProperty('--tilt-y', '0deg');
    });
  }

  /* --------------------------------------------------------------------------
     2. Native <dialog> Modals & Light-Dismiss Fallback
     -------------------------------------------------------------------------- */
  function initDialogs() {
    const dialogs = document.querySelectorAll('dialog.museum-dialog');
    if (dialogs.length === 0) return;

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      dialogs.forEach((dialog) => {
        if (dialog.getAttribute('closedby') !== 'any') return;
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && outside(e, dialog)) dialog.close();
          pressedOutside = false;
        });
      });
    }

    dialogs.forEach((dialog) => {
      dialog.addEventListener('close', () => { dialog.returnValue = ''; });
    });

    document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dlg = document.getElementById(btn.getAttribute('data-close-dialog'));
        if (dlg && typeof dlg.close === 'function') dlg.close();
      });
    });

    const openRegBtn = document.getElementById('open-register-btn');
    const regDialog = document.getElementById('register-dialog');
    if (openRegBtn && regDialog) {
      openRegBtn.addEventListener('click', () => {
        if (typeof regDialog.showModal === 'function') regDialog.showModal();
      });
    }
  }

  function openDossierDialog(item) {
    const dialog = document.getElementById('dossier-dialog');
    const kicker = document.getElementById('dossier-kicker');
    const title = document.getElementById('dossier-title');
    const body = document.getElementById('dossier-body');
    const launch = document.getElementById('dossier-launch-link');
    if (!dialog || !body || !title) return;

    if (kicker) kicker.textContent = `EXHIBIT NO. ${item.catalogNo} · ${item.folderPath.toUpperCase()}`;
    title.textContent = item.titleEn || item.title;
    if (launch) {
      const launchUrl = item.liveUrl || item.entryUrl;
      launch.href = launchUrl;
      if (/^https:\/\//i.test(launchUrl)) {
        launch.target = '_blank';
        launch.rel = 'noopener noreferrer';
      } else {
        launch.removeAttribute('target');
        launch.removeAttribute('rel');
      }
    }

    body.replaceChildren();
    const desc = document.createElement('p');
    desc.className = 'dialog-hint';
    desc.textContent = item.summary || item.summaryEn || '';

    const notes = item.dossier || item.dossierEn || [
      `Source folder: Daily_Websites/${item.folderPath}`,
      `Entry point: ${item.entryUrl}`,
      'Pure static HTML/CSS/JS delivery on Netlify.',
      'Mounted on a double-framed vitrine with a single-column pedestal.'
    ];

    const ul = document.createElement('ul');
    ul.className = 'dossier-list';
    notes.forEach((line) => {
      const li = document.createElement('li');
      li.textContent = line;
      ul.appendChild(li);
    });

    const specs = document.createElement('div');
    specs.className = 'dossier-specs';
    const specRows = [
      ['Medium', item.medium || 'HTML · CSS · JS'],
      ['Deployment', 'Static Netlify Ready']
    ];
    if (item.liveUrl) specRows.push(['Live Site', item.liveUrl]);
    specRows.forEach(([k, v]) => {
      const box = document.createElement('div');
      box.className = 'dossier-spec-item';
      const st = document.createElement('strong');
      st.textContent = k;
      const sp = document.createElement('span');
      sp.textContent = v;
      box.append(st, sp);
      specs.appendChild(box);
    });

    body.append(desc, ul, specs);
    if (Array.isArray(item.quickLinks) && item.quickLinks.length > 0) {
      const quickBar = document.createElement('div');
      quickBar.className = 'plaque-quick-modes';
      const qlbl = document.createElement('span');
      qlbl.className = 'quick-modes-label';
      qlbl.textContent = 'Direct Modes';
      quickBar.appendChild(qlbl);
      item.quickLinks.forEach((ql) => {
        if (!isSafeExhibitUrl(ql.url)) return;
        const a = document.createElement('a');
        a.className = 'quick-mode-link';
        a.href = ql.url;
        if (/^https:\/\//i.test(ql.url)) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        a.textContent = ql.label;
        quickBar.appendChild(a);
      });
      body.appendChild(quickBar);
    }
    if (typeof dialog.showModal === 'function') dialog.showModal();
  }

  /* --------------------------------------------------------------------------
     3. Gallery Controls & Curate Form
     -------------------------------------------------------------------------- */
  function initGalleryInteractions() {
    const searchEl = document.getElementById('exhibit-search');
    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        searchQuery = e.target.value || '';
        renderPedestalHall();
      });
    }

    document.querySelectorAll('#category-filter-group .filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#category-filter-group .filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeFilter = btn.getAttribute('data-filter') || 'all';
        renderPedestalHall();
      });
    });

    const resetBtn = document.getElementById('reset-custom-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        localStorage.removeItem(STORAGE_KEY_EXHIBITS);
        loadExhibitsFromStorage();
        renderPedestalHall();
        showToast('Restored default gallery collection.');
      });
    }

    const regForm = document.getElementById('register-form');
    const regDialog = document.getElementById('register-dialog');
    if (regForm) {
      regForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (window.AUGGuard && !window.AUGGuard.checkRateLimit('curate_submit', 8, 60_000)) {
          showToast('Too many submissions. Please wait a moment.');
          return;
        }

        const title = (document.getElementById('reg-title')?.value || '').trim();
        const category = document.getElementById('reg-category')?.value || 'custom';
        const folderPath = (document.getElementById('reg-folder')?.value || '').trim();
        const entryUrl = (document.getElementById('reg-url')?.value || '').trim();
        const summary = (document.getElementById('reg-summary')?.value || '').trim();
        const rawTags = (document.getElementById('reg-tags')?.value || 'Static Netlify, 60FPS').split(',');
        const accent = document.getElementById('reg-accent')?.value || 'brass';

        if (!title || !folderPath || !entryUrl || !summary) return;
        if (!isSafeExhibitUrl(entryUrl)) {
          showToast('Unsafe or disallowed URL rejected. Use ./Folder/index.html or an allowlisted HTTPS origin.');
          return;
        }

        const slugBase = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        exhibits.push({
          id: `custom-${Date.now()}`,
          slug: `${slugBase || 'exhibit'}-${Date.now()}`,
          title,
          category,
          folderPath,
          entryUrl,
          summary,
          year: String(new Date().getFullYear()),
          medium: 'HTML · CSS · JS',
          tags: rawTags.map((t) => t.trim()).filter(Boolean).slice(0, 4),
          accent,
          isBuiltIn: false
        });

        saveCustomExhibits();
        loadExhibitsFromStorage();
        renderPedestalHall();
        regForm.reset();
        if (regDialog && typeof regDialog.close === 'function') regDialog.close();
        showToast(`Mounted "${title}" onto a new pedestal.`);
      });
    }
  }

  /* --------------------------------------------------------------------------
     4. Motion Atelier, Telemetry, Scroll Sync, Spotlight & Card Click Lift
     -------------------------------------------------------------------------- */
  function initMotionAtelier() {
    const tracks = document.querySelectorAll('.easing-track-btn');
    if (tracks.length === 0) return;

    function runTrack(btn) {
      const carriage = btn.querySelector('.rail-carriage');
      const rail = btn.querySelector('.rail-line');
      if (!carriage || !rail) return;
      const travel = Math.max(0, rail.clientWidth - carriage.clientWidth);
      const easing = btn.getAttribute('data-easing') || 'cubic-bezier(0.22, 1, 0.36, 1)';
      const duration = Number(btn.getAttribute('data-duration')) || 760;

      if (
        document.documentElement.getAttribute('data-motion') === 'paused' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        carriage.style.transform = `translateX(${travel}px)`;
        return;
      }

      if (typeof carriage.animate === 'function') {
        carriage.getAnimations().forEach((a) => a.cancel());
        carriage.animate(
          [{ transform: 'translateX(0px)' }, { transform: `translateX(${travel}px)` }],
          { duration, easing, fill: 'forwards' }
        );
      } else {
        carriage.style.transform = `translateX(${travel}px)`;
      }
    }

    tracks.forEach((btn) => btn.addEventListener('click', () => runTrack(btn)));
    document.getElementById('replay-all-easings-btn')?.addEventListener('click', () => {
      tracks.forEach((btn) => runTrack(btn));
    });
  }

  function initFpsAndClockTelemetry() {
    const fpsEl = document.getElementById('fps-readout');
    const fpsDot = document.getElementById('fps-dot');
    let frames = 0;
    let lastSample = performance.now();
    let rafId = 0;

    function tickFps(now) {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      frames++;
      const delta = now - lastSample;
      if (delta >= 1000) {
        const fps = Math.min(120, Math.max(1, Math.round((frames * 1000) / delta)));
        const avgMs = (delta / frames).toFixed(1);
        if (fpsEl) fpsEl.textContent = `${fps} FPS · ${avgMs}ms`;
        if (fpsDot) fpsDot.setAttribute('data-perf', fps < 45 ? 'warn' : 'ok');
        frames = 0;
        lastSample = now;
      }
      rafId = requestAnimationFrame(tickFps);
    }

    function startFps() {
      if (!rafId && !document.hidden && fpsEl) {
        lastSample = performance.now();
        frames = 0;
        rafId = requestAnimationFrame(tickFps);
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startFps();
      }
    });
    startFps();

    const updateLiveClocks = () => {
      if (document.hidden) return;
      const clocks = document.querySelectorAll('[data-live-clock="true"]');
      if (clocks.length === 0) return;
      const nowStr = new Date().toLocaleTimeString('en-GB', { hour12: false });
      clocks.forEach((el) => { el.textContent = nowStr; });
    };
    updateLiveClocks();
    setInterval(updateLiveClocks, 1000);
  }

  function observeDynamicElements(root = document) {
    if (scrollFallbackObserver) {
      root.querySelectorAll('.scroll-sync').forEach((el) => scrollFallbackObserver.observe(el));
    }
    if (spotlightObserver) {
      root.querySelectorAll('.spotlight-table').forEach((el) => spotlightObserver.observe(el));
    }
  }

  function initScrollSpotlightAndElevation() {
    const progressEl = document.getElementById('museum-progress');
    if (progressEl && !CSS.supports('animation-timeline', 'scroll()')) {
      const updateProgress = () => {
        if (
          document.documentElement.getAttribute('data-motion') === 'paused' ||
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          progressEl.style.transform = 'scaleX(0)';
          return;
        }
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const pct = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
        progressEl.style.transform = `scaleX(${pct})`;
      };
      window.addEventListener('scroll', updateProgress, { passive: true });
      updateProgress();
    }

    // Bidirectional Scroll-Synced Reveal/Hide Fallback for browsers lacking view() timelines
    if (
      !CSS.supports('(animation-timeline: view()) and (animation-range: entry)') &&
      window.matchMedia('(prefers-reduced-motion: no-preference)').matches &&
      'IntersectionObserver' in window
    ) {
      const thresholds = Array.from({ length: 21 }, (_, i) => i / 20);
      scrollFallbackObserver = new IntersectionObserver(
        (entries) => {
          const paused = document.documentElement.getAttribute('data-motion') === 'paused';
          entries.forEach((entry) => {
            if (paused) {
              entry.target.style.opacity = '1';
              entry.target.style.transform = 'none';
              return;
            }
            const progress = Math.min(1, entry.intersectionRatio / 0.35);
            const yOffset = (1 - progress) * 26;
            const scaleVal = 0.96 + progress * 0.04;
            entry.target.style.opacity = progress.toFixed(3);
            entry.target.style.transform = `translateY(${yOffset.toFixed(1)}px) scale(${scaleVal.toFixed(3)})`;
          });
        },
        { threshold: thresholds }
      );
    }

    // Overhead Table Spotlight Observer (illuminates table as user scrolls into center band)
    if ('IntersectionObserver' in window) {
      spotlightObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            entry.target.classList.toggle('is-spotlight-active', entry.isIntersecting);
          });
        },
        { rootMargin: '-10% 0px -10% 0px', threshold: 0.1 }
      );
    }

    observeDynamicElements(document);

    // Click-toggle Elevation on Description Cards
    document.addEventListener('click', (e) => {
      if (e.target.closest('a, button, input, select, textarea, iframe, label')) return;
      const card = e.target.closest('.elevatable-card');
      document.querySelectorAll('.elevatable-card.is-elevated').forEach((other) => {
        if (other !== card) other.classList.remove('is-elevated');
      });
      if (card) {
        card.classList.toggle('is-elevated');
      }
    });
  }

  /* --------------------------------------------------------------------------
     5. Theme, Motion Pause & English-Only Initialization
     -------------------------------------------------------------------------- */
  function applyLanguage() {
    document.documentElement.lang = 'en';
    const dict = I18N.en;

    const pageId = document.body.getAttribute('data-page');
    if (pageId === 'credits' && dict.credits_title_doc) {
      document.title = dict.credits_title_doc;
    } else if (pageId === 'game-2048' && dict.game_title_doc) {
      document.title = dict.game_title_doc;
    } else if (dict.page_title) {
      document.title = dict.page_title;
    }

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (dict[key]) el.placeholder = dict[key];
    });

    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      if (dict[key]) el.title = dict[key];
    });

    setMixedHeading('.hero-title', 'Visual Architecture & Kinetic Craft for ', 'Daily_Websites', '');
    setMixedHeading('#exhibition-hall .wing-title', 'Exhibited Works Inside ', 'Daily_Websites', '');
    setMixedHeading('#motion-atelier .wing-title', 'Choreographed ', '60FPS', ' Motion & Architectural Scale');
    setMixedHeading('#curatorial-manifesto .wing-title', 'Museum Standards Ready for ', 'Netlify', '');
    setMixedHeading('#credits-hero-title', 'Henry — Architect of ', 'Daily_Websites', '');
    setMixedHeading('#triad-heading', 'The ', 'AUG', ' Triad — Compassion, Breakthrough & Chaos');

    const motionLabel = document.getElementById('motion-toggle-label');
    const isPaused = document.documentElement.getAttribute('data-motion') === 'paused';
    if (motionLabel) {
      motionLabel.textContent = isPaused ? dict.btn_resume_motion : dict.btn_pause_motion;
    }

    if (document.getElementById('exhibit-grid')) {
      renderPedestalHall();
    }
  }

  function initControlsAndLocalization() {
    const savedTheme = localStorage.getItem(STORAGE_KEY_THEME) || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem(STORAGE_KEY_THEME, next);
      } catch {
        // Ignore storage error
      }
    });

    const motionBtn = document.getElementById('motion-toggle-btn');
    const motionLabel = document.getElementById('motion-toggle-label');

    function applyMotionState(paused) {
      if (paused) document.documentElement.setAttribute('data-motion', 'paused');
      else document.documentElement.removeAttribute('data-motion');
      try {
        localStorage.setItem(STORAGE_KEY_MOTION, paused ? 'paused' : 'active');
      } catch {
        // Ignore storage error
      }
      const dict = I18N.en;
      if (motionLabel) motionLabel.textContent = paused ? dict.btn_resume_motion : dict.btn_pause_motion;
      if (paused) {
        document.querySelectorAll('.scroll-sync').forEach((el) => {
          el.style.opacity = '1';
          el.style.transform = 'none';
        });
      }
      syncMotionToIframes(paused);
    }

    applyMotionState(localStorage.getItem(STORAGE_KEY_MOTION) === 'paused');

    motionBtn?.addEventListener('click', () => {
      const isPaused = document.documentElement.getAttribute('data-motion') === 'paused';
      applyMotionState(!isPaused);
    });

    try {
      localStorage.removeItem('daily_websites_museum_lang_v4');
    } catch {
      // Ignore storage error
    }
    applyLanguage();
  }

  function initServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  window.AUGMuseum = Object.freeze({
    getLang: () => 'en',
    getDict: () => I18N.en,
    showToast,
    registerI18n: (extraDict) => {
      if (!extraDict) return;
      if (extraDict.en) Object.assign(I18N.en, extraDict.en);
      applyLanguage();
    }
  });

  /* --------------------------------------------------------------------------
     6. 5-Step Cross-Page Interactive Tutorial (Interaction Lock & Phone Tap)
     -------------------------------------------------------------------------- */
  const TUTORIAL_DONE_KEY = 'aug_museum_tutorial_v1';
  const TUTORIAL_STEP_KEY = 'aug_museum_tutorial_step';
  const TUTORIAL_STEPS = [
    {
      step: 1,
      page: 'index',
      target: '#hero',
      arrowTarget: '.hero-editorial',
      title: 'Step 1/5 · Welcome to Daily_Websites Museum',
      body: 'Welcome to our Frontend Art & Kinetic Museum — an architectural showcase uniting visual craft, 60–120FPS motion, and interactive web projects.'
    },
    {
      step: 2,
      page: 'index',
      target: '#exhibition-hall',
      title: 'Step 2/5 · Exhibited Projects & Topics',
      body: 'Explore the pedestal hall featuring Day Night Cycle (ClockTime33) and Happy Birthday (Birthday Magic). Open Live Preview inside any vitrine.'
    },
    {
      step: 3,
      page: 'index',
      target: '#motion-atelier',
      arrowTarget: '.atelier-panel',
      extraTarget: '#curatorial-manifesto',
      title: 'Step 3/5 · Museum System Architecture (Wings 3 & 4)',
      body: 'Discover the 60FPS Kinetic Choreography Lab (Wing 3) and our Netlify Static + Blobs & Security Guard foundation (Wing 4).'
    },
    {
      step: 4,
      page: 'game-2048',
      target: '#game-cabinet',
      title: 'Step 4/5 · 2048 Premium Live Pavilion',
      body: 'Try 2048 Premium Live with 4 switchable themes, Undo history, WebAudio SFX, and cross-user leaderboard sync powered by Netlify Blobs.'
    },
    {
      step: 5,
      page: 'index',
      target: '#hero',
      title: 'Step 5/5 · Enjoy Your Museum Journey!',
      body: 'Thank you for taking the tour! You can revisit this Tutorial anytime from the top horizontal bar. Have a wonderful visit!'
    }
  ];

  function initMuseumTutorial() {
    let activeStepIdx = -1;
    let backdropEl = null;
    let cardEl = null;
    let skipBtnEl = null;
    let arrowEl = null;
    let arrowRotatorEl = null;
    let arrowRafId = 0;
    let guardAttached = false;
    let returnFocusEl = null;

    const currentPageType = () => {
      const p = document.body.getAttribute('data-page');
      if (p === 'game-2048') return 'game-2048';
      if (p === 'credits') return 'credits';
      return 'index';
    };

    const isPhoneContext = () => window.innerWidth <= 720 || window.matchMedia('(pointer: coarse)').matches;
    const clampNum = (val, min, max) => (min > max ? min : Math.max(min, Math.min(max, val)));

    function cancelArrowRaf() {
      if (arrowRafId) {
        cancelAnimationFrame(arrowRafId);
        arrowRafId = 0;
      }
    }

    function updateArrowPosition() {
      arrowRafId = 0;
      if (!arrowEl || !arrowRotatorEl || activeStepIdx < 0 || !backdropEl || backdropEl.hidden) {
        if (arrowEl) arrowEl.hidden = true;
        return;
      }
      const def = TUTORIAL_STEPS[activeStepIdx];
      const targetEl = def ? document.querySelector(def.target) : null;
      const focusEl = (def && def.arrowTarget ? document.querySelector(def.arrowTarget) : null) || targetEl;
      if (!focusEl || !cardEl) {
        arrowEl.hidden = true;
        return;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const tRect = focusEl.getBoundingClientRect();
      const cRect = cardEl.getBoundingClientRect();
      const headerRect = document.getElementById('museum-header')?.getBoundingClientRect();
      const headerBottom = headerRect ? headerRect.bottom : 0;
      const safeTop = Math.max(16, Math.min(84, headerBottom + 8));
      const cardTopLimit = cRect.height > 0 ? cRect.top - 16 : vh - 16;
      const safeBottom = Math.max(safeTop + 56, Math.min(vh - 28, cardTopLimit));

      let centerX = clampNum(tRect.left + tRect.width / 2, 32, vw - 32);
      let centerY = safeBottom - 28;
      let angleDeg = 0;

      if (tRect.width < vw - 160 && tRect.right + 44 <= vw - 28) {
        centerX = tRect.right + 34;
        centerY = clampNum(tRect.top + tRect.height * 0.42, safeTop + 28, safeBottom - 28);
        angleDeg = -90;
      } else if (tRect.top >= safeBottom - 24) {
        centerY = safeBottom - 28;
        angleDeg = 180;
      } else if (tRect.bottom <= safeTop + 24) {
        centerY = safeTop + 28;
        angleDeg = 0;
      } else if (tRect.top > safeTop + 68) {
        centerY = Math.min(tRect.top - 28, safeBottom - 28);
        angleDeg = 180;
      } else {
        centerY = safeBottom - 28;
        angleDeg = 0;
      }

      if (cRect.height > 0 && centerY + 24 > cRect.top - 4 && centerX + 24 > cRect.left && centerX - 24 < cRect.right) {
        if (cRect.top - 28 >= 28) {
          centerY = cRect.top - 28;
        }
      }

      centerX = clampNum(centerX, 28, vw - 28);
      centerY = clampNum(centerY, 28, vh - 28);

      arrowEl.hidden = false;
      arrowEl.style.transform = `translate3d(${Math.round(centerX - 24)}px, ${Math.round(centerY - 24)}px, 0)`;
      arrowRotatorEl.style.setProperty('--arrow-angle', `${angleDeg}deg`);
    }

    function scheduleArrowUpdate() {
      if (activeStepIdx < 0) return;
      if (arrowRafId) return;
      arrowRafId = requestAnimationFrame(updateArrowPosition);
    }

    function clearHighlights() {
      document.querySelectorAll('.tutorial-spotlight-target').forEach((el) => {
        el.classList.remove('tutorial-spotlight-target');
      });
    }

    function getTutorialFocusables() {
      if (!cardEl) return [];
      return Array.from(
        cardEl.querySelectorAll(
          'button:not([disabled]):not([hidden]), a[href]:not([hidden]), input:not([disabled]):not([hidden]), select:not([disabled]):not([hidden]), textarea:not([disabled]):not([hidden]), [tabindex]:not([tabindex="-1"]):not([hidden])'
        )
      ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
    }

    function teardownUiAndLocks(restoreFocus = false) {
      activeStepIdx = -1;
      delete document.documentElement.dataset.tutorialActive;
      clearHighlights();
      cancelArrowRaf();
      if (arrowEl) arrowEl.hidden = true;
      if (backdropEl && backdropEl.contains(document.activeElement)) {
        try { document.activeElement.blur(); } catch {}
      }
      if (backdropEl) backdropEl.hidden = true;
      detachGuards();
      const target = restoreFocus ? returnFocusEl : null;
      returnFocusEl = null;
      if (target && target.isConnected && typeof target.focus === 'function') {
        try {
          target.focus({ preventScroll: true });
        } catch {}
      }
    }

    function handleCapturePointerOrMouse(e) {
      if (activeStepIdx < 0) return;
      if (skipBtnEl && e.target.closest?.('#tutorial-skip-btn')) return;
      if (isPhoneContext() || e.target.closest?.('#museum-tutorial-card')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }

    function handleCaptureClick(e) {
      if (activeStepIdx < 0) return;
      if (e.target.closest?.('#tutorial-skip-btn')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        skipTutorial();
        return;
      }
      if (isPhoneContext() || e.target.closest?.('#museum-tutorial-card')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        nextStep();
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
    }

    function handleCaptureKeydown(e) {
      if (activeStepIdx < 0) return;
      if (e.key === 'Tab') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const focusables = getTutorialFocusables();
        if (focusables.length === 0) {
          cardEl?.focus({ preventScroll: true });
          return;
        }
        const currentIdx = focusables.indexOf(document.activeElement);
        const nextIdx =
          currentIdx === -1
            ? (e.shiftKey ? focusables.length - 1 : 0)
            : (currentIdx + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length;
        focusables[nextIdx]?.focus({ preventScroll: true });
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('#tutorial-skip-btn')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        skipTutorial();
        return;
      }
      if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        e.stopImmediatePropagation();
        nextStep();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        skipTutorial();
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
    }

    function handleCaptureFocusIn(e) {
      if (activeStepIdx < 0 || !backdropEl || backdropEl.hidden) return;
      if (backdropEl.contains(e.target)) return;
      e.stopImmediatePropagation();
      const focusables = getTutorialFocusables();
      (focusables[0] || cardEl)?.focus({ preventScroll: true });
    }

    function attachGuards() {
      if (guardAttached) return;
      guardAttached = true;
      document.addEventListener('pointerdown', handleCapturePointerOrMouse, true);
      document.addEventListener('mousedown', handleCapturePointerOrMouse, true);
      document.addEventListener('touchstart', handleCapturePointerOrMouse, true);
      document.addEventListener('click', handleCaptureClick, true);
      document.addEventListener('keydown', handleCaptureKeydown, true);
      document.addEventListener('focusin', handleCaptureFocusIn, true);
      window.addEventListener('scroll', scheduleArrowUpdate, { passive: true });
      window.addEventListener('resize', scheduleArrowUpdate, { passive: true });
    }

    function detachGuards() {
      cancelArrowRaf();
      if (arrowEl) arrowEl.hidden = true;
      if (!guardAttached) return;
      guardAttached = false;
      document.removeEventListener('pointerdown', handleCapturePointerOrMouse, true);
      document.removeEventListener('mousedown', handleCapturePointerOrMouse, true);
      document.removeEventListener('touchstart', handleCapturePointerOrMouse, true);
      document.removeEventListener('click', handleCaptureClick, true);
      document.removeEventListener('keydown', handleCaptureKeydown, true);
      document.removeEventListener('focusin', handleCaptureFocusIn, true);
      window.removeEventListener('scroll', scheduleArrowUpdate);
      window.removeEventListener('resize', scheduleArrowUpdate);
    }

    function ensureOverlayDom() {
      if (backdropEl) return;
      backdropEl = document.createElement('div');
      backdropEl.id = 'museum-tutorial-backdrop';
      backdropEl.className = 'museum-tutorial-backdrop';
      backdropEl.hidden = true;
      backdropEl.setAttribute('role', 'dialog');
      backdropEl.setAttribute('aria-modal', 'true');
      backdropEl.setAttribute('aria-labelledby', 'tutorial-step-title');

      arrowEl = document.createElement('div');
      arrowEl.id = 'tutorial-pointer-arrow';
      arrowEl.className = 'tutorial-pointer-arrow';
      arrowEl.setAttribute('aria-hidden', 'true');
      arrowEl.hidden = true;

      arrowRotatorEl = document.createElement('span');
      arrowRotatorEl.className = 'tutorial-pointer-rotator';

      const bobEl = document.createElement('span');
      bobEl.className = 'tutorial-pointer-bob';

      const arrowSvg = document.createElementNS(SVG_NS, 'svg');
      arrowSvg.classList.add('tutorial-pointer-svg');
      arrowSvg.setAttribute('viewBox', '0 0 48 48');
      arrowSvg.setAttribute('width', '48');
      arrowSvg.setAttribute('height', '48');
      arrowSvg.setAttribute('fill', 'none');
      arrowSvg.setAttribute('aria-hidden', 'true');

      const shaft = document.createElementNS(SVG_NS, 'path');
      shaft.setAttribute('d', 'M24 40V10');
      shaft.setAttribute('stroke', 'currentColor');
      shaft.setAttribute('stroke-width', '2.75');
      shaft.setAttribute('stroke-linecap', 'round');

      const chevron = document.createElementNS(SVG_NS, 'path');
      chevron.setAttribute('d', 'M13 21L24 9L35 21');
      chevron.setAttribute('stroke', 'currentColor');
      chevron.setAttribute('stroke-width', '2.75');
      chevron.setAttribute('stroke-linecap', 'round');
      chevron.setAttribute('stroke-linejoin', 'round');

      const anchorDot = document.createElementNS(SVG_NS, 'circle');
      anchorDot.setAttribute('cx', '24');
      anchorDot.setAttribute('cy', '43');
      anchorDot.setAttribute('r', '3');
      anchorDot.setAttribute('fill', 'currentColor');

      arrowSvg.append(shaft, chevron, anchorDot);
      bobEl.appendChild(arrowSvg);
      arrowRotatorEl.appendChild(bobEl);
      arrowEl.appendChild(arrowRotatorEl);

      cardEl = document.createElement('div');
      cardEl.id = 'museum-tutorial-card';
      cardEl.className = 'museum-tutorial-card';
      cardEl.tabIndex = -1;

      const head = document.createElement('div');
      head.className = 'tutorial-card-head';

      const badge = document.createElement('span');
      badge.id = 'tutorial-step-badge';
      badge.className = 'tutorial-step-badge tabular-nums';

      skipBtnEl = document.createElement('button');
      skipBtnEl.type = 'button';
      skipBtnEl.id = 'tutorial-skip-btn';
      skipBtnEl.className = 'tutorial-skip-btn';
      skipBtnEl.textContent = 'Skip Tutorial';

      head.append(badge, skipBtnEl);

      const title = document.createElement('h2');
      title.id = 'tutorial-step-title';
      title.className = 'tutorial-title';

      const body = document.createElement('p');
      body.id = 'tutorial-step-body';
      body.className = 'tutorial-body';

      const footer = document.createElement('div');
      footer.className = 'tutorial-card-footer';

      const hint = document.createElement('span');
      hint.id = 'tutorial-next-hint';
      hint.className = 'tutorial-next-hint';

      footer.appendChild(hint);
      cardEl.append(head, title, body, footer);
      backdropEl.append(arrowEl, cardEl);
      document.body.appendChild(backdropEl);
    }

    function renderStep(idx) {
      const def = TUTORIAL_STEPS[idx];
      if (!def) {
        finishTutorial();
        return;
      }

      if (def.page !== currentPageType()) {
        try { sessionStorage.setItem(TUTORIAL_STEP_KEY, String(def.step)); } catch {}
        window.location.href = def.page === 'game-2048' ? './game-2048.html' : './index.html';
        return;
      }

      ensureOverlayDom();
      const wasInactive = activeStepIdx < 0;
      if (wasInactive) {
        const prev = document.activeElement;
        returnFocusEl =
          prev && prev !== document.body && prev !== document.documentElement && !backdropEl.contains(prev)
            ? prev
            : null;
      }
      activeStepIdx = idx;
      try { sessionStorage.setItem(TUTORIAL_STEP_KEY, String(def.step)); } catch {}
      document.documentElement.dataset.tutorialActive = 'true';

      clearHighlights();
      const targetEl = document.querySelector(def.target);
      if (targetEl) {
        targetEl.classList.add('tutorial-spotlight-target');
        targetEl.scrollIntoView({ behavior: 'instant', block: 'center' });
      }
      if (def.extraTarget) {
        document.querySelector(def.extraTarget)?.classList.add('tutorial-spotlight-target');
      }

      document.getElementById('tutorial-step-badge').textContent = `TUTORIAL · STEP ${def.step} OF 5`;
      document.getElementById('tutorial-step-title').textContent = def.title;
      document.getElementById('tutorial-step-body').textContent = def.body;
      document.getElementById('tutorial-next-hint').textContent = isPhoneContext()
        ? (def.step === 5 ? 'Tap anywhere to finish' : 'Tap anywhere to continue →')
        : (def.step === 5 ? 'Press E or click card to finish' : 'Press E or click card to continue →');

      backdropEl.hidden = false;
      attachGuards();
      if (!backdropEl.contains(document.activeElement)) {
        cardEl?.focus({ preventScroll: true });
      }
      updateArrowPosition();
      scheduleArrowUpdate();
    }

    function startTutorial() {
      document.querySelectorAll('dialog.museum-dialog[open]').forEach((d) => {
        try { d.close(); } catch {}
      });
      try { sessionStorage.setItem(TUTORIAL_STEP_KEY, '1'); } catch {}
      if (currentPageType() !== 'index') {
        window.location.href = './index.html';
        return;
      }
      renderStep(0);
    }

    function nextStep() {
      if (activeStepIdx < 0) return;
      const nextIdx = activeStepIdx + 1;
      if (nextIdx >= TUTORIAL_STEPS.length) {
        finishTutorial();
      } else {
        renderStep(nextIdx);
      }
    }

    function finishTutorial() {
      try {
        localStorage.setItem(TUTORIAL_DONE_KEY, 'completed');
        sessionStorage.removeItem(TUTORIAL_STEP_KEY);
      } catch {}
      teardownUiAndLocks(true);
    }

    function skipTutorial() {
      try {
        localStorage.setItem(TUTORIAL_DONE_KEY, 'skipped');
        sessionStorage.removeItem(TUTORIAL_STEP_KEY);
      } catch {}
      teardownUiAndLocks(true);
    }

    document.getElementById('nav-tutorial-btn')?.addEventListener('click', () => {
      startTutorial();
    });

    function syncTutorialState(isBfcacheRestore = false) {
      let pendingStep = null;
      try { pendingStep = sessionStorage.getItem(TUTORIAL_STEP_KEY); } catch {}
      if (pendingStep) {
        const idx = TUTORIAL_STEPS.findIndex((s) => String(s.step) === pendingStep);
        if (idx >= 0 && TUTORIAL_STEPS[idx].page === currentPageType()) {
          renderStep(idx);
          return;
        }
        try { sessionStorage.removeItem(TUTORIAL_STEP_KEY); } catch {}
        pendingStep = null;
      }

      if (isBfcacheRestore && activeStepIdx >= 0) {
        teardownUiAndLocks();
      }

      if (currentPageType() === 'index') {
        let doneState = null;
        try { doneState = localStorage.getItem(TUTORIAL_DONE_KEY); } catch {}
        if (!doneState) {
          renderStep(0);
        } else if (isBfcacheRestore && activeStepIdx >= 0) {
          teardownUiAndLocks();
        }
      }
    }

    syncTutorialState(false);
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        syncTutorialState(true);
      } else if (activeStepIdx >= 0) {
        scheduleArrowUpdate();
      }
    });

    window.__museumTutorial = {
      start: startTutorial,
      next: nextStep,
      skip: skipTutorial,
      getState: () => ({
        active: activeStepIdx >= 0,
        step: activeStepIdx >= 0 ? TUTORIAL_STEPS[activeStepIdx].step : null,
        page: currentPageType(),
        doneState: localStorage.getItem(TUTORIAL_DONE_KEY)
      })
    };
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('exhibit-grid')) {
      loadExhibitsFromStorage();
      initDialogs();
      initGalleryInteractions();
      initMotionAtelier();
    }
    initScrollSpotlightAndElevation();
    initControlsAndLocalization();
    initFpsAndClockTelemetry();
    initServiceWorker();
    initMuseumTutorial();
  });
})();
