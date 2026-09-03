import { AchievementUnlockSummary } from './achievement';

export interface QuizQuestionPublic {
  question: string;
  options: string[];
}

export interface QuizQuestionAdmin {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface QuizPublic {
  id: string;
  topic: string;
  topicTitle: string;
  title: string;
  description: string;
  xpReward: number;
  passingScore: number;
  published: boolean;
  questions: QuizQuestionPublic[];
}

export interface QuizListItem {
  id: string;
  topic: string;
  topicTitle: string;
  title: string;
  description: string;
  questionCount: number;
  xpReward: number;
  passingScore: number;
  published: boolean;
  attempts: number;
  bestScore: number | null;
}

export interface QuizzesResponse {
  quizzes: QuizListItem[];
}

export interface QuizResponse {
  quiz: QuizPublic;
}

export interface SubmitQuizResponse {
  message: string;
  attempt: {
    id: string;
    score: number;
    total: number;
    percentage: number;
    passed: boolean;
  };
  correctAnswers: number[];
  xpEarned: number;
  totalXP: number;
  level: number;
  achievementsUnlocked: AchievementUnlockSummary[];
}

export interface AdminQuiz {
  id: string;
  topic: string;
  topicTitle: string;
  title: string;
  description: string;
  questionCount: number;
  xpReward: number;
  passingScore: number;
  published: boolean;
  questions: QuizQuestionAdmin[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminQuizzesResponse {
  quizzes: AdminQuiz[];
}

export interface QuizInput {
  topic: string;
  title: string;
  description: string;
  questions: QuizQuestionAdmin[];
  xpReward: number;
  passingScore: number;
  published: boolean;
}
