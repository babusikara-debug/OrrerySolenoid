/**
 * Game state management module.
 * Scheduled for Phase 04: MENU, PLAYING, PAUSED, WIN, LOSE transitions and level selection.
 */

import { GAME_STATES } from '../config.js';

export class StateManager {
  constructor(initialState = GAME_STATES.MENU) {
    this.currentState = initialState;
  }
}
