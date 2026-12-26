import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Droplets,
  Flame,
  Moon,
  Plus,
  Sparkles,
  Timer,
  Wallet,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { useUserData } from '@/app/useUserData';
import { logWater, toggleTaskComplete } from '@/db/actions';
import { useUIStore } from '@/store';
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
import { Button, Card } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/charts/ProgressRing';
import { MoodFace, MOOD_META } from '@/components/ui/MoodFace';

const cardAnim = (idx: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.28, delay: Math.min(idx * 0.04, 0.28), ease: [0.22, 1, 0.36, 1] as const },
});

function SplitDuration({ minutes, size = 'lg' }: { minutes: number; size?: 'md' | 'lg' }) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  const numCls = size === 'lg' ? 'text-2xl sm:text-3xl font-bold' : 'text-xl sm:text-2xl font-bold';
  const unitCls = size === 'lg' ? 'text-sm font-medium text-[var(--text-muted)] mr-1' : 'text-xs font-medium text-[var(--text-muted)] mr-0.5';
  return (
    <span className="font-display tabular-nums leading-none tracking-tight">
      {h > 0 && (
        <>
          <span className={numCls}>{h}</span>
          <span className={unitCls}>h</span>
        </>
      )}
      <span className={numCls}>{m}</span>
      <span className={unitCls}>m</span>
    </span>
  );
}

