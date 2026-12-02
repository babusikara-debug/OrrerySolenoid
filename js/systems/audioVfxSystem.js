/**
 * Visual effects and procedural Web Audio system for OrrerySolenoid.
 * Renders glowing particles, expanding pulse rings, magnetic solenoid-to-lock arcs,
 * decaying camera shake, and synthesized clockwork/crystal audio cues.
 */

import { CONFIG } from '../config.js';

const TWO_PI = Math.PI * 2;
const MAX_PARTICLES = 180;

export class AudioVfxSystem {
  /**
   * @param {object} [config=CONFIG]
   * @param {object} [audioFactory] - Optional Web Audio factory for testing
   */
  constructor(config = CONFIG, audioFactory = null) {
    this.config = config;
    this.palette = config.PALETTE;
    this.masterVolume = config.AUDIO.MASTER_VOLUME;
    this.muted = Boolean(config.AUDIO.MUTED_BY_DEFAULT);

    this._audioFactory = audioFactory;
    this._audioCtx = null;

    this.particles = [];
    this.rings = [];
    this.arcs = [];
    this.shakeIntensity = 0;
    this.shakeOffset = { x: 0, y: 0 };
    this._phase = 0;
  }

  /**
   * Ensures AudioContext is initialized/resumed safely on user interaction.
   * @returns {AudioContext | null}
   */
  unlockAudio() {
    if (this.muted) {
      return null;
    }

    if (!this._audioCtx) {
      if (typeof this._audioFactory === 'function') {
        this._audioCtx = this._audioFactory();
      } else if (typeof globalThis.AudioContext === 'function') {
        this._audioCtx = new globalThis.AudioContext();
      } else if (typeof globalThis.webkitAudioContext === 'function') {
        this._audioCtx = new globalThis.webkitAudioContext();
      }
    }

    if (this._audioCtx && this._audioCtx.state === 'suspended' && typeof this._audioCtx.resume === 'function') {
      try {
        this._audioCtx.resume();
      } catch {
        // Ignore browser autoplay rejection until next gesture
      }
    }

    return this._audioCtx;
  }

  /**
   * Sets mute state.
   * @param {boolean} muted
   * @returns {boolean}
   */
  setMuted(muted) {
    this.muted = Boolean(muted);
    return this.muted;
  }

  /**
   * Toggles mute state and returns new muted flag.
   * @returns {boolean}
   */
  toggleMute() {
    return this.setMuted(!this.muted);
  }

