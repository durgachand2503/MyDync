import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CheckSquare,
  Flame,
  Wallet,
  Droplets,
  BookOpen,
  BarChart3,
  Trophy,
  Settings,
  Plus,
  Search,
  Cloud,
  CloudOff,
  RefreshCw,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { useUIStore, useTimerStore } from '@/store';
import { runSyncNow } from '@/sync/engine';
import { formatTimerSec } from '@/lib/dates';
import { playSoftChime, showLocalNotification } from '@/lib/notifications';
import { cn } from '@/lib/utils';
import { QuickAddModal } from './QuickAddModal';
import { CommandPalette } from './CommandPalette';
import { ToastHost } from './ToastHost';
import { PwaUpdateBanner } from './PwaUpdateBanner';
import { PwaInstallBanner } from './PwaInstallBanner';

const PRIMARY_NAV = [
  { to: '/', label: 'Dashboard', short: 'Home', icon: LayoutDashboard, accent: 'var(--primary)' },
  { to: '/tasks', label: 'Tasks & Focus', short: 'Tasks', icon: CheckSquare, accent: 'var(--accent-tasks)' },
  { to: '/habits', label: 'Habits', short: 'Habits', icon: Flame, accent: 'var(--accent-habits)' },
  { to: '/finance', label: 'Finance', short: 'Finance', icon: Wallet, accent: 'var(--accent-finance)' },
  { to: '/wellness', label: 'Wellness', short: 'Wellness', icon: Droplets, accent: 'var(--accent-wellness)' },
  { to: '/diary', label: 'Diary', short: 'Diary', icon: BookOpen, accent: 'var(--accent-diary)' },
];

