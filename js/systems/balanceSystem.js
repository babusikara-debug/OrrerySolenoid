/**
 * Crystal and beam balancing physics system for OrrerySolenoid.
 * Simulates tilting beam angular dynamics, player counter-torque,
 * crystal sliding along the inclined beam, edge danger zones, and integrity loss.
 */

import { CONFIG } from '../config.js';

export class BalanceSystem {
  /**
   * @param {object} [config=CONFIG]
   */
  constructor(config = CONFIG) {
    this.config = config;
    this.defaults = config.BALANCE;
    this.params = { ...this.defaults };

    this.beam = {
      x: 640,
      y: 575,
      halfLength: this.defaults.BEAM_HALF_LENGTH,
      angle: 0,
      angularVelocity: 0,
      maxTiltRad: this.defaults.MAX_TILT_RAD,
      safeZoneRatio: this.defaults.SAFE_ZONE_RATIO
    };

    this.crystal = {
      offset: 0,
      velocity: 0,
      integrity: this.defaults.MAX_INTEGRITY,
      shattered: false,
      fellOff: false,
      failureReason: ''
    };

    this._pendingTorqueImpulse = 0;
  }

  /**
   * Applies level-specific balance tuning overrides and resets state.
   * @param {object} [overrides={}]
   */
  reset(overrides = {}) {
    this.params = {
      ...this.defaults,
      ...overrides
    };

    this.beam.x = overrides.beamX ?? 640;
    this.beam.y = overrides.beamY ?? 575;
    this.beam.halfLength = this.params.BEAM_HALF_LENGTH;
    this.beam.maxTiltRad = this.params.MAX_TILT_RAD;
    this.beam.safeZoneRatio = this.params.SAFE_ZONE_RATIO;
    this.beam.angle = overrides.initialAngle ?? 0;
    this.beam.angularVelocity = 0;

    this.crystal.offset = overrides.initialOffset ?? 0;
    this.crystal.velocity = 0;
    this.crystal.integrity = this.params.MAX_INTEGRITY;
    this.crystal.shattered = false;
    this.crystal.fellOff = false;
    this.crystal.failureReason = '';

    this._pendingTorqueImpulse = 0;
  }

  /**
   * Queues an instantaneous angular velocity impulse (e.g., solenoid recoil or retrograde jolt).
   * @param {number} impulseRadPerSec
   */
  applyTorqueImpulse(impulseRadPerSec) {
    if (!Number.isFinite(impulseRadPerSec) || this.isFailed()) {
      return;
    }
    this._pendingTorqueImpulse += impulseRadPerSec;
  }

  /**
   * Applies direct shock damage to crystal integrity.
   * @param {number} amount
   * @param {string} [reason='Crystal shattered from mechanical shock']
   */
  applyShockDamage(amount, reason = 'Crystal shattered from mechanical shock') {
    if (!Number.isFinite(amount) || amount <= 0 || this.isFailed()) {
      return;
    }
    this.crystal.integrity = Math.max(0, this.crystal.integrity - amount);
    if (this.crystal.integrity <= 0) {
      this.crystal.shattered = true;
      this.crystal.failureReason = reason;
    }
  }

  /**
   * Restores a small amount of crystal integrity (e.g., on rhythmic harmony).
   * @param {number} amount
   */
  stabilizeCrystal(amount) {
    if (!Number.isFinite(amount) || amount <= 0 || this.isFailed()) {
      return;
    }
    this.crystal.integrity = Math.min(this.params.MAX_INTEGRITY, this.crystal.integrity + amount);
  }

