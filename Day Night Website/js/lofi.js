/* =================================================
   Lofi Radio — WebAudio AnalyserNode GPU Visualizer (Expanded + Mini)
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
    const signalBadge = document.getElementById('lofiSignalBadge');
    const muteBtn = document.getElementById('lofiMuteBtn');

    const minimizeBtn = document.getElementById('lofiMinimizeBtn');
    const fullBody = document.getElementById('lofiFullBody');
    const miniBody = document.getElementById('lofiMiniBody');
    const miniSelect = document.getElementById('lofiMiniSelect');
    const miniPlayBtn = document.getElementById('lofiMiniPlayBtn');
    const fullVisualizerEl = document.getElementById('lofiFullVisualizer');
    const miniVisualizerEl = document.getElementById('lofiMiniVisualizer');

    if (!toggleBtn || !channelSelect) return;

    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    let isPlaying = false;
    let isMinimized = false;
    let animFrame = 0;

    let synthCtx = null;
    let analyser = null;
    let freqData = null;
    let mediaSource = null;
    let synthNodes = [];
    let synthMasterGain = null;
    let usingOfflineSynth = false;
    let lastNonZeroVol = 65;

    const fullBars = fullVisualizerEl ? [...fullVisualizerEl.querySelectorAll('.rhythm-bar')] : [];
    const miniBars = miniVisualizerEl ? [...miniVisualizerEl.querySelectorAll('.rhythm-bar')] : [];

    function syncButtonIcon(btn, activeFirst) {
        if (!btn) return;
        const first = btn.querySelector('.icon-play, .icon-min');
        const second = btn.querySelector('.icon-pause, .icon-max');
        if (first) first.style.display = activeFirst ? 'block' : 'none';
        if (second) second.style.display = activeFirst ? 'none' : 'block';
    }

    function ensureAudioGraph() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return false;
            if (!synthCtx) synthCtx = new AudioCtx();
            if (synthCtx.state === 'suspended') synthCtx.resume();
            if (!analyser) {
                analyser = synthCtx.createAnalyser();
                analyser.fftSize = 64;
                analyser.smoothingTimeConstant = 0.78;
                freqData = new Uint8Array(analyser.frequencyBinCount);
            }
            if (!mediaSource) {
                try {
                    mediaSource = synthCtx.createMediaElementSource(audio);
                    mediaSource.connect(analyser);
                    analyser.connect(synthCtx.destination);
                } catch {}
            }
            return true;
        } catch {
            return false;
        }
    }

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

    function updateSignalBadge() {
        if (!signalBadge) return;
        if (!isPlaying) {
            signalBadge.textContent = 'IDLE';
        } else {
            signalBadge.textContent = usingOfflineSynth ? 'SYNTH' : 'MP3';
        }
    }

    function setPlayingState(playing) {
        isPlaying = playing;
        widget?.classList.toggle('playing', playing);
        equalizerEl?.classList.toggle('playing', playing);
        if (playLabel) playLabel.textContent = playing ? 'Pause' : 'Play';
        syncButtonIcon(miniPlayBtn, !playing);
        updateSignalBadge();

        if (playing && !isMotionPaused() && !document.hidden) {
            startSpectrumAnimation();
        } else {
            stopSpectrumAnimation();
        }
    }

    function startSpectrumAnimation() {
        if (animFrame || !isPlaying || isMotionPaused() || document.hidden) return;
        function animate() {
            if (!isPlaying || isMotionPaused() || document.hidden) {
                animFrame = 0;
                return;
            }
            const t = performance.now() * 0.005;
            if (analyser && freqData) {
                analyser.getByteFrequencyData(freqData);
            }
            const activeBars = isMinimized ? miniBars : fullBars;
            const volGain = Math.max(0.25, (parseInt(volumeSlider?.value || '65', 10) || 65) / 100);
            activeBars.forEach((bar, i) => {
                const fftEnergy = freqData ? (freqData[(i * 2) % freqData.length] / 255) : 0;
                const wave1 = Math.sin(t * 1.9 + i * 0.48);
                const wave2 = Math.cos(t * 2.8 - i * 0.34);
                const beat = Math.pow(Math.abs(Math.sin(t * 0.95)), 3);
                const proc = Math.max(0.16, Math.min(0.95, (wave1 * 0.25 + wave2 * 0.2 + beat * 0.35 + 0.42) * volGain));
                const scale = Math.max(0.14, Math.min(1, fftEnergy > 0.05 ? (fftEnergy * 0.72 + proc * 0.35) : proc));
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
        [...fullBars, ...miniBars].forEach((bar, i) => {
            const rest = 0.16 + Math.sin(i * 0.5) * 0.05;
            bar.style.transform = `scaleY(${rest.toFixed(3)})`;
        });
    }

    function applyVolume(valNum) {
        const clamped = Math.max(0, Math.min(100, valNum));
        if (clamped > 0) lastNonZeroVol = clamped;
        audio.volume = clamped / 100;
        if (volPercent) volPercent.textContent = String(clamped);
        if (muteBtn) {
            const muted = clamped === 0;
            muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
            muteBtn.textContent = muted ? 'MUTE' : 'VOL';
        }
        if (usingOfflineSynth && synthMasterGain && synthCtx) {
            synthMasterGain.gain.setTargetAtTime((clamped / 100) * 0.18, synthCtx.currentTime, 0.03);
        }
    }

    function startOfflineLofiSynth() {
        try {
            stopOfflineLofiSynth();
            if (!ensureAudioGraph()) return false;

            synthMasterGain = synthCtx.createGain();
            const vol = (parseInt(volumeSlider?.value || '65', 10) / 100) * 0.18;
            synthMasterGain.gain.setValueAtTime(vol, synthCtx.currentTime);
            if (analyser) {
                synthMasterGain.connect(analyser);
                analyser.connect(synthCtx.destination);
            } else {
                synthMasterGain.connect(synthCtx.destination);
            }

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
        ensureAudioGraph();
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
            syncButtonIcon(minimizeBtn, !isMinimized);
            minimizeBtn.title = isMinimized ? 'Maximize Lofi Radio' : 'Minimize Lofi Radio';
        }
        if (isPlaying && !isMotionPaused() && !document.hidden) startSpectrumAnimation();
        else stopSpectrumAnimation();
        requestAnimationFrame(() => window.__dayNightLayoutGuard?.autoRemediate());
    }

    minimizeBtn?.addEventListener('click', toggleMinimize);
    toggleBtn.addEventListener('click', () => (isPlaying ? pause() : play()));
    miniPlayBtn?.addEventListener('click', () => (isPlaying ? pause() : play()));
    prevBtn?.addEventListener('click', prevTrack);
    nextBtn?.addEventListener('click', nextTrack);

    muteBtn?.addEventListener('click', () => {
        if (!volumeSlider) return;
        const cur = parseInt(volumeSlider.value, 10) || 0;
        const nextVol = cur > 0 ? 0 : (lastNonZeroVol > 0 ? lastNonZeroVol : 65);
        volumeSlider.value = String(nextVol);
        applyVolume(nextVol);
        savePrefs();
    });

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
        else if (isPlaying && !isMotionPaused()) startSpectrumAnimation();
    });

    window.addEventListener('motionStateChanged', (e) => {
        if (e.detail?.paused) stopSpectrumAnimation();
        else if (isPlaying) startSpectrumAnimation();
    });

    loadPrefs();
    updateTrackInfo();
    syncButtonIcon(minimizeBtn, true);
    syncButtonIcon(miniPlayBtn, true);
    audio.src = channelSelect.value;
    applyVolume(parseInt(volumeSlider?.value || '65', 10));
    stopSpectrumAnimation();
})();
