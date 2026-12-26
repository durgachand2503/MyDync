import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FocusMode, ThemeMode } from '@/types';
import { uuid } from '@/lib/utils';
import { getSavedThemeWorld, saveThemeWorld, type ThemeWorld } from '@/themes/themes';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'danger';
  undoLabel?: string;
  onUndo?: () => void;
}

interface UIState {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  themeWorld: ThemeWorld;
  setThemeWorld: (world: ThemeWorld) => void;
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
  toasts: [],
  pushToast: (toast) => {
    const id = uuid();
    set((s) => ({ toasts: [...s.toasts.slice(-3), { ...toast, id }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, toast.onUndo ? 6000 : 3500);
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
