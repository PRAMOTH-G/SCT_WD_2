/**
 * voice.js — Web Speech API voice command recognition
 */

const Voice = (() => {
    let _recognition = null;
    let _active = false;
    let _commands = {};
    let _onStatus = null;

    const COMMANDS = {
        'start': ['start', 'go', 'begin', 'play'],
        'pause': ['pause', 'stop', 'halt', 'wait'],
        'resume': ['resume', 'continue', 'go'],
        'reset': ['reset', 'clear', 'restart', 'restart'],
        'lap': ['lap', 'split', 'mark'],
    };

    function isSupported() {
        return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    }

    function init(commandHandlers, onStatusChange) {
        _commands = commandHandlers;
        _onStatus = onStatusChange;

        if (!isSupported()) return;

        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        _recognition = new SR();
        _recognition.continuous = false;
        _recognition.interimResults = false;
        _recognition.lang = 'en-US';
        _recognition.maxAlternatives = 3;

        _recognition.onresult = (e) => {
            const transcripts = Array.from(e.results[0]).map(r => r.transcript.toLowerCase().trim());
            let matched = false;
            for (const [action, keywords] of Object.entries(COMMANDS)) {
                if (transcripts.some(t => keywords.some(k => t.includes(k)))) {
                    if (_commands[action]) _commands[action]();
                    matched = true;
                    break;
                }
            }
            if (!matched && _onStatus) _onStatus('unrecognized', transcripts[0]);
        };

        _recognition.onerror = (e) => {
            if (_onStatus) _onStatus('error', e.error);
            if (_active) _restartAfterDelay();
        };

        _recognition.onend = () => {
            if (_active) _restartAfterDelay();
        };
    }

    function _restartAfterDelay() {
        setTimeout(() => {
            if (_active && _recognition) {
                try { _recognition.start(); } catch (e) { }
            }
        }, 400);
    }

    function start() {
        if (!_recognition || _active) return false;
        try {
            _recognition.start();
            _active = true;
            if (_onStatus) _onStatus('listening');
            return true;
        } catch (e) {
            return false;
        }
    }

    function stop() {
        _active = false;
        if (_recognition) {
            try { _recognition.stop(); } catch (e) { }
        }
        if (_onStatus) _onStatus('idle');
    }

    function toggle() {
        if (_active) { stop(); return false; }
        else { return start(); }
    }

    function isActive() { return _active; }

    return { init, start, stop, toggle, isActive, isSupported };
})();

export default Voice;
