import type { Table } from 'dexie';
import { db } from '@/db';
import { onLocalMutation, subscribeCrossTab } from '@/db/actions';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useUIStore } from '@/app/store';
import type { OutboxEntry, SyncMetadata, SyncTableName } from '@/types';

/** Ordered list of user-synced tables (parent tables before children for FK integrity) */
export const SYNC_TABLES: SyncTableName[] = [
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

const TABLE_ORDER = new Map<SyncTableName, number>(
  SYNC_TABLES.map((name, idx) => [name, idx]),
);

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

/** Explicit conflict-resolution policy for two-device edits. */
export const SYNC_CONFLICT_RULES = {
  pendingLocalMutation: 'local_wins',
  naturalKeyTables: 'upsert_by_natural_key_then_server_canonical',
  appendOnlyTables: 'server_canonical_when_synced',
  mutableTables: 'server_authoritative_lww_updated_at',
  deletions: 'explicit_soft_delete_via_outbox',
} as const;

const PULL_CONCURRENCY = 4;
const SOFT_DELETE_PURGE_INTERVAL_MS = 24 * 60 * 60 * 1000;
const SOFT_DELETE_PURGE_KEY = 'last_soft_delete_purge';
const FOCUS_PULL_COOLDOWN_MS = 10 * 1000;
const POLL_INTERVAL_MS = 60 * 1000;

/** Returns the number of local mutations waiting in the persistent outbox. */
export async function getUnsyncedCount(): Promise<number> {
  return db.outbox.count();
}

/** Pure exponential backoff calculator with bounded jitter (2s..30s). */
export function computeBackoffDelay(attempt: number, randomFactor = Math.random()): number {
  const clamped = Math.max(1, Math.min(attempt, 5));
  const base = Math.min(30000, 2000 * 2 ** (clamped - 1));
  const jitter = 0.85 + Math.max(0, Math.min(1, randomFactor)) * 0.3;
  return Math.round(Math.min(30000, base * jitter));
}

/**
 * Pure LWW merge rule exported for Vitest unit tests (Spec Section 8 & 15).
 * Returns the winning row between local and server versions.
 * CRITICAL INVARIANT: never overwrite or delete an un-pushed local mutation during pull.
 */
export function mergeServerRow<T extends SyncMetadata>(params: {
  table: SyncTableName;
  local: T | undefined;
  server: T;
  hasPendingOutbox: boolean;
}): { winner: 'local' | 'server'; row: T } {
  const { table, local, server, hasPendingOutbox } = params;
  if (!local) return { winner: 'server', row: server };

  // ALWAYS protect un-pushed local mutations across EVERY table (including transactions!).
  if (hasPendingOutbox) {
    return { winner: 'local', row: local };
  }

  // Append-only logs with NO pending local changes keep the canonical server row.
  if (APPEND_ONLY_TABLES.has(table)) {
    return { winner: 'server', row: server };
  }

  const localTs = new Date(local.updated_at).getTime();
  const serverTs = new Date(server.updated_at).getTime();
  if (serverTs >= localTs) {
    return { winner: 'server', row: server };
  }
  return { winner: 'local', row: local };
}

function withTimeout<T>(promise: PromiseLike<T>, ms = 20000, label = 'Sync request'): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`));
    }, ms);
    Promise.resolve(promise).then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function formatPushError(table: SyncTableName, rawMessage: string): string {
  if (table === 'transactions' && /transactions_type_check|violates check constraint/i.test(rawMessage)) {
    return 'Apply migration 20261231000003 on Supabase to sync income entries (saved safely on this device).';
  }
  if (table === 'transactions' && /transactions_category_id_fkey|foreign key constraint/i.test(rawMessage)) {
    return 'Waiting for expense category to sync before uploading this transaction (saved safely on this device).';
  }
  return `${table}: ${rawMessage}`;
}

function getTable(name: SyncTableName): Table<SyncMetadata, string> {
  return (db as unknown as Record<SyncTableName, Table<SyncMetadata, string>>)[name];
}

/** Subtracts a small overlap so concurrent/out-of-order commits are never skipped */
function subtractOverlap(iso: string, overlapMs = 5000): string {
  const ms = new Date(iso).getTime();
  if (!Number.isFinite(ms)) return iso;
  return new Date(Math.max(0, ms - overlapMs)).toISOString();
}

/**
 * Strips fields Postgres should assign authoritatively on upsert:
 * - Always omit `updated_at` so Postgres uses server `now()` on BOTH insert and update
 *   (prevents device clock skew from hiding rows forever!).
 * - For natural-key tables, omit `id` so Postgres keeps its existing canonical PK
 *   (prevents FK violations like `budget_items_budget_id_fkey` when two devices create
 *   a budget for the same month offline!).
 */
function prepareUpsertPayload(
  table: SyncTableName,
  raw: Record<string, unknown>,
): Record<string, unknown> {
  const payload = { ...raw };
  delete payload.updated_at;
  if (NATURAL_CONFLICT_KEYS[table]) {
    delete payload.id;
  }
  return payload;
}

/**
 * Removes any stale local duplicate row that shares the same natural key as the
 * canonical server row (e.g., two devices created a habit_log for the same day offline).
 */
async function dedupeLocalNaturalKey(
  table: SyncTableName,
  canonical: SyncMetadata,
  pendingIds?: Set<string>,
): Promise<void> {
  const tbl = getTable(table);
  const r = canonical as unknown as Record<string, unknown>;
  let dupes: string[] = [];

  switch (table) {
    case 'user_settings':
      dupes = await tbl
        .where('user_id')
        .equals(String(r.user_id))
        .filter((x) => x.id !== canonical.id)
        .primaryKeys();
      break;
    case 'habit_logs':
      dupes = await tbl
        .where('[habit_id+log_date]')
        .equals([String(r.habit_id), String(r.log_date)])
        .filter((x) => x.id !== canonical.id)
        .primaryKeys();
      break;
    case 'diary_entries':
      dupes = await tbl
        .where('[user_id+entry_date]')
        .equals([String(r.user_id), String(r.entry_date)])
        .filter((x) => x.id !== canonical.id)
        .primaryKeys();
      break;
    case 'budgets':
      dupes = await tbl
        .where('[user_id+month]')
        .equals([String(r.user_id), String(r.month)])
        .filter((x) => x.id !== canonical.id)
        .primaryKeys();
      break;
    case 'budget_items':
      dupes = await tbl
        .where('[budget_id+category_id]')
        .equals([String(r.budget_id), String(r.category_id)])
        .filter((x) => x.id !== canonical.id)
        .primaryKeys();
      break;
    case 'user_achievements':
      dupes = await tbl
        .where('[user_id+achievement_key]')
        .equals([String(r.user_id), String(r.achievement_key)])
        .filter((x) => x.id !== canonical.id)
        .primaryKeys();
      break;
    default:
      break;
  }

  // Never delete a local row that still has an un-pushed outbox mutation
  const safeDupes = pendingIds
    ? dupes.filter((id) => !pendingIds.has(`${table}:${id}`))
    : dupes;

  if (safeDupes.length > 0) {
    await tbl.bulkDelete(safeDupes);
  }
}

let isRunning = false;
let rerunRequested = false;
let debounceTimer: number | null = null;
let retryTimer: number | null = null;
let retryAttempt = 0;
let lastSuccessfulSyncMs = 0;

function clearRetryTimer() {
  if (retryTimer !== null) {
    window.clearTimeout(retryTimer);
    retryTimer = null;
  }
}

function scheduleRetry(userId: string) {
  clearRetryTimer();
  retryAttempt = Math.min(retryAttempt + 1, 5);
  const delayMs = computeBackoffDelay(retryAttempt);
  retryTimer = window.setTimeout(() => {
    retryTimer = null;
    void runSyncNow(userId);
  }, delayMs);
}

export interface SyncResult {
  ok: boolean;
  pushed: number;
  pulled: number;
  error: string | null;
}

export async function runSyncNow(
  userId: string | null,
  options: { fullRepair?: boolean } = {},
): Promise<SyncResult> {
  const ui = useUIStore.getState();

  if (!navigator.onLine) {
    ui.setSyncStatus('offline');
    return { ok: false, pushed: 0, pulled: 0, error: 'Offline' };
  }

  if (!isSupabaseConfigured || !supabase || !userId || userId.startsWith('local-')) {
    ui.setSyncStatus('idle');
    return { ok: true, pushed: 0, pulled: 0, error: null };
  }

  if (isRunning) {
    rerunRequested = true;
    return { ok: true, pushed: 0, pulled: 0, error: null };
  }

  isRunning = true;
  rerunRequested = false;
  clearRetryTimer();
  ui.setSyncStatus('syncing');

  let pushed = 0;
  let pulled = 0;
  const errors: string[] = [];

  try {
    // 1. One-time (or manual fullRepair) backfill: ensure ALL local rows from earlier
    //    sessions / unqueued defaults exist in Supabase in strict parent -> child order.
    if (options.fullRepair) {
      await reconcileAllLocalRows(userId);
      await clearPullCursors();
    } else {
      const flagKey = `reconciled_v3:${userId}`;
      const done = await db.sync_meta.get(flagKey);
      if (!done) {
        const ok = await reconcileAllLocalRows(userId);
        if (ok) {
          await db.sync_meta.put({ key: flagKey, value: new Date().toISOString() });
        }
      }
    }

    // 2. Push queued outbox entries (parent tables before child tables).
    const pushRes = await pushOutbox();
    pushed = pushRes.pushed;
    errors.push(...pushRes.errors);

    // 3. Always pull changes from Supabase (even if one push failed!)
    const pullRes = await pullChanges(userId);
    pulled = pullRes.pulled;
    errors.push(...pullRes.errors);

    // 4. Purge old soft deletes at most once per 24h (never touches rows still queued in outbox)
    await purgeOldSoftDeletesIfDue();

    const remainingOutbox = await db.outbox.count();
    ui.setPendingOutboxCount(remainingOutbox);

    if (errors.length > 0) {
      ui.setSyncStatus('error');
      ui.setLastSyncError(errors[0]);
      scheduleRetry(userId);
      return { ok: false, pushed, pulled, error: errors[0] };
    }

    retryAttempt = 0;
    lastSuccessfulSyncMs = Date.now();
    ui.setSyncStatus('idle');
    ui.setLastSyncError(null);
    ui.setLastSyncedAt(new Date().toISOString());
    return { ok: true, pushed, pulled, error: null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown sync error';
    if (import.meta.env.DEV) console.warn('Sync error:', msg);
    ui.setSyncStatus('error');
    ui.setLastSyncError(msg);
    scheduleRetry(userId);
    return { ok: false, pushed, pulled, error: msg };
  } finally {
    isRunning = false;
    if (rerunRequested && navigator.onLine) {
      rerunRequested = false;
      window.setTimeout(() => void runSyncNow(userId), 250);
    }
  }
}

async function clearPullCursors(): Promise<void> {
  const keys = ['pull:profiles', ...SYNC_TABLES.map((t) => `pull:${t}`)];
  await db.sync_meta.bulkDelete(keys);
}

/**
 * Reconciles every local row for `userId` with Supabase in parent->child order.
 * Fixes accounts that already had local data written before outbox seeding/fixes.
 */
async function reconcileAllLocalRows(userId: string): Promise<boolean> {
  if (!supabase) return false;
  let allOk = true;
  const pendingOutbox = await db.outbox.toArray();
  const pendingIds = new Set(pendingOutbox.map((e) => `${e.table}:${e.row_id}`));

  for (const table of SYNC_TABLES) {
    const rows = await getTable(table).where('user_id').equals(userId).toArray();
    if (rows.length === 0) continue;

    // Never overwrite pending outbox edits during bulk reconcile
    const safeRows = rows.filter((r) => !pendingIds.has(`${table}:${r.id}`));
    if (safeRows.length === 0) continue;

    const conflictTarget = NATURAL_CONFLICT_KEYS[table] ?? 'id';
    const payloads = safeRows.map((r) =>
      prepareUpsertPayload(table, r as unknown as Record<string, unknown>),
    );

    const { data, error } = await withTimeout(
      supabase.from(table).upsert(payloads, { onConflict: conflictTarget }).select('*'),
      20000,
      `Reconcile ${table}`,
    );

    if (error) {
      // Fall back to row-by-row upsert so one invalid/constrained row never blocks valid rows
      if (import.meta.env.DEV) console.warn(`Reconcile batch warning on ${table}, retrying per row:`, error.message);
      allOk = false;
      for (const row of safeRows) {
        const singlePayload = prepareUpsertPayload(table, row as unknown as Record<string, unknown>);
        const singleRes = await withTimeout(
          supabase.from(table).upsert(singlePayload, { onConflict: conflictTarget }).select('*').single(),
          15000,
          `Reconcile ${table} row`,
        ).catch(() => ({ data: null, error: { message: 'timeout' } }));
        if (!singleRes.error && singleRes.data) {
          const serverRow = singleRes.data as SyncMetadata;
          const tbl = getTable(table);
          await db.transaction('rw', tbl, async () => {
            if (NATURAL_CONFLICT_KEYS[table]) {
              await dedupeLocalNaturalKey(table, serverRow, pendingIds);
            }
            await tbl.put(serverRow);
          });
        }
      }
      continue;
    }

    if (data && data.length > 0) {
      const tbl = getTable(table);
      await db.transaction('rw', tbl, async () => {
        for (const serverRow of data as SyncMetadata[]) {
          if (NATURAL_CONFLICT_KEYS[table]) {
            await dedupeLocalNaturalKey(table, serverRow, pendingIds);
          }
          await tbl.put(serverRow);
        }
      });
    }
  }

  return allOk;
}

async function pushOutbox(): Promise<{ pushed: number; errors: string[] }> {
  if (!supabase) return { pushed: 0, errors: [] };
  const entries = await db.outbox.orderBy('id').toArray();
  // Push parent tables before child tables to satisfy foreign key constraints.
  entries.sort((a, b) => {
    const orderDiff = (TABLE_ORDER.get(a.table) ?? 99) - (TABLE_ORDER.get(b.table) ?? 99);
    if (orderDiff !== 0) return orderDiff;
    return (a.id ?? 0) - (b.id ?? 0);
  });

  // Deduplicate redundant queued updates for the exact same (table, row_id) — keep latest payload!
  const latestByKey = new Map<string, OutboxEntry>();
  const obsoleteIds: number[] = [];
  for (const entry of entries) {
    const key = `${entry.table}:${entry.row_id}`;
    const prev = latestByKey.get(key);
    if (prev && prev.id !== undefined) {
      obsoleteIds.push(prev.id);
    }
    latestByKey.set(key, entry);
  }
  if (obsoleteIds.length > 0) {
    await db.outbox.bulkDelete(obsoleteIds);
  }

  const deduped = Array.from(latestByKey.values()).sort((a, b) => {
    const orderDiff = (TABLE_ORDER.get(a.table) ?? 99) - (TABLE_ORDER.get(b.table) ?? 99);
    if (orderDiff !== 0) return orderDiff;
    return (a.id ?? 0) - (b.id ?? 0);
  });

  // Track pending keys once in memory instead of re-reading db.outbox after every row (fixes N+1 scan)
  const pendingCounts = new Map<string, number>();
  for (const e of deduped) {
    const key = `${e.table}:${e.row_id}`;
    pendingCounts.set(key, (pendingCounts.get(key) ?? 0) + 1);
  }
  const activePendingIds = new Set(pendingCounts.keys());

  let pushed = 0;
  const errors: string[] = [];
  for (const entry of deduped) {
    const key = `${entry.table}:${entry.row_id}`;
    const err = await pushSingleEntry(entry, activePendingIds);
    if (err) {
      errors.push(err);
    } else {
      pushed += 1;
      const left = (pendingCounts.get(key) ?? 1) - 1;
      if (left <= 0) {
        pendingCounts.delete(key);
        activePendingIds.delete(key);
      } else {
        pendingCounts.set(key, left);
      }
    }
  }
  return { pushed, errors };
}

async function pushSingleEntry(
  entry: OutboxEntry,
  activePendingIds: Set<string>,
): Promise<string | null> {
  if (!supabase || entry.id === undefined) return null;
  const conflictTarget = NATURAL_CONFLICT_KEYS[entry.table] ?? 'id';
  const payload = prepareUpsertPayload(entry.table, entry.payload);

  const { data: canonical, error } = await withTimeout(
    supabase
      .from(entry.table)
      .upsert(payload, { onConflict: conflictTarget })
      .select('*')
      .single(),
    20000,
    `Push ${entry.table}`,
  );

  if (error) {
    const msg = formatPushError(entry.table, error.message);
    await db.outbox.update(entry.id, {
      attempt_count: entry.attempt_count + 1,
      last_error: msg,
    });
    if (import.meta.env.DEV) console.warn('Push failed (kept queued):', msg);
    return msg;
  }

  // Persist canonical server row (with authoritative `id` and `updated_at`) locally
  if (canonical) {
    const serverRow = canonical as SyncMetadata;
    const tbl = getTable(entry.table);
    const otherPendingIds = new Set(activePendingIds);
    otherPendingIds.delete(`${entry.table}:${entry.row_id}`);
    await db.transaction('rw', tbl, async () => {
      if (NATURAL_CONFLICT_KEYS[entry.table]) {
        await dedupeLocalNaturalKey(entry.table, serverRow, otherPendingIds);
      }
      await tbl.put(serverRow);
    });
  }

  await db.outbox.delete(entry.id);
  return null;
}

async function pullChanges(userId: string): Promise<{ pulled: number; errors: string[] }> {
  if (!supabase) return { pulled: 0, errors: [] };
  const pendingOutbox = await db.outbox.toArray();
  const pendingIds = new Set(pendingOutbox.map((e) => `${e.table}:${e.row_id}`));
  let pulled = 0;
  const errors: string[] = [];

  // Pull profile separately (keyed on id)
  try {
    const profileCursorKey = 'pull:profiles';
    const profileLast = (await db.sync_meta.get(profileCursorKey))?.value;
    let profileQuery = supabase.from('profiles').select('*').eq('id', userId);
    if (profileLast) profileQuery = profileQuery.gte('updated_at', subtractOverlap(profileLast));
    const { data: profiles, error: pErr } = await withTimeout(
      profileQuery,
      20000,
      'Pull profiles',
    );
    if (pErr) errors.push(`profiles: ${pErr.message}`);
    else if (profiles && profiles.length > 0) {
      await db.profiles.put(profiles[0]);
      await db.sync_meta.put({ key: profileCursorKey, value: profiles[0].updated_at });
      pulled += profiles.length;
    }
  } catch (err) {
    errors.push(`profiles: ${err instanceof Error ? err.message : 'pull failed'}`);
  }

  // Pull tables in small parallel batches to cut mobile 4G latency ~3-4x without overloading the API
  for (let i = 0; i < SYNC_TABLES.length; i += PULL_CONCURRENCY) {
    const batch = SYNC_TABLES.slice(i, i + PULL_CONCURRENCY);
    await Promise.all(
      batch.map(async (table) => {
        if (!supabase) return;
        try {
          const cursorKey = `pull:${table}`;
          const lastPull = (await db.sync_meta.get(cursorKey))?.value;
          let query = supabase
            .from(table)
            .select('*')
            .eq('user_id', userId)
            .order('updated_at', { ascending: true });
          if (lastPull) query = query.gte('updated_at', subtractOverlap(lastPull));

          const { data, error } = await withTimeout(query, 20000, `Pull ${table}`);
          if (error) {
            errors.push(`${table}: ${error.message}`);
            return;
          }
          if (!data || data.length === 0) return;

          const tbl = getTable(table);
          let maxUpdated = lastPull ?? '';

          await db.transaction('rw', tbl, async () => {
            for (const serverRow of data as SyncMetadata[]) {
              if (NATURAL_CONFLICT_KEYS[table]) {
                await dedupeLocalNaturalKey(table, serverRow, pendingIds);
              }

              const localRow = await tbl.get(serverRow.id);
              const { winner, row } = mergeServerRow({
                table,
                local: localRow,
                server: serverRow,
                hasPendingOutbox: pendingIds.has(`${table}:${serverRow.id}`),
              });
              if (winner === 'server') {
                await tbl.put(row);
                pulled += 1;
              }
              if (!maxUpdated || serverRow.updated_at > maxUpdated) {
                maxUpdated = serverRow.updated_at;
              }
            }
          });

          if (maxUpdated) {
            await db.sync_meta.put({ key: cursorKey, value: maxUpdated });
          }
        } catch (err) {
          errors.push(`${table}: ${err instanceof Error ? err.message : 'pull failed'}`);
        }
      }),
    );
  }

  return { pulled, errors };
}

/** Purge locally cached soft-deleted rows older than 30 days at most once per 24h — NEVER touches pending outbox rows */
async function purgeOldSoftDeletesIfDue(): Promise<void> {
  const lastRun = (await db.sync_meta.get(SOFT_DELETE_PURGE_KEY))?.value;
  if (lastRun) {
    const elapsed = Date.now() - new Date(lastRun).getTime();
    if (Number.isFinite(elapsed) && elapsed < SOFT_DELETE_PURGE_INTERVAL_MS) {
      return;
    }
  }
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const pendingOutbox = await db.outbox.toArray();
  const pendingIds = new Set(pendingOutbox.map((e) => `${e.table}:${e.row_id}`));
  for (const table of SYNC_TABLES) {
    const tbl = getTable(table);
    const stale = await tbl
      .filter((r) => Boolean(r.deleted_at && r.deleted_at < cutoff && !pendingIds.has(`${table}:${r.id}`)))
      .primaryKeys();
    if (stale.length > 0) {
      await tbl.bulkDelete(stale);
    }
  }
  await db.sync_meta.put({ key: SOFT_DELETE_PURGE_KEY, value: new Date().toISOString() });
}

export function startSyncLifecycle(getUserId: () => string | null): () => void {
  const scheduleSync = (delay = 500) => {
    if (debounceTimer) window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      void runSyncNow(getUserId());
    }, delay);
  };

  const syncIfStale = async () => {
    if (!navigator.onLine) return;
    const pending = await db.outbox.count();
    if (pending > 0 || Date.now() - lastSuccessfulSyncMs > FOCUS_PULL_COOLDOWN_MS) {
      void runSyncNow(getUserId());
    }
  };

  const handleOnline = () => {
    useUIStore.getState().setSyncStatus('idle');
    void runSyncNow(getUserId());
  };
  const handleOffline = () => {
    clearRetryTimer();
    useUIStore.getState().setSyncStatus('offline');
  };
  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      void syncIfStale();
    }
  };
  const handleFocus = () => {
    void syncIfStale();
  };

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  window.addEventListener('focus', handleFocus);
  document.addEventListener('visibilitychange', handleVisibility);

  const unsubLocal = onLocalMutation(() => scheduleSync(450));
  const unsubTab = subscribeCrossTab(() => scheduleSync(300));

  // Subscribe to Supabase Realtime for instant cross-device sync (falls back cleanly to poll)
  const uid = getUserId();
  let channel: ReturnType<NonNullable<typeof supabase>['channel']> | null = null;
  if (isSupabaseConfigured && supabase && uid && !uid.startsWith('local-')) {
    channel = supabase
      .channel(`lt-sync-${uid}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', filter: `user_id=eq.${uid}` },
        () => scheduleSync(250),
      )
      .subscribe();
  }

  // Gentle fallback poll every 60s while visible (Realtime handles instant cross-device sync)
  const pollId = window.setInterval(() => {
    if (document.visibilityState === 'visible' && navigator.onLine) {
      void runSyncNow(getUserId());
    }
  }, POLL_INTERVAL_MS);

  // Initial sync kick
  scheduleSync(150);

  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
    window.removeEventListener('focus', handleFocus);
    document.removeEventListener('visibilitychange', handleVisibility);
    window.clearInterval(pollId);
    clearRetryTimer();
    unsubLocal();
    unsubTab();
    if (debounceTimer) window.clearTimeout(debounceTimer);
    if (channel && supabase) {
      void supabase.removeChannel(channel);
    }
  };
}
