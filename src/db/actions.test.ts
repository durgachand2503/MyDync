import { beforeEach, describe, expect, it, vi } from 'vitest';

const tables = new Map<string, Map<string, Record<string, unknown>>>();
let outboxRows: Array<Record<string, unknown>> = [];

function getStore(name: string) {
  let store = tables.get(name);
  if (!store) {
    store = new Map();
    tables.set(name, store);
  }
  return store;
}

function makeTable(name: string) {
  return {
    get: vi.fn(async (id: string) => getStore(name).get(id)),
    put: vi.fn(async (row: Record<string, unknown>) => {
      getStore(name).set(String(row.id), row);
      return row.id;
    }),
    where: vi.fn((field: string) => ({
      equals: (val: unknown) => ({
        first: async () => {
          for (const row of getStore(name).values()) {
            if (Array.isArray(val) && field.startsWith('[')) {
              const cols = field.slice(1, -1).split('+');
              if (cols.every((c, i) => row[c] === val[i])) return row;
            } else if (row[field] === val) {
              return row;
            }
          }
          return undefined;
        },
        toArray: async () => {
          const out: Array<Record<string, unknown>> = [];
          for (const row of getStore(name).values()) {
            if (row[field] === val) out.push(row);
          }
          return out;
        },
        count: async () => {
          let n = 0;
          for (const row of getStore(name).values()) {
            if (row[field] === val) n += 1;
          }
          return n;
        },
      }),
    })),
  };
}

vi.mock('@/db', () => {
  const names = [
    'profiles',
    'habits',
    'habit_logs',
    'tasks',
    'focus_sessions',
    'transactions',
    'water_logs',
    'sleep_logs',
    'mood_logs',
    'diary_entries',
    'user_achievements',
    'xp_events',
  ];
  const mockDb: Record<string, unknown> = {
    outbox: {
      add: vi.fn(async (entry: Record<string, unknown>) => {
        outboxRows.push(entry);
        return outboxRows.length;
      }),
    },
    transaction: vi.fn(async (_mode: string, _tables: unknown, fn: () => Promise<unknown>) => fn()),
  };
  for (const n of names) mockDb[n] = makeTable(n);
  return { db: mockDb };
});

vi.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

import {
  addTransaction,
  createTask,
  flushBackgroundJobs,
  logMood,
  logSleep,
  logWater,
  toggleTaskComplete,
  upsertDiaryEntry,
  upsertHabitLog,
} from './actions';
import type { Habit, Task } from '@/types';

const nowIso = '2027-01-01T10:00:00.000Z';

describe('Phase 2: Fast non-blocking saves', () => {
  beforeEach(() => {
    tables.clear();
    outboxRows = [];
    getStore('profiles').set('u1', {
      id: 'u1',
      display_name: 'Test',
      xp: 0,
      level: 1,
      updated_at: nowIso,
    });
  });

  it('commits logWater immediately with an outbox entry', async () => {
    const row = await logWater('u1', 250);
    expect(getStore('water_logs').has(row.id)).toBe(true);
    expect(outboxRows.some((e) => e.table === 'water_logs' && e.row_id === row.id)).toBe(true);
  });

  it('returns logMood and logSleep before background XP runs, then updates XP on flush', async () => {
    const mood = await logMood('u1', {
      logged_at: nowIso,
      mood: 4,
      energy: 4,
      tags: [],
      note: '',
    });
    const sleep = await logSleep('u1', {
      sleep_date: '2027-01-01',
      bedtime_at: '2026-12-31T23:00:00.000Z',
      wake_at: '2027-01-01T07:00:00.000Z',
      duration_min: 480,
      quality: 4,
      note: '',
    });

    // Primary records are already committed immediately
    expect(getStore('mood_logs').has(mood.id)).toBe(true);
    expect(getStore('sleep_logs').has(sleep.id)).toBe(true);

    // XP hasn't blocked the caller yet; after flushing, both awards are recorded
    await flushBackgroundJobs();
    expect(getStore('xp_events').size).toBe(2);
    expect(getStore('profiles').get('u1')?.xp).toBe(8); // 3 mood + 5 sleep
  });

  it('returns toggleTaskComplete and upsertHabitLog immediately, updating streaks & XP in background', async () => {
    const task: Task = {
      id: 't1',
      user_id: 'u1',
      title: 'Ship Phase 2',
      notes: '',
      priority: 'high',
      due_at: null,
      subject_id: null,
      status: 'todo',
      sort_order: 0,
      completed_at: null,
      remind_at: null,
      created_at: nowIso,
      updated_at: nowIso,
      deleted_at: null,
    };
    const doneTask = await toggleTaskComplete('u1', task);
    expect(doneTask.status).toBe('done');
    expect(getStore('tasks').get('t1')?.status).toBe('done');

    const habit: Habit = {
      id: 'h1',
      user_id: 'u1',
      name: 'Read',
      type: 'build',
      icon: 'check-circle',
      color: '#10B981',
      routine: 'morning',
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
      start_date: '2027-01-01',
      archived_at: null,
      current_streak: 0,
      longest_streak: 0,
      created_at: nowIso,
      updated_at: nowIso,
      deleted_at: null,
    };
    getStore('habits').set('h1', habit as unknown as Record<string, unknown>);

    const hLog = await upsertHabitLog({
      userId: 'u1',
      habit,
      logDate: '2027-01-01',
      count: 1,
      status: 'done',
    });
    expect(getStore('habit_logs').has(hLog.id)).toBe(true);

    await flushBackgroundJobs();
    expect(getStore('profiles').get('u1')?.xp).toBe(18); // 8 high task + 10 habit
    expect(getStore('xp_events').size).toBe(2);
  });

  it('returns upsertDiaryEntry immediately and awards XP in the background', async () => {
    const entry = await upsertDiaryEntry('u1', '2027-01-01', {
      title: 'Fast day',
      body_text: 'Zero wait on saves.',
    });
    expect(getStore('diary_entries').has(entry.id)).toBe(true);
    await flushBackgroundJobs();
    expect(getStore('profiles').get('u1')?.xp).toBe(8);
  });

  it('preserves caller-supplied stable IDs on retries so transactions and tasks do not duplicate', async () => {
    const tx1 = await addTransaction('u1', {
      id: 'stable-tx-1',
      type: 'income',
      amount_minor: 500000,
      category_id: null,
      goal_id: null,
      occurred_on: '2027-01-01',
      note: 'Salary',
      recurring_rule_id: null,
    });
    const tx2 = await addTransaction('u1', {
      id: 'stable-tx-1',
      type: 'income',
      amount_minor: 500000,
      category_id: null,
      goal_id: null,
      occurred_on: '2027-01-01',
      note: 'Salary',
      recurring_rule_id: null,
    });
    expect(tx1.id).toBe('stable-tx-1');
    expect(tx2.id).toBe('stable-tx-1');
    expect(getStore('transactions').size).toBe(1);

    const t1 = await createTask('u1', { id: 'stable-task-1', title: 'Test', priority: 'low' });
    const t2 = await createTask('u1', { id: 'stable-task-1', title: 'Test', priority: 'low' });
    expect(t1.id).toBe('stable-task-1');
    expect(t2.id).toBe('stable-task-1');
    expect(getStore('tasks').size).toBe(1);
  });
});
