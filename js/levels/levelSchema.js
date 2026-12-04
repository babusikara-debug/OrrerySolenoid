/**
 * Level schema validation and registry helpers for OrrerySolenoid.
 * Ensures every playable level provides valid arms, solenoids, pin-locks,
 * rhythm parameters, and balance overrides.
 */

/**
 * Collects structural validation errors for a level definition.
 * @param {object} level
 * @returns {string[]}
 */
export function getLevelValidationErrors(level) {
  const errors = [];
  if (!level || typeof level !== 'object') {
    return ['Level definition must be a non-null object.'];
  }

  if (typeof level.id !== 'string' || !level.id.trim()) {
    errors.push('Missing valid string "id".');
  }
  if (!Number.isInteger(level.number) || level.number < 1) {
    errors.push('Level "number" must be a positive integer.');
  }
  if (typeof level.name !== 'string' || !level.name.trim()) {
    errors.push('Missing valid string "name".');
  }

  if (!Array.isArray(level.arms) || level.arms.length === 0) {
    errors.push('Level must define at least one epicycle arm.');
  } else {
    level.arms.forEach((arm, idx) => {
      if (!arm || !Number.isFinite(arm.primaryRadius) || arm.primaryRadius <= 0) {
        errors.push(`Arm[${idx}] must have a positive primaryRadius.`);
      }
      if (!arm || !Number.isFinite(arm.secondaryRadius) || arm.secondaryRadius <= 0) {
        errors.push(`Arm[${idx}] must have a positive secondaryRadius.`);
      }
    });
  }

  if (!Array.isArray(level.solenoids) || level.solenoids.length === 0) {
    errors.push('Level must define at least one solenoid.');
  } else {
    level.solenoids.forEach((sol, idx) => {
      if (!sol || !Number.isFinite(sol.x) || !Number.isFinite(sol.y)) {
        errors.push(`Solenoid[${idx}] must define numeric x and y coordinates.`);
      }
      if (!sol || !Number.isInteger(sol.lane) || sol.lane < 0) {
        errors.push(`Solenoid[${idx}] must define a non-negative integer lane.`);
      }
    });
  }

  if (!Array.isArray(level.pinLocks) || level.pinLocks.length === 0) {
    errors.push('Level must define at least one pin-lock.');
  } else {
    const solenoidLanes = new Set((level.solenoids || []).map((s) => s?.lane));
    level.pinLocks.forEach((lock, idx) => {
      if (!lock || !Number.isFinite(lock.x) || !Number.isFinite(lock.y)) {
        errors.push(`PinLock[${idx}] must define numeric x and y coordinates.`);
      }
      if (!lock || !Number.isInteger(lock.lane) || !solenoidLanes.has(lock.lane)) {
        errors.push(`PinLock[${idx}] lane must match at least one solenoid lane.`);
      }
    });
  }

  if (!level.rhythm || !Number.isFinite(level.rhythm.bpm) || level.rhythm.bpm <= 0) {
    errors.push('Level "rhythm.bpm" must be a positive number.');
  }

  if (!level.balance || typeof level.balance !== 'object') {
    errors.push('Level must provide a "balance" configuration object.');
  }

  return errors;
}

/**
 * Returns true if the level configuration passes all structural checks.
 * @param {object} level
 * @returns {boolean}
 */
export function validateLevelConfig(level) {
  return getLevelValidationErrors(level).length === 0;
}

/**
 * Validates a level definition and throws an Error with details if invalid.
 * @param {object} level
 * @returns {object}
 */
export function assertValidLevel(level) {
  const errors = getLevelValidationErrors(level);
  if (errors.length > 0) {
    throw new Error(`Invalid level configuration: ${errors.join(' ')}`);
  }
  return level;
}

/**
 * Verifies monotonic progression across an ordered array of levels.
 * Returns { valid, issues } summarizing BPM, timing windows, lock count, and balance scaling.
 * @param {Array<object>} levels
 * @returns {{ valid: boolean, issues: string[] }}
 */
export function verifyProgressionCurve(levels) {
  const issues = [];
  if (!Array.isArray(levels) || levels.length < 2) {
    return { valid: true, issues };
  }

  for (let i = 1; i < levels.length; i += 1) {
    const prev = levels[i - 1];
    const curr = levels[i];
    if (curr.number <= prev.number) {
      issues.push(`Level numbers must increase: ${prev.number} -> ${curr.number}`);
    }
    if (curr.rhythm.bpm < prev.rhythm.bpm) {
      issues.push(`BPM decreased from Level ${prev.number} (${prev.rhythm.bpm}) to Level ${curr.number} (${curr.rhythm.bpm}).`);
    }
    if (curr.rhythm.perfectWindowSec > prev.rhythm.perfectWindowSec) {
      issues.push(`Perfect window relaxed from Level ${prev.number} to Level ${curr.number}.`);
    }
    if (curr.pinLocks.length < prev.pinLocks.length) {
      issues.push(`Pin-lock count decreased from Level ${prev.number} to Level ${curr.number}.`);
    }
    if ((curr.balance.GRAVITY_SLIDE_ACCEL ?? 0) < (prev.balance.GRAVITY_SLIDE_ACCEL ?? 0)) {
      issues.push(`Gravity slide accel decreased from Level ${prev.number} to Level ${curr.number}.`);
    }
    if ((curr.balance.SAFE_ZONE_RATIO ?? 1) > (prev.balance.SAFE_ZONE_RATIO ?? 1)) {
      issues.push(`Safe zone widened from Level ${prev.number} to Level ${curr.number}.`);
    }
  }

  return { valid: issues.length === 0, issues };
}
