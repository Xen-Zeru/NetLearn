import { useCallback, useEffect, useState } from 'react';
import { BarChart2, Medal, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { apiRequest } from '../../services/api';
import {
  ACHIEVEMENT_TYPES,
  ACHIEVEMENT_TYPE_LABELS,
  AchievementInput,
  AchievementStats,
  AchievementType,
  AdminAchievement,
  AdminAchievementsResponse,
} from '../../types/achievement';
import { AchievementIcon } from '../../components/common/AchievementIcon';
import { Modal } from '../../components/common/Modal';
import { ProgressBar } from '../../components/common/ProgressBar';
import { Loader } from '../../components/common/Loader';
import { ErrorCard, ErrorBanner } from '../../components/common/ErrorCard';
import { EmptyState } from '../../components/common/EmptyState';
import { Avatar } from '../../components/common/Avatar';

const ICON_OPTIONS = [
  'Award',
  'BookOpen',
  'Medal',
  'Trophy',
  'Zap',
  'Flame',
  'Map',
  'GraduationCap',
  'TrendingUp',
  'Star',
  'Target',
  'Crown',
  'ShieldCheck',
  'Network',
];

const EMPTY_FORM: AchievementInput = {
  title: '',
  description: '',
  icon: 'Medal',
  rewardTitle: '',
  type: 'LESSONS_COMPLETED',
  target: 5,
  xpReward: 50,
  isActive: true,
};

export default function AdminAchievements() {
  const [achievements, setAchievements] = useState<AdminAchievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminAchievement | null>(null);
  const [form, setForm] = useState<AchievementInput>(EMPTY_FORM);

  const [statsFor, setStatsFor] = useState<AdminAchievement | null>(null);
  const [stats, setStats] = useState<AchievementStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest<AdminAchievementsResponse>('/achievements/admin/all');
      setAchievements(response.achievements);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load achievements.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openStats = async (achievement: AdminAchievement) => {
    setStatsFor(achievement);
    setStats(null);
    setStatsLoading(true);
    try {
      const response = await apiRequest<AchievementStats>(`/achievements/${achievement.id}/stats`);
      setStats(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load statistics.');
    } finally {
      setStatsLoading(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (achievement: AdminAchievement) => {
    setEditing(achievement);
    setForm({
      title: achievement.title,
      description: achievement.description,
      icon: achievement.icon,
      rewardTitle: achievement.rewardTitle,
      type: achievement.type,
      target: achievement.target,
      xpReward: achievement.xpReward,
      isActive: achievement.isActive,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      setFormError('Title is required.');
      return;
    }
    if (!form.description.trim()) {
      setFormError('Description is required.');
      return;
    }
    if (!Number.isFinite(form.target) || form.target < 1) {
      setFormError('Target must be greater than 0.');
      return;
    }
    if (!Number.isFinite(form.xpReward) || form.xpReward < 0) {
      setFormError('XP reward cannot be negative.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await apiRequest(`/achievements/${editing.id}`, { method: 'PUT', body: form });
      } else {
        await apiRequest('/achievements', { method: 'POST', body: form });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save the achievement.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (achievement: AdminAchievement) => {
    try {
      await apiRequest(`/achievements/${achievement.id}/status`, {
        method: 'PUT',
        body: { isActive: !achievement.isActive },
      });
      setAchievements((prev) =>
        prev.map((item) =>
          item.id === achievement.id ? { ...item, isActive: !item.isActive } : item
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update the achievement.');
    }
  };

  const handleDelete = async (achievement: AdminAchievement) => {
    const confirmed = window.confirm(
      `Delete achievement "${achievement.title}"? All learner progress for it will also be deleted.`
    );
    if (!confirmed) {
      return;
    }
    try {
      await apiRequest(`/achievements/${achievement.id}`, { method: 'DELETE' });
      setAchievements((prev) => prev.filter((item) => item.id !== achievement.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete the achievement.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">Achievements</h1>
          <p className="mt-1 text-sm text-slate-400">
            Create custom achievements and track how learners progress toward them.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          New achievement
        </button>
      </div>

      {error && <ErrorCard message={error} onRetry={load} />}

      {loading ? (
        <Loader text="Loading achievements..." />
      ) : achievements.length === 0 ? (
        <EmptyState
          icon={Medal}
          title="No achievements"
          message="Create your first achievement to reward learner milestones."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              New achievement
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-4 font-medium">Achievement</th>
                  <th className="px-4 py-4 font-medium">Type</th>
                  <th className="px-4 py-4 font-medium">Target</th>
                  <th className="px-4 py-4 font-medium">Reward</th>
                  <th className="px-4 py-4 font-medium">Users Achieved</th>
                  <th className="px-4 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {achievements.map((achievement) => (
                  <tr key={achievement.id} className="transition-colors hover:bg-slate-800/30">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            achievement.isActive
                              ? 'bg-amber-500/10 text-amber-400'
                              : 'bg-slate-800 text-slate-500'
                          }`}
                        >
                          <AchievementIcon icon={achievement.icon} className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">{achievement.title}</p>
                          <p className="truncate text-xs text-slate-500">{achievement.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="badge bg-slate-800 text-slate-300">
                        {ACHIEVEMENT_TYPE_LABELS[achievement.type]}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-slate-300">{achievement.target}</td>
                    <td className="px-4 py-4 text-amber-400">+{achievement.xpReward} XP</td>
                    <td className="px-4 py-4">
                      <p className="text-slate-300">
                        {achievement.usersAchieved} / {achievement.totalUsers} users
                      </p>
                      <div className="mt-1.5 w-28">
                        <ProgressBar
                          value={
                            achievement.totalUsers > 0
                              ? (achievement.usersAchieved / achievement.totalUsers) * 100
                              : 0
                          }
                          heightClass="h-1.5"
                          barClassName="bg-amber-500"
                        />
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`badge ${
                          achievement.isActive
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-slate-700/50 text-slate-400'
                        }`}
                      >
                        {achievement.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openStats(achievement)}
                          className="rounded-lg border border-slate-700 bg-slate-800/60 p-2 text-slate-300 transition-colors hover:text-amber-400"
                          title="View statistics"
                        >
                          <BarChart2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(achievement)}
                          className="rounded-lg border border-slate-700 bg-slate-800/60 p-2 text-slate-300 transition-colors hover:text-white"
                          title={achievement.isActive ? 'Deactivate' : 'Activate'}
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(achievement)}
                          className="rounded-lg border border-slate-700 bg-slate-800/60 p-2 text-slate-300 transition-colors hover:text-cyan-400"
                          title="Edit achievement"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(achievement)}
                          className="btn-danger p-2"
                          title="Delete achievement"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / edit modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit achievement' : 'Create achievement'}
        onClose={() => setModalOpen(false)}
      >
        <div className="space-y-4">
          <ErrorBanner message={formError} />
          <div>
            <label htmlFor="ach-title" className="label">
              Title
            </label>
            <input
              id="ach-title"
              className="input"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="e.g. Subnetting Champion"
            />
          </div>
          <div>
            <label htmlFor="ach-description" className="label">
              Description
            </label>
            <input
              id="ach-description"
              className="input"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="e.g. Complete 10 subnetting lessons."
            />
          </div>
          <div>
            <label htmlFor="ach-reward-title" className="label">
              Title reward (pinned on the profile when unlocked)
            </label>
            <input
              id="ach-reward-title"
              className="input"
              value={form.rewardTitle}
              onChange={(event) => setForm({ ...form, rewardTitle: event.target.value })}
              placeholder="e.g. Subnetting Champion"
              maxLength={60}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="ach-icon" className="label">
                Icon
              </label>
              <select
                id="ach-icon"
                className="input"
                value={form.icon}
                onChange={(event) => setForm({ ...form, icon: event.target.value })}
              >
                {ICON_OPTIONS.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ach-type" className="label">
                Achievement type
              </label>
              <select
                id="ach-type"
                className="input"
                value={form.type}
                onChange={(event) =>
                  setForm({ ...form, type: event.target.value as AchievementType })
                }
              >
                {ACHIEVEMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {ACHIEVEMENT_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="ach-target" className="label">
                Target (&gt; 0)
              </label>
              <input
                id="ach-target"
                type="number"
                min={1}
                className="input"
                value={form.target}
                onChange={(event) => setForm({ ...form, target: Number(event.target.value) })}
              />
            </div>
            <div>
              <label htmlFor="ach-xp" className="label">
                XP reward (≥ 0)
              </label>
              <input
                id="ach-xp"
                type="number"
                min={0}
                className="input"
                value={form.xpReward}
                onChange={(event) => setForm({ ...form, xpReward: Number(event.target.value) })}
              />
            </div>
          </div>
          <label className="flex items-center gap-3 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
              className="h-4 w-4 rounded border-slate-700 bg-slate-950 accent-cyan-500"
            />
            Active (progress tracked and unlockable)
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
              disabled={saving}
            >
              Cancel
            </button>
            <button type="button" onClick={handleSave} disabled={saving} className="btn-primary">
              {editing ? 'Save changes' : 'Create achievement'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Stats modal */}
      <Modal
        open={statsFor !== null}
        title={`Statistics: ${statsFor?.title ?? ''}`}
        onClose={() => {
          setStatsFor(null);
          setStats(null);
        }}
      >
        {statsLoading || !stats ? (
          <Loader text="Loading statistics..." />
        ) : (
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">
                  {stats.unlocked} / {stats.totalUsers} users achieved
                </span>
                <span className="font-semibold text-amber-400">{stats.percentage}%</span>
              </div>
              <div className="mt-2">
                <ProgressBar value={stats.percentage} barClassName="bg-amber-500" heightClass="h-3" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
                <p className="text-xl font-bold text-emerald-400">{stats.unlocked}</p>
                <p className="mt-0.5 text-xs text-slate-400">Unlocked</p>
              </div>
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3">
                <p className="text-xl font-bold text-cyan-400">{stats.inProgress}</p>
                <p className="mt-0.5 text-xs text-slate-400">In Progress</p>
              </div>
              <div className="rounded-xl border border-slate-700 bg-slate-800/40 p-3">
                <p className="text-xl font-bold text-slate-300">{stats.notStarted}</p>
                <p className="mt-0.5 text-xs text-slate-400">Not Started</p>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-semibold text-white">Learner progress</h4>
              {stats.users.length === 0 ? (
                <p className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center text-sm text-slate-400">
                  No learner progress recorded for this achievement yet.
                </p>
              ) : (
                <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {stats.users.map((user) => (
                    <li
                      key={user.id}
                      className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2"
                    >
                      <Avatar name={user.username} className="h-8 w-8 text-xs" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">{user.username}</p>
                        <p className="text-xs text-slate-500">
                          {user.completed
                            ? user.completedAt
                              ? `Unlocked ${new Date(user.completedAt).toLocaleDateString()}`
                              : 'Unlocked'
                            : `${user.progress} / ${stats.achievement.target}`}
                        </p>
                      </div>
                      <span
                        className={`badge ${
                          user.completed
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : 'bg-cyan-500/10 text-cyan-400'
                        }`}
                      >
                        {user.completed ? 'Unlocked' : `${Math.round((user.progress / Math.max(stats.achievement.target, 1)) * 100)}%`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
