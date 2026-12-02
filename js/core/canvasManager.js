/**
 * Canvas management module for OrrerySolenoid.
 * Handles 2D context initialization, high-DPI scaling, responsive resize
 * handling, logical coordinate transforms, and pointer coordinate mapping.
 */

import { CONFIG } from '../config.js';

export class CanvasManager {
  /**
   * @param {HTMLCanvasElement} canvasElement
   * @param {object} [config=CONFIG]
   */
  constructor(canvasElement, config = CONFIG) {
    if (!canvasElement || typeof canvasElement.getContext !== 'function') {
      throw new Error('CanvasManager requires a valid HTMLCanvasElement.');
    }

    const ctx = canvasElement.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Unable to acquire 2D rendering context from canvas.');
    }

    this.canvas = canvasElement;
    this.config = config;
    this.ctx = ctx;

    this.logicalWidth = config.CANVAS.LOGICAL_WIDTH;
    this.logicalHeight = config.CANVAS.LOGICAL_HEIGHT;
    this.maxDpr = config.CANVAS.MAX_DPR;
    this.backgroundColor = config.CANVAS.BACKGROUND_COLOR;

    this.dpr = 1;
    this.displayWidth = this.logicalWidth;
    this.displayHeight = this.logicalHeight;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    this._initialized = false;
    this._resizeObserver = null;
    this._resizeListeners = new Set();
    this._boundResize = () => this.resize();
  }

  /**
   * Performs initial sizing and attaches resize listeners once.
   * @returns {CanvasManager}
   */
  init() {
    if (this._initialized) {
      return this;
    }
    this._initialized = true;

    this.resize();

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('resize', this._boundResize);
    }

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this._resizeObserver = new ResizeObserver(this._boundResize);
      this._resizeObserver.observe(this.canvas.parentElement);
    }

    return this;
  }

  /**
   * Recalculates backing store dimensions, DPR, and uniform logical transform.
   * @returns {{ width: number, height: number, dpr: number, scale: number }}
   */
  resize() {
    const rawDpr = typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1;
    this.dpr = Math.min(Math.max(rawDpr, 1), this.maxDpr);

    const rect = typeof this.canvas.getBoundingClientRect === 'function'
      ? this.canvas.getBoundingClientRect()
      : { width: 0, height: 0, left: 0, top: 0 };

    const measuredWidth = rect.width || this.canvas.clientWidth || this.logicalWidth;
    const measuredHeight = rect.height || this.canvas.clientHeight || this.logicalHeight;

    this.displayWidth = Math.max(1, Math.round(measuredWidth));
    this.displayHeight = Math.max(1, Math.round(measuredHeight));

    const backingWidth = Math.max(1, Math.round(this.displayWidth * this.dpr));
    const backingHeight = Math.max(1, Math.round(this.displayHeight * this.dpr));

    if (this.canvas.width !== backingWidth || this.canvas.height !== backingHeight) {
      this.canvas.width = backingWidth;
      this.canvas.height = backingHeight;
    }

    this.scale = Math.min(
      backingWidth / this.logicalWidth,
      backingHeight / this.logicalHeight
    );
    this.offsetX = (backingWidth - this.logicalWidth * this.scale) * 0.5;
    this.offsetY = (backingHeight - this.logicalHeight * this.scale) * 0.5;

    this.applyLogicalTransform();

    for (const listener of this._resizeListeners) {
      listener(this.getMetrics());
    }

    return this.getMetrics();
  }

  /**
   * Sets the 2D context transform to the logical 1280x720 coordinate space.
   */
  applyLogicalTransform() {
    this.ctx.setTransform(this.scale, 0, 0, this.scale, this.offsetX, this.offsetY);
  }

  /**
   * Clears the full backing canvas and prepares the logical transform for a new frame.
   * @param {string} [fillColor=this.backgroundColor]
   */
  beginFrame(fillColor = this.backgroundColor) {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (fillColor) {
      this.ctx.fillStyle = fillColor;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    } else {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.applyLogicalTransform();
  }

  /**
   * Converts viewport client coordinates (e.g. MouseEvent clientX/Y) to logical canvas space.
   * @param {number} clientX
   * @param {number} clientY
   * @returns {{ x: number, y: number, inside: boolean }}
   */
  clientToLogical(clientX, clientY) {
    const rect = typeof this.canvas.getBoundingClientRect === 'function'
      ? this.canvas.getBoundingClientRect()
      : { left: 0, top: 0, width: this.displayWidth, height: this.displayHeight };

    const rectWidth = rect.width || this.displayWidth || 1;
    const rectHeight = rect.height || this.displayHeight || 1;

    const backingX = (clientX - (rect.left || 0)) * (this.canvas.width / rectWidth);
    const backingY = (clientY - (rect.top || 0)) * (this.canvas.height / rectHeight);

    const x = (backingX - this.offsetX) / this.scale;
    const y = (backingY - this.offsetY) / this.scale;
    const inside = x >= 0 && x <= this.logicalWidth && y >= 0 && y <= this.logicalHeight;

    return { x, y, inside };
  }

  /**
   * Registers a callback invoked after each resize.
   * @param {Function} callback
   */
  onResize(callback) {
    if (typeof callback === 'function') {
      this._resizeListeners.add(callback);
    }
  }

  /**
   * Unregisters a resize callback.
   * @param {Function} callback
   */
  offResize(callback) {
    this._resizeListeners.delete(callback);
  }

  /**
   * Returns current canvas sizing and scaling metrics.
   */
  getMetrics() {
    return {
      width: this.canvas.width,
      height: this.canvas.height,
      displayWidth: this.displayWidth,
      displayHeight: this.displayHeight,
      logicalWidth: this.logicalWidth,
      logicalHeight: this.logicalHeight,
      dpr: this.dpr,
      scale: this.scale,
      offsetX: this.offsetX,
      offsetY: this.offsetY
    };
  }

  /**
   * Returns the 2D rendering context.
   * @returns {CanvasRenderingContext2D}
   */
  getContext() {
    return this.ctx;
  }

  /**
   * Detaches all resize listeners and observers cleanly.
   */
  destroy() {
    if (!this._initialized) {
      return;
    }

    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('resize', this._boundResize);
    }

    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }

    this._resizeListeners.clear();
    this._initialized = false;
  }
}
