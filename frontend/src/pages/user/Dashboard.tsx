import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileQuestion,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { TopicsResponse, TopicWithProgress } from '../../types/topic';
import { QuizzesResponse, QuizListItem } from '../../types/quiz';
import { StatCard } from '../../components/common/StatCard';
import { ProgressBar } from '../../components/common/ProgressBar';
import { Loader } from '../../components/common/Loader';
import { ErrorCard } from '../../components/common/ErrorCard';
import { AchievementIcon } from '../../components/common/AchievementIcon';

export default function Dashboard() {
  const { user, refreshUser } = useAuth();
  const [topics, setTopics] = useState<TopicWithProgress[]>([]);
  const [quizzes, setQuizzes] = useState<QuizListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [syncingUser, setSyncingUser] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [topicsResponse, quizzesResponse] = await Promise.all([
        apiRequest<TopicsResponse>('/topics'),
        apiRequest<QuizzesResponse>('/quizzes'),
      ]);
      setTopics(topicsResponse.topics);
      setQuizzes(quizzesResponse.quizzes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Keep the sidebar XP/level in sync with the server.
  useEffect(() => {
    if (syncingUser) {
      return;
    }
    setSyncingUser(true);
    refreshUser()
      .catch(() => undefined)
      .finally(() => setSyncingUser(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!user) {
    return null;
  }

  const currentTopic =
    topics.find((topic) => topic.lessonCount > 0 && topic.completionPercent < 100) ?? null;
  const anyStarted = topics.some((topic) => topic.completedLessons > 0);
  const allComplete =
    topics.length > 0 && topics.every((topic) => topic.lessonCount === 0 || topic.completionPercent >= 100);

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
          Welcome back, {user.username}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Here is your networking learning overview.
        </p>
      </div>

      {loading ? (
        <Loader text="Loading your dashboard..." />
      ) : error ? (
        <ErrorCard message={error} onRetry={load} />
      ) : (
        <>
          {/* Statistics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard icon={Zap} label="Total XP" value={user.xp.toLocaleString()} />
            <StatCard
              icon={TrendingUp}
              label="Current Level"
              value={`Level ${user.level}`}
              iconClassName="bg-purple-500/10 text-purple-400"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Continue Learning */}
            <section className="card">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Continue Learning</h2>
                <Link
                  to="/topics"
                  className="flex items-center gap-1 text-sm font-medium text-cyan-400 hover:text-cyan-300"
                >
                  All topics
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {topics.length === 0 ? (
                <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/50 p-6 text-center">
                  <BookOpen className="mx-auto h-8 w-8 text-slate-500" />
                  <p className="mt-3 text-sm text-slate-400">
                    No topics are published yet. Check back soon!
                  </p>
                </div>
              ) : currentTopic ? (
                <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/50 p-5">
                  <div className="flex items-start gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
                      <AchievementIcon icon={currentTopic.icon} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-semibold text-white">{currentTopic.title}</h3>
                      <p className="mt-0.5 text-sm text-slate-400">
                        {currentTopic.completedLessons} of {currentTopic.lessonCount} lessons
                        complete
                      </p>
                      <div className="mt-3 flex items-center gap-3">
                        <ProgressBar value={currentTopic.completionPercent} className="flex-1" />
                        <span className="shrink-0 text-xs font-semibold text-cyan-400">
                          {currentTopic.completionPercent}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <Link
                    to={`/topics/${currentTopic.id}`}
                    className="btn-primary mt-5 w-full sm:w-auto"
                  >
                    {anyStarted ? 'Resume learning' : 'Start learning'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : allComplete ? (
                <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
                  <p className="mt-3 text-sm text-emerald-300">
                    Incredible - you have completed every published lesson!
                  </p>
                </div>
              ) : null}
            </section>

            {/* Practice Quiz */}
            <section className="card">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Practice Quiz</h2>
                <Link
                  to="/quizzes"
                  className="flex items-center gap-1 text-sm font-medium text-cyan-400 hover:text-cyan-300"
                >
                  All quizzes
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {quizzes.length === 0 ? (
                <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/50 p-6 text-center">
                  <FileQuestion className="mx-auto h-8 w-8 text-slate-500" />
                  <p className="mt-3 text-sm text-slate-400">No quizzes are published yet.</p>
                </div>
              ) : (
                <ul className="mt-5 space-y-3">
                  {quizzes.slice(0, 3).map((quiz) => (
                    <li key={quiz.id}>
                      <Link
                        to={`/quizzes/${quiz.id}`}
                        className="flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950/50 p-4 transition-colors hover:border-slate-700 hover:bg-slate-800/40"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400">
                          <FileQuestion className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">{quiz.title}</p>
                          <p className="text-xs text-slate-500">
                            {quiz.questionCount} questions · +{quiz.xpReward} XP
                            {quiz.bestScore !== null ? ` · Best ${quiz.bestScore}%` : ''}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-slate-600" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

        </>
      )}
    </div>
  );
}
