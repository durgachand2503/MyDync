import type { Table } from 'dexie';
import { db } from './index';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  Budget,
  BudgetItem,
  DiaryEntry,
  FocusSession,
  Habit,
  HabitLog,
  HabitLogStatus,
  MoodLog,
  Profile,
  SavingsGoal,
  SleepLog,
  Subject,
  SyncMetadata,
  SyncTableName,
  Task,
  Transaction,
  TransactionCategory,
  WaterLog,
} from '@/types';
import { uuid } from '@/lib/utils';
import { calculateHabitStreak, levelFromXp } from '@/lib/analytics';
import { todayLocal } from '@/lib/dates';

type SyncListener = () => void;
const syncListeners = new Set<SyncListener>();

export function onLocalMutation(listener: SyncListener) {
  syncListeners.add(listener);
  return () => {
    syncListeners.delete(listener);
  };
}

let broadcastChannel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!broadcastChannel) {
    broadcastChannel = new BroadcastChannel('life-tracker-sync');
  }
  return broadcastChannel;
}

export function subscribeCrossTab(onMessage: () => void) {
  const ch = getChannel();
  if (!ch) return () => {};
  const handler = () => onMessage();
  ch.addEventListener('message', handler);
  return () => ch.removeEventListener('message', handler);
}

function notifyMutation() {
  for (const fn of syncListeners) fn();
  try {
    getChannel()?.postMessage({ type: 'mutated', at: Date.now() });
  } catch {
    // ignore
  }
}

function tableRef<T extends SyncMetadata>(name: SyncTableName): Table<T, string> {
  return (db as unknown as Record<SyncTableName, Table<T, string>>)[name];
}

export async function putAndQueue<T extends SyncMetadata>(
  table: SyncTableName,
  row: T,
  operation: 'upsert' | 'delete' = 'upsert',
): Promise<T> {
  const now = new Date().toISOString();
  const stamped: T = { ...row, updated_at: now };

  await db.transaction('rw', [tableRef<T>(table), db.outbox], async () => {
    await tableRef<T>(table).put(stamped);
    await db.outbox.add({
      operation,
      table,
      row_id: stamped.id,
      payload: stamped as unknown as Record<string, unknown>,
      attempt_count: 0,
      created_at: now,
    });
  });

  notifyMutation();
  return stamped;
}

export async function bulkPutAndQueue<T extends SyncMetadata>(
  table: SyncTableName,
  rows: T[],
  operation: 'upsert' | 'delete' = 'upsert',
): Promise<T[]> {
  if (rows.length === 0) return [];
  const now = new Date().toISOString();
  const stamped: T[] = rows.map((row) => ({ ...row, updated_at: now }));

  await db.transaction('rw', [tableRef<T>(table), db.outbox], async () => {
    await tableRef<T>(table).bulkPut(stamped);
    await db.outbox.bulkAdd(
      stamped.map((row) => ({
        operation,
        table,
        row_id: row.id,
        payload: row as unknown as Record<string, unknown>,
        attempt_count: 0,
        created_at: now,
      })),
    );
  });

  notifyMutation();
  return stamped;
}

export async function bulkSoftDeleteAndQueue<T extends SyncMetadata>(
  table: SyncTableName,
  ids: string[],
): Promise<T[]> {
  if (ids.length === 0) return [];
  const existingRows = (await tableRef<T>(table).bulkGet(ids)).filter(Boolean) as T[];
  if (existingRows.length === 0) return [];
  const now = new Date().toISOString();
  const deletedRows: T[] = existingRows.map((row) => ({
    ...row,
    deleted_at: now,
    updated_at: now,
  }));
  return bulkPutAndQueue(table, deletedRows, 'delete');
}

export async function softDeleteAndQueue<T extends SyncMetadata>(
  table: SyncTableName,
  id: string,
): Promise<T | null> {
  const existing = await tableRef<T>(table).get(id);
  if (!existing) return null;
  const now = new Date().toISOString();
  const deleted: T = { ...existing, deleted_at: now, updated_at: now };
  return putAndQueue(table, deleted, 'delete');
}

