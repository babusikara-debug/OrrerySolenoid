/**
 * Central immutable configuration for OrrerySolenoid.
 * Tunable constants for canvas dimensions, visual palette,
 * game states, physics, epicycles, solenoids, rhythm, and controls.
 */

export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  WIN: 'WIN',
  LOSE: 'LOSE'
});

export const CONFIG = Object.freeze({
  GAME_TITLE: 'OrrerySolenoid',
  VERSION: '1.0.0',

  CANVAS: Object.freeze({
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,
    MAX_DPR: 2,
    BACKGROUND_COLOR: '#060a14'
  }),

  LOOP: Object.freeze({
    MAX_DELTA_SEC: 0.05,
    TARGET_FPS: 60
  }),

  PALETTE: Object.freeze({
    SPACE_DEEP: '#060a14',
    SPACE_NAVY: '#0c1428',
    SPACE_INDIGO: '#162244',
    BRASS_DARK: '#5c4116',
    BRASS_MID: '#b88933',
    BRASS_GOLD: '#e6c269',
    COPPER: '#a85b32',
    CRYSTAL_CORE: '#d9fbff',
    CRYSTAL_GLOW: '#42d4f4',
    CRYSTAL_ACCENT: '#8c6ff7',
    SUCCESS: '#5ce0a0',
    WARNING: '#f2b84b',
    DANGER: '#ef5b5b',
    TEXT_PRIMARY: '#f5ebd1',
    TEXT_MUTED: '#a6997a'
  }),

  BALANCE: Object.freeze({
    BEAM_HALF_LENGTH: 170,
    MAX_TILT_RAD: 0.42,
    PLAYER_TORQUE_RATE: 3.1,
    BEAM_DAMPING: 4.0,
    RESTORING_STIFFNESS: 1.6,
    GRAVITY_SLIDE_ACCEL: 480,
    CRYSTAL_FRICTION: 2.6,
    SAFE_ZONE_RATIO: 0.88,
    MAX_INTEGRITY: 100
  }),

  EPICYCLE: Object.freeze({
    RETROGRADE_WARNING_SEC: 1.2,
    RETROGRADE_TRANSITION_SEC: 0.45
  }),

  SOLENOID: Object.freeze({
    PULSE_DURATION_SEC: 0.25,
    COOLDOWN_SEC: 0.2,
    ALIGNMENT_TOLERANCE_RAD: 0.26
  }),

  RHYTHM: Object.freeze({
    DEFAULT_BPM: 84,
    PERFECT_WINDOW_SEC: 0.08,
    GOOD_WINDOW_SEC: 0.16
  }),

  INPUT: Object.freeze({
    TILT_LEFT: Object.freeze(['KeyA', 'ArrowLeft']),
    TILT_RIGHT: Object.freeze(['KeyD', 'ArrowRight']),
    TRIGGER_PRIMARY: Object.freeze(['Space', 'KeyJ', 'Digit1']),
    TRIGGER_SECONDARY: Object.freeze(['KeyK', 'Digit2']),
    TRIGGER_TERTIARY: Object.freeze(['KeyL', 'Digit3']),
    TRIGGER_QUATERNARY: Object.freeze(['KeyU', 'Digit4']),
    PAUSE: Object.freeze(['Escape', 'KeyP']),
    RESTART: Object.freeze(['KeyR'])
  }),

  AUDIO: Object.freeze({
    MASTER_VOLUME: 0.5,
    MUTED_BY_DEFAULT: false
  })
});
