/**
 * particles.js — Canvas particle system
 * Subtle floating orbs matching current theme accent color.
 */

const Particles = (() => {
    let _canvas = null;
    let _ctx = null;
    let _particles = [];
    let _rafId = null;
    let _W = 0, _H = 0;
    const COUNT = 55;

    function _randomBetween(a, b) { return a + Math.random() * (b - a); }

    function _createParticle() {
        return {
            x: Math.random() * _W,
            y: Math.random() * _H,
            r: _randomBetween(1.2, 3.5),
            vx: _randomBetween(-0.18, 0.18),
            vy: _randomBetween(-0.25, -0.06),
            alpha: _randomBetween(0.08, 0.45),
            pulse: Math.random() * Math.PI * 2,
            pulseSpeed: _randomBetween(0.008, 0.022),
        };
    }

    function _getAccentColor() {
        const theme = document.documentElement.dataset.theme || 'dark';
        if (theme === 'neon') return [0, 200, 255];
        if (theme === 'light') return [91, 84, 232];
        return [108, 99, 255];
    }

    function _loop() {
        if (!_ctx) return;
        _ctx.clearRect(0, 0, _W, _H);

        const [r, g, b] = _getAccentColor();

        _particles.forEach(p => {
            p.pulse += p.pulseSpeed;
            const alpha = p.alpha * (0.7 + 0.3 * Math.sin(p.pulse));

            // Glow
            const grad = _ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3);
            grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`);
            grad.addColorStop(1, `rgba(${r},${g},${b},0)`);

            _ctx.beginPath();
            _ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2);
            _ctx.fillStyle = grad;
            _ctx.fill();

            // Core dot
            _ctx.beginPath();
            _ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            _ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(alpha * 1.8, 0.9)})`;
            _ctx.fill();

            // Move
            p.x += p.vx;
            p.y += p.vy;

            // Wrap
            if (p.y < -10) p.y = _H + 10;
            if (p.x < -10) p.x = _W + 10;
            if (p.x > _W + 10) p.x = -10;
        });

        _rafId = requestAnimationFrame(_loop);
    }

    function init(canvasEl) {
        // Respect reduced motion preference
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        _canvas = canvasEl;
        _ctx = _canvas.getContext('2d');

        function resize() {
            _W = _canvas.width = window.innerWidth;
            _H = _canvas.height = window.innerHeight;
        }
        resize();
        window.addEventListener('resize', resize);

        _particles = Array.from({ length: COUNT }, _createParticle);
        _loop();
    }

    function destroy() {
        cancelAnimationFrame(_rafId);
        if (_ctx) _ctx.clearRect(0, 0, _W, _H);
    }

    return { init, destroy };
})();

export default Particles;
