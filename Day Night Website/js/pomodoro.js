/* =================================================
   Pomodoro Timer — Default 05:00, Free Digits, 00 Silent, Completion Chime
   ================================================= */
(() => {
    'use strict';

    const STORAGE_KEY = 'daynight_pomodoro_v3';
    const DEFAULT_MIN = 5;
    const DEFAULT_SEC = 0;

    const widget = document.getElementById('pomodoroWidget');
    const display = document.getElementById('pomoDisplay');
    const minInput = document.getElementById('pomoMinInput');
    const secInput = document.getElementById('pomoSecInput');
    const subtitle = document.getElementById('pomoSubtitle');
    const playBtn = document.getElementById('pomoPlay');
    const pauseBtn = document.getElementById('pomoPause');
    const resetBtn = document.getElementById('pomoReset');
    const zeroBtn = document.getElementById('pomoSkip');
    const minimizeBtn = document.getElementById('pomoMinimize');
    const miniTime = document.getElementById('pomoMiniTime');
    const miniPlay = document.getElementById('pomoMiniPlay');
    const modeBtns = document.querySelectorAll('.pomo-mode-btn');
    const presetBtns = document.querySelectorAll('.pomo-preset-btn');
    const workMinVal = document.getElementById('pomoWorkMinVal');
    const workSecVal = document.getElementById('pomoWorkSecVal');
    const sessionBadge = document.getElementById('pomoSessionBadge');
    const progressFill = document.getElementById('pomoProgressFill');

    if (!display) return;

    let workMin = DEFAULT_MIN, workSec = DEFAULT_SEC;
    let breakMin = DEFAULT_MIN, breakSec = DEFAULT_SEC;
    let mode = 'work';
    let running = false;
    let timerId = null;
    let chimeCtx = null;
    let sessionsCompleted = 0;

    window.__pomoChimeCount = window.__pomoChimeCount || 0;

    function getTodayDateKey() {
        return new Date().toISOString().slice(0, 10);
    }

    function loadPrefs() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const d = JSON.parse(raw);
            if (Number.isInteger(d.workMin) && d.workMin >= 0 && d.workMin <= 99) workMin = d.workMin;
            if (Number.isInteger(d.workSec) && d.workSec >= 0 && d.workSec < 60) workSec = d.workSec;
            if (Number.isInteger(d.breakMin) && d.breakMin >= 0 && d.breakMin <= 99) breakMin = d.breakMin;
            if (Number.isInteger(d.breakSec) && d.breakSec >= 0 && d.breakSec < 60) breakSec = d.breakSec;
            if (d.mode === 'work' || d.mode === 'break') mode = d.mode;
            if (d.sessionsDate === getTodayDateKey() && Number.isInteger(d.sessionsCompleted) && d.sessionsCompleted >= 0) {
                sessionsCompleted = d.sessionsCompleted;
            }
        } catch {}
    }

    function savePrefs() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                workMin,
                workSec,
                breakMin,
                breakSec,
                mode,
                sessionsCompleted,
                sessionsDate: getTodayDateKey()
            }));
        } catch {}
    }

    function getTargetDuration(m) {
        return m === 'work' ? (workMin * 60 + workSec) : (breakMin * 60 + breakSec);
    }

    loadPrefs();
    let timeLeft = getTargetDuration(mode);

    function formatTime(sec) {
        const clamped = Math.max(0, sec);
        const m = Math.floor(clamped / 60);
        const s = clamped % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function playCompletionChime() {
        window.__pomoChimeCount = (window.__pomoChimeCount || 0) + 1;
        window.dispatchEvent(new CustomEvent('pomoCompleted', { detail: { mode, count: window.__pomoChimeCount } }));
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            if (!chimeCtx) chimeCtx = new AudioCtx();
            if (chimeCtx.state === 'suspended') chimeCtx.resume();
            const notes = [587.33, 783.99, 1046.5];
            const now = chimeCtx.currentTime;
            notes.forEach((freq, idx) => {
                const osc = chimeCtx.createOscillator();
                const gain = chimeCtx.createGain();
                osc.type = 'sine';
                osc.connect(gain);
                gain.connect(chimeCtx.destination);
                const t0 = now + idx * 0.14;
                osc.frequency.setValueAtTime(freq, t0);
                gain.gain.setValueAtTime(0.001, t0);
                gain.gain.exponentialRampToValueAtTime(0.14, t0 + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);
                osc.start(t0);
                osc.stop(t0 + 0.68);
            });
        } catch {}
    }

    function syncButtonIcon(btn, activeFirst) {
        if (!btn) return;
        const first = btn.querySelector('.icon-play, .icon-min');
        const second = btn.querySelector('.icon-pause, .icon-max');
        if (first) first.style.display = activeFirst ? 'block' : 'none';
        if (second) second.style.display = activeFirst ? 'none' : 'block';
    }

    function updateDisplay() {
        const clamped = Math.max(0, timeLeft);
        const mmStr = String(Math.floor(clamped / 60)).padStart(2, '0');
        const ssStr = String(clamped % 60).padStart(2, '0');
        const formatted = `${mmStr}:${ssStr}`;

        display.setAttribute('data-time', formatted);
        if (minInput && document.activeElement !== minInput) minInput.value = mmStr;
        if (secInput && document.activeElement !== secInput) secInput.value = ssStr;
        if (miniTime) miniTime.textContent = formatted;
        if (sessionBadge) sessionBadge.textContent = String(sessionsCompleted).padStart(2, '0');
        if (progressFill) {
            const target = getTargetDuration(mode);
            const ratio = target > 0 ? Math.max(0, Math.min(1, 1 - clamped / target)) : 0;
            progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
        }

        const lang = window.appLanguage || 'en';
        const labels = {
            en: { work: 'TIME TO FOCUS', break: 'TIME FOR A BREAK', start: 'Start', pause: 'Pause' },
            vi: { work: 'THỜI GIAN TẬP TRUNG', break: 'THỜI GIAN NGHỈ NGƠI', start: 'Bắt đầu', pause: 'Tạm dừng' },
            th: { work: 'ถึงเวลาโฟกัส', break: 'ถึงเวลาพักสายตา', start: 'เริ่ม', pause: 'หยุด' }
        };
        const dict = labels[lang] || labels.en;
        if (playBtn) playBtn.textContent = dict.start;
        if (pauseBtn) pauseBtn.textContent = dict.pause;
        if (mode === 'work') {
            display.style.textShadow = '0 0 18px rgba(56, 189, 248, 0.42)';
            if (subtitle) subtitle.textContent = dict.work;
        } else {
            display.style.textShadow = '0 0 18px rgba(74, 222, 128, 0.42)';
            if (subtitle) subtitle.textContent = dict.break;
        }
    }

    function updateStepperDisplay() {
        const m = mode === 'work' ? workMin : breakMin;
        const s = mode === 'work' ? workSec : breakSec;
        if (workMinVal) workMinVal.textContent = `${String(m).padStart(2, '0')} m`;
        if (workSecVal) workSecVal.textContent = `${String(s).padStart(2, '0')} s`;
        presetBtns.forEach((btn) => {
            const targetMins = parseInt(btn.dataset.mins, 10);
            btn.classList.toggle('active', m === targetMins && s === 0);
        });
    }

    function setDuration(mVal, sVal) {
        const clampedM = Math.max(0, Math.min(99, mVal));
        const clampedS = Math.max(0, Math.min(59, sVal));
        if (mode === 'work') {
            workMin = clampedM;
            workSec = clampedS;
        } else {
            breakMin = clampedM;
            breakSec = clampedS;
        }
        if (!running) {
            timeLeft = getTargetDuration(mode);
        }
        widget?.classList.remove('pomo-finished');
        updateDisplay();
        updateStepperDisplay();
        savePrefs();
    }

    function tick() {
        if (timeLeft <= 0) {
            stop();
            return;
        }
        timeLeft--;
        updateDisplay();
        if (timeLeft === 0) {
            stop();
            widget?.classList.add('pomo-finished');
            if (mode === 'work') {
                sessionsCompleted += 1;
                savePrefs();
                updateDisplay();
            }
            playCompletionChime();
            const lang = window.appLanguage || 'en';
            const msg = lang === 'vi'
                ? 'Hoàn thành phiên Pomodoro!'
                : (lang === 'th' ? 'เสร็จสิ้นรอบโฟกัสแล้ว!' : 'Pomodoro session complete!');
            window.showHudToast?.(msg);
        }
    }

    function start() {
        if (running) return;
        if (timeLeft <= 0) {
            timeLeft = getTargetDuration(mode);
            if (timeLeft <= 0) {
                timeLeft = DEFAULT_MIN * 60;
            }
            updateDisplay();
        }
        widget?.classList.remove('pomo-finished');
        running = true;
        timerId = setInterval(tick, 1000);
        if (playBtn) playBtn.style.display = 'none';
        if (pauseBtn) pauseBtn.style.display = 'inline-flex';
        syncButtonIcon(miniPlay, false);
    }

    function stop() {
        running = false;
        if (timerId) { clearInterval(timerId); timerId = null; }
        if (playBtn) playBtn.style.display = 'inline-flex';
        if (pauseBtn) pauseBtn.style.display = 'none';
        syncButtonIcon(miniPlay, true);
    }

    function reset() {
        stop();
        if (mode === 'work') {
            workMin = DEFAULT_MIN;
            workSec = DEFAULT_SEC;
        } else {
            breakMin = DEFAULT_MIN;
            breakSec = DEFAULT_SEC;
        }
        timeLeft = DEFAULT_MIN * 60 + DEFAULT_SEC;
        widget?.classList.remove('pomo-finished');
        savePrefs();
        updateDisplay();
        updateStepperDisplay();
    }

    function zeroTimer() {
        stop();
        timeLeft = 0;
        widget?.classList.remove('pomo-finished');
        updateDisplay();
    }

    function switchMode(newMode) {
        mode = newMode;
        timeLeft = getTargetDuration(mode);
        widget?.classList.remove('pomo-finished');
        modeBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
        savePrefs();
        updateDisplay();
        updateStepperDisplay();
    }

    function commitManualDigits() {
        const parsedM = parseInt((minInput?.value || '').replace(/\D+/g, ''), 10);
        const parsedS = parseInt((secInput?.value || '').replace(/\D+/g, ''), 10);
        const nextM = Number.isFinite(parsedM) ? Math.max(0, Math.min(99, parsedM)) : (mode === 'work' ? workMin : breakMin);
        const nextS = Number.isFinite(parsedS) ? Math.max(0, Math.min(59, parsedS)) : (mode === 'work' ? workSec : breakSec);
        if (running) stop();
        setDuration(nextM, nextS);
        if (minInput) minInput.value = String(nextM).padStart(2, '0');
        if (secInput) secInput.value = String(nextS).padStart(2, '0');
    }

    [minInput, secInput].forEach((inp) => {
        if (!inp) return;
        inp.addEventListener('pointerdown', (e) => e.stopPropagation());
        inp.addEventListener('input', () => {
            inp.value = inp.value.replace(/\D+/g, '').slice(0, 2);
            const mVal = parseInt(minInput?.value || '0', 10) || 0;
            const sVal = parseInt(secInput?.value || '0', 10) || 0;
            const clampedM = Math.max(0, Math.min(99, mVal));
            const clampedS = Math.max(0, Math.min(59, sVal));
            if (mode === 'work') { workMin = clampedM; workSec = clampedS; }
            else { breakMin = clampedM; breakSec = clampedS; }
            if (!running) timeLeft = clampedM * 60 + clampedS;
            if (miniTime) miniTime.textContent = formatTime(timeLeft);
            display.setAttribute('data-time', formatTime(timeLeft));
            updateStepperDisplay();
            savePrefs();
        });
        inp.addEventListener('change', commitManualDigits);
        inp.addEventListener('blur', commitManualDigits);
        inp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                commitManualDigits();
                inp.blur();
            }
        });
    });

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.dataset.mode !== mode) {
                stop();
                switchMode(btn.dataset.mode);
            }
        });
    });

    presetBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            const mins = parseInt(btn.dataset.mins, 10);
            if (!Number.isFinite(mins)) return;
            if (running) stop();
            setDuration(mins, 0);
        });
    });

    document.querySelectorAll('.pomo-step-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.target;
            const dir = parseInt(btn.dataset.dir, 10);
            if (mode === 'work') {
                if (target === 'min') workMin = Math.max(0, Math.min(99, workMin + dir));
                else workSec = (workSec + dir * 15 + 60) % 60;
            } else {
                if (target === 'min') breakMin = Math.max(0, Math.min(99, breakMin + dir));
                else breakSec = (breakSec + dir * 15 + 60) % 60;
            }
            if (!running) {
                timeLeft = getTargetDuration(mode);
                updateDisplay();
            }
            updateStepperDisplay();
            savePrefs();
        });
    });

    playBtn?.addEventListener('click', start);
    pauseBtn?.addEventListener('click', stop);
    resetBtn?.addEventListener('click', reset);
    zeroBtn?.addEventListener('click', zeroTimer);

    miniPlay?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (running) stop(); else start();
    });

    minimizeBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!widget) return;
        const isMin = widget.classList.toggle('minimized');
        syncButtonIcon(minimizeBtn, !isMin);
        minimizeBtn.title = isMin ? 'Maximize Pomodoro' : 'Minimize Pomodoro';
        requestAnimationFrame(() => window.__dayNightLayoutGuard?.autoRemediate());
    });

    modeBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
    syncButtonIcon(minimizeBtn, true);
    syncButtonIcon(miniPlay, true);
    updateDisplay();
    updateStepperDisplay();

    window.addEventListener('appLanguageChanged', updateDisplay);
})();
