/**
 * themes.js — Theme management (dark / light / neon)
 */

const THEMES = ['dark', 'light', 'neon'];
const STORAGE_KEY = 'sw_theme';

const Themes = (() => {
    let _current = 'dark';
    let _onChange = null;

    function init(onChangeFn) {
        _onChange = onChangeFn;
        const saved = localStorage.getItem(STORAGE_KEY);
        _apply(saved && THEMES.includes(saved) ? saved : 'dark');
    }

    function _apply(theme) {
        _current = theme;
        document.documentElement.dataset.theme = theme;
        localStorage.setItem(STORAGE_KEY, theme);

        const btn = document.getElementById('themeBtn');
        if (btn) {
            const icons = { dark: '🌙', light: '☀️', neon: '⚡' };
            btn.querySelector('.icon-label').textContent = icons[theme] || '🌙';
            btn.title = `Theme: ${theme}`;
        }
        if (_onChange) _onChange(theme);
    }

    function cycle() {
        const idx = THEMES.indexOf(_current);
        _apply(THEMES[(idx + 1) % THEMES.length]);
    }

    function set(theme) {
        if (THEMES.includes(theme)) _apply(theme);
    }

    function current() { return _current; }

    return { init, cycle, set, current };
})();

export default Themes;
