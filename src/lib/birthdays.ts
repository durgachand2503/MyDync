/**
 * Timezone-safe calendar date helpers for birthdays (stored strictly as month/day + optional year,
 * NEVER as UTC timestamps!). Handles leap years (Feb 29 -> Feb 28 in non-leap years),
 * year rollover (Dec -> Jan), and reminder deduplication cleanly.
 */

export interface BirthdayRecord {
  id: string;
  name: string;
  /** 1..12 */
  month: number;
  /** 1..31 */
  day: number;
  /** Optional birth year (e.g. 1998) */
  year: number | null;
  /** True for the user's own birthday so Home can greet them personally */
  isSelf: boolean;
  note: string;
  /** Days before birthday to remind, e.g. [7, 1, 0] */
  remindOffsets: number[];
  /** Optional Google Contacts resourceName for idempotent re-imports */
  googleContactId: string | null;
  updatedAt: string;
}

export interface UpcomingBirthday {
  birthday: BirthdayRecord;
  /** Observed YYYY-MM-DD in the target year */
  nextDate: string;
  /** 0 = today, 1 = tomorrow, etc. */
  daysUntil: number;
  /** Age they turn on nextDate, if year is provided */
  turningAge: number | null;
  /** True when a Feb 29 birthday is observed on Feb 28 in a non-leap year */
  observedFromLeapDay: boolean;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Returns local YYYY-MM-DD in any IANA timezone (e.g. 'Asia/Kolkata'). */
export function todayInTimezone(timezone: string, now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || undefined,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fall back to browser local date
  }
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses YYYY-MM-DD into UTC midnight epoch day count for DST-proof day differences. */
function dateStrToEpochDay(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Math.floor(Date.UTC(y, (m ?? 1) - 1, d ?? 1) / 86_400_000);
}

export function daysBetweenDates(fromDateStr: string, toDateStr: string): number {
  return dateStrToEpochDay(toDateStr) - dateStrToEpochDay(fromDateStr);
}

export function formatMonthDay(month: number, day: number, year: number | null = null): string {
  const d = new Date(Date.UTC(year ?? 2024, month - 1, day));
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
    ...(year ? { year: 'numeric' } : {}),
  });
}

/**
 * Resolves a birthday's observed YYYY-MM-DD in a specific calendar year.
 * Leap-day birthdays (Feb 29) are observed on Feb 28 in non-leap years.
 */
export function resolveBirthdayInYear(
  month: number,
  day: number,
  targetYear: number,
): { dateStr: string; observedFromLeapDay: boolean } {
  const isFeb29 = month === 2 && day === 29;
  const observedDay = isFeb29 && !isLeapYear(targetYear) ? 28 : day;
  const dateStr = `${targetYear}-${String(month).padStart(2, '0')}-${String(observedDay).padStart(2, '0')}`;
  return {
    dateStr,
    observedFromLeapDay: isFeb29 && observedDay === 28,
  };
}

/**
 * Returns upcoming birthdays sorted by soonest first, handling year rollover (Dec -> Jan)
 * and Feb 29 leap-day observance accurately.
 */
export function getUpcomingBirthdays(
  birthdays: BirthdayRecord[],
  todayStr: string,
  withinDays = 365,
): UpcomingBirthday[] {
  const baseYear = Number(todayStr.slice(0, 4));
  const out: UpcomingBirthday[] = [];

  for (const b of birthdays) {
    let resolved = resolveBirthdayInYear(b.month, b.day, baseYear);
    let diff = daysBetweenDates(todayStr, resolved.dateStr);
    if (diff < 0) {
      resolved = resolveBirthdayInYear(b.month, b.day, baseYear + 1);
      diff = daysBetweenDates(todayStr, resolved.dateStr);
    }
    if (diff >= 0 && diff <= withinDays) {
      const targetYear = Number(resolved.dateStr.slice(0, 4));
      out.push({
        birthday: b,
        nextDate: resolved.dateStr,
        daysUntil: diff,
        turningAge: b.year && b.year <= targetYear ? targetYear - b.year : null,
        observedFromLeapDay: resolved.observedFromLeapDay,
      });
    }
  }

  return out.sort(
    (a, b) => a.daysUntil - b.daysUntil || a.birthday.name.localeCompare(b.birthday.name),
  );
}

