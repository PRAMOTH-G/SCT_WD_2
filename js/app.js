/**
 * app.js — Main orchestrator
 * Wires all modules together, manages DOM, and handles events.
 */

import Stopwatch from './stopwatch.js';
import Laps from './laps.js';
import Analytics from './analytics.js';
import Themes from './themes.js';
import Sound from './sound.js';
import Voice from './voice.js';
import Particles from './particles.js';
import Storage from './storage.js';
import Export from './export.js';
import { formatTime, getAIFeedback, getPaceHue } from './utils.js';

/* ============================================================
   DOM References
   ============================================================ */
const $ = id => document.getElementById(id);

const timerMain = $('timerMain');
const timerMs = $('timerMs');
const timerState = $('timerStateLabel');
const startBtn = $('startBtn');
const lapBtn = $('lapBtn');
const resetBtn = $('resetBtn');
const feedbackText = $('feedbackText');
const feedbackIcon = $('feedbackIcon');
const exportBtn = $('exportBtn');
const themeBtn = $('themeBtn');
const soundBtn = $('soundBtn');
const voiceBtn = $('voiceBtn');
const shortcutsBtn = $('shortcutsBtn');
const historyBtn = $('historyBtn');
const historyList = $('historyList');
const historyDrawer = $('historyDrawer');
const closeHistory = $('closeHistoryBtn');
const shortcutModal = $('shortcutsModal');
const closeShortcut = $('closeShortcutsBtn');
const dialProgress = $('dialProgress');
const dialSvg = $('dialSvg');
const loadingScreen = $('loadingScreen');
const toastContainer = $('toastContainer');
const clearLapsBtn = $('clearLapsBtn');
const analyticsSec = $('analyticsSection');
const analyticsToggle = $('analyticsToggle');

/* ============================================================
   Dial SVG Setup
   ============================================================ */
const DIAL_R = 110; // radius of progress ring
const DIAL_CIRC = 2 * Math.PI * DIAL_R; // circumference

function initDialGradients() {
    // Gradients are defined inline in SVG in HTML; nothing to do here
}

let _dialAngle = 0;

/**
 * Update the circular dial progress.
 * One full rotation = 60 seconds.
 */
function updateDial(ms) {
    const seconds = (ms / 1000) % 60;
    const fraction = seconds / 60;
    const offset = DIAL_CIRC * (1 - fraction);
    if (dialProgress) {
        dialProgress.style.strokeDasharray = DIAL_CIRC;
        dialProgress.style.strokeDashoffset = offset;
    }
}

/* ============================================================
   Timer Display Updater
   ============================================================ */
let _lastPaceHue = null;

function onTick(ms) {
    // Format: MM:SS.mmm
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const msc = Math.floor(ms % 1000);

    const pad2 = n => String(n).padStart(2, '0');
    const pad3 = n => String(n).padStart(3, '0');

    if (timerMain) {
        timerMain.textContent = h > 0
            ? `${pad2(h)}:${pad2(m)}:${pad2(s)}`
            : `${pad2(m)}:${pad2(s)}`;
    }
    if (timerMs) timerMs.textContent = `.${pad3(msc)}`;

    updateDial(ms);

    // Colour shift based on pace (every 200ms approx)
    if (_colorUpdateFlag) {
        _colorUpdateFlag = false;
        const stats = Laps.getStats();
        const currentLapMs = ms - (_lapStartMs || 0);
        const hue = getPaceHue(stats, currentLapMs);
        if (hue !== null && hue !== _lastPaceHue) {
            _lastPaceHue = hue;
            if (timerMain) timerMain.style.color = `hsl(${hue}, 85%, 65%)`;
            if (timerMs) timerMs.style.color = `hsl(${hue}, 85%, 55%)`;
        }
    }
}

let _colorUpdateFlag = false;
let _colorUpdateInterval = null;
let _lapStartMs = 0;

function startColorTimer() {
    _colorUpdateInterval = setInterval(() => { _colorUpdateFlag = true; }, 250);
}
function stopColorTimer() {
    clearInterval(_colorUpdateInterval);
    _colorUpdateFlag = false;
}

/* ============================================================
   State Management
   ============================================================ */
