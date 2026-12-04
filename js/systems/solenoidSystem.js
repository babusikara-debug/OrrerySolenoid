/**
 * Solenoid interaction system for OrrerySolenoid.
 * Manages coil energization, cooldown timers, orbital tip alignment detection,
 * pointer hit-testing, and magnetic pulse firing with mechanical recoil.
 */

import { CONFIG } from '../config.js';

const TWO_PI = Math.PI * 2;

function shortestAngleDiff(a, b) {
  let diff = (a - b) % TWO_PI;
  if (diff > Math.PI) diff -= TWO_PI;
  if (diff < -Math.PI) diff += TWO_PI;
  return Math.abs(diff);
}

const DEFAULT_SOLENOIDS = [
  {
    id: 'solenoid-1',
    x: 425,
    y: 265,
    angle: 0,
    lane: 0,
    armId: null,
    label: '1',
    recoilImpulse: -0.22
  },
  {
    id: 'solenoid-2',
    x: 855,
    y: 265,
    angle: Math.PI,
    lane: 1,
    armId: null,
    label: '2',
    recoilImpulse: 0.22
  }
];

export class SolenoidSystem {
  /**
   * @param {object} [config=CONFIG]
   */
  constructor(config = CONFIG) {
    this.config = config;
    this.defaults = config.SOLENOID;
    this.solenoids = [];
    this.hitRadius = 38;
    this.reset();
  }

  /**
   * Resets solenoids using optional level solenoid configurations.
   * @param {Array<object>} [solenoidConfigs=DEFAULT_SOLENOIDS]
   * @param {number} [hubX=640]
   * @param {number} [hubY=265]
   */
  reset(solenoidConfigs = DEFAULT_SOLENOIDS, hubX = 640, hubY = 265) {
    const configs = Array.isArray(solenoidConfigs) && solenoidConfigs.length > 0
      ? solenoidConfigs
      : DEFAULT_SOLENOIDS;

    this.solenoids = configs.map((cfg, index) => {
      const x = cfg.x ?? 425;
      const y = cfg.y ?? 265;
      const computedHubAngle = Math.atan2(y - hubY, x - hubX);

      return {
        id: cfg.id || `solenoid-${index + 1}`,
        x,
        y,
        angle: cfg.angle ?? 0,
        hubAngle: cfg.hubAngle ?? computedHubAngle,
        lane: cfg.lane ?? index,
        armId: cfg.armId ?? null,
        armIds: Array.isArray(cfg.armIds) ? [...cfg.armIds] : null,
        label: cfg.label ?? String(index + 1),
        alignmentToleranceRad: cfg.alignmentToleranceRad ?? this.defaults.ALIGNMENT_TOLERANCE_RAD,
        pulseDurationSec: cfg.pulseDurationSec ?? this.defaults.PULSE_DURATION_SEC,
        cooldownDurationSec: cfg.cooldownDurationSec ?? this.defaults.COOLDOWN_SEC,
        recoilImpulse: cfg.recoilImpulse ?? ((x < hubX ? -1 : 1) * 0.22),
        aligned: false,
        alignmentQuality: 0,
        energized: false,
        pulseTimerSec: 0,
        cooldownTimerSec: 0,
        hovered: false
      };
    });
  }

