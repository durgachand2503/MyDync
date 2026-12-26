import type { Table } from 'dexie';
import { db } from '@/db';
import { onLocalMutation, subscribeCrossTab } from '@/db/actions';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useUIStore } from '@/store';
import type { OutboxEntry, SyncMetadata, SyncTableName } from '@/types';

/** Ordered list of user-synced tables (parent tables before children for FK integrity) */
const SYNC_TABLES: SyncTableName[] = [
  'user_settings',
  'subjects',
  'habits',
  'habit_logs',
  'tasks',
  'focus_sessions',
  'transaction_categories',
  'savings_goals',
  'transactions',
  'budgets',
  'budget_items',
  'water_logs',
  'sleep_logs',
  'mood_logs',
  'diary_entries',
  'user_achievements',
  'xp_events',
  'calendar_feeds',
];

/** Natural unique key upsert targets so offline creations from two devices don't collide */
const NATURAL_CONFLICT_KEYS: Partial<Record<SyncTableName, string>> = {
  user_settings: 'user_id',
  habit_logs: 'habit_id,log_date',
  diary_entries: 'user_id,entry_date',
  budgets: 'user_id,month',
  budget_items: 'budget_id,category_id',
  user_achievements: 'user_id,achievement_key',
};

const APPEND_ONLY_TABLES = new Set<SyncTableName>([
  'water_logs',
  'focus_sessions',
  'transactions',
  'mood_logs',
  'xp_events',
]);

/**
 * Pure LWW merge rule exported for Vitest unit tests (Spec Section 8 & 15).
 * Returns the winning row between local and server versions.
 */
export function mergeServerRow<T extends SyncMetadata>(params: {
  table: SyncTableName;
  local: T | undefined;
  server: T;
  hasPendingOutbox: boolean;
}): { winner: 'local' | 'server'; row: T } {
  const { table, local, server, hasPendingOutbox } = params;
  if (!local) return { winner: 'server', row: server };

  // Append-only logs cannot conflict; if server already has it, keep server canonical version.
  if (APPEND_ONLY_TABLES.has(table)) {
    return { winner: 'server', row: server };
  }

  // Never overwrite an un-pushed local mutation during pull.
  if (hasPendingOutbox) {
    return { winner: 'local', row: local };
  }

  const localTs = new Date(local.updated_at).getTime();
  const serverTs = new Date(server.updated_at).getTime();
  if (serverTs >= localTs) {
    return { winner: 'server', row: server };
  }
  return { winner: 'local', row: local };
}

function getTable(name: SyncTableName): Table<SyncMetadata, string> {
  return (db as unknown as Record<SyncTableName, Table<SyncMetadata, string>>)[name];
}

let isRunning = false;
let debounceTimer: number | null = null;
let retryAttempt = 0;

export async function runSyncNow(userId: string | null): Promise<void> {
  const ui = useUIStore.getState();

  if (!navigator.onLine) {
    ui.setSyncStatus('offline');
    return;
  }

  if (!isSupabaseConfigured || !supabase || !userId || userId.startsWith('local-')) {
    ui.setSyncStatus('idle');
    return;
  }

  if (isRunning) return;
  isRunning = true;
  ui.setSyncStatus('syncing');

  try {
    await pushOutbox();
    await pullChanges(userId);
    await purgeOldSoftDeletes();
    retryAttempt = 0;
    ui.setSyncStatus('idle');
    ui.setLastSyncedAt(new Date().toISOString());
  } catch (err) {
    console.warn('Sync error:', err);
    ui.setSyncStatus('error');
    retryAttempt = Math.min(retryAttempt + 1, 5);
    const delayMs = Math.min(30000, 1500 * 2 ** retryAttempt);
    window.setTimeout(() => {
      void runSyncNow(userId);
    }, delayMs);
  } finally {
    isRunning = false;
  }
}

async function pushOutbox(): Promise<void> {
  if (!supabase) return;
  const entries = await db.outbox.orderBy('id').toArray();
  for (const entry of entries) {
    await pushSingleEntry(entry);
  }
}

