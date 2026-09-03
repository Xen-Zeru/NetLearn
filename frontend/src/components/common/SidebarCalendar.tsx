import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';

const MANILA_TZ = 'Asia/Manila';
const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Returns the current date components in Manila time. */
function getManilaToday() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-PH', {
    timeZone: MANILA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return {
    year: get('year'),
    month: get('month') - 1, // 0-indexed
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  };
}

/** Returns a formatted Manila time string "HH:MM:SS AM/PM". */
function getManilaTimeString(): string {
  return new Date().toLocaleTimeString('en-PH', {
    timeZone: MANILA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

/** Returns a formatted Manila date string "Weekday, Month Day, Year". */
function getManilaDateString(): string {
  return new Date().toLocaleDateString('en-PH', {
    timeZone: MANILA_TZ,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function SidebarCalendar() {
  const [now, setNow] = useState(getManilaToday);
  const [timeStr, setTimeStr] = useState(getManilaTimeString);
  const [dateStr, setDateStr] = useState(getManilaDateString);
  const [view, setView] = useState({ year: now.year, month: now.month });

  // Tick every second
  useEffect(() => {
    const id = setInterval(() => {
      const t = getManilaToday();
      setNow(t);
      setTimeStr(getManilaTimeString());
      setDateStr(getManilaDateString());
      // Auto-advance view month when real month changes
      setView((v) => {
        if (v.year === t.year && v.month === t.month) return v;
        // Only auto-advance if user hasn't navigated away
        return { year: t.year, month: t.month };
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Calendar grid
  const firstDay = new Date(view.year, view.month, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  // Pad to full weeks
  while (cells.length % 7 !== 0) cells.push(null);

  const isToday = (d: number) =>
    d === now.day && view.month === now.month && view.year === now.year;

  const prevMonth = () =>
    setView((v) => {
      const m = v.month === 0 ? 11 : v.month - 1;
      const y = v.month === 0 ? v.year - 1 : v.year;
      return { year: y, month: m };
    });

  const nextMonth = () =>
    setView((v) => {
      const m = v.month === 11 ? 0 : v.month + 1;
      const y = v.month === 11 ? v.year + 1 : v.year;
      return { year: y, month: m };
    });

  const goToday = () => setView({ year: now.year, month: now.month });

  return (
    <div className="border-t border-slate-800 px-3 pb-3 pt-3">
      {/* Month header */}
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={prevMonth}
          className="rounded-lg p-1 text-slate-500 transition-colors hover:bg-slate-800/70 hover:text-slate-200"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={goToday}
          className="text-xs font-semibold text-slate-300 transition-colors hover:text-cyan-400"
          title="Jump to today"
        >
          {MONTH_NAMES[view.month]} {view.year}
        </button>

        <button
          type="button"
          onClick={nextMonth}
          className="rounded-lg p-1 text-slate-500 transition-colors hover:bg-slate-800/70 hover:text-slate-200"
          aria-label="Next month"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Day-of-week labels */}
      <div className="mb-1 grid grid-cols-7 text-center">
        {DAY_LABELS.map((d) => (
          <span key={d} className="text-[10px] font-medium text-slate-600">
            {d}
          </span>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {cells.map((day, i) => (
          <div key={i} className="flex items-center justify-center">
            {day ? (
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-medium transition-colors ${
                  isToday(day)
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm shadow-cyan-500/40'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 cursor-default'
                }`}
              >
                {day}
              </span>
            ) : null}
          </div>
        ))}
      </div>

      {/* Time display */}
      <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5 text-center">
        <div className="flex items-center justify-center gap-1.5 mb-0.5">
          <Clock className="h-3 w-3 text-cyan-500/70" />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Manila
          </span>
        </div>
        <p className="font-mono text-base font-bold tracking-tight text-cyan-400 tabular-nums">
          {timeStr}
        </p>
        <p className="mt-0.5 text-[10px] text-slate-500 leading-tight">
          {dateStr}
        </p>
      </div>
    </div>
  );
}
