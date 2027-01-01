import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'framer-motion';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Archive,
  ArchiveRestore,
  Award,
  Bell,
  Calendar,
  Check,
  EyeOff,
  Flame,
  GripVertical,
  LayoutGrid,
  List,
  Minus,
  Moon,
  Pencil,
  Plus,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Sun,
  Sunrise,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useUserData } from '@/app/useUserData';
import { db } from '@/db';
import {
  putAndQueue,
  restoreSoftDeleted,
  softDeleteAndQueue,
  unlockAchievementIfNew,
  upsertHabitLog,
} from '@/db/actions';
import { useUIStore } from '@/app/store';
import {
  calculateConsistencyStreak,
  habitCompletionRatio,
  isHabitScheduledOnDate,
} from '@/lib/analytics';
import { dayOfWeekFromDateStr, shiftDateStr, todayLocal } from '@/lib/dates';
import { uuid } from '@/lib/utils';
import type { Habit, HabitLog, HabitRoutine, HabitScheduleType, HabitType } from '@/types';
import { useSubmitGuard } from '@/hooks/useSubmitGuard';
import { Button, Card, Chip, Input, Label, Modal, Select, Textarea } from '@/components/ui/primitives';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { EmptyState, StreakBadge } from '@/features/home';
import { ProgressRing } from '@/components/ui/charts/ProgressRing';

const ROUTINES: Array<{
  key: HabitRoutine;
  label: string;
  icon: typeof Sunrise;
  tint: string;
}> = [
  { key: 'morning', label: 'Morning', icon: Sunrise, tint: '#F2A33A' },
  { key: 'afternoon', label: 'Afternoon', icon: Sun, tint: '#3AA7E8' },
  { key: 'evening', label: 'Evening', icon: Moon, tint: '#8B8BF5' },
  { key: 'anytime', label: 'Anytime', icon: Sparkles, tint: '#2FB67C' },
];

const HABIT_COLORS = [
  '#2FB67C',
  '#5B5BD6',
  '#3AA7E8',
  '#F2A33A',
  '#E5648B',
  '#8E4EC6',
  '#E5484D',
  '#14B8A6',
];

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function isHabitDoneForDay(habit: Habit, log?: HabitLog): boolean {
  if (habit.type === 'quit') return log?.status !== 'slipped';
  return Boolean(
    log &&
      (log.status === 'done' ||
        log.status === 'frozen' ||
        log.count >= habit.target_count),
  );
}

function getWeekStartDate(todayStr: string, weekStart: 0 | 1): string {
  const dow = dayOfWeekFromDateStr(todayStr);
  const delta = (dow - weekStart + 7) % 7;
  return shiftDateStr(todayStr, -delta);
}

function countCompletionsThisWeek(
  habit: Habit,
  logsForHabit: HabitLog[],
  todayStr: string,
  weekStart: 0 | 1,
): number {
  const start = getWeekStartDate(todayStr, weekStart);
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const d = shiftDateStr(start, i);
    if (d > todayStr) break;
    const log = logsForHabit.find((l) => l.log_date === d);
    if (habit.type === 'build' && isHabitDoneForDay(habit, log)) count += 1;
    if (habit.type === 'quit' && log?.status !== 'slipped' && d >= habit.start_date) count += 1;
  }
  return count;
}

