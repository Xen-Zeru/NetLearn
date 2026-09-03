import mongoose, { Document, Model, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import { UserRole } from '../types';

export interface UserDocument extends Document {
  username: string;
  email: string;
  password: string;
  role: UserRole;
  avatar: string;
  equippedTitle: string;
  equippedTitles: string[];
  bio: string;
  loginCount: number;
  lastLoginAt?: Date;
  streakCount: number;
  bestStreakCount: number;
  lastActiveDate?: string;
  xp: number;
  level: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const userSchema = new Schema<UserDocument>(
  {
    username: {
      type: String,
      required: [true, 'Username is required.'],
      unique: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters.'],
      maxlength: [32, 'Username cannot exceed 32 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: [6, 'Password must be at least 6 characters.'],
      select: false,
    },
    role: {
      type: String,
      enum: ['USER', 'ADMIN'],
      default: 'USER',
    },
    avatar: {
      type: String,
      default: '',
    },
    equippedTitle: {
      type: String,
      default: '',
      trim: true,
      maxlength: [60, 'Title cannot exceed 60 characters.'],
    },
    /** Up to 5 earned titles equipped by the user; the first is the main one. */
    equippedTitles: {
      type: [String],
      default: [],
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: [200, 'Bio cannot exceed 200 characters.'],
    },
    loginCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastLoginAt: {
      type: Date,
    },
    streakCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    bestStreakCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastActiveDate: {
      type: String,
    },
    xp: {
      type: Number,
      default: 0,
      min: 0,
    },
    level: {
      type: Number,
      default: 1,
      min: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

userSchema.index({ xp: -1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    next();
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.password);
};

export const User: Model<UserDocument> = mongoose.model<UserDocument>('User', userSchema);
