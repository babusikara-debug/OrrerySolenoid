/**
 * Application entry point for OrrerySolenoid.
 * Phase 13: Integrates RhythmSystem beat clock and timing window grading into gameplay.
 */

import { CONFIG, GAME_STATES } from './config.js';
import { CanvasManager } from './core/canvasManager.js';
import { GameLoop } from './core/gameLoop.js';
import { InputHandler } from './core/inputHandler.js';
import { StateManager } from './core/stateManager.js';
import { BackgroundRenderer } from './rendering/backgroundRenderer.js';
import { createPreviewScene, EntityRenderer } from './rendering/entityRenderer.js';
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
  const balanceSystem = new BalanceSystem(CONFIG);
  const epicycleSystem = new EpicycleSystem(CONFIG);
  const solenoidSystem = new SolenoidSystem(CONFIG);
  const pinLockSystem = new PinLockSystem(CONFIG);
  const rhythmSystem = new RhythmSystem(CONFIG);

  const runtime = {
    simulationTimeSec: 0,
    ambientTimeSec: 0,
    pointerTiltInput: 0,
    activeScene: null
  };

  /**
   * Triggers a solenoid coil while PLAYING, grades rhythmic timing, evaluates
   * pin-lock activation, and applies mechanical recoil or crystal shock/bonus.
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

    if (result.recoilTorque) {
      balanceSystem.applyTorqueImpulse(result.recoilTorque);
    }

    const rhythmResult = rhythmSystem.evaluateHit(result.lane);
    const lockResult = pinLockSystem.attemptActivate({
      lane: result.lane,
      aligned: result.aligned,
      rhythmGrade: rhythmResult.grade
    });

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

    return {
      ...result,
      rhythmResult,
      lockResult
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
        if (!stateManager.isPlaying()) {
          return;
        }
        const preferred = action.code === 'Space'
          ? (solenoidSystem.solenoids.find((s) => s.aligned)?.id ?? 0)
          : 0;
        triggerSolenoid(preferred);
        break;
      }
      case 'triggerSecondary': {
        if (stateManager.isPlaying()) {
          triggerSolenoid(1);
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
   * Advances ambient sky motion (except while paused) and active gameplay while PLAYING.
   * @param {number} dt
   */
  const update = (dt) => {
    if (!stateManager.isPaused()) {
      runtime.ambientTimeSec += dt;
    }
    if (!stateManager.isPlaying()) {
      return;
    }
    runtime.simulationTimeSec += dt;

    rhythmSystem.update(dt);
    const epiResult = epicycleSystem.update(dt);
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
    // Phases 14–16 will load level configs and evaluate win/lose transitions here.
  };

  /**
   * Renders the current frame to the logical 1280x720 canvas.
   */
  const render = () => {
    canvasManager.beginFrame();
    const ctx = canvasManager.getContext();
    backgroundRenderer.render(ctx, runtime.ambientTimeSec);

    const baseScene = runtime.activeScene || createPreviewScene(runtime.ambientTimeSec, CONFIG);
    const scene = stateManager.isMenu()
      ? baseScene
      : {
          ...baseScene,
          ...epicycleSystem.getRenderState(),
          ...pinLockSystem.getRenderState(),
          ...solenoidSystem.getRenderState(),
          ...balanceSystem.getRenderState()
        };

    entityRenderer.render(ctx, scene, runtime.ambientTimeSec);
    // Subsequent phases (17, 18) will draw HUD and VFX layers here.
  };

  const gameLoop = new GameLoop(update, render, CONFIG.LOOP.MAX_DELTA_SEC);

  const unsubscribeState = stateManager.subscribe((event) => {
    runtime.pointerTiltInput = 0;
    solenoidSystem.setHoverAt(null, null);
    setCursor('default');

    if (event.state !== GAME_STATES.PLAYING) {
      inputHandler.clearPressedState();
    }

    if (event.state === GAME_STATES.PLAYING) {
      if (event.isRestart || event.previousState === GAME_STATES.MENU || event.previousState === GAME_STATES.WIN || event.previousState === GAME_STATES.LOSE) {
        runtime.simulationTimeSec = 0;
        balanceSystem.reset();
        epicycleSystem.reset();
        pinLockSystem.reset();
        rhythmSystem.reset();
        solenoidSystem.reset(undefined, epicycleSystem.hubX, epicycleSystem.hubY);
        solenoidSystem.update(0, epicycleSystem.getTipStates(), epicycleSystem.hubX, epicycleSystem.hubY);
      }
      gameLoop.resetTime();
    }
  });

  canvasManager.onResize(() => {
    render();
  });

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
    balanceSystem,
    epicycleSystem,
    solenoidSystem,
    pinLockSystem,
    rhythmSystem,
    triggerSolenoid,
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
