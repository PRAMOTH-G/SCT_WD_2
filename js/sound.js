/**
 * sound.js — Web Audio API sound effects (no external files)
 */

const Sound = (() => {
    let _ctx = null;
    let _enabled = true;

    function _getCtx() {
        if (!_ctx) {
            try {
                _ctx = new (window.AudioContext || window.webkitAudioContext)();
            } catch (e) { }
        }
        // Resume if suspended (autoplay policy)
        if (_ctx && _ctx.state === 'suspended') _ctx.resume();
        return _ctx;
    }

    function _beep({ frequency = 880, duration = 0.12, type = 'sine', gain = 0.35, ramp = true }) {
        if (!_enabled) return;
        const ctx = _getCtx();
        if (!ctx) return;

        const osc = ctx.createOscillator();
        const gNd = ctx.createGain();

        osc.connect(gNd);
        gNd.connect(ctx.destination);

        osc.type = type;
        osc.frequency.setValueAtTime(frequency, ctx.currentTime);

        gNd.gain.setValueAtTime(gain, ctx.currentTime);
        if (ramp) gNd.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + duration);
    }

    function playStart() {
        _beep({ frequency: 660, duration: 0.15, type: 'triangle', gain: 0.4 });
        setTimeout(() => _beep({ frequency: 880, duration: 0.12, type: 'triangle', gain: 0.35 }), 120);
    }

    function playLap() {
        _beep({ frequency: 1100, duration: 0.1, type: 'sine', gain: 0.3 });
    }

    function playPause() {
        _beep({ frequency: 440, duration: 0.18, type: 'triangle', gain: 0.35 });
        setTimeout(() => _beep({ frequency: 330, duration: 0.15, type: 'triangle', gain: 0.25 }), 150);
    }

    function playReset() {
        _beep({ frequency: 300, duration: 0.3, type: 'sawtooth', gain: 0.2 });
    }

    function toggle() {
        _enabled = !_enabled;
        return _enabled;
    }

    function setEnabled(val) { _enabled = val; }
    function isEnabled() { return _enabled; }

    return { playStart, playLap, playPause, playReset, toggle, setEnabled, isEnabled };
})();

export default Sound;
