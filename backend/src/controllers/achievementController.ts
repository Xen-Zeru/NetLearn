import { Request, Response } from 'express';
import { Achievement, ACHIEVEMENT_TYPES, AchievementType, AchievementDocument } from '../models/Achievement';
import { UserAchievement } from '../models/UserAchievement';
import { User } from '../models/User';
import { checkUserAchievements, getProgressStats, ProgressStats } from '../services/achievementService';

function parseType(value: unknown): AchievementType | null {
  return typeof value === 'string' && (ACHIEVEMENT_TYPES as readonly string[]).includes(value)
    ? (value as AchievementType)
    : null;
}

function achievementPayload(achievement: AchievementDocument | null) {
  if (!achievement) {
    return null;
  }
  return {
    id: String(achievement._id),
    title: achievement.title,
    description: achievement.description,
    icon: achievement.icon,
    rewardTitle: achievement.rewardTitle,
    type: achievement.type,
    target: achievement.target,
    xpReward: achievement.xpReward,
    isActive: achievement.isActive,
    createdAt: achievement.createdAt,
    updatedAt: achievement.updatedAt,
  };
}

export async function getAchievements(_req: Request, res: Response): Promise<Response> {
  try {
    const achievements = await Achievement.find({ isActive: true }).sort({ target: 1, createdAt: 1 });
    return res.json({ achievements: achievements.map((a) => achievementPayload(a)) });
  } catch (error) {
    console.error('Get achievements error:', error);
    return res.status(500).json({ message: 'Unable to load achievements. Please try again.' });
  }
}

