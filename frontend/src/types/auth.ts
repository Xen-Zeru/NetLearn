export type UserRole = 'USER' | 'ADMIN';

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  xp: number;
  level: number;
  avatar: string;
  equippedTitle: string;
  equippedTitles: string[];
  bio: string;
  loginCount: number;
  streakCount: number;
  bestStreakCount: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string | null;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: AuthUser;
}
