/**
 * Application entry point for OrrerySolenoid (v2.0.0).
 * Coordinates the five-level runtime loop, progression/unlock state,
 * physics/rhythm systems, audio/VFX feedback, and DOM UI overlays.
 */

import { CONFIG, GAME_STATES } from './config.js';
import { CanvasManager } from './core/canvasManager.js';
import { GameLoop } from './core/gameLoop.js';
import { InputHandler } from './core/inputHandler.js';
import { StateManager } from './core/stateManager.js';
import { LEVEL_1 } from './levels/level1.js';
import { LEVEL_2 } from './levels/level2.js';
import { LEVEL_3 } from './levels/level3.js';
import { LEVEL_4 } from './levels/level4.js';
import { LEVEL_5 } from './levels/level5.js';
import { assertValidLevel } from './levels/levelSchema.js';
import { BackgroundRenderer } from './rendering/backgroundRenderer.js';
import { createPreviewScene, EntityRenderer } from './rendering/entityRenderer.js';
import { HudRenderer } from './rendering/hudRenderer.js';
import { UiOverlay } from './rendering/uiOverlay.js';
import { AudioVfxSystem } from './systems/audioVfxSystem.js';
import { BalanceSystem } from './systems/balanceSystem.js';
import { EpicycleSystem } from './systems/epicycleSystem.js';
import { PinLockSystem } from './systems/pinLockSystem.js';
import { RhythmSystem } from './systems/rhythmSystem.js';
import { SolenoidSystem } from './systems/solenoidSystem.js';

let initialized = false;
let appContext = null;

/**
 * Bootstraps the application safely once DOM is ready.
 * @returns {object | null}
 */
