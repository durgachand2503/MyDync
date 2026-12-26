import type { Habit, HabitLog } from '@/types';
import { dayOfWeekFromDateStr, diffDays, shiftDateStr } from './dates';

/**
 * Checks whether a habit is scheduled on a given local date (YYYY-MM-DD).
 * Unscheduled days never break a streak.
 */
export function isHabitScheduledOnDate(habit: Habit, dateStr: string): boolean {
  if (dateStr < habit.start_date) return false;
  if (habit.archived_at && dateStr > habit.archived_at.slice(0, 10)) return false;

  switch (habit.schedule_type) {
    case 'daily':
    case 'times_per_week':
      return true;
    case 'weekdays': {
      const dow = dayOfWeekFromDateStr(dateStr);
      return habit.schedule_days.includes(dow);
    }
    case 'interval': {
      const step = Math.max(1, habit.interval_days ?? 1);
      const delta = diffDays(dateStr, habit.start_date);
      return delta >= 0 && delta % step === 0;
    }
    default:
      return true;
  }
}

export function habitCompletionRatio(habit: Habit, log?: HabitLog): number {
  if (!log || log.deleted_at) return 0;
  if (habit.type === 'quit') {
    if (log.status === 'slipped') return 0;
    return log.status === 'done' || log.status === 'frozen' ? 1 : 0;
  }
  if (log.status === 'done' || log.status === 'frozen') {
    if (habit.target_count <= 1) return 1;
    return Math.min(1, Math.max(0, log.count / habit.target_count));
  }
  if (habit.target_count > 1 && log.count > 0) {
    return Math.min(1, log.count / habit.target_count);
  }
  return 0;
}

export interface StreakResult {
  current: number;
  longest: number;
}

/**
 * Calculates current and longest streaks for both build and quit habits.
 * - Unscheduled days never break a streak.
 * - 'frozen' status protects a missed scheduled day without losing streak.
 * - 'skipped' on a build habit breaks streak; 'slipped' on a quit habit resets current streak.
 */
export function calculateHabitStreak(
  habit: Habit,
  logs: HabitLog[],
  asOfDate: string,
  lookbackDays = 400,
): StreakResult {
  const byDate = new Map<string, HabitLog>();
  for (const log of logs) {
    if (log.habit_id === habit.id && !log.deleted_at) {
      byDate.set(log.log_date, log);
    }
  }

  // Forward pass for longest streak
  const earliest = habit.start_date;
  const maxStart = shiftDateStr(asOfDate, -lookbackDays);
  const start = earliest > maxStart ? earliest : maxStart;

  let running = 0;
  let longest = 0;
  let cursor = start;
  while (cursor <= asOfDate) {
    if (isHabitScheduledOnDate(habit, cursor)) {
      const log = byDate.get(cursor);
      const isComplete =
        habit.type === 'quit'
          ? !log || (log.status !== 'slipped' && log.status !== 'skipped')
          : Boolean(
              log &&
                (log.status === 'done' ||
                  log.status === 'frozen' ||
                  log.count >= habit.target_count),
            );

      // For quit habits, only count days that have an explicit non-slip log OR occurred after start_date up to today
      if (habit.type === 'quit') {
        if (log?.status === 'slipped') {
          running = 0;
        } else {
          running += 1;
          if (running > longest) longest = running;
        }
      } else {
        if (isComplete) {
          running += 1;
          if (running > longest) longest = running;
        } else if (cursor < asOfDate) {
          running = 0;
        }
      }
    }
    cursor = shiftDateStr(cursor, 1);
  }

  // Backward pass for current streak
  let current = 0;
  cursor = asOfDate;
  for (let i = 0; i <= lookbackDays && cursor >= start; i++) {
    if (isHabitScheduledOnDate(habit, cursor)) {
      const log = byDate.get(cursor);
      if (habit.type === 'quit') {
        if (log?.status === 'slipped') {
          break;
        }
        current += 1;
      } else {
        const isComplete = Boolean(
          log &&
            (log.status === 'done' ||
              log.status === 'frozen' ||
              log.count >= habit.target_count),
        );
        if (isComplete) {
          current += 1;
        } else if (cursor === asOfDate) {
          // Today isn't over yet; don't break streak until yesterday is missed
        } else {
          break;
        }
      }
    }
    cursor = shiftDateStr(cursor, -1);
  }

  return { current, longest: Math.max(longest, current) };
}

/**
 * Overall consistency streak: consecutive days with >= threshold% of scheduled habits completed.
 */
