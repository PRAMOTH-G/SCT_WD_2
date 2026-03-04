/**
 * stopwatch.js — Core Timer Engine
 * Uses performance.now() for millisecond-accurate timing.
 */

const Stopwatch = (() => {
  let _startTime   = 0;   // performance.now() snapshot when started / resumed
  let _accumulated = 0;   // ms accumulated from previous intervals
  let _rafId       = null;
  let _state       = 'idle'; // idle | running | paused

  // Callbacks
  let _onTick  = null;  // fn(ms)
  let _onState = null;  // fn(state)

  function _elapsed() {
    if (_state === 'running') {
      return _accumulated + (performance.now() - _startTime);
    }
    return _accumulated;
  }

  function _loop() {
    if (_state !== 'running') return;
    const ms = _elapsed();
    if (_onTick) _onTick(ms);
    _rafId = requestAnimationFrame(_loop);
  }

  function start() {
    if (_state === 'running') return;
    _startTime = performance.now();
    _state = 'running';
    if (_onState) _onState(_state);
    _loop();
  }

  function pause() {
    if (_state !== 'running') return;
    cancelAnimationFrame(_rafId);
    _accumulated += performance.now() - _startTime;
    _state = 'paused';
    if (_onState) _onState(_state);
  }

  function resume() {
    if (_state !== 'paused') return;
    start();
  }

  function reset() {
    cancelAnimationFrame(_rafId);
    _startTime   = 0;
    _accumulated = 0;
    _state = 'idle';
    if (_onTick)  _onTick(0);
    if (_onState) _onState(_state);
  }

  function getElapsedMs() {
    return _elapsed();
  }

  function getState() {
    return _state;
  }

  function getLapSnapshot() {
    return _elapsed();
  }

  function onTick(fn)  { _onTick  = fn; }
  function onState(fn) { _onState = fn; }

  return { start, pause, resume, reset, getElapsedMs, getState, getLapSnapshot, onTick, onState };
})();

export default Stopwatch;