  /**
   * Advances solenoid pulse/cooldown timers and updates orbital alignment state.
   * @param {number} dt
   * @param {Array<object>} [tipStates=[]]
   * @param {number} [hubX=640]
   * @param {number} [hubY=265]
   */
  update(dt, tipStates = [], hubX = 640, hubY = 265) {
    const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 0;

    for (const sol of this.solenoids) {
      if (safeDt > 0) {
        sol.pulseTimerSec = Math.max(0, sol.pulseTimerSec - safeDt);
        sol.cooldownTimerSec = Math.max(0, sol.cooldownTimerSec - safeDt);
        sol.energized = sol.pulseTimerSec > 0;
      }

      // Refresh hubAngle if caller provides updated hub coordinates
      if (sol.hubAngle === undefined || Number.isNaN(sol.hubAngle)) {
        sol.hubAngle = Math.atan2(sol.y - hubY, sol.x - hubX);
      }

      let bestQuality = 0;
      let isAligned = false;

      for (const tip of tipStates) {
        if (sol.armIds && !sol.armIds.includes(tip.armId)) {
          continue;
        }
        if (sol.armId && tip.armId !== sol.armId) {
          continue;
        }
        const diff = shortestAngleDiff(tip.tipAngleFromHub, sol.hubAngle);
        if (diff <= sol.alignmentToleranceRad) {
          isAligned = true;
          const quality = Math.max(0, 1 - diff / Math.max(0.001, sol.alignmentToleranceRad));
          if (quality > bestQuality) {
            bestQuality = quality;
          }
        }
      }

      sol.aligned = isAligned;
      sol.alignmentQuality = bestQuality;
    }
  }

  /**
   * Attempts to fire a solenoid by id, numeric index, or lane index.
   * @param {string | number} target
   * @returns {object} Trigger outcome including alignment and recoil torque
   */
  trigger(target) {
    const sol = this._resolveSolenoid(target);
    if (!sol) {
      return { fired: false, reason: 'not_found', solenoid: null };
    }

    if (sol.cooldownTimerSec > 0) {
      return {
        fired: false,
        reason: 'cooldown',
        solenoidId: sol.id,
        lane: sol.lane,
        cooldownRemaining: sol.cooldownTimerSec
      };
    }

    sol.pulseTimerSec = sol.pulseDurationSec;
    sol.cooldownTimerSec = sol.cooldownDurationSec;
    sol.energized = true;

    const recoilMultiplier = sol.aligned ? 1.0 : 1.65;
    const recoilTorque = sol.recoilImpulse * recoilMultiplier;

    return {
      fired: true,
      solenoidId: sol.id,
      lane: sol.lane,
      aligned: sol.aligned,
      alignmentQuality: sol.alignmentQuality,
      recoilTorque,
      x: sol.x,
      y: sol.y
    };
  }

  /**
   * Finds the solenoid located at logical canvas coordinates (x, y), if any.
   * @param {number} logicalX
   * @param {number} logicalY
   * @returns {object | null}
   */
  getSolenoidAt(logicalX, logicalY) {
    if (!Number.isFinite(logicalX) || !Number.isFinite(logicalY)) {
      return null;
    }
    for (const sol of this.solenoids) {
      const dist = Math.hypot(logicalX - sol.x, logicalY - sol.y);
      if (dist <= this.hitRadius) {
        return sol;
      }
    }
    return null;
  }

  /**
   * Updates hover highlights from pointer logical coordinates.
   * @param {number | null} logicalX
   * @param {number | null} logicalY
   * @returns {object | null} Hovered solenoid or null
   */
  setHoverAt(logicalX, logicalY) {
    const hit = logicalX === null || logicalY === null ? null : this.getSolenoidAt(logicalX, logicalY);
    for (const sol of this.solenoids) {
      sol.hovered = Boolean(hit && sol.id === hit.id);
    }
    return hit;
  }

  _resolveSolenoid(target) {
    if (typeof target === 'string') {
      return this.solenoids.find((s) => s.id === target) || null;
    }
    if (typeof target === 'number') {
      return this.solenoids.find((s) => s.lane === target) || this.solenoids[target] || null;
    }
    return null;
  }

  /**
   * Returns render-ready solenoid array for EntityRenderer.
   */
  getRenderState() {
    return {
      solenoids: this.solenoids.map((sol) => ({
        id: sol.id,
        x: sol.x,
        y: sol.y,
        angle: sol.angle,
        aligned: sol.aligned,
        energized: sol.energized,
        pulseIntensity: sol.pulseDurationSec > 0 ? sol.pulseTimerSec / sol.pulseDurationSec : 0,
        cooldownRatio: sol.cooldownDurationSec > 0 ? sol.cooldownTimerSec / sol.cooldownDurationSec : 0,
        hovered: sol.hovered,
        label: sol.label
      }))
    };
  }
}
