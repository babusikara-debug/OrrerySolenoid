/**
 * Application entry point for OrrerySolenoid.
 * Phase 05: Wires CanvasManager, StateManager, and GameLoop.
 */

import { CONFIG, GAME_STATES } from './config.js';
import { CanvasManager } from './core/canvasManager.js';
import { GameLoop } from './core/gameLoop.js';
import { StateManager } from './core/stateManager.js';

let initialized = false;
let appContext = null;

/**
 * Bootstraps the application safely once DOM is ready.
 * @returns {{ canvasManager: CanvasManager, stateManager: StateManager, gameLoop: GameLoop } | null}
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

  const runtime = {
    simulationTimeSec: 0
  };

  /**
   * Advances active gameplay simulation only while PLAYING.
   * @param {number} dt
   */
  const update = (dt) => {
    if (!stateManager.isPlaying()) {
      return;
    }
    runtime.simulationTimeSec += dt;
    // Subsequent phases (08–13) will update physics, epicycles, solenoids, pin-locks, and rhythm here.
  };

  /**
   * Renders the current frame to the logical 1280x720 canvas.
   */
  const render = () => {
    canvasManager.beginFrame();
    // Subsequent phases (06, 07, 17, 18) will draw background, entities, HUD, and VFX here.
  };

  const gameLoop = new GameLoop(update, render, CONFIG.LOOP.MAX_DELTA_SEC);

  const unsubscribeState = stateManager.subscribe((event) => {
    if (event.state === GAME_STATES.PLAYING) {
      if (event.isRestart || event.previousState === GAME_STATES.MENU || event.previousState === GAME_STATES.WIN || event.previousState === GAME_STATES.LOSE) {
        runtime.simulationTimeSec = 0;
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
