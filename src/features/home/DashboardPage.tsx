import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Droplets,
  Flame,
  Moon,
  Plus,
  Sparkles,
  Timer,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useUserData } from '@/app/useUserData';
import { logWater, toggleTaskComplete, upsertHabitLog } from '@/db/actions';
import { useUIStore } from '@/app/store';
import {
  calculateConsistencyStreak,
  calculateLifeScore,
  habitCompletionRatio,
  isHabitScheduledOnDate,
} from '@/lib/analytics';
import {
  currentMonthStr,
  formatLongDate,
  getGreeting,
  toLocalDateStr,
  todayLocal,
} from '@/lib/dates';
import { formatMoney, formatWater } from '@/lib/utils';
import type { Habit, HabitLog } from '@/types';
import { Card } from '@/components/ui/primitives';
import { MoodFace, MOOD_META } from '@/components/ui/MoodFace';
import { WaterFillBackground } from '@/components/ui/WaterFillBackground';
import { LivingSceneBanner } from '@/features/themes';
import { BalanceRings, type BalanceRingItem } from '@/components/ui/charts/BalanceRings';
import { BreatheWidget } from '@/features/wellness';
import { DailyBriefingCard } from '@/features/home';
import { CelebrationBanner } from '@/features/home';
import { UpcomingBirthdaysCard } from '@/features/home';
import { ThemeCharacter } from '@/features/themes';
import { AnimatedNumber, MagneticButton, SpotlightCard } from '@/components/ui/MotionPrimitives';
import { buildWidgetSnapshot, pushWidgetSnapshotToNative } from '@/lib/widgets';
import { useCalendarExtrasStore } from '@/features/calendar';

const cardAnim = (idx: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, delay: Math.min(idx * 0.035, 0.28), ease: [0.22, 1, 0.36, 1] as const },
});

function FormattedDuration({ minutes, compact = false }: { minutes: number; compact?: boolean }) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return (
    <p
      className={`font-display font-bold font-num leading-none tracking-tight ${
        compact ? 'text-2xl' : 'text-3xl'
      }`}
    >
      {h > 0 && (
        <>
          {h}
          <span
            className={`font-medium text-[var(--text-muted)] ml-0.5 mr-1.5 ${
              compact ? 'text-sm' : 'text-base'
            }`}
          >
            h
          </span>
        </>
      )}
      {m}
      <span
        className={`font-medium text-[var(--text-muted)] ml-0.5 ${
          compact ? 'text-sm' : 'text-base'
        }`}
      >
        m
      </span>
    </p>
  );
}

type HabitFilter = 'all' | 'todo' | 'done';

