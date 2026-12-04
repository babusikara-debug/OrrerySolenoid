/**
 * Input handling module for OrrerySolenoid.
 * Manages unified keyboard and mouse/pointer input in logical canvas coordinates,
 * prevents duplicate listener registration, and supports clean teardown.
 */

import { CONFIG } from '../config.js';

export class InputHandler {
  /**
   * @param {import('./canvasManager.js').CanvasManager} canvasManager
   * @param {object} [config=CONFIG]
   */
  constructor(canvasManager, config = CONFIG) {
    if (!canvasManager || typeof canvasManager.clientToLogical !== 'function') {
      throw new Error('InputHandler requires a valid CanvasManager.');
    }

    this.canvasManager = canvasManager;
    this.config = config;
    this.bindings = config.INPUT;

    this.pressedKeys = new Set();
    this.pointer = {
      x: null,
      y: null,
      inside: false,
      down: false
    };

    this._actionListeners = new Set();
    this._attached = false;

    this._keyActionMap = this._buildKeyActionMap();

    this._boundKeyDown = (e) => this.handleKeyDown(e);
    this._boundKeyUp = (e) => this.handleKeyUp(e);
    this._boundBlur = () => this.clearPressedState();
    this._boundPointerMove = (e) => this.handlePointerMove(e);
    this._boundPointerDown = (e) => this.handlePointerDown(e);
    this._boundPointerUp = (e) => this.handlePointerUp(e);
    this._boundPointerLeave = () => this.handlePointerLeave();
  }

  _buildKeyActionMap() {
    const map = new Map();
    const register = (codes, action) => {
      for (const code of codes || []) {
        map.set(code, action);
      }
    };
    register(this.bindings.TRIGGER_PRIMARY, 'triggerPrimary');
    register(this.bindings.TRIGGER_SECONDARY, 'triggerSecondary');
    register(this.bindings.TRIGGER_TERTIARY, 'triggerTertiary');
    register(this.bindings.TRIGGER_QUATERNARY, 'triggerQuaternary');
    register(this.bindings.PAUSE, 'pause');
    register(this.bindings.RESTART, 'restart');
    return map;
  }

  /**
   * Attaches window keyboard and canvas pointer listeners once (idempotent).
   * @returns {InputHandler}
   */
  init() {
    if (this._attached) {
      return this;
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('keydown', this._boundKeyDown);
      window.addEventListener('keyup', this._boundKeyUp);
      window.addEventListener('blur', this._boundBlur);
      window.addEventListener('pointerup', this._boundPointerUp);
    }

    const canvas = this.canvasManager.canvas;
    if (canvas && typeof canvas.addEventListener === 'function') {
      canvas.addEventListener('pointermove', this._boundPointerMove);
      canvas.addEventListener('pointerdown', this._boundPointerDown);
      canvas.addEventListener('pointerleave', this._boundPointerLeave);
    }

    this._attached = true;
    return this;
  }

  /**
   * Handles keydown events, updating held tilt keys and emitting non-repeating actions.
   * @param {KeyboardEvent | { code: string, repeat?: boolean, preventDefault?: Function }} event
   */
  handleKeyDown(event) {
    if (!event || !event.code) {
      return;
    }

    const { code } = event;
    const isMovement =
      this.bindings.TILT_LEFT.includes(code)
      || this.bindings.TILT_RIGHT.includes(code);
    const actionType = this._keyActionMap.get(code);

    if ((isMovement || code === 'Space') && typeof event.preventDefault === 'function') {
      event.preventDefault();
    }

    this.pressedKeys.add(code);

    if (actionType && !event.repeat) {
      this._emit({ type: actionType, code });
    }
  }

  /**
   * Handles keyup events.
   * @param {KeyboardEvent | { code: string }} event
   */
  handleKeyUp(event) {
    if (!event || !event.code) {
      return;
    }
    this.pressedKeys.delete(event.code);
  }

