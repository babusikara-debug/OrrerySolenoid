/**
 * Main game loop module for OrrerySolenoid.
 * Manages a single-instance requestAnimationFrame loop with clamped delta-time,
 * visibility-safe timestamp resets, and separate update/render callbacks.
 */

import { CONFIG } from '../config.js';

export class GameLoop {
  /**
   * @param {Function} updateFn - Called as updateFn(dtSec, frameMeta)
   * @param {Function} renderFn - Called as renderFn(frameMeta)
   * @param {number} [maxDeltaSec=CONFIG.LOOP.MAX_DELTA_SEC]
   * @param {object} [scheduler] - Optional { raf, caf } overrides for testing
   */
  constructor(updateFn, renderFn, maxDeltaSec = CONFIG.LOOP.MAX_DELTA_SEC, scheduler = null) {
    if (typeof updateFn !== 'function') {
      throw new TypeError('GameLoop requires an update function.');
    }
    if (typeof renderFn !== 'function') {
      throw new TypeError('GameLoop requires a render function.');
    }

    this.updateFn = updateFn;
    this.renderFn = renderFn;
    this.maxDeltaSec = Math.max(0.001, Number(maxDeltaSec) || CONFIG.LOOP.MAX_DELTA_SEC);

    this._raf = (scheduler && scheduler.raf)
      || ((cb) => globalThis.requestAnimationFrame(cb));
    this._caf = (scheduler && scheduler.caf)
      || ((id) => globalThis.cancelAnimationFrame(id));

    this.running = false;
    this._rafId = null;
    this._lastTimestampMs = null;

    this.elapsedSec = 0;
    this.totalTimeSec = 0;
    this.frameCount = 0;
    this.lastDeltaSec = 0;
    this.lastRawDeltaSec = 0;
    this.fps = CONFIG.LOOP.TARGET_FPS;

    this._visibilityAttached = false;
    this._boundTick = (timestampMs) => this._tick(timestampMs);
    this._boundVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        this.resetTime();
      }
    };
  }

  /**
   * Starts the loop if not already running (idempotent).
   * @returns {GameLoop}
   */
  start() {
    if (this.running || this._rafId !== null) {
      return this;
    }

    this.running = true;
    this._lastTimestampMs = null;
    this._attachVisibilityListener();
    this._rafId = this._raf(this._boundTick);
    return this;
  }

  /**
   * Stops the loop and cancels any pending animation frame.
   * @returns {GameLoop}
   */
  stop() {
    if (this._rafId !== null) {
      this._caf(this._rafId);
      this._rafId = null;
    }
    this.running = false;
    this._lastTimestampMs = null;
    this._detachVisibilityListener();
    return this;
  }

  /**
   * Clears the stored frame timestamp so the next frame produces dt=0 instead of a jump.
   */
  resetTime() {
    this._lastTimestampMs = null;
  }

  /**
   * Executes one deterministic frame step for a given timestamp in milliseconds.
   * @param {number} timestampMs
   * @returns {{ dt: number, rawDt: number, elapsedSec: number, frameCount: number, fps: number }}
   */
  step(timestampMs) {
    let rawDt = 0;
    if (this._lastTimestampMs !== null) {
      rawDt = Math.max(0, (timestampMs - this._lastTimestampMs) / 1000);
    }
    this._lastTimestampMs = timestampMs;

    const dt = Math.min(rawDt, this.maxDeltaSec);
    this.lastRawDeltaSec = rawDt;
    this.lastDeltaSec = dt;
    this.elapsedSec += dt;
    this.totalTimeSec += rawDt;
    this.frameCount += 1;

    if (rawDt > 0) {
      const instantFps = Math.min(240, 1 / rawDt);
      this.fps = this.fps * 0.9 + instantFps * 0.1;
    }

    const meta = this.getStats();
    this.updateFn(dt, meta);
    this.renderFn(meta);
    return meta;
  }

  /**
   * Internal requestAnimationFrame callback.
   * @param {number} timestampMs
   */
  _tick(timestampMs) {
    this._rafId = null;
    if (!this.running) {
      return;
    }

    this.step(timestampMs);

    if (this.running && this._rafId === null) {
      this._rafId = this._raf(this._boundTick);
    }
  }

  _attachVisibilityListener() {
    if (
      !this._visibilityAttached
      && typeof document !== 'undefined'
      && typeof document.addEventListener === 'function'
    ) {
      document.addEventListener('visibilitychange', this._boundVisibilityChange);
      this._visibilityAttached = true;
    }
  }

  _detachVisibilityListener() {
    if (
      this._visibilityAttached
      && typeof document !== 'undefined'
      && typeof document.removeEventListener === 'function'
    ) {
      document.removeEventListener('visibilitychange', this._boundVisibilityChange);
      this._visibilityAttached = false;
    }
  }

  /**
   * Returns current loop timing telemetry.
   */
  getStats() {
    return {
      running: this.running,
      dt: this.lastDeltaSec,
      rawDt: this.lastRawDeltaSec,
      elapsedSec: this.elapsedSec,
      totalTimeSec: this.totalTimeSec,
      frameCount: this.frameCount,
      fps: Math.round(this.fps)
    };
  }

  /**
   * Stops the loop and releases all listeners.
   */
  destroy() {
    this.stop();
  }
}
