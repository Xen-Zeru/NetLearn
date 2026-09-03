/**
 * Frontend mirror of the backend level curve (backend/src/services/xpService.ts).
 * Keep both files in sync.
 */
export const LEVEL_THRESHOLDS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];

const XP_PER_LEVEL_AFTER = 900;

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

export interface LevelProgress {
  currentLevel: number;
  currentLevelThreshold: number;
  nextLevelThreshold: number;
  xpIntoLevel: number;
  xpToNextLevel: number;
  progressPercent: number;
}

export function getLevelProgress(xp: number): LevelProgress {
  let currentLevel = 1;
  while (
    currentLevel < 999 &&
    thresholdForLevel(currentLevel + 1) <= xp
  ) {
    currentLevel += 1;
  }
  const currentLevelThreshold = thresholdForLevel(currentLevel);
  const nextLevelThreshold = thresholdForLevel(currentLevel + 1);
  const xpIntoLevel = xp - currentLevelThreshold;
  const xpForNextLevel = nextLevelThreshold - currentLevelThreshold;

  return {
    currentLevel,
    currentLevelThreshold,
    nextLevelThreshold,
    xpIntoLevel,
    xpToNextLevel: Math.max(0, nextLevelThreshold - xp),
    progressPercent:
      xpForNextLevel > 0 ? Math.min(100, Math.round((xpIntoLevel / xpForNextLevel) * 100)) : 100,
  };
}
