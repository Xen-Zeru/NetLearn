import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  Medal,
  PartyPopper,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  CompleteLessonResponse,
  LessonDetail,
  LessonDetailResponse,
  LessonListItem,
  LessonsResponse,
} from '../../types/lesson';
import { AchievementUnlockSummary } from '../../types/achievement';
import { Loader } from '../../components/common/Loader';
import { ErrorCard } from '../../components/common/ErrorCard';

export default function LessonViewer() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const { refreshUser } = useAuth();

  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [completed, setCompleted] = useState(false);
  const [siblings, setSiblings] = useState<LessonListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<CompleteLessonResponse | null>(null);
  const [unlocked, setUnlocked] = useState<AchievementUnlockSummary[]>([]);

  const load = useCallback(async () => {
    if (!lessonId) {
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const response = await apiRequest<LessonDetailResponse>(`/lessons/${lessonId}`);
      setLesson(response.lesson);
      setCompleted(response.completed);
      // Load sibling lessons to offer a "next lesson" shortcut.
      const siblingsResponse = await apiRequest<LessonsResponse>(
        `/lessons/topic/${response.lesson.topic}`
      );
      setSiblings(siblingsResponse.lessons);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load this lesson.');
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleComplete = async () => {
    if (!lessonId || completing) {
      return;
    }
    setCompleting(true);
    setError('');
    try {
      const response = await apiRequest<CompleteLessonResponse>(`/lessons/${lessonId}/complete`, {
        method: 'POST',
      });
      setResult(response);
      setCompleted(true);
      if (response.achievementsUnlocked.length > 0) {
        setUnlocked(response.achievementsUnlocked);
      }
      refreshUser().catch(() => undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete this lesson.');
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return <Loader text="Loading lesson..." />;
  }

  if (error && !lesson) {
    return <ErrorCard message={error} onRetry={load} />;
  }

  if (!lesson) {
    return <ErrorCard message="Lesson not found." />;
  }

  const currentIndex = siblings.findIndex((item) => item.id === lesson.id);
  const nextLesson = currentIndex >= 0 ? siblings[currentIndex + 1] : undefined;
  const alreadyCompletedBefore = completed && !result;

  const contentBlocks = lesson.content.split('\n\n').filter((block) => block.trim().length > 0);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to={`/topics/${lesson.topic}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition-colors hover:text-cyan-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {lesson.topicTitle || 'topic'}
      </Link>

      {/* Lesson header */}
      <div className="card">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge bg-cyan-500/10 text-cyan-300">Lesson {lesson.order}</span>
          <span className="badge bg-slate-800 text-slate-300">
            <Clock className="h-3.5 w-3.5" />
            {lesson.estimatedMinutes} min
          </span>
          <span className="badge bg-amber-500/10 text-amber-400">
            <Zap className="h-3.5 w-3.5" />+{lesson.xpReward} XP
          </span>
          {completed && (
            <span className="badge bg-emerald-500/10 text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Completed
            </span>
          )}
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">{lesson.title}</h1>
        <p className="mt-1 text-sm text-slate-400">{lesson.description}</p>
      </div>

      {/* Completion result */}
      {result && (
        <div className="card border-emerald-500/40">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10">
              <PartyPopper className="h-6 w-6 text-emerald-400" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white">Lesson Completed!</h2>
              <p className="mt-1 text-sm text-emerald-300">You earned +{result.xpEarned} XP</p>
              <p className="mt-0.5 text-xs text-slate-400">
                Total: {result.totalXP.toLocaleString()} XP · Level {result.level}
              </p>
            </div>
          </div>

          {unlocked.length > 0 && (
            <div className="mt-4 space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
              {unlocked.map((achievement) => (
                <div key={achievement.id} className="flex items-center gap-3">
                  <Medal className="h-5 w-5 shrink-0 text-amber-400" />
                  <p className="text-sm text-amber-300">
                    Achievement unlocked: <span className="font-semibold">{achievement.title}</span>{' '}
                    <span className="text-amber-400/80">(+{achievement.xpReward} XP)</span>
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            {nextLesson && (
              <Link to={`/lessons/${nextLesson.id}`} className="btn-primary flex-1">
                Next lesson
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <Link to={`/topics/${lesson.topic}`} className="btn-secondary flex-1">
              Back to topic
            </Link>
          </div>
        </div>
      )}

      {/* Already completed notice */}
      {alreadyCompletedBefore && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          You already completed this lesson.
        </div>
      )}

      {/* Content */}
      <article className="card space-y-4">
        {contentBlocks.map((block, index) =>
          block.startsWith('## ') ? (
            <h2 key={index} className="pt-2 text-lg font-semibold text-cyan-300">
              {block.replace(/^##\s+/, '')}
            </h2>
          ) : (
            <p key={index} className="text-sm leading-relaxed text-slate-300">
              {block}
            </p>
          )
        )}
      </article>

      {/* Complete action */}
      {!completed && (
        <div className="card flex flex-col items-center gap-4 text-center">
          <p className="text-sm text-slate-400">
            Finished reading? Mark this lesson as complete to earn{' '}
            <span className="font-semibold text-amber-400">+{lesson.xpReward} XP</span>.
          </p>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button
            type="button"
            onClick={handleComplete}
            disabled={completing}
            className="btn-primary w-full sm:w-auto"
          >
            {completing ? (
              <Lock className="h-4 w-4 animate-pulse" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            {completing ? 'Saving...' : 'Mark as Complete'}
          </button>
        </div>
      )}
    </div>
  );
}
