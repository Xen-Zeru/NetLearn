export type AchievementType =
  | 'LESSONS_COMPLETED'
  | 'XP_EARNED'
  | 'LEVEL_REACHED'
  | 'QUIZZES_COMPLETED'
  | 'QUIZ_SCORE'
  | 'LOGINS'
  | 'LOGIN_STREAK'
  | 'CUSTOM';

export const ACHIEVEMENT_TYPES: AchievementType[] = [
  'LESSONS_COMPLETED',
  'XP_EARNED',
  'LEVEL_REACHED',
  'QUIZZES_COMPLETED',
  'QUIZ_SCORE',
  'LOGINS',
  'LOGIN_STREAK',
  'CUSTOM',
];

export const ACHIEVEMENT_TYPE_LABELS: Record<AchievementType, string> = {
  LESSONS_COMPLETED: 'Lessons Completed',
  XP_EARNED: 'XP Earned',
  LEVEL_REACHED: 'Level Reached',
  QUIZZES_COMPLETED: 'Quizzes Completed',
  QUIZ_SCORE: 'Quiz Score',
  LOGINS: 'Total Logins',
  LOGIN_STREAK: 'Login Streak',
  CUSTOM: 'Custom',
};

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  /** Cool title the user earns and may pin on their profile. */
  rewardTitle: string;
  type: AchievementType;
  target: number;
  xpReward: number;
  isActive: boolean;
}

export interface MyAchievement extends Achievement {
  progress: number;
  completed: boolean;
  completedAt: string | null;
}

export interface MyAchievementsStats {
  total: number;
  unlocked: number;
  inProgress: number;
  completionPercent: number;
}

export interface MyAchievementsResponse {
  achievements: MyAchievement[];
  stats: MyAchievementsStats;
}

export interface AchievementUnlockSummary {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
}

export interface AdminAchievement extends Achievement {
  usersAchieved: number;
  totalUsers: number;
}

export interface AdminAchievementsResponse {
  achievements: AdminAchievement[];
}

export interface AchievementInput {
  title: string;
  description: string;
  icon: string;
  rewardTitle: string;
  type: AchievementType;
  target: number;
  xpReward: number;
  isActive: boolean;
}

export interface AchievementUserProgress {
  id: string;
  username: string;
  avatar: string;
  level: number;
  progress: number;
  completed: boolean;
  completedAt: string | null;
}

export interface AchievementStats {
  achievement: Achievement;
  totalUsers: number;
  unlocked: number;
  inProgress: number;
  notStarted: number;
  percentage: number;
  users: AchievementUserProgress[];
}

/** Human-readable unit for achievement progress, e.g. "3 / 5 lessons". */
export function achievementUnit(type: AchievementType): string {
  switch (type) {
    case 'LESSONS_COMPLETED':
      return 'lessons';
    case 'QUIZZES_COMPLETED':
      return 'quizzes';
    case 'XP_EARNED':
      return 'XP';
    case 'LEVEL_REACHED':
      return '';
    case 'QUIZ_SCORE':
      return '%';
    case 'LOGINS':
      return 'logins';
    case 'LOGIN_STREAK':
      return 'day streak';
    default:
      return 'progress';
  }
}
