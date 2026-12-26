import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Circle,
  Flame,
  ListTodo,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Habit, HabitLog, Subject, Task } from '@/types';
import { isHabitScheduledOnDate } from '@/lib/analytics';
import { parseNaturalTask } from '@/lib/tasks';
import { toLocalDateStr } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/primitives';

type TaskFilter = 'all' | 'todo' | 'done';

interface TasksHabitsColumnProps {
  selectedDate: string;
  tasks: Task[];
  subjects: Subject[];
  selectedSubjectId: string;
  habits: Habit[];
  habitLogs: HabitLog[];
  onQuickAddTask: (raw: string) => Promise<void>;
  onToggleTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onFocusTask: (task: Task) => void;
  onToggleHabit: (habit: Habit) => void;
}

const PRIO_COLOR = {
  high: 'var(--danger)',
  medium: 'var(--accent-finance)',
  low: 'var(--text-muted)',
};

export function TasksHabitsColumn({
  selectedDate,
  tasks,
  subjects,
  selectedSubjectId,
  habits,
  habitLogs,
  onQuickAddTask,
  onToggleTask,
  onDeleteTask,
  onFocusTask,
  onToggleHabit,
}: TasksHabitsColumnProps) {
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [draft, setDraft] = useState('');

  const naturalHint = useMemo(() => {
    if (!draft.trim()) return null;
    const p = parseNaturalTask(draft);
    return p.dueAt || p.priority ? p : null;
  }, [draft]);

  const filteredTasks = useMemo(() => {
    const prioRank = { high: 0, medium: 1, low: 2 };
    return tasks
      .filter((t) => {
        if (t.deleted_at) return false;
        if (selectedSubjectId && t.subject_id !== selectedSubjectId) return false;
        // Include tasks for selectedDate OR undated inbox/todo tasks
        const dueDate = t.due_at ? toLocalDateStr(new Date(t.due_at)) : null;
        if (dueDate && dueDate !== selectedDate) return false;
        if (filter === 'todo') return t.status !== 'done';
        if (filter === 'done') return t.status === 'done';
        return true;
      })
      .sort((a, b) => {
        if (a.status === 'done' && b.status !== 'done') return 1;
        if (b.status === 'done' && a.status !== 'done') return -1;
        return prioRank[a.priority] - prioRank[b.priority];
      });
  }, [tasks, selectedDate, selectedSubjectId, filter]);

  const dayHabits = useMemo(() => {
    const byHabit = new Map<string, HabitLog>();
    for (const l of habitLogs) {
      if (!l.deleted_at && l.log_date === selectedDate) {
        byHabit.set(l.habit_id, l);
      }
    }
    return habits
      .filter((h) => !h.archived_at && h.type === 'build' && isHabitScheduledOnDate(h, selectedDate))
      .map((h) => {
        const log = byHabit.get(h.id);
        const done = log?.status === 'done' || (log?.count ?? 0) >= h.target_count;
        return { habit: h, done };
      });
  }, [habits, habitLogs, selectedDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    await onQuickAddTask(draft.trim());
    setDraft('');
  };

  return (
    <Card className="p-4 sm:p-5 flex flex-col gap-4 h-full">
      {/* Header + Sliding filter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--accent-tasks)_18%,transparent)] text-[var(--accent-tasks)]">
            <ListTodo className="h-3.5 w-3.5" />
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">
            Tasks & Habits
          </h3>
        </div>

        <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/70 p-0.5">
          {(['all', 'todo', 'done'] as const).map((k) => {
            const active = filter === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={cn(
                  'relative rounded-full px-2.5 py-1 text-[10px] font-semibold cursor-pointer transition-colors',
                  active ? 'text-[var(--primary-foreground)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="planner-tasks-filter"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-[var(--primary)]"
                  />
                )}
                {k === 'all' ? 'All' : k === 'todo' ? 'To do' : 'Done'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline quick add */}
      <form onSubmit={handleSubmit} className="space-y-1.5">
        <div className="flex gap-1.5">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder='Add task (e.g. "Submit lab 4pm !high")'
            className="flex-1 h-9 rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)]/55 px-3 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--primary)]"
          />
          <button
            type="submit"
            aria-label="Quick add task"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[image:var(--grad-primary)] text-white shadow-xs hover:brightness-110 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        {naturalHint && (
          <p className="text-[10px] text-[var(--primary)] px-1">
            Parsed: <strong>{naturalHint.title}</strong>
            {naturalHint.priority ? ` · ${naturalHint.priority}` : ''}
            {naturalHint.dueAt
              ? ` · ${new Date(naturalHint.dueAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
              : ''}
          </p>
        )}
      </form>

      {/* Task rows */}
      <div className="space-y-1.5 flex-1">
        {filteredTasks.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] text-center py-4">
            No matching tasks for this day.
          </p>
        ) : (
          filteredTasks.map((task) => {
            const done = task.status === 'done';
            const sub = subjects.find((s) => s.id === task.subject_id);
            return (
              <div
                key={task.id}
                className="group flex items-center gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)]/35 px-2.5 py-2 hover:border-[var(--border-strong)] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(task)}
                  aria-label={`Mark ${task.title} ${done ? 'incomplete' : 'complete'}`}
                  className="shrink-0 text-[var(--text-muted)] hover:text-[var(--accent-tasks)] cursor-pointer"
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--accent-habits)]" />
                  ) : (
                    <Circle className="h-4 w-4" />
                  )}
                </button>
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: PRIO_COLOR[task.priority] }}
                />
                <div className="flex-1 min-w-0">
                  <p className={cn('text-xs font-medium truncate', done && 'line-through text-[var(--text-muted)]')}>
                    {task.title}
                  </p>
                  {sub && (
                    <p className="text-[10px] text-[var(--text-muted)] truncate">{sub.name}</p>
                  )}
                </div>
                {!done && (
                  <button
                    type="button"
                    onClick={() => onFocusTask(task)}
                    title="Focus on this task"
                    aria-label={`Focus on ${task.title}`}
                    className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary)] cursor-pointer"
                  >
                    <Play className="h-3 w-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDeleteTask(task)}
                  aria-label={`Delete ${task.title}`}
                  className="opacity-40 group-hover:opacity-100 p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Daily Habits check-offs */}
      <div className="space-y-2 pt-3 border-t border-[var(--border)]">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold inline-flex items-center gap-1">
            <Flame className="h-3.5 w-3.5 text-[var(--accent-habits)]" />
            Habits
          </span>
          <span className="font-num text-[var(--text-muted)]">
            {dayHabits.filter((d) => d.done).length}/{dayHabits.length}
          </span>
        </div>

        {dayHabits.length === 0 ? (
          <p className="text-[11px] text-[var(--text-muted)]">No habits scheduled on this day.</p>
        ) : (
          <div className="space-y-1.5">
            {dayHabits.map(({ habit, done }) => (
              <motion.button
                key={habit.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => onToggleHabit(habit)}
                className={cn(
                  'w-full flex items-center justify-between gap-2 rounded-[12px] border px-2.5 py-2 text-left transition-colors cursor-pointer',
                  done
                    ? 'border-[var(--accent-habits)]/45 bg-[color-mix(in_srgb,var(--accent-habits)_12%,var(--surface))]'
                    : 'border-[var(--border)] bg-[var(--surface-alt)]/35 hover:border-[var(--border-strong)]',
                )}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className={cn(
                      'flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border',
                      done
                        ? 'border-transparent bg-[var(--accent-habits)] text-white'
                        : 'border-[var(--border-strong)]',
                    )}
                  >
                    {done && <Check className="h-3 w-3" strokeWidth={2.75} />}
                  </span>
                  <span className={cn('text-xs font-medium truncate', done && 'line-through opacity-75')}>
                    {habit.name}
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-[10px] font-semibold font-num text-[var(--accent-habits)]">
                  {habit.current_streak}d
                </span>
              </motion.button>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