  /**
   * Handles pointer move events and maps coordinates to logical 1280x720 space.
   * @param {PointerEvent | MouseEvent | { clientX: number, clientY: number }} event
   */
  handlePointerMove(event) {
    if (!event) {
      return;
    }
    const pos = this.canvasManager.clientToLogical(event.clientX, event.clientY);
    this.pointer.x = pos.x;
    this.pointer.y = pos.y;
    this.pointer.inside = pos.inside;

    this._emit({
      type: 'pointerMove',
      x: pos.x,
      y: pos.y,
      inside: pos.inside,
      down: this.pointer.down
    });
  }

  /**
   * Handles pointer down events in logical canvas coordinates.
   * @param {PointerEvent | MouseEvent | { clientX: number, clientY: number, button?: number }} event
   */
  handlePointerDown(event) {
    if (!event) {
      return;
    }
    if (typeof event.button === 'number' && event.button !== 0) {
      return;
    }

    const pos = this.canvasManager.clientToLogical(event.clientX, event.clientY);
    this.pointer.x = pos.x;
    this.pointer.y = pos.y;
    this.pointer.inside = pos.inside;
    this.pointer.down = true;

    this._emit({
      type: 'pointerDown',
      x: pos.x,
      y: pos.y,
      inside: pos.inside
    });
  }

  /**
   * Handles pointer up events.
   */
  handlePointerUp() {
    if (!this.pointer.down) {
      return;
    }
    this.pointer.down = false;
    this._emit({
      type: 'pointerUp',
      x: this.pointer.x,
      y: this.pointer.y,
      inside: this.pointer.inside
    });
  }

  /**
   * Handles pointer leaving the canvas surface.
   */
  handlePointerLeave() {
    this.pointer.inside = false;
    this.pointer.x = null;
    this.pointer.y = null;
    this._emit({
      type: 'pointerMove',
      x: null,
      y: null,
      inside: false,
      down: this.pointer.down
    });
  }

  /**
   * Returns net directional tilt input in [-1, 0, 1] from held left/right keys.
   * @returns {number}
   */
  getTiltInput() {
    const left = this.bindings.TILT_LEFT.some((code) => this.pressedKeys.has(code));
    const right = this.bindings.TILT_RIGHT.some((code) => this.pressedKeys.has(code));
    if (left === right) {
      return 0;
    }
    return left ? -1 : 1;
  }

  /**
   * Clears all held key and pointer press states (e.g. on blur or state transition).
   */
  clearPressedState() {
    this.pressedKeys.clear();
    if (this.pointer.down) {
      this.pointer.down = false;
      this._emit({
        type: 'pointerUp',
        x: this.pointer.x,
        y: this.pointer.y,
        inside: this.pointer.inside
      });
    }
  }

  /**
   * Registers an action/pointer listener and returns an unsubscribe function.
   * @param {Function} listener
   * @returns {Function}
   */
  onAction(listener) {
    if (typeof listener !== 'function') {
      throw new TypeError('InputHandler listener must be a function.');
    }
    this._actionListeners.add(listener);
    return () => {
      this._actionListeners.delete(listener);
    };
  }

  _emit(action) {
    for (const listener of this._actionListeners) {
      listener(action);
    }
  }

  /**
   * Detaches all DOM listeners cleanly and clears internal state.
   */
  destroy() {
    if (!this._attached) {
      this._actionListeners.clear();
      this.clearPressedState();
      return;
    }

    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('keydown', this._boundKeyDown);
      window.removeEventListener('keyup', this._boundKeyUp);
      window.removeEventListener('blur', this._boundBlur);
      window.removeEventListener('pointerup', this._boundPointerUp);
    }

    const canvas = this.canvasManager.canvas;
    if (canvas && typeof canvas.removeEventListener === 'function') {
      canvas.removeEventListener('pointermove', this._boundPointerMove);
      canvas.removeEventListener('pointerdown', this._boundPointerDown);
      canvas.removeEventListener('pointerleave', this._boundPointerLeave);
    }

    this._actionListeners.clear();
    this.clearPressedState();
    this._attached = false;
  }
}
