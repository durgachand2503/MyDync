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
    <div className="min-h-dvh bg-transparent text-[var(--text)] flex flex-col">
      {/* STICKY SINGLE TOP HEADER WITH UPPER-CENTER FLOATING PILL NAV */}
      <header className="sticky top-0 z-30 h-16 md:h-[74px] w-full bg-[var(--glass)] backdrop-blur-2xl border-b border-[var(--border)]">
        <div className="h-full max-w-[1320px] mx-auto px-4 md:px-6 flex items-center justify-between gap-3">
          {/* LEFT: Logo + clean wordmark */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <MyDyncLogo size={32} />
            <span className="font-display text-lg font-extrabold tracking-tight">MyDync</span>
          </Link>

          {/* UPPER-CENTER: Floating Frosted-Glass Capsule Nav (tablet & desktop) */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-1 rounded-full bg-white/[0.04] border border-[var(--border-strong)] backdrop-blur-2xl p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.22)]"
          >
            {PRIMARY_NAV.map(({ to, label, short, icon: Icon, accent, grad }) => {
              const active = isRouteActive(to);
              return (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  title={label}
                  aria-label={label}
                  className={cn(
                    'relative flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition-colors min-h-[38px]',
                    active
                      ? 'text-white px-4'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-alt)]/60',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="activeNav"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full"
                      style={{
                        backgroundImage: grad,
                        boxShadow: `0 6px 20px -4px color-mix(in srgb, ${accent} 60%, transparent)`,
                      }}
                    />
                  )}
                  <Icon className="h-4 w-4 shrink-0" />
                  {active && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden whitespace-nowrap"
                    >
                      {short}
                    </motion.span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* RIGHT: Search, Quick-Add, Sync dot, Theme, Avatar dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open global search and command palette"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/65 px-2.5 sm:px-3 py-2 text-xs text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] min-h-[38px] transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4 shrink-0" />
              <kbd className="hidden lg:inline text-[10px] font-semibold">⌘K</kbd>
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => openQuickAdd('menu')}
              aria-label="Quick add"
              className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full bg-[image:var(--grad-primary)] text-white shadow-[0_6px_18px_-4px_rgba(99,102,241,0.65)] hover:brightness-110 transition-all cursor-pointer"
            >
              <Plus className="h-4.5 w-4.5" />
            </motion.button>

            <button
              type="button"
              onClick={() => void runSyncNow(userId)}
              title={
                isLocalPreview
                  ? 'Local offline preview'
                  : syncStatus === 'error'
                    ? 'Sync issue — click to retry'
                    : syncStatus === 'offline'
                      ? 'Offline — changes will sync'
                      : 'Synced — click to refresh'
              }
              aria-label="Sync status"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/55 hover:border-[var(--border-strong)] cursor-pointer"
            >
              <span className="relative flex h-2.5 w-2.5">
                {syncStatus === 'idle' && !isLocalPreview && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={cn(
                    'relative inline-flex rounded-full h-2.5 w-2.5',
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
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/55 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer"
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
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[image:var(--grad-primary)] text-white text-xs font-bold shadow-sm active:scale-95 transition-transform cursor-pointer"
                aria-label="Account menu"
              >
                {(profile?.display_name || 'U').slice(0, 1).toUpperCase()}
              </button>
              {menuOpen && (
                <div
                  className="absolute right-0 mt-2.5 w-56 rounded-[20px] border border-[var(--border-strong)] bg-[var(--glass-strong)] backdrop-blur-2xl shadow-[var(--shadow-popover)] p-2 z-50"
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
                      toggleTheme();
                    }}
                    className="sm:hidden w-full flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-sm hover:bg-[var(--surface-alt)] cursor-pointer"
                  >
                    {document.documentElement.classList.contains('dark') ? (
                      <Sun className="h-4 w-4" />
                    ) : (
                      <Moon className="h-4 w-4" />
                    )}
                    Toggle theme
                  </button>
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
        </div>
      </header>

      <PwaUpdateBanner />
      <PwaInstallBanner />

      {/* Centered page content (no sidebar — full breathing room!) */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-6 pt-6 md:pt-8 pb-32 md:pb-14">
        <Outlet />
      </main>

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
