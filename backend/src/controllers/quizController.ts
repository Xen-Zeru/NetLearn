import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Quiz, QuizDocument, QuizQuestion } from '../models/Quiz';
import { QuizAttempt } from '../models/QuizAttempt';
import { Topic, TopicDocument } from '../models/Topic';
import { User } from '../models/User';
import { calculateLevel } from '../services/xpService';
import { checkUserAchievements } from '../services/achievementService';

function isValidObjectId(id: string): boolean {
  return mongoose.Types.ObjectId.isValid(id);
}

export async function getQuizzes(req: Request, res: Response): Promise<Response> {
  try {
    const quizzes = await Quiz.find({ published: true })
      .populate<{ topic: TopicDocument | null }>('topic', 'title')
      .sort({ createdAt: 1 });

    const attempts = await QuizAttempt.find({ user: req.user?.id }).select('quiz percentage');
    const bestScores = new Map<string, number>();
    const attemptCounts = new Map<string, number>();
    for (const attempt of attempts) {
      const key = String(attempt.quiz);
      attemptCounts.set(key, (attemptCounts.get(key) ?? 0) + 1);
      const best = bestScores.get(key);
      if (best === undefined || attempt.percentage > best) {
        bestScores.set(key, attempt.percentage);
      }
    }

    return res.json({
      quizzes: quizzes.map((quiz) => {
        const topic = quiz.topic as unknown as TopicDocument | null;
        const key = String(quiz._id);
        return {
          id: key,
          topic: topic ? String(topic._id) : '',
          topicTitle: topic ? topic.title : '',
          title: quiz.title,
          description: quiz.description,
          questionCount: quiz.questions.length,
          xpReward: quiz.xpReward,
          passingScore: quiz.passingScore,
          published: quiz.published,
          attempts: attemptCounts.get(key) ?? 0,
          bestScore: bestScores.get(key) ?? null,
        };
      }),
    });
  } catch (error) {
    console.error('Get quizzes error:', error);
    return res.status(500).json({ message: 'Unable to load quizzes. Please try again.' });
  }
}

export async function getQuiz(req: Request, res: Response): Promise<Response> {
  try {
    // Route is GET /:id
    const quizId = req.params.id;

    if (!isValidObjectId(quizId)) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    const quiz = await Quiz.findById(quizId).populate<{ topic: TopicDocument | null }>(
      'topic',
      'title'
    );
    if (!quiz || (!quiz.published && req.user?.role !== 'ADMIN')) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    const topic = quiz.topic as unknown as TopicDocument | null;

    return res.json({
      quiz: {
        id: String(quiz._id),
        topic: topic ? String(topic._id) : '',
        topicTitle: topic ? topic.title : '',
        title: quiz.title,
        description: quiz.description,
        xpReward: quiz.xpReward,
        passingScore: quiz.passingScore,
        published: quiz.published,
        // Correct answers are never sent to the client before grading.
        questions: quiz.questions
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((question) => ({
            question: question.question,
            options: question.options,
          })),
      },
    });
  } catch (error) {
    console.error('Get quiz error:', error);
    return res.status(500).json({ message: 'Unable to load quiz. Please try again.' });
  }
}

/**
 * Battle-mode helper: checks a single question answer and returns only
 * whether it was correct — never the correct index itself. Question index
 * follows the same order-by-order sorting as GET /:id.
 */
export async function checkAnswer(req: Request, res: Response): Promise<Response> {
  try {
    // Route is POST /:id/check
    const quizId = req.params.id;
    const { questionIndex, answer } = req.body as { questionIndex?: unknown; answer?: unknown };

    if (!isValidObjectId(quizId)) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz || (!quiz.published && req.user?.role !== 'ADMIN')) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    if (
      typeof questionIndex !== 'number' ||
      !Number.isInteger(questionIndex) ||
      questionIndex < 0 ||
      questionIndex >= quiz.questions.length
    ) {
      return res.status(400).json({ message: 'Invalid question.' });
    }
    if (typeof answer !== 'number' || !Number.isInteger(answer)) {
      return res.status(400).json({ message: 'Invalid answer.' });
    }

    const sorted = quiz.questions.slice().sort((a, b) => a.order - b.order);
    const correct = sorted[questionIndex].correctIndex === answer;

    return res.json({ correct });
  } catch (error) {
    console.error('Check answer error:', error);
    return res.status(500).json({ message: 'Unable to check the answer. Please try again.' });
  }
}

