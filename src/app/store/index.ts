import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FocusMode, ThemeMode } from '@/types';
import { uuid } from '@/lib/utils';
import {
  getSavedAmbientOverride,
  getSavedThemeWorld,
  saveAmbientOverride,
  saveThemeWorld,
  type ThemeWorld,
} from '@/features/themes';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'danger';
  kind?: 'default' | 'theme';
  durationMs?: number;
  undoLabel?: string;
  onUndo?: () => void;
}

export type DashboardWidgetKey =
  | 'briefing'
  | 'rings'
  | 'agenda'
  | 'habits'
  | 'hydration'
  | 'sleep'
  | 'mood'
  | 'focus'
  | 'money'
  | 'breathe';

export const DASHBOARD_WIDGET_LABELS: Array<{ key: DashboardWidgetKey; label: string }> = [
  { key: 'briefing', label: 'Daily Briefing' },
  { key: 'rings', label: 'Life Balance Rings' },
  { key: 'agenda', label: "Today's Agenda" },
  { key: 'habits', label: "Today's Habits" },
  { key: 'hydration', label: 'Hydration' },
  { key: 'sleep', label: 'Sleep' },
  { key: 'mood', label: 'Mood & Energy' },
  { key: 'focus', label: 'Study & Focus' },
  { key: 'money', label: 'Money Snapshot' },
  { key: 'breathe', label: 'Box Breathing' },
];

const DEFAULT_DASHBOARD_WIDGETS: Record<DashboardWidgetKey, boolean> = {
  briefing: true,
  rings: true,
  agenda: true,
  habits: true,
  hydration: true,
  sleep: true,
  mood: true,
  focus: true,
  money: true,
  breathe: true,
};

const WIDGETS_STORAGE_KEY = 'mydync-dashboard-widgets';

function loadDashboardWidgets(): Record<DashboardWidgetKey, boolean> {
  try {
    const raw = localStorage.getItem(WIDGETS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DASHBOARD_WIDGETS };
    const parsed = JSON.parse(raw) as Partial<Record<DashboardWidgetKey, boolean>>;
    return { ...DEFAULT_DASHBOARD_WIDGETS, ...parsed };
  } catch {
    return { ...DEFAULT_DASHBOARD_WIDGETS };
  }
}

