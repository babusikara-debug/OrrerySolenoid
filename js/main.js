/**
 * Application entry point for OrrerySolenoid.
 * Phase 10: Integrates SolenoidSystem with epicycle alignment and balance recoil.
 */

import { CONFIG, GAME_STATES } from './config.js';
import { CanvasManager } from './core/canvasManager.js';
import { GameLoop } from './core/gameLoop.js';
import { StateManager } from './core/stateManager.js';
import { BackgroundRenderer } from './rendering/backgroundRenderer.js';
import { createPreviewScene, EntityRenderer } from './rendering/entityRenderer.js';
import { BalanceSystem } from './systems/balanceSystem.js';
import { EpicycleSystem } from './systems/epicycleSystem.js';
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
  const backgroundRenderer = new BackgroundRenderer(CONFIG);
  const entityRenderer = new EntityRenderer(CONFIG);
  const balanceSystem = new BalanceSystem(CONFIG);
  const epicycleSystem = new EpicycleSystem(CONFIG);
  const solenoidSystem = new SolenoidSystem(CONFIG);

  const runtime = {
    simulationTimeSec: 0,
    ambientTimeSec: 0,
    activeScene: null
  };

  /**
   * Triggers a solenoid coil while PLAYING and applies mechanical recoil to the beam.
   * @param {string | number} target
   * @returns {object}
   */
  const triggerSolenoid = (target) => {
    if (!stateManager.isPlaying()) {
      return { fired: false, reason: 'not_playing' };
    }
    const result = solenoidSystem.trigger(target);
    if (result.fired && result.recoilTorque) {
      balanceSystem.applyTorqueImpulse(result.recoilTorque);
    }
    return result;
  };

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

    const epiResult = epicycleSystem.update(dt);
    solenoidSystem.update(dt, epicycleSystem.getTipStates(), epicycleSystem.hubX, epicycleSystem.hubY);

    if (epiResult.torqueImpulse !== 0) {
      balanceSystem.applyTorqueImpulse(epiResult.torqueImpulse);
    }
    balanceSystem.update(dt, { externalTorque: epiResult.continuousTorque });
    // Subsequent phases (11–13) will connect pin-locks, input, and rhythm here.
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
          ...solenoidSystem.getRenderState(),
          ...balanceSystem.getRenderState()
        };

    entityRenderer.render(ctx, scene, runtime.ambientTimeSec);
    // Subsequent phases (17, 18) will draw HUD and VFX layers here.
  };

  const gameLoop = new GameLoop(update, render, CONFIG.LOOP.MAX_DELTA_SEC);

  const unsubscribeState = stateManager.subscribe((event) => {
    if (event.state === GAME_STATES.PLAYING) {
      if (event.isRestart || event.previousState === GAME_STATES.MENU || event.previousState === GAME_STATES.WIN || event.previousState === GAME_STATES.LOSE) {
        runtime.simulationTimeSec = 0;
        balanceSystem.reset();
        epicycleSystem.reset();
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
    gameLoop,
    backgroundRenderer,
    entityRenderer,
    balanceSystem,
    epicycleSystem,
    solenoidSystem,
    triggerSolenoid,
    runtime,
    unsubscribeState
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
  if (typeof appContext.unsubscribeState === 'function') {
    appContext.unsubscribeState();
  }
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
