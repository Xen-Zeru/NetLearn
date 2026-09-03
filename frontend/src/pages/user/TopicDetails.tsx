import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ChevronRight, Circle, Clock, Zap } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { TopicResponse } from '../../types/topic';
import { LessonListItem } from '../../types/lesson';
import { AchievementIcon } from '../../components/common/AchievementIcon';
import { ProgressBar } from '../../components/common/ProgressBar';
import { Loader } from '../../components/common/Loader';
import { ErrorCard } from '../../components/common/ErrorCard';

export default function TopicDetails() {
  const { topicId } = useParams<{ topicId: string }>();
  const [topic, setTopic] = useState<TopicResponse['topic'] | null>(null);
  const [lessons, setLessons] = useState<LessonListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!topicId) {
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest<TopicResponse>(`/topics/${topicId}`);
      setTopic(response.topic);
      setLessons(response.lessons);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load this topic.');
    } finally {
      setLoading(false);
    }
  }, [topicId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <Loader text="Loading topic..." />;
  }

  if (error || !topic) {
    return <ErrorCard message={error || 'Topic not found.'} onRetry={load} />;
  }

  const completedCount = lessons.filter((lesson) => lesson.completed).length;
  const completionPercent =
    lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <Link
        to="/topics"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition-colors hover:text-cyan-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to topics
      </Link>

      {/* Topic header */}
      <div className="card">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-400">
            <AchievementIcon icon={topic.icon} className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight text-white">{topic.title}</h1>
            <p className="mt-1 text-sm text-slate-400">{topic.description}</p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <ProgressBar
            value={completionPercent}
            barClassName={completionPercent >= 100 ? 'bg-emerald-500' : 'bg-cyan-500'}
            className="flex-1"
          />
          <span className="shrink-0 text-sm font-semibold text-slate-300">
            {completedCount} / {lessons.length} lessons
          </span>
        </div>
      </div>

      {/* Lessons */}
      <div>
        <h2 className="mb-3 text-lg font-semibold text-white">Lessons</h2>
        {lessons.length === 0 ? (
          <div className="card text-center text-sm text-slate-400">
            No lessons have been published for this topic yet.
          </div>
        ) : (
          <ol className="space-y-3">
            {lessons.map((lesson, index) => (
              <li key={lesson.id}>
                <Link
                  to={`/lessons/${lesson.id}`}
                  className={`card flex items-center gap-4 transition-colors hover:border-cyan-500/40 ${
                    lesson.completed ? 'border-emerald-500/20' : ''
                  }`}
                >
                  {lesson.completed ? (
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
                  ) : (
                    <Circle className="h-6 w-6 shrink-0 text-slate-600" />
                  )}
                  <span className="w-6 shrink-0 text-sm font-semibold text-slate-500">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-white">{lesson.title}</p>
                    <p className="mt-0.5 line-clamp-1 text-sm text-slate-400">
                      {lesson.description}
                    </p>
                  </div>
                  <div className="hidden shrink-0 items-center gap-4 text-xs text-slate-500 sm:flex">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {lesson.estimatedMinutes} min
                    </span>
                    <span className="flex items-center gap-1 text-cyan-400">
                      <Zap className="h-3.5 w-3.5" />+{lesson.xpReward} XP
                    </span>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-slate-600" />
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
