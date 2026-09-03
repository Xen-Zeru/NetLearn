import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Lesson, LessonDocument } from '../models/Lesson';
import { Topic, TopicDocument } from '../models/Topic';
import { LessonProgress } from '../models/LessonProgress';
import { User } from '../models/User';
import { checkUserAchievements } from '../services/achievementService';
import { calculateLevel } from '../services/xpService';

function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function getLessonsByTopic(req: Request, res: Response): Promise<Response> {
  try {
    const { topicId } = req.params;

    if (!isValidObjectId(topicId)) {
      return res.status(404).json({ message: 'Topic not found.' });
    }

    const topic = await Topic.findById(topicId);
    if (!topic || (!topic.published && req.user?.role !== 'ADMIN')) {
      return res.status(404).json({ message: 'Topic not found.' });
    }

    const query: Record<string, unknown> = { topic: topic._id };
    if (req.user?.role !== 'ADMIN') {
      query.published = true;
    }

    const lessons = await Lesson.find(query).sort({ order: 1 });
    const lessonIds = lessons.map((lesson) => lesson._id);

    const completedProgress = lessonIds.length
      ? await LessonProgress.find({
          user: req.user?.id,
          lesson: { $in: lessonIds },
          completed: true,
        }).select('lesson')
      : [];

    const completedSet = new Set(completedProgress.map((p) => String(p.lesson)));

    return res.json({
      lessons: lessons.map((lesson) => ({
        id: String(lesson._id),
        topic: String(lesson.topic),
        topicTitle: topic.title,
        title: lesson.title,
        slug: lesson.slug,
        description: lesson.description,
        order: lesson.order,
        estimatedMinutes: lesson.estimatedMinutes,
        xpReward: lesson.xpReward,
        published: lesson.published,
        completed: completedSet.has(String(lesson._id)),
      })),
    });
  } catch (error) {
    console.error('Get lessons error:', error);
    return res.status(500).json({ message: 'Unable to load lessons. Please try again.' });
  }
}

export async function getLesson(req: Request, res: Response): Promise<Response> {
  try {
    // Route is GET /:id
    const lessonId = req.params.id;

    if (!isValidObjectId(lessonId)) {
      return res.status(404).json({ message: 'Lesson not found.' });
    }

    const lesson = await Lesson.findById(lessonId).populate<{ topic: TopicDocument }>(
      'topic',
      'title published'
    );
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found.' });
    }

    const topic = lesson.topic as unknown as TopicDocument | null;
    const isAdmin = req.user?.role === 'ADMIN';
    if ((!lesson.published || !topic || !topic.published) && !isAdmin) {
      return res.status(404).json({ message: 'Lesson not found.' });
    }

    const progress = await LessonProgress.findOne({ user: req.user?.id, lesson: lesson._id });

    return res.json({
      lesson: {
        id: String(lesson._id),
        topic: topic ? String(topic._id) : '',
        topicTitle: topic ? topic.title : '',
        title: lesson.title,
        slug: lesson.slug,
        description: lesson.description,
        content: lesson.content,
        order: lesson.order,
        estimatedMinutes: lesson.estimatedMinutes,
        xpReward: lesson.xpReward,
        published: lesson.published,
      },
      completed: progress?.completed ?? false,
      completedAt: progress?.completedAt ?? null,
    });
  } catch (error) {
    console.error('Get lesson error:', error);
    return res.status(500).json({ message: 'Unable to load lesson. Please try again.' });
  }
}