  /**
   * Advances beam and crystal physics by dt seconds.
   * @param {number} dt
   * @param {object} [controls={}]
   * @param {number} [controls.tiltInput=0] - -1 (left), 0 (neutral), +1 (right)
   * @param {number} [controls.externalTorque=0] - continuous torque disturbance
   */
  update(dt, controls = {}) {
    if (!Number.isFinite(dt) || dt <= 0 || this.isFailed()) {
      return;
    }

    const tiltInput = Math.max(-1, Math.min(1, controls.tiltInput || 0));
    const externalTorque = Number.isFinite(controls.externalTorque) ? controls.externalTorque : 0;

    // Apply queued instantaneous torque impulses first
    if (this._pendingTorqueImpulse !== 0) {
      this.beam.angularVelocity += this._pendingTorqueImpulse;
      this._pendingTorqueImpulse = 0;
    }

    // Beam rotational acceleration: player torque + crystal weight lever + restoring spring - damping
    const offsetRatio = this.crystal.offset / Math.max(1, this.beam.halfLength);
    const crystalWeightTorque = offsetRatio * (this.params.CRYSTAL_WEIGHT_TORQUE ?? 0.85);
    const playerTorque = tiltInput * this.params.PLAYER_TORQUE_RATE;
    const restoringTorque = -this.params.RESTORING_STIFFNESS * this.beam.angle;
    const dampingTorque = -this.params.BEAM_DAMPING * this.beam.angularVelocity;

    const angularAccel = playerTorque + externalTorque + crystalWeightTorque + restoringTorque + dampingTorque;
    this.beam.angularVelocity += angularAccel * dt;
    this.beam.angle += this.beam.angularVelocity * dt;

    // Clamp beam angle to physical mechanical stops and check slam shock
    if (Math.abs(this.beam.angle) >= this.beam.maxTiltRad) {
      const impactSpeed = Math.abs(this.beam.angularVelocity);
      this.beam.angle = Math.sign(this.beam.angle) * this.beam.maxTiltRad;
      this.beam.angularVelocity = 0;

      if (impactSpeed > 0.75) {
        this.applyShockDamage((impactSpeed - 0.75) * 18, 'Crystal shattered against beam stop');
        if (this.isFailed()) {
          return;
        }
      }
    }

    // Crystal linear slide along the inclined beam
    const slideAccel = Math.sin(this.beam.angle) * this.params.GRAVITY_SLIDE_ACCEL;
    const frictionAccel = -this.params.CRYSTAL_FRICTION * this.crystal.velocity;

    this.crystal.velocity += (slideAccel + frictionAccel) * dt;
    this.crystal.offset += this.crystal.velocity * dt;

    // Check beam edge fall and danger zone integrity drain
    const absOffset = Math.abs(this.crystal.offset);
    const safeLimit = this.beam.halfLength * this.beam.safeZoneRatio;

    if (absOffset >= this.beam.halfLength) {
      this.crystal.offset = Math.sign(this.crystal.offset) * this.beam.halfLength;
      this.crystal.velocity = 0;
      this.crystal.integrity = 0;
      this.crystal.fellOff = true;
      this.crystal.shattered = true;
      this.crystal.failureReason = 'Crystal slid off the balancing beam';
      return;
    }

    if (absOffset > safeLimit) {
      const overshootRatio = (absOffset - safeLimit) / Math.max(1, this.beam.halfLength - safeLimit);
      const drainRate = (this.params.EDGE_DRAIN_RATE ?? 28) * (0.4 + overshootRatio * 1.4);
      this.applyShockDamage(drainRate * dt, 'Crystal fractured at the beam edge');
    }
  }

  /**
   * Returns true if the crystal has fallen off or shattered.
   * @returns {boolean}
   */
  isFailed() {
    return this.crystal.shattered || this.crystal.fellOff || this.crystal.integrity <= 0;
  }

  /**
   * Returns render-ready beam and crystal objects for EntityRenderer.
   */
  getRenderState() {
    return {
      beam: {
        x: this.beam.x,
        y: this.beam.y,
        halfLength: this.beam.halfLength,
        angle: this.beam.angle,
        safeZoneRatio: this.beam.safeZoneRatio
      },
      crystal: {
        offset: this.crystal.offset,
        integrity: this.crystal.integrity,
        shattered: this.crystal.shattered
      }
    };
  }

  /**
   * Returns telemetry metrics for HUD and win/lose systems.
   */
  getTelemetry() {
    const absOffset = Math.abs(this.crystal.offset);
    const safeLimit = this.beam.halfLength * this.beam.safeZoneRatio;
    return {
      angle: this.beam.angle,
      tiltRatio: this.beam.angle / Math.max(0.001, this.beam.maxTiltRad),
      offset: this.crystal.offset,
      offsetRatio: this.crystal.offset / Math.max(1, this.beam.halfLength),
      inDangerZone: absOffset > safeLimit,
      integrity: this.crystal.integrity,
      isFailed: this.isFailed(),
      failureReason: this.crystal.failureReason
    };
  }
}