export async function restoreSoftDeleted<T extends SyncMetadata>(
  table: SyncTableName,
  id: string,
): Promise<T | null> {
  const existing = await tableRef<T>(table).get(id);
  if (!existing) return null;
  const restored: T = { ...existing, deleted_at: null };
  return putAndQueue(table, restored, 'upsert');
}

// ---------------------------------------------------------------------------
// XP & Achievements helpers (Spec Section 11)
// ---------------------------------------------------------------------------

let backgroundQueue: Promise<void> = Promise.resolve();

/**
 * Runs secondary work (XP events, profile level updates, streak recalculation,
 * achievement scans) strictly in the background after the primary Dexie save
 * has already committed and returned to the UI.
 * Jobs execute sequentially so rapid taps never race XP totals or streaks.
 */
function runInBackground(job: () => Promise<void>) {
  backgroundQueue = backgroundQueue
    .then(async () => {
      try {
        await job();
      } catch (err) {
        if (import.meta.env.DEV) {
          console.warn('Background save follow-up failed:', err);
        }
      }
    });
}

/** Awaits any queued background XP/streak/achievement jobs (useful in unit tests). */
export function flushBackgroundJobs(): Promise<void> {
  return backgroundQueue;
}

export async function awardXp(userId: string, source: string, points: number, refId?: string) {
  if (points <= 0) return;
  const now = new Date().toISOString();
  await putAndQueue('xp_events', {
    id: uuid(),
    user_id: userId,
    source,
    ref_id: refId ?? null,
    points,
    occurred_at: now,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  });

  const profile = await db.profiles.get(userId);
  if (profile) {
    const newXp = profile.xp + points;
    const { level } = levelFromXp(newXp);
    const updated: Profile = { ...profile, xp: newXp, level, updated_at: now };
    await db.profiles.put(updated);
    if (isSupabaseConfigured && supabase && !userId.startsWith('local-')) {
      try {
        void supabase.from('profiles').update({ xp: newXp, level }).eq('id', userId);
      } catch {
        // Offline / network errors are handled by pull/reconcile
      }
    }
  }
}

export async function unlockAchievementIfNew(userId: string, key: string): Promise<boolean> {
  const existing = await db.user_achievements
    .where('[user_id+achievement_key]')
    .equals([userId, key])
    .first();
  if (existing && !existing.deleted_at) return false;
  const now = new Date().toISOString();
  await putAndQueue('user_achievements', {
    id: existing?.id ?? uuid(),
    user_id: userId,
    achievement_key: key,
    unlocked_at: now,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  });
  return true;
}

// ---------------------------------------------------------------------------
// Domain helpers
// ---------------------------------------------------------------------------

export async function upsertHabitLog(params: {
  userId: string;
  habit: Habit;
  logDate: string;
  count: number;
  status: HabitLogStatus;
  note?: string;
}): Promise<HabitLog> {
  const { userId, habit, logDate, count, status, note } = params;
  const existing = await db.habit_logs
    .where('[habit_id+log_date]')
    .equals([habit.id, logDate])
    .first();

  const now = new Date().toISOString();
  const row: HabitLog = {
    id: existing?.id ?? uuid(),
    user_id: userId,
    habit_id: habit.id,
    log_date: logDate,
    count,
    status,
    note: note ?? existing?.note ?? '',
    created_at: existing?.created_at ?? now,
    updated_at: now,
    deleted_at: null,
  };

  await putAndQueue('habit_logs', row);

  // Run streak recalculation, XP & achievement badges in the background so tap feels instant.
  const wasDone = existing?.status === 'done';
  runInBackground(async () => {
    const freshHabit = (await db.habits.get(habit.id)) ?? habit;
    const allLogs = await db.habit_logs.where('habit_id').equals(habit.id).toArray();
    const { current, longest } = calculateHabitStreak(freshHabit, allLogs, todayLocal());
    if (current !== freshHabit.current_streak || longest !== freshHabit.longest_streak) {
      await putAndQueue('habits', {
        ...freshHabit,
        current_streak: current,
        longest_streak: Math.max(freshHabit.longest_streak, longest),
      });
    }

    if (status === 'done' && !wasDone) {
      await awardXp(userId, 'habit_done', 10, habit.id);
      if (current >= 7) await unlockAchievementIfNew(userId, 'streak_7');
      if (current >= 30) await unlockAchievementIfNew(userId, 'streak_30');
      if (current >= 100) await unlockAchievementIfNew(userId, 'streak_100');
      if (current >= 365) await unlockAchievementIfNew(userId, 'streak_365');
    }
  });

  return row;
}