function onStateChange(state) {
    if (timerState) timerState.textContent = state.toUpperCase();

    if (state === 'running') {
        if (startBtn) {
            startBtn.innerHTML = `<span>⏸</span><span>Pause</span><span class="btn-key">SPC</span>`;
            startBtn.className = 'btn btn-danger';
        }
        if (lapBtn) lapBtn.disabled = false;
        if (resetBtn) resetBtn.disabled = false;
        dialSvg && dialSvg.classList.add('running');
        startColorTimer();
    } else if (state === 'paused') {
        if (startBtn) {
            startBtn.innerHTML = `<span>▶</span><span>Resume</span><span class="btn-key">SPC</span>`;
            startBtn.className = 'btn btn-primary';
        }
        dialSvg && dialSvg.classList.remove('running');
        stopColorTimer();
    } else { // idle
        if (startBtn) {
            startBtn.innerHTML = `<span>▶</span><span>Start</span><span class="btn-key">SPC</span>`;
            startBtn.className = 'btn btn-primary';
        }
        if (lapBtn) lapBtn.disabled = true;
        if (resetBtn) resetBtn.disabled = true;
        if (timerMain) { timerMain.textContent = '00:00'; timerMain.style.color = ''; }
        if (timerMs) { timerMs.textContent = '.000'; timerMs.style.color = ''; }
        if (timerState) timerState.textContent = 'READY';
        updateDial(0);
        dialSvg && dialSvg.classList.remove('running');
        _lastPaceHue = null;
        _lapStartMs = 0;
        stopColorTimer();
    }
}

/* ============================================================
   Control Handlers
   ============================================================ */
function handleStart() {
    const state = Stopwatch.getState();
    if (state === 'idle' || state === 'paused') {
        Stopwatch.start();
        Sound.playStart();
        showToast('⏱ Timer started');
    } else if (state === 'running') {
        Stopwatch.pause();
        Sound.playPause();
        showToast('⏸ Paused');
    }
}

function handleLap() {
    if (Stopwatch.getState() !== 'running') return;
    const ms = Stopwatch.getLapSnapshot();
    _lapStartMs = ms - (ms - _lapStartMs); // saved for pace calc
    const lap = Laps.record(ms);
    _lapStartMs = ms;
    Sound.playLap();

    // Update analytics
    const stats = Laps.getStats();
    Analytics.update(stats, Laps.getLaps());

    // AI Feedback
    updateFeedback(stats, 0);

    showToast(`🏁 Lap ${lap.id} — ${formatTime(lap.lapMs)}`);
}

function handleReset() {
    if (Stopwatch.getState() === 'idle') return;

    // Save session before reset
    const laps = Laps.getLaps();
    if (laps.length > 0) {
        Storage.saveSession(laps, Stopwatch.getElapsedMs());
        refreshHistory();
    }

    Stopwatch.reset();
    Laps.reset();
    Analytics.update(null, []);
    updateFeedback(null, 0);
    Sound.playReset();
    showToast('🔄 Reset');
}

function updateFeedback(stats, currentLapMs) {
    const { icon, text } = getAIFeedback(stats, currentLapMs);
    if (feedbackIcon) feedbackIcon.textContent = icon;
    if (feedbackText) {
        feedbackText.textContent = text;
        feedbackText.classList.remove('anim-feedbackIn');
        void feedbackText.offsetWidth; // reflow
        feedbackText.classList.add('anim-feedbackIn');
    }
}

/* ============================================================
   Ripple Effect
   ============================================================ */
function addRipple(e) {
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const r = document.createElement('span');
    r.className = 'ripple';
    const size = Math.max(rect.width, rect.height);
    r.style.cssText = `
    width:${size}px; height:${size}px;
    top:${e.clientY - rect.top - size / 2}px;
    left:${e.clientX - rect.left - size / 2}px;
  `;
    btn.appendChild(r);
    r.addEventListener('animationend', () => r.remove());
}
document.querySelectorAll('.btn').forEach(b => b.addEventListener('click', addRipple));

/* ============================================================
   Keyboard Shortcuts
   ============================================================ */
document.addEventListener('keydown', e => {
    // Ignore if typing in input
    if (e.target.tagName === 'INPUT') return;

    switch (e.code) {
        case 'Space':
            e.preventDefault();
            handleStart();
            break;
        case 'KeyL':
            handleLap();
            break;
        case 'KeyR':
            handleReset();
            break;
        case 'KeyT':
            Themes.cycle();
            break;
        case 'KeyS':
            toggleSound();
            break;
        case 'KeyV':
            toggleVoice();
            break;
        case 'Escape':
            closeModals();
            break;
    }
});

/* ============================================================
   Theme
   ============================================================ */
Themes.init(() => { });
themeBtn && themeBtn.addEventListener('click', () => Themes.cycle());

/* ============================================================
   Sound
   ============================================================ */
function toggleSound() {
    const on = Sound.toggle();
    if (soundBtn) {
        soundBtn.querySelector('.icon-label').textContent = on ? '🔊' : '🔇';
        soundBtn.title = on ? 'Sound: ON' : 'Sound: OFF';
        soundBtn.classList.toggle('active', on);
    }
    showToast(on ? '🔊 Sound enabled' : '🔇 Sound disabled');
}
soundBtn && soundBtn.addEventListener('click', toggleSound);
// Default: sound on
if (soundBtn) {
    soundBtn.querySelector('.icon-label').textContent = '🔊';
    soundBtn.classList.add('active');
}

/* ============================================================
   Voice Control
   ============================================================ */
