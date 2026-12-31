import { describe, expect, it } from 'vitest';
import {
  buildCorrelationInsights,
  calculateHabitStreak,
  calculateLifeScore,
  checkBudgetAlert,
  expenseVsSavingsRatio,
  levelFromXp,
  xpForNextLevel,
} from '@/lib/analytics';
import { computeSleepDurationMin, resolveSleepWindow } from '@/lib/dates';
import { extractYouTubeVideoId, getBrowserCurrency, formatMoney, parseMajorToMinor } from '@/lib/utils';
import { buildBackgroundAlarms } from '@/lib/notifications';
import { mergeServerRow } from '@/sync/engine';
import { buildWidgetSnapshot, redactForLockScreen } from '@/lib/widgets';
import type { Habit, HabitLog, SyncMetadata, Task } from '@/types';

const baseMeta = {
  user_id: 'u1',
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-01T00:00:00.000Z',
  deleted_at: null,
};

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Read',
    type: 'build',
    icon: 'book-open',
    color: '#2FB67C',
    routine: 'evening',
    sort_order: 0,
    schedule_type: 'daily',
    schedule_days: [0, 1, 2, 3, 4, 5, 6],
    times_per_week: null,
    interval_days: null,
    target_count: 1,
    unit: '',
    reminder_times: [],
    calendar_reminder: false,
    notes: '',
    start_date: '2026-12-20',
    archived_at: null,
    current_streak: 0,
    longest_streak: 0,
    ...baseMeta,
    ...overrides,
  };
}

function makeLog(date: string, status: HabitLog['status'] = 'done', habitId = 'h1'): HabitLog {
  return {
    id: `log-${date}`,
    habit_id: habitId,
    log_date: date,
    count: status === 'done' || status === 'frozen' ? 1 : 0,
    status,
    note: '',
    ...baseMeta,
  };
}

describe('Streak calculation', () => {
  it('counts consecutive completed days for build habits', () => {
    const habit = makeHabit({ start_date: '2026-12-20' });
    const logs = [
      makeLog('2026-12-22', 'done'),
      makeLog('2026-12-23', 'done'),
      makeLog('2026-12-24', 'done'),
      makeLog('2026-12-25', 'done'),
    ];
    expect(calculateHabitStreak(habit, logs, '2026-12-25')).toEqual({ current: 4, longest: 4 });
  });

  it('protects streaks with a frozen day', () => {
    const habit = makeHabit({ start_date: '2026-12-20' });
    const logs = [
      makeLog('2026-12-22', 'done'),
      makeLog('2026-12-23', 'frozen'),
      makeLog('2026-12-24', 'done'),
      makeLog('2026-12-25', 'done'),
    ];
    expect(calculateHabitStreak(habit, logs, '2026-12-25').current).toBe(4);
  });

  it('does not break streaks on unscheduled weekdays', () => {
    // 2026-12-21 is Monday (1), 2026-12-23 is Wednesday (3), 2026-12-25 is Friday (5)
    const habit = makeHabit({
      start_date: '2026-12-21',
      schedule_type: 'weekdays',
      schedule_days: [1, 3, 5],
    });
    const logs = [
      makeLog('2026-12-21', 'done'),
      makeLog('2026-12-23', 'done'),
      makeLog('2026-12-25', 'done'),
    ];
    expect(calculateHabitStreak(habit, logs, '2026-12-25')).toEqual({ current: 3, longest: 3 });
  });

  it('resets current streak on slip for quit habits while keeping longest', () => {
    const habit = makeHabit({ type: 'quit', start_date: '2026-12-18' });
    const logs = [makeLog('2026-12-24', 'slipped')];
    const result = calculateHabitStreak(habit, logs, '2026-12-26');
    expect(result.current).toBe(2); // Dec 25, 26
    expect(result.longest).toBe(6); // Dec 18..23
  });
});

