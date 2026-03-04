/**
 * laps.js — Lap management, rendering, and analytics
 */

import { formatTime } from './utils.js';

const Laps = (() => {
    let _laps = [];          // Array of { id, label, lapMs, totalMs, timestamp }
    let _currentLapStart = 0; // ms when current lap started
    let _onChange = null;

    function setOnChange(fn) { _onChange = fn; }

    function reset() {
        _laps = [];
        _currentLapStart = 0;
        _render();
    }

    function record(totalMs) {
        const lapMs = totalMs - _currentLapStart;
        _currentLapStart = totalMs;
        const lap = {
            id: _laps.length + 1,
            label: `Lap ${_laps.length + 1}`,
            lapMs,
            totalMs,
            timestamp: new Date().toLocaleTimeString()
        };
        _laps.push(lap);
        _render();
        if (_onChange) _onChange([..._laps]);
        return lap;
    }

    function getLaps() { return [..._laps]; }
    function getCount() { return _laps.length; }

    function getStats() {
        if (_laps.length === 0) return null;
        const times = _laps.map(l => l.lapMs);
        const fastest = Math.min(...times);
        const slowest = Math.max(...times);
        const avg = times.reduce((a, b) => a + b, 0) / times.length;
        const total = _laps[_laps.length - 1].totalMs;
        const fastestIdx = times.indexOf(fastest);
        const slowestIdx = times.indexOf(slowest);
        return { fastest, slowest, avg, total, fastestIdx, slowestIdx, count: _laps.length };
    }

    function updateLabel(id, label) {
        const lap = _laps.find(l => l.id === id);
        if (lap) lap.label = label;
    }

    function _render() {
        const list = document.getElementById('lapList');
        const emptyEl = document.getElementById('lapsEmpty');
        const countBadge = document.getElementById('lapsCountBadge');

        if (!list) return;

        if (_laps.length === 0) {
            list.innerHTML = '';
            if (emptyEl) emptyEl.style.display = 'flex';
            if (countBadge) countBadge.textContent = '0';
            _updateSummary(null);
            return;
        }

        if (emptyEl) emptyEl.style.display = 'none';
        if (countBadge) countBadge.textContent = _laps.length;

        const stats = getStats();
        _updateSummary(stats);

        // Rebuild entire list (for simplicity + label preservation via updateLabel)
        list.innerHTML = '';
        // Render newest on top
        const reverseIdx = [..._laps.keys()].reverse();
        reverseIdx.forEach(i => {
            const lap = _laps[i];
            const prev = i > 0 ? _laps[i - 1] : null;
            const diff = prev ? lap.lapMs - prev.lapMs : null;

            const isFastest = i === stats.fastestIdx && _laps.length > 1;
            const isSlowest = i === stats.slowestIdx && _laps.length > 1;

            const diffHtml = diff !== null
                ? `<span class="lap-time-diff ${diff < 0 ? 'faster' : diff > 0 ? 'slower' : 'same'}">
             ${diff < 0 ? '▲' : diff > 0 ? '▼' : '='} ${formatTime(Math.abs(diff))}
           </span>`
                : `<span class="lap-time-diff same">—</span>`;

            const badgeHtml = isFastest
                ? `<span class="lap-badge badge-fastest">Best</span>`
                : isSlowest
                    ? `<span class="lap-badge badge-slowest">Slow</span>`
                    : '';

            const card = document.createElement('li');
            card.className = `lap-card anim-lapSlideIn ${isFastest ? 'lap-fastest' : isSlowest ? 'lap-slowest' : 'lap-normal'}`;
            card.style.animationDelay = '0ms';
            card.dataset.lapId = lap.id;

            card.innerHTML = `
        ${badgeHtml}
        <span class="lap-num">#${lap.id}</span>
        <input
          class="lap-label-editable"
          type="text"
          value="${_escHtml(lap.label)}"
          data-lap-id="${lap.id}"
          aria-label="Lap ${lap.id} label"
          maxlength="30"
        />
        <div class="lap-times">
          <span class="lap-time-main">${formatTime(lap.lapMs)}</span>
          ${diffHtml}
        </div>
      `;

            // Bind label edit
            const input = card.querySelector('.lap-label-editable');
            input.addEventListener('blur', e => updateLabel(lap.id, e.target.value));
            input.addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });

            list.appendChild(card);
        });
    }

    function _updateSummary(stats) {
        const avgEl = document.getElementById('statAvg');
        const bestEl = document.getElementById('statBest');
        const wrstEl = document.getElementById('statWorst');

        if (!stats) {
            if (avgEl) avgEl.textContent = '--:--';
            if (bestEl) bestEl.textContent = '--:--';
            if (wrstEl) wrstEl.textContent = '--:--';
            return;
        }
        if (avgEl) avgEl.textContent = formatTime(stats.avg);
        if (bestEl) bestEl.textContent = formatTime(stats.fastest);
        if (wrstEl) wrstEl.textContent = formatTime(stats.slowest);
    }

    function _escHtml(str) {
        return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    return { record, reset, getLaps, getCount, getStats, updateLabel, setOnChange };
})();

export default Laps;
