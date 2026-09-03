import mongoose, { Document, Model, Schema } from 'mongoose';

export const ACHIEVEMENT_TYPES = [
  'LESSONS_COMPLETED',
  'XP_EARNED',
  'LEVEL_REACHED',
  'QUIZZES_COMPLETED',
  'QUIZ_SCORE',
  'LOGINS',
  'LOGIN_STREAK',
  'CUSTOM',
] as const;

export type AchievementType = (typeof ACHIEVEMENT_TYPES)[number];

export interface AchievementDocument extends Document {
  title: string;
  description: string;
  icon: string;
  rewardTitle: string;
  type: AchievementType;
  target: number;
  xpReward: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const achievementSchema = new Schema<AchievementDocument>(
  {
    title: {
      type: String,
      required: [true, 'Achievement title is required.'],
      unique: true,
      trim: true,
      maxlength: [120, 'Achievement title cannot exceed 120 characters.'],
    },
    description: {
      type: String,
      required: [true, 'Achievement description is required.'],
      trim: true,
      maxlength: [500, 'Achievement description cannot exceed 500 characters.'],
    },
    icon: {
      type: String,
      default: 'Award',
      trim: true,
    },
    /** Cool title the user earns and may pin on their profile. */
    rewardTitle: {
      type: String,
      default: '',
      trim: true,
      maxlength: [60, 'Reward title cannot exceed 60 characters.'],
    },
    type: {
      type: String,
      enum: ACHIEVEMENT_TYPES,
      default: 'LESSONS_COMPLETED',
    },
    target: {
      type: Number,
      required: [true, 'Achievement target is required.'],
      min: [1, 'Achievement target must be greater than 0.'],
    },
    xpReward: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

achievementSchema.index({ isActive: 1 });

export const Achievement: Model<AchievementDocument> = mongoose.model<AchievementDocument>(
  'Achievement',
  achievementSchema
);