export async function completeLesson(req: Request, res: Response): Promise<Response> {
  try {
    // Route is POST /:id/complete
    const lessonId = req.params.id;

    if (!isValidObjectId(lessonId)) {
      return res.status(404).json({ message: 'Lesson not found.' });
    }

    const lesson = await Lesson.findById(lessonId);
    if (!lesson || (!lesson.published && req.user?.role !== 'ADMIN')) {
      return res.status(404).json({ message: 'Lesson not found.' });
    }

    const user = await User.findById(req.user?.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const existing = await LessonProgress.findOne({ user: user._id, lesson: lesson._id });

    // Duplicate completion: never award XP twice for the same lesson.
    if (existing && existing.completed) {
      return res.json({
        message: 'You already completed this lesson.',
        completed: true,
        xpEarned: 0,
        totalXP: user.xp,
        level: user.level,
        achievementsUnlocked: [],
      });
    }

    if (existing) {
      existing.completed = true;
      existing.completedAt = new Date();
      await existing.save();
    } else {
      await LessonProgress.create({
        user: user._id,
        lesson: lesson._id,
        completed: true,
        completedAt: new Date(),
      });
    }

    user.xp += lesson.xpReward;
    user.level = calculateLevel(user.xp);
    await user.save();

    const achievementResult = await checkUserAchievements(String(user._id));

    return res.json({
      message: `Lesson completed! You earned +${lesson.xpReward} XP.`,
      completed: true,
      xpEarned: lesson.xpReward,
      totalXP: user.xp,
      level: user.level,
      achievementsUnlocked: achievementResult.unlocked,
    });
  } catch (error) {
    console.error('Complete lesson error:', error);
    return res.status(500).json({ message: 'Unable to complete lesson. Please try again.' });
  }
}

/* ----------------------------- Admin actions ----------------------------- */

interface LessonInput {
  topic?: string;
  title?: string;
  slug?: string;
  description?: string;
  content?: string;
  order?: number;
  estimatedMinutes?: number;
  xpReward?: number;
  published?: boolean;
}

async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  let candidate = base || 'lesson';
  let suffix = 1;
  for (;;) {
    const clash = await Lesson.findOne({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    });
    if (!clash) {
      return candidate;
    }
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

export async function adminGetAllLessons(req: Request, res: Response): Promise<Response> {
  try {
    const { topicId } = req.query as { topicId?: string };

    const query: Record<string, unknown> = {};
    if (topicId && isValidObjectId(topicId)) {
      query.topic = topicId;
    }

    const lessons = await Lesson.find(query).populate<{ topic: TopicDocument }>('topic', 'title').sort({
      order: 1,
      createdAt: 1,
    });

    return res.json({
      lessons: lessons.map((lesson) => {
        const topic = lesson.topic as unknown as TopicDocument | null;
        return {
          id: String(lesson._id),
          topic: topic ? String(topic._id) : '',
          topicTitle: topic ? topic.title : '',
          title: lesson.title,
          slug: lesson.slug,
          description: lesson.description,
          order: lesson.order,
          estimatedMinutes: lesson.estimatedMinutes,
          xpReward: lesson.xpReward,
          published: lesson.published,
          createdAt: lesson.createdAt,
          updatedAt: lesson.updatedAt,
        };
      }),
    });
  } catch (error) {
    console.error('Admin get lessons error:', error);
    return res.status(500).json({ message: 'Unable to load lessons. Please try again.' });
  }
}

export async function createLesson(req: Request, res: Response): Promise<Response> {
  try {
    const { topic, title, description, content, order, estimatedMinutes, xpReward, published } =
      req.body as LessonInput;

    if (!topic || !isValidObjectId(topic)) {
      return res.status(400).json({ message: 'A valid topic is required.' });
    }
    const topicDoc = await Topic.findById(topic);
    if (!topicDoc) {
      return res.status(404).json({ message: 'Topic not found.' });
    }
    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Lesson title is required.' });
    }
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Lesson content is required.' });
    }

    const baseSlug = slugify((req.body as LessonInput).slug || title);
    const slug = await uniqueSlug(baseSlug);

    const maxOrderDoc = await Lesson.findOne({ topic }).sort({ order: -1 }).select('order');
    const nextOrder =
      typeof order === 'number' ? order : maxOrderDoc ? maxOrderDoc.order + 1 : 1;

    const lesson = await Lesson.create({
      topic,
      title: title.trim(),
      slug,
      description: description?.trim() ?? '',
      content: content.trim(),
      order: nextOrder,
      estimatedMinutes:
        typeof estimatedMinutes === 'number' && estimatedMinutes >= 1 ? Math.round(estimatedMinutes) : 10,
      xpReward: typeof xpReward === 'number' && xpReward >= 0 ? Math.round(xpReward) : 50,
      published: published !== false,
    });

    return res.status(201).json({ message: 'Lesson created successfully.', lesson });
  } catch (error) {
    console.error('Create lesson error:', error);
    return res.status(500).json({ message: 'Unable to create lesson. Please try again.' });
  }
}

