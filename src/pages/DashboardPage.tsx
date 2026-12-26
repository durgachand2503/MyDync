import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Droplets,
  Flame,
  Moon,
  Plus,
  Smile,
  Sparkles,
  Timer,
  Wallet,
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
  formatDurationMin,
  formatLongDate,
  getGreeting,
  toLocalDateStr,
  todayLocal,
} from '@/lib/dates';
import { formatMoney, formatWater } from '@/lib/utils';
import { Button, Card } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/charts/ProgressRing';
import { StreakBadge } from '@/components/cards/CommonCards';

const MOOD_EMOJIS = ['', '😞', '😕', '😐', '🙂', '😄'];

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
    // Habits scheduled today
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

    // Focus / study minutes today & last 7 days
    const todayFocusSec = focusSessions
      .filter((s) => toLocalDateStr(new Date(s.started_at)) === today)
      .reduce((acc, s) => acc + s.duration_sec, 0);
    const weekStart = Date.now() - 6 * 24 * 60 * 60 * 1000;
    const weekFocusSec = focusSessions
      .filter((s) => new Date(s.started_at).getTime() >= weekStart)
      .reduce((acc, s) => acc + s.duration_sec, 0);

    // Hydration today
    const todayWaterMl = waterLogs
      .filter((w) => toLocalDateStr(new Date(w.logged_at)) === today)
      .reduce((acc, w) => acc + w.amount_ml, 0);

    // Latest sleep
    const latestSleep = [...sleepLogs].sort((a, b) => b.sleep_date.localeCompare(a.sleep_date))[0];
    const todaySleep = sleepLogs.find((s) => s.sleep_date === today) ?? latestSleep;

    // Today's mood logs
    const todayMoods = moodLogs
      .filter((m) => toLocalDateStr(new Date(m.logged_at)) === today)
      .sort((a, b) => b.logged_at.localeCompare(a.logged_at));

    // Tasks due today or upcoming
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

    // Money snapshot
    const spentToday = transactions
      .filter((t) => t.type === 'expense' && t.occurred_on === today)
      .reduce((acc, t) => acc + t.amount_minor, 0);
    const spentMonth = transactions
      .filter((t) => t.type === 'expense' && t.occurred_on.startsWith(month))
      .reduce((acc, t) => acc + t.amount_minor, 0);
    const monthBudget = budgets.find((b) => b.month === month)?.total_minor ?? 0;

    // Life Score (Spec Section 11)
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

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-[var(--text-muted)]">{formatLongDate()}</p>
          <h1 className="text-[2rem] font-bold tracking-tight leading-tight">
            {getGreeting()}, {profile?.display_name || 'friend'}
          </h1>
        </div>

        <Link
          to="/insights"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--surface-alt)] transition-colors"
        >
          <Sparkles className="h-4 w-4 text-[var(--primary)]" />
          <span>Life score</span>
          <span className="font-bold tabular-nums text-[var(--primary)]">
            {stats.lifeScore.components.length > 0 ? stats.lifeScore.total : '—'}
          </span>
        </Link>
      </div>

      {/* Main layout: 3-column card grid + right-hand Today panel on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* Today Habit Ring */}
          <Link to="/habits" className="card-surface p-5 flex items-center gap-4 hover:border-[var(--accent-habits)] transition-colors">
            <ProgressRing
              value={stats.habitPct}
              max={100}
              size={84}
              strokeWidth={8}
              color="var(--accent-habits)"
              label="Habit completion today"
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--text-muted)]">Today&apos;s habits</p>
              <p className="text-lg font-bold mt-0.5 tabular-nums">
                {stats.scheduledCount === 0 ? 'None yet' : `${stats.habitPct}% done`}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                {stats.scheduledCount} scheduled today
              </p>
            </div>
          </Link>

          {/* Streaks card */}
          <Link to="/habits" className="card-surface p-5 flex flex-col justify-between gap-3 hover:border-[var(--accent-habits)] transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">Consistency</span>
              <StreakBadge count={stats.consistencyStreak} />
            </div>
            {stats.topHabits.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">Add habits to build your first streak.</p>
            ) : (
              <div className="space-y-1.5">
                {stats.topHabits.map((h) => (
                  <div key={h.id} className="flex items-center justify-between text-sm">
                    <span className="truncate">{h.name}</span>
                    <span className="text-xs font-semibold tabular-nums text-[var(--accent-habits)]">
                      {h.current_streak}d
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Link>

          {/* Study / Focus card */}
          <Link to="/tasks?tab=focus" className="card-surface p-5 flex flex-col justify-between gap-3 hover:border-[var(--accent-tasks)] transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">Study & focus</span>
              <Timer className="h-4 w-4 text-[var(--accent-tasks)]" />
            </div>
            <div>
              <p className="text-2xl font-bold tabular-nums">
                {formatDurationMin(stats.todayFocusMin)}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                of {formatDurationMin(studyGoal)} goal · {stats.weekFocusHours}h this week
              </p>
            </div>
            <div className="h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent-tasks)] transition-all"
                style={{ width: `${Math.min(100, (stats.todayFocusMin / Math.max(1, studyGoal)) * 100)}%` }}
              />
            </div>
          </Link>

          {/* Hydration card with 1-click +250 ml */}
          <Card className="p-5 flex items-center gap-4">
            <ProgressRing
              value={stats.todayWaterMl}
              max={waterGoal}
              size={84}
              strokeWidth={8}
              color="var(--accent-wellness)"
              label="Hydration today"
            >
              <Droplets className="h-4 w-4 text-[var(--accent-wellness)] mb-0.5" />
              <span className="text-xs font-bold tabular-nums">
                {Math.min(999, Math.round((stats.todayWaterMl / waterGoal) * 100))}%
              </span>
            </ProgressRing>
            <div className="flex-1 min-w-0">
              <Link to="/wellness" className="text-xs font-medium text-[var(--text-muted)] hover:underline">
                Hydration
              </Link>
              <p className="text-base font-bold tabular-nums mt-0.5">
                {formatWater(stats.todayWaterMl, unit)}
              </p>
              <p className="text-xs text-[var(--text-muted)] tabular-nums">
                Goal {formatWater(waterGoal, unit)}
              </p>
              <Button size="sm" variant="secondary" className="mt-2" onClick={() => void handleQuickWater()}>
                <Plus className="h-3.5 w-3.5" /> 250 ml
              </Button>
            </div>
          </Card>

          {/* Mood & energy card */}
          <Card className="p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">Mood & energy</span>
              <Smile className="h-4 w-4 text-[var(--accent-wellness)]" />
            </div>
            {stats.latestMood ? (
              <div className="flex items-center gap-3">
                <span className="text-3xl leading-none">{MOOD_EMOJIS[stats.latestMood.mood]}</span>
                <div>
                  <p className="text-sm font-semibold tabular-nums">
                    Mood {stats.latestMood.mood}/5 · Energy {stats.latestMood.energy}/5
                  </p>
                  <p className="text-xs text-[var(--text-muted)] truncate">
                    {stats.latestMood.note || 'Latest check-in today'}
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <p className="text-sm text-[var(--text-muted)]">No check-in yet today.</p>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-2"
                  onClick={() => openQuickAdd('mood')}
                >
                  Log mood
                </Button>
              </div>
            )}
          </Card>

          {/* Sleep card */}
          <Link to="/wellness" className="card-surface p-5 flex flex-col justify-between gap-3 hover:border-[var(--accent-wellness)] transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">Sleep</span>
              <Moon className="h-4 w-4 text-[var(--accent-wellness)]" />
            </div>
            {stats.todaySleep ? (
              <div>
                <p className="text-2xl font-bold tabular-nums">
                  {formatDurationMin(stats.todaySleep.duration_min)}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                  Quality {stats.todaySleep.quality}/5 · {stats.todaySleep.sleep_date}
                </p>
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">Log last night&apos;s sleep in Wellness.</p>
            )}
          </Link>

          {/* Money snapshot */}
          <Link to="/finance" className="card-surface p-5 flex flex-col justify-between gap-3 sm:col-span-2 xl:col-span-3 hover:border-[var(--accent-finance)] transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">Money snapshot</span>
              <Wallet className="h-4 w-4 text-[var(--accent-finance)]" />
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-2xl font-bold tabular-nums">
                  {formatMoney(stats.spentToday, currency)}
                  <span className="text-sm font-normal text-[var(--text-muted)] ml-1.5">spent today</span>
                </p>
              </div>
              <p className="text-sm text-[var(--text-muted)] tabular-nums">
                {formatMoney(stats.spentMonth, currency)}
                {stats.monthBudget > 0 ? ` / ${formatMoney(stats.monthBudget, currency)} this month` : ' this month'}
              </p>
            </div>
            {stats.monthBudget > 0 && (
              <div className="h-2.5 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, (stats.spentMonth / stats.monthBudget) * 100)}%`,
                    backgroundColor:
                      stats.spentMonth >= stats.monthBudget
                        ? 'var(--danger)'
                        : stats.spentMonth >= stats.monthBudget * 0.8
                          ? 'var(--accent-finance)'
                          : 'var(--accent-habits)',
                  }}
                />
              </div>
            )}
          </Link>
        </div>

        {/* Right-hand "Today" panel */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Today&apos;s agenda</h2>
            <Link to="/tasks" className="text-xs font-medium text-[var(--primary)] hover:underline">
              View all
            </Link>
          </div>
          {stats.upcomingTasks.length === 0 ? (
            <div className="text-center py-6 space-y-2">
              <Flame className="h-6 w-6 mx-auto text-[var(--text-muted)] opacity-50" />
              <p className="text-sm text-[var(--text-muted)]">You&apos;re all caught up.</p>
              <Button size="sm" variant="secondary" onClick={() => openQuickAdd('task')}>
                Add a task
              </Button>
            </div>
          ) : (
            <ul className="space-y-2">
              {stats.upcomingTasks.map((task) => (
                <li
                  key={task.id}
                  className="flex items-start gap-2.5 rounded-[14px] border border-[var(--border)] px-3 py-2.5 hover:bg-[var(--surface-alt)] transition-colors"
                >
                  <button
                    type="button"
                    aria-label={`Mark ${task.title} complete`}
                    onClick={() => userId && void toggleTaskComplete(userId, task)}
                    className="mt-0.5 text-[var(--text-muted)] hover:text-[var(--accent-tasks)] cursor-pointer"
                  >
                    {task.status === 'done' ? (
                      <CheckCircle2 className="h-4.5 w-4.5 text-[var(--accent-habits)]" />
                    ) : (
                      <Circle className="h-4.5 w-4.5" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{task.title}</p>
                    <p className="text-xs text-[var(--text-muted)] capitalize">
                      {task.priority} priority
                      {task.due_at
                        ? ` · ${new Date(task.due_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                        : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between">
            <Link to="/diary" className="text-xs font-medium text-[var(--accent-diary)] hover:underline">
              Open today&apos;s diary →
            </Link>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              Lvl {profile?.level ?? 1}
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
}
