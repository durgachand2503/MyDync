import { describe, expect, it } from 'vitest';
import {
  evaluateBirthdayReminders,
  getUpcomingBirthdays,
  isLeapYear,
  parseGoogleContactsBirthdays,
  resolveBirthdayInYear,
  todayInTimezone,
} from './birthdays';

describe('Birthdays, leap years, year rollover, and deduplication', () => {
  it('observes Feb 29 birthdays on Feb 28 in non-leap years and Feb 29 in leap years', () => {
    expect(isLeapYear(2028)).toBe(true);
    expect(isLeapYear(2027)).toBe(false);
    expect(resolveBirthdayInYear(2, 29, 2028)).toEqual({
      dateStr: '2028-02-29',
      observedFromLeapDay: false,
    });
    expect(resolveBirthdayInYear(2, 29, 2027)).toEqual({
      dateStr: '2027-02-28',
      observedFromLeapDay: true,
    });
  });

  it('handles year rollover cleanly (Dec 31 -> Jan 2) and respects timezones', () => {
    const newYearBaby = {
      id: 'b-ny',
      name: 'Aarav',
      month: 1,
      day: 2,
      year: 2000,
      isSelf: false,
      note: '',
      remindOffsets: [7, 1, 0],
      googleContactId: null,
      updatedAt: '2026-12-31T00:00:00.000Z',
    };
    const upcoming = getUpcomingBirthdays([newYearBaby], '2026-12-31', 10);
    expect(upcoming).toHaveLength(1);
    expect(upcoming[0]).toMatchObject({
      nextDate: '2027-01-02',
      daysUntil: 2,
      turningAge: 27,
    });
    expect(todayInTimezone('Asia/Kolkata', new Date('2026-12-31T20:00:00.000Z'))).toBe('2027-01-01');
  });

  it('generates deterministic dedupe keys for 7d/1d/0d reminders and skips duplicate Google contacts', () => {
    const selfBday = {
      id: 'b-self',
      name: 'Dc',
      month: 1,
      day: 7,
      year: 2003,
      isSelf: true,
      note: '',
      remindOffsets: [7, 1, 0],
      googleContactId: null,
      updatedAt: '2026-12-31T00:00:00.000Z',
    };
    const hits = evaluateBirthdayReminders([selfBday], '2026-12-31');
    expect(hits).toHaveLength(1);
    expect(hits[0].dedupeKey).toBe('bday-b-self-2027-d7');

    const imported = parseGoogleContactsBirthdays(
      [
        {
          resourceName: 'people/1',
          names: [{ displayName: 'Priya' }],
          birthdays: [{ date: { month: 5, day: 12, year: 1999 } }],
        },
        {
          resourceName: 'people/1',
          names: [{ displayName: 'Priya' }],
          birthdays: [{ date: { month: 5, day: 12, year: 1999 } }],
        },
      ],
      new Set(),
    );
    expect(imported).toHaveLength(1);
    expect(imported[0].month).toBe(5);
    expect(imported[0].day).toBe(12);
  });
});
