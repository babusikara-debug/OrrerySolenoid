/**
 * Pin-lock activation system for OrrerySolenoid.
 * Manages single- and multi-lane sequential pin-locks, optional tiered
 * synchronization across lanes, alignment/rhythm validation, and recoil impulses.
 */

import { CONFIG } from '../config.js';

const DEFAULT_PIN_LOCKS = [
  { id: 'lock-1', x: 520, y: 120, lane: 0, order: 0, recoilImpulse: -0.14 },
  { id: 'lock-2', x: 640, y: 98, lane: 0, order: 1, recoilImpulse: 0.16 },
  { id: 'lock-3', x: 760, y: 120, lane: 0, order: 2, recoilImpulse: -0.18 }
];

export class PinLockSystem {
  /**
   * @param {object} [config=CONFIG]
   */
  constructor(config = CONFIG) {
    this.config = config;
    this.locks = [];
    this.requireAlignment = true;
    this.syncMode = 'sequential';
    this.currentSyncTier = 0;
    this.reset();
  }

  /**
   * Resets all pin-locks from level configuration or defaults.
   * @param {Array<object>} [lockConfigs=DEFAULT_PIN_LOCKS]
   * @param {object} [options={}]
   */
  reset(lockConfigs = DEFAULT_PIN_LOCKS, options = {}) {
    const configs = Array.isArray(lockConfigs) && lockConfigs.length > 0
      ? lockConfigs
      : DEFAULT_PIN_LOCKS;

    this.requireAlignment = options.requireAlignment ?? true;
    this.syncMode = options.syncMode === 'tiered' ? 'tiered' : 'sequential';
    this.currentSyncTier = 0;

    this.locks = configs.map((cfg, index) => ({
      id: cfg.id || `lock-${index + 1}`,
      x: cfg.x ?? 640,
      y: cfg.y ?? 110,
      lane: cfg.lane ?? 0,
      order: cfg.order ?? index,
      recoilImpulse: cfg.recoilImpulse ?? ((index % 2 === 0 ? -1 : 1) * 0.15),
      unlocked: false,
      active: false,
      pulseFlash: 0
    }));

    this._syncActiveTargets();
  }

  /**
   * Marks the next unlockable pin in each lane as active.
   * In 'tiered' syncMode, all lanes must complete tier k before any lane opens tier k+1.
   */
  _syncActiveTargets() {
    const lanes = new Map();
    for (const lock of this.locks) {
      lock.active = false;
      if (!lanes.has(lock.lane)) {
        lanes.set(lock.lane, []);
      }
      lanes.get(lock.lane).push(lock);
    }

    for (const laneLocks of lanes.values()) {
      laneLocks.sort((a, b) => a.order - b.order);
    }

    if (this.syncMode === 'tiered') {
      let minUnlocked = Infinity;
      for (const laneLocks of lanes.values()) {
        const unlockedInLane = laneLocks.filter((l) => l.unlocked).length;
        minUnlocked = Math.min(minUnlocked, unlockedInLane);
      }
      this.currentSyncTier = Number.isFinite(minUnlocked) ? minUnlocked : 0;

      for (const laneLocks of lanes.values()) {
        const tierLock = laneLocks[this.currentSyncTier];
        if (tierLock && !tierLock.unlocked) {
          tierLock.active = true;
        }
      }
      return;
    }

    for (const laneLocks of lanes.values()) {
      const nextLock = laneLocks.find((lock) => !lock.unlocked);
      if (nextLock) {
        nextLock.active = true;
      }
    }
  }