async function pushSingleEntry(entry: OutboxEntry): Promise<void> {
  if (!supabase || entry.id === undefined) return;
  const conflictTarget = NATURAL_CONFLICT_KEYS[entry.table] ?? 'id';
  const { error } = await supabase
    .from(entry.table)
    .upsert(entry.payload, { onConflict: conflictTarget });

  if (error) {
    await db.outbox.update(entry.id, {
      attempt_count: entry.attempt_count + 1,
      last_error: error.message,
    });
    throw new Error(`Push failed on ${entry.table}: ${error.message}`);
  }
  await db.outbox.delete(entry.id);
}

async function pullChanges(userId: string): Promise<void> {
  if (!supabase) return;
  const pendingOutbox = await db.outbox.toArray();
  const pendingIds = new Set(pendingOutbox.map((e) => `${e.table}:${e.row_id}`));

  // Pull profile separately (keyed on id)
  const profileCursorKey = 'pull:profiles';
  const profileLast = (await db.sync_meta.get(profileCursorKey))?.value;
  let profileQuery = supabase.from('profiles').select('*').eq('id', userId);
  if (profileLast) profileQuery = profileQuery.gte('updated_at', profileLast);
  const { data: profiles } = await profileQuery;
  if (profiles && profiles.length > 0) {
    await db.profiles.put(profiles[0]);
    await db.sync_meta.put({ key: profileCursorKey, value: profiles[0].updated_at });
  }

  for (const table of SYNC_TABLES) {
    const cursorKey = `pull:${table}`;
    const lastPull = (await db.sync_meta.get(cursorKey))?.value;
    // Use >= with idempotent merge so rows sharing the exact same timestamp are never skipped.
    let query = supabase
      .from(table)
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: true });
    if (lastPull) query = query.gte('updated_at', lastPull);

    const { data, error } = await query;
    if (error) {
      throw new Error(`Pull failed on ${table}: ${error.message}`);
    }
    if (!data || data.length === 0) continue;

    const tbl = getTable(table);
    let maxUpdated = lastPull ?? '';

    await db.transaction('rw', tbl, async () => {
      for (const serverRow of data as SyncMetadata[]) {
        const localRow = await tbl.get(serverRow.id);
        const { winner, row } = mergeServerRow({
          table,
          local: localRow,
          server: serverRow,
          hasPendingOutbox: pendingIds.has(`${table}:${serverRow.id}`),
        });
        if (winner === 'server') {
          await tbl.put(row);
        }
        if (!maxUpdated || serverRow.updated_at > maxUpdated) {
          maxUpdated = serverRow.updated_at;
        }
      }
    });

    if (maxUpdated) {
      await db.sync_meta.put({ key: cursorKey, value: maxUpdated });
    }
  }
}

/** Purge locally cached soft-deleted rows older than 30 days (Spec Section 8) */
async function purgeOldSoftDeletes(): Promise<void> {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  for (const table of SYNC_TABLES) {
    const tbl = getTable(table);
    const stale = await tbl
      .filter((r) => Boolean(r.deleted_at && r.deleted_at < cutoff))
      .primaryKeys();
    if (stale.length > 0) {
      await tbl.bulkDelete(stale);
    }
  }
}

export function startSyncLifecycle(getUserId: () => string | null): () => void {
  const scheduleSync = (delay = 600) => {
    if (debounceTimer) window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      void runSyncNow(getUserId());
    }, delay);
  };

  const handleOnline = () => {
    useUIStore.getState().setSyncStatus('idle');
    void runSyncNow(getUserId());
  };
  const handleOffline = () => {
    useUIStore.getState().setSyncStatus('offline');
  };
  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      void runSyncNow(getUserId());
    }
  };

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  document.addEventListener('visibilitychange', handleVisibility);

  const unsubLocal = onLocalMutation(() => scheduleSync(800));
  const unsubTab = subscribeCrossTab(() => scheduleSync(400));

  // Initial sync kick
  scheduleSync(200);

  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
    document.removeEventListener('visibilitychange', handleVisibility);
    unsubLocal();
    unsubTab();
    if (debounceTimer) window.clearTimeout(debounceTimer);
  };
}