function toggleVoice() {
    if (!Voice.isSupported()) {
        showToast('🎙️ Voice control not supported in this browser');
        return;
    }
    const nowActive = Voice.toggle();
    voiceBtn && voiceBtn.classList.toggle('active', nowActive);
    voiceBtn && voiceBtn.classList.toggle('listening', nowActive);
    showToast(nowActive ? '🎙 Listening... say Start, Lap, Pause, Reset' : '🎙 Voice off');
}

Voice.init({
    start: () => { if (Stopwatch.getState() !== 'running') { Stopwatch.start(); Sound.playStart(); } },
    pause: () => { if (Stopwatch.getState() === 'running') { Stopwatch.pause(); Sound.playPause(); } },
    resume: () => { if (Stopwatch.getState() === 'paused') { Stopwatch.start(); Sound.playStart(); } },
    reset: () => handleReset(),
    lap: () => handleLap(),
}, (status, transcript) => {
    if (status === 'unrecognized')
        showToast(`🎙 Heard "${transcript}" — not recognised`);
    else if (status === 'error')
        showToast(`🎙 Voice error: ${transcript}`);
});

voiceBtn && voiceBtn.addEventListener('click', toggleVoice);

/* ============================================================
   Export CSV
   ============================================================ */
exportBtn && exportBtn.addEventListener('click', () => {
    const ok = Export.download(Laps.getLaps());
    showToast(ok ? '📥 CSV exported!' : '⚠️ No laps to export');
});

/* ============================================================
   Clear Laps
   ============================================================ */
clearLapsBtn && clearLapsBtn.addEventListener('click', () => {
    Laps.reset();
    Analytics.update(null, []);
    updateFeedback(null, 0);
    showToast('🗑 Laps cleared');
});

/* ============================================================
   Analytics Toggle
   ============================================================ */
if (analyticsToggle && analyticsSec) {
    analyticsToggle.addEventListener('click', () => {
        const hidden = analyticsSec.style.display === 'none';
        analyticsSec.style.display = hidden ? '' : 'none';
        analyticsToggle.textContent = hidden ? 'Hide' : 'Show';
        if (hidden) Analytics.update(Laps.getStats(), Laps.getLaps());
    });
}

/* ============================================================
   Shortcuts Modal
   ============================================================ */
function closeModals() {
    shortcutModal && shortcutModal.classList.remove('open');
    historyDrawer && historyDrawer.classList.remove('open');
}
shortcutsBtn && shortcutsBtn.addEventListener('click', () => shortcutModal.classList.toggle('open'));
closeShortcut && closeShortcut.addEventListener('click', closeModals);
shortcutModal && shortcutModal.addEventListener('click', e => { if (e.target === shortcutModal) closeModals(); });

/* ============================================================
   History Drawer
   ============================================================ */
function refreshHistory() {
    if (!historyList) return;
    const sessions = Storage.loadHistory();
    historyList.innerHTML = '';
    if (sessions.length === 0) {
        historyList.innerHTML = '<li style="color:var(--text-muted);font-size:.85rem;text-align:center;padding:32px 0">No saved sessions yet</li>';
        return;
    }
    sessions.forEach((s, idx) => {
        const li = document.createElement('li');
        li.className = 'history-entry';
        li.innerHTML = `
      <div class="history-entry-date">${s.date}</div>
      <div class="history-entry-time">${formatTime(s.totalMs)}</div>
      <div class="history-entry-laps">${s.laps.length} lap${s.laps.length !== 1 ? 's' : ''}</div>
    `;
        historyList.appendChild(li);
    });
}

historyBtn && historyBtn.addEventListener('click', () => {
    refreshHistory();
    historyDrawer.classList.toggle('open');
});
closeHistory && closeHistory.addEventListener('click', () => historyDrawer.classList.remove('open'));

/* ============================================================
   Stopwatch Wire-up
   ============================================================ */
Stopwatch.onTick(onTick);
Stopwatch.onState(onStateChange);

startBtn && startBtn.addEventListener('click', handleStart);
lapBtn && lapBtn.addEventListener('click', handleLap);
resetBtn && resetBtn.addEventListener('click', handleReset);

/* ============================================================
   Toast Notifications
   ============================================================ */
function showToast(msg, duration = 2400) {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.4s';
        setTimeout(() => toast.remove(), 400);
    }, duration);
}

/* ============================================================
   Particles
   ============================================================ */
const pCanvas = document.getElementById('particleCanvas');
if (pCanvas) Particles.init(pCanvas);

/* ============================================================
   Loading Screen
   ============================================================ */
function hideLoader() {
    if (!loadingScreen) return;
    loadingScreen.style.opacity = '0';
    setTimeout(() => { loadingScreen.style.display = 'none'; }, 500);
}

// Initial state
onStateChange('idle');
updateFeedback(null, 0);
initDialGradients();

window.addEventListener('load', () => {
    setTimeout(hideLoader, 800);
});
