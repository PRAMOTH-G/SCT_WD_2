/**
 * export.js — CSV export of lap data
 */

import { formatTime } from './utils.js';

const Export = (() => {
    function toCSV(laps) {
        if (!laps || laps.length === 0) return null;

        const header = ['Lap #', 'Label', 'Lap Time', 'Cumulative Time', 'Difference (ms)', 'Recorded At'];
        const rows = laps.map((lap, i) => {
            const prev = i > 0 ? laps[i - 1] : null;
            const diff = prev ? lap.lapMs - prev.lapMs : 0;
            return [
                lap.id,
                `"${lap.label.replace(/"/g, '""')}"`,
                formatTime(lap.lapMs),
                formatTime(lap.totalMs),
                diff,
                lap.timestamp
            ].join(',');
        });

        return [header.join(','), ...rows].join('\n');
    }

    function download(laps) {
        const csv = toCSV(laps);
        if (!csv) return false;

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const ts = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
        link.href = url;
        link.download = `stopwatch-laps-${ts}.csv`;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        return true;
    }

    return { download };
})();

export default Export;
