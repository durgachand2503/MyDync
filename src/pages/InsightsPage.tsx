import { useMemo, useState } from 'react';
import { Repeat, Sparkles, Clock, Share2, TrendingUp, Wallet } from 'lucide-react';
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
import { currentMonthStr, formatReadableDate, shiftDateStr, toLocalDateStr, todayLocal } from '@/lib/dates';
import { formatMoney } from '@/lib/utils';
import { useUIStore } from '@/store';
import { THEMES } from '@/themes/themes';
import { Button, Card, SegmentedControl } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/charts/ProgressRing';
import { GlassTooltip } from '@/components/charts/GlassTooltip';
import { WeeklyReportModal, type WeeklyReportData } from '@/components/cards/WeeklyReportModal';
import { WeeklyReviewModal } from '@/components/cards/WeeklyReviewModal';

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
    categories,
    budgets,
  } = useUserData();
  const { themeWorld } = useUIStore();

  const [range, setRange] = useState<RangeKey>('30');
  const [reportOpen, setReportOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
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

    // Actionable smart insights (works immediately even on newer accounts)
    const smartHighlights: Array<{ id: string; title: string; detail: string; icon: 'sleep' | 'focus' | 'spend' }> = [];

    // 1. Sleep vs Habits comparison across logged days
    const sleepGood: number[] = [];
    const sleepShort: number[] = [];
    for (const day of series) {
      if (day.sleepHours === null) continue;
      if (day.sleepHours >= sleepGoal / 60 - 0.5) sleepGood.push(day.habits);
      else sleepShort.push(day.habits);
    }
    if (sleepGood.length >= 2 && sleepShort.length >= 2) {
      const avgGood = Math.round(sleepGood.reduce((a, b) => a + b, 0) / sleepGood.length);
      const avgShort = Math.round(sleepShort.reduce((a, b) => a + b, 0) / sleepShort.length);
      const diff = avgGood - avgShort;
      smartHighlights.push({
        id: 'sleep-habits',
        icon: 'sleep',
        title: diff >= 0 ? `Habits jump +${diff}% after solid sleep` : 'Habit rhythm stays steady regardless of sleep',
        detail: `Avg ${avgGood}% habit completion on well-rested days vs ${avgShort}% on shorter nights.`,
      });
    }

    // 2. Peak focus hour bucket
    const hourBuckets = [0, 0, 0, 0]; // Morning, Afternoon, Evening, Night
    const bucketNames = ['Morning (5–12)', 'Afternoon (12–17)', 'Evening (17–21)', 'Night (21–5)'];
    for (const s of focusSessions) {
      const h = new Date(s.started_at).getHours();
      const idx = h >= 5 && h < 12 ? 0 : h >= 12 && h < 17 ? 1 : h >= 17 && h < 21 ? 2 : 3;
      hourBuckets[idx] += s.duration_sec;
    }
    const peakIdx = hourBuckets.indexOf(Math.max(...hourBuckets));
    if (hourBuckets[peakIdx] > 0) {
      const peakMins = Math.round(hourBuckets[peakIdx] / 60);
      smartHighlights.push({
        id: 'peak-focus',
        icon: 'focus',
        title: `Peak focus window: ${bucketNames[peakIdx]}`,
        detail: `You logged ${peakMins} min of deep focus in this window — protect it for hard work.`,
      });
    }

    // 3. Top spending category this month
    const byCat = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type !== 'expense' || !tx.occurred_on.startsWith(month)) continue;
      const key = tx.category_id ?? 'other';
      byCat.set(key, (byCat.get(key) ?? 0) + tx.amount_minor);
    }
    if (byCat.size > 0 && spentMonth > 0) {
      const [topId, topMinor] = Array.from(byCat.entries()).sort((a, b) => b[1] - a[1])[0];
      const topName = categories.find((c) => c.id === topId)?.name ?? 'Other';
      const pct = Math.round((topMinor / spentMonth) * 100);
      smartHighlights.push({
        id: 'top-spend',
        icon: 'spend',
        title: `Top spend category: ${topName} (${pct}%)`,
        detail: `${formatMoney(topMinor, currency)} of ${formatMoney(spentMonth, currency)} spent this month.`,
      });
    }

    // 7-day Weekly Report card data
    const weekStart = shiftDateStr(today, -6);
    const last7HabitDays = [];
    for (let i = 6; i >= 0; i--) {
      const d = shiftDateStr(today, -i);
      const sched = buildHabits.filter((h) => isHabitScheduledOnDate(h, d));
      if (sched.length === 0) continue;
      last7HabitDays.push(
        (sched.reduce((a, h) => {
          const l = habitLogs.find((x) => x.habit_id === h.id && x.log_date === d);
          return a + habitCompletionRatio(h, l);
        }, 0) /
          sched.length) *
          100,
      );
    }
    const weekHabitAvgPct =
      last7HabitDays.length > 0
        ? Math.round(last7HabitDays.reduce((a, b) => a + b, 0) / last7HabitDays.length)
        : 0;
    const weekWaterTotal = waterLogs
      .filter((w) => toLocalDateStr(new Date(w.logged_at)) >= weekStart)
      .reduce((a, b) => a + b.amount_ml, 0);
    const weekSleeps = sleepLogs.filter((s) => s.sleep_date >= weekStart);
    const weekSleepAvgHours =
      weekSleeps.length > 0
        ? (weekSleeps.reduce((a, b) => a + b.duration_min, 0) / weekSleeps.length / 60).toFixed(1)
        : null;
    const weekTasksDone = tasks.filter(
      (t) => t.completed_at && toLocalDateStr(new Date(t.completed_at)) >= weekStart,
    ).length;
    const weekSpentMinor = transactions
      .filter((t) => t.type === 'expense' && t.occurred_on >= weekStart)
      .reduce((a, b) => a + b.amount_minor, 0);

    const reportData: WeeklyReportData = {
      displayName: profile?.display_name || 'Friend',
      themeName: THEMES[themeWorld].name,
      dateRange: `${formatReadableDate(weekStart)} – ${formatReadableDate(today)}`,
      lifeScore: lifeScore.total,
      habitAvgPct: weekHabitAvgPct,
      focusHours: last7FocusHours,
      bestStreak,
      waterAvgMl: Math.round(weekWaterTotal / 7),
      sleepAvgHours: weekSleepAvgHours,
      spentLabel: formatMoney(weekSpentMinor, currency),
      tasksDone: weekTasksDone,
    };

    return {
      series,
      lifeScore,
      insights,
      smartHighlights,
      reportData,
      last7FocusHours,
      bestStreak,
      spentMonth,
      budgetMonth,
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
    categories,
    budgets,
    numDays,
    today,
    waterGoal,
    sleepGoal,
    studyGoal,
    currency,
    profile?.display_name,
    themeWorld,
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
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={() => setReviewOpen(true)}>
            <Repeat className="h-3.5 w-3.5" /> Weekly review
          </Button>
          <Button variant="outline" size="sm" onClick={() => setReportOpen(true)}>
            <Share2 className="h-3.5 w-3.5" /> Report card
          </Button>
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

      {/* Actionable Highlights */}
      {analytics.smartHighlights.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[var(--primary)]" /> Actionable highlights
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {analytics.smartHighlights.map((h) => (
              <Card key={h.id} className="p-4.5 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)] shrink-0">
                    {h.icon === 'focus' ? (
                      <Clock className="h-3.5 w-3.5" />
                    ) : h.icon === 'spend' ? (
                      <Wallet className="h-3.5 w-3.5" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <p className="text-sm font-semibold leading-snug">{h.title}</p>
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{h.detail}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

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

      <WeeklyReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        data={analytics.reportData}
      />
      <WeeklyReviewModal open={reviewOpen} onClose={() => setReviewOpen(false)} />
    </div>
  );
}
