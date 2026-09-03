import mongoose, { Document, Model, Schema } from 'mongoose';

export interface LessonDocument extends Document {
  topic: mongoose.Types.ObjectId;
  title: string;
  slug: string;
  description: string;
  content: string;
  order: number;
  estimatedMinutes: number;
  xpReward: number;
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const lessonSchema = new Schema<LessonDocument>(
  {
    topic: {
      type: Schema.Types.ObjectId,
      ref: 'Topic',
      required: [true, 'Lesson topic is required.'],
    },
    title: {
      type: String,
      required: [true, 'Lesson title is required.'],
      trim: true,
      maxlength: [200, 'Lesson title cannot exceed 200 characters.'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Lesson description cannot exceed 500 characters.'],
    },
    content: {
      type: String,
      required: [true, 'Lesson content is required.'],
    },
    order: {
      type: Number,
      default: 0,
    },
    estimatedMinutes: {
      type: Number,
      default: 10,
      min: 1,
    },
    xpReward: {
      type: Number,
      default: 50,
      min: 0,
    },
    published: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

lessonSchema.index({ topic: 1, order: 1 });

export const Lesson: Model<LessonDocument> = mongoose.model<LessonDocument>('Lesson', lessonSchema);