describe('Life score', () => {
  it('scores full data with default weights (35/20/15/15/15)', () => {
    const res = calculateLifeScore({
      habitCompletionPct: 100,
      sleepDurationMin: 480,
      sleepGoalMin: 480,
      sleepQuality: 5,
      hydrationMl: 2000,
      waterGoalMl: 2000,
      focusMinutes: 120,
      studyGoalMin: 120,
      tasksCompleted: 4,
      tasksDue: 4,
    });
    expect(res.total).toBe(100);
    expect(res.components).toHaveLength(5);
  });

  it('excludes missing components and rescales remaining weights to 100', () => {
    const res = calculateLifeScore({
      habitCompletionPct: 80,
      hydrationMl: 2000,
      waterGoalMl: 2000,
    });
    // Habits (35 -> 70%) * 80 + Hydration (15 -> 30%) * 100 = 56 + 30 = 86
    expect(res.total).toBe(86);
    const weightTotal = res.components.reduce((a, b) => a + b.effectiveWeight, 0);
    expect(Math.round(weightTotal)).toBe(100);
  });
});

describe('Sleep duration', () => {
  it('calculates sleep duration correctly across midnight', () => {
    const mins = computeSleepDurationMin('2026-12-25T23:30:00.000Z', '2026-12-26T07:15:00.000Z');
    expect(mins).toBe(465); // 7h 45m
  });

  it('rolls wake time forward if wake <= bedtime timestamp', () => {
    const mins = computeSleepDurationMin('2026-12-26T23:00:00.000Z', '2026-12-26T07:00:00.000Z');
    expect(mins).toBe(480); // 8h
  });

  it('handles after-midnight bedtime on the same day (03:40 -> 15:12 = 11h 32m, not 35.5h)', () => {
    const res = resolveSleepWindow('2026-12-26', '03:40', '15:12');
    expect(res.durationMin).toBe(692); // 11h 32m
  });

  it('places before-midnight bedtime on the previous day (23:00 -> 07:00 = 8h)', () => {
    const res = resolveSleepWindow('2026-12-26', '23:00', '07:00');
    expect(res.durationMin).toBe(480); // 8h
  });
});

describe('Finance & Budget thresholds', () => {
  it('triggers warning at 80% and exceeded at 100%', () => {
    expect(checkBudgetAlert(7900, 10000)).toBe('ok');
    expect(checkBudgetAlert(8000, 10000)).toBe('warning');
    expect(checkBudgetAlert(9999, 10000)).toBe('warning');
    expect(checkBudgetAlert(10000, 10000)).toBe('exceeded');
    expect(checkBudgetAlert(12000, 10000)).toBe('exceeded');
  });

  it('computes expense vs savings ratio accurately', () => {
    expect(expenseVsSavingsRatio(3000, 1000)).toBeCloseTo(0.25);
    expect(expenseVsSavingsRatio(0, 0)).toBe(0);
  });
});

describe('XP & Levels', () => {
  it('matches 100 + 50 × (level − 1)', () => {
    expect(xpForNextLevel(1)).toBe(100);
    expect(xpForNextLevel(2)).toBe(150);
    expect(xpForNextLevel(3)).toBe(200);
    expect(levelFromXp(250)).toEqual({
      level: 3,
      xpInLevel: 0,
      xpNeeded: 200,
      progressPct: 0,
    });
  });
});

describe('Correlation insights guardrails', () => {
  it('requires at least 14 days of data before generating cards', () => {
    const tooFew = Array.from({ length: 10 }, (_, i) => ({
      date: `2026-12-${String(i + 1).padStart(2, '0')}`,
      tasksCompleted: i % 2 === 0 ? 4 : 1,
      sleepMetGoal: i % 2 === 0,
      waterMetGoal: null,
      highEnergy: null,
      sleepHours: i % 2 === 0 ? 8 : 5,
      nextDayEnergy: i % 2 === 0 ? 4 : 2,
    }));
    expect(buildCorrelationInsights({ days: tooFew })).toEqual([]);
  });
});

describe('Sync merge rules (LWW)', () => {
  const localTask: Task = {
    id: 't1',
    title: 'Local edit',
    notes: '',
    priority: 'medium',
    due_at: null,
    subject_id: null,
    status: 'todo',
    sort_order: 0,
    completed_at: null,
    remind_at: null,
    ...baseMeta,
    updated_at: '2026-12-26T10:00:00.000Z',
  };

  const serverNewer: Task = {
    ...localTask,
    title: 'Server newer',
    updated_at: '2026-12-26T10:05:00.000Z',
  };

  const serverOlder: Task = {
    ...localTask,
    title: 'Server older',
    updated_at: '2026-12-26T09:55:00.000Z',
  };

  it('prefers server row when server updated_at is newer and no pending outbox', () => {
    const res = mergeServerRow({
      table: 'tasks',
      local: localTask,
      server: serverNewer,
      hasPendingOutbox: false,
    });
    expect(res.winner).toBe('server');
    expect(res.row.title).toBe('Server newer');
  });

  it('preserves local row when there is a pending un-pushed outbox mutation', () => {
    const res = mergeServerRow({
      table: 'tasks',
      local: localTask,
      server: serverNewer,
      hasPendingOutbox: true,
    });
    expect(res.winner).toBe('local');
    expect(res.row.title).toBe('Local edit');
  });

  it('keeps local row when local updated_at is newer than server', () => {
    const res = mergeServerRow({
      table: 'tasks',
      local: localTask,
      server: serverOlder,
      hasPendingOutbox: false,
    });
    expect(res.winner).toBe('local');
  });
});

