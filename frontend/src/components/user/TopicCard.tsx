import { Link } from 'react-router-dom';
import { BookOpen, ChevronRight, CircleCheck, CircleDashed } from 'lucide-react';
import { TopicWithProgress } from '../../types/topic';
import { AchievementIcon } from '../common/AchievementIcon';
import { ProgressBar } from '../common/ProgressBar';

interface TopicCardProps {
  topic: TopicWithProgress;
}

export function TopicCard({ topic }: TopicCardProps) {
  return (
    <Link
      to={`/topics/${topic.id}`}
      className="card group block transition-colors hover:border-cyan-500/40"
    >
      <div className="flex items-start justify-between gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
          <AchievementIcon icon={topic.icon} className="h-5 w-5" />
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-slate-600 transition-colors group-hover:text-cyan-400" />
      </div>

      <h3 className="mt-4 font-semibold text-white group-hover:text-cyan-300">{topic.title}</h3>
      <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-slate-400">
        {topic.description}
      </p>

      <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
        <BookOpen className="h-3.5 w-3.5" />
        {topic.lessonCount} {topic.lessonCount === 1 ? 'lesson' : 'lessons'}
      </div>

      <div className="mt-3 flex items-center gap-3">
        <ProgressBar
          value={topic.completionPercent}
          barClassName={topic.completionPercent >= 100 ? 'bg-emerald-500' : 'bg-cyan-500'}
          className="flex-1"
        />
        <span className="shrink-0 text-xs font-semibold text-slate-400">
          {topic.completionPercent}%
        </span>
      </div>

      <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
        {topic.completionPercent >= 100 ? (
          <CircleCheck className="h-3.5 w-3.5 text-emerald-400" />
        ) : (
          <CircleDashed className="h-3.5 w-3.5" />
        )}
        {topic.completedLessons} of {topic.lessonCount} complete
      </div>
    </Link>
  );
}
