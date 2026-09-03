import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../lib/theme';

/**
 * Sun/Moon switch for the dark (default) and light themes.
 * - default: full sidebar row with label
 * - compact: absolute-positioned icon button (auth pages)
 * - inline: flex-compatible icon button for header rows
 */
export function ThemeToggle({
  compact = false,
  inline = false,
}: {
  compact?: boolean;
  inline?: boolean;
}) {
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        className="absolute right-4 top-4 z-10 rounded-xl border border-slate-700 bg-slate-800/60 p-2.5 text-slate-400 transition-colors hover:text-cyan-400"
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>
    );
  }

  if (inline) {
    return (
      <button
        type="button"
        onClick={toggle}
        className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-400 transition-colors hover:border-slate-700 hover:text-cyan-400"
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-slate-800/70 hover:text-white"
    >
      {isDark ? <Sun className="h-5 w-5 shrink-0" /> : <Moon className="h-5 w-5 shrink-0" />}
      {isDark ? 'Light mode' : 'Dark mode'}
    </button>
  );
}
