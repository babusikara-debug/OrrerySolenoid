/**
 * Application entry point for OrrerySolenoid.
 * Phase 02: Configuration & structural entry stub.
 * Subsequent phases will wire canvas, state management, loop, input, and gameplay systems here.
 */

import { CONFIG } from './config.js';

let initialized = false;

/**
 * Bootstraps the application safely once DOM is ready.
 */
export function initApp() {
  if (initialized) {
    return;
  }
  initialized = true;

  // Phase 03+ will attach CanvasManager, StateManager, GameLoop, and InputHandler.
  if (typeof document !== 'undefined') {
    document.title = CONFIG.GAME_TITLE;
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp, { once: true });
  } else {
    initApp();
  }
}
