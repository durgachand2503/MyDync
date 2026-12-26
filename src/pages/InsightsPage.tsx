import { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useUserData } from '@/app/useUserData';
import {
  buildCorrelationInsights,
  calculateLifeScore,
  habitCompletionRatio,
  isHabitScheduledOnDate,
} from '@/lib/analytics';
import { currentMonthStr, shiftDateStr, toLocalDateStr, todayLocal } from '@/lib/dates';
import { formatMoney } from '@/lib/utils';
import { Card, SegmentedControl } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/charts/ProgressRing';
import { GlassTooltip } from '@/components/charts/GlassTooltip';

type RangeKey = '7' | '30' | '90' | '365';

export function InsightsPage() {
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

  const [range, setRange] = useState<RangeKey>('30');
  const today = todayLocal();
  const numDays = Number(range);
  const waterGoal = settings?.water_goal_ml ?? 2000;
  const sleepGoal = settings?.sleep_goal_min ?? 480;
  const studyGoal = settings?.study_goal_min ?? 120;
  const currency = profile?.currency ?? 'INR';

  const analytics = useMemo(() => {
    const series = [];
    const corrDays = [];
    const buildHabits = habits.filter((h) => h.type === 'build');

    for (let i = numDays - 1; i >= 0; i--) {
      const date = shiftDateStr(today, -i);
      const scheduled = buildHabits.filter((h) => isHabitScheduledOnDate(h, date));
      const hPct =
        scheduled.length > 0
          ? Math.round(
              (scheduled.reduce((a, h) => {
                const log = habitLogs.find((l) => l.habit_id === h.id && l.log_date === date);
                return a + habitCompletionRatio(h, log);
              }, 0) /
                scheduled.length) *
                100,
            )
          : null;

      const sleep = sleepLogs.find((s) => s.sleep_date === date);
      const nextDate = shiftDateStr(date, 1);
      const nextMoods = moodLogs.filter((m) => toLocalDateStr(new Date(m.logged_at)) === nextDate);
      const dayMoods = moodLogs.filter((m) => toLocalDateStr(new Date(m.logged_at)) === date);
      const waterMl = waterLogs
        .filter((w) => toLocalDateStr(new Date(w.logged_at)) === date)
        .reduce((a, b) => a + b.amount_ml, 0);
      const focusMin = Math.round(
        focusSessions
          .filter((s) => toLocalDateStr(new Date(s.started_at)) === date)
          .reduce((a, b) => a + b.duration_sec, 0) / 60,
      );
      const doneTasks = tasks.filter(
        (t) => t.completed_at && toLocalDateStr(new Date(t.completed_at)) === date,
      ).length;
      const avgEnergy =
        dayMoods.length > 0
          ? dayMoods.reduce((a, b) => a + b.energy, 0) / dayMoods.length
          : null;

      series.push({
        label: numDays <= 30 ? date.slice(5) : date.slice(2, 7),
        habits: hPct ?? 0,
        focusMin,
        sleepHours: sleep ? Number((sleep.duration_min / 60).toFixed(1)) : null,
      });

      corrDays.push({
        date,
        tasksCompleted: doneTasks,
        sleepMetGoal: sleep ? sleep.duration_min >= sleepGoal - 60 : null,
        waterMetGoal: waterMl > 0 ? waterMl >= waterGoal : null,
        highEnergy: avgEnergy !== null ? avgEnergy >= 4 : null,
        sleepHours: sleep ? sleep.duration_min / 60 : null,
        nextDayEnergy:
          nextMoods.length > 0
            ? nextMoods.reduce((a, b) => a + b.energy, 0) / nextMoods.length
            : null,
      });
    }

    // Today's Life Score breakdown
    const scheduledToday = buildHabits.filter((h) => isHabitScheduledOnDate(h, today));
    const habitPctToday =
      scheduledToday.length > 0
        ? (scheduledToday.reduce((a, h) => {
            const log = habitLogs.find((l) => l.habit_id === h.id && l.log_date === today);
            return a + habitCompletionRatio(h, log);
          }, 0) /
            scheduledToday.length) *
          100
        : null;
    const todaySleep = sleepLogs.find((s) => s.sleep_date === today);
    const todayWater = waterLogs
      .filter((w) => toLocalDateStr(new Date(w.logged_at)) === today)
      .reduce((a, b) => a + b.amount_ml, 0);
    const todayFocus = Math.round(
      focusSessions
        .filter((s) => toLocalDateStr(new Date(s.started_at)) === today)
        .reduce((a, b) => a + b.duration_sec, 0) / 60,
    );
    const dueToday = tasks.filter((t) => t.due_at && toLocalDateStr(new Date(t.due_at)) === today);
    const lifeScore = calculateLifeScore({
      habitCompletionPct: habitPctToday,
      sleepDurationMin: todaySleep?.duration_min ?? null,
      sleepGoalMin: sleepGoal,
      sleepQuality: todaySleep?.quality ?? null,
      hydrationMl: todayWater > 0 ? todayWater : null,
      waterGoalMl: waterGoal,
      focusMinutes: todayFocus > 0 ? todayFocus : null,
      studyGoalMin: studyGoal,
      tasksCompleted: dueToday.length > 0 ? dueToday.filter((t) => t.status === 'done').length : null,
      tasksDue: dueToday.length > 0 ? dueToday.length : null,
    });

    const insights = buildCorrelationInsights({ days: corrDays });

    // Weekly review summary
    const last7FocusHours = (
      focusSessions
        .filter((s) => toLocalDateStr(new Date(s.started_at)) >= shiftDateStr(today, -6))
        .reduce((a, b) => a + b.duration_sec, 0) / 3600
    ).toFixed(1);
    const bestStreak = habits.reduce((m, h) => Math.max(m, h.current_streak), 0);
    const month = currentMonthStr();
    const spentMonth = transactions
      .filter((t) => t.type === 'expense' && t.occurred_on.startsWith(month))
      .reduce((a, b) => a + b.amount_minor, 0);
    const budgetMonth = budgets.find((b) => b.month === month)?.total_minor ?? 0;

    return { series, lifeScore, insights, last7FocusHours, bestStreak, spentMonth, budgetMonth };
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
    numDays,
    today,
    waterGoal,
    sleepGoal,
    studyGoal,
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[1.75rem] font-bold tracking-tight">Insights</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Spot patterns across habits, sleep, hydration, focus, and spending.
          </p>
        </div>
        <SegmentedControl
          value={range}
          onChange={setRange}
          options={[
            { value: '7', label: '7d' },
            { value: '30', label: '30d' },
            { value: '90', label: '90d' },
            { value: '365', label: '365d' },
          ]}
        />
      </div>

      {/* Life Score Breakdown */}
      <Card className="p-6 flex flex-col md:flex-row items-center gap-6">
        <ProgressRing
          value={analytics.lifeScore.total}
          max={100}
          size={132}
          strokeWidth={11}
          color="#6366F1"
          gradientTo="#22D3EE"
          glow
          label="Life score"
        >
          <span className="font-display text-3xl font-extrabold tabular-nums">{analytics.lifeScore.total}</span>
          <span className="text-[11px] text-[var(--text-muted)]">Life score</span>
        </ProgressRing>

        <div className="flex-1 w-full space-y-2.5">
          <h2 className="text-base font-semibold">Today&apos;s breakdown</h2>
          {analytics.lifeScore.components.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              Log habits, sleep, water, focus, or due tasks to calculate your score. Missing items
              are excluded and weights rescale automatically.
            </p>
          ) : (
            <div className="space-y-2">
              {analytics.lifeScore.components.map((c) => (
                <div key={c.key} className="flex items-center gap-3 text-sm">
                  <span className="w-24 text-[var(--text-muted)]">{c.label}</span>
                  <div className="flex-1 h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--primary)]"
                      style={{ width: `${c.score}%` }}
                    />
                  </div>
                  <span className="w-16 text-right font-medium tabular-nums">
                    {c.score} ({Math.round(c.effectiveWeight)}%)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Weekly Review Snapshot */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">7-day focus total</p>
          <p className="text-2xl font-bold tabular-nums mt-1">{analytics.last7FocusHours}h</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Best active streak</p>
          <p className="text-2xl font-bold tabular-nums mt-1">{analytics.bestStreak} days</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Spend vs budget (month)</p>
          <p className="text-lg font-bold tabular-nums mt-1">
            {formatMoney(analytics.spentMonth, currency)}
            {analytics.budgetMonth > 0 ? ` / ${formatMoney(analytics.budgetMonth, currency)}` : ''}
          </p>
        </Card>
      </div>

      {/* Trend Chart */}
      <Card className="p-5 space-y-3">
        <h2 className="text-base font-semibold">Habit completion & focus trend ({range}d)</h2>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={analytics.series}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={11} axisLine={false} tickLine={false} />
              <YAxis stroke="var(--text-muted)" fontSize={11} axisLine={false} tickLine={false} width={32} />
              <Tooltip content={<GlassTooltip />} />
              <Line
                type="monotone"
                dataKey="habits"
                name="Habits %"
                stroke="#10B981"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="focusMin"
                name="Focus min"
                stroke="#818CF8"
                strokeWidth={2.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Plain-language correlation cards */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--primary)]" /> Correlation insights
        </h2>
        {analytics.insights.length === 0 ? (
          <Card className="p-5 text-sm text-[var(--text-muted)]">
            Correlation cards appear once you have at least 14 days of data (with at least 5 days in
            each comparison group). Keep logging daily!
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {analytics.insights.map((ins) => (
              <Card key={ins.id} className="p-5 space-y-1.5">
                <p className="text-sm font-semibold">{ins.title}</p>
                <p className="text-sm text-[var(--text-muted)]">{ins.message}</p>
                <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  Based on {ins.sampleSize} logged days · pattern only, not proof
                </p>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
