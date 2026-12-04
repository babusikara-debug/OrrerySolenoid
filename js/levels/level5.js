/**
 * Level 5 – Celestial Master Challenge configuration.
 * The final master puzzle combining a 4-solenoid interconnected cardinal network,
 * 12 tiered simultaneous pin-locks, 3 coordinated counter-rotating epicycle arms,
 * 126 BPM 8-beat syncopated phrasing, and demanding crystal balance.
 */

export const LEVEL_5 = Object.freeze({
  id: 'level-5',
  number: 5,
  name: 'Celestial Master Challenge',
  subtitle: 'Grand Quadrant Convergence',
  difficulty: 'Master',
  objective: 'Synchronize 3 master tiers (12 pin-locks) across all 4 interconnected coils.',
  completionMessage: 'Grand Convergence achieved — all five celestial trials mastered!',
  meta: '4 Interconnected Lanes · 126 BPM · Master Convergence',
  description: 'Master the full four-coil celestial network across 12 synchronized pin-locks while 3 counter-rotating arms surge at 126 BPM.',

  arms: Object.freeze([
    Object.freeze({
      id: 'arm-master-inner',
      hubX: 640,
      hubY: 275,
      primaryRadius: 90,
      secondaryRadius: 34,
      primarySpeed: 1.48,
      secondarySpeed: -2.25,
      initialPrimaryAngle: Math.PI * 0.85,
      initialSecondaryAngle: Math.PI * 0.12,
      progradeDurationSec: 4.0,
      retrogradeDurationSec: 2.2,
      retrogradeMultiplier: -1.30,
      secondaryRetrogradeMultiplier: 1.42,
      retrogradeTorqueJolt: 0.30,
      continuousTorqueWeight: 0.14,
      initialPhaseOffsetSec: 0
    }),
    Object.freeze({
      id: 'arm-master-mid',
      hubX: 640,
      hubY: 275,
      primaryRadius: 118,
      secondaryRadius: 38,
      primarySpeed: -1.32,
      secondarySpeed: 2.05,
      initialPrimaryAngle: -Math.PI * 0.15,
      initialSecondaryAngle: -Math.PI * 0.25,
      progradeDurationSec: 3.6,
      retrogradeDurationSec: 2.3,
      retrogradeMultiplier: -1.35,
      secondaryRetrogradeMultiplier: 1.38,
      retrogradeTorqueJolt: -0.32,
      continuousTorqueWeight: 0.15,
      initialPhaseOffsetSec: 1.4
    }),
    Object.freeze({
      id: 'arm-master-outer',
      hubX: 640,
      hubY: 275,
      primaryRadius: 146,
      secondaryRadius: 34,
      primarySpeed: 1.18,
      secondarySpeed: -2.4,
      initialPrimaryAngle: Math.PI * 0.45,
      initialSecondaryAngle: Math.PI * 0.35,
      progradeDurationSec: 4.4,
      retrogradeDurationSec: 2.1,
      retrogradeMultiplier: -1.26,
      secondaryRetrogradeMultiplier: 1.48,
      retrogradeTorqueJolt: 0.28,
      continuousTorqueWeight: 0.14,
      initialPhaseOffsetSec: 2.9
    })
  ]),

  solenoids: Object.freeze([
    Object.freeze({
      id: 'solenoid-1',
      x: 425,
      y: 275,
      angle: 0,
      lane: 0,
      armId: null,
      armIds: Object.freeze(['arm-master-inner', 'arm-master-outer']),
      label: '1 / J',
      alignmentToleranceRad: 0.24,
      pulseDurationSec: 0.20,
      cooldownDurationSec: 0.22,
      recoilImpulse: -0.22
    }),
    Object.freeze({
      id: 'solenoid-2',
      x: 855,
      y: 275,
      angle: Math.PI,
      lane: 1,
      armId: null,
      armIds: Object.freeze(['arm-master-mid', 'arm-master-outer']),
      label: '2 / K',
      alignmentToleranceRad: 0.24,
      pulseDurationSec: 0.20,
      cooldownDurationSec: 0.22,
      recoilImpulse: 0.22
    }),
    Object.freeze({
      id: 'solenoid-3',
      x: 640,
      y: 136,
      angle: Math.PI * 0.5,
      lane: 2,
      armId: null,
      armIds: Object.freeze(['arm-master-inner', 'arm-master-mid']),
      label: '3 / L',
      alignmentToleranceRad: 0.24,
      pulseDurationSec: 0.20,
      cooldownDurationSec: 0.22,
      recoilImpulse: -0.18
    }),
    Object.freeze({
      id: 'solenoid-4',
      x: 640,
      y: 418,
      angle: -Math.PI * 0.5,
      lane: 3,
      armId: null,
      armIds: Object.freeze(['arm-master-mid', 'arm-master-outer']),
      label: '4 / U',
      alignmentToleranceRad: 0.24,
      pulseDurationSec: 0.20,
      cooldownDurationSec: 0.22,
      recoilImpulse: 0.18
    })
  ]),

  pinLockOptions: Object.freeze({
    syncMode: 'tiered'
  }),

  pinLocks: Object.freeze([
    // Lane 0 (Left arc)
    Object.freeze({ id: 'l5-left-1', x: 345, y: 210, lane: 0, order: 0, recoilImpulse: -0.17 }),
    Object.freeze({ id: 'l5-left-2', x: 375, y: 160, lane: 0, order: 1, recoilImpulse: -0.19 }),
    Object.freeze({ id: 'l5-left-3', x: 425, y: 125, lane: 0, order: 2, recoilImpulse: -0.21 }),

    // Lane 1 (Right arc)
    Object.freeze({ id: 'l5-right-1', x: 935, y: 210, lane: 1, order: 0, recoilImpulse: 0.17 }),
    Object.freeze({ id: 'l5-right-2', x: 905, y: 160, lane: 1, order: 1, recoilImpulse: 0.19 }),
    Object.freeze({ id: 'l5-right-3', x: 855, y: 125, lane: 1, order: 2, recoilImpulse: 0.21 }),

    // Lane 2 (Apex arc)
    Object.freeze({ id: 'l5-apex-1', x: 545, y: 86, lane: 2, order: 0, recoilImpulse: -0.16 }),
    Object.freeze({ id: 'l5-apex-2', x: 640, y: 74, lane: 2, order: 1, recoilImpulse: 0.18 }),
    Object.freeze({ id: 'l5-apex-3', x: 735, y: 86, lane: 2, order: 2, recoilImpulse: -0.20 }),

    // Lane 3 (Nadir arc)
    Object.freeze({ id: 'l5-nadir-1', x: 455, y: 435, lane: 3, order: 0, recoilImpulse: 0.16 }),
    Object.freeze({ id: 'l5-nadir-2', x: 640, y: 468, lane: 3, order: 1, recoilImpulse: -0.18 }),
    Object.freeze({ id: 'l5-nadir-3', x: 825, y: 435, lane: 3, order: 2, recoilImpulse: 0.20 })
  ]),

  rhythm: Object.freeze({
    bpm: 126,
    perfectWindowSec: 0.065,
    goodWindowSec: 0.125,
    pattern: Object.freeze([1, 1, 1, 0, 1, 1, 0, 1])
  }),

  balance: Object.freeze({
    PLAYER_TORQUE_RATE: 3.15,
    BEAM_DAMPING: 3.5,
    RESTORING_STIFFNESS: 1.3,
    GRAVITY_SLIDE_ACCEL: 595,
    CRYSTAL_FRICTION: 1.88,
    CRYSTAL_WEIGHT_TORQUE: 1.20,
    EDGE_DRAIN_RATE: 38,
    SAFE_ZONE_RATIO: 0.80
  }),

  hints: Object.freeze([
    'Master Convergence: Synchronize all 4 lanes (1/J, 2/K, 3/L, 4/U or Space/Click).',
    '126 BPM 8-beat phrase: anticipate rests and counter-balance continuously.',
    'Complete each 4-lane tier to stabilize crystal resonance.'
  ])
});