function SevenDayStrip({
  habit,
  today,
  logsForHabit,
  onToggleDate,
  className = '',
}: {
  habit: Habit;
  today: string;
  logsForHabit: HabitLog[];
  onToggleDate: (dateStr: string) => void;
  className?: string;
}) {
  const accentColor = habit.color || '#2FB67C';
  const days = useMemo(() => {
    const out: Array<{
      date: string;
      label: string;
      state: 'done' | 'partial' | 'frozen' | 'slipped' | 'miss' | 'rest';
    }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = shiftDateStr(today, -i);
      const log = logsForHabit.find((l) => l.log_date === d);
      const dayLabel = WEEKDAY_LABELS[dayOfWeekFromDateStr(d)];
      if (!isHabitScheduledOnDate(habit, d)) {
        out.push({ date: d, label: dayLabel, state: 'rest' });
      } else if (log?.status === 'frozen') {
        out.push({ date: d, label: dayLabel, state: 'frozen' });
      } else if (habit.type === 'quit' && log?.status === 'slipped') {
        out.push({ date: d, label: dayLabel, state: 'slipped' });
      } else if (isHabitDoneForDay(habit, log)) {
        out.push({ date: d, label: dayLabel, state: 'done' });
      } else if (habit.target_count > 1 && (log?.count ?? 0) > 0) {
        out.push({ date: d, label: dayLabel, state: 'partial' });
      } else {
        out.push({ date: d, label: dayLabel, state: 'miss' });
      }
    }
    return out;
  }, [habit, logsForHabit, today]);

  return (
    <div className={`flex items-center gap-1.5 shrink-0 ${className}`} aria-label="Last 7 days (click to toggle)">
      {days.map((d) => {
        const isTodayDot = d.date === today;
        return (
          <button
            key={d.date}
            type="button"
            title={`${d.date} — click to toggle`}
            aria-label={`Toggle ${habit.name} on ${d.date}`}
            onClick={() => onToggleDate(d.date)}
            className="flex flex-col items-center gap-1 rounded-[6px] p-0.5 hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
          >
            <span
              className={`h-2.5 w-2.5 rounded-full transition-transform hover:scale-125 ${
                isTodayDot ? 'ring-2 ring-offset-1 ring-offset-[var(--surface)]' : ''
              }`}
              style={{
                backgroundColor:
                  d.state === 'done'
                    ? accentColor
                    : d.state === 'frozen'
                      ? 'var(--accent-wellness)'
                      : d.state === 'slipped'
                        ? 'var(--danger)'
                        : d.state === 'partial'
                          ? `color-mix(in srgb, ${accentColor} 45%, transparent)`
                          : d.state === 'rest'
                            ? 'transparent'
                            : 'var(--surface-alt)',
                border: d.state === 'rest' ? '1px dashed var(--border)' : undefined,
                ...(isTodayDot ? ({ '--tw-ring-color': accentColor } as React.CSSProperties) : {}),
              }}
            />
            <span
              className={`text-[9px] leading-none tabular-nums ${
                isTodayDot ? 'font-bold text-[var(--text)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {d.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function SortableHabitCard({
  habit,
  today,
  weekStart,
  logsForHabit,
  onToggleDate,
  onStepCount,
  onEdit,
  onArchive,
  onDelete,
}: {
  habit: Habit;
  today: string;
  weekStart: 0 | 1;
  logsForHabit: HabitLog[];
  onToggleDate: (dateStr: string) => void;
  onStepCount: (delta: number) => void;
  onEdit: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: habit.id });

  const todayLog = logsForHabit.find((l) => l.log_date === today);
  const scheduled = isHabitScheduledOnDate(habit, today);
  const isDone = isHabitDoneForDay(habit, todayLog);
  const isSlipped = habit.type === 'quit' && todayLog?.status === 'slipped';
  const isFrozen = todayLog?.status === 'frozen';
  const accentColor = habit.color || '#2FB67C';
  const countVal = todayLog?.count ?? 0;
  const countPct = habit.target_count > 1 ? Math.min(100, Math.round((countVal / habit.target_count) * 100)) : 0;
  const weeklyDone =
    habit.schedule_type === 'times_per_week'
      ? countCompletionsThisWeek(habit, logsForHabit, today, weekStart)
      : null;

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.7 : 1,
    zIndex: isDragging ? 20 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <Card className="group relative overflow-hidden p-4 pl-5 transition-all hover:border-[color-mix(in_srgb,var(--border)_50%,var(--text-muted))]">
        {/* Left accent stripe */}
        <span
          aria-hidden="true"
          className="absolute inset-y-3 left-0 w-1 rounded-r-full"
          style={{ backgroundColor: isSlipped ? 'var(--danger)' : accentColor, opacity: isDone || isSlipped ? 1 : 0.45 }}
        />

        <div className="flex items-center gap-3">
          {/* Drag handle */}
          <button
            type="button"
            aria-label={`Drag to reorder ${habit.name}`}
            className="text-[var(--text-muted)] opacity-50 hover:opacity-100 cursor-grab active:cursor-grabbing p-1 -ml-1 shrink-0 touch-none transition-opacity"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" />
          </button>

          {/* Tactile spring-animated completion toggle */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.86 }}
            onClick={() => onToggleDate(today)}
            aria-label={`Toggle ${habit.name}`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-150 cursor-pointer"
            style={
              isSlipped
                ? {
                    backgroundColor: 'var(--danger-soft)',
                    borderColor: 'var(--danger)',
                    color: 'var(--danger)',
                  }
                : isFrozen
                  ? {
                      backgroundColor: 'color-mix(in srgb, var(--accent-wellness) 18%, transparent)',
                      borderColor: 'var(--accent-wellness)',
                      color: 'var(--accent-wellness)',
                    }
                  : isDone
                    ? {
                        backgroundColor: accentColor,
                        borderColor: accentColor,
                        color: '#ffffff',
                        boxShadow: `0 4px 12px color-mix(in srgb, ${accentColor} 32%, transparent)`,
                      }
                    : {
                        borderColor: `color-mix(in srgb, ${accentColor} 45%, var(--border))`,
                        backgroundColor: `color-mix(in srgb, ${accentColor} 8%, transparent)`,
                        color: accentColor,
                      }
            }
          >
            {isSlipped ? (
              <ShieldAlert className="h-5 w-5" />
            ) : isFrozen ? (
              <Snowflake className="h-4.5 w-4.5" />
            ) : isDone ? (
              <Check className="h-5 w-5 stroke-[2.75]" />
            ) : habit.target_count > 1 ? (
              <span className="text-xs font-bold tabular-nums">+1</span>
            ) : null}
          </motion.button>

          {/* Name, meta, stepper & progress bar */}
          <div className="flex-1 min-w-0 space-y-1">
            <Link to={`/habits/${habit.id}`} className="block">
              <div className="flex flex-wrap items-center gap-2">
                <p
                  className={`font-semibold text-[15px] leading-snug truncate transition-colors ${
                    isDone && habit.type === 'build' ? 'text-[var(--text-muted)] line-through decoration-1' : ''
                  }`}
                >
                  {habit.name}
                </p>
                {habit.type === 'quit' && (
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--accent-diary)_14%,transparent)] text-[var(--accent-diary)] px-2 py-0.5 text-[10px] font-semibold">
                    Quit
                  </span>
                )}
                {!scheduled && (
                  <span className="rounded-full bg-[var(--surface-alt)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                    Rest day
                  </span>
                )}
                {isFrozen && (
                  <span className="rounded-full bg-[color-mix(in_srgb,var(--accent-wellness)_14%,transparent)] text-[var(--accent-wellness)] px-2 py-0.5 text-[10px] font-semibold">
                    Frozen
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[var(--text-muted)] mt-0.5">
                <span className="capitalize">
                  {habit.schedule_type === 'times_per_week'
                    ? `${weeklyDone ?? 0} / ${habit.times_per_week ?? 3} this week`
                    : habit.schedule_type === 'interval'
                      ? `Every ${habit.interval_days ?? 2} days`
                      : habit.schedule_type.replaceAll('_', ' ')}
                </span>
                {habit.reminder_times.length > 0 && (
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Bell className="h-3 w-3" /> {habit.reminder_times[0]}
                  </span>
                )}
                {habit.calendar_reminder && (
                  <span title="Included in .ics calendar feed" className="inline-flex items-center">
                    <Calendar className="h-3 w-3" />
                  </span>
                )}
                {isSlipped && <span className="text-[var(--danger)] font-medium">Slipped today</span>}
              </div>
            </Link>

            {habit.target_count > 1 && (
              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                <div className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-1 py-0.5">
                  <button
                    type="button"
                    aria-label={`Decrease ${habit.name} count`}
                    disabled={countVal <= 0}
                    onClick={() => onStepCount(-1)}
                    className="rounded-full p-1 text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-35 cursor-pointer"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="px-1.5 text-[11px] font-semibold tabular-nums">
                    {countVal} / {habit.target_count}
                    {habit.unit ? ` ${habit.unit}` : ''}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase ${habit.name} count`}
                    onClick={() => onStepCount(1)}
                    className="rounded-full p-1 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
                <div className="h-1.5 flex-1 max-w-[140px] rounded-full bg-[var(--surface-alt)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${countPct}%`, backgroundColor: accentColor }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Clickable 7-day strip (tablet & desktop) */}
          <SevenDayStrip
            habit={habit}
            today={today}
            logsForHabit={logsForHabit}
            onToggleDate={onToggleDate}
            className="hidden md:flex pr-1"
          />

          {/* Streak badge */}
          <StreakBadge count={habit.current_streak} className="hidden sm:inline-flex shrink-0" />

          {/* Actions */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit ${habit.name}`}
              className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer transition-colors"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onArchive}
              aria-label={`Archive ${habit.name}`}
              title="Archive habit"
              className="hidden sm:inline-flex rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer transition-colors"
            >
              <Archive className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete ${habit.name}`}
              className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Clickable 7-day strip on mobile phones */}
        <div className="md:hidden mt-3 pt-2.5 border-t border-[var(--border)] flex items-center justify-between gap-2">
          <SevenDayStrip
            habit={habit}
            today={today}
            logsForHabit={logsForHabit}
            onToggleDate={onToggleDate}
          />
          <StreakBadge count={habit.current_streak} className="sm:hidden shrink-0" />
        </div>
      </Card>
    </div>
  );
}

export function HabitsPage() {
  const { userId } = useAuth();
  const { profile, habits, habitLogs, settings } = useUserData();
  const { pushToast } = useUIStore();
  const today = todayLocal();
  const weekStart: 0 | 1 = profile?.week_start ?? 1;

  const archivedHabits = useLiveQuery(
    () =>
      userId
        ? db.habits
            .where('user_id')
            .equals(userId)
            .filter((h) => !h.deleted_at && Boolean(h.archived_at))
            .toArray()
        : [],
    [userId],
    [],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const [routineFilter, setRoutineFilter] = useState<'all' | HabitRoutine>('all');
  const [hideCompleted, setHideCompleted] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [slipTarget, setSlipTarget] = useState<{ habit: Habit; date: string } | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [type, setType] = useState<HabitType>('build');
  const [routine, setRoutine] = useState<HabitRoutine>('morning');
  const [color, setColor] = useState(HABIT_COLORS[0]);
  const [scheduleType, setScheduleType] = useState<HabitScheduleType>('daily');
  const [scheduleDays, setScheduleDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [timesPerWeek, setTimesPerWeek] = useState('3');
  const [intervalDays, setIntervalDays] = useState('2');
  const [targetCount, setTargetCount] = useState('1');
  const [unit, setUnit] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [calendarReminder, setCalendarReminder] = useState(false);
  const [notes, setNotes] = useState('');

  const summary = useMemo(() => {
    const scheduledToday = habits.filter((h) => h.type === 'build' && isHabitScheduledOnDate(h, today));
    const completedToday = scheduledToday.filter((h) =>
      isHabitDoneForDay(
        h,
        habitLogs.find((l) => l.habit_id === h.id && l.log_date === today),
      ),
    ).length;
    const sumRatio = scheduledToday.reduce((acc, h) => {
      const log = habitLogs.find((l) => l.habit_id === h.id && l.log_date === today);
      return acc + habitCompletionRatio(h, log);
    }, 0);
    const pct = scheduledToday.length > 0 ? Math.round((sumRatio / scheduledToday.length) * 100) : 0;
    const bestStreak = habits.reduce((max, h) => Math.max(max, h.current_streak), 0);
    const consistency = calculateConsistencyStreak(
      habits,
      habitLogs,
      today,
      settings?.consistency_threshold ?? 80,
    );

    const byRoutine: Record<HabitRoutine, { total: number; done: number }> = {
      morning: { total: 0, done: 0 },
      afternoon: { total: 0, done: 0 },
      evening: { total: 0, done: 0 },
      anytime: { total: 0, done: 0 },
    };
    for (const h of habits) {
      byRoutine[h.routine].total += 1;
      const log = habitLogs.find((l) => l.habit_id === h.id && l.log_date === today);
      if (isHabitDoneForDay(h, log)) byRoutine[h.routine].done += 1;
    }

    return {
      scheduledCount: scheduledToday.length,
      completedToday,
      pct,
      bestStreak,
      consistency,
      byRoutine,
    };
  }, [habits, habitLogs, settings, today]);

  const openCreateModal = () => {
    setEditingHabit(null);
    setName('');
    setType('build');
    setRoutine('morning');
    setColor(HABIT_COLORS[0]);
    setScheduleType('daily');
    setScheduleDays([0, 1, 2, 3, 4, 5, 6]);
    setTimesPerWeek('3');
    setIntervalDays('2');
    setTargetCount('1');
    setUnit('');
    setReminderTime('');
    setCalendarReminder(false);
    setNotes('');
    setModalOpen(true);
  };

  const openEditModal = (habit: Habit) => {
    setEditingHabit(habit);
    setName(habit.name);
    setType(habit.type);
    setRoutine(habit.routine);
    setColor(habit.color || HABIT_COLORS[0]);
    setScheduleType(habit.schedule_type);
    setScheduleDays(habit.schedule_days.length > 0 ? habit.schedule_days : [0, 1, 2, 3, 4, 5, 6]);
    setTimesPerWeek(String(habit.times_per_week ?? 3));
    setIntervalDays(String(habit.interval_days ?? 2));
    setTargetCount(String(habit.target_count));
    setUnit(habit.unit);
    setReminderTime(habit.reminder_times[0] ?? '');
    setCalendarReminder(habit.calendar_reminder);
    setNotes(habit.notes);
    setModalOpen(true);
  };

  const toggleWeekday = (dow: number) => {
    setScheduleDays((prev) => {
      if (prev.includes(dow)) {
        return prev.length > 1 ? prev.filter((d) => d !== dow) : prev;
      }
      return [...prev, dow].sort((a, b) => a - b);
    });
  };

  const habitGuard = useSubmitGuard();
  const busyHabitLogsRef = useRef(new Set<string>());

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !name.trim()) return;
    await habitGuard.run(async () => {
      const payloadDays = scheduleType === 'weekdays' ? scheduleDays : [0, 1, 2, 3, 4, 5, 6];
      const reminders = reminderTime ? [reminderTime] : [];

      if (editingHabit) {
        await putAndQueue('habits', {
          ...editingHabit,
          name: name.trim(),
          type,
          icon: type === 'quit' ? 'shield' : 'check-circle',
          color,
          routine,
          schedule_type: scheduleType,
          schedule_days: payloadDays,
          times_per_week: scheduleType === 'times_per_week' ? Math.max(1, Math.min(7, Number(timesPerWeek) || 3)) : null,
          interval_days: scheduleType === 'interval' ? Math.max(1, Number(intervalDays) || 2) : null,
          target_count: Math.max(1, Number(targetCount) || 1),
          unit: unit.trim(),
          reminder_times: reminders,
          calendar_reminder: calendarReminder,
          notes: notes.trim(),
        });
        pushToast({ title: 'Habit updated', variant: 'success' });
      } else {
        const now = new Date().toISOString();
        await putAndQueue('habits', {
          id: uuid(),
          user_id: userId,
          name: name.trim(),
          type,
          icon: type === 'quit' ? 'shield' : 'check-circle',
          color,
          routine,
          sort_order: habits.length,
          schedule_type: scheduleType,
          schedule_days: payloadDays,
          times_per_week: scheduleType === 'times_per_week' ? Math.max(1, Math.min(7, Number(timesPerWeek) || 3)) : null,
          interval_days: scheduleType === 'interval' ? Math.max(1, Number(intervalDays) || 2) : null,
          target_count: Math.max(1, Number(targetCount) || 1),
          unit: unit.trim(),
          reminder_times: reminders,
          calendar_reminder: calendarReminder,
          notes: notes.trim(),
          start_date: today,
          archived_at: null,
          current_streak: 0,
          longest_streak: 0,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        });
        void unlockAchievementIfNew(userId, 'first_habit');
        pushToast({ title: 'Habit created', variant: 'success' });
      }

      setEditingHabit(null);
      setModalOpen(false);
    });
  };

  const handleToggleDate = async (habit: Habit, dateStr: string) => {
    if (!userId) return;
    const lockKey = `${habit.id}:${dateStr}`;
    if (busyHabitLogsRef.current.has(lockKey)) return;
    busyHabitLogsRef.current.add(lockKey);
    try {
      const existing = habitLogs.find((l) => l.habit_id === habit.id && l.log_date === dateStr);

      if (habit.type === 'quit') {
        const slipped = existing?.status === 'slipped';
        if (slipped) {
          await upsertHabitLog({
            userId,
            habit,
            logDate: dateStr,
            count: 1,
            status: 'done',
          });
          pushToast({ title: `Marked clean for ${dateStr}` });
        } else {
          // Ask confirmation so a mis-click never wipes a long quit streak!
          setSlipTarget({ habit, date: dateStr });
        }
        return;
      }

      if (habit.target_count > 1 && dateStr === today) {
        const nextCount = (existing?.count ?? 0) >= habit.target_count ? 0 : (existing?.count ?? 0) + 1;
        await upsertHabitLog({
          userId,
          habit,
          logDate: dateStr,
          count: nextCount,
          status: nextCount >= habit.target_count ? 'done' : 'skipped',
        });
      } else {
        const done = existing?.status === 'done' || (existing?.count ?? 0) >= habit.target_count;
        await upsertHabitLog({
          userId,
          habit,
          logDate: dateStr,
          count: done ? 0 : habit.target_count,
          status: done ? 'skipped' : 'done',
        });
      }
    } finally {
      busyHabitLogsRef.current.delete(lockKey);
    }
  };

  const handleConfirmSlip = async () => {
    if (!userId || !slipTarget) return;
    await upsertHabitLog({
      userId,
      habit: slipTarget.habit,
      logDate: slipTarget.date,
      count: 0,
      status: 'slipped',
    });
    setSlipTarget(null);
    pushToast({ title: 'Slip recorded. Reset and keep going.' });
  };

  const handleStepCount = async (habit: Habit, delta: number) => {
    if (!userId) return;
    const existing = habitLogs.find((l) => l.habit_id === habit.id && l.log_date === today);
    const nextCount = Math.max(0, (existing?.count ?? 0) + delta);
    await upsertHabitLog({
      userId,
      habit,
      logDate: today,
      count: nextCount,
      status: nextCount >= habit.target_count ? 'done' : 'skipped',
    });
  };

  const handleArchive = async (habit: Habit) => {
    await putAndQueue('habits', { ...habit, archived_at: new Date().toISOString() });
    pushToast({
      title: `Archived "${habit.name}"`,
      undoLabel: 'Undo',
      onUndo: () => void putAndQueue('habits', { ...habit, archived_at: null }),
    });
  };

  const handleRestore = async (habit: Habit) => {
    await putAndQueue('habits', { ...habit, archived_at: null });
    pushToast({ title: `Restored "${habit.name}"`, variant: 'success' });
  };

  const handleDelete = async (habit: Habit) => {
    const ok = await confirmAction({
      title: 'Delete habit?',
      description: `"${habit.name}" and its streak view will be removed. You can undo right after.`,
      confirmLabel: 'Delete habit',
      variant: 'danger',
    });
    if (!ok) return;
    await softDeleteAndQueue('habits', habit.id);
    pushToast({
      title: `Deleted "${habit.name}"`,
      undoLabel: 'Undo',
      onUndo: () => void restoreSoftDeleted('habits', habit.id),
    });
  };

  const handleDragEnd = async (routineKey: HabitRoutine, event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const list = habits.filter((h) => h.routine === routineKey);
    const oldIdx = list.findIndex((h) => h.id === active.id);
    const newIdx = list.findIndex((h) => h.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;
    const reordered = arrayMove(list, oldIdx, newIdx);
    const baseOffset = ROUTINES.findIndex((r) => r.key === routineKey) * 1000;
    await Promise.all(
      reordered.map((h, i) => putAndQueue('habits', { ...h, sort_order: baseOffset + i })),
    );
  };

  const visibleRoutines = ROUTINES.filter(
    (r) => (routineFilter === 'all' || r.key === routineFilter) && summary.byRoutine[r.key].total > 0,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[1.75rem] font-bold tracking-tight">Habits</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Build daily momentum and protect your streaks. Click any dot to backfill a day.
          </p>
        </div>
        <Button onClick={openCreateModal} className="bg-[image:var(--grad-habits)] shadow-[0_6px_20px_-6px_rgba(16,185,129,0.55)]">
          <Plus className="h-4 w-4" /> New habit
        </Button>
      </div>

      {habits.length === 0 && archivedHabits.length === 0 ? (
        <EmptyState
          icon={<Flame className="h-6 w-6 text-[var(--accent-habits)]" />}
          title="No habits yet"
          description="Create your first daily habit to start tracking streaks, routines, and heatmaps."
          actionLabel="Create habit"
          onAction={openCreateModal}
        />
      ) : (
        <>
          {/* Summary Hero Card */}
          <Card className="p-5 sm:p-6">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex items-center gap-4 shrink-0">
                <ProgressRing
                  value={summary.pct}
                  max={100}
                  size={100}
                  strokeWidth={9}
                  color="#10B981"
                  gradientTo="#14B8A6"
                  glow
                  label="Today's habit completion"
                />
                <div>
                  <p className="text-xs font-medium text-[var(--text-muted)]">Today&apos;s progress</p>
                  <p className="text-xl font-bold tabular-nums mt-0.5">
                    {summary.completedToday} / {summary.scheduledCount} done
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {summary.pct === 100 && summary.scheduledCount > 0
                      ? 'Perfect day!'
                      : `${Math.max(0, summary.scheduledCount - summary.completedToday)} remaining`}
                  </p>
                </div>
              </div>

              <div className="flex-1 w-full grid grid-cols-3 gap-3 md:pl-6 md:border-l md:border-[var(--border)]">
                <div className="rounded-[16px] bg-[var(--surface-alt)] px-3.5 py-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                    <Flame className="h-3.5 w-3.5 text-[var(--accent-finance)]" />
                    <span>Consistency</span>
                  </div>
                  <p className="text-xl font-bold tabular-nums mt-1">{summary.consistency}d</p>
                </div>
                <div className="rounded-[16px] bg-[var(--surface-alt)] px-3.5 py-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                    <Award className="h-3.5 w-3.5 text-[var(--accent-habits)]" />
                    <span>Best streak</span>
                  </div>
                  <p className="text-xl font-bold tabular-nums mt-1">{summary.bestStreak}d</p>
                </div>
                <div className="rounded-[16px] bg-[var(--surface-alt)] px-3.5 py-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                    <Snowflake className="h-3.5 w-3.5 text-[var(--accent-wellness)]" />
                    <span>Freezes</span>
                  </div>
                  <p className="text-xl font-bold tabular-nums mt-1">{settings?.freeze_balance ?? 0}</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Chip
                active={routineFilter === 'all'}
                accent="var(--accent-habits)"
                onClick={() => setRoutineFilter('all')}
              >
                All ({habits.length})
              </Chip>
              {ROUTINES.map(({ key, label }) => {
                const counts = summary.byRoutine[key];
                if (counts.total === 0) return null;
                return (
                  <Chip
                    key={key}
                    active={routineFilter === key}
                    accent="var(--accent-habits)"
                    onClick={() => setRoutineFilter(key)}
                  >
                    {label} · {counts.done}/{counts.total}
                  </Chip>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/65 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                    viewMode === 'list' ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs' : 'text-[var(--text-muted)]'
                  }`}
                >
                  <List className="h-3.5 w-3.5" /> List
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Weekly grid view"
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                    viewMode === 'grid' ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs' : 'text-[var(--text-muted)]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> Week
                </button>
              </div>
              <Chip
                active={hideCompleted}
                accent="var(--primary)"
                onClick={() => setHideCompleted((v) => !v)}
              >
                <EyeOff className="h-3.5 w-3.5" /> Hide done
              </Chip>
              {archivedHabits.length > 0 && (
                <Chip
                  active={showArchived}
                  accent="var(--text-muted)"
                  onClick={() => setShowArchived((v) => !v)}
                >
                  <Archive className="h-3.5 w-3.5" /> Archived ({archivedHabits.length})
                </Chip>
              )}
            </div>
          </div>

          {/* Week Matrix Grid View */}
          {viewMode === 'grid' && (
            <Card className="p-4 sm:p-5 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="py-2 pr-3 text-xs font-semibold text-[var(--text-muted)]">Habit</th>
                    {Array.from({ length: 7 }, (_, i) => shiftDateStr(today, i - 6)).map((d) => (
                      <th
                        key={d}
                        className={`py-2 px-1 text-center text-[11px] font-num ${
                          d === today ? 'font-bold text-[var(--primary)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        <div>{WEEKDAY_LABELS[dayOfWeekFromDateStr(d)]}</div>
                        <div className="text-[10px] opacity-75">{d.slice(8)}</div>
                      </th>
                    ))}
                    <th className="py-2 pl-3 text-right text-xs font-semibold text-[var(--text-muted)]">
                      Streak
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {habits.map((h) => (
                    <tr key={h.id} className="hover:bg-[var(--surface-alt)]/40 transition-colors">
                      <td className="py-2.5 pr-3">
                        <Link
                          to={`/habits/${h.id}`}
                          className="text-sm font-semibold hover:text-[var(--primary)] truncate block max-w-[180px]"
                        >
                          {h.name}
                        </Link>
                      </td>
                      {Array.from({ length: 7 }, (_, i) => shiftDateStr(today, i - 6)).map((d) => {
                        const log = habitLogs.find((l) => l.habit_id === h.id && l.log_date === d);
                        const done = isHabitDoneForDay(h, log);
                        const accent = h.color || '#10B981';
                        return (
                          <td key={d} className="py-2.5 px-1 text-center">
                            <button
                              type="button"
                              aria-label={`Toggle ${h.name} on ${d}`}
                              onClick={() => void handleToggleDate(h, d)}
                              className="mx-auto flex h-7 w-7 items-center justify-center rounded-full border transition-all cursor-pointer active:scale-90"
                              style={{
                                backgroundColor: done ? accent : 'transparent',
                                borderColor: done ? accent : 'var(--border-strong)',
                                color: done ? '#fff' : 'transparent',
                              }}
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={2.75} />
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-2.5 pl-3 text-right">
                        <StreakBadge count={h.current_streak} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {/* Routine sections */}
          <div className={viewMode === 'grid' ? 'hidden' : 'space-y-6'}>
            {visibleRoutines.map(({ key, label, icon: Icon, tint }) => {
              const allInRoutine = habits.filter((h) => h.routine === key);
              const list = hideCompleted
                ? allInRoutine.filter((h) => {
                    const log = habitLogs.find((l) => l.habit_id === h.id && l.log_date === today);
                    return !isHabitDoneForDay(h, log);
                  })
                : allInRoutine;
              if (hideCompleted && list.length === 0) return null;
              const counts = summary.byRoutine[key];
              return (
                <section key={key} className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-[10px]"
                        style={{
                          backgroundColor: `color-mix(in srgb, ${tint} 16%, transparent)`,
                          color: tint,
                        }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <h2 className="text-sm font-semibold">{label}</h2>
                    </div>
                    <span className="rounded-full bg-[var(--surface-alt)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                      {counts.done} / {counts.total} done
                    </span>
                  </div>

                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={(e) => void handleDragEnd(key, e)}
                  >
                    <SortableContext
                      items={list.map((h) => h.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-2.5">
                        {list.map((habit) => (
                          <SortableHabitCard
                            key={habit.id}
                            habit={habit}
                            today={today}
                            weekStart={weekStart}
                            logsForHabit={habitLogs.filter((l) => l.habit_id === habit.id)}
                            onToggleDate={(d) => void handleToggleDate(habit, d)}
                            onStepCount={(delta) => void handleStepCount(habit, delta)}
                            onEdit={() => openEditModal(habit)}
                            onArchive={() => void handleArchive(habit)}
                            onDelete={() => void handleDelete(habit)}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                </section>
              );
            })}
          </div>

          {/* Archived habits */}
          {showArchived && archivedHabits.length > 0 && (
            <section className="space-y-2.5 pt-4 border-t border-[var(--border)]">
              <h2 className="text-sm font-semibold text-[var(--text-muted)] flex items-center gap-2">
                <Archive className="h-4 w-4" /> Archived habits
              </h2>
              <div className="space-y-2">
                {archivedHabits.map((h) => (
                  <Card key={h.id} className="p-4 flex items-center justify-between gap-3 opacity-80">
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{h.name}</p>
                      <p className="text-xs text-[var(--text-muted)] capitalize">
                        {h.routine} · longest streak {h.longest_streak}d
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button size="sm" variant="secondary" onClick={() => void handleRestore(h)}>
                        <ArchiveRestore className="h-3.5 w-3.5" /> Restore
                      </Button>
                      <button
                        type="button"
                        aria-label={`Delete ${h.name}`}
                        onClick={() => void handleDelete(h)}
                        className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* New / Edit Habit Modal */}
      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editingHabit ? 'Edit habit' : 'New habit'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <Label htmlFor="hb-name">Name</Label>
            <Input
              id="hb-name"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Read 20 pages"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="hb-type">Type</Label>
              <Select id="hb-type" value={type} onChange={(e) => setType(e.target.value as HabitType)}>
                <option value="build">Build (do it)</option>
                <option value="quit">Quit (avoid it)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="hb-routine">Routine</Label>
              <Select
                id="hb-routine"
                value={routine}
                onChange={(e) => setRoutine(e.target.value as HabitRoutine)}
              >
                {ROUTINES.map((r) => (
                  <option key={r.key} value={r.key}>{r.label}</option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label>Color</Label>
            <div className="flex items-center gap-2">
              {HABIT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Select color ${hex}`}
                  aria-pressed={color === hex}
                  onClick={() => setColor(hex)}
                  className={`h-7 w-7 rounded-full transition-transform cursor-pointer ${
                    color === hex ? 'ring-2 ring-offset-2 ring-[var(--text)] scale-110' : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label htmlFor="hb-sched">Schedule</Label>
              <Select
                id="hb-sched"
                value={scheduleType}
                onChange={(e) => setScheduleType(e.target.value as HabitScheduleType)}
              >
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays</option>
                <option value="times_per_week">Times/wk</option>
                <option value="interval">Every N days</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="hb-target">Target</Label>
              <Input
                id="hb-target"
                type="number"
                min={1}
                value={targetCount}
                onChange={(e) => setTargetCount(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="hb-unit">Unit</Label>
              <Input
                id="hb-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="pages"
              />
            </div>
          </div>

          {scheduleType === 'weekdays' && (
            <div>
              <Label>Active days</Label>
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAY_LABELS.map((lbl, idx) => {
                  const active = scheduleDays.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleWeekday(idx)}
                      className={`h-9 rounded-[10px] text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'text-white'
                          : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]'
                      }`}
                      style={active ? { backgroundColor: color } : undefined}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {scheduleType === 'times_per_week' && (
            <div>
              <Label htmlFor="hb-tpw">Times per week</Label>
              <Input
                id="hb-tpw"
                type="number"
                min={1}
                max={7}
                value={timesPerWeek}
                onChange={(e) => setTimesPerWeek(e.target.value)}
              />
            </div>
          )}

          {scheduleType === 'interval' && (
            <div>
              <Label htmlFor="hb-int">Repeat every N days</Label>
              <Input
                id="hb-int"
                type="number"
                min={1}
                value={intervalDays}
                onChange={(e) => setIntervalDays(e.target.value)}
              />
            </div>
          )}

          {/* Reminder & Calendar feed */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-[var(--border)]">
            <div>
              <Label htmlFor="hb-rem">Reminder time (optional)</Label>
              <Input
                id="hb-rem"
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--text-muted)] sm:pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={calendarReminder}
                onChange={(e) => setCalendarReminder(e.target.checked)}
                className="h-4 w-4 accent-[var(--primary)]"
              />
              Include in <code>.ics</code> calendar feed
            </label>
          </div>

          <div>
            <Label htmlFor="hb-notes">Notes (optional)</Label>
            <Textarea
              id="hb-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Cue, reminder, or why this matters..."
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={habitGuard.saving} style={{ backgroundColor: color }}>
              {habitGuard.saving ? 'Saving...' : editingHabit ? 'Save changes' : 'Create habit'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Quit-habit slip confirmation modal */}
      <Modal
        open={Boolean(slipTarget)}
        onOpenChange={(open) => {
          if (!open) setSlipTarget(null);
        }}
        title="Log a slip?"
        description={
          slipTarget
            ? `Recording a slip for "${slipTarget.habit.name}" on ${slipTarget.date} resets your current streak. Your longest streak (${slipTarget.habit.longest_streak}d) stays saved.`
            : undefined
        }
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => setSlipTarget(null)}>Cancel</Button>
          <Button variant="danger" onClick={() => void handleConfirmSlip()}>
            Yes, log slip
          </Button>
        </div>
      </Modal>
    </div>
  );
}
