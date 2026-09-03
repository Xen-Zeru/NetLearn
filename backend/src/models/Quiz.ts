import mongoose, { Document, Model, Schema } from 'mongoose';

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  order: number;
}

export interface QuizDocument extends Document {
  topic?: mongoose.Types.ObjectId;
  title: string;
  description: string;
  questions: QuizQuestion[];
  xpReward: number;
  passingScore: number;
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const questionSchema = new Schema<QuizQuestion>(
  {
    question: {
      type: String,
      required: true,
      trim: true,
    },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (options: string[]) => options.length >= 2,
        message: 'Each question needs at least 2 answer options.',
      },
    },
    correctIndex: {
      type: Number,
      required: true,
      min: 0,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const quizSchema = new Schema<QuizDocument>(
  {
    topic: {
      type: Schema.Types.ObjectId,
      ref: 'Topic',
    },
    title: {
      type: String,
      required: [true, 'Quiz title is required.'],
      trim: true,
      maxlength: [200, 'Quiz title cannot exceed 200 characters.'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Quiz description cannot exceed 500 characters.'],
    },
    questions: {
      type: [questionSchema],
      validate: {
        validator: (questions: QuizQuestion[]) => questions.length > 0,
        message: 'A quiz needs at least one question.',
      },
    },
    xpReward: {
      type: Number,
      default: 50,
      min: 0,
    },
    passingScore: {
      type: Number,
      default: 60,
      min: 0,
      max: 100,
    },
    published: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

quizSchema.index({ published: 1 });

export const Quiz: Model<QuizDocument> = mongoose.model<QuizDocument>('Quiz', quizSchema);