export function calculateConsistencyStreak(
  habits: Habit[],
  logs: HabitLog[],
  asOfDate: string,
  thresholdPct = 80,
  lookbackDays = 90,
): number {
  const active = habits.filter((h) => !h.deleted_at && !h.archived_at && h.type === 'build');
  if (active.length === 0) return 0;

  let streak = 0;
  for (let i = 0; i < lookbackDays; i++) {
    const date = shiftDateStr(asOfDate, -i);
    const scheduled = active.filter((h) => isHabitScheduledOnDate(h, date));
    if (scheduled.length === 0) continue;

    let sum = 0;
    for (const h of scheduled) {
      const log = logs.find((l) => l.habit_id === h.id && l.log_date === date && !l.deleted_at);
      sum += habitCompletionRatio(h, log);
    }
    const pct = (sum / scheduled.length) * 100;
    if (pct >= thresholdPct) {
      streak += 1;
    } else if (i === 0) {
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export interface LifeScoreInput {
  habitCompletionPct?: number | null; // 0..100
  sleepDurationMin?: number | null;
  sleepGoalMin?: number;
  sleepQuality?: number | null; // 1..5
  hydrationMl?: number | null;
  waterGoalMl?: number;
  focusMinutes?: number | null;
  studyGoalMin?: number;
  tasksCompleted?: number | null;
  tasksDue?: number | null;
}

export interface LifeScoreBreakdown {
  total: number;
  components: Array<{
    key: 'habits' | 'sleep' | 'hydration' | 'focus' | 'tasks';
    label: string;
    weight: number;
    effectiveWeight: number;
    score: number; // 0..100
  }>;
}

/**
 * Life Score (0 to 100), default weights from Spec Section 11:
 * Habits 35, Sleep 20 (70% duration vs goal + 30% quality/5), Hydration 15, Focus 15, Tasks 15.
 * Missing components are left out and remaining weights rescaled to total 100.
 */
export function calculateLifeScore(input: LifeScoreInput): LifeScoreBreakdown {
  const candidates: Array<{
    key: 'habits' | 'sleep' | 'hydration' | 'focus' | 'tasks';
    label: string;
    weight: number;
    score: number | null;
  }> = [
    {
      key: 'habits',
      label: 'Habits',
      weight: 35,
      score:
        input.habitCompletionPct != null
          ? Math.max(0, Math.min(100, input.habitCompletionPct))
          : null,
    },
    {
      key: 'sleep',
      label: 'Sleep',
      weight: 20,
      score:
        input.sleepDurationMin != null && input.sleepGoalMin && input.sleepGoalMin > 0
          ? (0.7 * Math.min(1, input.sleepDurationMin / input.sleepGoalMin) +
              0.3 * Math.min(1, Math.max(0, (input.sleepQuality ?? 3) / 5))) *
            100
          : null,
    },
    {
      key: 'hydration',
      label: 'Hydration',
      weight: 15,
      score:
        input.hydrationMl != null && input.waterGoalMl && input.waterGoalMl > 0
          ? Math.min(100, Math.max(0, (input.hydrationMl / input.waterGoalMl) * 100))
          : null,
    },
    {
      key: 'focus',
      label: 'Focus',
      weight: 15,
      score:
        input.focusMinutes != null && input.studyGoalMin && input.studyGoalMin > 0
          ? Math.min(100, Math.max(0, (input.focusMinutes / input.studyGoalMin) * 100))
          : null,
    },
    {
      key: 'tasks',
      label: 'Tasks',
      weight: 15,
      score:
        input.tasksDue != null && input.tasksDue > 0 && input.tasksCompleted != null
          ? Math.min(100, Math.max(0, (input.tasksCompleted / input.tasksDue) * 100))
          : null,
    },
  ];

  const present = candidates.filter((c): c is typeof c & { score: number } => c.score !== null);
  const weightSum = present.reduce((acc, c) => acc + c.weight, 0);

  if (weightSum === 0) {
    return { total: 0, components: [] };
  }

  const components = present.map((c) => ({
    key: c.key,
    label: c.label,
    weight: c.weight,
    effectiveWeight: (c.weight / weightSum) * 100,
    score: Math.round(c.score),
  }));

  const total = Math.round(
    present.reduce((acc, c) => acc + c.score * (c.weight / weightSum), 0),
  );

  return { total, components };
}

export type BudgetAlertLevel = 'ok' | 'warning' | 'exceeded';

export function checkBudgetAlert(spentMinor: number, limitMinor: number): BudgetAlertLevel {
  if (limitMinor <= 0) return 'ok';
  const ratio = spentMinor / limitMinor;
  if (ratio >= 1) return 'exceeded';
  if (ratio >= 0.8) return 'warning';
  return 'ok';
}

export function expenseVsSavingsRatio(spentMinor: number, savingsMinor: number): number {
  const total = spentMinor + savingsMinor;
  if (total <= 0) return 0;
  return savingsMinor / total;
}

/** XP needed for the next level: 100 + 50 × (current level − 1) (Spec Section 11) */
export function xpForNextLevel(currentLevel: number): number {
  return 100 + 50 * Math.max(0, currentLevel - 1);
}

export function levelFromXp(totalXp: number): {
  level: number;
  xpInLevel: number;
  xpNeeded: number;
  progressPct: number;
} {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  while (remaining >= xpForNextLevel(level)) {
    remaining -= xpForNextLevel(level);
    level += 1;
  }
  const xpNeeded = xpForNextLevel(level);
  return {
    level,
    xpInLevel: remaining,
    xpNeeded,
    progressPct: Math.min(100, Math.round((remaining / xpNeeded) * 100)),
  };
}

export function pearsonCorrelation(xs: number[], ys: number[]): number | null {
  const n = Math.min(xs.length, ys.length);
  if (n < 5) return null;
  const mx = xs.slice(0, n).reduce((a, b) => a + b, 0) / n;
  const my = ys.slice(0, n).reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx;
    const b = ys[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  const denom = Math.sqrt(dx * dy);
  if (denom === 0) return null;
  return Math.max(-1, Math.min(1, num / denom));
}

export interface CorrelationCardData {
  id: string;
  title: string;
  message: string;
  sampleSize: number;
}

/**
 * Generates plain-language correlation cards when at least 14 days of data
 * and at least 5 days in each group exist (Spec Section 5.7 & 11).
 */
export function buildCorrelationInsights(params: {
  days: Array<{
    date: string;
    tasksCompleted: number;
    sleepMetGoal: boolean | null;
    waterMetGoal: boolean | null;
    highEnergy: boolean | null;
    sleepHours: number | null;
    nextDayEnergy: number | null;
  }>;
}): CorrelationCardData[] {
  const { days } = params;
  if (days.length < 14) return [];

  const insights: CorrelationCardData[] = [];

  const compare = (
    id: string,
    title: string,
    predicate: (d: (typeof days)[number]) => boolean | null,
    metLabel: string,
    missLabel: string,
  ) => {
    const met = days.filter((d) => predicate(d) === true);
    const miss = days.filter((d) => predicate(d) === false);
    if (met.length < 5 || miss.length < 5) return;
    const avgMet = met.reduce((a, b) => a + b.tasksCompleted, 0) / met.length;
    const avgMiss = miss.reduce((a, b) => a + b.tasksCompleted, 0) / miss.length;
    const diff = avgMet - avgMiss;
    const message =
      Math.abs(diff) < 0.25
        ? `Your task completion looks similar on ${metLabel} (${avgMet.toFixed(1)}/day) and ${missLabel} (${avgMiss.toFixed(1)}/day).`
        : diff > 0
          ? `On ${metLabel}, you tend to complete more tasks (${avgMet.toFixed(1)} vs ${avgMiss.toFixed(1)} on average).`
          : `On ${missLabel}, you tend to complete slightly more tasks (${avgMiss.toFixed(1)} vs ${avgMet.toFixed(1)} on average).`;
    insights.push({
      id,
      title,
      message,
      sampleSize: met.length + miss.length,
    });
  };

  compare(
    'sleep-tasks',
    'Sleep & tasks',
    (d) => d.sleepMetGoal,
    'days you met your sleep goal',
    'shorter sleep days',
  );
  compare(
    'water-tasks',
    'Hydration & tasks',
    (d) => d.waterMetGoal,
    'days you met your water goal',
    'lower hydration days',
  );
  compare(
    'energy-tasks',
    'Energy & tasks',
    (d) => d.highEnergy,
    'high-energy days',
    'lower-energy days',
  );

  const pairs = days.filter((d) => d.sleepHours != null && d.nextDayEnergy != null);
  if (pairs.length >= 14) {
    const r = pearsonCorrelation(
      pairs.map((p) => p.sleepHours as number),
      pairs.map((p) => p.nextDayEnergy as number),
    );
    if (r !== null) {
      const strength =
        Math.abs(r) >= 0.5 ? 'a notable' : Math.abs(r) >= 0.25 ? 'a mild' : 'a weak';
      const direction = r >= 0 ? 'positive' : 'negative';
      insights.push({
        id: 'sleep-energy-r',
        title: 'Sleep & next-day energy',
        message: `Pattern check: ${strength} ${direction} association (r = ${r.toFixed(2)}) between sleep hours and next-day energy. Pattern only, not proof of cause.`,
        sampleSize: pairs.length,
      });
    }
  }

  return insights;
}