export async function getMyAchievements(req: Request, res: Response): Promise<Response> {
  try {
    const user = await User.findById(req.user?.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Idempotent catch-up so achievements created after the user already met
    // their target unlock (and award XP) without waiting for the next action.
    await checkUserAchievements(String(user._id));

    const achievements = await Achievement.find({ isActive: true }).sort({ target: 1, createdAt: 1 });
    const records = await UserAchievement.find({ user: user._id });
    const recordMap = new Map(records.map((record) => [String(record.achievement), record]));

    const stats: ProgressStats = await getProgressStats(
      String(user._id),
      user.xp,
      user.level,
      user.loginCount ?? 0,
      user.streakCount ?? 0
    );

    const items = achievements.map((achievement) => {
      const record = recordMap.get(String(achievement._id));
      const live = stats[achievement.type] ?? 0;
      const progress = record?.completed ? achievement.target : Math.min(live, achievement.target);
      return {
        id: String(achievement._id),
        title: achievement.title,
        description: achievement.description,
        icon: achievement.icon,
        rewardTitle: achievement.rewardTitle,
        type: achievement.type,
        target: achievement.target,
        xpReward: achievement.xpReward,
        progress,
        completed: record?.completed ?? false,
        completedAt: record?.completedAt ?? null,
      };
    });

    const total = items.length;
    const unlockedCount = items.filter((item) => item.completed).length;
    const inProgressCount = items.filter(
      (item) => !item.completed && item.progress > 0 && item.progress < item.target
    ).length;
    const completionPercent =
      total > 0 ? Math.round((unlockedCount / total) * 100) : 0;

    return res.json({
      achievements: items,
      stats: {
        total,
        unlocked: unlockedCount,
        inProgress: inProgressCount,
        completionPercent,
      },
    });
  } catch (error) {
    console.error('Get my achievements error:', error);
    return res.status(500).json({ message: 'Unable to load your achievements. Please try again.' });
  }
}

export async function getAchievementById(req: Request, res: Response): Promise<Response> {
  try {
    const achievement = await Achievement.findById(req.params.id);
    if (!achievement || (!achievement.isActive && req.user?.role !== 'ADMIN')) {
      return res.status(404).json({ message: 'Achievement not found.' });
    }

    const record = await UserAchievement.findOne({
      user: req.user?.id,
      achievement: achievement._id,
    });

    return res.json({
      achievement: achievementPayload(achievement),
      progress: record?.progress ?? 0,
      completed: record?.completed ?? false,
      completedAt: record?.completedAt ?? null,
    });
  } catch (error) {
    console.error('Get achievement error:', error);
    return res.status(500).json({ message: 'Unable to load achievement. Please try again.' });
  }
}

/* ----------------------------- Admin actions ----------------------------- */

export async function adminGetAllAchievements(_req: Request, res: Response): Promise<Response> {
  try {
    const achievements = await Achievement.find({}).sort({ createdAt: 1 });

    const counts = await UserAchievement.aggregate<{ _id: string; achieved: number }>([
      { $match: { completed: true } },
      { $group: { _id: '$achievement', achieved: { $sum: 1 } } },
    ]);
    const achievedMap = new Map(counts.map((count) => [String(count._id), count.achieved]));

    const totalUsers = await User.countDocuments({ role: 'USER' });

    return res.json({
      achievements: achievements.map((achievement) => ({
        ...achievementPayload(achievement),
        usersAchieved: achievedMap.get(String(achievement._id)) ?? 0,
        totalUsers,
      })),
    });
  } catch (error) {
    console.error('Admin get achievements error:', error);
    return res.status(500).json({ message: 'Unable to load achievements. Please try again.' });
  }
}

export async function createAchievement(req: Request, res: Response): Promise<Response> {
  try {
    const { title, description, icon, type, target, xpReward, isActive, rewardTitle } = req.body as {
      title?: string;
      description?: string;
      icon?: string;
      type?: string;
      target?: number;
      xpReward?: number;
      isActive?: boolean;
      rewardTitle?: string;
    };

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Title is required.' });
    }
    if (!description || !description.trim()) {
      return res.status(400).json({ message: 'Description is required.' });
    }
    if (typeof target !== 'number' || target < 1) {
      return res.status(400).json({ message: 'Target must be greater than 0.' });
    }
    if (typeof xpReward !== 'number' || xpReward < 0) {
      return res.status(400).json({ message: 'XP reward cannot be negative.' });
    }
    if (rewardTitle && rewardTitle.trim().length > 60) {
      return res.status(400).json({ message: 'Reward title cannot exceed 60 characters.' });
    }

    const achievementType = parseType(type);
    if (!achievementType) {
      return res.status(400).json({ message: 'Invalid achievement type.' });
    }

    const achievement = await Achievement.create({
      title: title.trim(),
      description: description.trim(),
      icon: icon?.trim() || 'Award',
      rewardTitle: rewardTitle?.trim() ?? '',
      type: achievementType,
      target: Math.round(target),
      xpReward: Math.round(xpReward),
      isActive: isActive !== false,
    });

    return res.status(201).json({
      message: 'Achievement created successfully.',
      achievement: achievementPayload(achievement),
    });
  } catch (error) {
    console.error('Create achievement error:', error);
    return res.status(500).json({ message: 'Unable to create achievement. Please try again.' });
  }
}

export async function updateAchievement(req: Request, res: Response): Promise<Response> {
  try {
    const achievement = await Achievement.findById(req.params.id);
    if (!achievement) {
      return res.status(404).json({ message: 'Achievement not found.' });
    }

    const { title, description, icon, type, target, xpReward, isActive, rewardTitle } = req.body as {
      title?: string;
      description?: string;
      icon?: string;
      type?: string;
      target?: number;
      xpReward?: number;
      isActive?: boolean;
      rewardTitle?: string;
    };

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ message: 'Title cannot be empty.' });
      }
      achievement.title = title.trim();
    }
    if (description !== undefined) {
      if (!description.trim()) {
        return res.status(400).json({ message: 'Description cannot be empty.' });
      }
      achievement.description = description.trim();
    }
    if (icon !== undefined) achievement.icon = icon.trim() || 'Award';
    if (rewardTitle !== undefined) {
      if (rewardTitle.trim().length > 60) {
        return res.status(400).json({ message: 'Reward title cannot exceed 60 characters.' });
      }
      achievement.rewardTitle = rewardTitle.trim();
    }
    if (type !== undefined) {
      const achievementType = parseType(type);
      if (!achievementType) {
        return res.status(400).json({ message: 'Invalid achievement type.' });
      }
      achievement.type = achievementType;
    }
    if (target !== undefined) {
      if (typeof target !== 'number' || target < 1) {
        return res.status(400).json({ message: 'Target must be greater than 0.' });
      }
      achievement.target = Math.round(target);
    }
    if (xpReward !== undefined) {
      if (typeof xpReward !== 'number' || xpReward < 0) {
        return res.status(400).json({ message: 'XP reward cannot be negative.' });
      }
      achievement.xpReward = Math.round(xpReward);
    }
    if (isActive !== undefined) achievement.isActive = isActive;

    await achievement.save();

    return res.json({
      message: 'Achievement updated successfully.',
      achievement: achievementPayload(achievement),
    });
  } catch (error) {
    console.error('Update achievement error:', error);
    return res.status(500).json({ message: 'Unable to update achievement. Please try again.' });
  }
}

