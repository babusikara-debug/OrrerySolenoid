/**
 * Level 1 – Controlled Tutorial configuration.
 * Introduces single-lane pin-lock activation, basic solenoid alignment,
 * gentle retrograde motion, introductory rhythmic pacing, and forgiving beam balance.
 */

export const LEVEL_1 = Object.freeze({
  id: 'level-1',
  number: 1,
  name: 'Controlled Tutorial',
  subtitle: 'Single-Lane Celestial Alignment',
  difficulty: 'Initiate',
  objective: 'Unlock 3 single-lane pin-locks while keeping the crystal centered.',
  completionMessage: 'Tutorial complete — basic alignment, rhythm, and balance mastered.',
  description: 'Align the primary epicycle arm with Solenoid 1, pulse on the beat to unlock all 3 pins, and keep the crystal steady.',

  arms: Object.freeze([
    Object.freeze({
      id: 'arm-primary',
      hubX: 640,
      hubY: 265,
      primaryRadius: 120,
      secondaryRadius: 42,
      primarySpeed: 1.15,
      secondarySpeed: -1.65,
      initialPrimaryAngle: Math.PI * 0.65,
      initialSecondaryAngle: Math.PI * 0.15,
      progradeDurationSec: 8.5,
      retrogradeDurationSec: 3.2,
      retrogradeMultiplier: -0.95,
      retrogradeTorqueJolt: 0.18,
      continuousTorqueWeight: 0.10,
      initialPhaseOffsetSec: 0
    })
  ]),

  solenoids: Object.freeze([
    Object.freeze({
      id: 'solenoid-1',
      x: 425,
      y: 265,
      angle: 0,
      lane: 0,
      armId: 'arm-primary',
      label: '1 / SPACE',
      alignmentToleranceRad: 0.44,
      pulseDurationSec: 0.26,
      cooldownDurationSec: 0.20,
      recoilImpulse: -0.14
    })
  ]),

  pinLocks: Object.freeze([
    Object.freeze({ id: 'l1-lock-1', x: 520, y: 118, lane: 0, order: 0, recoilImpulse: -0.10 }),
    Object.freeze({ id: 'l1-lock-2', x: 640, y: 96, lane: 0, order: 1, recoilImpulse: 0.12 }),
    Object.freeze({ id: 'l1-lock-3', x: 760, y: 118, lane: 0, order: 2, recoilImpulse: -0.12 })
  ]),

  rhythm: Object.freeze({
    bpm: 78,
    perfectWindowSec: 0.10,
    goodWindowSec: 0.20,
    pattern: Object.freeze([1, 1, 1, 1])
  }),

  balance: Object.freeze({
    PLAYER_TORQUE_RATE: 3.2,
    BEAM_DAMPING: 4.2,
    RESTORING_STIFFNESS: 1.8,
    GRAVITY_SLIDE_ACCEL: 410,
    CRYSTAL_FRICTION: 3.0,
    CRYSTAL_WEIGHT_TORQUE: 0.65,
    EDGE_DRAIN_RATE: 18,
    SAFE_ZONE_RATIO: 0.90
  }),

  hints: Object.freeze([
    'Balance the fragile crystal with A / D or Left / Right.',
    'Pulse Solenoid 1 (Space / J / Click) when the arm aligns on the beat.',
    'Amber arcs signal an upcoming Retrograde reversal.'
  ])
});