export async function createTask(
  userId: string,
  input: Pick<Task, 'title' | 'priority'> & Partial<Task>,
): Promise<Task> {
  const now = new Date().toISOString();
  const count = await db.tasks.where('user_id').equals(userId).count();
  return putAndQueue('tasks', {
    id: input.id ?? uuid(),
    user_id: userId,
    title: input.title.trim(),
    notes: input.notes ?? '',
    priority: input.priority,
    due_at: input.due_at ?? null,
    subject_id: input.subject_id ?? null,
    status: input.status ?? 'todo',
    sort_order: input.sort_order ?? count,
    completed_at: null,
    remind_at: input.remind_at ?? null,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  });
}

export async function toggleTaskComplete(userId: string, task: Task): Promise<Task> {
  const now = new Date().toISOString();
  const completing = task.status !== 'done';
  const updated: Task = {
    ...task,
    status: completing ? 'done' : 'todo',
    completed_at: completing ? now : null,
  };
  await putAndQueue('tasks', updated);
  if (completing && !task.completed_at) {
    const pts = task.priority === 'high' ? 8 : 5;
    runInBackground(() => awardXp(userId, 'task_done', pts, task.id));
  }
  return updated;
}

export async function logFocusSession(
  userId: string,
  input: Omit<FocusSession, keyof SyncMetadata>,
): Promise<FocusSession> {
  const now = new Date().toISOString();
  const row = await putAndQueue('focus_sessions', {
    id: uuid(),
    user_id: userId,
    ...input,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  });
  runInBackground(async () => {
    const mins = Math.min(60, Math.round(input.duration_sec / 60));
    if (mins > 0) await awardXp(userId, 'focus', mins, row.id);

    const totalSec = (await db.focus_sessions.where('user_id').equals(userId).toArray())
      .filter((s) => !s.deleted_at)
      .reduce((a, b) => a + b.duration_sec, 0);
    const totalHours = totalSec / 3600;
    if (totalHours >= 10) await unlockAchievementIfNew(userId, 'study_10');
    if (totalHours >= 50) await unlockAchievementIfNew(userId, 'study_50');
    if (totalHours >= 100) await unlockAchievementIfNew(userId, 'study_100');
    if (totalHours >= 500) await unlockAchievementIfNew(userId, 'study_500');
  });

  return row;
}

export async function logWater(
  userId: string,
  amountMl: number,
  loggedAt?: string,
): Promise<WaterLog> {
  const now = new Date().toISOString();
  return putAndQueue('water_logs', {
    id: uuid(),
    user_id: userId,
    amount_ml: Math.max(1, Math.round(amountMl)),
    logged_at: loggedAt ?? now,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  });
}

export async function logSleep(
  userId: string,
  input: Omit<SleepLog, keyof SyncMetadata>,
): Promise<SleepLog> {
  const now = new Date().toISOString();
  const row = await putAndQueue('sleep_logs', {
    id: uuid(),
    user_id: userId,
    ...input,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  });
  runInBackground(() => awardXp(userId, 'sleep_logged', 5, row.id));
  return row;
}

export async function logMood(
  userId: string,
  input: Omit<MoodLog, keyof SyncMetadata>,
): Promise<MoodLog> {
  const now = new Date().toISOString();
  const row = await putAndQueue('mood_logs', {
    id: uuid(),
    user_id: userId,
    ...input,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  });
  runInBackground(() => awardXp(userId, 'mood_checkin', 3, row.id));
  return row;
}

