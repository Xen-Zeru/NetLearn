import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  FileQuestion,
  FileText,
  LayoutDashboard,
  LogOut,
  LucideIcon,
  Medal,
  Menu,
  Trophy,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../common/Avatar';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ThemeToggle } from '../common/ThemeToggle';
import { SidebarCalendar } from '../common/SidebarCalendar';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const USER_NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/topics', label: 'Topics', icon: BookOpen },
  { to: '/quizzes', label: 'Quizzes', icon: FileQuestion },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/achievements', label: 'Achievements', icon: Medal },
  { to: '/profile', label: 'Profile', icon: UserIcon },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/topics', label: 'Topics', icon: BookOpen },
  { to: '/admin/lessons', label: 'Lessons', icon: FileText },
  { to: '/admin/quizzes', label: 'Quizzes', icon: FileQuestion },
  { to: '/admin/achievements', label: 'Achievements', icon: Medal },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
];

function Logo({ to }: { to: string }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 px-2 py-1">
      <img
        src="/netlearn-logo.png"
        alt="NetLearn logo"
        className="h-9 w-9 rounded-xl object-cover"
      />
      <span className="text-lg font-bold tracking-tight text-white">
        Net<span className="text-cyan-400">Learn</span>
      </span>
    </Link>
  );
}

interface LayoutProps {
  variant: 'user' | 'admin';
}

export function Layout({ variant }: LayoutProps) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    setLogoutOpen(false);
    logout();
  };

  const nav = variant === 'admin' ? ADMIN_NAV : USER_NAV;
  const logoTo = variant === 'admin' ? '/admin' : '/';

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 transition-colors hover:text-white"
            aria-label="Toggle navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Logo to={logoTo} />
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle inline />
          {user && (
            <Link to="/profile" aria-label="Profile">
              <Avatar src={user.avatar || undefined} name={user.username} className="h-9 w-9 text-sm" />
            </Link>
          )}
        </div>
      </header>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 transform flex-col border-r border-slate-800 bg-slate-900 transition-transform duration-200 md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center border-b border-slate-800 px-4">
          <Logo to={logoTo} />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-cyan-500/10 text-cyan-300'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-white'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Realtime calendar + Manila time */}
        <SidebarCalendar />

        <div className="border-t border-slate-800 p-4">
          {variant === 'admin' ? (
            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-slate-800/70 hover:text-red-400"
            >
              <LogOut className="h-5 w-5 shrink-0" />
              Log out
            </button>
          ) : (
            user && (
              <div className="flex items-center gap-3">
                <Link to="/profile" aria-label="View profile">
                  <Avatar
                    src={user.avatar || undefined}
                    name={user.username}
                    className="h-10 w-10 text-sm"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    to="/profile"
                    className="block truncate text-sm font-semibold text-white hover:text-cyan-300"
                  >
                    {user.username}
                  </Link>
                  <p className="text-xs text-slate-500">
                    Level {user.level} · {user.xp.toLocaleString()} XP
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLogoutOpen(true)}
                  className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-800 hover:text-red-400"
                  aria-label="Log out"
                  title="Log out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )
          )}
        </div>
      </aside>

      {/* Logout confirmation */}
      <ConfirmDialog
        open={logoutOpen}
        title="Log out"
        message={`Are you sure you want to log out${
          user ? ` of NetLearn, ${user.username}` : ''
        }? Your progress is saved automatically.`}
        confirmLabel="Log out"
        onConfirm={handleLogout}
        onClose={() => setLogoutOpen(false)}
      />

      {/* Desktop theme toggle — fixed top-right corner */}
      <div className="fixed right-6 top-4 z-30 hidden md:block">
        <ThemeToggle inline />
      </div>

      {/* Main content */}
      <div className="md:pl-64">
        <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8 md:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
