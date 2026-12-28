import { useEffect, useRef } from 'react';
import { useUserData } from '@/app/useUserData';
import { todayLocal } from '@/lib/dates';
import {
  buildBackgroundAlarms,
  evaluateReminders,
  isWithinQuietHours,
  playSoftChime,
  showLocalNotification,
  syncNativeBackgroundAlarms,
} from '@/lib/notifications';
import { useUIStore } from '@/store';
import { useNotificationStore } from '@/store/notifications';

/**
 * Offline-first notification evaluator & native Android AlarmManager sync.
 * - While open: evaluates smart reminders every 60s and triggers in-app + local alerts.
 * - On Android APK: mirrors upcoming tasks & daily/weekly reminders into AlarmManager
 *   so notifications still arrive even when the app is closed, swiped away, or rebooted.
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
  const schedule = useNotificationStore((s) => s.schedule);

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

  // Keep native Android background alarms in sync whenever tasks, settings, or schedule change
  useEffect(() => {
    if (!settings) return;
    const alarms = buildBackgroundAlarms({
      now: new Date(),
      tasks,
      prefs: settings.notification_prefs ?? {},
      habitTime: schedule.habitTime,
      moodTime: schedule.moodTime,
      waterIntervalHours: schedule.waterIntervalHours,
      quietStart: settings.quiet_hours_start,
      quietEnd: settings.quiet_hours_end,
    });
    syncNativeBackgroundAlarms(alarms);
  }, [settings, tasks, schedule.habitTime, schedule.moodTime, schedule.waterIntervalHours]);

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
