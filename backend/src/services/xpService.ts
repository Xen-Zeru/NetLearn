/**
 * Central XP/level logic. To change the leveling curve, edit LEVEL_THRESHOLDS.
 * Index 0 is the XP required for Level 1 (0). Each following entry is the
 * cumulative XP required to reach the next level.
 */
export const LEVEL_THRESHOLDS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];

/** XP step used for levels beyond the defined thresholds. */
const XP_PER_LEVEL_AFTER = 900;

const MAX_LEVEL = 999;

export function thresholdForLevel(level: number): number {
  if (level <= 1) {
    return LEVEL_THRESHOLDS[0];
  }
  if (level <= LEVEL_THRESHOLDS.length) {
    return LEVEL_THRESHOLDS[level - 1];
  }
  const lastDefined = LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
  return lastDefined + (level - LEVEL_THRESHOLDS.length) * XP_PER_LEVEL_AFTER;
}

export function calculateLevel(xp: number): number {
  let level = 1;
  while (level < MAX_LEVEL && thresholdForLevel(level + 1) <= xp) {
    level += 1;
  }
  return level;
}

export interface LevelProgress {
  currentLevel: number;
  currentLevelThreshold: number;
  nextLevelThreshold: number;
  xpIntoLevel: number;
  xpToNextLevel: number;
  progressPercent: number;
}

export function getLevelProgress(xp: number): LevelProgress {
  const currentLevel = calculateLevel(xp);
  const currentLevelThreshold = thresholdForLevel(currentLevel);
  const nextLevelThreshold = thresholdForLevel(currentLevel + 1);
  const xpIntoLevel = xp - currentLevelThreshold;
  const xpForNextLevel = nextLevelThreshold - currentLevelThreshold;
  const progressPercent =
    xpForNextLevel > 0 ? Math.min(100, Math.round((xpIntoLevel / xpForNextLevel) * 100)) : 100;

  return {
    currentLevel,
    currentLevelThreshold,
    nextLevelThreshold,
    xpIntoLevel,
    xpToNextLevel: Math.max(0, nextLevelThreshold - xp),
    progressPercent,
  };
}
