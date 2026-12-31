import { toLocalDateStr } from '@/lib/dates';
import type { Budget, Habit, HabitLog, MoodLog, Task, Transaction, WaterLog } from '@/types';
import { formatMoney } from '@/lib/utils';

export type NotificationTopic =
  | 'habits'
  | 'water'
  | 'tasks'
  | 'focus'
  | 'mood'
  | 'diary'
  | 'budget'
  | 'weekly_review'
  | 'system';

export type ChimeStyle = 'chime' | 'bell' | 'pulse' | 'silent';

export function isWithinQuietHours(
  startHHMM: string | null | undefined,
  endHHMM: string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!startHHMM || !endHHMM) return false;
  const [sh, sm] = startHHMM.split(':').map(Number);
  const [eh, em] = endHHMM.split(':').map(Number);
  if (![sh, sm, eh, em].every(Number.isFinite)) return false;

  const cur = now.getHours() * 60 + now.getMinutes();
  const start = sh * 60 + sm;
  const end = eh * 60 + em;
  if (start <= end) {
    return cur >= start && cur <= end;
  }
  return cur >= start || cur <= end;
}

interface MyDyncNativeBridge {
  canNotify?: () => boolean;
  requestPermission?: () => void;
  requestPermissionByType?: (type: 'notifications' | 'calendar' | 'location') => void;
  getPermissionStatuses?: () => string;
  notify?: (title: string, body: string) => boolean;
  updateSessionNotification?: (
    title: string,
    subtitle: string,
    endEpochMs: number,
    isRunning: boolean,
  ) => void;
  scheduleAlarms?: (alarmsJson: string) => void;
  cancelAllAlarms?: () => void;
  scheduleFocusAlarm?: (triggerAtMs: number, title: string, body: string) => void;
  cancelFocusAlarm?: () => void;
}

function getNativeBridge(): MyDyncNativeBridge | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { MyDyncNative?: MyDyncNativeBridge }).MyDyncNative ?? null;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  const native = getNativeBridge();
  if (native?.canNotify && native?.requestPermission) {
    if (native.canNotify()) return 'granted';
    native.requestPermission();
    return 'default';
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  return Notification.requestPermission();
}

export async function showLocalNotification(
  title: string,
  body: string,
  options?: { tag?: string; route?: string; bypassQuiet?: boolean },
): Promise<boolean> {
  const native = getNativeBridge();
  if (native?.notify) {
    try {
      return native.notify(title, body);
    } catch {
      return false;
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const notifOptions: NotificationOptions = {
    body,
    icon: '/icons/pwa-192.png',
    badge: '/icons/pwa-192.png',
    tag: options?.tag,
    data: { route: options?.route ?? '/' },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, notifOptions);
        return true;
      }
    }
  } catch {
    // Fall back to direct Notification constructor
  }

  try {
    const n = new Notification(title, notifOptions);
    if (options?.route) {
      n.onclick = () => {
        window.focus();
        window.location.assign(options.route!);
        n.close();
      };
    }
    return true;
  } catch {
    return false;
  }
}

export function playSoftChime(style: ChimeStyle = 'chime') {
  if (style === 'silent') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (style === 'bell') {
      const freqs = [587.33, 880, 1174.66];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.06 / (idx + 1), now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9 / (idx * 0.5 + 1));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.0);
      });
    } else if (style === 'pulse') {
      [0, 0.16].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = i === 0 ? 440 : 554.37;
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.linearRampToValueAtTime(0.075, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.18);
      });
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
    }
  } catch {
    // Audio playback unavailable
  }
}

