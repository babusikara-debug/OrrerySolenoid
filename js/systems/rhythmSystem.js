/**
 * Rhythmic timing system for OrrerySolenoid.
 * Manages a deterministic BPM beat clock, pattern sequences,
 * Perfect/Good/Miss timing windows, per-lane beat consumption, and streak telemetry.
 */

import { CONFIG } from '../config.js';

export const RHYTHM_GRADES = Object.freeze({
  PERFECT: 'PERFECT',
  GOOD: 'GOOD',
  MISS: 'MISS'
});

export class RhythmSystem {
  /**
   * @param {object} [config=CONFIG]
   */
  constructor(config = CONFIG) {
    this.config = config;
    this.defaults = config.RHYTHM;
    this.reset();
  }

  /**
   * Resets the beat clock and pattern settings for a level run.
   * @param {object} [options={}]
   * @param {number} [options.bpm]
   * @param {number} [options.perfectWindowSec]
   * @param {number} [options.goodWindowSec]
   * @param {Array<number>} [options.pattern]
   */
  reset(options = {}) {
    this.bpm = Math.max(30, Number(options.bpm) || this.defaults.DEFAULT_BPM);
    this.beatIntervalSec = 60 / this.bpm;
    this.perfectWindowSec = options.perfectWindowSec ?? this.defaults.PERFECT_WINDOW_SEC;
    this.goodWindowSec = options.goodWindowSec ?? this.defaults.GOOD_WINDOW_SEC;
    this.pattern = Array.isArray(options.pattern) && options.pattern.length > 0
      ? options.pattern
      : [1];

    this.elapsedSec = 0;
    this.lastBeatIndex = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.lastGrade = null;
    this.lastGradeTimerSec = 0;

    this.stats = {
      perfect: 0,
      good: 0,
      miss: 0
    };

    this._consumedByLane = new Set();
  }

  /**
   * Returns whether a given beat index is an active trigger beat in the pattern.
   * @param {number} beatIndex
   * @returns {boolean}
   */
  isBeatActive(beatIndex) {
    if (beatIndex < 0) {
      return false;
    }
    const slot = beatIndex % this.pattern.length;
    return Boolean(this.pattern[slot]);
  }

  /**
   * Advances the rhythm clock by dt seconds and reports if a new beat boundary was crossed.
   * @param {number} dt
   * @returns {{ beatTicked: boolean, beatIndex: number, isActiveBeat: boolean }}
   */
  update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) {
      return {
        beatTicked: false,
        beatIndex: this.lastBeatIndex,
        isActiveBeat: this.isBeatActive(this.lastBeatIndex)
      };
    }

    this.elapsedSec += dt;
    if (this.lastGradeTimerSec > 0) {
      this.lastGradeTimerSec = Math.max(0, this.lastGradeTimerSec - dt);
    }

    const currentBeatIndex = Math.floor(this.elapsedSec / this.beatIntervalSec);
    const beatTicked = currentBeatIndex > this.lastBeatIndex;
    if (beatTicked) {
      this.lastBeatIndex = currentBeatIndex;
      this._pruneOldConsumed(currentBeatIndex - 2);
    }

    return {
      beatTicked,
      beatIndex: currentBeatIndex,
      isActiveBeat: this.isBeatActive(currentBeatIndex)
    };
  }

  _pruneOldConsumed(minBeatIndex) {
    for (const key of this._consumedByLane) {
      const beatPart = Number(key.split(':')[0]);
      if (beatPart < minBeatIndex) {
        this._consumedByLane.delete(key);
      }
    }
  }

  /**
   * Evaluates a solenoid trigger at the current simulation time against the nearest beat.
   * @param {number} [lane=0]
   * @returns {{ grade: string, isOnBeat: boolean, deltaSec: number, beatIndex: number, streak: number }}
   */
  evaluateHit(lane = 0) {
    const beatPosition = this.elapsedSec / this.beatIntervalSec;
    const nearestBeatIndex = Math.max(0, Math.round(beatPosition));
    const deltaSec = Math.abs(beatPosition - nearestBeatIndex) * this.beatIntervalSec;
    const activeBeat = this.isBeatActive(nearestBeatIndex);
    const consumeKey = `${nearestBeatIndex}:${lane}`;
    const alreadyConsumed = this._consumedByLane.has(consumeKey);

    let grade = RHYTHM_GRADES.MISS;
    if (activeBeat && !alreadyConsumed) {
      if (deltaSec <= this.perfectWindowSec) {
        grade = RHYTHM_GRADES.PERFECT;
      } else if (deltaSec <= this.goodWindowSec) {
        grade = RHYTHM_GRADES.GOOD;
      }
    }

    if (grade === RHYTHM_GRADES.PERFECT) {
      this._consumedByLane.add(consumeKey);
      this.streak += 1;
      this.stats.perfect += 1;
    } else if (grade === RHYTHM_GRADES.GOOD) {
      this._consumedByLane.add(consumeKey);
      this.streak += 1;
      this.stats.good += 1;
    } else {
      this.streak = 0;
      this.stats.miss += 1;
    }

    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.lastGrade = grade;
    this.lastGradeTimerSec = 0.75;

    return {
      grade,
      isOnBeat: grade !== RHYTHM_GRADES.MISS,
      deltaSec,
      beatIndex: nearestBeatIndex,
      streak: this.streak
    };
  }

  /**
   * Returns current timing phase and streak metrics for HUD rendering.
   */
  getHudState() {
    const beatPosition = this.elapsedSec / this.beatIntervalSec;
    const currentBeatIndex = Math.floor(beatPosition);
    const beatPhase = beatPosition - currentBeatIndex;
    const nearestBeatIndex = Math.max(0, Math.round(beatPosition));
    const nearestBeatDeltaSec = Math.abs(beatPosition - nearestBeatIndex) * this.beatIntervalSec;
    const activeNearest = this.isBeatActive(nearestBeatIndex);

    const upcomingBeats = [];
    for (let offset = 0; offset <= 3; offset += 1) {
      const idx = currentBeatIndex + offset;
      upcomingBeats.push({
        beatIndex: idx,
        beatsAway: idx - beatPosition,
        active: this.isBeatActive(idx)
      });
    }

    return {
      bpm: this.bpm,
      beatIntervalSec: this.beatIntervalSec,
      beatIndex: currentBeatIndex,
      beatPhase,
      nearestBeatDeltaSec,
      inPerfectWindow: activeNearest && nearestBeatDeltaSec <= this.perfectWindowSec,
      inGoodWindow: activeNearest && nearestBeatDeltaSec <= this.goodWindowSec,
      isActiveBeat: this.isBeatActive(currentBeatIndex),
      upcomingBeats,
      streak: this.streak,
      bestStreak: this.bestStreak,
      lastGrade: this.lastGrade,
      lastGradeTimerSec: this.lastGradeTimerSec,
      stats: { ...this.stats }
    };
  }
}
