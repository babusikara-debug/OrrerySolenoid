/**
 * Application entry point for OrrerySolenoid.
 * Phase 03: Initializes CanvasManager with DPR scaling and resize handling.
 */

import { CONFIG } from './config.js';
import { CanvasManager } from './core/canvasManager.js';

let initialized = false;
let appContext = null;

/**
 * Bootstraps the application safely once DOM is ready.
 * @returns {{ canvasManager: CanvasManager } | null}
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

  // Keep canvas painted on resize until the main GameLoop (Phase 05) takes over rendering.
  canvasManager.onResize(() => {
    canvasManager.beginFrame();
  });

  initialized = true;
  appContext = { canvasManager };
  return appContext;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp, { once: true });
  } else {
    initApp();
  }
}
