/**
 * Game state management module for OrrerySolenoid.
 * Manages finite state transitions (MENU, PLAYING, PAUSED, WIN, LOSE),
 * level selection, run metadata, and leak-safe state-change subscriptions.
 */

import { CONFIG, GAME_STATES } from '../config.js';

const VALID_STATES = new Set(Object.values(GAME_STATES));

const ALLOWED_TRANSITIONS = Object.freeze({
  [GAME_STATES.MENU]: new Set([GAME_STATES.PLAYING]),
  [GAME_STATES.PLAYING]: new Set([
    GAME_STATES.PLAYING,
    GAME_STATES.PAUSED,
    GAME_STATES.WIN,
    GAME_STATES.LOSE,
    GAME_STATES.MENU
  ]),
  [GAME_STATES.PAUSED]: new Set([
    GAME_STATES.PLAYING,
    GAME_STATES.MENU
  ]),
  [GAME_STATES.WIN]: new Set([
    GAME_STATES.PLAYING,
    GAME_STATES.MENU
  ]),
  [GAME_STATES.LOSE]: new Set([
    GAME_STATES.PLAYING,
    GAME_STATES.MENU
  ])
});

const DEFAULT_STORAGE_KEY = 'orrery_solenoid_progress_v1';

function resolveDefaultStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore restricted storage access
  }
  return null;
}

export class StateManager {
  /**
   * @param {string} [initialState=GAME_STATES.MENU]
   * @param {object} [config=CONFIG]
   * @param {object} [options={}]
   */
  constructor(initialState = GAME_STATES.MENU, config = CONFIG, options = {}) {
    if (!VALID_STATES.has(initialState)) {
      throw new Error(`Invalid initial game state: "${initialState}"`);
    }

    this.config = config;
    this.currentState = initialState;
    this.previousState = null;

    this.selectedLevel = 1;
    this.supportedLevels = new Set([1, 2, 3, 4, 5]);
    this.unlockedLevels = new Set([1]);
    this.completedLevels = new Set();
    this.attemptCount = 0;

    this._storage = options.storage !== undefined ? options.storage : resolveDefaultStorage();
    this._storageKey = options.storageKey || DEFAULT_STORAGE_KEY;

    this.outcome = {
      reason: '',
      details: null
    };

    this._listeners = new Set();
    this._loadProgress();
  }

  /**
   * Returns whether a state string is one of GAME_STATES.
   * @param {string} state
   * @returns {boolean}
   */
  isValidState(state) {
    return VALID_STATES.has(state);
  }

  /**
   * Returns whether transitioning from the current state to nextState is permitted.
   * @param {string} nextState
   * @returns {boolean}
   */
  canTransitionTo(nextState) {
    if (!this.isValidState(nextState)) {
      return false;
    }
    const allowed = ALLOWED_TRANSITIONS[this.currentState];
    return Boolean(allowed && allowed.has(nextState));
  }

  /**
   * Selects a valid playable level (1 or 2).
   * @param {number} levelNumber
   * @returns {number}
   */
  selectLevel(levelNumber) {
    const parsed = Number(levelNumber);
    if (!this.supportedLevels.has(parsed)) {
      throw new Error(`Unsupported level number: ${levelNumber}`);
    }
    this.selectedLevel = parsed;
    return this.selectedLevel;
  }

  /**
   * Transitions to a new state if permitted and notifies subscribers.
   * @param {string} nextState
   * @param {object} [meta={}]
   * @returns {boolean} True if transition occurred.
   */
  transitionTo(nextState, meta = {}) {
    if (!this.isValidState(nextState)) {
      throw new Error(`Unknown game state: "${nextState}"`);
    }

    if (!this.canTransitionTo(nextState)) {
      return false;
    }

    const previousState = this.currentState;
    const isRestart = meta.action === 'restart' || (previousState === GAME_STATES.PLAYING && nextState === GAME_STATES.PLAYING);

    this.previousState = previousState;
    this.currentState = nextState;

    if (nextState === GAME_STATES.PLAYING && (previousState !== GAME_STATES.PAUSED || isRestart)) {
      this.attemptCount += 1;
      this.outcome = { reason: '', details: null };
    } else if (nextState === GAME_STATES.WIN) {
      this.completedLevels.add(this.selectedLevel);
      const nextLevel = this.selectedLevel + 1;
      if (this.supportedLevels.has(nextLevel)) {
        this.unlockedLevels.add(nextLevel);
      }
      this._saveProgress();
      this.outcome = {
        reason: meta.reason || 'All pin-locks harmonized',
        details: meta.details || null
      };
    } else if (nextState === GAME_STATES.LOSE) {
      this.outcome = {
        reason: meta.reason || 'Crystal stability lost',
        details: meta.details || null
      };
    } else if (nextState === GAME_STATES.MENU) {
      this.outcome = { reason: '', details: null };
    }

    const event = {
      state: this.currentState,
      previousState,
      levelNumber: this.selectedLevel,
      isRestart,
      reason: this.outcome.reason,
      details: this.outcome.details,
      meta
    };

    for (const listener of this._listeners) {
      listener(event);
    }

    return true;
  }

  /**
   * Returns whether a level is unlocked for play.
   * @param {number} levelNumber
   * @returns {boolean}
   */
  isLevelUnlocked(levelNumber) {
    return this.unlockedLevels.has(Number(levelNumber));
  }

  /**
   * Returns whether a level has been completed.
   * @param {number} levelNumber
   * @returns {boolean}
   */
  isLevelCompleted(levelNumber) {
    return this.completedLevels.has(Number(levelNumber));
  }

