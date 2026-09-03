import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, ShieldOff, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { AdminUser, MessageResponse, UsersResponse } from '../../types/user';
import { Avatar } from '../../components/common/Avatar';
import { Loader } from '../../components/common/Loader';
import { ErrorCard, ErrorBanner } from '../../components/common/ErrorCard';
import { EmptyState } from '../../components/common/EmptyState';

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest<UsersResponse>('/users');
      setUsers(response.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const runAction = async (userId: string, action: () => Promise<void>) => {
    setBusyId(userId);
    setActionError('');
    try {
      await action();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleChange = (user: AdminUser, role: string) => {
    if (role !== 'USER' && role !== 'ADMIN') {
      return;
    }
    void runAction(user.id, async () => {
      const response = await apiRequest<{ user: AdminUser }>(`/users/${user.id}/role`, {
        method: 'PUT',
        body: { role },
      });
      setUsers((prev) => prev.map((item) => (item.id === user.id ? response.user : item)));
    });
  };

  const handleToggleStatus = (user: AdminUser) => {
    void runAction(user.id, async () => {
      const response = await apiRequest<{ user: AdminUser }>(`/users/${user.id}/status`, {
        method: 'PUT',
        body: { isActive: !user.isActive },
      });
      setUsers((prev) => prev.map((item) => (item.id === user.id ? response.user : item)));
    });
  };

  const handleDelete = (user: AdminUser) => {
    const confirmed = window.confirm(
      `Delete user "${user.username}"? Their progress, achievements and quiz attempts will also be deleted. This cannot be undone.`
    );
    if (!confirmed) {
      return;
    }
    void runAction(user.id, async () => {
      await apiRequest<MessageResponse>(`/users/${user.id}`, { method: 'DELETE' });
      setUsers((prev) => prev.filter((item) => item.id !== user.id));
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">Users</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage user roles, account status and deletions.
        </p>
      </div>

      {actionError && <ErrorBanner message={actionError} />}

      {loading ? (
        <Loader text="Loading users..." />
      ) : error ? (
        <ErrorCard message={error} onRetry={load} />
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No users" message="No accounts exist yet." />
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-4 font-medium">User</th>
                  <th className="px-4 py-4 font-medium">Role</th>
                  <th className="px-4 py-4 font-medium">XP</th>
                  <th className="px-4 py-4 font-medium">Level</th>
                  <th className="px-4 py-4 font-medium">Status</th>
                  <th className="px-4 py-4 font-medium">Created</th>
                  <th className="px-6 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {users.map((user) => {
                  const isSelf = user.id === currentUser?.id;
                  const busy = busyId === user.id;
                  return (
                    <tr key={user.id} className="transition-colors hover:bg-slate-800/30">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={user.avatar || undefined}
                            name={user.username}
                            className="h-9 w-9 text-sm"
                          />
                          <div>
                            <p className="font-semibold text-white">
                              {user.username}
                              {isSelf && (
                                <span className="ml-2 text-xs font-medium text-cyan-400">
                                  (you)
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-500">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <select
                          value={user.role}
                          disabled={isSelf || busy}
                          onChange={(event) => handleRoleChange(user, event.target.value)}
                          className="rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none disabled:opacity-50"
                        >
                          <option value="USER">USER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                      <td className="px-4 py-4 text-slate-300">{user.xp.toLocaleString()}</td>
                      <td className="px-4 py-4 text-slate-300">{user.level}</td>
                      <td className="px-4 py-4">
                        <span
                          className={`badge ${
                            user.isActive
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : 'bg-red-500/10 text-red-400'
                          }`}
                        >
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-500">
                        {new Date(user.createdAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={isSelf || busy}
                            onClick={() => handleToggleStatus(user)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                              user.isActive
                                ? 'border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'
                                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                            }`}
                            title={user.isActive ? 'Deactivate user' : 'Activate user'}
                          >
                            {user.isActive ? (
                              <ShieldOff className="h-3.5 w-3.5" />
                            ) : (
                              <ShieldCheck className="h-3.5 w-3.5" />
                            )}
                            {user.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            disabled={isSelf || busy}
                            onClick={() => handleDelete(user)}
                            className="btn-danger px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40"
                            title="Delete user"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
