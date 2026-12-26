import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Snowflake } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { useUserData } from '@/app/useUserData';
import { putAndQueue, upsertHabitLog } from '@/db/actions';
import { useUIStore } from '@/store';
import { habitCompletionRatio, isHabitScheduledOnDate } from '@/lib/analytics';
import { shiftDateStr, todayLocal } from '@/lib/dates';
import { Button, Card } from '@/components/ui/primitives';
import { HabitHeatmap, StreakBadge } from '@/components/cards/CommonCards';

export function HabitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { userId } = useAuth();
  const { habits, habitLogs, settings } = useUserData();
  const { pushToast } = useUIStore();
  const today = todayLocal();

  const habit = habits.find((h) => h.id === id);

  const stats = useMemo(() => {
    if (!habit) return null;
    const logsForHabit = habitLogs.filter((l) => l.habit_id === habit.id);
    const rate = (days: number) => {
      let scheduled = 0;
      let score = 0;
      for (let i = 0; i < days; i++) {
        const d = shiftDateStr(today, -i);
        if (!isHabitScheduledOnDate(habit, d)) continue;
        scheduled += 1;
        const log = logsForHabit.find((l) => l.log_date === d);
        score += habitCompletionRatio(habit, log);
      }
      return scheduled > 0 ? Math.round((score / scheduled) * 100) : 0;
    };

    const heatmapCells: Array<{ date: string; ratio: number; status?: string }> = [];
    for (let i = 111; i >= 0; i--) {
      const date = shiftDateStr(today, -i);
      const log = logsForHabit.find((l) => l.log_date === date);
      heatmapCells.push({
        date,
        ratio: habitCompletionRatio(habit, log),
        status: log?.status,
      });
    }

    return {
      rates: [
        { label: '7 days', value: rate(7) },
        { label: '30 days', value: rate(30) },
        { label: '90 days', value: rate(90) },
        { label: '365 days', value: rate(365) },
      ],
      heatmapCells,
    };
  }, [habit, habitLogs, today]);

  if (!habit || !stats) {
    return (
      <div className="space-y-4">
        <Link to="/habits" className="inline-flex items-center gap-1.5 text-sm text-[var(--primary)] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to habits
        </Link>
        <Card className="p-8 text-center text-sm text-[var(--text-muted)]">Habit not found.</Card>
      </div>
    );
  }

  const applyFreezeToday = async () => {
    if (!userId || !settings || settings.freeze_balance <= 0) {
      pushToast({ title: 'No streak freezes left this month', variant: 'danger' });
      return;
    }
    await upsertHabitLog({
      userId,
      habit,
      logDate: today,
      count: habit.target_count,
      status: 'frozen',
    });
    await putAndQueue('user_settings', {
      ...settings,
      freeze_balance: Math.max(0, settings.freeze_balance - 1),
    });
    pushToast({ title: 'Streak freeze applied for today', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <Link to="/habits" className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        <ArrowLeft className="h-4 w-4" /> Back to habits
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[1.75rem] font-bold tracking-tight">{habit.name}</h1>
          <p className="text-sm text-[var(--text-muted)] capitalize">
            {habit.routine} · {habit.type} · {habit.schedule_type.replaceAll('_', ' ')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StreakBadge count={habit.current_streak} />
          <Button variant="outline" size="sm" onClick={() => void applyFreezeToday()}>
            <Snowflake className="h-3.5 w-3.5 text-[var(--accent-wellness)]" />
            Freeze ({settings?.freeze_balance ?? 0})
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Current streak</p>
          <p className="text-2xl font-bold tabular-nums mt-1">{habit.current_streak}d</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Longest streak</p>
          <p className="text-2xl font-bold tabular-nums mt-1">{habit.longest_streak}d</p>
        </Card>
        {stats.rates.slice(0, 2).map((r) => (
          <Card key={r.label} className="p-4">
            <p className="text-xs text-[var(--text-muted)]">{r.label}</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{r.value}%</p>
          </Card>
        ))}
      </div>

      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Activity heatmap</h2>
          <span className="text-xs text-[var(--text-muted)]">Last 16 weeks</span>
        </div>
        <HabitHeatmap cells={stats.heatmapCells} color={habit.color || 'var(--accent-habits)'} />
      </Card>

      <div className="grid grid-cols-2 gap-3">
        {stats.rates.slice(2).map((r) => (
          <Card key={r.label} className="p-4">
            <p className="text-xs text-[var(--text-muted)]">Completion ({r.label})</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{r.value}%</p>
          </Card>
        ))}
      </div>

      {habit.notes && (
        <Card className="p-5">
          <h2 className="text-sm font-semibold mb-1.5">Notes</h2>
          <p className="text-sm text-[var(--text-muted)] whitespace-pre-wrap">{habit.notes}</p>
        </Card>
      )}
    </div>
  );
}
