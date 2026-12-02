/**
 * Main game loop module.
 * Scheduled for Phase 05: Fixed/clamped delta-time RAF loop with single-instance lifecycle guard.
 */

export class GameLoop {
  constructor(updateFn, renderFn, maxDeltaSec = 0.05) {
    this.updateFn = updateFn;
    this.renderFn = renderFn;
    this.maxDeltaSec = maxDeltaSec;
    this.running = false;
  }
}
