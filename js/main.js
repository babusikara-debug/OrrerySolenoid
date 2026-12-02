/**
 * Application entry point for OrrerySolenoid.
 * Phase 04: Initializes CanvasManager and StateManager.
 */

import { CONFIG, GAME_STATES } from './config.js';
import { CanvasManager } from './core/canvasManager.js';
import { StateManager } from './core/stateManager.js';

let initialized = false;
let appContext = null;

/**
 * Bootstraps the application safely once DOM is ready.
 * @returns {{ canvasManager: CanvasManager, stateManager: StateManager } | null}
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
  canvasManager.beginFrame();

  const stateManager = new StateManager(GAME_STATES.MENU, CONFIG);

  // Keep canvas painted on resize until the main GameLoop (Phase 05) takes over rendering.
  canvasManager.onResize(() => {
    canvasManager.beginFrame();
  });

  initialized = true;
  appContext = { canvasManager, stateManager };
  return appContext;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp, { once: true });
  } else {
    initApp();
  }
}
