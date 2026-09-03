import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Topic, TopicDocument } from '../models/Topic';
import { Lesson } from '../models/Lesson';
import { LessonProgress } from '../models/LessonProgress';
import { Quiz } from '../models/Quiz';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

interface TopicWithProgress {
  id: string;
  title: string;
  slug: string;
  description: string;
  icon: string;
  order: number;
  published: boolean;
  lessonCount: number;
  completedLessons: number;
  completionPercent: number;
}

export async function getTopics(req: Request, res: Response): Promise<Response> {
  try {
    const topics = await Topic.find({ published: true }).sort({ order: 1, title: 1 });

    const publishedLessons = await Lesson.find({ published: true }).select('topic');
    const lessonCounts = new Map<string, number>();
    for (const lesson of publishedLessons) {
      const key = String(lesson.topic);
      lessonCounts.set(key, (lessonCounts.get(key) ?? 0) + 1);
    }

    const completed = await LessonProgress.find({ user: req.user?.id, completed: true }).select(
      'lesson'
    );
    const completedIds = completed.map((p) => p.lesson);
    const completedLessons = completedIds.length
      ? await Lesson.find({ _id: { $in: completedIds } }).select('topic')
      : [];

    const completedCounts = new Map<string, number>();
    for (const lesson of completedLessons) {
      const key = String(lesson.topic);
      completedCounts.set(key, (completedCounts.get(key) ?? 0) + 1);
    }

    const items: TopicWithProgress[] = topics.map((topic: TopicDocument) => {
      const lessonCount = lessonCounts.get(String(topic._id)) ?? 0;
      const completedCount = completedCounts.get(String(topic._id)) ?? 0;
      return {
        id: String(topic._id),
        title: topic.title,
        slug: topic.slug,
        description: topic.description,
        icon: topic.icon,
        order: topic.order,
        published: topic.published,
        lessonCount,
        completedLessons: completedCount,
        completionPercent:
          lessonCount > 0 ? Math.round((completedCount / lessonCount) * 100) : 0,
      };
    });

    return res.json({ topics: items });
  } catch (error) {
    console.error('Get topics error:', error);
    return res.status(500).json({ message: 'Unable to load topics. Please try again.' });
  }
}

export async function getTopic(req: Request, res: Response): Promise<Response> {
  try {
    // Route is GET /:id
    const topicId = req.params.id;

    if (!isValidObjectId(topicId)) {
      return res.status(404).json({ message: 'Topic not found.' });
    }

    const topic = await Topic.findById(topicId);
    if (!topic || (!topic.published && req.user?.role !== 'ADMIN')) {
      return res.status(404).json({ message: 'Topic not found.' });
    }

    const lessonQuery: Record<string, unknown> = { topic: topic._id };
    if (req.user?.role !== 'ADMIN') {
      lessonQuery.published = true;
    }

    const lessons = await Lesson.find(lessonQuery).sort({ order: 1 });
    const lessonIds = lessons.map((lesson) => lesson._id);

    const completedProgress = lessonIds.length
      ? await LessonProgress.find({
          user: req.user?.id,
          lesson: { $in: lessonIds },
          completed: true,
        }).select('lesson completedAt')
      : [];

    const completedMap = new Map<string, Date>();
    for (const progress of completedProgress) {
      completedMap.set(String(progress.lesson), progress.completedAt ?? new Date());
    }

    return res.json({
      topic: {
        id: String(topic._id),
        title: topic.title,
        slug: topic.slug,
        description: topic.description,
        icon: topic.icon,
        order: topic.order,
        published: topic.published,
      },
      lessons: lessons.map((lesson) => ({
        id: String(lesson._id),
        topic: String(lesson.topic),
        title: lesson.title,
        slug: lesson.slug,
        description: lesson.description,
        order: lesson.order,
        estimatedMinutes: lesson.estimatedMinutes,
        xpReward: lesson.xpReward,
        published: lesson.published,
        completed: completedMap.has(String(lesson._id)),
        completedAt: completedMap.get(String(lesson._id)) ?? null,
      })),
    });
  } catch (error) {
    console.error('Get topic error:', error);
    return res.status(500).json({ message: 'Unable to load topic. Please try again.' });
  }
}

/* ----------------------------- Admin actions ----------------------------- */

