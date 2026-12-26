import { useState } from 'react';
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
import { Check, Flame, GripVertical, Plus, ShieldAlert, Trash2 } from 'lucide-react';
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
import { isHabitScheduledOnDate } from '@/lib/analytics';
import { todayLocal } from '@/lib/dates';
import { uuid } from '@/lib/utils';
import type { Habit, HabitRoutine, HabitScheduleType, HabitType } from '@/types';
import { Button, Card, Input, Label, Modal, Select, Textarea } from '@/components/ui/primitives';
import { EmptyState, StreakBadge } from '@/components/cards/CommonCards';

const ROUTINES: Array<{ key: HabitRoutine; label: string }> = [
  { key: 'morning', label: 'Morning' },
  { key: 'afternoon', label: 'Afternoon' },
  { key: 'evening', label: 'Evening' },
  { key: 'anytime', label: 'Anytime' },
];

function SortableHabitCard({
  habit,
  isDone,
  logStatus,
  scheduled,
  countText,
  onToggle,
  onDelete,
}: {
  habit: Habit;
  isDone: boolean;
  logStatus?: string;
  scheduled: boolean;
  countText: string | null;
  onToggle: () => void;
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

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.65 : 1,
    zIndex: isDragging ? 20 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <Card className="p-4 flex items-center gap-3 hover:border-[var(--accent-habits)] transition-colors">
        <button
          type="button"
          aria-label={`Drag to reorder ${habit.name}`}
          className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-grab active:cursor-grabbing p-1 -ml-1 shrink-0 touch-none"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggle}
          aria-label={`Toggle ${habit.name}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border transition-all cursor-pointer"
          style={
            habit.type === 'quit' && logStatus === 'slipped'
              ? { backgroundColor: 'var(--danger-soft)', borderColor: 'var(--danger)', color: 'var(--danger)' }
              : isDone
                ? { backgroundColor: 'var(--accent-habits)', borderColor: 'var(--accent-habits)', color: '#fff' }
                : { borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)', color: 'var(--text-muted)' }
          }
        >
          {habit.type === 'quit' && logStatus === 'slipped' ? (
            <ShieldAlert className="h-5 w-5" />
          ) : isDone ? (
            <Check className="h-5 w-5" />
          ) : (
            <span className="text-xs font-bold tabular-nums">
              {habit.target_count > 1 ? `+1` : ''}
            </span>
          )}
        </button>

        <Link to={`/habits/${habit.id}`} className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold truncate">{habit.name}</p>
            {habit.type === 'quit' && (
              <span className="rounded-full bg-[var(--surface-alt)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                Quit
              </span>
            )}
            {!scheduled && (
              <span className="text-[10px] text-[var(--text-muted)]">(Rest day)</span>
            )}
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {countText ?? habit.schedule_type.replaceAll('_', ' ')}
            {logStatus === 'frozen' ? ' · Frozen' : ''}
            {logStatus === 'slipped' ? ' · Slipped today' : ''}
          </p>
        </Link>

        <StreakBadge count={habit.current_streak} className="hidden sm:inline-flex" />

        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${habit.name}`}
          className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </Card>
    </div>
  );
}

export function HabitsPage() {
  const { userId } = useAuth();
  const { habits, habitLogs } = useUserData();
  const { pushToast } = useUIStore();
  const today = todayLocal();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<HabitType>('build');
  const [routine, setRoutine] = useState<HabitRoutine>('morning');
  const [scheduleType, setScheduleType] = useState<HabitScheduleType>('daily');
  const [targetCount, setTargetCount] = useState('1');
  const [unit, setUnit] = useState('');
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setName('');
    setType('build');
    setRoutine('morning');
    setScheduleType('daily');
    setTargetCount('1');
    setUnit('');
    setNotes('');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !name.trim()) return;
    const now = new Date().toISOString();
    await putAndQueue('habits', {
      id: uuid(),
      user_id: userId,
      name: name.trim(),
      type,
      icon: type === 'quit' ? 'shield' : 'check-circle',
      color: type === 'quit' ? '#E5648B' : '#2FB67C',
      routine,
      sort_order: habits.length,
      schedule_type: scheduleType,
      schedule_days: [0, 1, 2, 3, 4, 5, 6],
      times_per_week: scheduleType === 'times_per_week' ? 3 : null,
      interval_days: scheduleType === 'interval' ? 2 : null,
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
    resetForm();
    setModalOpen(false);
    pushToast({ title: 'Habit created', variant: 'success' });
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[1.75rem] font-bold tracking-tight">Habits</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Build daily momentum and protect your streaks.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)} style={{ backgroundColor: 'var(--accent-habits)' }}>
          <Plus className="h-4 w-4" /> New habit
        </Button>
      </div>

      {habits.length === 0 ? (
        <EmptyState
          icon={<Flame className="h-6 w-6 text-[var(--accent-habits)]" />}
          title="No habits yet"
          description="Create your first daily habit to start tracking streaks and heatmaps."
          actionLabel="Create habit"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="space-y-6">
          {ROUTINES.map(({ key, label }) => {
            const list = habits.filter((h) => h.routine === key);
            if (list.length === 0) return null;
            return (
              <section key={key} className="space-y-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] px-1">
                  {label}
                </h2>
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={(e) => void handleDragEnd(key, e)}
                >
                  <SortableContext
                    items={list.map((h) => h.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-2">
                      {list.map((habit) => {
                        const log = habitLogs.find(
                          (l) => l.habit_id === habit.id && l.log_date === today,
                        );
                        const scheduled = isHabitScheduledOnDate(habit, today);
                        const isDone =
                          habit.type === 'quit'
                            ? log?.status !== 'slipped'
                            : log?.status === 'done' || (log?.count ?? 0) >= habit.target_count;
                        const countText =
                          habit.target_count > 1
                            ? `${log?.count ?? 0} / ${habit.target_count}${habit.unit ? ` ${habit.unit}` : ''}`
                            : null;

                        return (
                          <SortableHabitCard
                            key={habit.id}
                            habit={habit}
                            isDone={isDone}
                            logStatus={log?.status}
                            scheduled={scheduled}
                            countText={countText}
                            onToggle={() => void handleToggleHabit(habit)}
                            onDelete={() => void handleDelete(habit)}
                          />
                        );
                      })}
                    </div>
                  </SortableContext>
                </DndContext>
              </section>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onOpenChange={setModalOpen} title="New habit">
        <form onSubmit={handleCreate} className="space-y-4">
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
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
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
            <Button type="submit">Create habit</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
