import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { AuthUser, UserRole } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'netlearn_dev_jwt_secret_change_me';

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }

  const token = header.slice(7).trim();

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id?: string };

    if (!decoded || !decoded.id) {
      res.status(401).json({ message: 'Invalid authentication token.' });
      return;
    }

    const user = await User.findById(decoded.id);

    if (!user) {
      res.status(401).json({ message: 'The account linked to this token no longer exists.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ message: 'Your account has been deactivated.' });
      return;
    }

    const authUser: AuthUser = {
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
    };

    req.user = authUser;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token. Please log in again.' });
  }
}

export const protect = authenticate;

export function requireRole(role: UserRole) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }
    if (req.user.role !== role) {
      res.status(403).json({ message: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}
