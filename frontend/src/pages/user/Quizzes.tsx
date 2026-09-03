import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileQuestion, Target, Zap } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { QuizzesResponse, QuizListItem } from '../../types/quiz';
import { Loader } from '../../components/common/Loader';
import { ErrorCard } from '../../components/common/ErrorCard';
import { EmptyState } from '../../components/common/EmptyState';

export default function Quizzes() {
  const [quizzes, setQuizzes] = useState<QuizListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest<QuizzesResponse>('/quizzes');
      setQuizzes(response.quizzes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load quizzes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">Quizzes</h1>
        <p className="mt-1 text-sm text-slate-400">
          Test your networking knowledge and earn XP on your first attempt.
        </p>
      </div>

      {loading ? (
        <Loader text="Loading quizzes..." />
      ) : error ? (
        <ErrorCard message={error} onRetry={load} />
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={FileQuestion}
          title="No quizzes yet"
          message="Practice quizzes will appear here once an administrator publishes them."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {quizzes.map((quiz) => {
            const passedBest = quiz.bestScore !== null && quiz.bestScore >= quiz.passingScore;
            return (
              <div key={quiz.id} className="card flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400">
                    <FileQuestion className="h-5 w-5" />
                  </span>
                  {quiz.bestScore !== null && (
                    <span
                      className={`badge ${
                        passedBest
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : 'bg-amber-500/10 text-amber-400'
                      }`}
                    >
                      Best {quiz.bestScore}%
                    </span>
                  )}
                </div>

                <h3 className="mt-4 font-semibold text-white">{quiz.title}</h3>
                {quiz.topicTitle && (
                  <p className="mt-0.5 text-xs text-cyan-400">{quiz.topicTitle}</p>
                )}
                <p className="mt-1 flex-1 text-sm text-slate-400">{quiz.description}</p>

                <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Target className="h-3.5 w-3.5" />
                    {quiz.questionCount} questions
                  </span>
                  <span className="flex items-center gap-1 text-amber-400">
                    <Zap className="h-3.5 w-3.5" />up to +{quiz.xpReward} XP
                  </span>
                </div>

                <Link to={`/quizzes/${quiz.id}`} className="btn-primary mt-5 w-full">
                  {quiz.attempts > 0 ? 'Retake quiz' : 'Start quiz'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