  /**
   * Clears active particles, rings, arcs, and camera shake.
   */
  clearEffects() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.arcs.length = 0;
    this.shakeIntensity = 0;
    this.shakeOffset.x = 0;
    this.shakeOffset.y = 0;
  }

  /**
   * Advances particles, pulse rings, arcs, and camera shake decay.
   * @param {number} dt
   */
  update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) {
      return;
    }

    this._phase += dt;

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.lifeSec += dt;
      if (p.lifeSec >= p.maxLifeSec) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.max(0, 1 - 1.5 * dt);
    }

    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      const r = this.rings[i];
      r.lifeSec += dt;
      if (r.lifeSec >= r.maxLifeSec) {
        this.rings.splice(i, 1);
      }
    }

    for (let i = this.arcs.length - 1; i >= 0; i -= 1) {
      const a = this.arcs[i];
      a.lifeSec += dt;
      if (a.lifeSec >= a.maxLifeSec) {
        this.arcs.splice(i, 1);
      }
    }

    if (this.shakeIntensity > 0.05) {
      this.shakeOffset.x = Math.sin(this._phase * 67) * this.shakeIntensity;
      this.shakeOffset.y = Math.cos(this._phase * 53) * this.shakeIntensity;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 26);
    } else {
      this.shakeIntensity = 0;
      this.shakeOffset.x = 0;
      this.shakeOffset.y = 0;
    }
  }

  /**
   * Returns current camera shake offset in logical pixels.
   */
  getCameraOffset() {
    return { x: this.shakeOffset.x, y: this.shakeOffset.y };
  }

  /**
   * Renders active arcs, pulse rings, and particles in logical 1280x720 coordinates.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (!ctx) {
      return;
    }

    ctx.save();

    // Magnetic arcs from solenoid to unlocked pin-lock
    for (const arc of this.arcs) {
      const t = 1 - arc.lifeSec / arc.maxLifeSec;
      ctx.globalAlpha = Math.max(0, t);
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 3 * t + 1;
      ctx.beginPath();
      ctx.moveTo(arc.x1, arc.y1);
      const midX = (arc.x1 + arc.x2) * 0.5;
      const midY = (arc.y1 + arc.y2) * 0.5 - 26;
      ctx.quadraticCurveTo(midX, midY, arc.x2, arc.y2);
      ctx.stroke();
    }

    // Expanding pulse rings
    for (const r of this.rings) {
      const progress = r.lifeSec / r.maxLifeSec;
      const radius = r.startRadius + (r.endRadius - r.startRadius) * progress;
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, TWO_PI);
      ctx.stroke();
    }

    // Glowing particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.lifeSec / p.maxLifeSec);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, TWO_PI);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /**
   * Emits a subtle rhythmic hub pulse and escapement tick on each beat.
   * @param {boolean} isActiveBeat
   * @param {number} [hubX=640]
   * @param {number} [hubY=265]
   */
  onBeatTick(isActiveBeat, hubX = 640, hubY = 265) {
    if (isActiveBeat) {
      this._spawnRing(hubX, hubY, 28, 66, 'rgba(230, 194, 105, 0.45)', 0.35, 1.5);
    }
    this._playTone({
      type: 'triangle',
      freqStart: isActiveBeat ? 620 : 410,
      freqEnd: isActiveBeat ? 480 : 320,
      durationSec: 0.045,
      gain: isActiveBeat ? 0.08 : 0.04
    });
  }

  /**
   * Spawns solenoid firing effects and coil pulse audio.
   * @param {object} result
   */
  onSolenoidFired(result) {
    if (!result || !result.fired) {
      return;
    }
    const color = result.aligned ? this.palette.CRYSTAL_GLOW : this.palette.WARNING;
    this._spawnRing(result.x, result.y, 18, 58, color, 0.32, 2.4);
    this._spawnBurst(result.x, result.y, 10, color, 110, 0.42);
    this._playTone({
      type: 'triangle',
      freqStart: result.aligned ? 260 : 190,
      freqEnd: result.aligned ? 440 : 120,
      durationSec: 0.11,
      gain: 0.16
    });
  }

  /**
   * Spawns pin-lock harmonization arc, sparkles, and crystalline chime.
   * @param {object} info
   */
  onLockActivated({ fromX, fromY, toX, toY, grade }) {
    const isPerfect = grade === 'PERFECT';
    const color = isPerfect ? this.palette.SUCCESS : this.palette.CRYSTAL_GLOW;

    if (Number.isFinite(fromX) && Number.isFinite(toX)) {
      this.arcs.push({
        x1: fromX,
        y1: fromY,
        x2: toX,
        y2: toY,
        color,
        lifeSec: 0,
        maxLifeSec: 0.34
      });
    }

    this._spawnRing(toX, toY, 12, 48, color, 0.45, 2.5);
    this._spawnBurst(toX, toY, isPerfect ? 18 : 12, color, 145, 0.55);

    this._playTone({
      type: 'sine',
      freqStart: isPerfect ? 784 : 659,
      freqEnd: isPerfect ? 1175 : 880,
      durationSec: 0.22,
      gain: 0.18
    });
  }

  /**
   * Spawns misfire sparks, camera shake, and metallic clank.
   * @param {number} x
   * @param {number} y
   */
  onMisfire(x, y) {
    this.shakeIntensity = Math.min(10, this.shakeIntensity + 4.5);
    this._spawnRing(x, y, 14, 44, this.palette.DANGER, 0.28, 2);
    this._spawnBurst(x, y, 12, this.palette.DANGER, 130, 0.45);
    this._playTone({
      type: 'sawtooth',
      freqStart: 155,
      freqEnd: 82,
      durationSec: 0.16,
      gain: 0.15
    });
  }

  /**
   * Spawns celestial retrograde warning/shift ring and sweep cue.
   * @param {boolean} enteringRetrograde
   * @param {number} [hubX=640]
   * @param {number} [hubY=265]
   */
  onRetrogradeShift(enteringRetrograde, hubX = 640, hubY = 265) {
    const color = enteringRetrograde ? this.palette.CRYSTAL_ACCENT : this.palette.BRASS_GOLD;
    this.shakeIntensity = Math.min(8, this.shakeIntensity + 2.5);
    this._spawnRing(hubX, hubY, 32, 165, color, 0.65, 2.5);
    this._playTone({
      type: 'sine',
      freqStart: enteringRetrograde ? 520 : 280,
      freqEnd: enteringRetrograde ? 240 : 480,
      durationSec: 0.28,
      gain: 0.14
    });
  }

  /**
   * Triggers celebratory burst and ascending chord on level win.
   * @param {number} [crystalX=640]
   * @param {number} [crystalY=545]
   */
  onWin(crystalX = 640, crystalY = 545) {
    this._spawnRing(crystalX, crystalY, 20, 120, this.palette.SUCCESS, 0.8, 3);
    this._spawnBurst(crystalX, crystalY, 28, this.palette.CRYSTAL_CORE, 190, 0.9);
    this._spawnBurst(640, 265, 22, this.palette.BRASS_GOLD, 160, 0.85);

    this._playTone({ type: 'sine', freqStart: 523.25, freqEnd: 523.25, durationSec: 0.18, gain: 0.16, delaySec: 0 });
    this._playTone({ type: 'sine', freqStart: 659.25, freqEnd: 659.25, durationSec: 0.20, gain: 0.16, delaySec: 0.09 });
    this._playTone({ type: 'sine', freqStart: 783.99, freqEnd: 1046.5, durationSec: 0.34, gain: 0.18, delaySec: 0.18 });
  }

  /**
   * Triggers shatter burst, camera shake, and descending chime on level lose.
   * @param {number} [crystalX=640]
   * @param {number} [crystalY=545]
   */
  onLose(crystalX = 640, crystalY = 545) {
    this.shakeIntensity = 9;
    this._spawnRing(crystalX, crystalY, 15, 95, this.palette.DANGER, 0.6, 3);
    this._spawnBurst(crystalX, crystalY, 26, this.palette.DANGER, 210, 0.8, 180);

    this._playTone({ type: 'sawtooth', freqStart: 320, freqEnd: 110, durationSec: 0.28, gain: 0.16, delaySec: 0 });
    this._playTone({ type: 'triangle', freqStart: 180, freqEnd: 65, durationSec: 0.36, gain: 0.18, delaySec: 0.1 });
  }

  _spawnRing(x, y, startRadius, endRadius, color, maxLifeSec, lineWidth = 2) {
    this.rings.push({
      x,
      y,
      startRadius,
      endRadius,
      color,
      lineWidth,
      lifeSec: 0,
      maxLifeSec
    });
  }

  _spawnBurst(x, y, count, color, maxSpeed, maxLifeSec, gravity = 40) {
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= MAX_PARTICLES) {
        this.particles.shift();
      }
      const angle = (i / count) * TWO_PI + (i % 3) * 0.21;
      const speed = maxSpeed * (0.4 + ((i * 37) % 10) / 15);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.2 + (i % 3) * 0.9,
        color,
        gravity,
        lifeSec: 0,
        maxLifeSec: maxLifeSec * (0.75 + ((i * 19) % 5) * 0.1)
      });
    }
  }

  _playTone({ type = 'sine', freqStart = 440, freqEnd = 440, durationSec = 0.15, gain = 0.12, delaySec = 0 }) {
    if (this.muted) {
      return;
    }
    const ctx = this.unlockAudio();
    if (!ctx || typeof ctx.createOscillator !== 'function' || typeof ctx.createGain !== 'function') {
      return;
    }

    try {
      const now = (ctx.currentTime || 0) + delaySec;
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const peak = Math.max(0.001, gain * this.masterVolume);

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart && typeof osc.frequency.exponentialRampToValueAtTime === 'function') {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);
      }

      gainNode.gain.setValueAtTime(0.0001, now);
      gainNode.gain.linearRampToValueAtTime(peak, now + 0.012);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Safeguard against partial/locked audio environments
    }
  }

  /**
   * Clears effects and closes AudioContext cleanly.
   */
  destroy() {
    this.clearEffects();
    if (this._audioCtx && typeof this._audioCtx.close === 'function') {
      try {
        this._audioCtx.close();
      } catch {
        // Ignore close errors on already-closed contexts
      }
    }
    this._audioCtx = null;
  }
}
