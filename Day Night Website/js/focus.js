/* =================================================
   Focus Mode — Deep Calm with Instant Exit & URL Query Support
   ================================================= */
(() => {
    'use strict';

    const focusBtn = document.getElementById('focusBtn');
    const exitFocusBtn = document.getElementById('exitFocusBtn');

    function setFocusMode(active, persist = true) {
        document.body.classList.toggle('focus-mode', active);
        if (focusBtn) focusBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (persist) {
            try {
                const raw = localStorage.getItem('daynight_settings');
                const s = raw ? JSON.parse(raw) : {};
                s.focusMode = active;
                localStorage.setItem('daynight_settings', JSON.stringify(s));
            } catch {}
            const msg = window.getAppToastText?.(
                active ? 'toastFocusOn' : 'toastFocusOff',
                active ? 'Focus mode enabled · Press ESC to exit' : 'Returned to full space'
            );
            if (msg) window.showHudToast?.(msg);
        }
    }

    focusBtn?.addEventListener('click', () => {
        setFocusMode(!document.body.classList.contains('focus-mode'));
    });
    exitFocusBtn?.addEventListener('click', () => setFocusMode(false));

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && document.body.classList.contains('focus-mode')) {
            setFocusMode(false);
        }
    });

    let initialFocus = false;
    try {
        const raw = localStorage.getItem('daynight_settings');
        if (raw) initialFocus = Boolean(JSON.parse(raw).focusMode);
        const qFocus = new URLSearchParams(window.location.search).get('focus');
        if (qFocus === '1' || qFocus === 'true') initialFocus = true;
        else if (qFocus === '0' || qFocus === 'false') initialFocus = false;
    } catch {}
    if (initialFocus) setFocusMode(true, false);
})();
