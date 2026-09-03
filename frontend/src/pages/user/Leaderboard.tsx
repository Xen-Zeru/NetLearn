import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, Medal, Trophy } from 'lucide-react';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../../components/common/Avatar';
import { Loader } from '../../components/common/Loader';
import { ErrorCard } from '../../components/common/ErrorCard';
import { EmptyState } from '../../components/common/EmptyState';

interface LeaderboardEntry {
  rank: number;
  id: string;
  username: string;
  avatar: string;
  xp: number;
  level: number;
}

interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
  currentUser?: LeaderboardEntry;
}

const PODIUM_STYLES: Record<number, string> = {
  1: 'border-cyan-500/50 bg-cyan-500/5 sm:order-2',
  2: 'border-slate-700 sm:order-1',
  3: 'border-slate-700 sm:order-3',
};

export default function Leaderboard() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiRequest<LeaderboardResponse>('/leaderboard');
      setEntries(response.leaderboard);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the leaderboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <Loader text="Loading leaderboard..." />;
  }

  if (error) {
    return <ErrorCard message={error} onRetry={load} />;
  }

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">Leaderboard</h1>
        <p className="mt-1 text-sm text-slate-400">
          The most dedicated learners, ranked by total XP.
        </p>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No ranked learners yet"
          message="Complete lessons to earn XP and appear on the leaderboard."
        />
      ) : (
        <>
          {/* Top 3 podium */}
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row sm:items-end">
            {podiumOrder.map((entry) => (
              <Link
                key={entry.id}
                to={`/profile/${entry.id}`}
                className={`card w-full max-w-xs text-center transition-colors hover:border-cyan-500/40 ${PODIUM_STYLES[entry.rank] ?? ''} ${
                  entry.rank === 1 ? 'sm:pb-8 sm:pt-10' : ''
                }`}
              >
                <div className="relative mx-auto w-fit">
                  <Avatar
                    src={entry.avatar || undefined}
                    name={entry.username}
                    className={`${
                      entry.rank === 1 ? 'h-16 w-16 text-xl' : 'h-14 w-14 text-lg'
                    } mx-auto`}
                  />
                  {entry.rank === 1 && (
                    <span className="absolute -top-4 left-1/2 -translate-x-1/2">
                      <Crown className="h-6 w-6 text-cyan-400" />
                    </span>
                  )}
                  <span
                    className={`absolute -bottom-2 left-1/2 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full text-xs font-bold ${
                      entry.rank === 1
                        ? 'bg-cyan-500 text-slate-950'
                        : 'border border-slate-700 bg-slate-800 text-slate-300'
                    }`}
                  >
                    {entry.rank}
                  </span>
                </div>

                {entry.rank === 1 && (
                  <p className="mt-4 text-xs font-bold uppercase tracking-widest text-cyan-400">
                    Champion
                  </p>
                )}
                <h3 className="mt-2 truncate font-semibold text-white">{entry.username}</h3>
                <p className="mt-1 text-sm text-slate-400">
                  Level {entry.level} · {entry.xp.toLocaleString()} XP
                </p>
                {entry.id === user?.id && (
                  <span className="badge mt-2 bg-purple-500/10 text-purple-300">You</span>
                )}
              </Link>
            ))}
          </div>

          {/* Remaining rankings */}
          {rest.length > 0 && (
            <div className="card overflow-hidden p-0">
              <ul className="divide-y divide-slate-800">
                {rest.map((entry) => (
                  <li
                    key={entry.id}
                    className={`px-0 py-0 ${entry.id === user?.id ? 'bg-cyan-500/5' : ''}`}
                  >
                    <Link
                      to={`/profile/${entry.id}`}
                      className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-slate-800/40 sm:px-6"
                    >
                      <span className="w-8 shrink-0 text-sm font-bold text-slate-500">
                        #{entry.rank}
                      </span>
                      <Avatar
                        src={entry.avatar || undefined}
                        name={entry.username}
                        className="h-9 w-9 text-sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">
                          {entry.username}
                          {entry.id === user?.id && (
                            <span className="ml-2 text-xs font-medium text-purple-400">You</span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">Level {entry.level}</p>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-amber-400">
                        <Medal className="h-4 w-4" />
                        {entry.xp.toLocaleString()} XP
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
