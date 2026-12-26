import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
  Award,
  Check,
  Flame,
  GripVertical,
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
import { useAuth } from '@/app/AuthContext';
import { useUserData } from '@/app/useUserData';
import {
  putAndQueue,
  restoreSoftDeleted,
  softDeleteAndQueue,
  unlockAchievementIfNew,
  upsertHabitLog,
} from '@/db/actions';
import { useUIStore } from '@/store';
import {
  calculateConsistencyStreak,
  habitCompletionRatio,
  isHabitScheduledOnDate,
} from '@/lib/analytics';
import { dayOfWeekFromDateStr, shiftDateStr, todayLocal } from '@/lib/dates';
import { uuid } from '@/lib/utils';
import type { Habit, HabitLog, HabitRoutine, HabitScheduleType, HabitType } from '@/types';
import { Button, Card, Chip, Input, Label, Modal, Select, Textarea } from '@/components/ui/primitives';
import { EmptyState, StreakBadge } from '@/components/cards/CommonCards';
import { ProgressRing } from '@/components/charts/ProgressRing';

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

function SortableHabitCard({
  habit,
  today,
  logsForHabit,
  onToggle,
  onEdit,
  onDelete,
}: {
  habit: Habit;
  today: string;
  logsForHabit: HabitLog[];
  onToggle: () => void;
  onEdit: () => void;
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

  const last7 = useMemo(() => {
    const out: Array<{ date: string; label: string; state: 'done' | 'partial' | 'frozen' | 'slipped' | 'miss' | 'rest' }> = [];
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
        out.push({ date: d, label: dayLabel, state: habit.type === 'quit' && !log && d > habit.start_date ? 'done' : 'done' });
      } else if (habit.target_count > 1 && (log?.count ?? 0) > 0) {
        out.push({ date: d, label: dayLabel, state: 'partial' });
      } else {
        out.push({ date: d, label: dayLabel, state: 'miss' });
      }
    }
    return out;
  }, [habit, logsForHabit, today]);

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.7 : 1,
    zIndex: isDragging ? 20 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <Card className="group relative overflow-hidden p-4 pl-5 transition-all hover:border-[color-mix(in_srgb,var(--border)_50%,var(--text-muted))]">
        {/* Subtle left accent bar */}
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

          {/* Tactile completion toggle */}
          <button
            type="button"
            onClick={onToggle}
            aria-label={`Toggle ${habit.name}`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-150 active:scale-90 cursor-pointer"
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
          </button>

          {/* Name, meta & progress bar */}
          <Link to={`/habits/${habit.id}`} className="flex-1 min-w-0 space-y-1">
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

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[var(--text-muted)]">
              <span className="capitalize">
                {habit.schedule_type === 'times_per_week'
                  ? `${habit.times_per_week ?? 3}× per week`
                  : habit.schedule_type === 'interval'
                    ? `Every ${habit.interval_days ?? 2} days`
                    : habit.schedule_type.replaceAll('_', ' ')}
              </span>
              {habit.target_count > 1 && (
                <span className="tabular-nums font-medium" style={{ color: isDone ? accentColor : undefined }}>
                  {countVal} / {habit.target_count}
                  {habit.unit ? ` ${habit.unit}` : ''}
                </span>
              )}
              {isSlipped && <span className="text-[var(--danger)] font-medium">Slipped today</span>}
            </div>

            {habit.target_count > 1 && (
              <div className="h-1.5 max-w-[200px] rounded-full bg-[var(--surface-alt)] overflow-hidden mt-1">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${countPct}%`, backgroundColor: accentColor }}
                />
              </div>
            )}
          </Link>

          {/* 7-day mini history strip (tablet & desktop) */}
          <div
            className="hidden md:flex items-center gap-1.5 pr-1 shrink-0"
            aria-label="Last 7 days"
          >
            {last7.map((d) => {
              const isTodayDot = d.date === today;
              return (
                <div key={d.date} className="flex flex-col items-center gap-1" title={d.date}>
                  <span
                    className={`h-2.5 w-2.5 rounded-full transition-colors ${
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
                      ...(isTodayDot ? { '--tw-ring-color': accentColor } as React.CSSProperties : {}),
                    }}
                  />
                  <span
                    className={`text-[9px] leading-none tabular-nums ${
                      isTodayDot ? 'font-bold text-[var(--text)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>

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
              onClick={onDelete}
              aria-label={`Delete ${habit.name}`}
              className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function HabitsPage() {
  const { userId } = useAuth();
  const { habits, habitLogs, settings } = useUserData();
  const { pushToast } = useUIStore();
  const today = todayLocal();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const [routineFilter, setRoutineFilter] = useState<'all' | HabitRoutine>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !name.trim()) return;
    const payloadDays = scheduleType === 'weekdays' ? scheduleDays : [0, 1, 2, 3, 4, 5, 6];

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
        reminder_times: [],
        calendar_reminder: false,
        notes: notes.trim(),
        start_date: today,
        archived_at: null,
        current_streak: 0,
        longest_streak: 0,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      });
      await unlockAchievementIfNew(userId, 'first_habit');
      pushToast({ title: 'Habit created', variant: 'success' });
    }

    setEditingHabit(null);
    setModalOpen(false);
  };

  const handleToggleHabit = async (habit: Habit) => {
    if (!userId) return;
    const existing = habitLogs.find((l) => l.habit_id === habit.id && l.log_date === today);
    if (habit.type === 'quit') {
      const slipped = existing?.status === 'slipped';
      await upsertHabitLog({
        userId,
        habit,
        logDate: today,
        count: slipped ? 1 : 0,
        status: slipped ? 'done' : 'slipped',
      });
      pushToast({ title: slipped ? 'Marked clean day' : 'Slip recorded' });
      return;
    }

    if (habit.target_count > 1) {
      const nextCount = (existing?.count ?? 0) >= habit.target_count ? 0 : (existing?.count ?? 0) + 1;
      await upsertHabitLog({
        userId,
        habit,
        logDate: today,
        count: nextCount,
        status: nextCount >= habit.target_count ? 'done' : 'skipped',
      });
    } else {
      const done = existing?.status === 'done';
      await upsertHabitLog({
        userId,
        habit,
        logDate: today,
        count: done ? 0 : 1,
        status: done ? 'skipped' : 'done',
      });
    }
  };

  const handleDelete = async (habit: Habit) => {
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
            Build daily momentum and protect your streaks.
          </p>
        </div>
        <Button onClick={openCreateModal} style={{ backgroundColor: 'var(--accent-habits)' }}>
          <Plus className="h-4 w-4" /> New habit
        </Button>
      </div>

      {habits.length === 0 ? (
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
                  size={96}
                  strokeWidth={9}
                  color="var(--accent-habits)"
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

          {/* Routine filter pills */}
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

          {/* Routine sections */}
          <div className="space-y-6">
            {visibleRoutines.map(({ key, label, icon: Icon, tint }) => {
              const list = habits.filter((h) => h.routine === key);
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
                            logsForHabit={habitLogs.filter((l) => l.habit_id === habit.id)}
                            onToggle={() => void handleToggleHabit(habit)}
                            onEdit={() => openEditModal(habit)}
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
            <Button type="submit" style={{ backgroundColor: color }}>
              {editingHabit ? 'Save changes' : 'Create habit'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
