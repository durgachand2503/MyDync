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
import { Card } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/charts/ProgressRing';
import { MoodFace, MOOD_META } from '@/components/ui/MoodFace';

const cardAnim = (idx: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.28, delay: Math.min(idx * 0.035, 0.25), ease: [0.22, 1, 0.36, 1] as const },
});

function FormattedSleep({ minutes }: { minutes: number }) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return (
    <p className="font-display text-3xl font-bold tabular-nums leading-none tracking-tight">
      {h > 0 && (
        <>
          {h}
          <span className="text-base font-medium text-[var(--text-muted)] ml-0.5 mr-2">h</span>
        </>
      )}
      {m}
      <span className="text-base font-medium text-[var(--text-muted)] ml-0.5">m</span>
    </p>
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
      upcomingTasks: openTasks.slice(0, 4),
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
      ? 'Peak momentum today. Keep the streak alive.'
      : scoreValue >= 65
        ? 'Strong rhythm across your core routines.'
        : scoreValue > 0
          ? 'Steady start—knock out one habit to lift your score.'
          : 'Log your first habit, sleep, or water to ignite your score.';

  // Strictly keep the decorative liquid wave in the bottom 40% so it never overlaps text
  const visualWavePct = stats.waterPct === 0 ? 0 : Math.min(40, Math.max(12, Math.round(stats.waterPct * 0.4)));

  return (
    <div className="space-y-6">
      {/* Editorial Greeting Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[1.75rem] sm:text-[2.1rem] font-extrabold tracking-tight leading-tight">
          {getGreeting()}, {profile?.display_name || 'friend'}
        </h1>
        <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs text-[var(--text-muted)] backdrop-blur-xl">
          <span className="font-medium text-[var(--text)]">{formatLongDate()}</span>
          <span className="h-1 w-1 rounded-full bg-[var(--border-strong)]" />
          <span className="tabular-nums">{stats.habitPct}% done</span>
        </div>
      </div>

      {/* 12-COLUMN BALANCED BENTO GRID */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* ROW 1 — LIFE SCORE HERO (8 cols) */}
        <motion.div {...cardAnim(0)} className="md:col-span-12 lg:col-span-8">
          <Link
            to="/insights"
            className="group relative flex flex-col sm:flex-row items-center gap-6 overflow-hidden rounded-[24px] border border-[var(--border)] hover:border-[var(--primary)]/45 p-6 h-full transition-all"
            style={{
              background:
                'linear-gradient(135deg, rgba(99, 102, 241, 0.14) 0%, rgba(139, 92, 246, 0.06) 50%, rgba(6, 182, 212, 0.05) 100%)',
              boxShadow: 'var(--card-inset), var(--shadow-card)',
              backdropFilter: 'blur(24px)',
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -left-10 h-56 w-56 rounded-full bg-[#6366F1]/18 blur-3xl"
            />
            <ProgressRing
              value={scoreValue}
              max={100}
              size={112}
              strokeWidth={10}
              color="#6366F1"
              gradientTo="#22D3EE"
              glow
              label="Life score"
            >
              <span className="font-display text-3xl font-extrabold tabular-nums leading-none">
                {stats.lifeScore.components.length > 0 ? scoreValue : '—'}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mt-1">
                Score
              </span>
            </ProgressRing>

            <div className="flex-1 min-w-0 text-center sm:text-left space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#818CF8]">
                  Daily Life Score
                </p>
                <p className="text-sm sm:text-[15px] text-[var(--text-muted)] mt-1">
                  {scoreCopy}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)]/80 border border-[var(--border)] px-3 py-1 text-xs font-semibold tabular-nums">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  {stats.habitPct}% Habits
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)]/80 border border-[var(--border)] px-3 py-1 text-xs font-semibold tabular-nums">
                  <Zap className="h-3 w-3 text-amber-400" />
                  Lvl {profile?.level ?? 1} · {profile?.xp ?? 0} XP
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)]/60 border border-[var(--border)] px-3 py-1 text-xs font-semibold text-[var(--text-muted)] group-hover:text-[var(--text)] transition-colors">
                  Breakdown <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </Link>
        </motion.div>

        {/* ROW 1 — TODAY'S AGENDA (4 cols) */}
        <motion.div {...cardAnim(1)} className="md:col-span-12 lg:col-span-4">
          <Card className="p-6 h-full flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Today&apos;s Agenda
              </h2>
              <Link to="/tasks" className="text-xs font-semibold text-[var(--primary)] hover:underline">
                View all
              </Link>
            </div>

            {stats.upcomingTasks.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-2 gap-1.5">
                <Sparkles className="h-5 w-5 text-[var(--text-muted)] opacity-50" />
                <p className="text-sm text-[var(--text-muted)]">All clear for today.</p>
              </div>
            ) : (
              <ul className="space-y-2 flex-1">
                {stats.upcomingTasks.slice(0, 3).map((task) => {
                  const prioDot =
                    task.priority === 'high'
                      ? '#F43F5E'
                      : task.priority === 'medium'
                        ? '#F59E0B'
                        : '#64748B';
                  return (
                    <li
                      key={task.id}
                      className="flex items-center gap-2.5 rounded-[14px] px-2.5 py-2 hover:bg-[var(--surface-alt)]/70 transition-colors"
                    >
                      <button
                        type="button"
                        aria-label={`Mark ${task.title} complete`}
                        onClick={() => userId && void toggleTaskComplete(userId, task)}
                        className="text-[var(--text-muted)] hover:text-[var(--accent-tasks)] cursor-pointer shrink-0"
                      >
                        {task.status === 'done' ? (
                          <CheckCircle2 className="h-4.5 w-4.5 text-[var(--accent-habits)]" />
                        ) : (
                          <Circle className="h-4.5 w-4.5" />
                        )}
                      </button>
                      <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: prioDot }} />
                      <span className="flex-1 text-sm font-medium truncate">{task.title}</span>
                      {task.due_at && (
                        <span className="text-[10px] font-medium tabular-nums text-[var(--text-muted)] shrink-0">
                          {new Date(task.due_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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

        {/* ROW 2 — HABITS & STREAKS (4 cols) */}
        <motion.div {...cardAnim(2)} className="md:col-span-4">
          <Link
            to="/habits"
            className="card-surface p-6 h-full flex flex-col justify-between gap-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Habits & Streaks
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-400 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums">
                <Flame className="h-3 w-3" /> {stats.consistencyStreak}d
              </span>
            </div>

            <div className="flex items-center gap-4">
              <ProgressRing
                value={stats.habitPct}
                max={100}
                size={84}
                strokeWidth={8}
                color="#10B981"
                gradientTo="#14B8A6"
                glow
                label="Habit completion today"
              />
              <div className="flex-1 min-w-0 space-y-2.5">
                {stats.topHabits.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">Add habits to build your streak.</p>
                ) : (
                  stats.topHabits.map((h) => (
                    <div key={h.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium">{h.name}</span>
                      <span className="rounded-full bg-[var(--surface-alt)] px-2 py-0.5 tabular-nums font-semibold text-emerald-400 shrink-0">
                        {h.current_streak}d
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </Link>
        </motion.div>

        {/* ROW 2 — HYDRATION (4 cols, liquid wave strictly in bottom 40%!) */}
        <motion.div {...cardAnim(3)} className="md:col-span-4">
          <Card className="relative overflow-hidden p-6 h-full flex flex-col justify-between gap-4">
            {visualWavePct > 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-700 ease-out"
                style={{
                  height: `${visualWavePct}%`,
                  background:
                    'linear-gradient(180deg, rgba(6, 182, 212, 0.16) 0%, rgba(14, 165, 233, 0.22) 100%)',
                }}
              >
                <svg
                  className="animate-wave absolute -top-2.5 left-0 h-3.5 w-[200%] text-cyan-400/25"
                  viewBox="0 0 1200 40"
                  preserveAspectRatio="none"
                >
                  <path
                    fill="currentColor"
                    d="M0,20 C150,0 300,40 450,20 C600,0 750,40 900,20 C1050,0 1150,40 1200,20 L1200,40 L0,40 Z"
                  />
                </svg>
              </div>
            )}

            <div className="relative flex items-center justify-between">
              <Link
                to="/wellness"
                className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                Hydration
              </Link>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/15 text-sky-400">
                <Droplets className="h-4 w-4" />
              </span>
            </div>

            <div className="relative flex items-end justify-between gap-3">
              <div>
                <p className="font-display text-3xl font-bold tabular-nums leading-none">
                  {formatWater(stats.todayWaterMl, unit)}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1.5 tabular-nums">
                  Goal {formatWater(waterGoal, unit)} · {stats.waterPct}%
                </p>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => void handleQuickWater()}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--glass-strong)] border border-sky-400/35 px-3.5 py-2 text-xs font-semibold text-sky-300 backdrop-blur-xl hover:bg-sky-500/20 transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> 250 ml
              </motion.button>
            </div>
          </Card>
        </motion.div>

        {/* ROW 2 — SLEEP (4 cols, 5-dot quality indicator + proper spacing!) */}
        <motion.div {...cardAnim(4)} className="md:col-span-4">
          <Link
            to="/wellness"
            className="relative overflow-hidden card-surface p-6 h-full flex flex-col justify-between gap-4"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-indigo-500/18 blur-2xl"
            />
            <div className="relative flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Sleep
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/18 text-indigo-300">
                <Moon className="h-4 w-4" />
              </span>
            </div>

            {stats.todaySleep ? (
              <div className="relative space-y-2.5">
                <FormattedSleep minutes={stats.todaySleep.duration_min} />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5" aria-label={`Quality ${stats.todaySleep.quality} of 5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span
                        key={n}
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor:
                            n <= stats.todaySleep!.quality ? '#818CF8' : 'var(--ring-track)',
                          boxShadow:
                            n <= stats.todaySleep!.quality ? '0 0 8px rgba(129,140,248,0.65)' : undefined,
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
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

        {/* ROW 3 — MOOD & ENERGY (4 cols) */}
        <motion.div {...cardAnim(5)} className="md:col-span-4">
          <Card className="p-6 h-full flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Mood & Energy
              </span>
              <button
                type="button"
                onClick={() => openQuickAdd('mood')}
                className="text-xs font-semibold text-sky-400 hover:underline cursor-pointer"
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
                    <span className="text-xs text-[var(--text-muted)] tabular-nums">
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

        {/* ROW 3 — STUDY & FOCUS (4 cols) */}
        <motion.div {...cardAnim(6)} className="md:col-span-4">
          <Card className="p-6 h-full flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Study & Focus
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-400">
                <Timer className="h-4 w-4" />
              </span>
            </div>

            <div className="space-y-2.5">
              <FormattedSleep minutes={stats.todayFocusMin} />
              <div className="h-2 rounded-full bg-[var(--ring-track)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[image:var(--grad-tasks)] transition-all duration-500"
                  style={{ width: `${Math.min(100, (stats.todayFocusMin / Math.max(1, studyGoal)) * 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-muted)] tabular-nums">
                  {stats.weekFocusHours}h this week
                </span>
                <Link
                  to="/tasks?tab=focus"
                  className="font-semibold text-[var(--accent-tasks)] hover:underline inline-flex items-center gap-1"
                >
                  Start Focus <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* ROW 3 — MONEY SNAPSHOT (4 cols) */}
        <motion.div {...cardAnim(7)} className="md:col-span-4">
          <Link
            to="/finance"
            className="card-surface p-6 h-full flex flex-col justify-between gap-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Money Snapshot
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/15 text-amber-400">
                <Wallet className="h-4 w-4" />
              </span>
            </div>

            <div className="space-y-2.5">
              <p className="font-display text-3xl font-bold tabular-nums leading-none">
                {formatMoney(stats.spentToday, currency)}
              </p>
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
              <p className="text-xs text-[var(--text-muted)] tabular-nums">
                {formatMoney(stats.spentMonth, currency)}
                {stats.monthBudget > 0 ? ` / ${formatMoney(stats.monthBudget, currency)} budget` : ' spent this month'}
              </p>
            </div>
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
