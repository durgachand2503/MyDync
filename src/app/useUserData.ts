import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db';
import { useAuth } from '@/app/providers/AuthContext';

export function useUserData() {
  const { userId } = useAuth();

  const profile = useLiveQuery(
    () => (userId ? db.profiles.get(userId) : undefined),
    [userId],
  );

  const settings = useLiveQuery(
    () =>
      userId
        ? db.user_settings.where('user_id').equals(userId).first()
        : undefined,
    [userId],
  );

  const habits = useLiveQuery(
    () =>
      userId
        ? db.habits
            .where('user_id')
            .equals(userId)
            .filter((h) => !h.deleted_at && !h.archived_at)
            .sortBy('sort_order')
        : [],
    [userId],
    [],
  );

  const habitLogs = useLiveQuery(
    () =>
      userId
        ? db.habit_logs
            .where('user_id')
            .equals(userId)
            .filter((l) => !l.deleted_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  const subjects = useLiveQuery(
    () =>
      userId
        ? db.subjects
            .where('user_id')
            .equals(userId)
            .filter((s) => !s.deleted_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  const tasks = useLiveQuery(
    () =>
      userId
        ? db.tasks
            .where('user_id')
            .equals(userId)
            .filter((t) => !t.deleted_at)
            .sortBy('sort_order')
        : [],
    [userId],
    [],
  );

  const focusSessions = useLiveQuery(
    () =>
      userId
        ? db.focus_sessions
            .where('user_id')
            .equals(userId)
            .filter((s) => !s.deleted_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  const categories = useLiveQuery(
    () =>
      userId
        ? db.transaction_categories
            .where('user_id')
            .equals(userId)
            .filter((c) => !c.deleted_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  const transactions = useLiveQuery(
    () =>
      userId
        ? db.transactions
            .where('user_id')
            .equals(userId)
            .filter((t) => !t.deleted_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  const budgets = useLiveQuery(
    () =>
      userId
        ? db.budgets
            .where('user_id')
            .equals(userId)
            .filter((b) => !b.deleted_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  const budgetItems = useLiveQuery(
    () =>
      userId
        ? db.budget_items
            .where('user_id')
            .equals(userId)
            .filter((b) => !b.deleted_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  const savingsGoals = useLiveQuery(
    () =>
      userId
        ? db.savings_goals
            .where('user_id')
            .equals(userId)
            .filter((g) => !g.deleted_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  const waterLogs = useLiveQuery(
    () =>
      userId
        ? db.water_logs
            .where('user_id')
            .equals(userId)
            .filter((w) => !w.deleted_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  const sleepLogs = useLiveQuery(
    () =>
      userId
        ? db.sleep_logs
            .where('user_id')
            .equals(userId)
            .filter((s) => !s.deleted_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  const moodLogs = useLiveQuery(
    () =>
      userId
        ? db.mood_logs
            .where('user_id')
            .equals(userId)
            .filter((m) => !m.deleted_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  const diaryEntries = useLiveQuery(
    () =>
      userId
        ? db.diary_entries
            .where('user_id')
            .equals(userId)
            .filter((d) => !d.deleted_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  const achievements = useLiveQuery(() => db.achievements.toArray(), [], []);
  const userAchievements = useLiveQuery(
    () =>
      userId
        ? db.user_achievements
            .where('user_id')
            .equals(userId)
            .filter((u) => !u.deleted_at)
            .toArray()
        : [],
    [userId],
    [],
  );

  return {
    userId,
    profile,
    settings,
    habits,
    habitLogs,
    subjects,
    tasks,
    focusSessions,
    categories,
    transactions,
    budgets,
    budgetItems,
    savingsGoals,
    waterLogs,
    sleepLogs,
    moodLogs,
    diaryEntries,
    achievements,
    userAchievements,
  };
}
