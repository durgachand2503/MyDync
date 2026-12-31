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
import { useUIStore } from '@/app/store';
import { useNotificationStore } from '@/app/store/notifications';
import { useCalendarExtrasStore } from '@/features/calendar';
import { evaluateBirthdayReminders, todayInTimezone } from '@/features/calendar';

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

      // Evaluate timezone-safe Birthday reminders (7d, 1d, 0d + Feb 29 + year rollover + dedupe)
      const tz = d.profile?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const todayInTz = todayInTimezone(tz, now);
      const bdayHits = evaluateBirthdayReminders(
        useCalendarExtrasStore.getState().birthdays,
        todayInTz,
      );
      for (const hit of bdayHits) {
        const added = store.addNotification({
          dedupeKey: hit.dedupeKey,
          topic: 'system',
          title: hit.title,
          body: hit.body,
          route: '/calendar?open=birthdays',
        });
        if (!added) continue;
        triggeredAny = true;
        useUIStore.getState().pushToast({
          title: hit.title,
          description: hit.body,
        });
        void showLocalNotification(hit.title, hit.body, {
          tag: hit.dedupeKey,
          route: '/calendar?open=birthdays',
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