export function DashboardPage() {
  const { userId } = useAuth();
  const {
    profile,
    settings,
    habits,
    habitLogs,
    tasks,
    focusSessions,
    waterLogs,
    sleepLogs,
    moodLogs,
    transactions,
    budgets,
  } = useUserData();
  const { openQuickAdd, pushToast } = useUIStore();

  const today = todayLocal();
  const month = currentMonthStr();
  const currency = profile?.currency ?? 'INR';
  const unit = profile?.units ?? 'ml';
  const waterGoal = settings?.water_goal_ml ?? 2000;
  const sleepGoal = settings?.sleep_goal_min ?? 480;
  const studyGoal = settings?.study_goal_min ?? 120;

  const stats = useMemo(() => {
    const scheduledToday = habits.filter((h) => h.type === 'build' && isHabitScheduledOnDate(h, today));
    const habitSum = scheduledToday.reduce((acc, h) => {
      const log = habitLogs.find((l) => l.habit_id === h.id && l.log_date === today);
      return acc + habitCompletionRatio(h, log);
    }, 0);
    const habitPct = scheduledToday.length > 0 ? Math.round((habitSum / scheduledToday.length) * 100) : null;

    const consistencyStreak = calculateConsistencyStreak(
      habits,
      habitLogs,
      today,
      settings?.consistency_threshold ?? 80,
    );
    const topHabits = [...habits]
      .sort((a, b) => b.current_streak - a.current_streak)
      .slice(0, 3);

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

    return {
      scheduledCount: scheduledToday.length,
      habitPct: habitPct ?? 0,
      consistencyStreak,
      topHabits,
      todayFocusMin: Math.round(todayFocusSec / 60),
      weekFocusHours: (weekFocusSec / 3600).toFixed(1),
      todayWaterMl,
      waterPct,
      todaySleep,
      latestMood: todayMoods[0] ?? null,
      upcomingTasks: openTasks.slice(0, 5),
      spentToday,
      spentMonth,
      monthBudget,
      lifeScore,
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
  ]);

  const handleQuickWater = async () => {
    if (!userId) return;
    await logWater(userId, 250);
    pushToast({ title: '+250 ml logged', variant: 'success' });
  };

  const scoreValue = stats.lifeScore.components.length > 0 ? stats.lifeScore.total : 0;
  const scoreCopy =
    scoreValue >= 85
      ? 'Peak momentum today. Keep riding the wave.'
      : scoreValue >= 65
        ? 'Solid rhythm across your routines.'
        : scoreValue > 0
          ? 'Small wins stack up—knock out one habit next.'
          : 'Log your first habit, sleep, or water to ignite your score.';

  return (
    <div className="space-y-6">
      {/* Greeting header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {formatLongDate()}
          </p>
          <h1 className="font-display text-[1.85rem] sm:text-[2.25rem] font-extrabold tracking-tight leading-tight mt-0.5">
            {getGreeting()}, {profile?.display_name || 'friend'}
          </h1>
        </div>
      </div>

      {/* Desktop: Bento Grid + Right Today's Agenda */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_336px] gap-4 sm:gap-5 items-start">
        <div className="grid grid-cols-2 xl:grid-cols-6 gap-3.5 sm:gap-4">
          {/* 1. HERO LIFE SCORE CARD */}
          <motion.div {...cardAnim(0)} className="col-span-2 xl:col-span-6">
            <Link
              to="/insights"
              className="group relative flex flex-col sm:flex-row items-center gap-5 sm:gap-7 overflow-hidden rounded-[24px] border border-[var(--border-strong)] p-5 sm:p-6 transition-all hover:border-[var(--primary)]/50"
              style={{
                background:
                  'linear-gradient(135deg, rgba(99, 102, 241, 0.16) 0%, rgba(139, 92, 246, 0.08) 45%, rgba(6, 182, 212, 0.06) 100%)',
                boxShadow: 'var(--card-inset), var(--shadow-card)',
                backdropFilter: 'blur(24px)',
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-12 h-48 w-48 rounded-full bg-[#6366F1]/20 blur-3xl"
              />
              <ProgressRing
                value={scoreValue}
                max={100}
                size={104}
                strokeWidth={10}
                color="#6366F1"
                gradientTo="#22D3EE"
                glow
                label="Life score"
              >
                <span className="font-display text-3xl font-extrabold tabular-nums leading-none">
                  {stats.lifeScore.components.length > 0 ? scoreValue : '—'}
                </span>
                <span className="text-[10px] font-medium text-[var(--text-muted)] uppercase tracking-wider mt-1">
                  Score
                </span>
              </ProgressRing>

              <div className="flex-1 min-w-0 text-center sm:text-left space-y-2.5">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)]/80 border border-[var(--border)] px-3 py-1 text-xs font-semibold">
                    <Sparkles className="h-3.5 w-3.5 text-[#22D3EE]" /> Daily Life Score
                  </span>
                </div>
                <p className="text-sm sm:text-base text-[var(--text-muted)] max-w-[440px]">
                  {scoreCopy}
                </p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-0.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)]/75 border border-[var(--border)] px-3 py-1 text-xs font-semibold tabular-nums">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    {stats.habitPct}% Habits
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)]/75 border border-[var(--border)] px-3 py-1 text-xs font-semibold tabular-nums">
                    <Zap className="h-3 w-3 text-amber-400" />
                    Lvl {profile?.level ?? 1} · {profile?.xp ?? 0} XP
                  </span>
                </div>
              </div>

              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] group-hover:text-[var(--text)] transition-colors">
                Breakdown <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </motion.div>

          {/* 2. HABITS & STREAKS */}
          <motion.div {...cardAnim(1)} className="col-span-2 xl:col-span-3">
            <Link
              to="/habits"
              className="card-surface p-5 flex items-center gap-4 h-full hover:border-[var(--accent-habits)]/50 transition-all group"
            >
              <ProgressRing
                value={stats.habitPct}
                max={100}
                size={88}
                strokeWidth={9}
                color="#10B981"
                gradientTo="#14B8A6"
                glow
                label="Habit completion today"
              />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text-muted)]">Habits & Streaks</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-400 px-2 py-0.5 text-[11px] font-semibold tabular-nums">
                    <Flame className="h-3 w-3" /> {stats.consistencyStreak}d
                  </span>
                </div>
                {stats.topHabits.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">Add habits to ignite your streak.</p>
                ) : (
                  <div className="space-y-1">
                    {stats.topHabits.map((h) => (
                      <div key={h.id} className="flex items-center justify-between text-xs gap-2">
                        <span className="truncate font-medium">{h.name}</span>
                        <span className="tabular-nums font-semibold text-emerald-400">
                          {h.current_streak}d
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          </motion.div>

          {/* 3. HYDRATION WITH LIQUID WAVE FILL */}
          <motion.div {...cardAnim(2)} className="col-span-2 xl:col-span-3">
            <Card className="relative overflow-hidden p-5 h-full flex flex-col justify-between gap-3">
              {/* Rising liquid water background */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-700 ease-out"
                style={{
                  height: `${Math.max(8, stats.waterPct)}%`,
                  background:
                    'linear-gradient(180deg, rgba(6, 182, 212, 0.24) 0%, rgba(14, 165, 233, 0.14) 100%)',
                }}
              >
                <svg
                  className="animate-wave absolute -top-3 left-0 h-4 w-[200%] text-cyan-400/25"
                  viewBox="0 0 1200 40"
                  preserveAspectRatio="none"
                >
                  <path
                    fill="currentColor"
                    d="M0,20 C150,0 300,40 450,20 C600,0 750,40 900,20 C1050,0 1150,40 1200,20 L1200,40 L0,40 Z"
                  />
                </svg>
              </div>

              <div className="relative flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <Link
                    to="/wellness"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    <Droplets className="h-3.5 w-3.5 text-sky-400" /> Hydration
                  </Link>
                  <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums leading-none">
                    {formatWater(stats.todayWaterMl, unit)}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] tabular-nums">
                    of {formatWater(waterGoal, unit)} · {stats.waterPct}%
                  </p>
                </div>

                <Button
                  size="sm"
                  onClick={() => void handleQuickWater()}
                  className="bg-[image:var(--grad-wellness)] border-0 shadow-[0_6px_18px_-6px_rgba(14,165,233,0.6)]"
                >
                  <Plus className="h-3.5 w-3.5" /> 250 ml
                </Button>
              </div>
            </Card>
          </motion.div>

          {/* 4. SLEEP TILE (side-by-side on mobile & desktop!) */}
          <motion.div {...cardAnim(3)} className="col-span-1 xl:col-span-3">
            <Link
              to="/wellness"
              className="relative overflow-hidden card-surface p-4 sm:p-5 flex flex-col justify-between gap-3 h-full hover:border-indigo-400/50 transition-all"
              style={{
                background:
                  'linear-gradient(155deg, rgba(30, 27, 75, 0.35) 0%, var(--surface) 75%)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-muted)]">Sleep</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-[12px] bg-indigo-500/18 text-indigo-300">
                  <Moon className="h-4 w-4" />
                </span>
              </div>
              {stats.todaySleep ? (
                <div className="space-y-2">
                  <SplitDuration minutes={stats.todaySleep.duration_min} size="md" />
                  <div className="flex items-center gap-1" aria-label={`Quality ${stats.todaySleep.quality} of 5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className="h-1.5 flex-1 rounded-full"
                        style={{
                          backgroundColor:
                            n <= stats.todaySleep!.quality ? '#818CF8' : 'var(--ring-track)',
                        }}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    Quality {stats.todaySleep.quality}/5 · {stats.todaySleep.sleep_date.slice(5)}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">Tap to log last night&apos;s sleep.</p>
              )}
            </Link>
          </motion.div>

          {/* 5. MOOD & ENERGY TILE (custom duotone SVG face!) */}
          <motion.div {...cardAnim(4)} className="col-span-1 xl:col-span-3">
            <Card className="p-4 sm:p-5 flex flex-col justify-between gap-3 h-full">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-muted)]">Mood & energy</span>
                <button
                  type="button"
                  onClick={() => openQuickAdd('mood')}
                  className="text-[11px] font-semibold text-sky-400 hover:underline cursor-pointer"
                >
                  {stats.latestMood ? 'Update' : 'Log'}
                </button>
              </div>
              {stats.latestMood ? (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <MoodFace level={stats.latestMood.mood} size={36} />
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold leading-tight">
                        {MOOD_META[stats.latestMood.mood].label}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        Energy {stats.latestMood.energy}/5
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1" aria-label={`Energy ${stats.latestMood.energy} of 5`}>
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
              ) : (
                <button
                  type="button"
                  onClick={() => openQuickAdd('mood')}
                  className="flex items-center gap-2.5 text-left cursor-pointer group"
                >
                  <MoodFace level={4} size={34} />
                  <span className="text-xs text-[var(--text-muted)] group-hover:text-[var(--text)]">
                    Tap to check in
                  </span>
                </button>
              )}
            </Card>
          </motion.div>

          {/* 6. STUDY & FOCUS */}
          <motion.div {...cardAnim(5)} className="col-span-2 xl:col-span-3">
            <Link
              to="/tasks?tab=focus"
              className="card-surface p-5 flex flex-col justify-between gap-3 h-full hover:border-[var(--accent-tasks)]/50 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-muted)]">Study & Focus</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-[12px] bg-[image:var(--grad-tasks)] text-white shadow-sm">
                  <Timer className="h-4 w-4" />
                </span>
              </div>
              <div>
                <SplitDuration minutes={stats.todayFocusMin} />
                <p className="text-xs text-[var(--text-muted)] mt-1 tabular-nums">
                  {stats.weekFocusHours}h this week · goal {Math.round(studyGoal / 60 * 10) / 10}h/day
                </p>
              </div>
              <div className="h-2 rounded-full bg-[var(--ring-track)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[image:var(--grad-tasks)] transition-all duration-500"
                  style={{ width: `${Math.min(100, (stats.todayFocusMin / Math.max(1, studyGoal)) * 100)}%` }}
                />
              </div>
            </Link>
          </motion.div>

          {/* 7. MONEY SNAPSHOT */}
          <motion.div {...cardAnim(6)} className="col-span-2 xl:col-span-3">
            <Link
              to="/finance"
              className="card-surface p-5 flex flex-col justify-between gap-3 h-full hover:border-[var(--accent-finance)]/50 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-muted)]">Money Snapshot</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-[12px] bg-[image:var(--grad-finance)] text-white shadow-sm">
                  <Wallet className="h-4 w-4" />
                </span>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums leading-none">
                  {formatMoney(stats.spentToday, currency)}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1 tabular-nums">
                  spent today · {formatMoney(stats.spentMonth, currency)}
                  {stats.monthBudget > 0 ? ` / ${formatMoney(stats.monthBudget, currency)}` : ' this month'}
                </p>
              </div>
              <div className="h-2 rounded-full bg-[var(--ring-track)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${stats.monthBudget > 0 ? Math.min(100, (stats.spentMonth / stats.monthBudget) * 100) : 0}%`,
                    backgroundImage:
                      stats.monthBudget > 0 && stats.spentMonth >= stats.monthBudget
                        ? 'var(--grad-diary)'
                        : 'var(--grad-finance)',
                  }}
                />
              </div>
            </Link>
          </motion.div>
        </div>

        {/* RIGHT-HAND: TODAY'S AGENDA */}
        <motion.div {...cardAnim(7)}>
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Today&apos;s Agenda</h2>
              <Link to="/tasks" className="text-xs font-semibold text-[var(--primary)] hover:underline">
                View all
              </Link>
            </div>

            {stats.upcomingTasks.length === 0 ? (
              <div className="text-center py-8 space-y-2.5">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-alt)] text-[var(--text-muted)]">
                  <Sparkles className="h-5 w-5" />
                </span>
                <p className="text-sm text-[var(--text-muted)]">Clear runway for today.</p>
                <Button size="sm" variant="secondary" onClick={() => openQuickAdd('task')}>
                  <Plus className="h-3.5 w-3.5" /> Add a task
                </Button>
              </div>
            ) : (
              <ul className="relative space-y-2 before:absolute before:left-[18px] before:top-3 before:bottom-3 before:w-px before:bg-[var(--border)]">
                {stats.upcomingTasks.map((task) => {
                  const prioDot =
                    task.priority === 'high'
                      ? '#F43F5E'
                      : task.priority === 'medium'
                        ? '#F59E0B'
                        : '#64748B';
                  return (
                    <li
                      key={task.id}
                      className="relative flex items-start gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 px-3 py-2.5 hover:border-[var(--border-strong)] transition-colors"
                    >
                      <button
                        type="button"
                        aria-label={`Mark ${task.title} complete`}
                        onClick={() => userId && void toggleTaskComplete(userId, task)}
                        className="relative z-10 mt-0.5 text-[var(--text-muted)] hover:text-[var(--accent-tasks)] cursor-pointer shrink-0 bg-[var(--surface)] rounded-full"
                      >
                        {task.status === 'done' ? (
                          <CheckCircle2 className="h-4.5 w-4.5 text-[var(--accent-habits)]" />
                        ) : (
                          <Circle className="h-4.5 w-4.5" />
                        )}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{task.title}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--text-muted)] capitalize">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: prioDot }}
                            />
                            {task.priority}
                          </span>
                          {task.due_at && (
                            <span className="rounded-full bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-[10px] font-medium tabular-nums text-[var(--text-muted)]">
                              {new Date(task.due_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <Link
              to="/diary"
              className="flex items-center justify-between rounded-[14px] border border-[var(--border)] bg-[image:var(--grad-diary)]/10 px-3.5 py-2.5 text-xs font-semibold text-[var(--accent-diary)] hover:brightness-110 transition-all"
            >
              <span className="inline-flex items-center gap-2">
                <BookOpen className="h-4 w-4" /> Open today&apos;s diary
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