export async function submitQuiz(req: Request, res: Response): Promise<Response> {
  try {
    // Route is POST /:id/submit
    const quizId = req.params.id;
    const { answers } = req.body as { answers?: unknown };

    if (!isValidObjectId(quizId)) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz || (!quiz.published && req.user?.role !== 'ADMIN')) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    if (
      !Array.isArray(answers) ||
      answers.length !== quiz.questions.length ||
      answers.some((answer) => typeof answer !== 'number')
    ) {
      return res.status(400).json({ message: 'Please answer every question before submitting.' });
    }

    const numericAnswers = answers as number[];
    let score = 0;
    quiz.questions.forEach((question: QuizQuestion, index: number) => {
      if (numericAnswers[index] === question.correctIndex) {
        score += 1;
      }
    });

    const total = quiz.questions.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
    const passed = percentage >= quiz.passingScore;

    const user = await User.findById(req.user?.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const previousAttempts = await QuizAttempt.countDocuments({ user: user._id, quiz: quiz._id });

    // XP is only awarded for the first attempt on a quiz.
    const xpEarned = previousAttempts === 0 ? Math.round((quiz.xpReward * percentage) / 100) : 0;

    const attempt = await QuizAttempt.create({
      user: user._id,
      quiz: quiz._id,
      score,
      total,
      percentage,
      passed,
      answers: numericAnswers,
    });

    let totalXP = user.xp;
    let level = user.level;
    if (xpEarned > 0) {
      user.xp += xpEarned;
      user.level = calculateLevel(user.xp);
      await user.save();
      totalXP = user.xp;
      level = user.level;
    }

    const achievementResult = await checkUserAchievements(String(user._id));

    return res.status(201).json({
      message:
        xpEarned > 0
          ? `Quiz submitted! You earned +${xpEarned} XP.`
          : 'Quiz submitted. XP is only awarded on your first attempt.',
      attempt: {
        id: String(attempt._id),
        score,
        total,
        percentage,
        passed,
      },
      correctAnswers: quiz.questions.slice().sort((a, b) => a.order - b.order).map((q) => q.correctIndex),
      xpEarned,
      totalXP,
      level,
      achievementsUnlocked: achievementResult.unlocked,
    });
  } catch (error) {
    console.error('Submit quiz error:', error);
    return res.status(500).json({ message: 'Unable to submit quiz. Please try again.' });
  }
}

/* ----------------------------- Admin actions ----------------------------- */

interface QuizQuestionInput {
  question?: string;
  options?: unknown;
  correctIndex?: unknown;
}

function parseQuestions(
  raw: unknown
): { questions: QuizQuestion[]; error?: string } {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { questions: [], error: 'A quiz needs at least one question.' };
  }

  const questions: QuizQuestion[] = [];

  for (let index = 0; index < raw.length; index += 1) {
    const item = raw[index] as QuizQuestionInput;
    const options = Array.isArray(item.options)
      ? item.options.filter((option): option is string => typeof option === 'string' && option.trim().length > 0)
      : [];

    if (!item.question || !item.question.trim()) {
      return { questions: [], error: `Question ${index + 1} needs text.` };
    }
    if (options.length < 2) {
      return { questions: [], error: `Question ${index + 1} needs at least 2 answer options.` };
    }

    const correctIndex = typeof item.correctIndex === 'number' ? item.correctIndex : 0;
    if (correctIndex < 0 || correctIndex >= options.length) {
      return { questions: [], error: `Question ${index + 1} has an invalid correct answer.` };
    }

    questions.push({
      question: item.question.trim(),
      options,
      correctIndex,
      order: index + 1,
    });
  }

  return { questions };
}

type PopulatedQuiz = Omit<QuizDocument, 'topic'> & { topic: TopicDocument | null };

function summarizeQuiz(quiz: QuizDocument | PopulatedQuiz) {
  const topic = quiz.topic as unknown as TopicDocument | null;
  return {
    id: String(quiz._id),
    topic: topic && typeof topic === 'object' ? String(topic._id) : '',
    topicTitle: topic && typeof topic === 'object' ? topic.title : '',
    title: quiz.title,
    description: quiz.description,
    questionCount: quiz.questions.length,
    xpReward: quiz.xpReward,
    passingScore: quiz.passingScore,
    published: quiz.published,
    questions: quiz.questions
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((question) => ({
        question: question.question,
        options: question.options,
        correctIndex: question.correctIndex,
      })),
    createdAt: quiz.createdAt,
    updatedAt: quiz.updatedAt,
  };
}

