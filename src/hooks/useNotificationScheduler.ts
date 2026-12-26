import { useEffect, useRef } from 'react';
import { useUserData } from '@/app/useUserData';
import { todayLocal } from '@/lib/dates';
import {
  evaluateReminders,
  isWithinQuietHours,
  playSoftChime,
  showLocalNotification,
} from '@/lib/notifications';
import { useUIStore } from '@/store';
import { useNotificationStore } from '@/store/notifications';

/**
 * Lightweight offline-first notification evaluator.
 * Runs on mount and every 60 seconds while MyDync is open, respecting
 * quiet hours, per-topic toggles, snoozes, and daily dedupe keys.
 */
export function useNotificationScheduler() {
  const {
    profile,
    settings,
    habits,
    habitLogs,
    tasks,
    waterLogs,
    moodLogs,
    transactions,
    budgets,
  } = useUserData();
  const dataRef = useRef({
    profile,
    settings,
    habits,
    habitLogs,
    tasks,
    waterLogs,
    moodLogs,
    transactions,
    budgets,
  });
  dataRef.current = {
    profile,
    settings,
    habits,
    habitLogs,
    tasks,
    waterLogs,
    moodLogs,
    transactions,
    budgets,
  };

  useEffect(() => {
    const runCheck = () => {
      const d = dataRef.current;
      if (!d.settings) return;
      const now = new Date();
      if (isWithinQuietHours(d.settings.quiet_hours_start, d.settings.quiet_hours_end, now)) {
        return;
      }

      const store = useNotificationStore.getState();
      const candidates = evaluateReminders({
        now,
        today: todayLocal(),
        habits: d.habits,
        habitLogs: d.habitLogs,
        tasks: d.tasks,
        waterLogs: d.waterLogs,
        waterGoalMl: d.settings.water_goal_ml,
        moodLogs: d.moodLogs,
        transactions: d.transactions,
        budgets: d.budgets,
        currency: d.profile?.currency ?? 'INR',
        prefs: d.settings.notification_prefs ?? {},
        habitTime: store.schedule.habitTime,
        moodTime: store.schedule.moodTime,
        waterIntervalHours: store.schedule.waterIntervalHours,
      });

      let triggeredAny = false;
      for (const rem of candidates) {
        if (store.isTopicSnoozed(rem.topic)) continue;
        const added = store.addNotification(rem);
        if (!added) continue;

        triggeredAny = true;
        useUIStore.getState().pushToast({
          title: rem.title,
          description: rem.body,
        });
        void showLocalNotification(rem.title, rem.body, {
          tag: rem.dedupeKey,
          route: rem.route,
        });
      }

      if (triggeredAny) {
        playSoftChime(store.schedule.chimeStyle);
      }
    };

    // Delay first check slightly so initial IndexedDB queries finish loading
    const initial = window.setTimeout(runCheck, 4000);
    const interval = window.setInterval(runCheck, 60_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, []);
}