  /**
   * Unlocks a supported level and persists progression.
   * @param {number} levelNumber
   * @returns {boolean}
   */
  unlockLevel(levelNumber) {
    const parsed = Number(levelNumber);
    if (!this.supportedLevels.has(parsed)) {
      return false;
    }
    this.unlockedLevels.add(parsed);
    this._saveProgress();
    return true;
  }

  /**
   * Resets progression back to initial state (only Level 1 unlocked).
   */
  resetProgress() {
    this.unlockedLevels = new Set([1]);
    this.completedLevels = new Set();
    this.selectedLevel = 1;
    this._saveProgress();
  }

  _loadProgress() {
    if (!this._storage || typeof this._storage.getItem !== 'function') {
      return;
    }
    try {
      const raw = this._storage.getItem(this._storageKey);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.unlockedLevels)) {
        for (const lvl of parsed.unlockedLevels) {
          const num = Number(lvl);
          if (this.supportedLevels.has(num)) {
            this.unlockedLevels.add(num);
          }
        }
      }
      if (Array.isArray(parsed?.completedLevels)) {
        for (const lvl of parsed.completedLevels) {
          const num = Number(lvl);
          if (this.supportedLevels.has(num)) {
            this.completedLevels.add(num);
            this.unlockedLevels.add(num);
            if (this.supportedLevels.has(num + 1)) {
              this.unlockedLevels.add(num + 1);
            }
          }
        }
      }
      this.unlockedLevels.add(1);
    } catch {
      // Ignore malformed stored progress
    }
  }

  _saveProgress() {
    if (!this._storage || typeof this._storage.setItem !== 'function') {
      return;
    }
    try {
      const payload = {
        unlockedLevels: Array.from(this.unlockedLevels).sort((a, b) => a - b),
        completedLevels: Array.from(this.completedLevels).sort((a, b) => a - b)
      };
      this._storage.setItem(this._storageKey, JSON.stringify(payload));
    } catch {
      // Ignore quota/private-mode storage write failures
    }
  }

  /**
   * Selects the target level (if unlocked, or bypassLock is true) and enters PLAYING state.
   * @param {number} [levelNumber=this.selectedLevel]
   * @param {object} [options={}]
   * @param {boolean} [options.bypassLock=false]
   * @returns {boolean}
   */
  startLevel(levelNumber = this.selectedLevel, { bypassLock = false } = {}) {
    const parsed = Number(levelNumber);
    if (!this.supportedLevels.has(parsed)) {
      throw new Error(`Unsupported level number: ${levelNumber}`);
    }
    if (!bypassLock && !this.isLevelUnlocked(parsed)) {
      return false;
    }
    this.selectLevel(parsed);
    return this.transitionTo(GAME_STATES.PLAYING, { action: 'start' });
  }

  /**
   * Restarts the currently selected level into PLAYING state.
   * @returns {boolean}
   */
  restartLevel() {
    if (this.currentState === GAME_STATES.MENU) {
      return this.startLevel(this.selectedLevel);
    }
    return this.transitionTo(GAME_STATES.PLAYING, { action: 'restart' });
  }

  /**
   * Pauses active gameplay.
   * @returns {boolean}
   */
  pause() {
    return this.transitionTo(GAME_STATES.PAUSED, { action: 'pause' });
  }

  /**
   * Resumes paused gameplay.
   * @returns {boolean}
   */
  resume() {
    return this.transitionTo(GAME_STATES.PLAYING, { action: 'resume' });
  }

  /**
   * Toggles between PLAYING and PAUSED states.
   * @returns {boolean}
   */
  togglePause() {
    if (this.currentState === GAME_STATES.PLAYING) {
      return this.pause();
    }
    if (this.currentState === GAME_STATES.PAUSED) {
      return this.resume();
    }
    return false;
  }

  /**
   * Marks the active run as won.
   * @param {object} [details={}]
   * @returns {boolean}
   */
  win(details = {}) {
    return this.transitionTo(GAME_STATES.WIN, {
      reason: details.reason || 'All pin-locks harmonized',
      details
    });
  }

  /**
   * Marks the active run as lost.
   * @param {string} [reason='Crystal stability lost']
   * @param {object} [details={}]
   * @returns {boolean}
   */
  lose(reason = 'Crystal stability lost', details = {}) {
    return this.transitionTo(GAME_STATES.LOSE, {
      reason,
      details
    });
  }

  /**
   * Returns to the main menu from active, paused, or terminal states.
   * @returns {boolean}
   */
  returnToMenu() {
    return this.transitionTo(GAME_STATES.MENU, { action: 'menu' });
  }

  /** @param {string} state */
  is(state) {
    return this.currentState === state;
  }

  isMenu() {
    return this.currentState === GAME_STATES.MENU;
  }

  isPlaying() {
    return this.currentState === GAME_STATES.PLAYING;
  }

  isPaused() {
    return this.currentState === GAME_STATES.PAUSED;
  }

  isTerminal() {
    return this.currentState === GAME_STATES.WIN || this.currentState === GAME_STATES.LOSE;
  }

  /**
   * Returns a read-only snapshot of current state information.
   */
  getSnapshot() {
    return {
      state: this.currentState,
      previousState: this.previousState,
      selectedLevel: this.selectedLevel,
      attemptCount: this.attemptCount,
      unlockedLevels: Array.from(this.unlockedLevels).sort((a, b) => a - b),
      completedLevels: Array.from(this.completedLevels).sort((a, b) => a - b),
      outcome: { ...this.outcome }
    };
  }

  /**
   * Subscribes to state transitions and returns an unsubscribe callback.
   * @param {Function} listener
   * @returns {Function}
   */
  subscribe(listener) {
    if (typeof listener !== 'function') {
      throw new TypeError('StateManager listener must be a function.');
    }
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  }

  /**
   * Clears all state listeners.
   */
  destroy() {
    this._listeners.clear();
  }
}
