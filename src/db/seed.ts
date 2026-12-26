import type { Achievement, HabitRoutine, HabitType } from '@/types';
import { db } from './index';
import { uuid } from '@/lib/utils';

export const STATIC_ACHIEVEMENTS: Achievement[] = [
  { key: 'first_habit', title: 'First Step', description: 'Created your first habit.', threshold: 1, category: 'habits' },
  { key: 'perfect_week', title: 'Perfect Week', description: 'Hit your consistency target for 7 consecutive days.', threshold: 7, category: 'habits' },
  { key: 'streak_7', title: '7-Day Streak', description: 'Kept a habit going for 7 scheduled days in a row.', threshold: 7, category: 'streak' },
  { key: 'streak_30', title: '30-Day Streak', description: 'Kept a habit going for 30 scheduled days in a row.', threshold: 30, category: 'streak' },
  { key: 'streak_100', title: '100-Day Streak', description: 'Kept a habit going for 100 scheduled days in a row.', threshold: 100, category: 'streak' },
  { key: 'streak_365', title: '365-Day Streak', description: 'Kept a habit going for a full year.', threshold: 365, category: 'streak' },
  { key: 'study_10', title: '10 Focus Hours', description: 'Logged 10 hours of focused study.', threshold: 10, category: 'study' },
  { key: 'study_50', title: '50 Focus Hours', description: 'Logged 50 hours of focused study.', threshold: 50, category: 'study' },
  { key: 'study_100', title: '100 Focus Hours', description: 'Logged 100 hours of focused study.', threshold: 100, category: 'study' },
  { key: 'study_500', title: '500 Focus Hours', description: 'Logged 500 hours of focused study.', threshold: 500, category: 'study' },
  { key: 'water_7', title: 'Hydration Week', description: 'Met your daily water goal 7 days in a row.', threshold: 7, category: 'wellness' },
  { key: 'budget_kept', title: 'Budget Keeper', description: 'Stayed within your monthly budget.', threshold: 1, category: 'finance' },
  { key: 'savings_goal', title: 'Goal Reached', description: 'Reached a savings goal target.', threshold: 1, category: 'finance' },
  { key: 'diary_30', title: 'Dedicated Writer', description: 'Wrote 30 diary entries.', threshold: 30, category: 'diary' },
];

export const DEFAULT_HABIT_TEMPLATES: Array<{
  name: string;
  type: HabitType;
  routine: HabitRoutine;
  target_count: number;
  unit: string;
  color: string;
  icon: string;
}> = [
  { name: 'Morning sunlight', type: 'build', routine: 'morning', target_count: 1, unit: '', color: '#2FB67C', icon: 'sun' },
  { name: 'Read pages', type: 'build', routine: 'evening', target_count: 20, unit: 'pages', color: '#5B5BD6', icon: 'book-open' },
  { name: 'Move your body', type: 'build', routine: 'afternoon', target_count: 1, unit: '', color: '#3AA7E8', icon: 'dumbbell' },
  { name: 'Meditate', type: 'build', routine: 'morning', target_count: 1, unit: '', color: '#2FB67C', icon: 'wind' },
  { name: 'No late-night scrolling', type: 'quit', routine: 'evening', target_count: 1, unit: '', color: '#E5648B', icon: 'moon' },
  { name: 'Journal reflection', type: 'build', routine: 'evening', target_count: 1, unit: '', color: '#E5648B', icon: 'pen-line' },
];

export const DEFAULT_FINANCE_CATEGORIES = [
  { name: 'Food', icon: 'utensils', color: '#F2A33A', kind: 'expense' as const },
  { name: 'Commute', icon: 'bus', color: '#3AA7E8', kind: 'expense' as const },
  { name: 'Bills', icon: 'receipt', color: '#E5484D', kind: 'expense' as const },
  { name: 'Personal', icon: 'shopping-bag', color: '#E5648B', kind: 'expense' as const },
  { name: 'Savings', icon: 'piggy-bank', color: '#2FB67C', kind: 'savings' as const },
];

export const DEFAULT_SUBJECTS = [
  { name: 'Deep Work', color: '#5B5BD6' },
  { name: 'Learning', color: '#2FB67C' },
  { name: 'Health', color: '#3AA7E8' },
];

export async function ensureBaseCatalog() {
  const count = await db.achievements.count();
  if (count === 0) {
    await db.achievements.bulkPut(STATIC_ACHIEVEMENTS);
  }
}

/**
 * Seeds default finance categories, subjects, and settings when missing locally.
 * When `queueForSync` is true (Supabase accounts), every created row is also
 * enqueued into `outbox` so foreign keys exist in Postgres before transactions,
 * tasks, or focus sessions are pushed.
 */
export async function ensureUserDefaults(userId: string, queueForSync = false) {
  await ensureBaseCatalog();
  const now = new Date().toISOString();

  const existingCats = await db.transaction_categories
    .where('user_id')
    .equals(userId)
    .count();
  if (existingCats === 0) {
    const rows = DEFAULT_FINANCE_CATEGORIES.map((c) => ({
      id: uuid(),
      user_id: userId,
      name: c.name,
      icon: c.icon,
      color: c.color,
      kind: c.kind,
      is_default: true,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    }));
    await db.transaction_categories.bulkPut(rows);
    if (queueForSync) {
      await db.outbox.bulkAdd(
        rows.map((r) => ({
          operation: 'upsert' as const,
          table: 'transaction_categories' as const,
          row_id: r.id,
          payload: r as unknown as Record<string, unknown>,
          attempt_count: 0,
          created_at: now,
        })),
      );
    }
  }

  const existingSubjects = await db.subjects
    .where('user_id')
    .equals(userId)
    .count();
  if (existingSubjects === 0) {
    const rows = DEFAULT_SUBJECTS.map((s) => ({
      id: uuid(),
      user_id: userId,
      name: s.name,
      color: s.color,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    }));
    await db.subjects.bulkPut(rows);
    if (queueForSync) {
      await db.outbox.bulkAdd(
        rows.map((r) => ({
          operation: 'upsert' as const,
          table: 'subjects' as const,
          row_id: r.id,
          payload: r as unknown as Record<string, unknown>,
          attempt_count: 0,
          created_at: now,
        })),
      );
    }
  }

  const existingSettings = await db.user_settings
    .where('user_id')
    .equals(userId)
    .first();
  if (!existingSettings) {
    const row = {
      id: uuid(),
      user_id: userId,
      water_goal_ml: 2000,
      sleep_goal_min: 480,
      study_goal_min: 120,
      consistency_threshold: 80,
      freeze_balance: 1,
      quiet_hours_start: '22:30',
      quiet_hours_end: '07:00',
      notification_prefs: {
        habits: true,
        water: true,
        tasks: true,
        focus: true,
        mood: true,
        budget: true,
        weekly_review: true,
      },
      pin_lock_enabled: false,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    };
    await db.user_settings.put(row);
    if (queueForSync) {
      await db.outbox.add({
        operation: 'upsert',
        table: 'user_settings',
        row_id: row.id,
        payload: row as unknown as Record<string, unknown>,
        attempt_count: 0,
        created_at: now,
      });
    }
  }
}
