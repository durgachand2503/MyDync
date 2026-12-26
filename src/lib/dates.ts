import { addDays, format, parseISO, subDays, differenceInCalendarDays } from 'date-fns';

/** Local calendar date YYYY-MM-DD (Spec Section 8: local dates as strings, timestamps in UTC) */
export function toLocalDateStr(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}

export function todayLocal(): string {
  return toLocalDateStr(new Date());
}

export function currentMonthStr(date: Date = new Date()): string {
  return format(date, 'yyyy-MM');
}

export function daysAgoStr(days: number, from: Date = new Date()): string {
  return toLocalDateStr(subDays(from, days));
}

export function shiftDateStr(dateStr: string, deltaDays: number): string {
  return toLocalDateStr(addDays(parseISO(dateStr), deltaDays));
}

export function dayOfWeekFromDateStr(dateStr: string): number {
  return parseISO(dateStr).getDay(); // 0=Sun..6=Sat
}

export function diffDays(a: string, b: string): number {
  return differenceInCalendarDays(parseISO(a), parseISO(b));
}

export function formatReadableDate(dateStr: string): string {
  return format(parseISO(dateStr), 'EEE, MMM d');
}

export function formatLongDate(date: Date = new Date()): string {
  return format(date, 'EEEE, MMMM d');
}

export function getGreeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Computes bedtime and wake ISO timestamps plus duration in minutes for a sleepDate.
 * - If bedtime > wakeTime (e.g. 23:00 -> 07:00), bedtime is placed on the previous day.
 * - If bedtime <= wakeTime (e.g. 03:40 -> 15:12 or 01:00 -> 08:30), both are on sleepDate.
 * Guarantees duration stays strictly within 0..24h (1440 min).
 */
export function resolveSleepWindow(
  sleepDate: string,
  bedtimeHHMM: string,
  wakeHHMM: string,
): { bedtimeIso: string; wakeIso: string; durationMin: number } {
  const [bh, bm] = bedtimeHHMM.split(':').map(Number);
  const [wh, wm] = wakeHHMM.split(':').map(Number);
  const bedTotal = (bh ?? 0) * 60 + (bm ?? 0);
  const wakeTotal = (wh ?? 0) * 60 + (wm ?? 0);

  const bedDate = bedTotal > wakeTotal ? shiftDateStr(sleepDate, -1) : sleepDate;
  const bedtimeIso = combineDateAndTimeToIso(bedDate, bedtimeHHMM);
  const wakeIso = combineDateAndTimeToIso(sleepDate, wakeHHMM);
  const durationMin = Math.max(0, Math.round((new Date(wakeIso).getTime() - new Date(bedtimeIso).getTime()) / 60000));

  return { bedtimeIso, wakeIso, durationMin };
}

/**
 * Computes sleep duration in minutes between ISO bedtime and wake timestamps,
 * properly rolling across midnight when wake <= bedtime.
 */
export function computeSleepDurationMin(bedtimeIso: string, wakeIso: string): number {
  const bed = new Date(bedtimeIso).getTime();
  let wake = new Date(wakeIso).getTime();
  if (!Number.isFinite(bed) || !Number.isFinite(wake)) return 0;
  if (wake <= bed) {
    wake += 24 * 60 * 60 * 1000;
  }
  return Math.max(0, Math.round((wake - bed) / 60000));
}

export function formatDurationMin(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatTimerSec(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function combineDateAndTimeToIso(dateStr: string, timeHHMM: string): string {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const [h, mi] = timeHHMM.split(':').map(Number);
  return new Date(y, (mo ?? 1) - 1, d ?? 1, h ?? 0, mi ?? 0, 0, 0).toISOString();
}
