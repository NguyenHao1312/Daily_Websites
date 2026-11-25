/* =================================================
   Lofi Radio — GPU ScaleY Visualizer, Synced Synth Volume & Persistence
   ================================================= */
(() => {
    'use strict';

    const STORAGE_KEY = 'daynight_lofi_v2';
    const widget = document.getElementById('lofiWidget');
    const toggleBtn = document.getElementById('lofiToggle');
    const playLabel = document.getElementById('lofiPlayLabel');
    const prevBtn = document.getElementById('lofiPrev');
    const nextBtn = document.getElementById('lofiNext');
    const volumeSlider = document.getElementById('lofiVolume');
    const volPercent = document.getElementById('volPercent');
    const channelSelect = document.getElementById('lofiChannel');
    const trackNameEl = document.getElementById('lofiTrackName');
    const ambientTagEl = document.getElementById('lofiAmbientTag');
    const moodQuoteEl = document.getElementById('lofiMoodQuote');
    const equalizerEl = document.getElementById('lofiEqualizer');

    const minimizeBtn = document.getElementById('lofiMinimizeBtn');
    const fullBody = document.getElementById('lofiFullBody');
    const miniBody = document.getElementById('lofiMiniBody');
    const miniSelect = document.getElementById('lofiMiniSelect');
    const miniPlayBtn = document.getElementById('lofiMiniPlayBtn');
    const visualizerEl = document.getElementById('lofiMiniVisualizer');

    if (!toggleBtn || !channelSelect) return;

    const audio = new Audio();
    let isPlaying = false;
    let isMinimized = false;
    let animFrame = 0;

    let synthCtx = null;
    let synthNodes = [];
    let synthMasterGain = null;
    let usingOfflineSynth = false;

    const rhythmBars = visualizerEl ? visualizerEl.querySelectorAll('.rhythm-bar') : [];

    function savePrefs() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                idx: channelSelect.selectedIndex,
                vol: volumeSlider ? parseInt(volumeSlider.value, 10) : 65
            }));
        } catch {}
    }

    function loadPrefs() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const d = JSON.parse(raw);
            if (Number.isInteger(d.idx) && d.idx >= 0 && d.idx < channelSelect.options.length) {
                channelSelect.selectedIndex = d.idx;
            }
            if (Number.isInteger(d.vol) && d.vol >= 0 && d.vol <= 100 && volumeSlider) {
                volumeSlider.value = String(d.vol);
            }
        } catch {}
    }

    function updateTrackInfo() {
        const selectedOpt = channelSelect.options[channelSelect.selectedIndex];
        if (!selectedOpt) return;
        if (trackNameEl) trackNameEl.textContent = selectedOpt.textContent || '';
        if (ambientTagEl) ambientTagEl.textContent = selectedOpt.getAttribute('data-ambient') || 'Lofi';
        if (moodQuoteEl) moodQuoteEl.textContent = selectedOpt.getAttribute('data-quote') || 'A little sound. A little stillness.';
        if (miniSelect) miniSelect.value = channelSelect.value;
    }

    function isMotionPaused() {
        return document.documentElement.getAttribute('data-motion') === 'paused' ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function setPlayingState(playing) {
        isPlaying = playing;
        widget?.classList.toggle('playing', playing);
        equalizerEl?.classList.toggle('playing', playing);
        if (playLabel) playLabel.textContent = playing ? 'Pause' : 'Play';
        if (miniPlayBtn) miniPlayBtn.textContent = playing ? '❚❚' : '▶';

        if (playing && isMinimized && !isMotionPaused() && !document.hidden) {
            startSpectrumAnimation();
        } else {
            stopSpectrumAnimation();
        }
    }

    function startSpectrumAnimation() {
        if (animFrame || !isPlaying || !isMinimized || isMotionPaused() || document.hidden) return;
        function animate() {
            if (!isPlaying || !isMinimized || isMotionPaused() || document.hidden) {
                animFrame = 0;
                return;
            }
            const t = performance.now() * 0.005;
            rhythmBars.forEach((bar, i) => {
                const wave1 = Math.sin(t * 1.8 + i * 0.45);
                const wave2 = Math.cos(t * 2.6 - i * 0.3);
                const beat = Math.pow(Math.abs(Math.sin(t * 0.9)), 3);
                const scale = Math.max(0.14, Math.min(1, wave1 * 0.28 + wave2 * 0.2 + beat * 0.38 + 0.45));
                bar.style.transform = `scaleY(${scale.toFixed(3)})`;
            });
            animFrame = requestAnimationFrame(animate);
        }
        animFrame = requestAnimationFrame(animate);
    }

    function stopSpectrumAnimation() {
        if (animFrame) {
            cancelAnimationFrame(animFrame);
            animFrame = 0;
        }
        rhythmBars.forEach((bar, i) => {
            const rest = 0.16 + Math.sin(i * 0.5) * 0.06;
            bar.style.transform = `scaleY(${rest.toFixed(3)})`;
        });
    }

    function applyVolume(valNum) {
        const clamped = Math.max(0, Math.min(100, valNum));
        audio.volume = clamped / 100;
        if (volPercent) volPercent.textContent = String(clamped);
        if (usingOfflineSynth && synthMasterGain && synthCtx) {
            synthMasterGain.gain.setTargetAtTime((clamped / 100) * 0.18, synthCtx.currentTime, 0.03);
        }
    }

    function startOfflineLofiSynth() {
        try {
            stopOfflineLofiSynth();
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return false;
            if (!synthCtx) synthCtx = new AudioCtx();
            if (synthCtx.state === 'suspended') synthCtx.resume();

            synthMasterGain = synthCtx.createGain();
            const vol = (parseInt(volumeSlider?.value || '65', 10) / 100) * 0.18;
            synthMasterGain.gain.setValueAtTime(vol, synthCtx.currentTime);
            synthMasterGain.connect(synthCtx.destination);

            const freqs = [130.81, 196.00, 246.94, 293.66];
            freqs.forEach((f, idx) => {
                const osc = synthCtx.createOscillator();
                const filter = synthCtx.createBiquadFilter();
                const oscGain = synthCtx.createGain();

                osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
                osc.frequency.setValueAtTime(f, synthCtx.currentTime);
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(420, synthCtx.currentTime);
                oscGain.gain.setValueAtTime(0.22 / freqs.length, synthCtx.currentTime);

                osc.connect(filter);
                filter.connect(oscGain);
                oscGain.connect(synthMasterGain);
                osc.start();
                synthNodes.push(osc);
            });

            usingOfflineSynth = true;
            return true;
        } catch {
            return false;
        }
    }

    function stopOfflineLofiSynth() {
        synthNodes.forEach(osc => { try { osc.stop(); } catch {} });
        synthNodes = [];
        if (synthMasterGain) {
            try { synthMasterGain.disconnect(); } catch {}
            synthMasterGain = null;
        }
        usingOfflineSynth = false;
    }

    function loadTrack(src, autoPlay = true) {
        const wasPlaying = isPlaying || autoPlay;
        audio.pause();
        stopOfflineLofiSynth();
        audio.src = src;
        applyVolume(parseInt(volumeSlider?.value || '65', 10));
        audio.load();
        updateTrackInfo();
        savePrefs();
        if (wasPlaying) play();
    }

    function play() {
        if (!audio.src) audio.src = channelSelect.value;
        const promise = audio.play();
        if (promise !== undefined) {
            promise.then(() => {
                stopOfflineLofiSynth();
                setPlayingState(true);
            }).catch(() => {
                if (startOfflineLofiSynth()) setPlayingState(true);
                else setPlayingState(false);
            });
        }
    }

    function pause() {
        audio.pause();
        stopOfflineLofiSynth();
        setPlayingState(false);
    }

    function nextTrack() {
        let idx = channelSelect.selectedIndex + 1;
        if (idx >= channelSelect.options.length) idx = 0;
        channelSelect.selectedIndex = idx;
        loadTrack(channelSelect.value, true);
    }

    function prevTrack() {
        let idx = channelSelect.selectedIndex - 1;
        if (idx < 0) idx = channelSelect.options.length - 1;
        channelSelect.selectedIndex = idx;
        loadTrack(channelSelect.value, true);
    }

    function toggleMinimize() {
        isMinimized = !isMinimized;
        widget.classList.toggle('minimized', isMinimized);
        if (fullBody && miniBody) {
            fullBody.style.display = isMinimized ? 'none' : 'block';
            miniBody.style.display = isMinimized ? 'flex' : 'none';
        }
        if (minimizeBtn) {
            minimizeBtn.textContent = isMinimized ? '+' : '−';
            minimizeBtn.title = isMinimized ? 'Maximize Lofi Radio' : 'Minimize Lofi Radio';
        }
        if (isMinimized && isPlaying) startSpectrumAnimation();
        else stopSpectrumAnimation();
    }

    minimizeBtn?.addEventListener('click', toggleMinimize);
    toggleBtn.addEventListener('click', () => (isPlaying ? pause() : play()));
    miniPlayBtn?.addEventListener('click', () => (isPlaying ? pause() : play()));
    prevBtn?.addEventListener('click', prevTrack);
    nextBtn?.addEventListener('click', nextTrack);

    channelSelect.addEventListener('change', () => loadTrack(channelSelect.value, isPlaying));
    miniSelect?.addEventListener('change', () => {
        channelSelect.value = miniSelect.value;
        loadTrack(miniSelect.value, isPlaying);
    });

    volumeSlider?.addEventListener('input', () => {
        applyVolume(parseInt(volumeSlider.value, 10));
        savePrefs();
    });

    audio.addEventListener('ended', nextTrack);

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopSpectrumAnimation();
        else if (isPlaying && isMinimized && !isMotionPaused()) startSpectrumAnimation();
    });

    window.addEventListener('motionStateChanged', (e) => {
        if (e.detail?.paused) stopSpectrumAnimation();
        else if (isPlaying && isMinimized) startSpectrumAnimation();
    });

    loadPrefs();
    updateTrackInfo();
    audio.src = channelSelect.value;
    applyVolume(parseInt(volumeSlider?.value || '65', 10));
    stopSpectrumAnimation();
})();