export async function updateAchievementStatus(req: Request, res: Response): Promise<Response> {
  try {
    const { isActive } = req.body as { isActive?: boolean };
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ message: 'isActive must be a boolean.' });
    }

    const achievement = await Achievement.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true }
    );
    if (!achievement) {
      return res.status(404).json({ message: 'Achievement not found.' });
    }

    return res.json({
      message: isActive ? 'Achievement activated.' : 'Achievement deactivated.',
      achievement: achievementPayload(achievement),
    });
  } catch (error) {
    console.error('Update achievement status error:', error);
    return res.status(500).json({ message: 'Unable to update achievement. Please try again.' });
  }
}

export async function deleteAchievement(req: Request, res: Response): Promise<Response> {
  try {
    const achievement = await Achievement.findById(req.params.id);
    if (!achievement) {
      return res.status(404).json({ message: 'Achievement not found.' });
    }

    await Promise.all([
      UserAchievement.deleteMany({ achievement: achievement._id }),
      Achievement.deleteOne({ _id: achievement._id }),
    ]);

    return res.json({ message: 'Achievement deleted successfully.' });
  } catch (error) {
    console.error('Delete achievement error:', error);
    return res.status(500).json({ message: 'Unable to delete achievement. Please try again.' });
  }
}

export async function getAchievementStats(req: Request, res: Response): Promise<Response> {
  try {
    const achievement = await Achievement.findById(req.params.id);
    if (!achievement) {
      return res.status(404).json({ message: 'Achievement not found.' });
    }

    const totalUsers = await User.countDocuments({ role: 'USER' });

    const [unlocked, inProgress] = await Promise.all([
      UserAchievement.countDocuments({ achievement: achievement._id, completed: true }),
      UserAchievement.countDocuments({
        achievement: achievement._id,
        completed: false,
        progress: { $gt: 0 },
      }),
    ]);

    const percentage = totalUsers > 0 ? Math.round((unlocked / totalUsers) * 1000) / 10 : 0;
    const notStarted = Math.max(totalUsers - unlocked - inProgress, 0);

    const records = await UserAchievement.find({ achievement: achievement._id })
      .sort({ completed: -1, progress: -1, completedAt: -1 })
      .limit(50)
      .populate<{ user: { username: string; avatar: string; level: number } | null }>(
        'user',
        'username avatar level'
      );

    const users = records
      .filter((record) => record.user)
      .map((record) => ({
        id: String(record._id),
        username: record.user?.username ?? 'Unknown',
        avatar: record.user?.avatar ?? '',
        level: record.user?.level ?? 1,
        progress: record.progress,
        completed: record.completed,
        completedAt: record.completedAt ?? null,
      }));

    return res.json({
      achievement: achievementPayload(achievement),
      totalUsers,
      unlocked,
      inProgress,
      notStarted,
      percentage,
      users,
    });
  } catch (error) {
    console.error('Get achievement stats error:', error);
    return res.status(500).json({ message: 'Unable to load statistics. Please try again.' });
  }
}
