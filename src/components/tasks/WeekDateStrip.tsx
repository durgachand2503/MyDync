import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { shiftDateStr } from '@/lib/dates';
import type { Task } from '@/types';
import { toLocalDateStr } from '@/lib/dates';
import { cn } from '@/lib/utils';

interface WeekDateStripProps {
  selectedDate: string;
  today: string;
  tasks: Task[];
  onSelectDate: (date: string) => void;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Returns Monday of the week containing `dateStr` (YYYY-MM-DD) */
function startOfIsoWeek(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = dt.getDay(); // 0=Sun..6=Sat
  const offset = dow === 0 ? -6 : 1 - dow;
  return shiftDateStr(dateStr, offset);
}

export function WeekDateStrip({ selectedDate, today, tasks, onSelectDate }: WeekDateStripProps) {
  const weekStart = useMemo(() => startOfIsoWeek(selectedDate), [selectedDate]);

  const days = useMemo(() => {
    const counts = new Map<string, { total: number; done: number }>();
    for (const t of tasks) {
      if (!t.due_at || t.deleted_at) continue;
      const d = toLocalDateStr(new Date(t.due_at));
      const cur = counts.get(d) ?? { total: 0, done: 0 };
      cur.total += 1;
      if (t.status === 'done') cur.done += 1;
      counts.set(d, cur);
    }

    return Array.from({ length: 7 }, (_, i) => {
      const dateStr = shiftDateStr(weekStart, i);
      const [y, m, d] = dateStr.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const stats = counts.get(dateStr) ?? { total: 0, done: 0 };
      return {
        dateStr,
        label: WEEKDAY_SHORT[dt.getDay()],
        dayNum: d,
        monthShort: dt.toLocaleDateString(undefined, { month: 'short' }),
        total: stats.total,
        done: stats.done,
      };
    });
  }, [weekStart, tasks]);

  const monthHeading = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric',
    });
  }, [selectedDate]);

  return (
    <div className="card-surface p-3.5 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-base font-bold tracking-tight">{monthHeading}</h2>
          {selectedDate !== today && (
            <button
              type="button"
              onClick={() => onSelectDate(today)}
              className="rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--primary)] hover:brightness-105 cursor-pointer"
            >
              Today
            </button>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous week"
            onClick={() => onSelectDate(shiftDateStr(selectedDate, -7))}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/60 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next week"
            onClick={() => onSelectDate(shiftDateStr(selectedDate, 7))}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/60 text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {days.map((day) => {
          const active = day.dateStr === selectedDate;
          const isToday = day.dateStr === today;
          const allDone = day.total > 0 && day.done === day.total;
          return (
            <button
              key={day.dateStr}
              type="button"
              onClick={() => onSelectDate(day.dateStr)}
              aria-pressed={active}
              className={cn(
                'relative flex flex-col items-center justify-center rounded-[16px] py-2 sm:py-2.5 px-1 transition-colors cursor-pointer min-h-[58px]',
                active
                  ? 'text-[var(--primary-foreground)]'
                  : 'text-[var(--text)] hover:bg-[var(--surface-alt)]/75',
                !active && isToday && 'border border-[var(--primary)]/50',
              )}
            >
              {active && (
                <motion.span
                  layoutId="planner-active-day"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-[16px] bg-[image:var(--grad-primary)] shadow-sm"
                />
              )}
              <span
                className={cn(
                  'text-[10px] font-semibold uppercase tracking-wide',
                  active ? 'text-[var(--primary-foreground)]/85' : 'text-[var(--text-muted)]',
                )}
              >
                {day.label}
              </span>
              <span className="font-display text-base sm:text-lg font-bold font-num leading-tight mt-0.5">
                {day.dayNum}
              </span>
              <span className="flex items-center gap-0.5 h-2 mt-0.5">
                {day.total > 0 && (
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: active
                        ? 'var(--primary-foreground)'
                        : allDone
                          ? 'var(--accent-habits)'
                          : 'var(--accent-tasks)',
                      opacity: active ? 0.9 : 1,
                    }}
                    title={`${day.done}/${day.total} tasks completed`}
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
