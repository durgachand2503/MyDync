import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { uuid } from '@/lib/utils';
import type { BirthdayRecord } from '@/features/calendar';
import type { PublicHoliday } from '@/features/calendar';

interface HolidayCacheEntry {
  region: string;
  year: number;
  items: PublicHoliday[];
  source: 'google-ics' | 'nager-date' | 'unavailable';
  fetchedAt: string;
}

interface CalendarExtrasState {
  holidayRegion: string; // default IN-AP
  setHolidayRegion: (region: string) => void;
  holidayCache: Record<string, HolidayCacheEntry>; // keyed by `${region}:${year}`
  setHolidayCache: (entry: HolidayCacheEntry) => void;

  birthdays: BirthdayRecord[];
  addBirthday: (input: Omit<BirthdayRecord, 'id' | 'updatedAt'>) => BirthdayRecord;
  updateBirthday: (id: string, patch: Partial<Omit<BirthdayRecord, 'id'>>) => void;
  deleteBirthday: (id: string) => void;
  importBirthdays: (items: Array<Omit<BirthdayRecord, 'id' | 'updatedAt'>>) => number;

  dismissedGreetings: Record<string, boolean>; // keyed by `${dateStr}:${greetingId}`
  dismissGreeting: (dateStr: string, greetingId: string) => void;
  isGreetingDismissed: (dateStr: string, greetingId: string) => boolean;

  pushEnabled: boolean;
  setPushEnabled: (enabled: boolean) => void;
  googleCalendarLastSync: string | null;
  setGoogleCalendarLastSync: (iso: string | null) => void;
}

export const useCalendarExtrasStore = create<CalendarExtrasState>()(
  persist(
    (set, get) => ({
      holidayRegion: 'IN-AP',
      setHolidayRegion: (holidayRegion) => set({ holidayRegion }),

      holidayCache: {},
      setHolidayCache: (entry) =>
        set((s) => ({
          holidayCache: {
            ...s.holidayCache,
            [`${entry.region}:${entry.year}`]: entry,
          },
        })),

      birthdays: [],
      addBirthday: (input) => {
        const record: BirthdayRecord = {
          ...input,
          id: uuid(),
          updatedAt: new Date().toISOString(),
        };
        set((s) => ({ birthdays: [...s.birthdays, record] }));
        return record;
      },
      updateBirthday: (id, patch) =>
        set((s) => ({
          birthdays: s.birthdays.map((b) =>
            b.id === id ? { ...b, ...patch, updatedAt: new Date().toISOString() } : b,
          ),
        })),
      deleteBirthday: (id) =>
        set((s) => ({
          birthdays: s.birthdays.filter((b) => b.id !== id),
        })),
      importBirthdays: (items) => {
        const existingGoogleIds = new Set(
          get()
            .birthdays.map((b) => b.googleContactId)
            .filter((x): x is string => Boolean(x)),
        );
        const now = new Date().toISOString();
        const fresh: BirthdayRecord[] = [];
        for (const item of items) {
          if (item.googleContactId && existingGoogleIds.has(item.googleContactId)) continue;
          if (item.googleContactId) existingGoogleIds.add(item.googleContactId);
          fresh.push({ ...item, id: uuid(), updatedAt: now });
        }
        if (fresh.length > 0) {
          set((s) => ({ birthdays: [...s.birthdays, ...fresh] }));
        }
        return fresh.length;
      },

      dismissedGreetings: {},
      dismissGreeting: (dateStr, greetingId) =>
        set((s) => ({
          dismissedGreetings: {
            ...s.dismissedGreetings,
            [`${dateStr}:${greetingId}`]: true,
          },
        })),
      isGreetingDismissed: (dateStr, greetingId) =>
        Boolean(get().dismissedGreetings[`${dateStr}:${greetingId}`]),

      pushEnabled: false,
      setPushEnabled: (pushEnabled) => set({ pushEnabled }),
      googleCalendarLastSync: null,
      setGoogleCalendarLastSync: (googleCalendarLastSync) => set({ googleCalendarLastSync }),
    }),
    {
      name: 'mydync-calendar-extras',
    },
  ),
);
