import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  CheckSquare,
  Flame,
  Wallet,
  Droplets,
  BookOpen,
  CalendarClock,
  CalendarDays,
  BarChart3,
  Trophy,
  Settings,
  Plus,
  Search,
  LogOut,
  Palette,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useUIStore, useTimerStore } from '@/app/store';
import { getUnsyncedCount, runSyncNow } from '@/sync/engine';
import { formatTimerSec } from '@/lib/dates';
import {
  cancelNativeFocusAlarm,
  playSoftChime,
  scheduleNativeFocusAlarm,
  showLocalNotification,
} from '@/lib/notifications';
import { useNotificationScheduler } from '@/hooks/useNotificationScheduler';
import { useNotificationStore } from '@/app/store/notifications';
import {
  AMBIENT_LABELS,
  AMBIENT_OPTIONS,
  ambientAudio,
  isValidAmbientKind,
  type AmbientKind,
} from '@/features/themes';
import { THEMES } from '@/features/themes';
import { cn } from '@/lib/utils';
import { MyDyncLogo } from '@/components/ui/MyDyncLogo';
import { ThemeShowcaseModal } from '@/features/themes';
import { ThemeBackdrop } from '@/features/themes';
import { QuickAddModal } from './QuickAddModal';
import { CommandPalette } from './CommandPalette';
import { NotificationCenter } from './NotificationCenter';
import { SleepTimeBanner } from './SleepTimeBanner';
import { ConfirmDialog, confirmAction } from '@/components/ui/ConfirmDialog';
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

function getSearchShortcutLabel(): string {
  if (typeof navigator === 'undefined') return 'Ctrl K';
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = (nav.userAgentData?.platform || navigator.platform || navigator.userAgent || '').toLowerCase();
  const isApple = /mac|iphone|ipad|ipod/.test(platform);
  return isApple ? '⌘K' : 'Ctrl K';
}

