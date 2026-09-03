import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Medal, Trophy, Zap } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { AnalyticsOverviewResponse } from '../../types/user';
import { Avatar } from '../../components/common/Avatar';
import { StatCard } from '../../components/common/StatCard';
import { ProgressBar } from '../../components/common/ProgressBar';
import { Loader } from '../../components/common/Loader';
import { ErrorCard } from '../../components/common/ErrorCard';

export default function Analytics() {
  const [data, setData] = useState<AnalyticsOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest<AnalyticsOverviewResponse>('/analytics/overview');
      setData(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <Loader text="Loading analytics..." />;
  }

  if (error || !data) {
    return <ErrorCard message={error || 'Unable to load analytics.'} onRetry={load} />;
  }

  const { stats, topUsers, recentQuizAttempts } = data;
  const maxTopXp = topUsers.length > 0 ? Math.max(...topUsers.map((user) => user.xp), 1) : 1;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">Analytics</h1>
        <p className="mt-1 text-sm text-slate-400">Platform-wide learning statistics.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BarChart3} label="Total Users" value={stats.totalUsers} />
        <StatCard
          icon={BarChart3}
          label="Active Users"
          value={stats.activeUsers}
          iconClassName="bg-emerald-500/10 text-emerald-400"
        />
        <StatCard
          icon={BarChart3}
          label="Total Topics"
          value={stats.totalTopics}
          iconClassName="bg-purple-500/10 text-purple-400"
        />
        <StatCard
          icon={BarChart3}
          label="Total Lessons"
          value={stats.totalLessons}
          iconClassName="bg-purple-500/10 text-purple-400"
        />
        <StatCard
          icon={Zap}
          label="Total XP Earned"
          value={stats.totalXpEarned.toLocaleString()}
          iconClassName="bg-amber-500/10 text-amber-400"
        />
        <StatCard
          icon={BarChart3}
          label="Lessons Completed"
          value={stats.lessonsCompleted}
          iconClassName="bg-cyan-500/10 text-cyan-400"
        />
        <StatCard
          icon={BarChart3}
          label="Quiz Attempts"
          value={stats.quizAttempts}
          iconClassName="bg-emerald-500/10 text-emerald-400"
        />
        <StatCard
          icon={Medal}
          label="Achievements Unlocked"
          value={stats.achievementsUnlocked}
          iconClassName="bg-amber-500/10 text-amber-400"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top users by XP */}
        <section className="card">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="text-lg font-semibold text-white">Top learners by XP</h2>
          </div>
          {topUsers.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">No active learners yet.</p>
          ) : (
            <ul className="mt-5 space-y-4">
              {topUsers.map((user, index) => (
                <li key={user.id}>
                  <div className="flex items-center gap-3">
                    <span className="w-5 shrink-0 text-sm font-bold text-slate-500">
                      {index + 1}
                    </span>
                    <Avatar
                      src={user.avatar || undefined}
                      name={user.username}
                      className="h-8 w-8 text-xs"
                    />
                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-white">
                      {user.username}
                    </p>
                    <span className="shrink-0 text-sm font-semibold text-amber-400">
                      {user.xp.toLocaleString()} XP
                    </span>
                  </div>
                  <div className="ml-8 mt-1.5">
                    <ProgressBar
                      value={(user.xp / maxTopXp) * 100}
                      heightClass="h-1.5"
                      barClassName="bg-amber-500"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent quiz attempts */}
        <section className="card">
          <div className="flex items-center gap-2">
            <Medal className="h-5 w-5 text-purple-400" />
            <h2 className="text-lg font-semibold text-white">Recent quiz attempts</h2>
          </div>
          {recentQuizAttempts.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">No quiz attempts recorded yet.</p>
          ) : (
            <ul className="mt-5 divide-y divide-slate-800">
              {recentQuizAttempts.map((attempt) => (
                <li key={attempt.id} className="flex items-center gap-3 py-3">
                  <span
                    className={`badge shrink-0 ${
                      attempt.passed
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'bg-red-500/10 text-red-400'
                    }`}
                  >
                    {attempt.percentage}%
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">{attempt.quizTitle}</p>
                    <p className="text-xs text-slate-500">
                      {attempt.username} · {attempt.score}/{attempt.total} correct ·{' '}
                      {new Date(attempt.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
