import { AchievementUnlockSummary } from './achievement';

export interface LessonBase {
  id: string;
  topic: string;
  topicTitle?: string;
  title: string;
  slug: string;
  description: string;
  order: number;
  estimatedMinutes: number;
  xpReward: number;
  published: boolean;
}

export interface LessonListItem extends LessonBase {
  completed: boolean;
  completedAt?: string | null;
}

export interface LessonDetail extends LessonBase {
  content: string;
}

export interface LessonDetailResponse {
  lesson: LessonDetail;
  completed: boolean;
  completedAt: string | null;
}

export interface LessonsResponse {
  lessons: LessonListItem[];
}

export interface CompleteLessonResponse {
  message: string;
  completed: boolean;
  xpEarned: number;
  totalXP: number;
  level: number;
  achievementsUnlocked: AchievementUnlockSummary[];
}

export interface LessonInput {
  topic: string;
  title: string;
  description: string;
  content: string;
  order?: number;
  estimatedMinutes: number;
  xpReward: number;
  published: boolean;
}

export interface AdminLesson extends LessonBase {
  topicTitle: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminLessonsResponse {
  lessons: AdminLesson[];
}

export interface AdminLessonPayload {
  topic: string;
  title: string;
  description: string;
  content: string;
  estimatedMinutes: number;
  xpReward: number;
  published: boolean;
}