const SECONDARY_NAV = [
  { to: '/insights', label: 'Insights', icon: BarChart3 },
  { to: '/achievements', label: 'Achievements', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell() {
  const { userId, profile, isLocalPreview, signOut } = useAuth();
  const {
    theme,
    setTheme,
    syncStatus,
    openQuickAdd,
    setCommandOpen,
    pushToast,
  } = useUIStore();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  // Keyboard shortcuts: Ctrl/Cmd+K command palette, Q quick add, ? info
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
        return;
      }
      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key.toLowerCase() === 'q') {
        e.preventDefault();
        openQuickAdd('menu');
      } else if (e.key === '/') {
        e.preventDefault();
        setCommandOpen(true);
      } else if (e.key === ' ') {
        const timer = useTimerStore.getState();
        if (window.location.pathname === '/tasks') {
          e.preventDefault();
          if (timer.running) timer.pause();
          else timer.start();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openQuickAdd, setCommandOpen]);

  // Global focus timer tab title updater & phase completion alert (Spec Section 5.3)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const t = useTimerStore.getState();
      if (!t.running) {
        if (document.title !== 'Life Tracker') document.title = 'Life Tracker';
        return;
      }
      const elapsed = t.getElapsedSec();
      const planned = t.getPlannedSec();
      if (t.mode === 'stopwatch') {
        document.title = `${formatTimerSec(elapsed)} · Focus — Life Tracker`;
      } else {
        const remaining = Math.max(0, planned - elapsed);
        document.title = `${formatTimerSec(remaining)} · ${t.phase === 'focus' ? 'Focus' : 'Break'} — Life Tracker`;
        if (remaining <= 0) {
          t.pause();
          if (t.soundEnabled) playSoftChime();
          const msg =
            t.phase === 'focus'
              ? 'Focus session complete! Take a short break.'
              : 'Break is over. Ready for the next round?';
          showLocalNotification('Life Tracker', msg);
          pushToast({ title: 'Timer complete', description: msg, variant: 'success' });
        }
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [pushToast]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
  };

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)] flex flex-col md:flex-row">
      {/* Tablet icon rail & Desktop sidebar */}
      <aside className="hidden md:flex md:flex-col md:sticky md:top-0 md:h-dvh md:w-[72px] lg:w-[244px] shrink-0 border-r border-[var(--border)] bg-[var(--surface)] px-2.5 lg:px-3.5 py-4 justify-between">
        <div className="flex flex-col gap-6">
          <Link to="/" className="flex items-center gap-2.5 px-2 lg:px-2.5">
            <img src="/favicon.svg" alt="" className="h-8 w-8 rounded-[10px] shrink-0" />
            <span className="hidden lg:block text-base font-bold tracking-tight">
              Life Tracker
            </span>
          </Link>

          <nav aria-label="Main navigation" className="flex flex-col gap-1">
            {PRIMARY_NAV.map(({ to, label, icon: Icon, accent }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-[14px] px-2.5 lg:px-3 py-2.5 text-sm font-medium transition-colors min-h-[42px]',
                    isActive
                      ? 'bg-[var(--surface-alt)] text-[var(--text)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)]',
                  )
                }
                title={label}
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className="h-5 w-5 shrink-0"
                      style={isActive ? { color: accent } : undefined}
                    />
                    <span className="hidden lg:inline truncate">{label}</span>
                  </>
                )}
              </NavLink>
            ))}

            <div className="my-2 border-t border-[var(--border)]" />

            {SECONDARY_NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-[14px] px-2.5 lg:px-3 py-2.5 text-sm font-medium transition-colors min-h-[42px]',
                    isActive
                      ? 'bg-[var(--surface-alt)] text-[var(--text)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)]',
                  )
                }
                title={label}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="hidden lg:inline truncate">{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Profile footer */}
        <div className="flex flex-col gap-2 pt-3 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={() => openQuickAdd('menu')}
            className="flex items-center justify-center lg:justify-start gap-2 rounded-[14px] bg-[var(--primary)] text-[var(--primary-foreground)] px-2.5 lg:px-3.5 py-2.5 text-sm font-medium min-h-[42px] hover:opacity-92 transition-opacity cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span className="hidden lg:inline">Quick add</span>
          </button>
          <button
            type="button"
            onClick={() => {
              void signOut().then(() => navigate('/login'));
            }}
            className="flex items-center justify-center lg:justify-start gap-2.5 rounded-[14px] px-2.5 lg:px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] min-h-[38px] cursor-pointer"
            title="Sign out"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className="hidden lg:inline">Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 h-15 px-4 md:px-6 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--surface)_90%,transparent)] backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/favicon.svg" alt="" className="h-7 w-7 rounded-[8px] md:hidden" />
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex items-center gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-muted)] hover:text-[var(--text)] min-w-[40px] sm:min-w-[220px] lg:min-w-[300px] cursor-pointer"
              aria-label="Open global search and command palette"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline flex-1 text-left">Search or jump to...</span>
              <kbd className="hidden lg:inline rounded bg-[var(--surface-alt)] px-1.5 py-0.5 text-[11px] font-medium">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Sync status chip (Spec Section 6.9) */}
            <button
              type="button"
              onClick={() => void runSyncNow(userId)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                syncStatus === 'offline'
                  ? 'bg-[color-mix(in_srgb,var(--accent-finance)_18%,transparent)] text-[var(--accent-finance)]'
                  : syncStatus === 'error'
                    ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                    : 'bg-[var(--surface-alt)] text-[var(--text-muted)] hover:text-[var(--text)]',
              )}
              title={
                isLocalPreview
                  ? 'Local offline preview mode (connect Supabase in .env to sync)'
                  : 'Sync status — click to refresh'
              }
            >
              {syncStatus === 'offline' ? (
                <>
                  <CloudOff className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Offline. Changes will sync.</span>
                </>
              ) : syncStatus === 'syncing' ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span className="hidden sm:inline">Syncing</span>
                </>
              ) : (
                <>
                  <Cloud className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    {isLocalPreview ? 'Local mode' : 'Synced'}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)] text-sm font-bold cursor-pointer"
                aria-label="Account menu"
              >
                {(profile?.display_name || 'U').slice(0, 1).toUpperCase()}
              </button>
              {menuOpen && (
                <div
                  className="absolute right-0 mt-2 w-52 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-popover)] p-1.5 z-40"
                  onMouseLeave={() => setMenuOpen(false)}
                >
                  <div className="px-3 py-2 border-b border-[var(--border)] mb-1">
                    <p className="text-sm font-semibold truncate">{profile?.display_name || 'User'}</p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums">
                      Level {profile?.level ?? 1} · {profile?.xp ?? 0} XP
                    </p>
                  </div>
                  <Link
                    to="/insights"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm hover:bg-[var(--surface-alt)]"
                  >
                    <BarChart3 className="h-4 w-4" /> Insights
                  </Link>
                  <Link
                    to="/achievements"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm hover:bg-[var(--surface-alt)]"
                  >
                    <Trophy className="h-4 w-4" /> Achievements
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm hover:bg-[var(--surface-alt)]"
                  >
                    <Settings className="h-4 w-4" /> Settings
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      void signOut().then(() => navigate('/login'));
                    }}
                    className="w-full flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <PwaUpdateBanner />
        <PwaInstallBanner />

        {/* Page content */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-6 pt-5 pb-28 md:pb-10">
          <Outlet />
        </main>
      </div>

      {/* Floating quick-add button on phone */}
      <button
        type="button"
        onClick={() => openQuickAdd('menu')}
        aria-label="Quick add"
        className="md:hidden fixed right-4 bottom-[80px] z-30 flex h-13 w-13 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[var(--shadow-popover)] active:scale-95 transition-transform cursor-pointer"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Bottom tab bar on phone */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-[var(--border)] bg-[color-mix(in_srgb,var(--surface)_94%,transparent)] backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        {PRIMARY_NAV.map(({ to, short, icon: Icon, accent }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center justify-center gap-0.5 py-2 min-h-[58px] text-[10px] font-medium transition-colors',
                isActive ? 'text-[var(--text)]' : 'text-[var(--text-muted)]',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className="h-5 w-5"
                  style={isActive ? { color: accent } : undefined}
                />
                <span>{short}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <QuickAddModal />
      <CommandPalette />
      <ToastHost />
    </div>
  );
}
