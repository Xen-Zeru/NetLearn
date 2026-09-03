import { Request, Response } from 'express';
import { User } from '../models/User';
import { QuizAttempt } from '../models/QuizAttempt';
import { getOverviewStats } from '../services/analyticsService';

export async function getOverview(_req: Request, res: Response): Promise<Response> {
  try {
    const stats = await getOverviewStats();

    const [recentUsers, topUsers, recentAttempts] = await Promise.all([
      User.find({}).sort({ createdAt: -1 }).limit(5).select('username email role xp level isActive createdAt'),
      User.find({ role: 'USER', isActive: true }).sort({ xp: -1 }).limit(5).select('username avatar xp level'),
      QuizAttempt.find({})
        .sort({ createdAt: -1 })
        .limit(5)
        .populate<{ user: { username: string } | null }>('user', 'username')
        .populate<{ quiz: { title: string } | null }>('quiz', 'title'),
    ]);

    return res.json({
      stats,
      recentUsers: recentUsers.map((user) => ({
        id: String(user._id),
        username: user.username,
        email: user.email,
        role: user.role,
        xp: user.xp,
        level: user.level,
        isActive: user.isActive,
        createdAt: user.createdAt,
      })),
      topUsers: topUsers.map((user) => ({
        id: String(user._id),
        username: user.username,
        avatar: user.avatar,
        xp: user.xp,
        level: user.level,
      })),
      recentQuizAttempts: recentAttempts
        .filter((attempt) => attempt.user && attempt.quiz)
        .map((attempt) => ({
          id: String(attempt._id),
          username: attempt.user?.username ?? 'Unknown',
          quizTitle: attempt.quiz?.title ?? 'Unknown quiz',
          score: attempt.score,
          total: attempt.total,
          percentage: attempt.percentage,
          passed: attempt.passed,
          createdAt: attempt.createdAt,
        })),
    });
  } catch (error) {
    console.error('Analytics overview error:', error);
    return res.status(500).json({ message: 'Unable to load analytics. Please try again.' });
  }
}
