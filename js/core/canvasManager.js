/**
 * Canvas management module.
 * Scheduled for Phase 03: Canvas initialization, DPR scaling, resize handling, and logical coordinates.
 */

export class CanvasManager {
  constructor(canvasElement, config) {
    this.canvas = canvasElement;
    this.config = config;
    this.ctx = null;
  }
}
