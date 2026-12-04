/**
 * Level 4 – Retrograde Chaos configuration.
 * Features three planetary epicycle arms with staggered erratic reversals,
 * opposing primary/secondary direction flips, 3 opportunistic solenoid lanes,
 * syncopated 120 BPM timing, and advanced crystal balancing.
 */

export const LEVEL_4 = Object.freeze({
  id: 'level-4',
  number: 4,
  name: 'Retrograde Chaos',
  subtitle: 'Tri-Arm Reversal Storm',
  difficulty: 'Tempest',
  objective: 'Unlock 9 pin-locks across 3 lanes amid staggered retrograde reversals.',
  completionMessage: 'Retrograde storm weathered — chaotic planetary reversals tamed.',
  meta: '3 Chaotic Arms · 120 BPM · Shifting Rotations',
  description: 'Three planetary arms reverse unpredictably out of phase while swapping secondary spin. Counter heavy jolts and pulse open coils on the beat.',

  arms: Object.freeze([
    Object.freeze({
      id: 'arm-chaos-1',
      hubX: 640,
      hubY: 275,
      primaryRadius: 94,
      secondaryRadius: 36,
      primarySpeed: 1.38,
      secondarySpeed: -2.15,
      initialPrimaryAngle: Math.PI * 0.78,
      initialSecondaryAngle: Math.PI * 0.2,
      progradeDurationSec: 3.6,
      retrogradeDurationSec: 2.4,
      retrogradeMultiplier: -1.32,
      secondaryRetrogradeMultiplier: 1.45,
      retrogradeTorqueJolt: 0.30,
      continuousTorqueWeight: 0.14,
      initialPhaseOffsetSec: 0
    }),
    Object.freeze({
      id: 'arm-chaos-2',
      hubX: 640,
      hubY: 275,
      primaryRadius: 120,
      secondaryRadius: 40,
      primarySpeed: -1.24,
      secondarySpeed: 1.95,
      initialPrimaryAngle: -Math.PI * 0.28,
      initialSecondaryAngle: -Math.PI * 0.25,
      progradeDurationSec: 3.2,
      retrogradeDurationSec: 2.5,
      retrogradeMultiplier: -1.36,
      secondaryRetrogradeMultiplier: 1.38,
      retrogradeTorqueJolt: -0.32,
      continuousTorqueWeight: 0.15,
      initialPhaseOffsetSec: 1.6
    }),
    Object.freeze({
      id: 'arm-chaos-3',
      hubX: 640,
      hubY: 275,
      primaryRadius: 146,
      secondaryRadius: 34,
      primarySpeed: 1.12,
      secondarySpeed: -2.35,
      initialPrimaryAngle: Math.PI * 1.42,
      initialSecondaryAngle: Math.PI * 0.45,
      progradeDurationSec: 4.0,
      retrogradeDurationSec: 2.3,
      retrogradeMultiplier: -1.28,
      secondaryRetrogradeMultiplier: 1.5,
      retrogradeTorqueJolt: 0.26,
      continuousTorqueWeight: 0.13,
      initialPhaseOffsetSec: 3.1
    })
  ]),

  solenoids: Object.freeze([
    Object.freeze({
      id: 'solenoid-1',
      x: 420,
      y: 300,
      angle: -0.15,
      lane: 0,
      armId: null,
      armIds: Object.freeze(['arm-chaos-1', 'arm-chaos-3']),
      label: '1 / J',
      alignmentToleranceRad: 0.27,
      pulseDurationSec: 0.21,
      cooldownDurationSec: 0.20,
      recoilImpulse: -0.22
    }),
    Object.freeze({
      id: 'solenoid-2',
      x: 860,
      y: 300,
      angle: Math.PI + 0.15,
      lane: 1,
      armId: null,
      armIds: Object.freeze(['arm-chaos-2', 'arm-chaos-3']),
      label: '2 / K',
      alignmentToleranceRad: 0.27,
      pulseDurationSec: 0.21,
      cooldownDurationSec: 0.20,
      recoilImpulse: 0.22
    }),
    Object.freeze({
      id: 'solenoid-3',
      x: 640,
      y: 138,
      angle: Math.PI * 0.5,
      lane: 2,
      armId: null,
      armIds: Object.freeze(['arm-chaos-1', 'arm-chaos-2']),
      label: '3 / L',
      alignmentToleranceRad: 0.27,
      pulseDurationSec: 0.21,
      cooldownDurationSec: 0.20,
      recoilImpulse: -0.18
    })
  ]),

  pinLockOptions: Object.freeze({
    syncMode: 'sequential'
  }),

  pinLocks: Object.freeze([
    Object.freeze({ id: 'l4-left-1', x: 336, y: 215, lane: 0, order: 0, recoilImpulse: -0.17 }),
    Object.freeze({ id: 'l4-left-2', x: 372, y: 160, lane: 0, order: 1, recoilImpulse: -0.19 }),
    Object.freeze({ id: 'l4-left-3', x: 422, y: 122, lane: 0, order: 2, recoilImpulse: -0.21 }),

    Object.freeze({ id: 'l4-right-1', x: 944, y: 215, lane: 1, order: 0, recoilImpulse: 0.17 }),
    Object.freeze({ id: 'l4-right-2', x: 908, y: 160, lane: 1, order: 1, recoilImpulse: 0.19 }),
    Object.freeze({ id: 'l4-right-3', x: 858, y: 122, lane: 1, order: 2, recoilImpulse: 0.21 }),

    Object.freeze({ id: 'l4-apex-1', x: 545, y: 84, lane: 2, order: 0, recoilImpulse: 0.16 }),
    Object.freeze({ id: 'l4-apex-2', x: 640, y: 72, lane: 2, order: 1, recoilImpulse: -0.18 }),
    Object.freeze({ id: 'l4-apex-3', x: 735, y: 84, lane: 2, order: 2, recoilImpulse: 0.20 })
  ]),

  rhythm: Object.freeze({
    bpm: 120,
    perfectWindowSec: 0.068,
    goodWindowSec: 0.132,
    pattern: Object.freeze([1, 1, 0, 1])
  }),

  balance: Object.freeze({
    PLAYER_TORQUE_RATE: 3.15,
    BEAM_DAMPING: 3.55,
    RESTORING_STIFFNESS: 1.35,
    GRAVITY_SLIDE_ACCEL: 575,
    CRYSTAL_FRICTION: 1.95,
    CRYSTAL_WEIGHT_TORQUE: 1.14,
    EDGE_DRAIN_RATE: 36,
    SAFE_ZONE_RATIO: 0.81
  }),

  hints: Object.freeze([
    'Retrograde Chaos: 3 staggered arms whip in reverse — brace for sudden jolts!',
    'Any arm can energize 1/J, 2/K, or 3/L as directions flip.',
    '120 BPM syncopated beat: watch the center diamond for rest beats.'
  ])
});
