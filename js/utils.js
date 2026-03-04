/**
 * utils.js — Shared helper utilities
 */

/**
 * Format milliseconds to HH:MM:SS.mmm  (or MM:SS.mmm for short times)
 * @param {number} ms
 * @param {boolean} full - always show HH
 */
export function formatTime(ms, full = false) {
    if (ms < 0) ms = 0;
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const msc = Math.floor(ms % 1000);

    const pad2 = n => String(n).padStart(2, '0');
    const pad3 = n => String(n).padStart(3, '0');

    if (h > 0 || full) {
        return `${pad2(h)}:${pad2(m)}:${pad2(s)}.${pad3(msc)}`;
    }
    return `${pad2(m)}:${pad2(s)}.${pad3(msc)}`;
}

/**
 * Format milliseconds to compact "MM:SS" (no ms) for displays
 */
export function formatTimeCompact(ms) {
    if (ms < 0) ms = 0;
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad2 = n => String(n).padStart(2, '0');
    if (h > 0) return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
    return `${pad2(m)}:${pad2(s)}`;
}

/**
 * Generate AI feedback string based on pace
 */
export function getAIFeedback(stats, currentLapMs) {
    if (!stats || stats.count < 2) {
        return { icon: '🏁', text: 'Ready to track your performance. Hit \'Lap\' to mark splits.' };
    }
    const { avg, fastest } = stats;
    if (currentLapMs === 0) {
        return { icon: '⚡', text: `Best lap so far: ${formatTime(fastest)}. Keep pushing!` };
    }
    const ratio = currentLapMs / avg;
    if (ratio < 0.9) return { icon: '🔥', text: 'Incredible pace! You\'re crushing it right now!' };
    if (ratio < 0.97) return { icon: '🚀', text: 'Great pace! Looking faster than your average.' };
    if (ratio < 1.03) return { icon: '💎', text: 'Rock-solid steady rhythm. Professional consistency!' };
    if (ratio < 1.1) return { icon: '💪', text: 'Slightly above average — you\'ve got more in you.' };
    if (ratio < 1.2) return { icon: '⚠️', text: 'Pace is slowing — dig deep and push through!' };
    return { icon: '🧊', text: 'Significant slow-down detected. Recover and recalibrate.' };
}

/**
 * Compute hue for smart timer color based on pace
 * Returns HSL hue: green → yellow → red (0-120 reversed)
 */
export function getPaceHue(stats, currentLapMs) {
    if (!stats || stats.count < 1 || currentLapMs === 0) return null;
    const ratio = currentLapMs / stats.avg;
    // ratio: 0.8 (fast) → 1.3 (slow)
    const clamped = Math.min(Math.max(ratio, 0.8), 1.3);
    const t = (clamped - 0.8) / 0.5; // 0..1
    return Math.round(120 - t * 120); // 120 (green) → 0 (red)
}

/**
 * Debounce helper
 */
export function debounce(fn, delay) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}
