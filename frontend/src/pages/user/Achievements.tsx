import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Loader as LoaderIcon, Medal, Percent } from 'lucide-react';
import { apiRequest } from '../../services/api';
import {
  MyAchievement,
  MyAchievementsResponse,
  MyAchievementsStats,
} from '../../types/achievement';
import { AchievementCard } from '../../components/user/AchievementCard';
import { StatCard } from '../../components/common/StatCard';
import { Loader } from '../../components/common/Loader';
import { ErrorCard } from '../../components/common/ErrorCard';
import { EmptyState } from '../../components/common/EmptyState';

export default function Achievements() {
  const [achievements, setAchievements] = useState<MyAchievement[]>([]);
  const [stats, setStats] = useState<MyAchievementsStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest<MyAchievementsResponse>('/achievements/my');
      setAchievements(response.achievements);
      setStats(response.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load achievements.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const unlocked = achievements.filter((achievement) => achievement.completed);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">Achievements</h1>
        <p className="mt-1 text-sm text-slate-400">
          Track your milestones and unlock rewards as you learn.
        </p>
      </div>

      {loading ? (
        <Loader text="Loading achievements..." />
      ) : error ? (
        <ErrorCard message={error} onRetry={load} />
      ) : achievements.length === 0 ? (
        <EmptyState
          icon={Medal}
          title="No achievements yet"
          message="Achievements will appear here once an administrator creates them."
        />
      ) : (
        <>
          {/* Statistics */}
          {stats && (
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              <StatCard
                icon={Medal}
                label="Total Achievements"
                value={stats.total}
                iconClassName="bg-purple-500/10 text-purple-400"
              />
              <StatCard
                icon={CheckCircle2}
                label="Unlocked"
                value={stats.unlocked}
                iconClassName="bg-emerald-500/10 text-emerald-400"
              />
              <StatCard
                icon={LoaderIcon}
                label="In Progress"
                value={stats.inProgress}
                iconClassName="bg-amber-500/10 text-amber-400"
              />
              <StatCard
                icon={Percent}
                label="Completion"
                value={`${stats.completionPercent}%`}
              />
            </div>
          )}

          {/* Unlocked summary */}
          {unlocked.length > 0 && (
            <p className="text-sm text-slate-400">
              You have unlocked{' '}
              <span className="font-semibold text-emerald-400">
                {unlocked.length} of {achievements.length}
              </span>{' '}
              achievements.
            </p>
          )}

          {/* Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {achievements.map((achievement) => (
              <AchievementCard key={achievement.id} achievement={achievement} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