export async function updateLesson(req: Request, res: Response): Promise<Response> {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found.' });
    }

    const {
      topic,
      title,
      slug,
      description,
      content,
      order,
      estimatedMinutes,
      xpReward,
      published,
    } = req.body as LessonInput;

    if (topic !== undefined) {
      if (!isValidObjectId(topic)) {
        return res.status(400).json({ message: 'Invalid topic.' });
      }
      const topicDoc = await Topic.findById(topic);
      if (!topicDoc) {
        return res.status(404).json({ message: 'Topic not found.' });
      }
      lesson.set('topic', topic);
    }
    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ message: 'Lesson title cannot be empty.' });
      }
      lesson.title = title.trim();
    }
    if (slug !== undefined && slug.trim()) {
      lesson.slug = await uniqueSlug(slugify(slug), String(lesson._id));
    } else if (title !== undefined) {
      lesson.slug = await uniqueSlug(slugify(title), String(lesson._id));
    }
    if (description !== undefined) lesson.description = description.trim();
    if (content !== undefined) {
      if (!content.trim()) {
        return res.status(400).json({ message: 'Lesson content cannot be empty.' });
      }
      lesson.content = content.trim();
    }
    if (order !== undefined) lesson.order = order;
    if (estimatedMinutes !== undefined) {
      if (estimatedMinutes < 1) {
        return res.status(400).json({ message: 'Estimated minutes must be at least 1.' });
      }
      lesson.estimatedMinutes = Math.round(estimatedMinutes);
    }
    if (xpReward !== undefined) {
      if (xpReward < 0) {
        return res.status(400).json({ message: 'XP reward cannot be negative.' });
      }
      lesson.xpReward = Math.round(xpReward);
    }
    if (published !== undefined) lesson.published = published;

    await lesson.save();

    return res.json({ message: 'Lesson updated successfully.', lesson });
  } catch (error) {
    console.error('Update lesson error:', error);
    return res.status(500).json({ message: 'Unable to update lesson. Please try again.' });
  }
}

export async function updateLessonStatus(req: Request, res: Response): Promise<Response> {
  try {
    const { published } = req.body as { published?: boolean };
    if (typeof published !== 'boolean') {
      return res.status(400).json({ message: 'published must be a boolean.' });
    }

    const lesson = await Lesson.findByIdAndUpdate(req.params.id, { published }, { new: true });
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found.' });
    }

    return res.json({ message: published ? 'Lesson published.' : 'Lesson unpublished.', lesson });
  } catch (error) {
    console.error('Update lesson status error:', error);
    return res.status(500).json({ message: 'Unable to update lesson. Please try again.' });
  }
}

export async function deleteLesson(req: Request, res: Response): Promise<Response> {
  try {
    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found.' });
    }

    await Promise.all([
      LessonProgress.deleteMany({ lesson: lesson._id }),
      Lesson.deleteOne({ _id: lesson._id }),
    ]);

    return res.json({ message: 'Lesson deleted successfully.' });
  } catch (error) {
    console.error('Delete lesson error:', error);
    return res.status(500).json({ message: 'Unable to delete lesson. Please try again.' });
  }
}