describe('Currency detection and formatting', () => {
  it('detects INR from Asia/Kolkata even when browser locale is en-US', () => {
    expect(getBrowserCurrency('Asia/Kolkata', 'en-US')).toBe('INR');
  });

  it('detects currency from country timezone or locale region and defaults to INR', () => {
    expect(getBrowserCurrency('Europe/London', 'en-US')).toBe('GBP');
    expect(getBrowserCurrency('UTC', 'en-GB')).toBe('GBP');
    expect(getBrowserCurrency('UTC', 'en-AU')).toBe('AUD');
    expect(getBrowserCurrency('UTC', 'en')).toBe('INR');
  });

  it('formats INR with ₹ symbol and Indian grouping', () => {
    const formatted = formatMoney(15000000, 'INR');
    expect(formatted).toContain('₹');
    expect(formatted).toContain('1,50,000');
  });

  it('parses comma-grouped and decimal currency strings accurately', () => {
    expect(parseMajorToMinor('1,000', 'INR')).toBe(100000);
    expect(parseMajorToMinor('1,250.50', 'INR')).toBe(125050);
    expect(parseMajorToMinor('1,00,000', 'INR')).toBe(10000000);
    expect(parseMajorToMinor('₹499.99', 'INR')).toBe(49999);
    expect(parseMajorToMinor('12,50', 'EUR')).toBe(1250);
    expect(parseMajorToMinor('1.250,50', 'EUR')).toBe(125050);
    expect(parseMajorToMinor('1,500', 'JPY')).toBe(1500);
    expect(parseMajorToMinor('0', 'INR')).toBe(0);
    expect(parseMajorToMinor('', 'INR')).toBe(0);
  });
});

