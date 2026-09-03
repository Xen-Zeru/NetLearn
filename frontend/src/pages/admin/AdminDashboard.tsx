import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  FileQuestion,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Medal,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../../services/api';
import { AnalyticsOverviewResponse } from '../../types/user';
import { StatCard } from '../../components/common/StatCard';
import { Loader } from '../../components/common/Loader';
import { ErrorCard } from '../../components/common/ErrorCard';
import { Avatar } from '../../components/common/Avatar';

const QUICK_LINKS = [
  { to: '/admin/users', label: 'Manage users', icon: Users },
  { to: '/admin/topics', label: 'Manage topics', icon: BookOpen },
  { to: '/admin/lessons', label: 'Manage lessons', icon: FileQuestion },
  { to: '/admin/quizzes', label: 'Manage quizzes', icon: ListChecks },
  { to: '/admin/achievements', label: 'Manage achievements', icon: Medal },
  { to: '/admin/analytics', label: 'View analytics', icon: BarChart3 },
];

export default function AdminDashboard() {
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
      setError(err instanceof Error ? err.message : 'Unable to load the dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <Loader text="Loading admin dashboard..." />;
  }

  if (error || !data) {
    return <ErrorCard message={error || 'Unable to load the dashboard.'} onRetry={load} />;
  }

  const { stats } = data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-400">Platform overview and management shortcuts.</p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Total Users" value={stats.totalUsers} />
        <StatCard
          icon={LayoutDashboard}
          label="Active Users"
          value={stats.activeUsers}
          iconClassName="bg-emerald-500/10 text-emerald-400"
        />
        <StatCard
          icon={BookOpen}
          label="Total Topics"
          value={stats.totalTopics}
          iconClassName="bg-purple-500/10 text-purple-400"
        />
        <StatCard
          icon={GraduationCap}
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
          icon={BookOpen}
          label="Lessons Completed"
          value={stats.lessonsCompleted}
          iconClassName="bg-cyan-500/10 text-cyan-400"
        />
        <StatCard
          icon={ListChecks}
          label="Quiz Attempts"
          value={stats.quizAttempts}
          iconClassName="bg-emerald-500/10 text-emerald-400"
        />
        <StatCard
          icon={Trophy}
          label="Achievements Unlocked"
          value={stats.achievementsUnlocked}
          iconClassName="bg-amber-500/10 text-amber-400"
        />
      </div>

      {/* Quick links */}
      <section>
        <h2 className="mb-3 text-lg font-semibold text-white">Management</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {QUICK_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.to}
                to={link.to}
                className="card flex items-center justify-between transition-colors hover:border-cyan-500/40"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-medium text-white">{link.label}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-slate-600" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent users */}
      <section className="card">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Recent Users</h2>
          <Link
            to="/admin/users"
            className="text-sm font-medium text-cyan-400 hover:text-cyan-300"
          >
            View all
          </Link>
        </div>
        {data.recentUsers.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">No users have registered yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-800">
            {data.recentUsers.map((user) => (
              <li key={user.id} className="flex items-center gap-3 py-3">
                <Avatar name={user.username} className="h-9 w-9 text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {user.username}
                    {user.role === 'ADMIN' && (
                      <span className="ml-2 text-xs font-medium text-purple-400">Admin</span>
                    )}
                  </p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm text-slate-300">{user.xp.toLocaleString()} XP</p>
                  <p
                    className={`text-xs ${user.isActive ? 'text-emerald-400' : 'text-red-400'}`}
                  >
                    {user.isActive ? 'Active' : 'Deactivated'}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
