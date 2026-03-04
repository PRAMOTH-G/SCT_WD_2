/**
 * storage.js — localStorage persistence for session history
 */

const HISTORY_KEY = 'sw_history';
const MAX_SESSIONS = 20;

const Storage = (() => {
    function saveSession(laps, totalMs) {
        if (!laps || laps.length === 0) return;
        const sessions = _load();
        sessions.unshift({
            date: new Date().toLocaleString(),
            totalMs,
            laps: laps.map(l => ({ id: l.id, label: l.label, lapMs: l.lapMs, totalMs: l.totalMs }))
        });
        localStorage.setItem(HISTORY_KEY, JSON.stringify(sessions.slice(0, MAX_SESSIONS)));
    }

    function loadHistory() {
        return _load();
    }

    function clearHistory() {
        localStorage.removeItem(HISTORY_KEY);
    }

    function _load() {
        try {
            const raw = localStorage.getItem(HISTORY_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch (e) {
            return [];
        }
    }

    return { saveSession, loadHistory, clearHistory };
})();

export default Storage;