export async function upsertDiaryEntry(
  userId: string,
  entryDate: string,
  patch: Partial<Pick<DiaryEntry, 'title' | 'body_json' | 'body_text' | 'mood' | 'tags'>>,
): Promise<DiaryEntry> {
  const existing = await db.diary_entries
    .where('[user_id+entry_date]')
    .equals([userId, entryDate])
    .first();

  const now = new Date().toISOString();
  const row: DiaryEntry = {
    id: existing?.id ?? uuid(),
    user_id: userId,
    entry_date: entryDate,
    title: patch.title ?? existing?.title ?? '',
    body_json: patch.body_json ?? existing?.body_json ?? { type: 'doc', content: [] },
    body_text: patch.body_text ?? existing?.body_text ?? '',
    mood: patch.mood !== undefined ? patch.mood : (existing?.mood ?? null),
    tags: patch.tags ?? existing?.tags ?? [],
    created_at: existing?.created_at ?? now,
    updated_at: now,
    deleted_at: null,
  };

  await putAndQueue('diary_entries', row);
  if (!existing && row.body_text.trim().length > 0) {
    runInBackground(async () => {
      await awardXp(userId, 'diary_entry', 8, row.id);
      const total = (await db.diary_entries.where('user_id').equals(userId).toArray()).filter(
        (d) => !d.deleted_at && d.body_text.trim().length > 0,
      ).length;
      if (total >= 30) await unlockAchievementIfNew(userId, 'diary_30');
    });
  }
  return row;
}

export async function addTransaction(
  userId: string,
  input: Omit<Transaction, keyof SyncMetadata> & { id?: string },
): Promise<Transaction> {
  const now = new Date().toISOString();
  const { id, ...rest } = input;
  return putAndQueue('transactions', {
    id: id ?? uuid(),
    user_id: userId,
    ...rest,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  });
}

export async function upsertBudget(userId: string, month: string, totalMinor: number): Promise<Budget> {
  const existing = await db.budgets
    .where('[user_id+month]')
    .equals([userId, month])
    .first();
  const now = new Date().toISOString();
  return putAndQueue('budgets', {
    id: existing?.id ?? uuid(),
    user_id: userId,
    month,
    total_minor: Math.max(0, Math.round(totalMinor)),
    created_at: existing?.created_at ?? now,
    updated_at: now,
    deleted_at: null,
  });
}

export async function upsertBudgetItem(
  userId: string,
  budgetId: string,
  categoryId: string,
  limitMinor: number,
): Promise<BudgetItem> {
  const existing = await db.budget_items
    .where('[budget_id+category_id]')
    .equals([budgetId, categoryId])
    .first();
  const now = new Date().toISOString();
  return putAndQueue('budget_items', {
    id: existing?.id ?? uuid(),
    user_id: userId,
    budget_id: budgetId,
    category_id: categoryId,
    limit_minor: Math.max(0, Math.round(limitMinor)),
    created_at: existing?.created_at ?? now,
    updated_at: now,
    deleted_at: null,
  });
}

export async function addSavingsGoal(
  userId: string,
  input: Omit<SavingsGoal, keyof SyncMetadata>,
): Promise<SavingsGoal> {
  const now = new Date().toISOString();
  return putAndQueue('savings_goals', {
    id: uuid(),
    user_id: userId,
    ...input,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  });
}

export async function addFinanceCategory(
  userId: string,
  input: Omit<TransactionCategory, keyof SyncMetadata>,
): Promise<TransactionCategory> {
  const now = new Date().toISOString();
  return putAndQueue('transaction_categories', {
    id: uuid(),
    user_id: userId,
    ...input,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  });
}

export async function addSubject(userId: string, name: string, color: string): Promise<Subject> {
  const now = new Date().toISOString();
  return putAndQueue('subjects', {
    id: uuid(),
    user_id: userId,
    name: name.trim(),
    color,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  });
}

/**
 * Safely merges duplicate finance categories (same kind + lowercased name) and
 * duplicate subjects (same lowercased name). Re-points existing transactions,
 * budget items, tasks, and focus sessions to the oldest canonical record before
 * soft-deleting duplicates so cleanup syncs across Supabase and all devices.
 */
