import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Crown,
  Flame,
  Loader2,
  LogIn,
  Medal,
  Save,
  Swords,
  Trash2,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { apiRequest, ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { AuthUser } from '../../types/auth';
import { TopicsResponse, TopicWithProgress } from '../../types/topic';
import { MessageResponse } from '../../types/user';
import { PublicProfile } from '../../types/user';
import { MyAchievementsResponse } from '../../types/achievement';
import { Avatar } from '../../components/common/Avatar';
import { ProgressBar } from '../../components/common/ProgressBar';
import { StatCard } from '../../components/common/StatCard';
import { Loader } from '../../components/common/Loader';
import { ErrorCard, ErrorBanner, SuccessBanner } from '../../components/common/ErrorCard';
import { AchievementIcon } from '../../components/common/AchievementIcon';
import { getLevelProgress } from '../../lib/xp';

/** Amber badge shown next to a user's name when a title is equipped. */
export function TitleBadge({ title, className = '' }: { title: string; className?: string }) {
  if (!title) {
    return null;
  }
  return (
    <span
      className={`badge bg-gradient-to-r from-amber-500/20 to-amber-400/10 text-amber-300 ring-1 ring-amber-400/40 ${className}`}
    >
      <Crown className="h-3.5 w-3.5" />
      {title}
    </span>
  );
}

export default function Profile() {
  const { userId } = useParams<{ userId: string }>();
  const { user, setUser, refreshUser } = useAuth();
  const isSelf = !userId || !user || userId === user.id;

  // Stalker-view state
  const [publicProfile, setPublicProfile] = useState<PublicProfile | null>(null);
  const [publicLoading, setPublicLoading] = useState(false);
  const [publicError, setPublicError] = useState('');

  // Self-view state (all hooks stay above any conditional returns)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [topics, setTopics] = useState<TopicWithProgress[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(true);
  const [pageError, setPageError] = useState('');
  const [username, setUsername] = useState('');
  const [titleOrderDraft, setTitleOrderDraft] = useState<string[]>([]);
  const [bioDraft, setBioDraft] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [achievementsError, setAchievementsError] = useState('');
  const [myAchievements, setMyAchievements] = useState<MyAchievementsResponse | null>(null);

  const loadTopics = useCallback(async () => {
    setLoadingTopics(true);
    try {
      const response = await apiRequest<TopicsResponse>('/topics');
      setTopics(response.topics);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Unable to load learning progress.');
    } finally {
      setLoadingTopics(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      setUsername(user.username);
      setTitleOrderDraft(user.equippedTitles ?? []);
      setBioDraft(user.bio ?? '');
    }
    void loadTopics();
  }, [user, loadTopics]);

  useEffect(() => {
    apiRequest<MyAchievementsResponse>('/achievements/my')
      .then((response) => {
        setMyAchievements(response);
        setAchievementsError('');
      })
      .catch((err) => {
        setMyAchievements(null);
        setAchievementsError(err instanceof Error ? err.message : 'Failed to load titles.');
      });
  }, []);

  useEffect(() => {
    if (isSelf || !userId) {
      return;
    }
    let cancelled = false;
    setPublicLoading(true);
    setPublicError('');
    apiRequest<PublicProfile>(`/users/${userId}/profile`)
      .then((response) => {
        if (!cancelled) {
          setPublicProfile(response);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setPublicError(err instanceof Error ? err.message : 'Unable to load this profile.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setPublicLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [userId, isSelf]);

  /* ------------------------------ Stalker view ----------------------------- */
  if (!isSelf) {
    if (publicLoading) {
      return <Loader text="Loading profile..." />;
    }
    if (publicError || !publicProfile) {
      return <ErrorCard message={publicError || 'User not found.'} />;
    }

    const { profile, stats, achievements } = publicProfile;

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="card">
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <Avatar
              src={profile.avatar || undefined}
              name={profile.username}
              className="h-24 w-24 text-3xl"
            />
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  {profile.username}
                </h1>
                <TitleBadge title={profile.equippedTitle} />
                <span
                  className={`badge ${
                    profile.role === 'ADMIN'
                      ? 'bg-purple-500/10 text-purple-300'
                      : 'bg-cyan-500/10 text-cyan-300'
                  }`}
                >
                  {profile.role === 'ADMIN' ? 'Administrator' : 'Learner'}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-400">
                Level {profile.level} · {profile.xp.toLocaleString()} XP
              </p>
              {profile.bio && (
                <p className="mt-2 max-w-md text-sm italic text-slate-300 sm:mx-0 mx-auto">
                  “{profile.bio}”
                </p>
              )}
              <p className="mt-1 text-xs text-slate-500">
                Member since{' '}
                {new Date(profile.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard icon={Zap} label="Total XP" value={profile.xp.toLocaleString()} />
          <StatCard
            icon={TrendingUp}
            label="Current Level"
            value={`Level ${profile.level}`}
            iconClassName="bg-purple-500/10 text-purple-400"
          />
          <StatCard
            icon={Medal}
            label="Achievements Unlocked"
            value={stats.achievementsUnlocked}
            iconClassName="bg-emerald-500/10 text-emerald-400"
          />
          <StatCard
            icon={LogIn}
            label="Total Logins"
            value={stats.loginCount.toLocaleString()}
            iconClassName="bg-cyan-500/10 text-cyan-400"
          />
          <StatCard
            icon={Flame}
            label="Login Streak"
            value={`${stats.streakCount} day${stats.streakCount === 1 ? '' : 's'}`}
            iconClassName="bg-amber-500/10 text-amber-400"
          />
        </div>

        {/* Learning record */}
        <div className="card">
          <h2 className="text-lg font-semibold text-white">Learning Record</h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
              <p className="text-xl font-bold text-cyan-400">{stats.lessonsCompleted}</p>
              <p className="mt-0.5 text-xs text-slate-400">Lessons Completed</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
              <p className="text-xl font-bold text-purple-400">{stats.quizzesTaken}</p>
              <p className="mt-0.5 text-xs text-slate-400">Quizzes Taken</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
              <p className="text-xl font-bold text-amber-400">{stats.achievementsUnlocked}</p>
              <p className="mt-0.5 text-xs text-slate-400">Achievements</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
              <p className="text-xl font-bold text-cyan-400">{stats.loginCount}</p>
              <p className="mt-0.5 text-xs text-slate-400">Total Logins</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
              <p className="text-xl font-bold text-amber-400">{stats.streakCount}</p>
              <p className="mt-0.5 text-xs text-slate-400">Current Streak</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-center">
              <p className="text-xl font-bold text-emerald-400">{stats.bestStreakCount}</p>
              <p className="mt-0.5 text-xs text-slate-400">Best Streak</p>
            </div>
          </dl>
        </div>

        {/* Title loadout */}
        <div className="card">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-amber-400" />
            <h2 className="text-lg font-semibold text-white">Title Loadout</h2>
          </div>
          {(() => {
            const equipped =
              profile.equippedTitles && profile.equippedTitles.length > 0
                ? profile.equippedTitles
                : profile.equippedTitle
                  ? [profile.equippedTitle]
                  : [];
            if (equipped.length === 0 && achievements.length === 0) {
              return (
                <p className="mt-3 text-sm text-slate-400">
                  No achievement titles earned yet. Complete lessons and quizzes to earn some!
                </p>
              );
            }
            const unequipped = achievements.filter(
              (achievement) => achievement.rewardTitle && !equipped.includes(achievement.rewardTitle)
            );
            return (
              <div className="mt-4 space-y-4">
                {equipped.length > 0 && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {equipped.map((title, index) => (
                      <div
                        key={title}
                        className={`rounded-xl border p-4 ${
                          index === 0
                            ? 'border-amber-400/60 bg-amber-500/10'
                            : 'border-slate-700 bg-slate-950/50'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`badge ring-1 ${
                              index === 0
                                ? 'bg-gradient-to-r from-amber-500/25 to-amber-400/10 text-amber-300 ring-amber-400/40'
                                : 'bg-slate-800 text-slate-300 ring-slate-700'
                            }`}
                          >
                            <Crown className="h-3.5 w-3.5" />
                            {title}
                          </span>
                          {index === 0 && (
                            <span className="badge bg-amber-400 text-slate-950">#1 · main</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {equipped.length === 0 && (
                  <p className="text-sm text-slate-400">No titles equipped yet.</p>
                )}
                {unequipped.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Other earned titles
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {unequipped.map((achievement) => (
                        <span
                          key={achievement.id}
                          className="badge bg-slate-800 text-slate-400"
                          title={`From achievement: ${achievement.title}`}
                        >
                          <AchievementIcon icon={achievement.icon} className="h-3.5 w-3.5" />
                          {achievement.rewardTitle}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    );
  }

  /* ------------------------------- Self view ------------------------------- */
  if (!user) {
    return null;
  }

  const levelProgress = getLevelProgress(user.xp);
  const totalLessons = topics.reduce((sum, topic) => sum + topic.lessonCount, 0);
  const completedLessons = topics.reduce((sum, topic) => sum + topic.completedLessons, 0);
  const overallPercent =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const earnedTitleObjects = (myAchievements?.achievements ?? []).filter(
    (achievement) => achievement.completed && achievement.rewardTitle
  );

  const toggleTitle = (rewardTitle: string) => {
    setTitleOrderDraft((prev) => {
      if (prev.includes(rewardTitle)) {
        return prev.filter((t) => t !== rewardTitle);
      }
      if (prev.length >= 5) {
        return prev;
      }
      return [...prev, rewardTitle];
    });
  };

  const handleSaveTitles = async () => {
    setSavingProfile(true);
    setProfileError('');
    setProfileMessage('');
    try {
      const response = await apiRequest<{ user: AuthUser }>('/users/me/title', {
        method: 'PUT',
        body: { titles: titleOrderDraft },
      });
      setUser(response.user);
      setProfileMessage(
        response.user.equippedTitles.length > 0
          ? `Titles equipped (${response.user.equippedTitles.length}/5). Main title: ${response.user.equippedTitle}`
          : 'Titles cleared.'
      );
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to update titles.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveBio = async () => {
    setSavingProfile(true);
    setProfileError('');
    setProfileMessage('');
    try {
      const response = await apiRequest<{ user: AuthUser }>('/users/me/bio', {
        method: 'PUT',
        body: { bio: bioDraft },
      });
      setUser(response.user);
      setProfileMessage('Bio updated.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to update bio.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setProfileError('');
    setProfileMessage('');
    if (!username.trim()) {
      setProfileError('Username cannot be empty.');
      return;
    }
    setSavingProfile(true);
    try {
      const response = await apiRequest<{ user: AuthUser }>('/users/me', {
        method: 'PUT',
        body: { username: username.trim() },
      });
      setUser(response.user);
      setProfileMessage('Profile updated successfully.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setAvatarError('');
    if (!file) {
      return;
    }
    if (!file.type.startsWith('image/')) {
      setAvatarError('Please choose an image file (PNG, JPEG, GIF or WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError('Image must be smaller than 2 MB.');
      return;
    }
    setPreviewFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const cancelPreview = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUploadAvatar = async () => {
    if (!previewFile) {
      return;
    }
    setUploading(true);
    setAvatarError('');
    try {
      const formData = new FormData();
      formData.append('avatar', previewFile);
      const response = await apiRequest<{ user: AuthUser }>('/users/me/avatar', {
        method: 'PUT',
        body: formData,
      });
      setUser(response.user);
      cancelPreview();
    } catch (err) {
      setAvatarError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : 'Unable to upload avatar.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setUploading(true);
    setAvatarError('');
    try {
      const response = await apiRequest<MessageResponse>('/users/me/avatar', {
        method: 'DELETE',
      });
      void response;
      await refreshUser();
      cancelPreview();
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Unable to remove avatar.');
    } finally {
      setUploading(false);
    }
  };

  if (loadingTopics && topics.length === 0) {
    return <Loader text="Loading profile..." />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {pageError && <ErrorCard message={pageError} onRetry={loadTopics} />}

      {/* Header card */}
      <div className="card">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <div className="relative">
            <Avatar
              src={previewUrl ?? (user.avatar || undefined)}
              name={user.username}
              className="h-24 w-24 text-3xl"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-300 transition-colors hover:border-cyan-500/50 hover:text-cyan-400"
              aria-label="Change avatar"
              title="Change avatar"
            >
              <Camera className="h-4 w-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h1 className="text-2xl font-bold tracking-tight text-white">{user.username}</h1>
              <TitleBadge title={user.equippedTitle} />
              <span
                className={`badge ${
                  user.role === 'ADMIN'
                    ? 'bg-purple-500/10 text-purple-300'
                    : 'bg-cyan-500/10 text-cyan-300'
                }`}
              >
                {user.role === 'ADMIN' ? 'Administrator' : 'Learner'}
              </span>
              <span
                className={`badge ${
                  user.isActive
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : 'bg-red-500/10 text-red-400'
                }`}
              >
                {user.isActive ? 'Active' : 'Deactivated'}
              </span>
            </div>
            <p className="mt-1 truncate text-sm text-slate-400">{user.email}</p>
            <p className="mt-2 text-sm text-slate-300">
              Level {levelProgress.currentLevel} · {user.xp.toLocaleString()} XP
            </p>
            {user.bio && (
              <p className="mt-2 max-w-md text-sm italic text-slate-300">“{user.bio}”</p>
            )}
          </div>
        </div>

        {/* Avatar preview actions */}
        {previewUrl && (
          <div className="mt-5 flex flex-col items-center gap-3 rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4 sm:flex-row">
            <p className="flex-1 text-sm text-slate-300">Save this new avatar?</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleUploadAvatar}
                disabled={uploading}
                className="btn-primary px-4 py-2"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Save
              </button>
              <button
                type="button"
                onClick={cancelPreview}
                disabled={uploading}
                className="btn-secondary px-4 py-2"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
            </div>
          </div>
        )}

        {user.avatar && !previewUrl && (
          <div className="mt-5">
            <button
              type="button"
              onClick={handleRemoveAvatar}
              disabled={uploading}
              className="btn-danger"
            >
              <Trash2 className="h-4 w-4" />
              Remove avatar
            </button>
          </div>
        )}

        {avatarError && (
          <div className="mt-4">
            <ErrorBanner message={avatarError} />
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Zap} label="Total XP" value={user.xp.toLocaleString()} />
        <StatCard
          icon={TrendingUp}
          label="Current Level"
          value={`Level ${levelProgress.currentLevel}`}
          iconClassName="bg-purple-500/10 text-purple-400"
        />
        <StatCard
          icon={BookOpen}
          label="Lessons Completed"
          value={`${completedLessons} / ${totalLessons}`}
          iconClassName="bg-emerald-500/10 text-emerald-400"
        />
        <StatCard
          icon={LogIn}
          label="Total Logins"
          value={(user.loginCount ?? 0).toLocaleString()}
          iconClassName="bg-cyan-500/10 text-cyan-400"
        />
        <StatCard
          icon={Flame}
          label="Login Streak"
          value={`${user.streakCount ?? 0} day${(user.streakCount ?? 0) === 1 ? '' : 's'}`}
          iconClassName="bg-amber-500/10 text-amber-400"
        />
      </div>

      {/* Level progress */}
      <div className="card">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Progress to Level {levelProgress.currentLevel + 1}</h2>
          <span className="text-sm font-semibold text-cyan-400">
            {levelProgress.progressPercent}%
          </span>
        </div>
        <div className="mt-4">
          <ProgressBar value={levelProgress.progressPercent} heightClass="h-3" />
        </div>
        <p className="mt-3 text-sm text-slate-400">
          {levelProgress.xpToNextLevel > 0
            ? `${levelProgress.xpToNextLevel.toLocaleString()} XP until the next level.`
            : 'You are at the maximum level. Impressive!'}
        </p>
      </div>

      {/* Battle title loadout */}
      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-amber-400" />
            <h2 className="text-lg font-semibold text-white">Title Loadout</h2>
          </div>
          <span
            className={`badge ${
              titleOrderDraft.length >= 5
                ? 'bg-red-500/10 text-red-400'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {titleOrderDraft.length} / 5 equipped
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-400">
          Choose up to 5 titles you earned. They display as cards on your profile — the{' '}
          <span className="font-semibold text-amber-300">#1 title</span> shows right after your
          name.
        </p>
        <div className="mt-4 space-y-3">
          <SuccessBanner message={profileMessage} />
          <ErrorBanner message={profileError} />
        </div>
        {earnedTitleObjects.length === 0 ? (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <Swords className="h-5 w-5 shrink-0 text-slate-500" />
            <p className="text-sm text-slate-400">
              {achievementsError
                ? `Could not load titles: ${achievementsError}`
                : 'No titles earned yet. Unlock achievements to earn cool titles!'}
            </p>
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {earnedTitleObjects.map((achievement) => {
                const order = titleOrderDraft.indexOf(achievement.rewardTitle);
                const selected = order > -1;
                return (
                  <button
                    key={achievement.id}
                    type="button"
                    onClick={() => toggleTitle(achievement.rewardTitle)}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      selected
                        ? 'border-amber-400/60 bg-amber-500/10'
                        : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`badge ring-1 ${
                          selected
                            ? 'bg-gradient-to-r from-amber-500/25 to-amber-400/10 text-amber-300 ring-amber-400/40'
                            : 'bg-slate-800 text-slate-400 ring-slate-700'
                        }`}
                      >
                        <Crown className="h-3.5 w-3.5" />
                        {achievement.rewardTitle}
                      </span>
                      {selected && (
                        <span className="badge bg-amber-400 text-slate-950">
                          {order === 0 ? '#1 · by your name' : `#${order + 1}`}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      From achievement: {achievement.title}
                    </p>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={handleSaveTitles}
                disabled={
                  savingProfile ||
                  JSON.stringify(titleOrderDraft) ===
                    JSON.stringify(user.equippedTitles ?? [])
                }
                className="btn-primary"
              >
                {savingProfile ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Crown className="h-4 w-4" />
                )}
                Save loadout
              </button>
            </div>
          </>
        )}
      </div>

      {/* Bio */}
      <div className="card">
        <div className="flex items-center gap-2">
          <Medal className="h-5 w-5 text-cyan-400" />
          <h2 className="text-lg font-semibold text-white">Bio</h2>
        </div>
        <p className="mt-1 text-sm text-slate-400">
          Tell other learners who you are. Shown at the top of your profile.
        </p>
        <textarea
          value={bioDraft}
          onChange={(event) => setBioDraft(event.target.value)}
          maxLength={200}
          rows={3}
          className="input mt-4 resize-none"
          placeholder="e.g. Aspiring network engineer routing my way to the top, one subnet at a time."
        />
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-slate-500">{bioDraft.length} / 200</span>
          <button
            type="button"
            onClick={handleSaveBio}
            disabled={savingProfile || bioDraft.trim() === (user.bio ?? '')}
            className="btn-primary px-4 py-2"
          >
            {savingProfile ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            Save bio
          </button>
        </div>
      </div>

      {/* Account Information */}
      <div className="card">
        <h2 className="text-lg font-semibold text-white">Account Information</h2>
        <dl className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-sm text-slate-400">Username</dt>
            <dd className="mt-1 font-semibold text-white">{user.username}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-400">Email</dt>
            <dd className="mt-1 truncate font-semibold text-white">{user.email}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-400">Role</dt>
            <dd className="mt-1 font-semibold text-white">
              {user.role === 'ADMIN' ? 'Administrator' : 'Learner'}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-slate-400">Member Since</dt>
            <dd className="mt-1 font-semibold text-white">
              {user.createdAt
                ? new Date(user.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })
                : 'Recently'}
            </dd>
          </div>
        </dl>
      </div>

      {/* Edit profile */}
      <div className="card">
        <h2 className="text-lg font-semibold text-white">Edit Profile</h2>
        <div className="mt-4 space-y-3">
          <SuccessBanner message={profileMessage} />
          <ErrorBanner message={profileError} />
        </div>
        <form onSubmit={handleSaveProfile} className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="username" className="label">
              Username
            </label>
            <input
              id="username"
              type="text"
              className="input"
              value={username}
              minLength={3}
              maxLength={32}
              onChange={(event) => setUsername(event.target.value)}
            />
          </div>
          <div className="flex-1">
            <span className="label">Email</span>
            <input type="text" className="input opacity-60" value={user.email} disabled />
          </div>
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save
          </button>
        </form>
      </div>

      {/* Learning progress */}
      <div className="card">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Learning Progress</h2>
          <span className="text-sm font-semibold text-cyan-400">{overallPercent}%</span>
        </div>
        <div className="mt-4">
          <ProgressBar
            value={overallPercent}
            heightClass="h-3"
            barClassName={overallPercent >= 100 ? 'bg-emerald-500' : 'bg-cyan-500'}
          />
        </div>
        <p className="mt-3 text-sm text-slate-400">
          <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-400" />
          {completedLessons} of {totalLessons} published lessons completed across{' '}
          {topics.length} {topics.length === 1 ? 'topic' : 'topics'}.
        </p>
      </div>
    </div>
  );
}
