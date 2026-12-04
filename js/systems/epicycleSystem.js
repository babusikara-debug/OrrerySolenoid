/**
 * Epicycle-arm and retrograde kinematics system for OrrerySolenoid.
 * Simulates nested brass orbital arms, smooth prograde-to-retrograde reversals,
 * warning windows, and coupled beam torque disturbances.
 */

import { CONFIG } from '../config.js';

const TWO_PI = Math.PI * 2;

function normalizeAngle(angle) {
  let result = angle % TWO_PI;
  if (result < 0) {
    result += TWO_PI;
  }
  return result;
}

function smoothstep(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

const DEFAULT_ARMS = [
  {
    id: 'arm-primary',
    hubX: 640,
    hubY: 265,
    primaryRadius: 115,
    secondaryRadius: 62,
    primarySpeed: 0.72,
    secondarySpeed: -1.35,
    initialPrimaryAngle: -Math.PI * 0.35,
    initialSecondaryAngle: Math.PI * 0.25,
    progradeDurationSec: 6.5,
    retrogradeDurationSec: 3.5,
    retrogradeMultiplier: -1.15,
    retrogradeTorqueJolt: 0.28,
    continuousTorqueWeight: 0.16,
    initialPhaseOffsetSec: 0
  }
];

export class EpicycleSystem {
  /**
   * @param {object} [config=CONFIG]
   */
  constructor(config = CONFIG) {
    this.config = config;
    this.warningLeadSec = config.EPICYCLE.RETROGRADE_WARNING_SEC;
    this.transitionSec = config.EPICYCLE.RETROGRADE_TRANSITION_SEC;
    this.arms = [];
    this.orbits = [];
    this.hubX = 640;
    this.hubY = 265;

    this.reset();
  }

  /**
   * Resets all epicycle arms using optional level arm definitions.
   * @param {Array<object>} [armConfigs=DEFAULT_ARMS]
   */
  reset(armConfigs = DEFAULT_ARMS) {
    const configs = Array.isArray(armConfigs) && armConfigs.length > 0 ? armConfigs : DEFAULT_ARMS;

    this.hubX = configs[0].hubX ?? 640;
    this.hubY = configs[0].hubY ?? 265;

    const orbitSet = new Set();
    this.arms = configs.map((cfg, index) => {
      const primaryRadius = cfg.primaryRadius ?? 115;
      const secondaryRadius = cfg.secondaryRadius ?? 62;
      orbitSet.add(primaryRadius);
      orbitSet.add(primaryRadius + secondaryRadius);

      const arm = {
        id: cfg.id || `arm-${index + 1}`,
        hubX: cfg.hubX ?? this.hubX,
        hubY: cfg.hubY ?? this.hubY,
        primaryRadius,
        secondaryRadius,
        primarySpeed: cfg.primarySpeed ?? 0.72,
        secondarySpeed: cfg.secondarySpeed ?? -1.35,
        primaryAngle: cfg.initialPrimaryAngle ?? -Math.PI * 0.35,
        secondaryAngle: cfg.initialSecondaryAngle ?? Math.PI * 0.25,
        progradeDurationSec: cfg.progradeDurationSec ?? 6.5,
        retrogradeDurationSec: cfg.retrogradeDurationSec ?? 3.5,
        retrogradeMultiplier: cfg.retrogradeMultiplier ?? -1.15,
        secondaryRetrogradeMultiplier: cfg.secondaryRetrogradeMultiplier ?? null,
        retrogradeTorqueJolt: cfg.retrogradeTorqueJolt ?? 0.28,
        continuousTorqueWeight: cfg.continuousTorqueWeight ?? 0.16,
        cycleTimerSec: cfg.initialPhaseOffsetSec ?? 0,
        directionFactor: 1,
        secondaryDirectionFactor: 1,
        retrograde: false,
        retrogradeWarning: false,
        jointX: 0,
        jointY: 0,
        tipX: 0,
        tipY: 0,
        tipAngleFromHub: 0
      };

      this._syncCycleFlags(arm);
      this._computePositions(arm);
      return arm;
    });

    this.orbits = Array.from(orbitSet).sort((a, b) => a - b);
  }

  /**
   * Advances all epicycle arms by dt seconds and returns retrograde events & torque disturbances.
   * @param {number} dt
   * @returns {{ torqueImpulse: number, continuousTorque: number, events: Array<object> }}
   */
  update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) {
      return { torqueImpulse: 0, continuousTorque: 0, events: [] };
    }

    let torqueImpulse = 0;
    let continuousTorque = 0;
    const events = [];

    for (const arm of this.arms) {
      const wasRetrograde = arm.retrograde;
      arm.cycleTimerSec += dt;

      const { targetFactor, inRetrograde, inWarning } = this._evaluateCycle(arm);
      arm.retrograde = inRetrograde;
      arm.retrogradeWarning = inWarning;

      // Smoothly ramp angular direction factor so reversal feels mechanical and readable
      const blendRate = dt / Math.max(0.05, this.transitionSec);
      if (arm.directionFactor !== targetFactor) {
        const delta = targetFactor - arm.directionFactor;
        const step = Math.sign(delta) * Math.min(Math.abs(delta), Math.abs(1 - arm.retrogradeMultiplier) * blendRate);
        arm.directionFactor += step;
      }

      if (wasRetrograde !== arm.retrograde) {
        const joltSign = arm.retrograde ? 1 : -1;
        const jolt = joltSign * arm.retrogradeTorqueJolt;
        torqueImpulse += jolt;
        events.push({
          armId: arm.id,
          enteringRetrograde: arm.retrograde,
          torqueJolt: jolt
        });
      }

      arm.primaryAngle = normalizeAngle(arm.primaryAngle + arm.primarySpeed * arm.directionFactor * dt);
      const secFactor = arm.secondaryRetrogradeMultiplier !== null && arm.retrograde
        ? arm.secondaryRetrogradeMultiplier
        : arm.directionFactor;
      arm.secondaryDirectionFactor = secFactor;
      arm.secondaryAngle = normalizeAngle(arm.secondaryAngle + arm.secondarySpeed * secFactor * dt);

      this._computePositions(arm);

      // Asymmetric lateral weight torque exerted on the balancing mechanism
      const lateralFactor = Math.cos(arm.primaryAngle);
      const retroBoost = arm.retrograde ? -1.35 : 1;
      continuousTorque += lateralFactor * arm.continuousTorqueWeight * retroBoost;
    }

    return {
      torqueImpulse,
      continuousTorque,
      events
    };
  }

  _evaluateCycle(arm) {
    const prograde = Math.max(0.5, arm.progradeDurationSec);
    const retrograde = Math.max(0.5, arm.retrogradeDurationSec);
    const totalCycle = prograde + retrograde;
    const phase = ((arm.cycleTimerSec % totalCycle) + totalCycle) % totalCycle;

    const inRetrograde = phase >= prograde;
    const warningStart = Math.max(0, prograde - this.warningLeadSec);
    const inWarning = !inRetrograde && phase >= warningStart;

    let targetFactor = 1;
    if (inRetrograde) {
      const retroElapsed = phase - prograde;
      const ramp = smoothstep(retroElapsed / Math.max(0.05, this.transitionSec));
      targetFactor = 1 + (arm.retrogradeMultiplier - 1) * ramp;
    } else if (phase < this.transitionSec && arm.cycleTimerSec >= prograde) {
      const proElapsed = phase;
      const ramp = smoothstep(proElapsed / Math.max(0.05, this.transitionSec));
      targetFactor = arm.retrogradeMultiplier + (1 - arm.retrogradeMultiplier) * ramp;
    }

    return { targetFactor, inRetrograde, inWarning };
  }

  _syncCycleFlags(arm) {
    const { targetFactor, inRetrograde, inWarning } = this._evaluateCycle(arm);
    arm.retrograde = inRetrograde;
    arm.retrogradeWarning = inWarning;
    arm.directionFactor = targetFactor;
  }

  _computePositions(arm) {
    arm.jointX = arm.hubX + Math.cos(arm.primaryAngle) * arm.primaryRadius;
    arm.jointY = arm.hubY + Math.sin(arm.primaryAngle) * arm.primaryRadius;

    const worldSecondaryAngle = arm.primaryAngle + arm.secondaryAngle;
    arm.tipX = arm.jointX + Math.cos(worldSecondaryAngle) * arm.secondaryRadius;
    arm.tipY = arm.jointY + Math.sin(worldSecondaryAngle) * arm.secondaryRadius;
    arm.tipAngleFromHub = normalizeAngle(Math.atan2(arm.tipY - arm.hubY, arm.tipX - arm.hubX));
  }

  /**
   * Returns render-ready orrery and epicycle structures for EntityRenderer.
   */
  getRenderState() {
    return {
      orrery: {
        hubX: this.hubX,
        hubY: this.hubY,
        orbits: this.orbits
      },
      epicycles: this.arms.map((arm) => ({
        id: arm.id,
        hubX: arm.hubX,
        hubY: arm.hubY,
        jointX: arm.jointX,
        jointY: arm.jointY,
        tipX: arm.tipX,
        tipY: arm.tipY,
        primaryRadius: arm.primaryRadius,
        secondaryRadius: arm.secondaryRadius,
        primaryAngle: arm.primaryAngle,
        secondaryAngle: arm.secondaryAngle,
        retrograde: arm.retrograde,
        retrogradeWarning: arm.retrogradeWarning
      }))
    };
  }

  /**
   * Returns current tip coordinates and hub angles for SolenoidSystem alignment checks.
   */
  getTipStates() {
    return this.arms.map((arm) => ({
      armId: arm.id,
      tipX: arm.tipX,
      tipY: arm.tipY,
      tipAngleFromHub: arm.tipAngleFromHub,
      retrograde: arm.retrograde,
      retrogradeWarning: arm.retrogradeWarning
    }));
  }

  /**
   * Returns summary retrograde status for HUD warnings.
   */
  getRetrogradeStatus() {
    const anyRetrograde = this.arms.some((a) => a.retrograde);
    const anyWarning = this.arms.some((a) => a.retrogradeWarning);
    return {
      active: anyRetrograde,
      warning: anyWarning,
      arms: this.arms.map((a) => ({
        id: a.id,
        retrograde: a.retrograde,
        warning: a.retrogradeWarning,
        directionFactor: a.directionFactor
      }))
    };
  }
}