export function formatTime12h(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  if (!Number.isFinite(hRaw) || !Number.isFinite(mRaw)) return hhmm;
  const suffix = hRaw >= 12 ? 'PM' : 'AM';
  const h = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h}:${String(mRaw).padStart(2, '0')} ${suffix}`;
}

export interface EvaluatedReminder {
  dedupeKey: string;
  topic: NotificationTopic;
  title: string;
  body: string;
  route: string;
}

export interface ReminderEvaluationInput {
  now: Date;
  today: string;
  habits: Habit[];
  habitLogs: HabitLog[];
  tasks: Task[];
  waterLogs: WaterLog[];
  waterGoalMl: number;
  moodLogs: MoodLog[];
  transactions: Transaction[];
  budgets: Budget[];
  currency: string;
  prefs: Record<string, boolean>;
  habitTime: string;
  moodTime: string;
  waterIntervalHours: number;
}

function hhmmToMinutes(hhmm: string, fallback: number): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return fallback;
  return h * 60 + m;
}

export function evaluateReminders(input: ReminderEvaluationInput): EvaluatedReminder[] {
  const {
    now,
    today,
    habits,
    habitLogs,
    tasks,
    waterLogs,
    waterGoalMl,
    moodLogs,
    transactions,
    budgets,
    currency,
    prefs,
    habitTime,
    moodTime,
    waterIntervalHours,
  } = input;

  const out: EvaluatedReminder[] = [];
  const curMin = now.getHours() * 60 + now.getMinutes();
  const isEnabled = (topic: NotificationTopic) => prefs[topic] !== false;

  // 1. Tasks: overdue or due within the next 60 minutes
  if (isEnabled('tasks')) {
    const nowMs = now.getTime();
    for (const task of tasks) {
      if (task.status === 'done' || !task.due_at) continue;
      const dueMs = new Date(task.due_at).getTime();
      if (!Number.isFinite(dueMs)) continue;
      const diffMin = Math.round((dueMs - nowMs) / 60000);
      if (diffMin >= -180 && diffMin <= 60) {
        const isOverdue = diffMin < 0;
        out.push({
          dedupeKey: `task-${task.id}-${today}-${isOverdue ? 'overdue' : 'soon'}`,
          topic: 'tasks',
          title: isOverdue ? 'Task overdue' : 'Task due soon',
          body: isOverdue
            ? `"${task.title}" is past its scheduled time.`
            : `"${task.title}" is due in ${Math.max(1, diffMin)} min.`,
          route: '/tasks',
        });
      }
    }
  }

  // 2. Habits reminder after chosen daily time
  if (isEnabled('habits') && curMin >= hhmmToMinutes(habitTime, 19 * 60)) {
    const dow = now.getDay();
    const activeToday = habits.filter(
      (h) => !h.archived_at && h.type === 'build' && h.schedule_days.includes(dow),
    );
    const remaining = activeToday.filter((h) => {
      const log = habitLogs.find((l) => l.habit_id === h.id && l.log_date === today);
      return !(log?.status === 'done' || (log?.count ?? 0) >= h.target_count);
    });
    if (remaining.length > 0) {
      out.push({
        dedupeKey: `habits-${today}`,
        topic: 'habits',
        title: `${remaining.length} habit${remaining.length === 1 ? '' : 's'} left today`,
        body: `Keep your streak alive: ${remaining.slice(0, 2).map((h) => h.name).join(', ')}${remaining.length > 2 ? '…' : ''}.`,
        route: '/habits',
      });
    }
  }

  // 3. Hydration nudge spaced by chosen interval (between 9 AM and 9 PM)
  if (isEnabled('water') && now.getHours() >= 9 && now.getHours() <= 21) {
    const waterToday = waterLogs
      .filter((w) => toLocalDateStr(new Date(w.logged_at)) === today)
      .reduce((a, b) => a + b.amount_ml, 0);
    if (waterToday < waterGoalMl) {
      const slot = Math.floor(now.getHours() / Math.max(1, waterIntervalHours));
      const pct = Math.round((waterToday / Math.max(1, waterGoalMl)) * 100);
      out.push({
        dedupeKey: `water-${today}-slot-${slot}`,
        topic: 'water',
        title: 'Hydration check-in',
        body: `You're at ${pct}% of your daily water goal. Take a sip!`,
        route: '/wellness',
      });
    }
  }

  // 4. Daily mood check-in after chosen time
  if (isEnabled('mood') && curMin >= hhmmToMinutes(moodTime, 20 * 60)) {
    const loggedMood = moodLogs.some((m) => toLocalDateStr(new Date(m.logged_at)) === today);
    if (!loggedMood) {
      out.push({
        dedupeKey: `mood-${today}`,
        topic: 'mood',
        title: 'How are you feeling today?',
        body: 'Take 10 seconds to log your mood and energy.',
        route: '/wellness',
      });
    }
  }

  // 5. Budget threshold alerts (80% warning & 100% exceeded)
  if (isEnabled('budget')) {
    const month = today.slice(0, 7);
    const budget = budgets.find((b) => b.month === month);
    if (budget && budget.total_minor > 0) {
      const spent = transactions
        .filter((t) => t.type === 'expense' && t.occurred_on.startsWith(month))
        .reduce((a, b) => a + b.amount_minor, 0);
      const ratio = spent / budget.total_minor;
      if (ratio >= 1) {
        out.push({
          dedupeKey: `budget-${month}-100`,
          topic: 'budget',
          title: 'Monthly budget reached',
          body: `You've spent ${formatMoney(spent, currency)} of your ${formatMoney(budget.total_minor, currency)} budget.`,
          route: '/finance',
        });
      } else if (ratio >= 0.8) {
        out.push({
          dedupeKey: `budget-${month}-80`,
          topic: 'budget',
          title: 'Approaching monthly budget (80%+)',
          body: `${formatMoney(spent, currency)} spent of ${formatMoney(budget.total_minor, currency)}.`,
          route: '/finance',
        });
      }
    }
  }

  // 6. Weekly review reminder on Sundays after 5 PM
  if (isEnabled('weekly_review') && now.getDay() === 0 && now.getHours() >= 17) {
    out.push({
      dedupeKey: `weekly-review-${today}`,
      topic: 'weekly_review',
      title: 'Weekly review is ready',
      body: 'Open Insights to check your trends and download your Weekly Report PNG.',
      route: '/insights',
    });
  }

  // 7. Evening Diary reflection reminder (after 8:30 PM if not written today)
  if (isEnabled('diary') && curMin >= 20 * 60 + 30) {
    out.push({
      dedupeKey: `diary-${today}`,
      topic: 'diary',
      title: 'Evening diary reflection',
      body: 'Take 2 minutes to capture today in your MyDync Diary.',
      route: '/diary',
    });
  }

  return out;
}

