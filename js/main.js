/**
 * Application entry point for OrrerySolenoid.
 * Phase 08: Integrates BalanceSystem into the gameplay update and entity render pipeline.
 */

import { CONFIG, GAME_STATES } from './config.js';
import { CanvasManager } from './core/canvasManager.js';
import { GameLoop } from './core/gameLoop.js';
import { StateManager } from './core/stateManager.js';
import { BackgroundRenderer } from './rendering/backgroundRenderer.js';
import { createPreviewScene, EntityRenderer } from './rendering/entityRenderer.js';
import { BalanceSystem } from './systems/balanceSystem.js';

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

  const runtime = {
    simulationTimeSec: 0,
    ambientTimeSec: 0,
    activeScene: null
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
    balanceSystem.update(dt);
    // Subsequent phases (09–13) will update epicycles, solenoids, pin-locks, input, and rhythm here.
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
      : { ...baseScene, ...balanceSystem.getRenderState() };

    entityRenderer.render(ctx, scene, runtime.ambientTimeSec);
    // Subsequent phases (17, 18) will draw HUD and VFX layers here.
  };

  const gameLoop = new GameLoop(update, render, CONFIG.LOOP.MAX_DELTA_SEC);

  const unsubscribeState = stateManager.subscribe((event) => {
    if (event.state === GAME_STATES.PLAYING) {
      if (event.isRestart || event.previousState === GAME_STATES.MENU || event.previousState === GAME_STATES.WIN || event.previousState === GAME_STATES.LOSE) {
        runtime.simulationTimeSec = 0;
        balanceSystem.reset();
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
