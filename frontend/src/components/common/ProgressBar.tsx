interface ProgressBarProps {
  value: number;
  className?: string;
  barClassName?: string;
  trackClassName?: string;
  heightClass?: string;
}

export function ProgressBar({
  value,
  className = '',
  barClassName = 'bg-cyan-500',
  trackClassName = 'bg-slate-800',
  heightClass = 'h-2',
}: ProgressBarProps) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className={`overflow-hidden rounded-full ${trackClassName} ${heightClass} ${className}`}
    >
      <div
        className={`h-full rounded-full ${barClassName}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