  /**
   * Decays pin-lock visual pulse flashes over dt seconds.
   * @param {number} dt
   */
  update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) {
      return;
    }
    for (const lock of this.locks) {
      if (lock.pulseFlash > 0) {
        lock.pulseFlash = Math.max(0, lock.pulseFlash - dt * 2.5);
      }
    }
  }

  /**
   * Attempts to activate the active pin-lock on a target lane.
   * @param {object} attempt
   * @param {number} [attempt.lane=0]
   * @param {boolean} [attempt.aligned=true]
   * @param {string | null} [attempt.rhythmGrade=null] - 'PERFECT' | 'GOOD' | 'MISS' | null
   * @returns {object}
   */
  attemptActivate({ lane = 0, aligned = true, rhythmGrade = null } = {}) {
    const activeLock = this.getActiveLock(lane);
    if (!activeLock) {
      const waitingSync = this.syncMode === 'tiered'
        && this.locks.some((l) => l.lane === lane && !l.unlocked);
      return {
        activated: false,
        reason: waitingSync ? 'awaiting_sync' : 'lane_complete',
        lane,
        allUnlocked: this.isAllUnlocked(),
        shockDamage: 0,
        recoilImpulse: 0
      };
    }

    if (this.requireAlignment && !aligned) {
      return {
        activated: false,
        reason: 'unaligned',
        lane,
        lockId: activeLock.id,
        allUnlocked: false,
        shockDamage: 6,
        recoilImpulse: activeLock.recoilImpulse * 1.25
      };
    }

    if (rhythmGrade === 'MISS') {
      return {
        activated: false,
        reason: 'off_beat',
        lane,
        lockId: activeLock.id,
        allUnlocked: false,
        shockDamage: 8,
        recoilImpulse: activeLock.recoilImpulse * 1.35
      };
    }

    const previousTier = this.currentSyncTier;
    activeLock.unlocked = true;
    activeLock.active = false;
    activeLock.pulseFlash = 1;
    this._syncActiveTargets();

    const syncTierCompleted = this.syncMode === 'tiered'
      && (this.currentSyncTier > previousTier || this.isAllUnlocked());

    const progress = this.getProgress();
    const crystalBonus = (rhythmGrade === 'PERFECT' ? 4 : 0) + (syncTierCompleted ? 5 : 0);

    return {
      activated: true,
      reason: 'unlocked',
      lane,
      lockId: activeLock.id,
      unlockedCount: progress.unlockedCount,
      totalCount: progress.totalCount,
      allUnlocked: progress.unlockedCount === progress.totalCount,
      syncTierCompleted,
      syncTier: this.currentSyncTier,
      shockDamage: 0,
      recoilImpulse: activeLock.recoilImpulse,
      crystalBonus
    };
  }

  /**
   * Returns the current active lock for a given lane, or null if complete/waiting sync.
   * @param {number} lane
   * @returns {object | null}
   */
  getActiveLock(lane) {
    return this.locks.find((lock) => lock.lane === lane && lock.active && !lock.unlocked) || null;
  }

  /**
   * Returns true when every pin-lock across all lanes is unlocked.
   * @returns {boolean}
   */
  isAllUnlocked() {
    return this.locks.length > 0 && this.locks.every((lock) => lock.unlocked);
  }

  /**
   * Returns aggregate and per-lane unlock counts for HUD and win evaluation.
   */
  getProgress() {
    let unlockedCount = 0;
    const laneStats = {};

    for (const lock of this.locks) {
      if (!laneStats[lock.lane]) {
        laneStats[lock.lane] = { unlocked: 0, total: 0 };
      }
      laneStats[lock.lane].total += 1;
      if (lock.unlocked) {
        unlockedCount += 1;
        laneStats[lock.lane].unlocked += 1;
      }
    }

    const totalCount = this.locks.length;
    return {
      unlockedCount,
      totalCount,
      ratio: totalCount > 0 ? unlockedCount / totalCount : 0,
      syncMode: this.syncMode,
      currentSyncTier: this.currentSyncTier,
      lanes: laneStats
    };
  }

  /**
   * Returns render-ready pin-lock array for EntityRenderer.
   */
  getRenderState() {
    return {
      pinLocks: this.locks.map((lock) => ({
        id: lock.id,
        x: lock.x,
        y: lock.y,
        lane: lock.lane,
        unlocked: lock.unlocked,
        active: lock.active,
        pulseFlash: lock.pulseFlash
      }))
    };
  }
}