interface UIState {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  themeWorld: ThemeWorld;
  setThemeWorld: (world: ThemeWorld) => void;
  ambientOverride: string; // 'auto' or AmbientKind
  setAmbientOverride: (ambient: string) => void;
  ambientVolume: number;
  setAmbientVolume: (vol: number) => void;
  ambiencePlaying: boolean;
  setAmbiencePlaying: (playing: boolean) => void;
  dashboardWidgets: Record<DashboardWidgetKey, boolean>;
  toggleDashboardWidget: (key: DashboardWidgetKey) => void;
  resetDashboardWidgets: () => void;
  characterAction: 'idle' | 'tap' | 'celebrate';
  characterActionSeq: number;
  triggerCharacter: (action: 'tap' | 'celebrate') => void;
  themeShowcaseOpen: boolean;
  setThemeShowcaseOpen: (open: boolean) => void;
  quickAddOpen: boolean;
  setQuickAddOpen: (open: boolean) => void;
  quickAddInitial: 'menu' | 'task' | 'finance' | 'mood' | 'diary';
  openQuickAdd: (initial?: UIState['quickAddInitial']) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  syncStatus: 'idle' | 'syncing' | 'offline' | 'error';
  setSyncStatus: (status: UIState['syncStatus']) => void;
  lastSyncedAt: string | null;
  setLastSyncedAt: (iso: string | null) => void;
  lastSyncError: string | null;
  setLastSyncError: (err: string | null) => void;
  pendingOutboxCount: number;
  setPendingOutboxCount: (count: number) => void;
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => string;
  dismissToast: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  theme: (typeof localStorage !== 'undefined'
    ? (localStorage.getItem('lt-theme') as ThemeMode | null)
    : null) ?? 'dark',
  setTheme: (theme) => {
    try {
      localStorage.setItem('lt-theme', theme);
    } catch {
      // ignore storage errors
    }
    set({ theme });
  },
  themeWorld: getSavedThemeWorld(),
  setThemeWorld: (themeWorld) => {
    saveThemeWorld(themeWorld);
    set({ themeWorld });
  },
  ambientOverride: getSavedAmbientOverride(),
  setAmbientOverride: (ambientOverride) => {
    saveAmbientOverride(ambientOverride);
    set({ ambientOverride });
  },
  ambientVolume: (() => {
    try {
      const raw = Number(localStorage.getItem('mydync-ambient-volume'));
      if (Number.isFinite(raw) && raw >= 0.02 && raw <= 0.6) return raw;
    } catch {
      // ignore storage errors
    }
    return 0.22;
  })(),
  setAmbientVolume: (ambientVolume) => {
    const clamped = Math.max(0.02, Math.min(0.6, ambientVolume));
    try {
      localStorage.setItem('mydync-ambient-volume', String(clamped));
    } catch {
      // ignore storage errors
    }
    set({ ambientVolume: clamped });
  },
  ambiencePlaying: (() => {
    try {
      const saved = localStorage.getItem('mydync-ambience-enabled');
      if (saved === 'false') return false;
    } catch {
      // ignore storage errors
    }
    return true;
  })(),
  setAmbiencePlaying: (ambiencePlaying) => {
    try {
      localStorage.setItem('mydync-ambience-enabled', String(ambiencePlaying));
    } catch {
      // ignore storage errors
    }
    set({ ambiencePlaying });
  },
  dashboardWidgets: loadDashboardWidgets(),
  toggleDashboardWidget: (key) =>
    set((s) => {
      const next = { ...s.dashboardWidgets, [key]: !s.dashboardWidgets[key] };
      try {
        localStorage.setItem(WIDGETS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return { dashboardWidgets: next };
    }),
  resetDashboardWidgets: () => {
    const next = { ...DEFAULT_DASHBOARD_WIDGETS };
    try {
      localStorage.setItem(WIDGETS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    set({ dashboardWidgets: next });
  },
  characterAction: 'idle',
  characterActionSeq: 0,
  triggerCharacter: (action) => {
    const seq = Date.now();
    set({ characterAction: action, characterActionSeq: seq });
    window.setTimeout(() => {
      set((s) => (s.characterActionSeq === seq ? { characterAction: 'idle' } : s));
    }, action === 'celebrate' ? 2200 : 1200);
  },
  themeShowcaseOpen: false,
  setThemeShowcaseOpen: (themeShowcaseOpen) => set({ themeShowcaseOpen }),
  quickAddOpen: false,
  setQuickAddOpen: (open) => set({ quickAddOpen: open }),
  quickAddInitial: 'menu',
  openQuickAdd: (initial = 'menu') => set({ quickAddOpen: true, quickAddInitial: initial }),
  commandOpen: false,
  setCommandOpen: (open) => set({ commandOpen: open }),
  syncStatus: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'idle',
  setSyncStatus: (syncStatus) => set({ syncStatus }),
  lastSyncedAt: null,
  setLastSyncedAt: (lastSyncedAt) => set({ lastSyncedAt }),
  lastSyncError: null,
  setLastSyncError: (lastSyncError) => set({ lastSyncError }),
  pendingOutboxCount: 0,
  setPendingOutboxCount: (pendingOutboxCount) => set({ pendingOutboxCount }),
  toasts: [],
  pushToast: (toast) => {
    const id = uuid();
    const isTheme = toast.kind === 'theme';
    const duration = toast.durationMs ?? (isTheme ? 2000 : toast.onUndo ? 6000 : 3500);
    set((s) => {
      if (isTheme) {
        // Keep strictly one theme toast at a time
        const others = s.toasts.filter((t) => t.kind !== 'theme');
        return { toasts: [...others.slice(-2), { ...toast, id, durationMs: duration }] };
      }
      return { toasts: [...s.toasts.slice(-3), { ...toast, id, durationMs: duration }] };
    });
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, duration);
    return id;
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export type TimerPhase = 'focus' | 'short_break' | 'long_break';

interface TimerState {
  mode: FocusMode;
  phase: TimerPhase;
  cycle: number;
  running: boolean;
  startedAtMs: number | null; // timestamp-based so background tab throttling cannot drift
  accumulatedSec: number;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  soundEnabled: boolean;
  wakeLockEnabled: boolean;
  subjectId: string | null;
  taskId: string | null;
  habitId: string | null;

  setConfig: (patch: Partial<Pick<TimerState, 'mode' | 'focusMinutes' | 'shortBreakMinutes' | 'longBreakMinutes' | 'soundEnabled' | 'wakeLockEnabled' | 'subjectId' | 'taskId' | 'habitId'>>) => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  setPhase: (phase: TimerPhase) => void;
  advanceCycle: () => void;
  getElapsedSec: () => number;
  getPlannedSec: () => number;
}

export const useTimerStore = create<TimerState>()(
  persist(
    (set, get) => ({
      mode: 'pomodoro',
      phase: 'focus',
      cycle: 1,
      running: false,
      startedAtMs: null,
      accumulatedSec: 0,
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      soundEnabled: false,
      wakeLockEnabled: false,
      subjectId: null,
      taskId: null,
      habitId: null,

      setConfig: (patch) => set(patch),
      start: () => {
        if (get().running) return;
        set({ running: true, startedAtMs: Date.now() });
      },
      pause: () => {
        const s = get();
        if (!s.running) return;
        const delta = s.startedAtMs ? Math.max(0, (Date.now() - s.startedAtMs) / 1000) : 0;
        set({ running: false, startedAtMs: null, accumulatedSec: s.accumulatedSec + delta });
      },
      reset: () => set({ running: false, startedAtMs: null, accumulatedSec: 0 }),
      setPhase: (phase) => set({ phase, running: false, startedAtMs: null, accumulatedSec: 0 }),
      advanceCycle: () => {
        const s = get();
        if (s.phase === 'focus') {
          const nextPhase: TimerPhase = s.cycle % 4 === 0 ? 'long_break' : 'short_break';
          set({ phase: nextPhase, running: false, startedAtMs: null, accumulatedSec: 0 });
        } else {
          set({
            phase: 'focus',
            cycle: s.phase === 'long_break' ? 1 : s.cycle + 1,
            running: false,
            startedAtMs: null,
            accumulatedSec: 0,
          });
        }
      },
      getElapsedSec: () => {
        const s = get();
        const extra = s.running && s.startedAtMs ? Math.max(0, (Date.now() - s.startedAtMs) / 1000) : 0;
        return s.accumulatedSec + extra;
      },
      getPlannedSec: () => {
        const s = get();
        if (s.mode === 'stopwatch') return 0;
        if (s.phase === 'short_break') return s.shortBreakMinutes * 60;
        if (s.phase === 'long_break') return s.longBreakMinutes * 60;
        return s.focusMinutes * 60;
      },
    }),
    {
      name: 'lt-focus-timer',
    },
  ),
);