describe('YouTube daily vlog URL parsing', () => {
  it('extracts 11-char IDs from watch, youtu.be, shorts, and embed links', () => {
    expect(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=12')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeVideoId('https://youtube.com/shorts/abcDEF12345')).toBe('abcDEF12345');
    expect(extractYouTubeVideoId('https://www.youtube.com/embed/abcDEF12345')).toBe('abcDEF12345');
  });

  it('rejects non-YouTube or malformed URLs', () => {
    expect(extractYouTubeVideoId('https://evil.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(extractYouTubeVideoId('javascript:alert(1)')).toBeNull();
    expect(extractYouTubeVideoId('https://youtu.be/short')).toBeNull();
  });
});

describe('Background alarms (v1.1)', () => {
  it('builds native background alarm specs for daily habits, mood, diary, water, weekly review, and upcoming tasks', () => {
    const now = new Date('2026-12-28T08:00:00.000Z');
    const futureTask: Task = {
      id: 't-future',
      title: 'Pay Wi-Fi bill',
      notes: '',
      priority: 'high',
      due_at: '2026-12-28T12:00:00.000Z',
      subject_id: null,
      status: 'todo',
      sort_order: 0,
      completed_at: null,
      remind_at: null,
      ...baseMeta,
    };
    const alarms = buildBackgroundAlarms({
      now,
      tasks: [futureTask],
      prefs: { habits: true, mood: true, diary: true, water: true, weekly_review: true, tasks: true },
      habitTime: '19:00',
      moodTime: '20:00',
      waterIntervalHours: 4,
      quietStart: '23:00',
      quietEnd: '06:00',
    });
    expect(alarms.some((a) => a.title === 'Habit check-in' && a.repeat === 'daily')).toBe(true);
    expect(alarms.some((a) => a.title === 'Weekly review is ready' && a.repeat === 'weekly')).toBe(true);
    expect(alarms.some((a) => a.body === 'Pay Wi-Fi bill' && a.repeat === 'once')).toBe(true);
    expect(alarms.every((a) => a.triggerAtMs > now.getTime())).toBe(true);
  });
});

describe('Sync data-loss protection & invariants', () => {
  it('never overwrites pending local edits or soft-deletes on transactions and append-only tables', () => {
    const appendOnlyTables = [
      'transactions',
      'water_logs',
      'focus_sessions',
      'mood_logs',
      'xp_events',
    ] as const;

    for (const table of appendOnlyTables) {
      const local: SyncMetadata = {
        ...baseMeta,
        id: `${table}-1`,
        updated_at: '2026-12-31T10:00:00.000Z',
        deleted_at: '2026-12-31T10:00:00.000Z',
      };
      const server: SyncMetadata = {
        ...baseMeta,
        id: `${table}-1`,
        updated_at: '2026-12-31T09:59:00.000Z',
        deleted_at: null,
      };
      const res = mergeServerRow({
        table,
        local,
        server,
        hasPendingOutbox: true,
      });
      expect(res.winner).toBe('local');
      expect(res.row.deleted_at).toBe('2026-12-31T10:00:00.000Z');
    }
  });

  it('preserves pending local income transaction against stale server row and accepts server once synced', () => {
    const localIncome = {
      ...baseMeta,
      id: 'inc-uuid-1',
      type: 'income' as const,
      amount_minor: 5000000,
      category_id: null,
      goal_id: null,
      occurred_on: '2026-12-31',
      note: 'Salary — December',
      recurring_rule_id: null,
      updated_at: '2026-12-31T08:00:00.000Z',
    };
    const serverStale = {
      ...localIncome,
      amount_minor: 4500000,
      updated_at: '2026-12-31T07:00:00.000Z',
    };

    const pendingResult = mergeServerRow({
      table: 'transactions',
      local: localIncome,
      server: serverStale,
      hasPendingOutbox: true,
    });
    expect(pendingResult.winner).toBe('local');
    expect(pendingResult.row.amount_minor).toBe(5000000);

    const syncedResult = mergeServerRow({
      table: 'transactions',
      local: localIncome,
      server: { ...serverStale, amount_minor: 5200000, updated_at: '2026-12-31T09:00:00.000Z' },
      hasPendingOutbox: false,
    });
    expect(syncedResult.winner).toBe('server');
    expect(syncedResult.row.amount_minor).toBe(5200000);
  });

  it('applies explicit synced deletion from server when there is no pending local change', () => {
    const localRow: SyncMetadata = {
      ...baseMeta,
      id: 'tx-del-1',
      deleted_at: null,
      updated_at: '2026-12-31T08:00:00.000Z',
    };
    const serverDeleted: SyncMetadata = {
      ...localRow,
      deleted_at: '2026-12-31T09:00:00.000Z',
      updated_at: '2026-12-31T09:00:00.000Z',
    };
    const res = mergeServerRow({
      table: 'transactions',
      local: localRow,
      server: serverDeleted,
      hasPendingOutbox: false,
    });
    expect(res.winner).toBe('server');
    expect(res.row.deleted_at).toBe('2026-12-31T09:00:00.000Z');
  });
});

describe('Lock-screen widget privacy', () => {
  it('redacts sensitive money and diary details on lock-screen widgets', () => {
    const snap = buildWidgetSnapshot({
      world: 'observatory',
      dateLabel: 'Thu, Dec 31',
      todayStr: '2026-12-31',
      currency: 'INR',
      lifeScore: 84,
      habitsDone: 4,
      habitsTotal: 5,
      streakDays: 12,
      pendingTasks: [{ title: 'Ship v1.2' }],
      focusMinutesToday: 75,
      focusActiveLabel: null,
      waterMl: 1750,
      waterGoalMl: 2500,
      monthSpentMinor: 1500000,
      monthIncomeMinor: 5000000,
      nextEventTitle: 'Team sync',
      birthdays: [],
      diaryHasTodayEntry: true,
      latestMoodScore: 4,
      level: 5,
      xp: 420,
    });
    const safe = redactForLockScreen(snap);
    expect(safe.monthSpentFormatted).toBe('Hidden on lock screen');
    expect(safe.monthIncomeFormatted).toBe('Hidden on lock screen');
    expect(safe.diaryPromptLabel).toBe('Open app to view');
    expect(safe.topTasks).toEqual(['Ship v1.2']);
    expect(safe.habitsDone).toBe(4);
  });
});
