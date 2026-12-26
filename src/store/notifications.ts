import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ChimeStyle, NotificationTopic } from '@/lib/notifications';
import { uuid } from '@/lib/utils';

export interface NotificationItem {
  id: string;
  dedupeKey: string;
  topic: NotificationTopic;
  title: string;
  body: string;
  route: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationSchedule {
  habitTime: string;
  moodTime: string;
  waterIntervalHours: number;
  chimeStyle: ChimeStyle;
}

const DEFAULT_SCHEDULE: NotificationSchedule = {
  habitTime: '19:00',
  moodTime: '20:00',
  waterIntervalHours: 3,
  chimeStyle: 'chime',
};

interface NotificationCenterState {
  items: NotificationItem[];
  seenKeys: string[];
  snoozedUntil: Record<string, number>;
  schedule: NotificationSchedule;

  addNotification: (item: Omit<NotificationItem, 'id' | 'createdAt' | 'read'>) => boolean;
  markRead: (id: string) => void;
  markAllRead: () => void;
  dismiss: (id: string) => void;
  clearAll: () => void;
  snoozeTopic: (topic: NotificationTopic, minutes?: number) => void;
  isTopicSnoozed: (topic: NotificationTopic) => boolean;
  updateSchedule: (patch: Partial<NotificationSchedule>) => void;
  resetSchedule: () => void;
}

export const useNotificationStore = create<NotificationCenterState>()(
  persist(
    (set, get) => ({
      items: [],
      seenKeys: [],
      snoozedUntil: {},
      schedule: DEFAULT_SCHEDULE,

      addNotification: (payload) => {
        const state = get();
        if (state.seenKeys.includes(payload.dedupeKey)) return false;

        const nextItem: NotificationItem = {
          ...payload,
          id: uuid(),
          createdAt: new Date().toISOString(),
          read: false,
        };

        set({
          items: [nextItem, ...state.items].slice(0, 40),
          seenKeys: [...state.seenKeys.slice(-180), payload.dedupeKey],
        });
        return true;
      },

      markRead: (id) =>
        set((s) => ({
          items: s.items.map((item) => (item.id === id ? { ...item, read: true } : item)),
        })),

      markAllRead: () =>
        set((s) => ({
          items: s.items.map((item) => (item.read ? item : { ...item, read: true })),
        })),

      dismiss: (id) =>
        set((s) => ({
          items: s.items.filter((item) => item.id !== id),
        })),

      clearAll: () => set({ items: [] }),

      snoozeTopic: (topic, minutes = 60) =>
        set((s) => ({
          snoozedUntil: {
            ...s.snoozedUntil,
            [topic]: Date.now() + minutes * 60_000,
          },
        })),

      isTopicSnoozed: (topic) => {
        const until = get().snoozedUntil[topic];
        return typeof until === 'number' && until > Date.now();
      },

      updateSchedule: (patch) =>
        set((s) => ({
          schedule: { ...s.schedule, ...patch },
        })),

      resetSchedule: () => set({ schedule: DEFAULT_SCHEDULE }),
    }),
    {
      name: 'mydync-notif-inbox',
    },
  ),
);
