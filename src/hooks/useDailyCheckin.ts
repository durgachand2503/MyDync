import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { uuid } from '@/lib/utils';
import type { DailyChecklistItem } from '@/types';

const DEFAULT_CHECKLIST: DailyChecklistItem[] = [
  { id: 'def-vitd', label: 'Vitamins / supplements', done: false },
  { id: 'def-stretch', label: '5-min mobility stretch', done: false },
  { id: 'def-screen', label: 'No screens 30m before bed', done: false },
];

function storageKey(userId: string, date: string) {
  return `mydync-checkin-${userId}-${date}`;
}

function readLocalChecklist(userId: string | null, date: string): DailyChecklistItem[] {
  if (!userId) return DEFAULT_CHECKLIST;
  try {
    const raw = localStorage.getItem(storageKey(userId, date));
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed as DailyChecklistItem[];
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CHECKLIST;
}

function writeLocalChecklist(userId: string | null, date: string, items: DailyChecklistItem[]) {
  if (!userId) return;
  try {
    localStorage.setItem(storageKey(userId, date), JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

/**
 * Manages the day's supplement/routine checklist with optimistic updates, rollback,
 * immediate localStorage persistence, and opportunistic Supabase sync to `daily_checkins`
 * once migration 20261227000001_planner_tables.sql is applied.
 */
export function useDailyChecklist(userId: string | null, date: string) {
  const [items, setItems] = useState<DailyChecklistItem[]>(() => readLocalChecklist(userId, date));
  const [syncError, setSyncError] = useState<string | null>(null);
  const [cloudReady, setCloudReady] = useState<boolean>(true);

  useEffect(() => {
    setItems(readLocalChecklist(userId, date));
    setSyncError(null);

    if (!userId || !isSupabaseConfigured || !supabase || userId.startsWith('local-') || !cloudReady) {
      return;
    }

    let cancelled = false;
    supabase
      .from('daily_checkins')
      .select('checklist')
      .eq('user_id', userId)
      .eq('checkin_date', date)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          // Table missing before migration runs — gracefully stay local without noise
          if (error.code === '42P01' || error.code === 'PGRST205') {
            setCloudReady(false);
          }
          return;
        }
        if (data && Array.isArray(data.checklist) && data.checklist.length > 0) {
          const next = data.checklist as DailyChecklistItem[];
          setItems(next);
          writeLocalChecklist(userId, date, next);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [userId, date, cloudReady]);

  const commit = useCallback(
    async (next: DailyChecklistItem[]) => {
      const prev = items;
      // Optimistic update
      setItems(next);
      writeLocalChecklist(userId, date, next);
      setSyncError(null);

      if (!userId || !isSupabaseConfigured || !supabase || userId.startsWith('local-') || !cloudReady) {
        return;
      }

      const { error } = await supabase.from('daily_checkins').upsert(
        {
          user_id: userId,
          checkin_date: date,
          checklist: next,
        },
        { onConflict: 'user_id,checkin_date' },
      );

      if (error) {
        if (error.code === '42P01' || error.code === 'PGRST205') {
          setCloudReady(false);
          return;
        }
        // Rollback on real write failure
        setItems(prev);
        writeLocalChecklist(userId, date, prev);
        setSyncError('Could not save checklist right now.');
      }
    },
    [items, userId, date, cloudReady],
  );

  const toggleItem = useCallback(
    (id: string) => {
      void commit(items.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
    },
    [items, commit],
  );

  const addItem = useCallback(
    (label: string) => {
      const clean = label.trim();
      if (!clean) return;
      void commit([...items, { id: uuid(), label: clean, done: false }]);
    },
    [items, commit],
  );

  const removeItem = useCallback(
    (id: string) => {
      void commit(items.filter((item) => item.id !== id));
    },
    [items, commit],
  );

  return { items, toggleItem, addItem, removeItem, syncError };
}