export async function adminGetAllTopics(_req: Request, res: Response): Promise<Response> {
  try {
    const topics = await Topic.find({}).sort({ order: 1, createdAt: 1 });

    const lessons = await Lesson.find({}).select('topic');
    const lessonCounts = new Map<string, number>();
    for (const lesson of lessons) {
      const key = String(lesson.topic);
      lessonCounts.set(key, (lessonCounts.get(key) ?? 0) + 1);
    }

    return res.json({
      topics: topics.map((topic: TopicDocument) => ({
        id: String(topic._id),
        title: topic.title,
        slug: topic.slug,
        description: topic.description,
        icon: topic.icon,
        order: topic.order,
        published: topic.published,
        lessonCount: lessonCounts.get(String(topic._id)) ?? 0,
        createdAt: topic.createdAt,
        updatedAt: topic.updatedAt,
      })),
    });
  } catch (error) {
    console.error('Admin get topics error:', error);
    return res.status(500).json({ message: 'Unable to load topics. Please try again.' });
  }
}

export async function createTopic(req: Request, res: Response): Promise<Response> {
  try {
    const { title, description, icon, order, published } = req.body as {
      title?: string;
      description?: string;
      icon?: string;
      order?: number;
      published?: boolean;
    };

    if (!title || !title.trim() || !description || !description.trim()) {
      return res.status(400).json({ message: 'Title and description are required.' });
    }

    const slug = slugify(title);
    const slugClash = await Topic.findOne({ slug });
    if (slugClash) {
      return res.status(409).json({ message: 'A topic with a similar title already exists.' });
    }

    const topic = await Topic.create({
      title: title.trim(),
      slug,
      description: description.trim(),
      icon: icon?.trim() || 'Network',
      order: typeof order === 'number' ? order : 0,
      published: published !== false,
    });

    return res.status(201).json({ message: 'Topic created successfully.', topic });
  } catch (error) {
    console.error('Create topic error:', error);
    return res.status(500).json({ message: 'Unable to create topic. Please try again.' });
  }
}

export async function updateTopic(req: Request, res: Response): Promise<Response> {
  try {
    const topic = await Topic.findById(req.params.id);
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found.' });
    }

    const { title, description, icon, order, published } = req.body as {
      title?: string;
      description?: string;
      icon?: string;
      order?: number;
      published?: boolean;
    };

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ message: 'Title cannot be empty.' });
      }
      const newSlug = slugify(title);
      const slugClash = await Topic.findOne({ slug: newSlug, _id: { $ne: topic._id } });
      if (slugClash) {
        return res.status(409).json({ message: 'A topic with a similar title already exists.' });
      }
      topic.title = title.trim();
      topic.slug = newSlug;
    }
    if (description !== undefined) {
      if (!description.trim()) {
        return res.status(400).json({ message: 'Description cannot be empty.' });
      }
      topic.description = description.trim();
    }
    if (icon !== undefined) topic.icon = icon.trim() || 'Network';
    if (order !== undefined) topic.order = order;
    if (published !== undefined) topic.published = published;

    await topic.save();

    return res.json({ message: 'Topic updated successfully.', topic });
  } catch (error) {
    console.error('Update topic error:', error);
    return res.status(500).json({ message: 'Unable to update topic. Please try again.' });
  }
}

export async function updateTopicStatus(req: Request, res: Response): Promise<Response> {
  try {
    const { published } = req.body as { published?: boolean };
    if (typeof published !== 'boolean') {
      return res.status(400).json({ message: 'published must be a boolean.' });
    }

    const topic = await Topic.findByIdAndUpdate(
      req.params.id,
      { published },
      { new: true }
    );
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found.' });
    }

    return res.json({
      message: published ? 'Topic published.' : 'Topic unpublished.',
      topic,
    });
  } catch (error) {
    console.error('Update topic status error:', error);
    return res.status(500).json({ message: 'Unable to update topic. Please try again.' });
  }
}

export async function deleteTopic(req: Request, res: Response): Promise<Response> {
  try {
    const topic = await Topic.findById(req.params.id);
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found.' });
    }

    const lessons = await Lesson.find({ topic: topic._id }).select('_id');
    const lessonIds = lessons.map((lesson) => lesson._id);

    await Promise.all([
      ...(lessonIds.length
        ? [LessonProgress.deleteMany({ lesson: { $in: lessonIds } })]
        : []),
      Lesson.deleteMany({ topic: topic._id }),
      Quiz.deleteMany({ topic: topic._id }),
      Topic.deleteOne({ _id: topic._id }),
    ]);

    return res.json({ message: 'Topic and all of its lessons were deleted.' });
  } catch (error) {
    console.error('Delete topic error:', error);
    return res.status(500).json({ message: 'Unable to delete topic. Please try again.' });
  }
}
