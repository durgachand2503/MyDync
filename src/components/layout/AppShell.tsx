import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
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
import { MyDyncLogo } from '@/components/ui/MyDyncLogo';
import { QuickAddModal } from './QuickAddModal';
import { CommandPalette } from './CommandPalette';
import { ToastHost } from './ToastHost';
import { PwaUpdateBanner } from './PwaUpdateBanner';
import { PwaInstallBanner } from './PwaInstallBanner';

const PRIMARY_NAV = [
  { to: '/', label: 'Dashboard', short: 'Home', icon: LayoutDashboard, accent: 'var(--primary)', grad: 'var(--grad-primary)' },
  { to: '/tasks', label: 'Tasks & Focus', short: 'Tasks', icon: CheckSquare, accent: 'var(--accent-tasks)', grad: 'var(--grad-tasks)' },
  { to: '/habits', label: 'Habits', short: 'Habits', icon: Flame, accent: 'var(--accent-habits)', grad: 'var(--grad-habits)' },
  { to: '/finance', label: 'Finance', short: 'Finance', icon: Wallet, accent: 'var(--accent-finance)', grad: 'var(--grad-finance)' },
  { to: '/wellness', label: 'Wellness', short: 'Wellness', icon: Droplets, accent: 'var(--accent-wellness)', grad: 'var(--grad-wellness)' },
  { to: '/diary', label: 'Diary', short: 'Diary', icon: BookOpen, accent: 'var(--accent-diary)', grad: 'var(--grad-diary)' },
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
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Keyboard shortcuts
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

  // Global focus timer tab title updater & completion chime
  useEffect(() => {
    const interval = window.setInterval(() => {
      const t = useTimerStore.getState();
      if (!t.running) {
        if (document.title !== 'MyDync') document.title = 'MyDync';
        return;
      }
      const elapsed = t.getElapsedSec();
      const planned = t.getPlannedSec();
      if (t.mode === 'stopwatch') {
        document.title = `${formatTimerSec(elapsed)} · Focus — MyDync`;
      } else {
        const remaining = Math.max(0, planned - elapsed);
        document.title = `${formatTimerSec(remaining)} · ${t.phase === 'focus' ? 'Focus' : 'Break'} — MyDync`;
        if (remaining <= 0) {
          t.pause();
          if (t.soundEnabled) playSoftChime();
          const msg =
            t.phase === 'focus'
              ? 'Focus session complete! Take a short break.'
              : 'Break is over. Ready for the next round?';
          showLocalNotification('MyDync', msg);
          pushToast({ title: 'Timer complete', description: msg, variant: 'success' });
        }
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [pushToast]);

  const toggleTheme = () => {
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    const next = theme === 'dark' || (theme === 'system' && isCurrentlyDark) ? 'light' : 'dark';
    setTheme(next);
  };

  const isRouteActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  return (
    <div className="min-h-dvh bg-transparent text-[var(--text)] flex flex-col md:flex-row">
      {/* Tablet icon rail & Desktop glassmorphic sidebar */}
      <aside className="hidden md:flex md:flex-col md:sticky md:top-0 md:h-dvh md:w-[76px] lg:w-[248px] shrink-0 border-r border-[var(--border)] bg-[var(--glass)] backdrop-blur-2xl px-3 lg:px-4 py-5 justify-between z-20">
        <div className="flex flex-col gap-7">
          <Link to="/" className="flex items-center gap-3 px-1 lg:px-2 group">
            <MyDyncLogo size={36} />
            <div className="hidden lg:flex flex-col leading-none">
              <span className="font-display text-lg font-extrabold tracking-tight">MyDync</span>
              <span className="text-[10px] font-medium text-[var(--text-muted)] tracking-wider uppercase mt-0.5">
                Daily Sync OS
              </span>
            </div>
          </Link>

          <nav aria-label="Main navigation" className="flex flex-col gap-1">
            {PRIMARY_NAV.map(({ to, label, icon: Icon, accent, grad }) => {
              const active = isRouteActive(to);
              return (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  title={label}
                  className={cn(
                    'relative flex items-center gap-3 rounded-[14px] px-2.5 lg:px-3 py-2.5 text-sm font-medium transition-colors min-h-[44px]',
                    active
                      ? 'text-[var(--text)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-alt)]/70',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 -z-10 rounded-[14px] bg-[var(--surface)] border border-[var(--border)] shadow-sm"
                    />
                  )}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="hidden md:block lg:hidden absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full"
                      style={{ backgroundImage: grad }}
                    />
                  )}
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] transition-all"
                    style={
                      active
                        ? { backgroundImage: grad, color: '#ffffff', boxShadow: `0 4px 12px color-mix(in srgb, ${accent} 38%, transparent)` }
                        : undefined
                    }
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="hidden lg:inline truncate">{label}</span>
                </NavLink>
              );
            })}

            <div className="my-3 border-t border-[var(--border)]" />

            {SECONDARY_NAV.map(({ to, label, icon: Icon }) => {
              const active = isRouteActive(to);
              return (
                <NavLink
                  key={to}
                  to={to}
                  title={label}
                  className={cn(
                    'relative flex items-center gap-3 rounded-[14px] px-2.5 lg:px-3 py-2.5 text-sm font-medium transition-colors min-h-[42px]',
                    active
                      ? 'bg-[var(--surface-alt)] text-[var(--text)] border border-[var(--border)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--surface-alt)]/70 hover:text-[var(--text)]',
                  )}
                >
                  <Icon className="h-4.5 w-4.5 shrink-0 ml-1" />
                  <span className="hidden lg:inline truncate">{label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Sidebar bottom actions */}
        <div className="flex flex-col gap-2 pt-4 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={() => openQuickAdd('menu')}
            className="flex items-center justify-center lg:justify-start gap-2 rounded-[14px] bg-[image:var(--grad-primary)] text-white px-2.5 lg:px-3.5 py-2.5 text-sm font-semibold min-h-[44px] shadow-[0_8px_24px_-8px_rgba(99,102,241,0.65)] hover:brightness-110 active:scale-[0.97] transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span className="hidden lg:inline">Quick add</span>
          </button>
          <button
            type="button"
            onClick={() => {
              void signOut().then(() => navigate('/login'));
            }}
            className="flex items-center justify-center lg:justify-start gap-2.5 rounded-[14px] px-2.5 lg:px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] min-h-[40px] cursor-pointer"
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
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 h-16 px-4 md:px-6 border-b border-[var(--border)] bg-[var(--glass)] backdrop-blur-2xl">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="flex items-center gap-2 md:hidden shrink-0">
              <MyDyncLogo size={30} />
              <span className="font-display font-extrabold text-base tracking-tight">MyDync</span>
            </Link>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/70 px-3.5 py-2 text-sm text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] min-w-[40px] sm:min-w-[230px] lg:min-w-[320px] transition-all cursor-pointer"
              aria-label="Open global search and command palette"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline flex-1 text-left text-xs">Search or jump to...</span>
              <kbd className="hidden lg:inline rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-semibold">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Sync pulse indicator */}
            <button
              type="button"
              onClick={() => void runSyncNow(userId)}
              className={cn(
                'inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/70 px-3 py-1.5 text-xs font-medium transition-colors min-h-[36px] cursor-pointer',
                syncStatus === 'error'
                  ? 'border-[var(--danger)]/40 text-[var(--danger)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]',
              )}
              title={
                isLocalPreview
                  ? 'Local offline preview mode'
                  : 'Sync status — click to refresh'
              }
            >
              <span className="relative flex h-2 w-2 shrink-0">
                {syncStatus === 'idle' && !isLocalPreview && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={cn(
                    'relative inline-flex rounded-full h-2 w-2',
                    syncStatus === 'offline'
                      ? 'bg-amber-400'
                      : syncStatus === 'error'
                        ? 'bg-rose-500'
                        : syncStatus === 'syncing'
                          ? 'bg-sky-400 animate-pulse'
                          : isLocalPreview
                            ? 'bg-zinc-400'
                            : 'bg-emerald-400',
                  )}
                />
              </span>
              <span className="hidden sm:inline">
                {syncStatus === 'offline'
                  ? 'Offline'
                  : syncStatus === 'syncing'
                    ? 'Syncing'
                    : syncStatus === 'error'
                      ? 'Sync issue'
                      : isLocalPreview
                        ? 'Local'
                        : 'Synced'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/60 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              {document.documentElement.classList.contains('dark') ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[image:var(--grad-primary)] text-white text-sm font-bold shadow-sm active:scale-95 transition-transform cursor-pointer"
                aria-label="Account menu"
              >
                {(profile?.display_name || 'U').slice(0, 1).toUpperCase()}
              </button>
              {menuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-[18px] border border-[var(--border-strong)] bg-[var(--glass-strong)] backdrop-blur-2xl shadow-[var(--shadow-popover)] p-2 z-40"
                  onMouseLeave={() => setMenuOpen(false)}
                >
                  <div className="px-3 py-2 border-b border-[var(--border)] mb-1.5">
                    <p className="text-sm font-semibold truncate">{profile?.display_name || 'User'}</p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums">
                      Level {profile?.level ?? 1} · {profile?.xp ?? 0} XP
                    </p>
                  </div>
                  <Link
                    to="/insights"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-sm hover:bg-[var(--surface-alt)]"
                  >
                    <BarChart3 className="h-4 w-4 text-[var(--primary)]" /> Insights
                  </Link>
                  <Link
                    to="/achievements"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-sm hover:bg-[var(--surface-alt)]"
                  >
                    <Trophy className="h-4 w-4 text-[var(--accent-finance)]" /> Achievements
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-sm hover:bg-[var(--surface-alt)]"
                  >
                    <Settings className="h-4 w-4 text-[var(--text-muted)]" /> Settings
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      void signOut().then(() => navigate('/login'));
                    }}
                    className="w-full flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-sm text-[var(--danger)] hover:bg-[var(--danger-soft)] mt-1 cursor-pointer"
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

        {/* Main centered container (max-w-1280px on ultrawide) */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-6 pt-5 md:pt-7 pb-32 md:pb-12">
          <Outlet />
        </main>
      </div>

      {/* Luminous floating Quick-Add orb on phone */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={() => openQuickAdd('menu')}
        aria-label="Quick add"
        className="md:hidden fixed right-4 bottom-[calc(86px+env(safe-area-inset-bottom))] z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[image:var(--grad-primary)] text-white shadow-[0_10px_28px_-4px_rgba(99,102,241,0.75)] border border-white/20 cursor-pointer"
      >
        <Plus className="h-6 w-6" />
      </motion.button>

      {/* Floating frosted-glass bottom dock on phone */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed inset-x-3 bottom-[max(0.65rem,env(safe-area-inset-bottom))] z-30 grid grid-cols-6 rounded-[22px] border border-[var(--border-strong)] bg-[var(--glass-strong)] backdrop-blur-2xl shadow-[var(--shadow-popover)] p-1.5"
      >
        {PRIMARY_NAV.map(({ to, short, icon: Icon, accent }) => {
          const active = isRouteActive(to);
          return (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={cn(
                'relative flex flex-col items-center justify-center gap-0.5 rounded-[16px] py-1.5 min-h-[48px] text-[10px] font-semibold transition-colors',
                active ? 'text-[var(--text)]' : 'text-[var(--text-muted)]',
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-dock-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-[16px]"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${accent} 16%, transparent)`,
                    boxShadow: `inset 0 1px 0 rgba(255,255,255,0.1)`,
                  }}
                />
              )}
              <Icon
                className="h-5 w-5"
                style={active ? { color: accent } : undefined}
              />
              <span>{short}</span>
            </NavLink>
          );
        })}
      </nav>

      <QuickAddModal />
      <CommandPalette />
      <ToastHost />
    </div>
  );
}
