import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { User, UserDocument } from '../models/User';
import { AuthUser } from '../types';
import { checkUserAchievements, AchievementUnlock } from '../services/achievementService';

const JWT_SECRET = process.env.JWT_SECRET || 'netlearn_dev_jwt_secret_change_me';
const JWT_EXPIRES_IN: string = process.env.JWT_EXPIRES_IN || '7d';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(userId: string): string {
  return jwt.sign({ id: userId }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  } as jwt.SignOptions);
}

export function publicUser(user: UserDocument): AuthUser & {
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date | null;
} {
  return {
    id: String(user._id),
    username: user.username,
    email: user.email,
    role: user.role,
    xp: user.xp,
    level: user.level,
    avatar: user.avatar,
    equippedTitle: user.equippedTitle,
    equippedTitles: user.equippedTitles ?? [],
    bio: user.bio,
    loginCount: user.loginCount ?? 0,
    streakCount: user.streakCount ?? 0,
    bestStreakCount: user.bestStreakCount ?? 0,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt ?? null,
  };
}

export async function register(req: Request, res: Response): Promise<Response> {
  try {
    const { username, email, password } = req.body as {
      username?: string;
      email?: string;
      password?: string;
    };

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email and password are required.' });
    }

    const trimmedUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedUsername.length < 3 || trimmedUsername.length > 32) {
      return res.status(400).json({ message: 'Username must be between 3 and 32 characters.' });
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const existing = await User.findOne({ $or: [{ email: normalizedEmail }, { username: trimmedUsername }] });
    if (existing) {
      const field = existing.email === normalizedEmail ? 'email address' : 'username';
      return res.status(409).json({ message: `An account with this ${field} already exists.` });
    }

    const user = await User.create({
      username: trimmedUsername,
      email: normalizedEmail,
      password,
      role: 'USER',
    });

    const token = signToken(String(user._id));

    return res.status(201).json({
      message: 'Account created successfully. Welcome to NetLearn!',
      token,
      user: publicUser(user),
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ message: 'Unable to register. Please try again.' });
  }
}

export async function login(req: Request, res: Response): Promise<Response> {
  try {
    const { email, password } = req.body as { email?: string; password?: string };

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res
        .status(403)
        .json({ message: 'Your account has been deactivated. Please contact an administrator.' });
    }

    // Record the login and update the daily streak.
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    if (user.lastActiveDate !== today) {
      user.streakCount = user.lastActiveDate === yesterday ? user.streakCount + 1 : 1;
      user.bestStreakCount = Math.max(user.bestStreakCount, user.streakCount);
      user.lastActiveDate = today;
    }
    user.loginCount += 1;
    user.lastLoginAt = new Date();
    await user.save();

    // Login-based achievements unlock automatically (e.g. "log in 5 times").
    const achievementResult = await checkUserAchievements(String(user._id));
    const fresh = (await User.findById(user._id)) as UserDocument;

    const token = signToken(String(user._id));

    return res.json({
      message: 'Logged in successfully.',
      token,
      user: publicUser(fresh),
      achievementsUnlocked: achievementResult.unlocked,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Unable to log in. Please try again.' });
  }
}

export async function me(req: Request, res: Response): Promise<Response> {
  try {
    const user = await User.findById(req.user?.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.json({ user: publicUser(user) });
  } catch (error) {
    console.error('Me error:', error);
    return res.status(500).json({ message: 'Unable to load account. Please try again.' });
  }
}
