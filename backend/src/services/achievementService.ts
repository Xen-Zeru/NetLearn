import { User } from '../models/User';
import { LessonProgress } from '../models/LessonProgress';
import { QuizAttempt } from '../models/QuizAttempt';
import {
  Achievement,
  AchievementDocument,
  AchievementType,
} from '../models/Achievement';
import { UserAchievement } from '../models/UserAchievement';
import { calculateLevel } from './xpService';

export interface AchievementUnlock {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
}

export interface AchievementCheckResult {
  unlocked: AchievementUnlock[];
  xpAwarded: number;
}

export interface ProgressStats {
  LESSONS_COMPLETED: number;
  XP_EARNED: number;
  LEVEL_REACHED: number;
  QUIZZES_COMPLETED: number;
  QUIZ_SCORE: number;
  LOGINS: number;
  LOGIN_STREAK: number;
  CUSTOM: number;
}

/** Live stats used both by the automatic checker and the /achievements/my endpoint. */
export async function getProgressStats(
  userId: string,
  xp: number,
  level: number,
  loginCount: number,
  streakCount: number
): Promise<ProgressStats> {
  const [lessonsCompleted, quizzesCompleted, bestAttempt] = await Promise.all([
    LessonProgress.countDocuments({ user: userId, completed: true }),
    QuizAttempt.countDocuments({ user: userId }),
    QuizAttempt.findOne({ user: userId }).sort({ percentage: -1 }).select('percentage'),
  ]);

  return {
    LESSONS_COMPLETED: lessonsCompleted,
    XP_EARNED: xp,
    LEVEL_REACHED: level,
    QUIZZES_COMPLETED: quizzesCompleted,
    QUIZ_SCORE: bestAttempt ? bestAttempt.percentage : 0,
    LOGINS: loginCount,
    LOGIN_STREAK: streakCount,
    CUSTOM: 0,
  };
}

function statFor(stats: ProgressStats, type: AchievementType): number {
  return stats[type] ?? 0;
}

/**
 * Checks every active achievement for the user, updates progress and unlocks
 * any achievement whose target has been reached. Achievement XP is awarded
 * exactly once per achievement (guarded by the completed flag + unique index).
 * XP awards can cascade into further unlocks (e.g. XP_EARNED), so we loop
 * until a stable state is reached (bounded to avoid runaway loops).
 */
export async function checkUserAchievements(userId: string): Promise<AchievementCheckResult> {
  const unlocked: AchievementUnlock[] = [];
  let xpAwarded = 0;
  const MAX_PASSES = 5;

  for (let pass = 0; pass < MAX_PASSES; pass += 1) {
    const user = await User.findById(userId);

    if (!user) {
      break;
    }

    const achievements = await Achievement.find({ isActive: true });
    if (achievements.length === 0) {
      break;
    }

    const records = await UserAchievement.find({ user: userId });
    const recordMap = new Map<string, { progress: number; completed: boolean }>();
    for (const record of records) {
      recordMap.set(String(record.achievement), {
        progress: record.progress,
        completed: record.completed,
      });
    }

    const stats = await getProgressStats(
      userId,
      user.xp,
      user.level,
      user.loginCount ?? 0,
      user.streakCount ?? 0
    );
    let unlockedThisPass = false;

    for (const achievement of achievements) {
      const key = String(achievement._id);
      const existing = recordMap.get(key);

      // Never re-award an achievement that is already completed.
      if (existing && existing.completed) {
        continue;
      }

      const current = statFor(stats, achievement.type);
      const progress = Math.min(current, achievement.target);

      if (progress >= achievement.target) {
        await UserAchievement.findOneAndUpdate(
          { user: userId, achievement: achievement._id },
          { $set: { progress, completed: true, completedAt: new Date() } },
          { upsert: true, new: true }
        );

        user.xp += achievement.xpReward;
        user.level = calculateLevel(user.xp);
        xpAwarded += achievement.xpReward;
        unlockedThisPass = true;

        unlocked.push({
          id: key,
          title: achievement.title,
          description: achievement.description,
          icon: achievement.icon,
          xpReward: achievement.xpReward,
        });
      } else if (!existing || existing.progress !== progress) {
        await UserAchievement.findOneAndUpdate(
          { user: userId, achievement: achievement._id },
          { $set: { progress } },
          { upsert: true, new: true }
        );
      }
    }

    if (unlockedThisPass) {
      await user.save();
    } else {
      break;
    }
  }

  return { unlocked, xpAwarded };
}

export type { AchievementDocument };
