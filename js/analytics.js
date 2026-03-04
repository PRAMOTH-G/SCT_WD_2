/**
 * analytics.js — Performance chart (pure Canvas) + analytics panel
 */

import { formatTime } from './utils.js';

const Analytics = (() => {
    let _chart = null;

    function update(stats, laps) {
        _updateStats(stats, laps);
        _drawChart(laps);
    }

    function _updateStats(stats, laps) {
        const totalEl = document.getElementById('statTotal');
        const avgEl = document.getElementById('statAnalyticsAvg');
        const fastEl = document.getElementById('statAnalyticsFast');
        const countEl = document.getElementById('statAnalyticsCount');

        if (!stats) {
            if (totalEl) totalEl.textContent = '--:--';
            if (avgEl) avgEl.textContent = '--:--';
            if (fastEl) fastEl.textContent = '--:--';
            if (countEl) countEl.textContent = '0';
            return;
        }

        if (totalEl) totalEl.textContent = formatTime(stats.total);
        if (avgEl) avgEl.textContent = formatTime(stats.avg);
        if (fastEl) fastEl.textContent = formatTime(stats.fastest);
        if (countEl) countEl.textContent = String(stats.count);
    }

    function _drawChart(laps) {
        const canvas = document.getElementById('analyticsChart');
        if (!canvas || laps.length < 2) {
            if (canvas) {
                const ctx = canvas.getContext('2d');
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                // placeholder text
                ctx.save();
                const style = getComputedStyle(document.documentElement);
                ctx.fillStyle = style.getPropertyValue('--text-muted').trim() || 'rgba(200,200,200,0.3)';
                ctx.font = '13px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('Record 2+ laps to see the performance chart', canvas.width / 2, canvas.height / 2);
                ctx.restore();
            }
            return;
        }

        const ctx = canvas.getContext('2d');
        const W = canvas.width = canvas.offsetWidth || 600;
        const H = canvas.height = canvas.offsetHeight || 160;
        ctx.clearRect(0, 0, W, H);

        const times = laps.map(l => l.lapMs);
        const minT = Math.min(...times);
        const maxT = Math.max(...times);
        const range = maxT - minT || 1;

        const padL = 10, padR = 16, padT = 12, padB = 12;
        const chartW = W - padL - padR;
        const chartH = H - padT - padB;
        const stepX = chartW / (times.length - 1);

        const toX = i => padL + i * stepX;
        const toY = v => padT + chartH - ((v - minT) / range) * chartH;

        // ── CSS var colours ──
        const style = getComputedStyle(document.documentElement);
        const lineColor = style.getPropertyValue('--chart-line').trim() || '#6c63ff';
        const fillColor = style.getPropertyValue('--chart-fill').trim() || 'rgba(108,99,255,0.12)';
        const gridColor = style.getPropertyValue('--chart-grid').trim() || 'rgba(255,255,255,0.06)';
        const textColor = style.getPropertyValue('--text-muted').trim() || 'rgba(200,200,200,0.4)';

        // ── Grid lines ──
        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = padT + (chartH / 4) * i;
            ctx.beginPath();
            ctx.moveTo(padL, y);
            ctx.lineTo(padL + chartW, y);
            ctx.stroke();
        }

        // ── Gradient fill ──
        const grad = ctx.createLinearGradient(0, padT, 0, padT + chartH);
        grad.addColorStop(0, fillColor);
        grad.addColorStop(1, 'transparent');

        ctx.beginPath();
        ctx.moveTo(toX(0), toY(times[0]));
        times.forEach((t, i) => {
            if (i === 0) return;
            const x0 = toX(i - 1), y0 = toY(times[i - 1]);
            const x1 = toX(i), y1 = toY(t);
            const cx = (x0 + x1) / 2;
            ctx.bezierCurveTo(cx, y0, cx, y1, x1, y1);
        });
        ctx.lineTo(toX(times.length - 1), padT + chartH);
        ctx.lineTo(toX(0), padT + chartH);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // ── Line ──
        ctx.beginPath();
        ctx.moveTo(toX(0), toY(times[0]));
        times.forEach((t, i) => {
            if (i === 0) return;
            const x0 = toX(i - 1), y0 = toY(times[i - 1]);
            const x1 = toX(i), y1 = toY(t);
            const cx = (x0 + x1) / 2;
            ctx.bezierCurveTo(cx, y0, cx, y1, x1, y1);
        });
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // ── Points ──
        const fastestIdx = times.indexOf(minT);
        const slowestIdx = times.indexOf(maxT);
        times.forEach((t, i) => {
            const x = toX(i), y = toY(t);
            ctx.beginPath();
            ctx.arc(x, y, i === fastestIdx || i === slowestIdx ? 5 : 3, 0, Math.PI * 2);
            ctx.fillStyle = i === fastestIdx ? '#43e8d8' : i === slowestIdx ? '#ff6584' : lineColor;
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 1.5;
            ctx.fill();
            ctx.stroke();
        });

        // ── Lap index labels ──
        ctx.fillStyle = textColor;
        ctx.font = '9px Orbitron, monospace';
        ctx.textAlign = 'center';
        times.forEach((_, i) => {
            if (times.length <= 10 || i % Math.ceil(times.length / 10) === 0) {
                ctx.fillText(`L${i + 1}`, toX(i), padT + chartH + 10);
            }
        });
    }

    return { update };
})();

export default Analytics;
