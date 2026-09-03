import mongoose, { Document, Model, Schema } from 'mongoose';

export interface TopicDocument extends Document {
  title: string;
  slug: string;
  description: string;
  icon: string;
  order: number;
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const topicSchema = new Schema<TopicDocument>(
  {
    title: {
      type: String,
      required: [true, 'Topic title is required.'],
      unique: true,
      trim: true,
      maxlength: [120, 'Topic title cannot exceed 120 characters.'],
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
      required: [true, 'Topic description is required.'],
      trim: true,
      maxlength: [1000, 'Topic description cannot exceed 1000 characters.'],
    },
    icon: {
      type: String,
      default: 'Network',
      trim: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    published: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const Topic: Model<TopicDocument> = mongoose.model<TopicDocument>('Topic', topicSchema);
