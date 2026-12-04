/**
 * Level 3 – Triple Synchronization configuration.
 * Introduces three interconnected solenoid coils, tiered triad synchronization
 * across 9 pin-locks, syncopated 114 BPM phrasing, and dual counter-sweeping arms.
 */

export const LEVEL_3 = Object.freeze({
  id: 'level-3',
  number: 3,
  name: 'Triple Synchronization',
  subtitle: 'Interconnected Triad Network',
  difficulty: 'Harmonic',
  objective: 'Synchronize 3 triad tiers (9 pin-locks) across Left, Right, and Apex coils.',
  completionMessage: 'Triad network synchronized — all three harmonic tiers aligned.',
  meta: '3 Sync Lanes · 114 BPM · Triad Tiered Locks',
  description: 'Synchronize three interconnected solenoids across Left, Right, and Apex lanes. Complete each triad tier to unlock the next.',

  arms: Object.freeze([
    Object.freeze({
      id: 'arm-triad-left',
      hubX: 640,
      hubY: 275,
      primaryRadius: 108,
      secondaryRadius: 42,
      primarySpeed: 1.28,
      secondarySpeed: -1.95,
      initialPrimaryAngle: Math.PI * 0.72,
      initialSecondaryAngle: Math.PI * 0.15,
      progradeDurationSec: 5.2,
      retrogradeDurationSec: 2.6,
      retrogradeMultiplier: -1.15,
      retrogradeTorqueJolt: 0.26,
      continuousTorqueWeight: 0.14,
      initialPhaseOffsetSec: 0
    }),
    Object.freeze({
      id: 'arm-triad-right',
      hubX: 640,
      hubY: 275,
      primaryRadius: 132,
      secondaryRadius: 44,
      primarySpeed: -1.18,
      secondarySpeed: 1.80,
      initialPrimaryAngle: -Math.PI * 0.32,
      initialSecondaryAngle: -Math.PI * 0.18,
      progradeDurationSec: 4.8,
      retrogradeDurationSec: 2.5,
      retrogradeMultiplier: -1.18,
      retrogradeTorqueJolt: -0.26,
      continuousTorqueWeight: 0.14,
      initialPhaseOffsetSec: 1.8
    })
  ]),

  solenoids: Object.freeze([
    Object.freeze({
      id: 'solenoid-1',
      x: 430,
      y: 315,
      angle: -0.20,
      lane: 0,
      armId: 'arm-triad-left',
      label: '1 / J',
      alignmentToleranceRad: 0.30,
      pulseDurationSec: 0.22,
      cooldownDurationSec: 0.20,
      recoilImpulse: -0.20
    }),
    Object.freeze({
      id: 'solenoid-2',
      x: 850,
      y: 315,
      angle: Math.PI + 0.20,
      lane: 1,
      armId: 'arm-triad-right',
      label: '2 / K',
      alignmentToleranceRad: 0.30,
      pulseDurationSec: 0.22,
      cooldownDurationSec: 0.20,
      recoilImpulse: 0.20
    }),
    Object.freeze({
      id: 'solenoid-3',
      x: 640,
      y: 136,
      angle: Math.PI * 0.5,
      lane: 2,
      armId: null,
      armIds: Object.freeze(['arm-triad-left', 'arm-triad-right']),
      label: '3 / L',
      alignmentToleranceRad: 0.29,
      pulseDurationSec: 0.22,
      cooldownDurationSec: 0.20,
      recoilImpulse: 0.16
    })
  ]),

  pinLockOptions: Object.freeze({
    syncMode: 'tiered'
  }),

  pinLocks: Object.freeze([
    // Lane 0 (Left triad arc)
    Object.freeze({ id: 'l3-left-1', x: 340, y: 215, lane: 0, order: 0, recoilImpulse: -0.15 }),
    Object.freeze({ id: 'l3-left-2', x: 375, y: 162, lane: 0, order: 1, recoilImpulse: -0.17 }),
    Object.freeze({ id: 'l3-left-3', x: 425, y: 125, lane: 0, order: 2, recoilImpulse: -0.19 }),

    // Lane 1 (Right triad arc)
    Object.freeze({ id: 'l3-right-1', x: 940, y: 215, lane: 1, order: 0, recoilImpulse: 0.15 }),
    Object.freeze({ id: 'l3-right-2', x: 905, y: 162, lane: 1, order: 1, recoilImpulse: 0.17 }),
    Object.freeze({ id: 'l3-right-3', x: 855, y: 125, lane: 1, order: 2, recoilImpulse: 0.19 }),

    // Lane 2 (Apex triad arc)
    Object.freeze({ id: 'l3-apex-1', x: 545, y: 86, lane: 2, order: 0, recoilImpulse: -0.14 }),
    Object.freeze({ id: 'l3-apex-2', x: 640, y: 74, lane: 2, order: 1, recoilImpulse: 0.16 }),
    Object.freeze({ id: 'l3-apex-3', x: 735, y: 86, lane: 2, order: 2, recoilImpulse: -0.18 })
  ]),

  rhythm: Object.freeze({
    bpm: 114,
    perfectWindowSec: 0.072,
    goodWindowSec: 0.14,
    pattern: Object.freeze([1, 1, 1, 0])
  }),

  balance: Object.freeze({
    PLAYER_TORQUE_RATE: 3.15,
    BEAM_DAMPING: 3.65,
    RESTORING_STIFFNESS: 1.4,
    GRAVITY_SLIDE_ACCEL: 545,
    CRYSTAL_FRICTION: 2.05,
    CRYSTAL_WEIGHT_TORQUE: 1.08,
    EDGE_DRAIN_RATE: 34,
    SAFE_ZONE_RATIO: 0.83
  }),

  hints: Object.freeze([
    'Triad Sync: Unlock 1 lock per lane (1/J, 2/K, 3/L) to advance each tier.',
    'Both arms feed all three interconnected solenoids — watch for 3-beat triad bursts!',
    'Syncing a full tier stabilizes crystal resonance (+5%).'
  ])
});
