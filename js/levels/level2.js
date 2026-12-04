/**
 * Level 2 – Complex Dual Target configuration.
 * Features two split pin-lock lanes, dual coupled epicycle arms with
 * desynchronized retrograde cycles, faster BPM, and tighter beam balancing.
 */

export const LEVEL_2 = Object.freeze({
  id: 'level-2',
  number: 2,
  name: 'Complex Dual Target',
  subtitle: 'Split-Lane Coupled Orrery',
  difficulty: 'Adept',
  objective: 'Unlock 6 pin-locks across two opposing lanes at 108 BPM.',
  completionMessage: 'Dual lanes harmonized — split-target coordination verified.',
  description: 'Coordinate both epicycle arms across split left and right lanes at 108 BPM while countering asymmetric retrograde jolts.',

  arms: Object.freeze([
    Object.freeze({
      id: 'arm-left',
      hubX: 640,
      hubY: 265,
      primaryRadius: 96,
      secondaryRadius: 38,
      primarySpeed: 1.25,
      secondarySpeed: -1.85,
      initialPrimaryAngle: Math.PI * 0.62,
      initialSecondaryAngle: Math.PI * 0.15,
      progradeDurationSec: 5.5,
      retrogradeDurationSec: 2.8,
      retrogradeMultiplier: -1.15,
      retrogradeTorqueJolt: 0.30,
      continuousTorqueWeight: 0.15,
      initialPhaseOffsetSec: 0
    }),
    Object.freeze({
      id: 'arm-right',
      hubX: 640,
      hubY: 265,
      primaryRadius: 136,
      secondaryRadius: 44,
      primarySpeed: -1.08,
      secondarySpeed: 1.75,
      initialPrimaryAngle: -Math.PI * 0.38,
      initialSecondaryAngle: -Math.PI * 0.20,
      progradeDurationSec: 5.0,
      retrogradeDurationSec: 2.8,
      retrogradeMultiplier: -1.18,
      retrogradeTorqueJolt: -0.32,
      continuousTorqueWeight: 0.17,
      initialPhaseOffsetSec: 2.5
    })
  ]),

  solenoids: Object.freeze([
    Object.freeze({
      id: 'solenoid-1',
      x: 425,
      y: 265,
      angle: 0,
      lane: 0,
      armId: 'arm-left',
      label: '1 / J',
      alignmentToleranceRad: 0.34,
      pulseDurationSec: 0.22,
      cooldownDurationSec: 0.18,
      recoilImpulse: -0.22
    }),
    Object.freeze({
      id: 'solenoid-2',
      x: 855,
      y: 265,
      angle: Math.PI,
      lane: 1,
      armId: 'arm-right',
      label: '2 / K',
      alignmentToleranceRad: 0.34,
      pulseDurationSec: 0.22,
      cooldownDurationSec: 0.18,
      recoilImpulse: 0.22
    })
  ]),

  pinLocks: Object.freeze([
    Object.freeze({ id: 'l2-left-1', x: 360, y: 165, lane: 0, order: 0, recoilImpulse: -0.16 }),
    Object.freeze({ id: 'l2-left-2', x: 445, y: 115, lane: 0, order: 1, recoilImpulse: -0.18 }),
    Object.freeze({ id: 'l2-left-3', x: 555, y: 95, lane: 0, order: 2, recoilImpulse: -0.20 }),

    Object.freeze({ id: 'l2-right-1', x: 920, y: 165, lane: 1, order: 0, recoilImpulse: 0.16 }),
    Object.freeze({ id: 'l2-right-2', x: 835, y: 115, lane: 1, order: 1, recoilImpulse: 0.18 }),
    Object.freeze({ id: 'l2-right-3', x: 725, y: 95, lane: 1, order: 2, recoilImpulse: 0.20 })
  ]),

  rhythm: Object.freeze({
    bpm: 108,
    perfectWindowSec: 0.075,
    goodWindowSec: 0.145,
    pattern: Object.freeze([1, 1, 1, 1])
  }),

  balance: Object.freeze({
    PLAYER_TORQUE_RATE: 3.1,
    BEAM_DAMPING: 3.7,
    RESTORING_STIFFNESS: 1.45,
    GRAVITY_SLIDE_ACCEL: 530,
    CRYSTAL_FRICTION: 2.15,
    CRYSTAL_WEIGHT_TORQUE: 1.05,
    EDGE_DRAIN_RATE: 32,
    SAFE_ZONE_RATIO: 0.84
  }),

  hints: Object.freeze([
    'Split lanes: J / 1 pulses Left Solenoid, K / 2 pulses Right Solenoid.',
    'Arms enter Retrograde out of phase — counter-tilt quickly with A / D.',
    'Faster 108 BPM tempo requires sharper beat timing.'
  ])
});
