/**
 * Level schema validation and factory helpers.
 * Scheduled for Phase 14: Shared structural validation for playable level definitions.
 */

export function validateLevelConfig(level) {
  return Boolean(level && typeof level.id === 'string' && typeof level.name === 'string');
}
