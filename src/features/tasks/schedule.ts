import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { uuid } from '@/lib/utils';

export type ScheduleCategory = 'focus' | 'work' | 'study' | 'fitness' | 'personal' | 'break';

export interface ScheduleBlock {
  id: string;
  date: string; // YYYY-MM-DD (or ignored when repeat === 'daily'/'weekdays')
  title: string;
  startMin: number; // minutes from midnight (e.g., 540 = 9:00 AM)
  durationMin: number; // e.g., 30, 60, 90, 120
  category: ScheduleCategory;
  note: string;
  repeat: 'none' | 'daily' | 'weekdays';
  completedDates: string[]; // dates YYYY-MM-DD where block is marked done
  createdAt: string;
}

export const SCHEDULE_CATEGORY_META: Record<
  ScheduleCategory,
  { label: string; color: string }
> = {
  focus: { label: 'Deep Focus', color: 'var(--primary)' },
  work: { label: 'Work', color: 'var(--accent-tasks)' },
  study: { label: 'Study', color: 'var(--accent-wellness)' },
  fitness: { label: 'Fitness', color: 'var(--accent-habits)' },
  personal: { label: 'Personal', color: 'var(--accent-diary)' },
  break: { label: 'Break', color: 'var(--accent-finance)' },
};

interface ScheduleState {
  blocks: ScheduleBlock[];
  addBlock: (block: Omit<ScheduleBlock, 'id' | 'completedDates' | 'createdAt'>) => ScheduleBlock;
  updateBlock: (id: string, patch: Partial<Omit<ScheduleBlock, 'id' | 'createdAt'>>) => void;
  deleteBlock: (id: string) => void;
  toggleBlockDone: (id: string, date: string) => void;
  copyDayTo: (fromDate: string, toDate: string) => number;
}

export const useScheduleStore = create<ScheduleState>()(
  persist(
    (set, get) => ({
      blocks: [],

      addBlock: (payload) => {
        const next: ScheduleBlock = {
          ...payload,
          id: uuid(),
          completedDates: [],
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ blocks: [...s.blocks, next] }));
        return next;
      },

      updateBlock: (id, patch) =>
        set((s) => ({
          blocks: s.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        })),

      deleteBlock: (id) =>
        set((s) => ({
          blocks: s.blocks.filter((b) => b.id !== id),
        })),

      toggleBlockDone: (id, date) =>
        set((s) => ({
          blocks: s.blocks.map((b) => {
            if (b.id !== id) return b;
            const exists = b.completedDates.includes(date);
            return {
              ...b,
              completedDates: exists
                ? b.completedDates.filter((d) => d !== date)
                : [...b.completedDates, date],
            };
          }),
        })),

      copyDayTo: (fromDate, toDate) => {
        const source = get().blocks.filter(
          (b) => b.repeat === 'none' && b.date === fromDate,
        );
        if (source.length === 0) return 0;
        const existingTitles = new Set(
          get()
            .blocks.filter((b) => b.date === toDate)
            .map((b) => `${b.startMin}::${b.title.toLowerCase()}`),
        );
        const clones: ScheduleBlock[] = [];
        for (const b of source) {
          const key = `${b.startMin}::${b.title.toLowerCase()}`;
          if (existingTitles.has(key)) continue;
          clones.push({
            ...b,
            id: uuid(),
            date: toDate,
            completedDates: [],
            createdAt: new Date().toISOString(),
          });
        }
        if (clones.length > 0) {
          set((s) => ({ blocks: [...s.blocks, ...clones] }));
        }
        return clones.length;
      },
    }),
    {
      name: 'mydync-daily-schedule',
    },
  ),
);

export function getBlocksForDate(blocks: ScheduleBlock[], dateStr: string): ScheduleBlock[] {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dow = new Date(y, (m ?? 1) - 1, d ?? 1).getDay();
  const isWeekday = dow >= 1 && dow <= 5;

  return blocks
    .filter((b) => {
      if (b.repeat === 'daily') return b.date <= dateStr;
      if (b.repeat === 'weekdays') return isWeekday && b.date <= dateStr;
      return b.date === dateStr;
    })
    .sort((a, b) => a.startMin - b.startMin);
}
