import { THEMES, resolveThemeWorld, type ThemeWorld } from '@/features/themes';
import type { BirthdayRecord } from '@/features/calendar';
import { getUpcomingBirthdays } from '@/features/calendar';
import { formatMoney } from './utils';

export type WidgetType =
  | 'today'
  | 'habits'
  | 'tasks'
  | 'focus'
  | 'water'
  | 'finance'
  | 'calendar'
  | 'diary'
  | 'mood'
  | 'character';

export interface WidgetSnapshot {
  updatedAt: string;
  dateLabel: string;
  themeId: string;
  themeName: string;
  themeBg: string;
  themeSurface: string;
  themePrimary: string;
  themeText: string;
  isLightTheme: boolean;
  /** Always hide money totals and diary text on lock screen widgets/notifications */
  lockScreenHidePrivate: boolean;
  // 1. Today summary
  lifeScore: number;
  // 2. Habits
  habitsDone: number;
  habitsTotal: number;
  streakDays: number;
  // 3. Tasks
  tasksRemaining: number;
  topTasks: string[];
  // 4. Focus timer
  focusMinutesToday: number;
  focusActiveLabel: string | null;
  // 5. Water
  waterMl: number;
  waterGoalMl: number;
  // 6. Finance (HOME SCREEN ONLY — redacted on lock screen!)
  monthSpentFormatted: string;
  monthIncomeFormatted: string;
  // 7. Calendar & birthdays
  nextEventTitle: string | null;
  nextBirthdayLabel: string | null;
  // 8. Diary quick entry (HOME SCREEN ONLY — content redacted on lock screen!)
  diaryHasTodayEntry: boolean;
  diaryPromptLabel: string;
  // 9. Mood
  latestMoodLabel: string;
  latestMoodScore: number | null;
  // 10. Theme character & streak
  level: number;
  xp: number;
}

const MOOD_LABELS: Record<number, string> = {
  1: 'Rough',
  2: 'Low',
  3: 'Steady',
  4: 'Good',
  5: 'Radiant',
};

export function buildWidgetSnapshot(params: {
  world: ThemeWorld;
  dateLabel: string;
  todayStr: string;
  currency: string;
  lifeScore: number;
  habitsDone: number;
  habitsTotal: number;
  streakDays: number;
  pendingTasks: Array<{ title: string }>;
  focusMinutesToday: number;
  focusActiveLabel: string | null;
  waterMl: number;
  waterGoalMl: number;
  monthSpentMinor: number;
  monthIncomeMinor: number;
  nextEventTitle: string | null;
  birthdays: BirthdayRecord[];
  diaryHasTodayEntry: boolean;
  latestMoodScore: number | null;
  level: number;
  xp: number;
  lockScreenHidePrivate?: boolean;
}): WidgetSnapshot {
  const key = resolveThemeWorld(params.world) ?? 'observatory';
  const theme = THEMES[key];
  const upcomingBday = getUpcomingBirthdays(params.birthdays, params.todayStr, 30)[0];

  return {
    updatedAt: new Date().toISOString(),
    dateLabel: params.dateLabel,
    themeId: key,
    themeName: theme.name,
    themeBg: theme.tokens.bg,
    themeSurface: theme.tokens.surface,
    themePrimary: theme.tokens.primary,
    themeText: theme.tokens.text,
    isLightTheme: theme.mode === 'light',
    lockScreenHidePrivate: params.lockScreenHidePrivate ?? true,
    lifeScore: params.lifeScore,
    habitsDone: params.habitsDone,
    habitsTotal: params.habitsTotal,
    streakDays: params.streakDays,
    tasksRemaining: params.pendingTasks.length,
    topTasks: params.pendingTasks.slice(0, 3).map((t) => t.title.slice(0, 40)),
    focusMinutesToday: params.focusMinutesToday,
    focusActiveLabel: params.focusActiveLabel,
    waterMl: params.waterMl,
    waterGoalMl: params.waterGoalMl,
    monthSpentFormatted: formatMoney(params.monthSpentMinor, params.currency),
    monthIncomeFormatted: formatMoney(params.monthIncomeMinor, params.currency),
    nextEventTitle: params.nextEventTitle,
    nextBirthdayLabel: upcomingBday
      ? `${upcomingBday.birthday.name} (${upcomingBday.daysUntil === 0 ? 'Today' : `in ${upcomingBday.daysUntil}d`})`
      : null,
    diaryHasTodayEntry: params.diaryHasTodayEntry,
    diaryPromptLabel: params.diaryHasTodayEntry ? 'Reflection saved' : 'Write today’s entry',
    latestMoodLabel: params.latestMoodScore ? MOOD_LABELS[params.latestMoodScore] ?? 'Steady' : 'Log mood',
    latestMoodScore: params.latestMoodScore,
    level: params.level,
    xp: params.xp,
  };
}

/**
 * Strips sensitive money and diary details for lock-screen widgets and ongoing notifications.
 */
export function redactForLockScreen(snapshot: WidgetSnapshot): WidgetSnapshot {
  return {
    ...snapshot,
    monthSpentFormatted: 'Hidden on lock screen',
    monthIncomeFormatted: 'Hidden on lock screen',
    diaryPromptLabel: 'Open app to view',
  };
}

export function pushWidgetSnapshotToNative(snapshot: WidgetSnapshot) {
  try {
    localStorage.setItem('mydync-widget-snapshot', JSON.stringify(snapshot));
  } catch {
    // ignore storage quota errors
  }

  const native = (
    window as unknown as {
      MyDyncNative?: {
        updateWidget?: (score: string, habits: string, water: string, tasks: string, date: string) => void;
        updateWidgetSnapshot?: (json: string) => void;
      };
    }
  ).MyDyncNative;

  native?.updateWidget?.(
    `${snapshot.lifeScore}`,
    `${snapshot.habitsDone}/${snapshot.habitsTotal}`,
    `${snapshot.waterMl} ml`,
    `${snapshot.tasksRemaining}`,
    snapshot.dateLabel,
  );
  native?.updateWidgetSnapshot?.(JSON.stringify(snapshot));
}
