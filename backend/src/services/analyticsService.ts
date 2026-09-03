import { User } from '../models/User';
import { Topic } from '../models/Topic';
import { Lesson } from '../models/Lesson';
import { LessonProgress } from '../models/LessonProgress';
import { QuizAttempt } from '../models/QuizAttempt';
import { UserAchievement } from '../models/UserAchievement';

export interface OverviewStats {
  totalUsers: number;
  activeUsers: number;
  totalTopics: number;
  totalLessons: number;
  totalXpEarned: number;
  lessonsCompleted: number;
  quizAttempts: number;
  achievementsUnlocked: number;
}

export async function getOverviewStats(): Promise<OverviewStats> {
  const [totalUsers, activeUsers, totalTopics, totalLessons, lessonsCompleted, quizAttempts, achievementsUnlocked, xpAggregate] =
    await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ isActive: true }),
      Topic.countDocuments({}),
      Lesson.countDocuments({}),
      LessonProgress.countDocuments({ completed: true }),
      QuizAttempt.countDocuments({}),
      UserAchievement.countDocuments({ completed: true }),
      User.aggregate<{ total: number | undefined }>([{ $group: { _id: null, total: { $sum: '$xp' } } }]),
    ]);

  return {
    totalUsers,
    activeUsers,
    totalTopics,
    totalLessons,
    totalXpEarned: xpAggregate.length > 0 ? xpAggregate[0].total ?? 0 : 0,
    lessonsCompleted,
    quizAttempts,
    achievementsUnlocked,
  };
}
