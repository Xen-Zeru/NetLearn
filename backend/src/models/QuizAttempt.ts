import mongoose, { Document, Model, Schema } from 'mongoose';

export interface QuizAttemptDocument extends Document {
  user: mongoose.Types.ObjectId;
  quiz: mongoose.Types.ObjectId;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  answers: number[];
  createdAt: Date;
  updatedAt: Date;
}

const quizAttemptSchema = new Schema<QuizAttemptDocument>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    quiz: {
      type: Schema.Types.ObjectId,
      ref: 'Quiz',
      required: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    percentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    passed: {
      type: Boolean,
      default: false,
    },
    answers: {
      type: [Number],
      default: [],
    },
  },
  { timestamps: true }
);

quizAttemptSchema.index({ user: 1, quiz: 1 });
quizAttemptSchema.index({ percentage: -1 });

export const QuizAttempt: Model<QuizAttemptDocument> = mongoose.model<QuizAttemptDocument>(
  'QuizAttempt',
  quizAttemptSchema
);
