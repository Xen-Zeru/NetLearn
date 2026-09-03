import { Request, Response } from 'express';
import { User } from '../models/User';

export async function getLeaderboard(req: Request, res: Response): Promise<Response> {
  try {
    const limitParam = Number(req.query.limit);
    const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 100) : 100;

    const users = await User.find({ role: 'USER', isActive: true })
      .sort({ xp: -1, createdAt: 1 })
      .limit(limit)
      .select('username avatar xp level');

    const leaderboard = users.map((user, index) => ({
      rank: index + 1,
      id: String(user._id),
      username: user.username,
      avatar: user.avatar,
      xp: user.xp,
      level: user.level,
    }));

    const currentUserId = req.user?.id;
    const currentUser = currentUserId
      ? leaderboard.find((entry) => entry.id === currentUserId)
      : undefined;

    return res.json({ leaderboard, currentUser });
  } catch (error) {
    console.error('Leaderboard error:', error);
    return res.status(500).json({ message: 'Unable to load leaderboard. Please try again.' });
  }
}