export function DashboardPage() {
  const { userId, profile: authProfile } = useAuth();
  const {
    profile: liveProfile,
    settings,
    habits,
    habitLogs,
    tasks,
    focusSessions,
    waterLogs,
    sleepLogs,
    moodLogs,
    diaryEntries,
    transactions,
    budgets,
  } = useUserData();
  const profile = liveProfile ?? authProfile;
  const { openQuickAdd, pushToast, themeWorld, dashboardWidgets, triggerCharacter } = useUIStore();
  const show = (k: keyof typeof dashboardWidgets) => dashboardWidgets[k] !== false;
  const [habitFilter, setHabitFilter] = useState<HabitFilter>('all');
  const [optimisticHabits, setOptimisticHabits] = useState<Record<string, boolean>>({});
  const [optimisticTasks, setOptimisticTasks] = useState<Record<string, boolean>>({});

  const today = todayLocal();
  const month = currentMonthStr();
  const currency = profile?.currency ?? 'INR';
  const unit = profile?.units ?? 'ml';
  const waterGoal = settings?.water_goal_ml ?? 2000;
  const sleepGoal = settings?.sleep_goal_min ?? 480;
  const studyGoal = settings?.study_goal_min ?? 120;

  const stats = useMemo(() => {
    const scheduledToday = habits
      .filter((h) => !h.archived_at && h.type === 'build' && isHabitScheduledOnDate(h, today))
      .sort((a, b) => a.sort_order - b.sort_order);

    const todayLogByHabit = new Map<string, HabitLog>();
    for (const log of habitLogs) {
      if (!log.deleted_at && log.log_date === today) {
        todayLogByHabit.set(log.habit_id, log);
      }
    }

    const habitSum = scheduledToday.reduce((acc, h) => {
      return acc + habitCompletionRatio(h, todayLogByHabit.get(h.id));
    }, 0);
    const habitPct = scheduledToday.length > 0 ? Math.round((habitSum / scheduledToday.length) * 100) : null;

    const consistencyStreak = calculateConsistencyStreak(
      habits,
      habitLogs,
      today,
      settings?.consistency_threshold ?? 80,
    );

    const todayFocusSec = focusSessions
      .filter((s) => toLocalDateStr(new Date(s.started_at)) === today)
      .reduce((acc, s) => acc + s.duration_sec, 0);
    const weekStart = Date.now() - 6 * 24 * 60 * 60 * 1000;
    const weekFocusSec = focusSessions
      .filter((s) => new Date(s.started_at).getTime() >= weekStart)
      .reduce((acc, s) => acc + s.duration_sec, 0);

    const todayWaterMl = waterLogs
      .filter((w) => toLocalDateStr(new Date(w.logged_at)) === today)
      .reduce((acc, w) => acc + w.amount_ml, 0);
    const waterPct = Math.min(100, Math.round((todayWaterMl / Math.max(1, waterGoal)) * 100));

    const latestSleep = [...sleepLogs].sort((a, b) => b.sleep_date.localeCompare(a.sleep_date))[0];
    const todaySleep = sleepLogs.find((s) => s.sleep_date === today) ?? latestSleep;

    const todayMoods = moodLogs
      .filter((m) => toLocalDateStr(new Date(m.logged_at)) === today)
      .sort((a, b) => b.logged_at.localeCompare(a.logged_at));

    const openTasks = tasks
      .filter((t) => t.status !== 'done')
      .sort((a, b) => {
        const prioRank = { high: 0, medium: 1, low: 2 };
        const diff = prioRank[a.priority] - prioRank[b.priority];
        if (diff !== 0) return diff;
        if (a.due_at && b.due_at) return a.due_at.localeCompare(b.due_at);
        return a.due_at ? -1 : b.due_at ? 1 : 0;
      });
    const tasksDueToday = tasks.filter(
      (t) => t.due_at && toLocalDateStr(new Date(t.due_at)) === today,
    );
    const tasksCompletedToday = tasksDueToday.filter((t) => t.status === 'done').length;

    const spentToday = transactions
      .filter((t) => t.type === 'expense' && t.occurred_on === today)
      .reduce((acc, t) => acc + t.amount_minor, 0);
    const spentMonth = transactions
      .filter((t) => t.type === 'expense' && t.occurred_on.startsWith(month))
      .reduce((acc, t) => acc + t.amount_minor, 0);
    const monthBudget = budgets.find((b) => b.month === month)?.total_minor ?? 0;

    const lifeScore = calculateLifeScore({
      habitCompletionPct: habitPct,
      sleepDurationMin: todaySleep?.duration_min ?? null,
      sleepGoalMin: sleepGoal,
      sleepQuality: todaySleep?.quality ?? null,
      hydrationMl: todayWaterMl > 0 ? todayWaterMl : null,
      waterGoalMl: waterGoal,
      focusMinutes: todayFocusSec > 0 ? todayFocusSec / 60 : null,
      studyGoalMin: studyGoal,
      tasksCompleted: tasksDueToday.length > 0 ? tasksCompletedToday : null,
      tasksDue: tasksDueToday.length > 0 ? tasksDueToday.length : null,
    });

    const ringItems: BalanceRingItem[] = [
      {
        key: 'habits',
        label: 'Habits',
        score: habitPct,
        colorVar: 'var(--accent-habits)',
        detail: `${scheduledToday.length} scheduled`,
      },
      {
        key: 'hydration',
        label: 'Hydration',
        score: todayWaterMl > 0 ? waterPct : null,
        colorVar: 'var(--accent-wellness)',
        detail: `${formatWater(todayWaterMl, unit)} / ${formatWater(waterGoal, unit)}`,
      },
      {
        key: 'sleep',
        label: 'Sleep',
        score:
          todaySleep != null
            ? Math.round(
                Math.min(100, (todaySleep.duration_min / Math.max(1, sleepGoal)) * 100) * 0.75 +
                  (todaySleep.quality / 5) * 100 * 0.25,
              )
            : null,
        colorVar: 'var(--primary)',
        detail: todaySleep ? `${(todaySleep.duration_min / 60).toFixed(1)}h logged` : 'Not logged',
      },
      {
        key: 'focus',
        label: 'Focus',
        score:
          todayFocusSec > 0
            ? Math.min(100, Math.round((todayFocusSec / 60 / Math.max(1, studyGoal)) * 100))
            : null,
        colorVar: 'var(--accent-tasks)',
        detail: `${Math.round(todayFocusSec / 60)}m / ${studyGoal}m`,
      },
      {
        key: 'tasks',
        label: 'Tasks',
        score:
          tasksDueToday.length > 0
            ? Math.round((tasksCompletedToday / tasksDueToday.length) * 100)
            : null,
        colorVar: 'var(--accent-finance)',
        detail: `${tasksCompletedToday}/${tasksDueToday.length} due today`,
      },
    ];

    return {
      scheduledToday,
      todayLogByHabit,
      habitPct: habitPct ?? 0,
      consistencyStreak,
      todayFocusMin: Math.round(todayFocusSec / 60),
      weekFocusHours: (weekFocusSec / 3600).toFixed(1),
      todayWaterMl,
      waterPct,
      todaySleep,
      latestMood: todayMoods[0] ?? null,
      upcomingTasks: openTasks.slice(0, 4),
      openTaskCount: openTasks.length,
      spentToday,
      spentMonth,
      monthBudget,
      lifeScore,
      ringItems,
    };
  }, [
    habits,
    habitLogs,
    tasks,
    focusSessions,
    waterLogs,
    sleepLogs,
    moodLogs,
    transactions,
    budgets,
    today,
    month,
    settings,
    waterGoal,
    sleepGoal,
    studyGoal,
    unit,
  ]);

  const handleQuickWater = async () => {
    if (!userId) return;
    await logWater(userId, 250);
    pushToast({ title: '+250 ml logged', variant: 'success' });
  };

  const handleToggleHabit = async (habit: Habit) => {
    if (!userId) return;
    const existing = stats.todayLogByHabit.get(habit.id);
    const serverDone = existing?.status === 'done' || (existing?.count ?? 0) >= habit.target_count;
    const done = optimisticHabits[habit.id] ?? serverDone;
    const nextDone = !done;
    // Flip UI immediately (0 ms optimistic update); roll back if Dexie fails
    setOptimisticHabits((prev) => ({ ...prev, [habit.id]: nextDone }));
    if (nextDone) {
      triggerCharacter('celebrate');
      pushToast({ title: `${habit.name} completed (+10 XP)`, variant: 'success' });
    }
    try {
      await upsertHabitLog({
        userId,
        habit,
        logDate: today,
        count: nextDone ? habit.target_count : 0,
        status: nextDone ? 'done' : 'skipped',
      });
    } catch {
      pushToast({ title: 'Could not save habit change', variant: 'danger' });
    } finally {
      setOptimisticHabits((prev) => {
        const copy = { ...prev };
        delete copy[habit.id];
        return copy;
      });
    }
  };

  const visibleHabits = stats.scheduledToday.filter((h) => {
    const log = stats.todayLogByHabit.get(h.id);
    const serverDone = log?.status === 'done' || (log?.count ?? 0) >= h.target_count;
    const isDone = optimisticHabits[h.id] ?? serverDone;
    if (habitFilter === 'todo') return !isDone;
    if (habitFilter === 'done') return isDone;
    return true;
  });

  const scoreValue = stats.lifeScore.components.length > 0 ? stats.lifeScore.total : 0;

  const birthdays = useCalendarExtrasStore((s) => s.birthdays);
  const monthIncomeMinor = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'income' && t.occurred_on.startsWith(month))
        .reduce((a, b) => a + b.amount_minor, 0),
    [transactions, month],
  );
  const diaryHasTodayEntry = useMemo(
    () => diaryEntries.some((d) => d.entry_date === today && d.body_text.trim().length > 0),
    [diaryEntries, today],
  );

  // Push live 10-widget offline snapshot (theme-matched + lock-screen private) to native widgets
  useEffect(() => {
    const doneHabits = stats.scheduledToday.filter((h) => {
      const log = stats.todayLogByHabit.get(h.id);
      return log?.status === 'done' || (log?.count ?? 0) >= h.target_count;
    }).length;

    const snapshot = buildWidgetSnapshot({
      world: themeWorld,
      dateLabel: new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
      todayStr: today,
      currency,
      lifeScore: scoreValue,
      habitsDone: doneHabits,
      habitsTotal: stats.scheduledToday.length,
      streakDays: stats.consistencyStreak,
      pendingTasks: stats.upcomingTasks,
      focusMinutesToday: stats.todayFocusMin,
      focusActiveLabel: null,
      waterMl: stats.todayWaterMl,
      waterGoalMl: waterGoal,
      monthSpentMinor: stats.spentMonth,
      monthIncomeMinor,
      nextEventTitle: stats.upcomingTasks[0]?.title ?? null,
      birthdays,
      diaryHasTodayEntry,
      latestMoodScore: stats.latestMood?.mood ?? null,
      level: profile?.level ?? 1,
      xp: profile?.xp ?? 0,
      lockScreenHidePrivate: true,
    });
    pushWidgetSnapshotToNative(snapshot);
  }, [
    themeWorld,
    today,
    currency,
    scoreValue,
    stats.scheduledToday,
    stats.todayLogByHabit,
    stats.consistencyStreak,
    stats.upcomingTasks,
    stats.todayFocusMin,
    stats.todayWaterMl,
    stats.spentMonth,
    stats.latestMood,
    waterGoal,
    monthIncomeMinor,
    birthdays,
    diaryHasTodayEntry,
    profile?.level,
    profile?.xp,
  ]);

  return (
    <div className="space-y-5">
      {/* LIVING TIME-REACTIVE PARALLAX HEADER */}
      <LivingSceneBanner
        greeting={getGreeting()}
        displayName={profile?.display_name || 'friend'}
        dateLabel={formatLongDate()}
        habitPct={stats.habitPct}
        streakDays={stats.consistencyStreak}
        level={profile?.level ?? 1}
        xp={profile?.xp ?? 0}
      />

      <CelebrationBanner />

      {show('briefing') && (
        <DailyBriefingCard
          today={today}
          habits={habits}
          habitLogs={habitLogs}
          tasks={tasks}
          moodLogs={moodLogs}
          diaryEntries={diaryEntries}
          waterPct={stats.waterPct}
        />
      )}

      {/* 12-COLUMN BALANCED BENTO GRID */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* ROW 1 — CONCENTRIC BALANCE RINGS */}
        {show('rings') && (
        <motion.div {...cardAnim(0)} className={show('agenda') ? 'md:col-span-12 lg:col-span-8' : 'md:col-span-12'}>
          <SpotlightCard className="p-6 h-full flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <ThemeCharacter world={themeWorld} size={36} className="hidden sm:inline-flex" />
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Life Balance Rings
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Tap any ring to inspect your daily pillar.
                  </p>
                </div>
              </div>
              <Link
                to="/insights"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/70 px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--border-strong)] transition-colors shrink-0"
              >
                Insights <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <BalanceRings
              items={stats.ringItems}
              totalScore={scoreValue}
              hasAnyData={stats.lifeScore.components.length > 0}
            />
          </SpotlightCard>
        </motion.div>
        )}

        {/* ROW 1 — TODAY'S AGENDA */}
        {show('agenda') && (
        <motion.div {...cardAnim(1)} className={show('rings') ? 'md:col-span-12 lg:col-span-4' : 'md:col-span-12'}>
          <Card className="p-6 h-full flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Today&apos;s Agenda
              </h2>
              <div className="flex items-center gap-2.5 text-xs font-semibold">
                <Link to="/schedule" className="text-[var(--text-muted)] hover:text-[var(--text)]">
                  Schedule
                </Link>
                <Link to="/calendar" className="text-[var(--text-muted)] hover:text-[var(--text)]">
                  Calendar
                </Link>
                <Link to="/tasks" className="text-[var(--primary)] hover:underline">
                  View all
                </Link>
              </div>
            </div>

            {stats.upcomingTasks.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-4 gap-1.5">
                <Sparkles className="h-5 w-5 text-[var(--text-muted)] opacity-55" />
                <p className="text-sm text-[var(--text-muted)]">All clear for today.</p>
              </div>
            ) : (
              <ul className="space-y-2 flex-1">
                {stats.upcomingTasks.slice(0, 4).map((task) => {
                  const prioDot =
                    task.priority === 'high'
                      ? 'var(--danger)'
                      : task.priority === 'medium'
                        ? 'var(--accent-finance)'
                        : 'var(--text-muted)';
                  const prioLabel =
                    task.priority === 'high'
                      ? 'High'
                      : task.priority === 'medium'
                        ? 'Med'
                        : null;
                  return (
                    <li
                      key={task.id}
                      className="flex items-center gap-2.5 rounded-[14px] px-2.5 py-2 hover:bg-[var(--surface-alt)]/70 transition-colors"
                    >
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.86 }}
                        aria-label={`Mark ${task.title} complete`}
                        onClick={() => {
                          if (!userId) return;
                          const curDone = optimisticTasks[task.id] ?? task.status === 'done';
                          const nextDone = !curDone;
                          setOptimisticTasks((prev) => ({ ...prev, [task.id]: nextDone }));
                          if (nextDone) triggerCharacter('celebrate');
                          void toggleTaskComplete(userId, task)
                            .catch(() => {
                              pushToast({ title: 'Could not update task', variant: 'danger' });
                            })
                            .finally(() => {
                              setOptimisticTasks((prev) => {
                                const copy = { ...prev };
                                delete copy[task.id];
                                return copy;
                              });
                            });
                        }}
                        className="text-[var(--text-muted)] hover:text-[var(--accent-tasks)] cursor-pointer shrink-0"
                      >
                        {(optimisticTasks[task.id] ?? task.status === 'done') ? (
                          <CheckCircle2 className="h-4.5 w-4.5 text-[var(--accent-habits)]" />
                        ) : (
                          <Circle className="h-4.5 w-4.5" />
                        )}
                      </motion.button>
                      <span
                        className="h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: prioDot }}
                      />
                      <span className="flex-1 text-sm font-medium truncate">{task.title}</span>
                      {prioLabel && (
                        <span
                          className="text-[10px] font-semibold uppercase tracking-wide shrink-0"
                          style={{ color: prioDot }}
                        >
                          {prioLabel}
                        </span>
                      )}
                      {task.due_at && (
                        <span className="text-[10px] font-medium font-num text-[var(--text-muted)] shrink-0">
                          {new Date(task.due_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <Link
              to="/diary"
              className="inline-flex items-center justify-between text-xs font-semibold text-[var(--accent-diary)] hover:opacity-85 transition-opacity pt-1"
            >
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" /> Open today&apos;s diary
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Card>
        </motion.div>
        )}

        {/* ROW 2 — TACTILE HABIT TILES WITH SLIDING FILTER PILL (12 cols) */}
        {show('habits') && (
        <motion.div {...cardAnim(2)} className="md:col-span-12">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ThemeCharacter world={themeWorld} size={30} />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Today&apos;s Habits
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--primary)] font-num">
                  <Flame className="h-3 w-3" /> <AnimatedNumber value={stats.habitPct} suffix="%" />
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="isolate inline-flex rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/70 p-1">
                  {(['all', 'todo', 'done'] as const).map((key) => {
                    const active = habitFilter === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setHabitFilter(key)}
                        className={`relative z-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer min-h-[28px] whitespace-nowrap ${
                          active ? 'text-[var(--primary-foreground)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="todayHabitFilter"
                            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                            className="absolute inset-0 -z-10 rounded-full bg-[var(--primary)]"
                          />
                        )}
                        {key === 'all' ? 'All' : key === 'todo' ? 'To do' : 'Done'}
                      </button>
                    );
                  })}
                </div>
                <Link
                  to="/habits"
                  className="text-xs font-semibold text-[var(--primary)] hover:underline whitespace-nowrap"
                >
                  Manage
                </Link>
              </div>
            </div>

            {stats.scheduledToday.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] py-2">
                No habits scheduled today.{' '}
                <Link to="/habits" className="text-[var(--primary)] font-semibold hover:underline">
                  Create your first habit
                </Link>
                .
              </p>
            ) : visibleHabits.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] py-2">
                {habitFilter === 'todo' ? 'Every habit for today is complete!' : 'No completed habits yet.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {visibleHabits.slice(0, 8).map((h) => {
                  const log = stats.todayLogByHabit.get(h.id);
                  const serverDone = log?.status === 'done' || (log?.count ?? 0) >= h.target_count;
                  const isDone = optimisticHabits[h.id] ?? serverDone;
                  return (
                    <motion.button
                      key={h.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => void handleToggleHabit(h)}
                      className={`group relative flex items-center gap-3 overflow-hidden rounded-[18px] border p-3.5 text-left transition-all cursor-pointer min-h-[60px] ${
                        isDone
                          ? 'border-[var(--accent-habits)]/50 bg-[color-mix(in_srgb,var(--accent-habits)_10%,var(--surface))]'
                          : 'border-[var(--border)] bg-[var(--surface-alt)]/40 hover:border-[var(--border-strong)] hover:bg-[var(--surface-alt)]/75'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all ${
                          isDone
                            ? 'border-transparent text-white shadow-sm'
                            : 'border-[var(--border-strong)] bg-[var(--surface)] text-transparent group-hover:border-[var(--accent-habits)]'
                        }`}
                        style={isDone ? { backgroundColor: 'var(--accent-habits)' } : undefined}
                      >
                        <Check className="h-4 w-4" strokeWidth={2.75} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-sm font-semibold truncate transition-opacity ${
                            isDone ? 'line-through opacity-75' : ''
                          }`}
                        >
                          {h.name}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 text-[10px] font-semibold font-num text-[var(--text-muted)]">
                          <span style={{ color: 'var(--accent-habits)' }}>{h.current_streak}d streak</span>
                          <span>·</span>
                          <span>+10 XP</span>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </Card>
        </motion.div>
        )}

        {/* ROW 3 — HYDRATION (true 0%–100% liquid fill!) */}
        {show('hydration') && (
        <motion.div {...cardAnim(3)} className="md:col-span-4">
          <Card
            className={`relative overflow-hidden p-6 h-full flex flex-col justify-between gap-4 ${
              stats.waterPct >= 100
                ? 'border-[var(--accent-wellness)]/60 shadow-[0_0_28px_-10px_color-mix(in_srgb,var(--accent-wellness)_55%,transparent)]'
                : ''
            }`}
          >
            <WaterFillBackground pct={stats.waterPct} />

            <div className="relative z-10 flex items-center justify-between">
              <Link
                to="/wellness"
                className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
              >
                Hydration
              </Link>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--accent-wellness)_20%,transparent)] text-[var(--accent-wellness)] backdrop-blur-sm">
                <Droplets className="h-4 w-4" />
              </span>
            </div>

            <div className="relative z-10 flex items-end justify-between gap-3">
              <div>
                <p className="font-display text-3xl font-bold font-num leading-none">
                  {formatWater(stats.todayWaterMl, unit)}
                </p>
                <p className="text-xs mt-1.5 font-num text-[var(--text-muted)]">
                  Goal {formatWater(waterGoal, unit)} · {stats.waterPct}%
                  {stats.waterPct >= 100 ? ' ✓' : ''}
                </p>
              </div>

              <MagneticButton>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => void handleQuickWater()}
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--glass-strong)] border border-[var(--accent-wellness)]/45 px-3.5 py-2 text-xs font-semibold text-[var(--accent-wellness)] backdrop-blur-xl hover:brightness-110 transition-all cursor-pointer min-h-[38px] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" /> 250 ml
                </motion.button>
              </MagneticButton>
            </div>
          </Card>
        </motion.div>
        )}

        {/* ROW 3 — SLEEP */}
        {show('sleep') && (
        <motion.div {...cardAnim(4)} className="md:col-span-4">
          <Link
            to="/wellness"
            className="relative overflow-hidden card-surface p-6 h-full flex flex-col justify-between gap-4"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full blur-2xl opacity-25"
              style={{ backgroundColor: 'var(--primary)' }}
            />
            <div className="relative flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Sleep
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                <Moon className="h-4 w-4" />
              </span>
            </div>

            {stats.todaySleep ? (
              <div className="relative space-y-2.5">
                <FormattedDuration minutes={stats.todaySleep.duration_min} />
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex items-center gap-1.5"
                    aria-label={`Quality ${stats.todaySleep.quality} of 5`}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor:
                            n <= stats.todaySleep!.quality ? 'var(--primary)' : 'var(--ring-track)',
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] font-num">
                    Quality {stats.todaySleep.quality}/5
                  </span>
                </div>
              </div>
            ) : (
              <p className="relative text-sm text-[var(--text-muted)]">
                Tap to log last night&apos;s sleep.
              </p>
            )}
          </Link>
        </motion.div>
        )}

        {/* ROW 3 — MOOD & ENERGY */}
        {show('mood') && (
        <motion.div {...cardAnim(5)} className="md:col-span-4">
          <Card className="p-6 h-full flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Mood & Energy
              </span>
              <button
                type="button"
                onClick={() => openQuickAdd('mood')}
                className="text-xs font-semibold text-[var(--accent-wellness)] hover:underline cursor-pointer"
              >
                {stats.latestMood ? 'Update' : 'Check in'}
              </button>
            </div>

            {stats.latestMood ? (
              <div className="flex items-center gap-3.5">
                <MoodFace level={stats.latestMood.mood} size={42} />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-lg font-bold">
                      {MOOD_META[stats.latestMood.mood].label}
                    </span>
                    <span className="text-xs text-[var(--text-muted)] font-num">
                      Energy {stats.latestMood.energy}/5
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className="h-1.5 flex-1 rounded-full"
                        style={{
                          backgroundImage:
                            n <= stats.latestMood!.energy ? 'var(--grad-wellness)' : undefined,
                          backgroundColor:
                            n <= stats.latestMood!.energy ? undefined : 'var(--ring-track)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openQuickAdd('mood')}
                className="flex items-center gap-3 text-left cursor-pointer group"
              >
                <MoodFace level={4} size={40} />
                <span className="text-sm text-[var(--text-muted)] group-hover:text-[var(--text)]">
                  No check-in yet today
                </span>
              </button>
            )}
          </Card>
        </motion.div>
        )}

        {/* ROW 4 — COMPACT STUDY & FOCUS + MONEY SNAPSHOT & BOX BREATHING */}
        {(show('focus') || show('money')) && (
        <motion.div {...cardAnim(6)} className={show('breathe') ? 'md:col-span-5 flex flex-col gap-4' : 'md:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-4'}>
          {/* Compact Study & Focus */}
          {show('focus') && (
          <Card className="p-4 sm:px-5 sm:py-4 flex-1 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--accent-tasks)_18%,transparent)] text-[var(--accent-tasks)]">
                  <Timer className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                    Study & Focus
                  </span>
                  <FormattedDuration minutes={stats.todayFocusMin} compact />
                </div>
              </div>
              <Link
                to="/tasks?tab=focus"
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--surface-alt)] border border-[var(--border)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-tasks)] hover:border-[var(--border-strong)] transition-colors"
              >
                Focus <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="space-y-1.5">
              <div className="h-1.5 rounded-full bg-[var(--ring-track)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[image:var(--grad-tasks)] transition-all duration-500"
                  style={{
                    width: `${Math.min(100, (stats.todayFocusMin / Math.max(1, studyGoal)) * 100)}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] font-num">
                <span>Goal {studyGoal}m</span>
                <span>{stats.weekFocusHours}h this week</span>
              </div>
            </div>
          </Card>
          )}

          {/* Compact Money Snapshot */}
          {show('money') && (
          <Link
            to="/finance"
            className="card-surface p-4 sm:px-5 sm:py-4 flex-1 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--accent-finance)_18%,transparent)] text-[var(--accent-finance)]">
                  <Wallet className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                    Money Snapshot
                  </span>
                  <p className="font-display text-2xl font-bold font-num leading-none truncate">
                    {formatMoney(stats.spentToday, currency)}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
            </div>

            <div className="space-y-1.5">
              <div className="h-1.5 rounded-full bg-[var(--ring-track)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${
                      stats.monthBudget > 0
                        ? Math.min(100, (stats.spentMonth / stats.monthBudget) * 100)
                        : 0
                    }%`,
                    backgroundImage:
                      stats.monthBudget > 0 && stats.spentMonth >= stats.monthBudget
                        ? 'var(--grad-diary)'
                        : 'var(--grad-finance)',
                  }}
                />
              </div>
              <p className="text-[11px] text-[var(--text-muted)] font-num truncate">
                {formatMoney(stats.spentMonth, currency)}
                {stats.monthBudget > 0
                  ? ` / ${formatMoney(stats.monthBudget, currency)} budget`
                  : ' spent this month'}
              </p>
            </div>
          </Link>
          )}
        </motion.div>
        )}

        {/* BOX BREATHING RESET */}
        {show('breathe') && (
        <motion.div {...cardAnim(7)} className={show('focus') || show('money') ? 'md:col-span-7' : 'md:col-span-12'}>
          <BreatheWidget />
        </motion.div>
        )}

        {/* UPCOMING BIRTHDAYS */}
        <motion.div {...cardAnim(8)} className="md:col-span-12">
          <UpcomingBirthdaysCard />
        </motion.div>
      </div>
    </div>
  );
}