export function initApp() {
  if (initialized) {
    return appContext;
  }

  if (typeof document === 'undefined') {
    return null;
  }

  document.title = CONFIG.GAME_TITLE;

  const canvasElement = document.getElementById('game-canvas');
  if (!canvasElement) {
    throw new Error('Missing #game-canvas element in index.html.');
  }

  const canvasManager = new CanvasManager(canvasElement, CONFIG);
  canvasManager.init();

  const stateManager = new StateManager(GAME_STATES.MENU, CONFIG);
  const inputHandler = new InputHandler(canvasManager, CONFIG);
  inputHandler.init();

  const backgroundRenderer = new BackgroundRenderer(CONFIG);
  const entityRenderer = new EntityRenderer(CONFIG);
  const hudRenderer = new HudRenderer(CONFIG);
  const balanceSystem = new BalanceSystem(CONFIG);
  const epicycleSystem = new EpicycleSystem(CONFIG);
  const solenoidSystem = new SolenoidSystem(CONFIG);
  const pinLockSystem = new PinLockSystem(CONFIG);
  const rhythmSystem = new RhythmSystem(CONFIG);
  const audioVfxSystem = new AudioVfxSystem(CONFIG);

  const levels = new Map([
    [1, assertValidLevel(LEVEL_1)],
    [2, assertValidLevel(LEVEL_2)],
    [3, assertValidLevel(LEVEL_3)],
    [4, assertValidLevel(LEVEL_4)],
    [5, assertValidLevel(LEVEL_5)]
  ]);

  const runtime = {
    simulationTimeSec: 0,
    ambientTimeSec: 0,
    pointerTiltInput: 0,
    muted: audioVfxSystem.muted,
    currentLevel: levels.get(1),
    activeScene: null
  };

  /**
   * Builds a snapshot of run metrics for win/lose screens.
   */
  const buildRunSummary = () => {
    const progress = pinLockSystem.getProgress();
    const rhythm = rhythmSystem.getHudState();
    const nextLevel = levels.get(runtime.currentLevel.number + 1) || null;
    return {
      levelNumber: runtime.currentLevel.number,
      levelName: runtime.currentLevel.name,
      difficulty: runtime.currentLevel.difficulty || '',
      objective: runtime.currentLevel.objective || '',
      elapsedSec: Number(runtime.simulationTimeSec.toFixed(2)),
      integrity: Math.round(balanceSystem.crystal.integrity),
      unlockedCount: progress.unlockedCount,
      totalCount: progress.totalCount,
      bestStreak: rhythm.bestStreak,
      rhythmStats: { ...rhythm.stats },
      hasNextLevel: Boolean(nextLevel),
      nextLevelName: nextLevel ? nextLevel.name : ''
    };
  };

  /**
   * Evaluates terminal win/lose conditions while PLAYING.
   * Crystal failure takes precedence over simultaneous pin-lock completion.
   * @returns {string | null} Resulting state if transitioned, else null
   */
  const evaluateRunOutcome = () => {
    if (!stateManager.isPlaying()) {
      return null;
    }

    if (balanceSystem.isFailed()) {
      const reason = balanceSystem.crystal.failureReason || 'Crystal stability lost';
      stateManager.lose(reason, buildRunSummary());
      return GAME_STATES.LOSE;
    }

    if (pinLockSystem.isAllUnlocked()) {
      const reason = runtime.currentLevel.completionMessage
        || `All ${pinLockSystem.locks.length} pin-locks harmonized`;
      stateManager.win({
        reason,
        ...buildRunSummary()
      });
      return GAME_STATES.WIN;
    }

    return null;
  };

  /**
   * Loads and resets all gameplay systems for the requested level number.
   * @param {number} [levelNumber=1]
   * @returns {object}
   */
  const loadLevel = (levelNumber = 1) => {
    const level = levels.get(levelNumber) || levels.get(1);
    runtime.currentLevel = level;
    runtime.simulationTimeSec = 0;

    audioVfxSystem.clearEffects();
    balanceSystem.reset(level.balance);
    epicycleSystem.reset(level.arms);
    pinLockSystem.reset(level.pinLocks, level.pinLockOptions || {});
    rhythmSystem.reset(level.rhythm);
    solenoidSystem.reset(level.solenoids, epicycleSystem.hubX, epicycleSystem.hubY);
    solenoidSystem.update(0, epicycleSystem.getTipStates(), epicycleSystem.hubX, epicycleSystem.hubY);

    return level;
  };

  /**
   * Advances to the next available level or returns to MENU if none remains.
   * @returns {boolean}
   */
  const startNextLevel = () => {
    const nextNumber = stateManager.selectedLevel + 1;
    if (levels.has(nextNumber)) {
      return stateManager.startLevel(nextNumber);
    }
    return stateManager.returnToMenu();
  };

  const overlayElement = document.getElementById('ui-overlay');
  let uiOverlay = null;

  const syncOverlay = () => {
    if (!uiOverlay) {
      return;
    }
    uiOverlay.render({
      state: stateManager.currentState,
      levels: Array.from(levels.values()),
      unlockedLevels: Array.from(stateManager.unlockedLevels).sort((a, b) => a - b),
      completedLevels: Array.from(stateManager.completedLevels).sort((a, b) => a - b),
      outcome: stateManager.outcome,
      currentLevel: runtime.currentLevel,
      attemptCount: stateManager.attemptCount,
      muted: runtime.muted
    });
  };

  if (overlayElement) {
    uiOverlay = new UiOverlay(overlayElement, {
      onStartLevel: (levelNum) => {
        if (!stateManager.isLevelUnlocked(levelNum)) {
          return;
        }
        audioVfxSystem.unlockAudio();
        stateManager.startLevel(levelNum);
      },
      onResume: () => {
        audioVfxSystem.unlockAudio();
        audioVfxSystem.onUiClick();
        stateManager.resume();
      },
      onPause: () => {
        audioVfxSystem.onUiClick();
        stateManager.pause();
      },
      onRestart: () => {
        audioVfxSystem.unlockAudio();
        stateManager.restartLevel();
      },
      onNextLevel: () => {
        audioVfxSystem.unlockAudio();
        startNextLevel();
      },
      onReturnMenu: () => {
        audioVfxSystem.onUiClick();
        stateManager.returnToMenu();
      },
      onToggleMute: () => {
        runtime.muted = audioVfxSystem.toggleMute();
        if (!runtime.muted) {
          audioVfxSystem.unlockAudio();
          audioVfxSystem.onUiClick();
        }
        syncOverlay();
      }
    });
    uiOverlay.init();
  }

  /**
   * Triggers a solenoid coil while PLAYING, grades rhythmic timing, evaluates
   * pin-lock activation, emits VFX/audio cues, and checks run outcome.
   * @param {string | number} target
   * @returns {object}
   */
  const triggerSolenoid = (target) => {
    if (!stateManager.isPlaying()) {
      return { fired: false, reason: 'not_playing' };
    }
    const result = solenoidSystem.trigger(target);
    if (!result.fired) {
      return result;
    }

    audioVfxSystem.onSolenoidFired(result);

    if (result.recoilTorque) {
      balanceSystem.applyTorqueImpulse(result.recoilTorque);
    }

    const rhythmResult = rhythmSystem.evaluateHit(result.lane);
    const lockResult = pinLockSystem.attemptActivate({
      lane: result.lane,
      aligned: result.aligned,
      rhythmGrade: rhythmResult.grade
    });

    if (lockResult.activated) {
      const targetLock = pinLockSystem.locks.find((l) => l.id === lockResult.lockId);
      audioVfxSystem.onLockActivated({
        fromX: result.x,
        fromY: result.y,
        toX: targetLock?.x ?? result.x,
        toY: targetLock?.y ?? result.y,
        grade: rhythmResult.grade,
        streak: rhythmResult.streak
      });
    } else if (lockResult.shockDamage > 0) {
      const misfireLabel = lockResult.reason === 'off_beat' ? 'OFF BEAT' : 'MISFIRE';
      audioVfxSystem.onMisfire(result.x, result.y, misfireLabel);
    } else if (lockResult.reason === 'awaiting_sync') {
      audioVfxSystem.onNotice(result.x, result.y, 'SYNC OTHER LANES');
    }

    if (lockResult.recoilImpulse) {
      balanceSystem.applyTorqueImpulse(lockResult.recoilImpulse);
    }
    if (lockResult.shockDamage > 0) {
      const reason = lockResult.reason === 'off_beat'
        ? 'Off-beat solenoid pulse jarred the crystal'
        : 'Solenoid misfire jarred the crystal';
      balanceSystem.applyShockDamage(lockResult.shockDamage, reason);
    }
    if (lockResult.crystalBonus > 0) {
      balanceSystem.stabilizeCrystal(lockResult.crystalBonus);
    }

    const outcome = evaluateRunOutcome();

    return {
      ...result,
      rhythmResult,
      lockResult,
      outcome
    };
  };

  const setCursor = (cursorValue) => {
    if (canvasElement.style) {
      canvasElement.style.cursor = cursorValue;
    }
  };

  const unsubscribeInput = inputHandler.onAction((action) => {
    switch (action.type) {
      case 'triggerPrimary': {
        audioVfxSystem.unlockAudio();
        if (!stateManager.isPlaying()) {
          return;
        }
        const preferred = action.code === 'Space'
          ? (solenoidSystem.solenoids.find((s) => s.aligned && pinLockSystem.getActiveLock(s.lane))?.id
            ?? solenoidSystem.solenoids.find((s) => s.aligned)?.id
            ?? 0)
          : 0;
        triggerSolenoid(preferred);
        break;
      }
      case 'triggerSecondary': {
        audioVfxSystem.unlockAudio();
        if (stateManager.isPlaying()) {
          triggerSolenoid(1);
        }
        break;
      }
      case 'triggerTertiary': {
        audioVfxSystem.unlockAudio();
        if (stateManager.isPlaying()) {
          triggerSolenoid(2);
        }
        break;
      }
      case 'triggerQuaternary': {
        audioVfxSystem.unlockAudio();
        if (stateManager.isPlaying()) {
          triggerSolenoid(3);
        }
        break;
      }
      case 'pause': {
        stateManager.togglePause();
        break;
      }
      case 'restart': {
        if (!stateManager.isMenu()) {
          stateManager.restartLevel();
        }
        break;
      }
      case 'pointerMove': {
        if (stateManager.isPlaying() && action.inside) {
          const hovered = solenoidSystem.setHoverAt(action.x, action.y);
          setCursor(hovered ? 'pointer' : 'default');
        } else {
          solenoidSystem.setHoverAt(null, null);
          setCursor('default');
        }
        break;
      }
      case 'pointerDown': {
        audioVfxSystem.unlockAudio();
        if (!stateManager.isPlaying() || !action.inside) {
          return;
        }
        const hitSolenoid = solenoidSystem.getSolenoidAt(action.x, action.y);
        if (hitSolenoid) {
          triggerSolenoid(hitSolenoid.id);
        } else if (action.y >= 500 && action.y <= 660) {
          runtime.pointerTiltInput = action.x < balanceSystem.beam.x ? -1 : 1;
        }
        break;
      }
      case 'pointerUp': {
        runtime.pointerTiltInput = 0;
        break;
      }
      default:
        break;
    }
  });

  /**
   * Advances ambient sky motion, VFX animations (except while paused), and gameplay while PLAYING.
   * @param {number} dt
   */
  const update = (dt) => {
    if (!stateManager.isPaused()) {
      runtime.ambientTimeSec += dt;
      audioVfxSystem.update(dt);
    }
    if (!stateManager.isPlaying()) {
      return;
    }
    runtime.simulationTimeSec += dt;

    const rhythmTick = rhythmSystem.update(dt);
    if (rhythmTick.beatTicked) {
      audioVfxSystem.onBeatTick(rhythmTick.isActiveBeat, epicycleSystem.hubX, epicycleSystem.hubY);
    }

    const epiResult = epicycleSystem.update(dt);
    for (const ev of epiResult.events) {
      audioVfxSystem.onRetrogradeShift(ev.enteringRetrograde, epicycleSystem.hubX, epicycleSystem.hubY);
    }

    solenoidSystem.update(dt, epicycleSystem.getTipStates(), epicycleSystem.hubX, epicycleSystem.hubY);
    pinLockSystem.update(dt);

    if (epiResult.torqueImpulse !== 0) {
      balanceSystem.applyTorqueImpulse(epiResult.torqueImpulse);
    }

    const keyboardTilt = inputHandler.getTiltInput();
    const tiltInput = keyboardTilt !== 0 ? keyboardTilt : runtime.pointerTiltInput;
    balanceSystem.update(dt, {
      tiltInput,
      externalTorque: epiResult.continuousTorque
    });

    evaluateRunOutcome();
  };

  /**
   * Renders the current frame to the logical 1280x720 canvas.
   */
  const render = () => {
    canvasManager.beginFrame();
    const ctx = canvasManager.getContext();

    const shake = audioVfxSystem.getCameraOffset();
    ctx.save();
    if (shake.x !== 0 || shake.y !== 0) {
      ctx.translate(shake.x, shake.y);
    }

    const activeLevelNumber = stateManager.isMenu() ? 0 : runtime.currentLevel.number;
    backgroundRenderer.render(ctx, runtime.ambientTimeSec, activeLevelNumber);

    const scene = stateManager.isMenu()
      ? (runtime.activeScene || createPreviewScene(runtime.ambientTimeSec, CONFIG))
      : {
          ...epicycleSystem.getRenderState(),
          ...pinLockSystem.getRenderState(),
          ...solenoidSystem.getRenderState(),
          ...balanceSystem.getRenderState(),
          levelNumber: runtime.currentLevel.number
        };

    entityRenderer.render(ctx, scene, runtime.ambientTimeSec);
    audioVfxSystem.render(ctx);
    ctx.restore();

    if (!stateManager.isMenu()) {
      hudRenderer.render(ctx, {
        level: runtime.currentLevel,
        elapsedSec: runtime.simulationTimeSec,
        pinLocks: pinLockSystem.getProgress(),
        balance: balanceSystem.getTelemetry(),
        retrograde: epicycleSystem.getRetrogradeStatus(),
        rhythm: rhythmSystem.getHudState()
      }, runtime.ambientTimeSec);
    }
  };

  const gameLoop = new GameLoop(update, render, CONFIG.LOOP.MAX_DELTA_SEC);

  const unsubscribeState = stateManager.subscribe((event) => {
    runtime.pointerTiltInput = 0;
    solenoidSystem.setHoverAt(null, null);
    setCursor('default');

    if (event.state !== GAME_STATES.PLAYING) {
      inputHandler.clearPressedState();
    }

    if (event.state === GAME_STATES.WIN) {
      audioVfxSystem.onWin(balanceSystem.beam.x + balanceSystem.crystal.offset, balanceSystem.beam.y - 24);
    } else if (event.state === GAME_STATES.LOSE) {
      audioVfxSystem.onLose(balanceSystem.beam.x + balanceSystem.crystal.offset, balanceSystem.beam.y - 24);
    } else if (event.state === GAME_STATES.MENU) {
      audioVfxSystem.clearEffects();
    }

    if (event.state === GAME_STATES.PLAYING) {
      if (typeof document !== 'undefined' && typeof document.activeElement?.blur === 'function') {
        document.activeElement.blur();
      }
      if (event.isRestart || event.previousState === GAME_STATES.MENU || event.previousState === GAME_STATES.WIN || event.previousState === GAME_STATES.LOSE) {
        loadLevel(event.levelNumber);
        audioVfxSystem.onLevelStart(runtime.currentLevel);
      }
      gameLoop.resetTime();
    }

    syncOverlay();
  });

  canvasManager.onResize(() => {
    render();
  });

  syncOverlay();
  render();
  gameLoop.start();

  initialized = true;
  appContext = {
    canvasManager,
    stateManager,
    inputHandler,
    gameLoop,
    backgroundRenderer,
    entityRenderer,
    hudRenderer,
    uiOverlay,
    audioVfxSystem,
    balanceSystem,
    epicycleSystem,
    solenoidSystem,
    pinLockSystem,
    rhythmSystem,
    levels,
    loadLevel,
    startNextLevel,
    evaluateRunOutcome,
    triggerSolenoid,
    syncOverlay,
    runtime,
    unsubscribeState,
    unsubscribeInput
  };
  return appContext;
}

/**
 * Cleanly stops the loop and releases listeners/resources.
 */
export function destroyApp() {
  if (!initialized || !appContext) {
    return;
  }

  appContext.gameLoop.destroy();
  if (typeof appContext.unsubscribeInput === 'function') {
    appContext.unsubscribeInput();
  }
  if (typeof appContext.unsubscribeState === 'function') {
    appContext.unsubscribeState();
  }
  if (appContext.uiOverlay) {
    appContext.uiOverlay.destroy();
  }
  appContext.audioVfxSystem.destroy();
  appContext.inputHandler.destroy();
  appContext.stateManager.destroy();
  appContext.canvasManager.destroy();

  appContext = null;
  initialized = false;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp, { once: true });
  } else {
    initApp();
  }
}
