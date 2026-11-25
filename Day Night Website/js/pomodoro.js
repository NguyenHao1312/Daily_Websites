/* =================================================
   Pomodoro Timer — Persistent State & Shared AudioContext
   ================================================= */
(() => {
    'use strict';

    const STORAGE_KEY = 'daynight_pomodoro_v2';
    const widget = document.getElementById('pomodoroWidget');
    const display = document.getElementById('pomoDisplay');
    const subtitle = document.getElementById('pomoSubtitle');
    const playBtn = document.getElementById('pomoPlay');
    const pauseBtn = document.getElementById('pomoPause');
    const resetBtn = document.getElementById('pomoReset');
    const skipBtn = document.getElementById('pomoSkip');
    const minimizeBtn = document.getElementById('pomoMinimize');
    const miniTime = document.getElementById('pomoMiniTime');
    const miniPlay = document.getElementById('pomoMiniPlay');
    const modeBtns = document.querySelectorAll('.pomo-mode-btn');
    const workMinVal = document.getElementById('pomoWorkMinVal');
    const workSecVal = document.getElementById('pomoWorkSecVal');

    if (!display) return;

    let workMin = 25, workSec = 0;
    let breakMin = 5, breakSec = 0;
    let mode = 'work';
    let running = false;
    let timerId = null;
    let chimeCtx = null;

    function loadPrefs() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const d = JSON.parse(raw);
            if (Number.isInteger(d.workMin) && d.workMin >= 1 && d.workMin <= 120) workMin = d.workMin;
            if (Number.isInteger(d.workSec) && d.workSec >= 0 && d.workSec < 60) workSec = d.workSec;
            if (Number.isInteger(d.breakMin) && d.breakMin >= 1 && d.breakMin <= 60) breakMin = d.breakMin;
            if (Number.isInteger(d.breakSec) && d.breakSec >= 0 && d.breakSec < 60) breakSec = d.breakSec;
            if (d.mode === 'work' || d.mode === 'break') mode = d.mode;
        } catch {}
    }

    function savePrefs() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ workMin, workSec, breakMin, breakSec, mode }));
        } catch {}
    }

    function getTargetDuration(m) {
        return m === 'work' ? (workMin * 60 + workSec) : (breakMin * 60 + breakSec);
    }

    loadPrefs();
    let timeLeft = getTargetDuration(mode);

    function formatTime(sec) {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function playChime() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            if (!chimeCtx) chimeCtx = new AudioCtx();
            if (chimeCtx.state === 'suspended') chimeCtx.resume();
            const osc = chimeCtx.createOscillator();
            const gain = chimeCtx.createGain();
            osc.connect(gain);
            gain.connect(chimeCtx.destination);
            osc.frequency.setValueAtTime(587.33, chimeCtx.currentTime);
            gain.gain.setValueAtTime(0.15, chimeCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, chimeCtx.currentTime + 1.1);
            osc.start();
            osc.stop(chimeCtx.currentTime + 1.1);
        } catch {}
    }

    function updateDisplay() {
        const formatted = formatTime(timeLeft);
        display.textContent = formatted;
        if (miniTime) miniTime.textContent = formatted;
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
    }

    function tick() {
        if (timeLeft <= 0) {
            stop();
            switchMode(mode === 'work' ? 'break' : 'work');
            playChime();
            return;
        }
        timeLeft--;
        updateDisplay();
    }

    function start() {
        if (running) return;
        running = true;
        timerId = setInterval(tick, 1000);
        if (playBtn) playBtn.style.display = 'none';
        if (pauseBtn) pauseBtn.style.display = 'inline-flex';
        if (miniPlay) miniPlay.textContent = '❚❚';
    }

    function stop() {
        running = false;
        if (timerId) { clearInterval(timerId); timerId = null; }
        if (playBtn) playBtn.style.display = 'inline-flex';
        if (pauseBtn) pauseBtn.style.display = 'none';
        if (miniPlay) miniPlay.textContent = '▶';
    }

    function reset() {
        stop();
        timeLeft = getTargetDuration(mode);
        updateDisplay();
    }

    function switchMode(newMode) {
        mode = newMode;
        timeLeft = getTargetDuration(mode);
        modeBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
        savePrefs();
        updateDisplay();
        updateStepperDisplay();
    }

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.dataset.mode !== mode) {
                stop();
                switchMode(btn.dataset.mode);
            }
        });
    });

    document.querySelectorAll('.pomo-step-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.target;
            const dir = parseInt(btn.dataset.dir, 10);
            if (mode === 'work') {
                if (target === 'min') workMin = Math.max(1, Math.min(120, workMin + dir));
                else workSec = (workSec + dir * 15 + 60) % 60;
            } else {
                if (target === 'min') breakMin = Math.max(1, Math.min(60, breakMin + dir));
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
    skipBtn?.addEventListener('click', () => {
        stop();
        switchMode(mode === 'work' ? 'break' : 'work');
    });

    miniPlay?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (running) stop(); else start();
    });

    minimizeBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!widget) return;
        const isMin = widget.classList.toggle('minimized');
        minimizeBtn.textContent = isMin ? '+' : '−';
        minimizeBtn.title = isMin ? 'Maximize Pomodoro' : 'Minimize Pomodoro';
    });

    modeBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
    updateDisplay();
    updateStepperDisplay();

    window.addEventListener('appLanguageChanged', updateDisplay);
})();
