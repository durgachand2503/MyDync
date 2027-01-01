import Dexie, { type Table } from 'dexie';
import type {
  Achievement,
  Budget,
  BudgetItem,
  CalendarFeed,
  DiaryEntry,
  FocusSession,
  Habit,
  HabitLog,
  MoodLog,
  OutboxEntry,
  Profile,
  SavingsGoal,
  SleepLog,
  Subject,
  SyncMeta,
  Task,
  Transaction,
  TransactionCategory,
  UserAchievement,
  UserSettings,
  WaterLog,
  XpEvent,
} from '@/types';

export class LifeTrackerDB extends Dexie {
  profiles!: Table<Profile, string>;
  user_settings!: Table<UserSettings, string>;
  habits!: Table<Habit, string>;
  habit_logs!: Table<HabitLog, string>;
  subjects!: Table<Subject, string>;
  tasks!: Table<Task, string>;
  focus_sessions!: Table<FocusSession, string>;
  transaction_categories!: Table<TransactionCategory, string>;
  savings_goals!: Table<SavingsGoal, string>;
  transactions!: Table<Transaction, string>;
  budgets!: Table<Budget, string>;
  budget_items!: Table<BudgetItem, string>;
  water_logs!: Table<WaterLog, string>;
  sleep_logs!: Table<SleepLog, string>;
  mood_logs!: Table<MoodLog, string>;
  diary_entries!: Table<DiaryEntry, string>;
  achievements!: Table<Achievement, string>;
  user_achievements!: Table<UserAchievement, string>;
  xp_events!: Table<XpEvent, string>;
  calendar_feeds!: Table<CalendarFeed, string>;
  outbox!: Table<OutboxEntry, number>;
  sync_meta!: Table<SyncMeta, string>;

  constructor() {
    super('life-tracker-db');
    this.version(1).stores({
      profiles: 'id, updated_at',
      user_settings: 'id, user_id, updated_at',
      habits: 'id, user_id, routine, sort_order, updated_at, deleted_at',
      habit_logs: 'id, user_id, habit_id, log_date, [habit_id+log_date], updated_at, deleted_at',
      subjects: 'id, user_id, updated_at, deleted_at',
      tasks: 'id, user_id, status, priority, due_at, subject_id, sort_order, updated_at, deleted_at',
      focus_sessions: 'id, user_id, subject_id, task_id, habit_id, started_at, updated_at, deleted_at',
      transaction_categories: 'id, user_id, kind, updated_at, deleted_at',
      savings_goals: 'id, user_id, updated_at, deleted_at',
      transactions: 'id, user_id, type, category_id, goal_id, occurred_on, updated_at, deleted_at',
      budgets: 'id, user_id, month, [user_id+month], updated_at, deleted_at',
      budget_items: 'id, user_id, budget_id, category_id, [budget_id+category_id], updated_at, deleted_at',
      water_logs: 'id, user_id, logged_at, updated_at, deleted_at',
      sleep_logs: 'id, user_id, sleep_date, updated_at, deleted_at',
      mood_logs: 'id, user_id, logged_at, updated_at, deleted_at',
      diary_entries: 'id, user_id, entry_date, [user_id+entry_date], updated_at, deleted_at',
      achievements: 'key, category',
      user_achievements: 'id, user_id, achievement_key, [user_id+achievement_key], updated_at',
      xp_events: 'id, user_id, source, occurred_at, updated_at',
      calendar_feeds: 'id, user_id, token_hash, updated_at',
      outbox: '++id, table, row_id, created_at',
      sync_meta: 'key',
    });

    // v2: Additive compound indexes to eliminate full per-user table scans (zero data loss)
    this.version(2).stores({
      profiles: 'id, updated_at',
      user_settings: 'id, user_id, updated_at',
      habits: 'id, user_id, routine, sort_order, [user_id+routine], updated_at, deleted_at',
      habit_logs: 'id, user_id, habit_id, log_date, [habit_id+log_date], [user_id+log_date], updated_at, deleted_at',
      subjects: 'id, user_id, updated_at, deleted_at',
      tasks: 'id, user_id, status, priority, due_at, subject_id, sort_order, [user_id+status], [user_id+due_at], updated_at, deleted_at',
      focus_sessions: 'id, user_id, subject_id, task_id, habit_id, started_at, [user_id+started_at], updated_at, deleted_at',
      transaction_categories: 'id, user_id, kind, updated_at, deleted_at',
      savings_goals: 'id, user_id, updated_at, deleted_at',
      transactions: 'id, user_id, type, category_id, goal_id, occurred_on, [user_id+occurred_on], [user_id+type], updated_at, deleted_at',
      budgets: 'id, user_id, month, [user_id+month], updated_at, deleted_at',
      budget_items: 'id, user_id, budget_id, category_id, [budget_id+category_id], updated_at, deleted_at',
      water_logs: 'id, user_id, logged_at, [user_id+logged_at], updated_at, deleted_at',
      sleep_logs: 'id, user_id, sleep_date, [user_id+sleep_date], updated_at, deleted_at',
      mood_logs: 'id, user_id, logged_at, [user_id+logged_at], updated_at, deleted_at',
      diary_entries: 'id, user_id, entry_date, [user_id+entry_date], updated_at, deleted_at',
      achievements: 'key, category',
      user_achievements: 'id, user_id, achievement_key, [user_id+achievement_key], updated_at',
      xp_events: 'id, user_id, source, occurred_at, updated_at',
      calendar_feeds: 'id, user_id, token_hash, updated_at',
      outbox: '++id, table, row_id, [table+row_id], created_at',
      sync_meta: 'key',
    });
  }
}

export const db = new LifeTrackerDB();

/**
 * Wipes all local IndexedDB tables and browser caches on sign-out so one user's
 * data is never visible to the next (Spec Section 3.2 & Section 8).
 */
export async function wipeLocalDatabase() {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });
  try {
    localStorage.removeItem('lt-focus-timer');
    localStorage.removeItem('lt-local-user-id');
    localStorage.removeItem('lt-local-pin-hash');
  } catch {
    // ignore
  }
  if (typeof caches !== 'undefined') {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
  }
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      return await navigator.storage.persist();
    }
  } catch {
    // ignore
  }
  return false;
}
