import { Request, Response } from 'express';
import { User, UserDocument } from '../models/User';
import { LessonProgress } from '../models/LessonProgress';
import { QuizAttempt } from '../models/QuizAttempt';
import { UserAchievement } from '../models/UserAchievement';
import { Achievement, AchievementDocument } from '../models/Achievement';
import { publicUser } from './authController';
import { deleteAvatarFile, getAvatarUrl } from '../utils/avatarStorage';

async function getUserOr404(id: string, res: Response): Promise<UserDocument | null> {
  const user = await User.findById(id);
  if (!user) {
    res.status(404).json({ message: 'User not found.' });
    return null;
  }
  return user;
}

export async function getMe(req: Request, res: Response): Promise<Response> {
  const user = await User.findById(req.user?.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }
  return res.json({ user: publicUser(user) });
}

export async function updateMe(req: Request, res: Response): Promise<Response> {
  try {
    const { username } = req.body as { username?: string };

    if (!username || !username.trim()) {
      return res.status(400).json({ message: 'Username is required.' });
    }

    const trimmed = username.trim();
    if (trimmed.length < 3 || trimmed.length > 32) {
      return res.status(400).json({ message: 'Username must be between 3 and 32 characters.' });
    }

    const clash = await User.findOne({ username: trimmed, _id: { $ne: req.user?.id } });
    if (clash) {
      return res.status(409).json({ message: 'This username is already taken.' });
    }

    const user = await User.findById(req.user?.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    user.username = trimmed;
    await user.save();

    return res.json({ message: 'Profile updated successfully.', user: publicUser(user) });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ message: 'Unable to update profile. Please try again.' });
  }
}

export async function changePassword(req: Request, res: Response): Promise<Response> {
  try {
    const { currentPassword, newPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
    };

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters long.' });
    }

    const user = await User.findById(req.user?.id).select('+password');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    return res.json({ message: 'Password changed successfully.' });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ message: 'Unable to change password. Please try again.' });
  }
}

export async function uploadAvatar(req: Request, res: Response): Promise<Response> {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: 'Please select an image to upload.' });
    }

    const user = await User.findById(req.user?.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user.avatar) {
      deleteAvatarFile(user.avatar);
    }

    user.avatar = getAvatarUrl(req, file.filename);
    await user.save();

    return res.json({
      message: 'Avatar updated successfully.',
      avatar: user.avatar,
      user: publicUser(user),
    });
  } catch (error) {
    console.error('Upload avatar error:', error);
    return res.status(500).json({ message: 'Unable to upload avatar. Please try again.' });
  }
}

export async function removeAvatar(req: Request, res: Response): Promise<Response> {
  try {
    const user = await User.findById(req.user?.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user.avatar) {
      deleteAvatarFile(user.avatar);
    }

    user.avatar = '';
    await user.save();

    return res.json({ message: 'Avatar removed.', user: publicUser(user) });
  } catch (error) {
    console.error('Remove avatar error:', error);
    return res.status(500).json({ message: 'Unable to remove avatar. Please try again.' });
  }
}

/**
 * Equips (or clears) the profile titles. Users may pick up to 5 titles that
 * are the rewardTitle of achievements they have actually unlocked. The order
 * matters: the first title is the main one shown next to their name.
 * Also accepts the legacy single-title payload ({ title }) for compatibility.
 */