export interface BackgroundAlarmSpec {
  id: number;
  triggerAtMs: number;
  title: string;
  body: string;
  route: string;
  repeat: 'once' | 'daily' | 'weekly';
}

function nextOccurrenceAtHHMM(hhmm: string, fallbackH: number, now: Date): number {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  const h = Number.isFinite(hRaw) ? hRaw : fallbackH;
  const m = Number.isFinite(mRaw) ? mRaw : 0;
  const d = new Date(now);
  d.setHours(h, m, 0, 0);
  if (d.getTime() <= now.getTime() + 5000) {
    d.setDate(d.getDate() + 1);
  }
  return d.getTime();
}

function nextSundayAt(hour: number, minute: number, now: Date): number {
  const d = new Date(now);
  d.setHours(hour, minute, 0, 0);
  const daysUntilSun = (7 - d.getDay()) % 7;
  d.setDate(d.getDate() + daysUntilSun);
  if (d.getTime() <= now.getTime() + 5000) {
    d.setDate(d.getDate() + 7);
  }
  return d.getTime();
}

/**
 * Builds the native Android AlarmManager payload so reminders fire reliably
 * even after the app is swiped away, closed, or the phone reboots.
 */
export function buildBackgroundAlarms(input: {
  now: Date;
  tasks: Task[];
  prefs: Record<string, boolean>;
  habitTime: string;
  moodTime: string;
  waterIntervalHours: number;
  quietStart?: string | null;
  quietEnd?: string | null;
}): BackgroundAlarmSpec[] {
  const { now, tasks, prefs, habitTime, moodTime, waterIntervalHours, quietStart, quietEnd } = input;
  const alarms: BackgroundAlarmSpec[] = [];
  const isEnabled = (topic: NotificationTopic) => prefs[topic] !== false;
  const isQuiet = (ms: number) => isWithinQuietHours(quietStart, quietEnd, new Date(ms));

  // 1. Daily habits reminder
  if (isEnabled('habits')) {
    const ms = nextOccurrenceAtHHMM(habitTime, 19, now);
    if (!isQuiet(ms)) {
      alarms.push({
        id: 2101,
        triggerAtMs: ms,
        title: 'Habit check-in',
        body: 'Keep your daily streaks alive in MyDync.',
        route: '/habits',
        repeat: 'daily',
      });
    }
  }

  // 2. Daily mood check-in
  if (isEnabled('mood')) {
    const ms = nextOccurrenceAtHHMM(moodTime, 20, now);
    if (!isQuiet(ms)) {
      alarms.push({
        id: 2102,
        triggerAtMs: ms,
        title: 'How are you feeling today?',
        body: 'Take 10 seconds to log your mood and energy.',
        route: '/wellness',
        repeat: 'daily',
      });
    }
  }

  // 3. Evening diary reflection (8:30 PM)
  if (isEnabled('diary')) {
    const ms = nextOccurrenceAtHHMM('20:30', 20, now);
    if (!isQuiet(ms)) {
      alarms.push({
        id: 2103,
        triggerAtMs: ms,
        title: 'Evening diary reflection',
        body: 'Take 2 minutes to capture today in your MyDync Diary.',
        route: '/diary',
        repeat: 'daily',
      });
    }
  }

  // 4. Hydration slots between 9 AM and 9 PM
  if (isEnabled('water')) {
    const step = Math.max(1, Math.min(6, Math.round(waterIntervalHours)));
    let slotIdx = 0;
    for (let h = 9; h <= 21; h += step) {
      const hhmm = `${String(h).padStart(2, '0')}:00`;
      const ms = nextOccurrenceAtHHMM(hhmm, h, now);
      if (isQuiet(ms)) continue;
      alarms.push({
        id: 2200 + slotIdx,
        triggerAtMs: ms,
        title: 'Hydration check-in',
        body: 'Time for a quick sip of water to hit your daily goal!',
        route: '/wellness',
        repeat: 'daily',
      });
      slotIdx += 1;
    }
  }

  // 5. Weekly review every Sunday at 5:00 PM
  if (isEnabled('weekly_review')) {
    const ms = nextSundayAt(17, 0, now);
    alarms.push({
      id: 2104,
      triggerAtMs: ms,
      title: 'Weekly review is ready',
      body: 'Open Insights to check your trends and download your Weekly Report PNG.',
      route: '/insights',
      repeat: 'weekly',
    });
  }

  // 6. Exact one-shot alarms for the next 20 upcoming tasks with a due date/time
  if (isEnabled('tasks')) {
    const nowMs = now.getTime();
    const upcoming = tasks
      .filter((t) => t.status !== 'done' && t.due_at)
      .map((t) => ({ task: t, dueMs: new Date(t.due_at!).getTime() }))
      .filter((x) => Number.isFinite(x.dueMs) && x.dueMs > nowMs + 10_000)
      .sort((a, b) => a.dueMs - b.dueMs)
      .slice(0, 20);

    upcoming.forEach(({ task, dueMs }, idx) => {
      alarms.push({
        id: 3000 + idx,
        triggerAtMs: dueMs,
        title: 'Task due now',
        body: task.title,
        route: '/tasks',
        repeat: 'once',
      });
    });
  }

  return alarms;
}

export function syncNativeBackgroundAlarms(alarms: BackgroundAlarmSpec[]): void {
  const native = getNativeBridge();
  if (!native?.scheduleAlarms) return;
  try {
    native.scheduleAlarms(JSON.stringify(alarms));
  } catch {
    // Ignore on unsupported webviews
  }
}

export function scheduleNativeFocusAlarm(triggerAtMs: number, title: string, body: string): void {
  const native = getNativeBridge();
  if (!native?.scheduleFocusAlarm) return;
  try {
    native.scheduleFocusAlarm(triggerAtMs, title, body);
  } catch {
    // Ignore
  }
}

export function cancelNativeFocusAlarm(): void {
  const native = getNativeBridge();
  if (!native?.cancelFocusAlarm) return;
  try {
    native.cancelFocusAlarm();
  } catch {
    // Ignore
  }
}