export async function adminGetAllQuizzes(_req: Request, res: Response): Promise<Response> {
  try {
    const quizzes = await Quiz.find({}).populate<{ topic: TopicDocument | null }>('topic', 'title').sort({
      createdAt: 1,
    });
    return res.json({ quizzes: quizzes.map((quiz) => summarizeQuiz(quiz)) });
  } catch (error) {
    console.error('Admin get quizzes error:', error);
    return res.status(500).json({ message: 'Unable to load quizzes. Please try again.' });
  }
}

export async function createQuiz(req: Request, res: Response): Promise<Response> {
  try {
    const { topic, title, description, xpReward, passingScore, published } = req.body as {
      topic?: string;
      title?: string;
      description?: string;
      xpReward?: number;
      passingScore?: number;
      published?: boolean;
    };

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Quiz title is required.' });
    }

    const { questions, error } = parseQuestions(req.body.questions);
    if (error) {
      return res.status(400).json({ message: error });
    }

    if (topic && !isValidObjectId(topic)) {
      return res.status(400).json({ message: 'Invalid topic.' });
    }

    const quiz = await Quiz.create({
      topic: topic || undefined,
      title: title.trim(),
      description: description?.trim() ?? '',
      questions,
      xpReward: typeof xpReward === 'number' && xpReward >= 0 ? Math.round(xpReward) : 50,
      passingScore:
        typeof passingScore === 'number' && passingScore >= 0 && passingScore <= 100
          ? Math.round(passingScore)
          : 60,
      published: published !== false,
    });

    return res.status(201).json({ message: 'Quiz created successfully.', quiz: summarizeQuiz(quiz) });
  } catch (error) {
    console.error('Create quiz error:', error);
    return res.status(500).json({ message: 'Unable to create quiz. Please try again.' });
  }
}

export async function updateQuiz(req: Request, res: Response): Promise<Response> {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    const { topic, title, description, xpReward, passingScore, published } = req.body as {
      topic?: string;
      title?: string;
      description?: string;
      xpReward?: number;
      passingScore?: number;
      published?: boolean;
    };

    if (topic !== undefined) {
      if (topic && !isValidObjectId(topic)) {
        return res.status(400).json({ message: 'Invalid topic.' });
      }
      quiz.set('topic', topic || undefined);
    }
    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ message: 'Quiz title cannot be empty.' });
      }
      quiz.title = title.trim();
    }
    if (description !== undefined) quiz.description = description.trim();

    if (req.body.questions !== undefined) {
      const { questions, error } = parseQuestions(req.body.questions);
      if (error) {
        return res.status(400).json({ message: error });
      }
      quiz.questions = questions;
    }

    if (xpReward !== undefined) {
      if (xpReward < 0) {
        return res.status(400).json({ message: 'XP reward cannot be negative.' });
      }
      quiz.xpReward = Math.round(xpReward);
    }
    if (passingScore !== undefined) {
      if (passingScore < 0 || passingScore > 100) {
        return res.status(400).json({ message: 'Passing score must be between 0 and 100.' });
      }
      quiz.passingScore = Math.round(passingScore);
    }
    if (published !== undefined) quiz.published = published;

    await quiz.save();

    return res.json({ message: 'Quiz updated successfully.', quiz: summarizeQuiz(quiz) });
  } catch (error) {
    console.error('Update quiz error:', error);
    return res.status(500).json({ message: 'Unable to update quiz. Please try again.' });
  }
}

export async function updateQuizStatus(req: Request, res: Response): Promise<Response> {
  try {
    const { published } = req.body as { published?: boolean };
    if (typeof published !== 'boolean') {
      return res.status(400).json({ message: 'published must be a boolean.' });
    }

    const quiz = await Quiz.findByIdAndUpdate(req.params.id, { published }, { new: true });
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    return res.json({ message: published ? 'Quiz published.' : 'Quiz unpublished.', quiz });
  } catch ( error) {
    console.error('Update quiz status error:', error);
    return res.status(500).json({ message: 'Unable to update quiz. Please try again.' });
  }
}

export async function deleteQuiz(req: Request, res: Response): Promise<Response> {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found.' });
    }

    await Promise.all([
      QuizAttempt.deleteMany({ quiz: quiz._id }),
      Quiz.deleteOne({ _id: quiz._id }),
    ]);

    return res.json({ message: 'Quiz deleted successfully.' });
  } catch (error) {
    console.error('Delete quiz error:', error);
    return res.status(500).json({ message: 'Unable to delete quiz. Please try again.' });
  }
}
