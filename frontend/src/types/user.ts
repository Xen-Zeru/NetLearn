import { UserRole } from './auth';

export type { UserRole };

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  avatar: string;
  xp: number;
  level: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UsersResponse {
  users: AdminUser[];
}

export interface ProfileUpdatePayload {
  username: string;
}

export interface PasswordChangePayload {
  currentPassword: string;
  newPassword: string;
}

export interface MessageResponse {
  message: string;
}

export interface PublicProfileAchievement {
  id: string;
  title: string;
  rewardTitle: string;
  icon: string;
  completedAt: string | null;
}

export interface PublicProfile {
  profile: {
    id: string;
    username: string;
    avatar: string;
    equippedTitle: string;
    equippedTitles: string[];
    bio: string;
    role: UserRole;
    xp: number;
    level: number;
    createdAt: string;
  };
  stats: {
    lessonsCompleted: number;
    quizzesTaken: number;
    achievementsUnlocked: number;
    loginCount: number;
    streakCount: number;
    bestStreakCount: number;
  };
  achievements: PublicProfileAchievement[];
}

export interface PlatformStats {
  totalUsers: number;
  activeUsers: number;
  totalTopics: number;
  totalLessons: number;
  totalXpEarned: number;
  lessonsCompleted: number;
  quizAttempts: number;
  achievementsUnlocked: number;
}

export interface RecentUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  xp: number;
  level: number;
  isActive: boolean;
  createdAt: string;
}

export interface TopUser {
  id: string;
  username: string;
  avatar: string;
  xp: number;
  level: number;
}

export interface RecentQuizAttempt {
  id: string;
  username: string;
  quizTitle: string;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  createdAt: string;
}

export interface AnalyticsOverviewResponse {
  stats: PlatformStats;
  recentUsers: RecentUser[];
  topUsers: TopUser[];
  recentQuizAttempts: RecentQuizAttempt[];
}