export function AppShell() {
  const { userId, profile, isLocalPreview, signOut } = useAuth();
  const {
    themeWorld,
    ambientOverride,
    setAmbientOverride,
    ambientVolume,
    setAmbientVolume,
    ambiencePlaying,
    setAmbiencePlaying,
    syncStatus,
    lastSyncError,
    lastSyncedAt,
    pendingOutboxCount,
    openQuickAdd,
    setCommandOpen,
    pushToast,
  } = useUIStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [audioTop, setAudioTop] = useState(64);
  const audioRef = useRef<HTMLDivElement | null>(null);
  const syncRef = useRef<HTMLDivElement | null>(null);
  const currentWorld = THEMES[themeWorld];
  const searchShortcut = getSearchShortcutLabel();

  useNotificationScheduler();

  const activeAmbientKind: AmbientKind =
    ambientOverride !== 'auto' && isValidAmbientKind(ambientOverride)
      ? ambientOverride
      : currentWorld.ambientDefault;

  useEffect(() => {
    if (!audioOpen && !syncOpen) return;
    const hdr = document.getElementById('mydync-header');
    if (hdr) setAudioTop(Math.round(hdr.getBoundingClientRect().bottom + 8));
    const onOutside = (e: MouseEvent) => {
      if (audioOpen && audioRef.current && !audioRef.current.contains(e.target as Node)) {
        setAudioOpen(false);
      }
      if (syncOpen && syncRef.current && !syncRef.current.contains(e.target as Node)) {
        setSyncOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAudioOpen(false);
        setSyncOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [audioOpen, syncOpen]);

  // Seamlessly switch ambient soundscape or volume while audio is playing,
  // and unlock Web Audio automatically on the first user gesture (browser autoplay policy).
  useEffect(() => {
    if (!ambiencePlaying || activeAmbientKind === 'off') {
      ambientAudio.stop();
      return;
    }

    ambientAudio.play(activeAmbientKind, ambientVolume);

    const unlock = () => {
      if (!document.hidden && useUIStore.getState().ambiencePlaying) {
        ambientAudio.play(activeAmbientKind, useUIStore.getState().ambientVolume);
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };

    const handlePause = () => {
      ambientAudio.stop();
    };
    const handleResume = () => {
      if (document.hidden) return;
      if (useUIStore.getState().ambiencePlaying) {
        ambientAudio.play(activeAmbientKind, useUIStore.getState().ambientVolume);
      }
    };
    const handleVisibility = () => {
      if (document.hidden) handlePause();
      else handleResume();
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePause);
    window.addEventListener('mydync-app-pause', handlePause);
    window.addEventListener('mydync-app-resume', handleResume);

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePause);
      window.removeEventListener('mydync-app-pause', handlePause);
      window.removeEventListener('mydync-app-resume', handleResume);
    };
  }, [ambiencePlaying, activeAmbientKind, ambientVolume]);

  useEffect(() => {
    return () => {
      ambientAudio.stop();
    };
  }, []);

  const toggleAmbience = () => {
    if (activeAmbientKind === 'off') {
      setAudioOpen((o) => !o);
      return;
    }
    setAmbiencePlaying(!ambiencePlaying);
  };

  const quickPickAmbient = (id: AmbientKind | 'auto') => {
    setAmbientOverride(id);
    if (id === 'off') {
      setAmbiencePlaying(false);
    } else {
      setAmbiencePlaying(true);
    }
  };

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

  // Handle navigation taps coming from Android home-screen widget buttons
  useEffect(() => {
    const onWidgetNav = (ev: Event) => {
      const route = (ev as CustomEvent<string>).detail;
      if (typeof route === 'string' && route.startsWith('/')) {
        navigate(route);
      }
    };
    window.addEventListener('mydync-navigate', onWidgetNav);
    return () => window.removeEventListener('mydync-navigate', onWidgetNav);
  }, [navigate]);

  // Global focus timer tab title updater, OnePlus Live Alert ongoing notification & completion chime
  useEffect(() => {
    let lastLiveRunning = false;
    let lastLiveEndKey = 0;

    const getNativeSessionFn = () =>
      (
        window as unknown as {
          MyDyncNative?: {
            updateSessionNotification?: (
              title: string,
              subtitle: string,
              endEpochMs: number,
              isRunning: boolean,
            ) => void;
          };
        }
      ).MyDyncNative?.updateSessionNotification;

    const interval = window.setInterval(() => {
      const t = useTimerStore.getState();
      const updateLive = getNativeSessionFn();

      if (!t.running) {
        if (document.title !== 'MyDync') document.title = 'MyDync';
        if (lastLiveRunning) {
          if (updateLive) updateLive('', '', 0, false);
          cancelNativeFocusAlarm();
          lastLiveRunning = false;
          lastLiveEndKey = 0;
        }
        return;
      }

      const elapsed = t.getElapsedSec();
      const planned = t.getPlannedSec();
      if (t.mode === 'stopwatch') {
        document.title = `${formatTimerSec(elapsed)} · Focus — MyDync`;
        if (updateLive && !lastLiveRunning) {
          const startEpochMs = Date.now() - Math.round(elapsed * 1000);
          updateLive('Focus Stopwatch', 'Session in progress', startEpochMs, true);
          lastLiveRunning = true;
          lastLiveEndKey = startEpochMs;
        }
      } else {
        const remaining = Math.max(0, planned - elapsed);
        const phaseLabel =
          t.phase === 'focus' ? 'Focus Session' : t.phase === 'short_break' ? 'Short Break' : 'Long Break';
        document.title = `${formatTimerSec(remaining)} · ${t.phase === 'focus' ? 'Focus' : 'Break'} — MyDync`;

        const endEpochMs = Date.now() + Math.round(remaining * 1000);
        if (!lastLiveRunning || Math.abs(endEpochMs - lastLiveEndKey) > 4000) {
          if (updateLive) {
            updateLive(
              phaseLabel,
              `Cycle ${t.cycle} · MyDync Live Alert`,
              endEpochMs,
              true,
            );
          }
          const doneMsg =
            t.phase === 'focus'
              ? 'Focus session complete! Take a short break.'
              : 'Break is over. Ready for the next round?';
          scheduleNativeFocusAlarm(endEpochMs, 'Timer complete', doneMsg);
          lastLiveRunning = true;
          lastLiveEndKey = endEpochMs;
        }

        if (remaining <= 0) {
          t.pause();
          cancelNativeFocusAlarm();
          if (updateLive) {
            updateLive('', '', 0, false);
          }
          lastLiveRunning = false;
          lastLiveEndKey = 0;
          const notifStore = useNotificationStore.getState();
          if (t.soundEnabled) playSoftChime(notifStore.schedule.chimeStyle);
          const msg =
            t.phase === 'focus'
              ? 'Focus session complete! Take a short break.'
              : 'Break is over. Ready for the next round?';
          notifStore.addNotification({
            dedupeKey: `focus-${Date.now()}`,
            topic: 'focus',
            title: 'Timer complete',
            body: msg,
            route: '/tasks?tab=focus',
          });
          void showLocalNotification('MyDync', msg, {
            tag: 'mydync-focus-timer',
            route: '/tasks?tab=focus',
          });
          pushToast({ title: 'Timer complete', description: msg, variant: 'success' });
        }
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [pushToast]);

  const isRouteActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  return (
    <div className="min-h-svh bg-transparent text-[var(--text)] flex flex-col relative">
      <ThemeBackdrop />
      {/* FIXED SINGLE TOP HEADER — stays pinned on scroll across every mobile & desktop browser */}
      <header
        id="mydync-header"
        className="fixed top-0 inset-x-0 z-40 w-full bg-[var(--glass)] backdrop-blur-2xl border-b border-[var(--border)] pt-[env(safe-area-inset-top)]"
      >
        <div className="h-[60px] md:h-[72px] max-w-[1280px] mx-auto px-4 md:px-6 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] gap-3">
          {/* LEFT: Logo + clean wordmark (flush with left edge of page content) */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 justify-self-start">
            <MyDyncLogo size={32} />
            <span className="font-display text-lg font-extrabold tracking-tight">MyDync</span>
          </Link>

          {/* TRUE CENTER: Floating Frosted-Glass Capsule Nav (mathematically centered at 50%) */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex isolate items-center gap-1 rounded-full bg-[var(--surface)]/82 border border-[var(--border-strong)] backdrop-blur-2xl p-1.5 shadow-[var(--shadow-card)] justify-self-center"
          >
            {PRIMARY_NAV.map(({ to, label, short, icon: Icon, accent, grad }) => {
              const active = isRouteActive(to);
              return (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  aria-label={label}
                  className={cn(
                    'group relative flex items-center justify-center gap-2 rounded-full h-9 text-xs font-semibold transition-all duration-150',
                    active
                      ? 'text-white px-4'
                      : 'w-9 text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-alt)]/75',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="activeNav"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full"
                      style={{
                        backgroundImage: grad,
                        boxShadow: `0 6px 20px -4px color-mix(in srgb, ${accent} 58%, transparent)`,
                      }}
                    />
                  )}
                  <Icon className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110" />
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
                  {/* Sleek floating glass tooltip on hover for inactive shortcuts */}
                  {!active && (
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute top-[calc(100%+10px)] left-1/2 -translate-x-1/2 translate-y-1 opacity-0 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150 whitespace-nowrap rounded-full border border-[var(--border-strong)] bg-[var(--glass-strong)] px-2.5 py-1 text-[10px] font-semibold text-[var(--text)] shadow-[var(--shadow-popover)] backdrop-blur-xl z-40"
                    >
                      {label}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* RIGHT: Search, Quick-Add, Sync dot, Theme, Avatar dropdown (flush with right edge) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 justify-self-end">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open global search and command palette"
              className="inline-flex h-8 sm:h-9 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/65 px-2 sm:px-3 text-xs text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4 shrink-0" />
              <kbd className="hidden lg:inline text-[10px] font-semibold font-num">{searchShortcut}</kbd>
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => openQuickAdd('menu')}
              aria-label="Quick add"
              className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full bg-[image:var(--grad-primary)] text-[var(--primary-foreground)] shadow-[0_6px_18px_-4px_color-mix(in_srgb,var(--primary)_60%,transparent)] hover:brightness-105 transition-all cursor-pointer"
            >
              <Plus className="h-4.5 w-4.5" />
            </motion.button>

            <div ref={syncRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setSyncOpen((o) => !o);
                  setAudioOpen(false);
                }}
                aria-expanded={syncOpen}
                aria-label={
                  syncStatus === 'error'
                    ? 'Not synced — open sync status'
                    : syncStatus === 'offline'
                      ? 'Offline — open sync status'
                      : syncStatus === 'syncing'
                        ? 'Syncing — open sync status'
                        : 'Synced — open sync status'
                }
                className={cn(
                  'flex h-8 sm:h-9 items-center justify-center gap-1.5 rounded-full border transition-colors cursor-pointer',
                  syncStatus === 'error'
                    ? 'border-[var(--danger)]/60 bg-[var(--danger-soft)] px-2.5 text-[11px] font-semibold text-[var(--danger)]'
                    : syncStatus === 'offline'
                      ? 'border-[var(--accent-finance)]/50 bg-[var(--surface-alt)]/75 px-2.5 text-[11px] font-semibold text-[var(--text)]'
                      : 'w-8 sm:w-9 border-[var(--border)] bg-[var(--surface-alt)]/55 hover:border-[var(--border-strong)]',
                )}
              >
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  {syncStatus === 'idle' && !isLocalPreview && pendingOutboxCount === 0 && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  )}
                  <span
                    className={cn(
                      'relative inline-flex rounded-full h-2.5 w-2.5',
                      syncStatus === 'offline'
                        ? 'bg-[var(--accent-finance)]'
                        : syncStatus === 'error'
                          ? 'bg-[var(--danger)]'
                          : syncStatus === 'syncing'
                            ? 'bg-[var(--accent-wellness)] animate-pulse'
                            : isLocalPreview
                              ? 'bg-[var(--text-muted)]/60'
                              : 'bg-[var(--accent-habits)]',
                    )}
                  />
                </span>
                {syncStatus === 'error' && (
                  <span className="whitespace-nowrap">Not synced</span>
                )}
                {syncStatus === 'offline' && (
                  <span className="hidden sm:inline whitespace-nowrap">Offline</span>
                )}
              </button>

              {syncOpen && (
                <div
                  style={{ top: typeof window !== 'undefined' && window.innerWidth < 640 ? `${audioTop}px` : undefined }}
                  className="fixed sm:absolute right-3 sm:right-0 left-3 sm:left-auto sm:top-[calc(100%+12px)] sm:w-72 rounded-[20px] border border-[var(--border-strong)] bg-[var(--glass-strong)] backdrop-blur-2xl shadow-[var(--shadow-popover)] p-4 z-50 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Sync Status
                      </p>
                      <p className="text-sm font-bold text-[var(--text)]">
                        {isLocalPreview
                          ? 'Local device only'
                          : syncStatus === 'error'
                            ? 'Not synced'
                            : syncStatus === 'offline'
                              ? 'Offline'
                              : syncStatus === 'syncing'
                                ? 'Syncing…'
                                : pendingOutboxCount > 0
                                  ? 'Syncing queue'
                                  : 'Synced'}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'h-2.5 w-2.5 rounded-full shrink-0',
                        syncStatus === 'error'
                          ? 'bg-[var(--danger)]'
                          : syncStatus === 'offline'
                            ? 'bg-[var(--accent-finance)]'
                            : syncStatus === 'syncing'
                              ? 'bg-[var(--accent-wellness)] animate-pulse'
                              : isLocalPreview
                                ? 'bg-[var(--text-muted)]'
                                : 'bg-[var(--accent-habits)]',
                      )}
                    />
                  </div>

                  <div className="text-xs text-[var(--text-muted)] space-y-1">
                    {isLocalPreview ? (
                      <p>Guest Mode saves everything locally on this device.</p>
                    ) : (
                      <>
                        <p>
                          Pending changes:{' '}
                          <strong className="text-[var(--text)] font-num">{pendingOutboxCount}</strong>
                        </p>
                        {lastSyncedAt && (
                          <p>
                            Last synced:{' '}
                            <strong className="text-[var(--text)] font-num">
                              {new Date(lastSyncedAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </strong>
                          </p>
                        )}
                        {syncStatus === 'offline' && (
                          <p>Changes stay queued safely and retry when you reconnect.</p>
                        )}
                        {syncStatus === 'error' && lastSyncError && (
                          <p className="text-[var(--danger)] break-words">{lastSyncError}</p>
                        )}
                      </>
                    )}
                  </div>

                  {!isLocalPreview && (
                    <button
                      type="button"
                      disabled={syncStatus === 'syncing'}
                      onClick={() => void runSyncNow(userId)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-3.5 py-2 text-xs font-semibold text-[var(--primary-foreground)] hover:brightness-105 disabled:opacity-60 transition-all cursor-pointer"
                    >
                      <RefreshCw className={cn('h-3.5 w-3.5', syncStatus === 'syncing' && 'animate-spin')} />
                      {syncStatus === 'syncing' ? 'Syncing…' : 'Retry sync'}
                    </button>
                  )}
                </div>
              )}
            </div>

            <NotificationCenter />

            <div ref={audioRef} className="relative">
              <button
                type="button"
                onClick={() => setAudioOpen((o) => !o)}
                aria-label="Ambient sound controls"
                aria-expanded={audioOpen}
                title={`Ambient sound: ${AMBIENT_LABELS[activeAmbientKind]}`}
                className={cn(
                  'flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border transition-colors cursor-pointer',
                  ambiencePlaying && activeAmbientKind !== 'off'
                    ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                    : 'border-[var(--border)] bg-[var(--surface-alt)]/55 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)]',
                )}
              >
                {ambiencePlaying && activeAmbientKind !== 'off' ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
              </button>

              {audioOpen && (
                <div
                  style={{ top: typeof window !== 'undefined' && window.innerWidth < 640 ? `${audioTop}px` : undefined }}
                  className="fixed sm:absolute right-3 sm:right-0 left-3 sm:left-auto sm:top-[calc(100%+26px)] sm:w-72 rounded-[22px] border border-[var(--border-strong)] bg-[var(--glass-strong)] backdrop-blur-2xl shadow-[var(--shadow-popover)] p-4 z-50 space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Ambient Sound
                      </p>
                      <p className="text-sm font-bold truncate">
                        {AMBIENT_LABELS[activeAmbientKind]}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={toggleAmbience}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors',
                        ambiencePlaying && activeAmbientKind !== 'off'
                          ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                          : 'bg-[var(--surface-alt)] text-[var(--text)] border border-[var(--border)]',
                      )}
                    >
                      {ambiencePlaying && activeAmbientKind !== 'off' ? (
                        <>
                          <Volume2 className="h-3.5 w-3.5" /> On
                        </>
                      ) : (
                        <>
                          <VolumeX className="h-3.5 w-3.5" /> Muted
                        </>
                      )}
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                      <span>Volume</span>
                      <span className="font-num font-semibold">
                        {Math.round((ambientVolume / 0.6) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.02}
                      max={0.6}
                      step={0.02}
                      value={ambientVolume}
                      onChange={(e) => setAmbientVolume(Number(e.target.value))}
                      aria-label="Ambient volume"
                      className="w-full accent-[var(--primary)] cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                      <span>Quick soundscapes</span>
                      <button
                        type="button"
                        onClick={() => quickPickAmbient('auto')}
                        className={cn(
                          'font-semibold cursor-pointer hover:underline',
                          ambientOverride === 'auto' ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]',
                        )}
                      >
                        Auto ({AMBIENT_LABELS[currentWorld.ambientDefault]})
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {AMBIENT_OPTIONS.slice(1, 9).map((opt) => {
                        const selected = ambientOverride === opt.id || (ambientOverride === 'auto' && currentWorld.ambientDefault === opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => quickPickAmbient(opt.id)}
                            className={cn(
                              'rounded-full px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer',
                              selected
                                ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                                : 'border-[var(--border)] bg-[var(--surface-alt)]/55 text-[var(--text-muted)] hover:text-[var(--text)]',
                            )}
                          >
                            {opt.short}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Link
                    to="/settings/themes"
                    onClick={() => setAudioOpen(false)}
                    className="flex items-center justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)]/50 px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--border-strong)] transition-colors"
                  >
                    <span>All 12 soundscapes</span>
                    <span className="text-[var(--primary)]">Open Studio →</span>
                  </Link>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-[image:var(--grad-primary)] text-[var(--primary-foreground)] text-xs font-bold shadow-sm active:scale-95 transition-transform cursor-pointer"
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
                    to="/schedule"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-sm hover:bg-[var(--surface-alt)]"
                  >
                    <CalendarClock className="h-4 w-4 text-[var(--primary)]" /> Daily Scheduler
                  </Link>
                  <Link
                    to="/calendar"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-sm hover:bg-[var(--surface-alt)]"
                  >
                    <CalendarDays className="h-4 w-4 text-[var(--accent-tasks)]" /> Calendar
                  </Link>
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
                  <Link
                    to="/settings/themes"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-sm hover:bg-[var(--surface-alt)]"
                  >
                    <Palette className="h-4 w-4 text-[var(--primary)]" />
                    Themes ({currentWorld.name})
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      void (async () => {
                        const unsynced = isLocalPreview ? 0 : await getUnsyncedCount();
                        const ok = await confirmAction({
                          title: unsynced > 0 ? 'Unsynced changes on this device' : 'Sign out of MyDync?',
                          description:
                            unsynced > 0
                              ? `You have ${unsynced} unsynced change${unsynced === 1 ? '' : 's'}. Signing out now will permanently remove them from this device.`
                              : isLocalPreview
                                ? 'Your Guest Mode data on this device will be cleared when signing out.'
                                : 'Your synced data stays safe in the cloud. Local cache will be cleared on this device.',
                          confirmLabel: unsynced > 0 ? 'Sign out anyway' : 'Sign out',
                          variant: 'danger',
                        });
                        if (!ok) return;
                        await signOut();
                        navigate('/login');
                      })();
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

      {/* Spacer directly beneath fixed header so banners & content never tuck underneath */}
      <div className="h-[calc(60px+env(safe-area-inset-top))] md:h-[calc(72px+env(safe-area-inset-top))] shrink-0" aria-hidden="true" />

      <PwaUpdateBanner />
      <PwaInstallBanner />
      <SleepTimeBanner />

      {/* Centered page content with smooth GPU route transition */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-6 pt-4 md:pt-7 pb-24 md:pb-14">
        <motion.div
          key={location.pathname.startsWith('/settings') ? '/settings' : location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <Outlet />
        </motion.div>
      </main>

      {/* Floating frosted-glass bottom dock on phone with integrated center Quick-Add */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden isolate fixed inset-x-2.5 bottom-[max(0.6rem,env(safe-area-inset-bottom))] z-30 grid grid-cols-7 items-center rounded-[22px] border border-[var(--border-strong)] bg-[var(--glass-strong)] backdrop-blur-2xl shadow-[var(--shadow-popover)] px-1 py-1.5"
      >
        {PRIMARY_NAV.slice(0, 3).map(({ to, short, icon: Icon, accent }) => {
          const active = isRouteActive(to);
          return (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={cn(
                'relative flex flex-col items-center justify-center gap-0.5 rounded-[14px] py-1.5 min-h-[46px] text-[9.5px] font-semibold transition-colors',
                active ? 'text-[var(--text)]' : 'text-[var(--text-muted)]',
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-dock-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-[14px]"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${accent} 16%, transparent)`,
                  }}
                />
              )}
              <Icon
                className="h-[19px] w-[19px]"
                style={active ? { color: accent } : undefined}
              />
              <span className="truncate max-w-full">{short}</span>
            </NavLink>
          );
        })}

        <div className="flex items-center justify-center">
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => openQuickAdd('menu')}
            aria-label="Quick add"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[image:var(--grad-primary)] text-[var(--primary-foreground)] shadow-[0_6px_18px_-4px_color-mix(in_srgb,var(--primary)_68%,transparent)] border border-white/20 cursor-pointer"
          >
            <Plus className="h-5 w-5" />
          </motion.button>
        </div>

        {PRIMARY_NAV.slice(3).map(({ to, short, icon: Icon, accent }) => {
          const active = isRouteActive(to);
          return (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={cn(
                'relative flex flex-col items-center justify-center gap-0.5 rounded-[14px] py-1.5 min-h-[46px] text-[9.5px] font-semibold transition-colors',
                active ? 'text-[var(--text)]' : 'text-[var(--text-muted)]',
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-dock-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-[14px]"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${accent} 16%, transparent)`,
                  }}
                />
              )}
              <Icon
                className="h-[19px] w-[19px]"
                style={active ? { color: accent } : undefined}
              />
              <span className="truncate max-w-full">{short}</span>
            </NavLink>
          );
        })}
      </nav>

      <QuickAddModal />
      <CommandPalette />
      <ThemeShowcaseModal />
      <ConfirmDialog />
      <ToastHost />
    </div>
  );
}