export async function updateMyTitle(req: Request, res: Response): Promise<Response> {
  try {
    const { titles, title } = req.body as { titles?: unknown; title?: unknown };

    let requested: string[];
    if (Array.isArray(titles)) {
      if (titles.some((t) => typeof t !== 'string')) {
        return res.status(400).json({ message: 'titles must be an array of strings.' });
      }
      requested = Array.from(
        new Set((titles as string[]).map((t) => t.trim()).filter((t) => t.length > 0))
      );
    } else if (typeof title === 'string') {
      requested = title.trim() ? [title.trim()] : [];
    } else {
      return res.status(400).json({ message: 'titles array is required.' });
    }

    if (requested.length > 5) {
      return res.status(400).json({ message: 'You can equip at most 5 titles.' });
    }
    if (requested.some((t) => t.length > 60)) {
      return res.status(400).json({ message: 'Titles cannot exceed 60 characters.' });
    }

    const user = await User.findById(req.user?.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (requested.length === 0) {
      user.equippedTitles = [];
      user.equippedTitle = '';
      await user.save();
      return res.json({ message: 'Titles cleared.', user: publicUser(user) });
    }

    const completed = await UserAchievement.find({ user: user._id, completed: true }).populate<{
      achievement: AchievementDocument | null;
    }>('achievement', 'rewardTitle');

    const earnedMap = new Map<string, string>();
    for (const record of completed) {
      if (record.achievement?.rewardTitle) {
        earnedMap.set(
          record.achievement.rewardTitle.toLowerCase(),
          record.achievement.rewardTitle
        );
      }
    }

    const canonical: string[] = [];
    for (const requestedTitle of requested) {
      const earnedCanonical = earnedMap.get(requestedTitle.toLowerCase());
      if (!earnedCanonical) {
        return res.status(400).json({
          message: `You have not earned the title "${requestedTitle}" yet. Unlock its achievement first.`,
        });
      }
      if (!canonical.includes(earnedCanonical)) {
        canonical.push(earnedCanonical);
      }
    }

    user.equippedTitles = canonical;
    user.equippedTitle = canonical[0];
    await user.save();

    return res.json({
      message: `Titles equipped (${canonical.length}/5). Main title: ${canonical[0]}`,
      user: publicUser(user),
    });
  } catch (error) {
    console.error('Update title error:', error);
    return res.status(500).json({ message: 'Unable to update titles. Please try again.' });
  }
}

export async function updateMyBio(req: Request, res: Response): Promise<Response> {
  try {
    const { bio } = req.body as { bio?: unknown };

    if (typeof bio !== 'string') {
      return res.status(400).json({ message: 'bio must be a string.' });
    }

    const trimmed = bio.trim();
    if (trimmed.length > 200) {
      return res.status(400).json({ message: 'Bio cannot exceed 200 characters.' });
    }

    const user = await User.findById(req.user?.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    user.bio = trimmed;
    await user.save();

    return res.json({ message: 'Bio updated.', user: publicUser(user) });
  } catch (error) {
    console.error('Update bio error:', error);
    return res.status(500).json({ message: 'Unable to update bio. Please try again.' });
  }
}

/**
 * Public view of another user's profile (used by "stalking" from the
 * leaderboard). Deliberately excludes email and any editable data.
 */
export async function getPublicProfile(req: Request, res: Response): Promise<Response> {
  try {
    const target = await User.findById(req.params.id);

    if (!target || !target.isActive) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const [lessonsCompleted, quizzesTaken, completedAchievements] = await Promise.all([
      LessonProgress.countDocuments({ user: target._id, completed: true }),
      QuizAttempt.countDocuments({ user: target._id }),
      UserAchievement.find({ user: target._id, completed: true })
        .sort({ completedAt: -1 })
        .populate<{ achievement: AchievementDocument | null }>('achievement', 'title rewardTitle icon'),
    ]);

    return res.json({
      profile: {
        id: String(target._id),
        username: target.username,
        avatar: target.avatar,
        equippedTitle: target.equippedTitle,
        equippedTitles: target.equippedTitles ?? [],
        bio: target.bio,
        role: target.role,
        xp: target.xp,
        level: target.level,
        createdAt: target.createdAt,
      },
      stats: {
        lessonsCompleted,
        quizzesTaken,
        achievementsUnlocked: completedAchievements.length,
        loginCount: target.loginCount ?? 0,
        streakCount: target.streakCount ?? 0,
        bestStreakCount: target.bestStreakCount ?? 0,
      },
      achievements: completedAchievements
        .filter((record) => record.achievement)
        .map((record) => ({
          id: String(record.achievement!._id),
          title: record.achievement!.title,
          rewardTitle: record.achievement!.rewardTitle,
          icon: record.achievement!.icon,
          completedAt: record.completedAt ?? null,
        })),
    });
  } catch (error) {
    console.error('Public profile error:', error);
    return res.status(500).json({ message: 'Unable to load profile. Please try again.' });
  }
}

/* ----------------------------- Admin actions ----------------------------- */

export async function getAllUsers(req: Request, res: Response): Promise<Response> {
  try {
    const users = await User.find({}).sort({ createdAt: -1 }).select('-password');
    return res.json({
      users: users.map((user) => ({
        id: String(user._id),
        username: user.username,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        xp: user.xp,
        level: user.level,
        isActive: user.isActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })),
    });
  } catch (error) {
    console.error('Get users error:', error);
    return res.status(500).json({ message: 'Unable to load users. Please try again.' });
  }
}

export async function updateUserRole(req: Request, res: Response): Promise<Response> {
  try {
    const { role } = req.body as { role?: string };

    if (role !== 'USER' && role !== 'ADMIN') {
      return res.status(400).json({ message: 'Role must be either USER or ADMIN.' });
    }
    if (req.params.id === req.user?.id) {
      return res.status(400).json({ message: 'You cannot change your own role.' });
    }

    const user = await getUserOr404(req.params.id, res);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    user.role = role;
    await user.save();

    return res.json({ message: `Role updated to ${role}.`, user: publicUser(user) });
  } catch (error) {
    console.error('Update role error:', error);
    return res.status(500).json({ message: 'Unable to update role. Please try again.' });
  }
}

export async function updateUserStatus(req: Request, res: Response): Promise<Response> {
  try {
    const { isActive } = req.body as { isActive?: boolean };

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ message: 'isActive must be a boolean.' });
    }
    if (req.params.id === req.user?.id) {
      return res.status(400).json({ message: 'You cannot deactivate your own account.' });
    }

    const user = await getUserOr404(req.params.id, res);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    user.isActive = isActive;
    await user.save();

    return res.json({
      message: isActive ? 'User activated.' : 'User deactivated.',
      user: publicUser(user),
    });
  } catch (error) {
    console.error('Update status error:', error);
    return res.status(500).json({ message: 'Unable to update status. Please try again.' });
  }
}

export async function deleteUser(req: Request, res: Response): Promise<Response> {
  try {
    if (req.params.id === req.user?.id) {
      return res.status(400).json({ message: 'You cannot delete your own account.' });
    }

    const user = await getUserOr404(req.params.id, res);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user.avatar) {
      deleteAvatarFile(user.avatar);
    }

    await Promise.all([
      LessonProgress.deleteMany({ user: user._id }),
      UserAchievement.deleteMany({ user: user._id }),
      QuizAttempt.deleteMany({ user: user._id }),
      User.deleteOne({ _id: user._id }),
    ]);

    return res.json({ message: 'User deleted successfully.' });
  } catch (error) {
    console.error('Delete user error:', error);
    return res.status(500).json({ message: 'Unable to delete user. Please try again.' });
  }
}