export function getBirthdaysOnDate(
  birthdays: BirthdayRecord[],
  dateStr: string,
): UpcomingBirthday[] {
  const year = Number(dateStr.slice(0, 4));
  return birthdays
    .map((b) => {
      const resolved = resolveBirthdayInYear(b.month, b.day, year);
      if (resolved.dateStr !== dateStr) return null;
      return {
        birthday: b,
        nextDate: dateStr,
        daysUntil: 0,
        turningAge: b.year && b.year <= year ? year - b.year : null,
        observedFromLeapDay: resolved.observedFromLeapDay,
      } satisfies UpcomingBirthday;
    })
    .filter((x): x is UpcomingBirthday => x !== null);
}

export interface BirthdayReminderHit {
  dedupeKey: string;
  birthday: BirthdayRecord;
  offsetDays: number;
  title: string;
  body: string;
}

/**
 * Evaluates which birthday reminders should fire on `todayStr` with deterministic
 * dedupe keys keyed by `(birthday.id, occurrenceYear, offsetDays)`.
 */
export function evaluateBirthdayReminders(
  birthdays: BirthdayRecord[],
  todayStr: string,
): BirthdayReminderHit[] {
  const upcoming = getUpcomingBirthdays(birthdays, todayStr, 31);
  const hits: BirthdayReminderHit[] = [];

  for (const item of upcoming) {
    const offsets = item.birthday.remindOffsets ?? [7, 1, 0];
    if (!offsets.includes(item.daysUntil)) continue;

    const occYear = item.nextDate.slice(0, 4);
    const dedupeKey = `bday-${item.birthday.id}-${occYear}-d${item.daysUntil}`;
    const ageSuffix = item.turningAge ? ` (turns ${item.turningAge})` : '';

    if (item.daysUntil === 0) {
      hits.push({
        dedupeKey,
        birthday: item.birthday,
        offsetDays: 0,
        title: item.birthday.isSelf
          ? 'Happy Birthday!'
          : `${item.birthday.name}'s birthday is today`,
        body: item.birthday.isSelf
          ? `Wishing you an extraordinary year ahead${ageSuffix}!`
          : `Celebrate ${item.birthday.name} today${ageSuffix}.`,
      });
    } else {
      hits.push({
        dedupeKey,
        birthday: item.birthday,
        offsetDays: item.daysUntil,
        title: `${item.birthday.name}'s birthday in ${item.daysUntil} day${item.daysUntil === 1 ? '' : 's'}`,
        body: `${formatMonthDay(item.birthday.month, item.birthday.day)}${ageSuffix}${item.observedFromLeapDay ? ' (observed Feb 28)' : ''}.`,
      });
    }
  }

  return hits;
}

export interface GoogleContactPerson {
  resourceName?: string;
  names?: Array<{ displayName?: string }>;
  birthdays?: Array<{
    date?: { year?: number; month?: number; day?: number };
  }>;
}

/** Extracts deduped birthday entries from a Google People API connections payload. */
export function parseGoogleContactsBirthdays(
  connections: GoogleContactPerson[],
  existingGoogleIds: Set<string> = new Set(),
): Array<Omit<BirthdayRecord, 'id' | 'updatedAt'>> {
  const seen = new Set(existingGoogleIds);
  const out: Array<Omit<BirthdayRecord, 'id' | 'updatedAt'>> = [];

  for (const person of connections) {
    const rid = person.resourceName ?? null;
    if (rid && seen.has(rid)) continue;
    const name = person.names?.[0]?.displayName?.trim();
    const bday = person.birthdays?.find((b) => b.date?.month && b.date?.day)?.date;
    if (!name || !bday?.month || !bday?.day) continue;

    if (rid) seen.add(rid);
    out.push({
      name,
      month: bday.month,
      day: bday.day,
      year: bday.year && bday.year >= 1900 ? bday.year : null,
      isSelf: false,
      note: 'Imported from Google Contacts',
      remindOffsets: [7, 1, 0],
      googleContactId: rid,
    });
  }

  return out;
}
