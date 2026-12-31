import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Droplets,
  Moon,
  SmilePlus,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { shiftDateStr, toLocalDateStr } from '@/lib/dates';
import { habitCompletionRatio, isHabitScheduledOnDate } from '@/lib/analytics';
import type { DiaryEntry, Habit, HabitLog, MoodLog, Task } from '@/types';
import { Card } from '@/components/ui/primitives';

interface DailyBriefingCardProps {
  today: string;
  habits: Habit[];
  habitLogs: HabitLog[];
  tasks: Task[];
  moodLogs: MoodLog[];
  diaryEntries: DiaryEntry[];
  waterPct: number;
}

export function DailyBriefingCard({
  today,
  habits,
  habitLogs,
  tasks,
  moodLogs,
  diaryEntries,
  waterPct,
}: DailyBriefingCardProps) {
  const dismissKey = `mydync-briefing-dismissed-${today}`;
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(dismissKey) === '1';
    } catch {
      return false;
    }
  });

  const hour = new Date().getHours();
  const isEvening = hour >= 18 || hour < 5;

  const summary = useMemo(() => {
    const yesterday = shiftDateStr(today, -1);
    const buildHabits = habits.filter((h) => !h.archived_at && h.type === 'build');
    const yScheduled = buildHabits.filter((h) => isHabitScheduledOnDate(h, yesterday));
    const yPct =
      yScheduled.length > 0
        ? Math.round(
            (yScheduled.reduce((acc, h) => {
              const log = habitLogs.find((l) => l.habit_id === h.id && l.log_date === yesterday);
              return acc + habitCompletionRatio(h, log);
            }, 0) /
              yScheduled.length) *
              100,
          )
        : null;

    const overdueTasks = tasks.filter(
      (t) => t.status !== 'done' && t.due_at && toLocalDateStr(new Date(t.due_at)) < today,
    );
    const topPriorities = tasks
      .filter((t) => t.status !== 'done')
      .sort((a, b) => {
        const rank = { high: 0, medium: 1, low: 2 };
        return rank[a.priority] - rank[b.priority];
      })
      .slice(0, 3);

    const hasMoodToday = moodLogs.some((m) => toLocalDateStr(new Date(m.logged_at)) === today);
    const hasDiaryToday = diaryEntries.some(
      (d) =>
        d.entry_date === today && (d.body_text.trim().length > 0 || d.title.trim().length > 0),
    );
    const waterDone = waterPct >= 100;

    return {
      yPct,
      overdueCount: overdueTasks.length,
      topPriorities,
      hasMoodToday,
      hasDiaryToday,
      waterDone,
    };
  }, [today, habits, habitLogs, tasks, moodLogs, diaryEntries, waterPct]);

  if (dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(dismissKey, '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <Card className="p-4 sm:px-5 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-[var(--primary)]/20 bg-[color-mix(in_srgb,var(--primary)_5%,var(--surface))]">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
          {isEvening ? <Moon className="h-4.5 w-4.5" /> : <Sun className="h-4.5 w-4.5" />}
        </span>

        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              {isEvening ? 'Evening Wind-Down' : 'Daily Briefing'}
            </h2>
            {!isEvening && summary.yPct !== null && (
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold font-num text-[var(--text-muted)]">
                Yesterday: {summary.yPct}% habits
              </span>
            )}
            {summary.overdueCount > 0 && (
              <Link
                to="/tasks"
                className="rounded-full bg-[var(--danger-soft)] px-2.5 py-0.5 text-[10px] font-semibold font-num text-[var(--danger)] hover:opacity-85 whitespace-nowrap"
              >
                {summary.overdueCount} overdue · needs attention
              </Link>
            )}
          </div>

          {isEvening ? (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <Link
                to="/wellness"
                className="inline-flex items-center gap-1.5 font-medium hover:text-[var(--primary)] transition-colors"
              >
                {summary.hasMoodToday ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-habits)]" />
                ) : (
                  <SmilePlus className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                )}
                Mood check-in
              </Link>
              <Link
                to="/wellness"
                className="inline-flex items-center gap-1.5 font-medium hover:text-[var(--primary)] transition-colors"
              >
                {summary.waterDone ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-habits)]" />
                ) : (
                  <Droplets className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                )}
                Hydration ({waterPct}%)
              </Link>
              <Link
                to="/diary"
                className="inline-flex items-center gap-1.5 font-medium hover:text-[var(--primary)] transition-colors"
              >
                {summary.hasDiaryToday ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-habits)]" />
                ) : (
                  <BookOpen className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                )}
                Diary reflection
              </Link>
            </div>
          ) : summary.topPriorities.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
              <span className="font-medium text-[var(--text)]">Top focus:</span>
              {summary.topPriorities.map((t) => (
                <Link
                  key={t.id}
                  to="/tasks"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text)] hover:border-[var(--primary)] max-w-[200px] truncate"
                >
                  <Circle className="h-2.5 w-2.5 shrink-0 text-[var(--primary)]" />
                  <span className="truncate">{t.title}</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              Clear slate today — pick one meaningful habit or focus block to lead your day.
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
        <Link
          to={isEvening ? '/diary' : '/tasks'}
          className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold hover:bg-[var(--surface-alt)] transition-colors whitespace-nowrap shadow-xs"
        >
          {isEvening ? 'Reflect' : 'Plan day'} <ArrowRight className="h-3 w-3" />
        </Link>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss daily briefing for today"
          className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </Card>
  );
}
