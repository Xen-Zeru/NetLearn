import { CheckCircle2, Crown, Lock, Zap } from 'lucide-react';
import {
  achievementUnit,
  AchievementType,
  MyAchievement,
} from '../../types/achievement';
import { AchievementIcon } from '../common/AchievementIcon';
import { ProgressBar } from '../common/ProgressBar';

interface AchievementCardProps {
  achievement: MyAchievement;
}

function progressLabel(achievement: MyAchievement): string {
  const unit = achievementUnit(achievement.type);
  if (achievement.type === 'LEVEL_REACHED') {
    return `Level ${achievement.progress} / ${achievement.target}`;
  }
  if (!unit) {
    return `${achievement.progress} / ${achievement.target}`;
  }
  return `${achievement.progress.toLocaleString()} / ${achievement.target.toLocaleString()} ${unit}`;
}

export function AchievementCard({ achievement }: AchievementCardProps) {
  const percent =
    achievement.target > 0
      ? Math.min(100, Math.round((achievement.progress / achievement.target) * 100))
      : 0;
  const unlocked = achievement.completed;
  const inProgress = !unlocked && achievement.progress > 0;

  return (
    <div
      className={`card flex flex-col ${
        unlocked ? 'border-emerald-500/40' : inProgress ? 'border-slate-700' : 'border-slate-800'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
            unlocked ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-500'
          }`}
        >
          <AchievementIcon icon={achievement.icon} className="h-6 w-6" />
        </span>

        <span
          className={`badge ${
            unlocked ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'
          }`}
        >
          {unlocked ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              Unlocked
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5" />
              Locked
            </>
          )}
        </span>
      </div>

      <h3 className={`mt-4 font-semibold ${unlocked ? 'text-white' : 'text-slate-300'}`}>
        {achievement.title}
      </h3>
      <p className="mt-1 flex-1 text-sm text-slate-400">{achievement.description}</p>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">{progressLabel(achievement)}</span>
          <span
            className={`font-semibold ${
              unlocked ? 'text-emerald-400' : inProgress ? 'text-cyan-400' : 'text-slate-500'
            }`}
          >
            {percent}%
          </span>
        </div>
        <div className="mt-2">
          <ProgressBar
            value={percent}
            heightClass="h-2"
            barClassName={unlocked ? 'bg-emerald-500' : inProgress ? 'bg-cyan-500' : 'bg-slate-600'}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge bg-amber-500/10 text-amber-400">
            <Zap className="h-3.5 w-3.5" />+{achievement.xpReward} XP
          </span>
          {achievement.rewardTitle && (
            <span
              className={`badge ring-1 ${
                unlocked
                  ? 'bg-gradient-to-r from-amber-500/20 to-amber-400/10 text-amber-300 ring-amber-400/40'
                  : 'bg-slate-800 text-slate-400 ring-slate-700'
              }`}
              title={unlocked ? 'Earned title — equip it on your profile' : 'Title reward'}
            >
              <Crown className="h-3.5 w-3.5" />
              {achievement.rewardTitle}
            </span>
          )}
        </div>
        {unlocked && achievement.completedAt && (
          <span className="text-xs text-slate-500">
            {new Date(achievement.completedAt).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })}
          </span>
        )}
      </div>
    </div>
  );
}

export function achievementTypeLabel(type: AchievementType): string {
  return type
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