export async function dedupeCategoriesAndSubjects(
  userId: string,
): Promise<{ removedCategories: number; removedSubjects: number }> {
  let removedCategories = 0;
  let removedSubjects = 0;

  // 1. Dedupe transaction_categories
  const activeCats = (
    await db.transaction_categories.where('user_id').equals(userId).toArray()
  )
    .filter((c) => !c.deleted_at)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  const catGroups = new Map<string, TransactionCategory[]>();
  for (const cat of activeCats) {
    const key = `${cat.kind}::${cat.name.trim().toLowerCase()}`;
    const list = catGroups.get(key) ?? [];
    list.push(cat);
    catGroups.set(key, list);
  }

  const catRemap = new Map<string, string>();
  for (const group of catGroups.values()) {
    if (group.length <= 1) continue;
    const keeper = group[0];
    for (let i = 1; i < group.length; i++) {
      catRemap.set(group[i].id, keeper.id);
    }
  }

  if (catRemap.size > 0) {
    const txRows = await db.transactions.where('user_id').equals(userId).toArray();
    const txUpdates: Transaction[] = [];
    for (const tx of txRows) {
      if (!tx.deleted_at && tx.category_id && catRemap.has(tx.category_id)) {
        txUpdates.push({ ...tx, category_id: catRemap.get(tx.category_id)! });
      }
    }
    if (txUpdates.length > 0) await bulkPutAndQueue('transactions', txUpdates);

    const biRows = await db.budget_items.where('user_id').equals(userId).toArray();
    const biUpdates: BudgetItem[] = [];
    const biDeletes: string[] = [];
    for (const bi of biRows) {
      if (!bi.deleted_at && catRemap.has(bi.category_id)) {
        const targetCatId = catRemap.get(bi.category_id)!;
        const alreadyExists = biRows.some(
          (other) =>
            !other.deleted_at &&
            other.budget_id === bi.budget_id &&
            other.category_id === targetCatId &&
            other.id !== bi.id,
        );
        if (alreadyExists) {
          biDeletes.push(bi.id);
        } else {
          biUpdates.push({ ...bi, category_id: targetCatId });
        }
      }
    }
    if (biUpdates.length > 0) await bulkPutAndQueue('budget_items', biUpdates);
    if (biDeletes.length > 0) await bulkSoftDeleteAndQueue('budget_items', biDeletes);

    const dupCatIds = Array.from(catRemap.keys());
    await bulkSoftDeleteAndQueue('transaction_categories', dupCatIds);
    removedCategories = dupCatIds.length;
  }

  // 2. Dedupe subjects
  const activeSubs = (await db.subjects.where('user_id').equals(userId).toArray())
    .filter((s) => !s.deleted_at)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  const subGroups = new Map<string, Subject[]>();
  for (const sub of activeSubs) {
    const key = sub.name.trim().toLowerCase();
    const list = subGroups.get(key) ?? [];
    list.push(sub);
    subGroups.set(key, list);
  }

  const subRemap = new Map<string, string>();
  for (const group of subGroups.values()) {
    if (group.length <= 1) continue;
    const keeper = group[0];
    for (let i = 1; i < group.length; i++) {
      subRemap.set(group[i].id, keeper.id);
    }
  }

  if (subRemap.size > 0) {
    const taskRows = await db.tasks.where('user_id').equals(userId).toArray();
    const taskUpdates: Task[] = [];
    for (const t of taskRows) {
      if (!t.deleted_at && t.subject_id && subRemap.has(t.subject_id)) {
        taskUpdates.push({ ...t, subject_id: subRemap.get(t.subject_id)! });
      }
    }
    if (taskUpdates.length > 0) await bulkPutAndQueue('tasks', taskUpdates);

    const focusRows = await db.focus_sessions.where('user_id').equals(userId).toArray();
    const focusUpdates: FocusSession[] = [];
    for (const f of focusRows) {
      if (!f.deleted_at && f.subject_id && subRemap.has(f.subject_id)) {
        focusUpdates.push({ ...f, subject_id: subRemap.get(f.subject_id)! });
      }
    }
    if (focusUpdates.length > 0) await bulkPutAndQueue('focus_sessions', focusUpdates);

    const dupSubIds = Array.from(subRemap.keys());
    await bulkSoftDeleteAndQueue('subjects', dupSubIds);
    removedSubjects = dupSubIds.length;
  }

  return { removedCategories, removedSubjects };
}
