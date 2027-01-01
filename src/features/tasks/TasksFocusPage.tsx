import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  Calendar,
  CalendarArrowUp,
  CheckCircle2,
  Circle,
  GripVertical,
  Headphones,
  ListChecks,
  Maximize2,
  Minimize2,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { GlassTooltip } from '@/components/ui/charts/GlassTooltip';
import { useAuth } from '@/app/providers/AuthContext';
import { useUserData } from '@/app/useUserData';
import {
  addSubject,
  bulkSoftDeleteAndQueue,
  createTask,
  logFocusSession,
  putAndQueue,
  restoreSoftDeleted,
  softDeleteAndQueue,
  toggleTaskComplete,
  upsertHabitLog,
} from '@/db/actions';
import { useTimerStore, useUIStore } from '@/app/store';
import {
  formatDurationMin,
  formatTimerSec,
  shiftDateStr,
  toLocalDateStr,
  todayLocal,
} from '@/lib/dates';
import {
  buildTaskIcs,
  getNextRecurrenceIso,
  parseNaturalTask,
  parseTaskNotes,
  serializeTaskNotes,
  type SubtaskItem,
  type TaskRecurrence,
} from '@/features/tasks';
import { ambientAudio, type AmbientKind } from '@/features/themes';
import { downloadTextFile, uuid } from '@/lib/utils';
import type { Task, TaskPriority, TaskStatus } from '@/types';
import { useSubmitGuard } from '@/hooks/useSubmitGuard';
import {
  Button,
  Card,
  Chip,
  Input,
  Label,
  Modal,
  SegmentedControl,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { ProgressRing } from '@/components/ui/charts/ProgressRing';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { CalendarPage } from '@/features/calendar';
import { SchedulePage } from '@/features/tasks';

type TaskView = 'today' | 'upcoming' | 'inbox' | 'all' | 'completed';

const PRIO_COLOR: Record<TaskPriority, string> = {
  high: 'var(--danger)',
  medium: 'var(--accent-finance)',
  low: 'var(--text-muted)',
};

function SortableTaskRow({
  task,
  today,
  subject,
  focusMin,
  onToggle,
  onEdit,
  onFocusNow,
  onMoveToday,
  onSnoozeTomorrow,
  onDownloadIcs,
  onDelete,
}: {
  task: Task;
  today: string;
  subject?: { name: string; color: string };
  focusMin: number;
  onToggle: () => void;
  onEdit: () => void;
  onFocusNow: () => void;
  onMoveToday: () => void;
  onSnoozeTomorrow: () => void;
  onDownloadIcs: () => void;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const dueDateStr = task.due_at ? toLocalDateStr(new Date(task.due_at)) : null;
  const dueTimeStr = task.due_at
    ? new Date(task.due_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;
  const isOverdue = Boolean(dueDateStr && dueDateStr < today && task.status !== 'done');
  const { subtasks, recurrence } = parseTaskNotes(task.notes);
  const subDone = subtasks.filter((s) => s.done).length;

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.65 : 1,
    zIndex: isDragging ? 20 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <Card
        className={`relative overflow-hidden p-3.5 pl-4 flex items-start sm:items-center gap-2.5 transition-colors hover:border-[var(--accent-tasks)] ${
          isOverdue ? 'border-[color-mix(in_srgb,var(--danger)_40%,var(--border))]' : ''
        }`}
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-2.5 left-0 w-1 rounded-r-full"
          style={{
            backgroundColor: isOverdue ? 'var(--danger)' : PRIO_COLOR[task.priority],
            opacity: task.status === 'done' ? 0.3 : 0.85,
          }}
        />

        <button
          type="button"
          aria-label={`Drag to reorder ${task.title}`}
          className="mt-1 sm:mt-0 text-[var(--text-muted)] opacity-45 hover:opacity-100 cursor-grab active:cursor-grabbing p-0.5 shrink-0 touch-none"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggle}
          aria-label={`Mark ${task.title} ${task.status === 'done' ? 'incomplete' : 'complete'}`}
          className="mt-0.5 sm:mt-0 text-[var(--text-muted)] hover:text-[var(--accent-tasks)] cursor-pointer shrink-0"
        >
          {task.status === 'done' ? (
            <CheckCircle2 className="h-5 w-5 text-[var(--accent-habits)]" />
          ) : (
            <Circle className="h-5 w-5" />
          )}
        </button>

        <button
          type="button"
          onClick={onEdit}
          className="flex-1 min-w-0 text-left cursor-pointer"
        >
          <p
            className={`text-sm font-medium leading-snug truncate ${
              task.status === 'done' ? 'line-through text-[var(--text-muted)]' : ''
            }`}
          >
            {task.title}
          </p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-[11px] text-[var(--text-muted)]">
            <span className="font-medium capitalize" style={{ color: PRIO_COLOR[task.priority] }}>
              {task.priority}
            </span>
            {subject && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-alt)] px-2 py-0.5 text-[10px]">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: subject.color }} />
                {subject.name}
              </span>
            )}
            {dueDateStr && (
              <span
                className={`tabular-nums ${isOverdue ? 'text-[var(--danger)] font-semibold' : ''}`}
              >
                {isOverdue ? 'Overdue · ' : ''}
                {dueDateStr}
                {dueTimeStr ? ` ${dueTimeStr}` : ''}
              </span>
            )}
            {subtasks.length > 0 && (
              <span className="inline-flex items-center gap-1 tabular-nums rounded-full bg-[var(--surface-alt)] px-2 py-0.5 text-[10px] font-medium">
                <ListChecks className="h-3 w-3" /> {subDone}/{subtasks.length}
              </span>
            )}
            {recurrence !== 'none' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] px-2 py-0.5 text-[10px] font-semibold capitalize">
                <Repeat className="h-2.5 w-2.5" /> {recurrence}
              </span>
            )}
            {focusMin > 0 && (
              <span className="inline-flex items-center gap-1 tabular-nums rounded-full bg-[color-mix(in_srgb,var(--accent-tasks)_14%,transparent)] text-[var(--accent-tasks)] px-2 py-0.5 text-[10px] font-semibold">
                <Timer className="h-2.5 w-2.5" /> {formatDurationMin(focusMin)}
              </span>
            )}
          </div>
        </button>

        {/* Actions */}
        <div className="flex items-center gap-0.5 shrink-0 flex-wrap justify-end">
          {task.status === 'inbox' && (
            <button
              type="button"
              title="Move to Today"
              aria-label={`Move ${task.title} to Today`}
              onClick={onMoveToday}
              className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--accent-tasks)] cursor-pointer"
            >
              <CalendarArrowUp className="h-3.5 w-3.5" />
            </button>
          )}
          {isOverdue && (
            <button
              type="button"
              title="Snooze to tomorrow"
              aria-label={`Snooze ${task.title} to tomorrow`}
              onClick={onSnoozeTomorrow}
              className="rounded-full px-2 py-1 text-[10px] font-medium bg-[var(--surface-alt)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              Tomorrow
            </button>
          )}
          {task.status !== 'done' && (
            <button
              type="button"
              title="Start focus timer on this task"
              aria-label={`Focus on ${task.title}`}
              onClick={onFocusNow}
              className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary)] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
            </button>
          )}
          {task.due_at && (
            <button
              type="button"
              title="Download .ics calendar file"
              aria-label={`Download calendar event for ${task.title}`}
              onClick={onDownloadIcs}
              className="hidden sm:inline-flex rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            aria-label={`Edit ${task.title}`}
            onClick={onEdit}
            className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label={`Delete ${task.title}`}
            onClick={onDelete}
            className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </Card>
    </div>
  );
}

export function TasksFocusPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const param = searchParams.get('tab');
  const initialTab: 'tasks' | 'schedule' | 'calendar' | 'focus' | 'stats' =
    param === 'schedule'
      ? 'schedule'
      : param === 'calendar'
        ? 'calendar'
        : param === 'focus'
          ? 'focus'
          : param === 'stats'
            ? 'stats'
            : 'tasks';
  const [tab, setTab] = useState<'tasks' | 'schedule' | 'calendar' | 'focus' | 'stats'>(initialTab);

  useEffect(() => {
    const p = searchParams.get('tab');
    if (p === 'schedule' || p === 'calendar' || p === 'focus' || p === 'stats' || p === 'tasks') {
      setTab(p);
    }
  }, [searchParams]);

  const handleTabChange = (next: 'tasks' | 'schedule' | 'calendar' | 'focus' | 'stats') => {
    setTab(next);
    setSearchParams(next === 'tasks' ? {} : { tab: next }, { replace: true });
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight">Tasks & Focus</h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
            Capture tasks with natural dates, time-block your day, and stay deep with focus.
          </p>
        </div>
        <SegmentedControl
          value={tab}
          onChange={handleTabChange}
          layoutId="tasks-focus-tabs"
          className="w-full sm:w-auto grid grid-cols-5 sm:inline-flex"
          options={[
            { value: 'tasks', label: 'Tasks' },
            { value: 'schedule', label: 'Schedule' },
            { value: 'calendar', label: 'Calendar' },
            { value: 'focus', label: 'Focus' },
            { value: 'stats', label: 'Stats' },
          ]}
        />
      </div>

      {tab === 'tasks' && <TasksTab onOpenFocus={() => handleTabChange('focus')} />}
      {tab === 'schedule' && <SchedulePage embedded />}
      {tab === 'calendar' && <CalendarPage embedded />}
      {tab === 'focus' && <FocusTab />}
      {tab === 'stats' && <StudyStatsTab />}
    </div>
  );
}

function TasksTab({ onOpenFocus }: { onOpenFocus: () => void }) {
  const { userId } = useAuth();
  const { tasks, subjects, focusSessions } = useUserData();
  const { pushToast } = useUIStore();
  const timer = useTimerStore();
  const today = todayLocal();

  const focusMinByTask = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of focusSessions) {
      if (!s.task_id) continue;
      map.set(s.task_id, (map.get(s.task_id) ?? 0) + s.duration_sec / 60);
    }
    return map;
  }, [focusSessions]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const [view, setView] = useState<TaskView>('today');
  const [inlineTitle, setInlineTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [newSubjectOpen, setNewSubjectOpen] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');

  // Edit task modal state
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNoteText, setEditNoteText] = useState('');
  const [editSubtasks, setEditSubtasks] = useState<SubtaskItem[]>([]);
  const [newSubText, setNewSubText] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('medium');
  const [editStatus, setEditStatus] = useState<TaskStatus>('todo');
  const [editDueDate, setEditDueDate] = useState('');
  const [editDueTime, setEditDueTime] = useState('');
  const [editSubjectId, setEditSubjectId] = useState('');
  const [editRecurrence, setEditRecurrence] = useState<TaskRecurrence>('none');

  const naturalPreview = useMemo(() => {
    if (!inlineTitle.trim()) return null;
    const p = parseNaturalTask(inlineTitle);
    return p.dueAt || p.priority ? p : null;
  }, [inlineTitle]);

  const counts = useMemo(() => {
    return {
      today: tasks.filter(
        (t) => t.status !== 'done' && t.status !== 'inbox' && (!t.due_at || toLocalDateStr(new Date(t.due_at)) <= today),
      ).length,
      upcoming: tasks.filter(
        (t) => t.status !== 'done' && Boolean(t.due_at && toLocalDateStr(new Date(t.due_at)) > today),
      ).length,
      inbox: tasks.filter((t) => t.status === 'inbox').length,
      all: tasks.filter((t) => t.status !== 'done').length,
      completed: tasks.filter((t) => t.status === 'done').length,
    };
  }, [tasks, today]);

  const filtered = useMemo(() => {
    const prioRank = { high: 0, medium: 1, low: 2 };
    const q = search.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (subjectFilter && t.subject_id !== subjectFilter) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.notes.toLowerCase().includes(q)) return false;

      if (view === 'completed') return t.status === 'done';
      if (t.status === 'done') return false;
      if (view === 'inbox') return t.status === 'inbox';
      if (view === 'today') {
        return t.status !== 'inbox' && (!t.due_at || toLocalDateStr(new Date(t.due_at)) <= today);
      }
      if (view === 'upcoming') return Boolean(t.due_at && toLocalDateStr(new Date(t.due_at)) > today);
      return true;
    });
    return list.sort((a, b) => {
      const pd = prioRank[a.priority] - prioRank[b.priority];
      if (pd !== 0) return pd;
      if (a.due_at && b.due_at) return a.due_at.localeCompare(b.due_at);
      return a.due_at ? -1 : b.due_at ? 1 : a.sort_order - b.sort_order;
    });
  }, [tasks, view, today, search, subjectFilter]);

  const addTaskGuard = useSubmitGuard();
  const editTaskGuard = useSubmitGuard();
  const busyTaskIdsRef = useRef(new Set<string>());

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !inlineTitle.trim()) return;
    await addTaskGuard.run(async () => {
      const parsed = parseNaturalTask(inlineTitle);
      const chosenDate = dueDate || (dueTime ? today : '');
      const finalDue =
        parsed.dueAt ??
        (chosenDate
          ? new Date(`${chosenDate}T${dueTime || '18:00'}:00`).toISOString()
          : null);
      await createTask(userId, {
        title: parsed.title,
        priority: parsed.priority ?? priority,
        status: view === 'inbox' && !finalDue ? 'inbox' : 'todo',
        due_at: finalDue,
        subject_id: subjectId || null,
      });
      setInlineTitle('');
      setDueDate('');
      setDueTime('');
    });
  };

  const openEditTask = (task: Task) => {
    const parsedNotes = parseTaskNotes(task.notes);
    setEditingTask(task);
    setEditTitle(task.title);
    setEditNoteText(parsedNotes.text);
    setEditSubtasks(parsedNotes.subtasks);
    setEditRecurrence(parsedNotes.recurrence);
    setNewSubText('');
    setEditPriority(task.priority);
    setEditStatus(task.status);
    setEditSubjectId(task.subject_id ?? '');
    if (task.due_at) {
      const d = new Date(task.due_at);
      setEditDueDate(toLocalDateStr(d));
      setEditDueTime(
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
      );
    } else {
      setEditDueDate('');
      setEditDueTime('');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editTitle.trim()) return;
    await editTaskGuard.run(async () => {
      const dueAt = editDueDate
        ? new Date(`${editDueDate}T${editDueTime || '18:00'}:00`).toISOString()
        : null;
      await putAndQueue('tasks', {
        ...editingTask,
        title: editTitle.trim(),
        notes: serializeTaskNotes(editNoteText, editSubtasks, editRecurrence),
        priority: editPriority,
        status: editStatus,
        completed_at: editStatus === 'done' ? editingTask.completed_at ?? new Date().toISOString() : null,
        due_at: dueAt,
        subject_id: editSubjectId || null,
      });
      setEditingTask(null);
      pushToast({ title: 'Task updated', variant: 'success' });
    });
  };

  const handleAddSubtask = () => {
    const text = newSubText.trim();
    if (!text) return;
    setEditSubtasks((prev) => [...prev, { id: uuid(), text, done: false }]);
    setNewSubText('');
  };

  const handleMoveToday = async (task: Task) => {
    await putAndQueue('tasks', {
      ...task,
      status: 'todo',
      due_at: new Date(`${today}T18:00:00`).toISOString(),
    });
    pushToast({ title: 'Moved to Today', variant: 'success' });
  };

  const handleSnoozeTomorrow = async (task: Task) => {
    const tmr = shiftDateStr(today, 1);
    const timePart = task.due_at
      ? `${String(new Date(task.due_at).getHours()).padStart(2, '0')}:${String(new Date(task.due_at).getMinutes()).padStart(2, '0')}`
      : '18:00';
    await putAndQueue('tasks', {
      ...task,
      due_at: new Date(`${tmr}T${timePart}:00`).toISOString(),
    });
    pushToast({ title: 'Snoozed to tomorrow' });
  };

  const handleToggleWithRecurrence = async (task: Task) => {
    if (!userId || busyTaskIdsRef.current.has(task.id)) return;
    busyTaskIdsRef.current.add(task.id);
    try {
      const wasOpen = task.status !== 'done';
      await toggleTaskComplete(userId, task);
      if (wasOpen) {
        const parsed = parseTaskNotes(task.notes);
        if (parsed.recurrence !== 'none') {
          const nextDue = getNextRecurrenceIso(task.due_at, parsed.recurrence);
          const resetSubs = parsed.subtasks.map((s) => ({ ...s, done: false }));
          await createTask(userId, {
            title: task.title,
            priority: task.priority,
            status: 'todo',
            due_at: nextDue,
            subject_id: task.subject_id,
            notes: serializeTaskNotes(parsed.text, resetSubs, parsed.recurrence),
          });
          pushToast({
            title: `Next ${parsed.recurrence} task scheduled`,
            description: task.title,
            variant: 'success',
          });
        }
      }
    } finally {
      busyTaskIdsRef.current.delete(task.id);
    }
  };

  const handleFocusNow = (task: Task) => {
    const elapsed = timer.getElapsedSec();
    const planned = timer.focusMinutes * 60;
    const needsReset =
      timer.taskId !== task.id ||
      timer.mode !== 'pomodoro' ||
      timer.phase !== 'focus' ||
      elapsed >= planned;
    timer.setConfig({
      mode: 'pomodoro',
      taskId: task.id,
      subjectId: task.subject_id,
    });
    if (needsReset) timer.setPhase('focus');
    timer.start();
    onOpenFocus();
  };

  const handleClearCompleted = async () => {
    const done = tasks.filter((t) => t.status === 'done');
    if (done.length === 0) return;
    const ok = await confirmAction({
      title: `Clear ${done.length} completed task${done.length === 1 ? '' : 's'}?`,
      description: 'They will be removed from your Tasks list.',
      confirmLabel: 'Clear completed',
      variant: 'danger',
    });
    if (!ok) return;
    await bulkSoftDeleteAndQueue('tasks', done.map((t) => t.id));
    pushToast({ title: `Cleared ${done.length} completed task${done.length === 1 ? '' : 's'}` });
  };

  const handleDelete = async (task: Task) => {
    const ok = await confirmAction({
      title: 'Delete task?',
      description: `"${task.title}" will be removed. You can still undo right after deleting.`,
      confirmLabel: 'Delete task',
      variant: 'danger',
    });
    if (!ok) return;
    await softDeleteAndQueue('tasks', task.id);
    pushToast({
      title: `Deleted "${task.title}"`,
      undoLabel: 'Undo',
      onUndo: () => void restoreSoftDeleted('tasks', task.id),
    });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = filtered.findIndex((t) => t.id === active.id);
    const newIdx = filtered.findIndex((t) => t.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;
    const reordered = arrayMove(filtered, oldIdx, newIdx);
    await Promise.all(reordered.map((t, i) => putAndQueue('tasks', { ...t, sort_order: i })));
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !newSubjectName.trim()) return;
    const created = await addSubject(userId, newSubjectName, '#5B5BD6');
    setSubjectId(created.id);
    setNewSubjectName('');
    setNewSubjectOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* View chips with live counts — single sleek scrollable row on mobile */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden flex-1 min-w-0 pb-0.5">
          {(
            [
              ['today', `Today · ${counts.today}`],
              ['upcoming', `Upcoming · ${counts.upcoming}`],
              ['inbox', `Inbox · ${counts.inbox}`],
              ['all', `All · ${counts.all}`],
              ['completed', `Done · ${counts.completed}`],
            ] as Array<[TaskView, string]>
          ).map(([k, label]) => (
            <Chip
              key={k}
              active={view === k}
              accent="var(--accent-tasks)"
              onClick={() => setView(k)}
              className="shrink-0 whitespace-nowrap"
            >
              {label}
            </Chip>
          ))}
        </div>

        {view === 'completed' && counts.completed > 0 && (
          <Button size="sm" variant="ghost" onClick={() => void handleClearCompleted()} className="shrink-0">
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear completed</span>
          </Button>
        )}
      </div>

      {/* Inline quick-add — symmetrical stacked grid on mobile, sleek single row on desktop */}
      <Card className="p-3.5 sm:p-4 space-y-2.5">
        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <Input
            value={inlineTitle}
            onChange={(e) => setInlineTitle(e.target.value)}
            placeholder={
              view === 'inbox'
                ? 'Brain-dump a task and press Enter...'
                : 'Add task (e.g. "Report 5pm !high")...'
            }
            className="w-full sm:flex-1 h-11 sm:h-10 text-sm"
          />
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap gap-2 shrink-0">
            <Select
              aria-label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full sm:w-[100px] h-10"
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>
            <Input
              type="date"
              aria-label="Due date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full sm:w-[140px] h-10"
            />
            <Input
              type="time"
              aria-label="Due time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="w-full sm:w-[118px] h-10"
            />
            <Select
              aria-label="Subject"
              value={subjectId}
              onChange={(e) => {
                if (e.target.value === '__new__') setNewSubjectOpen(true);
                else setSubjectId(e.target.value);
              }}
              className="w-full sm:w-[118px] h-10"
            >
              <option value="">No tag</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
              <option value="__new__">+ New tag</option>
            </Select>
            <Button type="submit" disabled={addTaskGuard.saving} className="col-span-2 sm:col-span-1 w-full sm:w-auto h-10 justify-center">
              <Plus className="h-4 w-4" /> {addTaskGuard.saving ? 'Adding...' : 'Add'}
            </Button>
          </div>
        </form>
        {naturalPreview && (
          <p className="text-[11px] text-[var(--primary)] flex items-center gap-1.5 px-1">
            <Sparkles className="h-3 w-3" />
            Parsed: <strong>{naturalPreview.title}</strong>
            {naturalPreview.priority && <span>· {naturalPreview.priority} priority</span>}
            {naturalPreview.dueAt && (
              <span>
                · {toLocalDateStr(new Date(naturalPreview.dueAt))}{' '}
                {new Date(naturalPreview.dueAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </p>
        )}
      </Card>

      {/* Search & subject filter — crisp edge-to-edge pair on mobile */}
      {tasks.length > 0 && (
        <div className="grid grid-cols-[1fr_132px] sm:flex items-center gap-2">
          <div className="relative min-w-0 sm:flex-1 sm:max-w-[300px]">
            <Search className="h-3.5 w-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="w-full pl-8 h-10"
            />
          </div>
          {subjects.length > 0 && (
            <Select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="w-full sm:w-[150px] h-10"
            >
              <option value="">All subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          )}
        </div>
      )}

      {/* Sortable task list */}
      {filtered.length === 0 ? (
        <Card className="p-8 sm:p-10 text-center space-y-2">
          <Sparkles className="h-5 w-5 mx-auto text-[var(--text-muted)] opacity-50" />
          <p className="text-sm font-semibold text-[var(--text)]">No tasks in this view</p>
          <p className="text-xs text-[var(--text-muted)]">
            {view === 'today'
              ? 'Add a task above to plan your day, or check Upcoming.'
              : 'Try switching filters or clearing your search.'}
          </p>
        </Card>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => void handleDragEnd(e)}>
          <SortableContext items={filtered.map((t) => t.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {filtered.map((task) => {
                const subject = subjects.find((s) => s.id === task.subject_id);
                return (
                  <SortableTaskRow
                    key={task.id}
                    task={task}
                    today={today}
                    subject={subject}
                    focusMin={Math.round(focusMinByTask.get(task.id) ?? 0)}
                    onToggle={() => void handleToggleWithRecurrence(task)}
                    onEdit={() => openEditTask(task)}
                    onFocusNow={() => handleFocusNow(task)}
                    onMoveToday={() => void handleMoveToday(task)}
                    onSnoozeTomorrow={() => void handleSnoozeTomorrow(task)}
                    onDownloadIcs={() => downloadTextFile(`${task.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'task'}.ics`, buildTaskIcs(task), 'text/calendar')}
                    onDelete={() => void handleDelete(task)}
                  />
                );
              })}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Edit task modal with notes, due time & subtasks checklist */}
      <Modal
        open={Boolean(editingTask)}
        onOpenChange={(open) => {
          if (!open) setEditingTask(null);
        }}
        title="Edit task"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <Label htmlFor="et-title">Title</Label>
            <Input
              id="et-title"
              required
              autoFocus
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="et-prio">Priority</Label>
              <Select
                id="et-prio"
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="et-status">Status</Label>
              <Select
                id="et-status"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as TaskStatus)}
              >
                <option value="inbox">Inbox</option>
                <option value="todo">To do</option>
                <option value="done">Completed</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="et-date">Due date</Label>
              <Input
                id="et-date"
                type="date"
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="et-time">Due time</Label>
              <Input
                id="et-time"
                type="time"
                value={editDueTime}
                onChange={(e) => setEditDueTime(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="et-sub">Subject tag</Label>
              <Select
                id="et-sub"
                value={editSubjectId}
                onChange={(e) => setEditSubjectId(e.target.value)}
              >
                <option value="">None</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="et-repeat">Repeat</Label>
              <Select
                id="et-repeat"
                value={editRecurrence}
                onChange={(e) => setEditRecurrence(e.target.value as TaskRecurrence)}
              >
                <option value="none">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays (Mon–Fri)</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="et-notes">Notes</Label>
            <Textarea
              id="et-notes"
              value={editNoteText}
              onChange={(e) => setEditNoteText(e.target.value)}
              placeholder="Extra details or links..."
              className="min-h-[70px]"
            />
          </div>

          {/* Subtasks checklist */}
          <div className="space-y-2 pt-1 border-t border-[var(--border)]">
            <Label>Subtasks ({editSubtasks.filter((s) => s.done).length}/{editSubtasks.length})</Label>
            {editSubtasks.map((st) => (
              <div key={st.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={st.done}
                  onChange={() =>
                    setEditSubtasks((prev) =>
                      prev.map((x) => (x.id === st.id ? { ...x, done: !x.done } : x)),
                    )
                  }
                  className="h-4 w-4 accent-[var(--accent-tasks)]"
                />
                <span className={`flex-1 truncate ${st.done ? 'line-through text-[var(--text-muted)]' : ''}`}>
                  {st.text}
                </span>
                <button
                  type="button"
                  aria-label="Remove subtask"
                  onClick={() => setEditSubtasks((prev) => prev.filter((x) => x.id !== st.id))}
                  className="p-1 text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <Input
                value={newSubText}
                onChange={(e) => setNewSubText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Add a step..."
                className="h-9 flex-1"
              />
              <Button size="sm" variant="secondary" onClick={handleAddSubtask}>
                Add
              </Button>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditingTask(null)}>Cancel</Button>
            <Button type="submit" disabled={editTaskGuard.saving}>
              {editTaskGuard.saving ? 'Saving...' : 'Save task'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={newSubjectOpen} onOpenChange={setNewSubjectOpen} title="New subject tag">
        <form onSubmit={handleAddSubject} className="space-y-4">
          <div>
            <Label htmlFor="sub-name">Name</Label>
            <Input
              id="sub-name"
              autoFocus
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="e.g., Math, Writing, Coding"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setNewSubjectOpen(false)}>Cancel</Button>
            <Button type="submit">Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function FocusTab() {
  const { userId } = useAuth();
  const { subjects, tasks, habits } = useUserData();
  const { pushToast } = useUIStore();
  const timer = useTimerStore();
  const [, setTick] = useState(0);
  const [manualMin, setManualMin] = useState('25');
  const [manualNote, setManualNote] = useState('');
  const [autoCompleteTask, setAutoCompleteTask] = useState(false);
  const [autoCompleteHabit, setAutoCompleteHabit] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [ambient, setAmbient] = useState<AmbientKind>('off');
  const [ambientVol, setAmbientVol] = useState(0.2);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 250);
    return () => window.clearInterval(id);
  }, []);

  // Offline ambient audio sync
  useEffect(() => {
    if (ambient !== 'off' && timer.running) {
      ambientAudio.play(ambient, ambientVol);
    } else if (ambient === 'off' || !timer.running) {
      ambientAudio.stop();
    }
  }, [ambient, ambientVol, timer.running]);

  useEffect(() => {
    return () => ambientAudio.stop();
  }, []);

  // Escape exits fullscreen focus mode
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  // Screen Wake Lock while focusing
  useEffect(() => {
    let active = true;
    async function syncWakeLock() {
      if (timer.running && timer.wakeLockEnabled && 'wakeLock' in navigator) {
        try {
          const sentinel = await navigator.wakeLock.request('screen');
          if (active) wakeLockRef.current = sentinel;
          else void sentinel.release();
        } catch {
          // unsupported or denied
        }
      } else if (wakeLockRef.current) {
        void wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    }
    void syncWakeLock();
    return () => {
      active = false;
      if (wakeLockRef.current) {
        void wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    };
  }, [timer.running, timer.wakeLockEnabled]);

  const elapsed = timer.getElapsedSec();
  const planned = timer.getPlannedSec();
  const displaySec = timer.mode === 'stopwatch' ? elapsed : Math.max(0, planned - elapsed);
  const linkedTask = tasks.find((t) => t.id === timer.taskId);

  const handleSaveSession = async () => {
    if (!userId) return;
    const durationSec = Math.round(elapsed);
    if (durationSec < 10) {
      pushToast({ title: 'Run the timer for at least 10 seconds to save.' });
      return;
    }
    const ended = new Date();
    const started = new Date(ended.getTime() - durationSec * 1000);
    await logFocusSession(userId, {
      subject_id: timer.subjectId,
      task_id: timer.taskId,
      habit_id: timer.habitId,
      mode: timer.mode,
      started_at: started.toISOString(),
      ended_at: ended.toISOString(),
      duration_sec: durationSec,
      planned_sec: timer.mode === 'pomodoro' ? planned : null,
      completed: timer.mode === 'stopwatch' || durationSec >= planned * 0.9,
      note: '',
    });

    if (autoCompleteTask && linkedTask && linkedTask.status !== 'done') {
      await toggleTaskComplete(userId, linkedTask);
    }
    if (autoCompleteHabit && timer.habitId) {
      const linkedHabit = habits.find((h) => h.id === timer.habitId);
      if (linkedHabit) {
        await upsertHabitLog({
          userId,
          habit: linkedHabit,
          logDate: todayLocal(),
          count: linkedHabit.target_count,
          status: 'done',
        });
      }
    }

    timer.reset();
    ambientAudio.stop();
    pushToast({ title: `Saved ${formatDurationMin(durationSec / 60)} focus session`, variant: 'success' });
  };

  const handleManualLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    const mins = Math.max(1, Number(manualMin) || 0);
    const ended = new Date();
    const started = new Date(ended.getTime() - mins * 60000);
    await logFocusSession(userId, {
      subject_id: timer.subjectId,
      task_id: timer.taskId,
      habit_id: timer.habitId,
      mode: 'pomodoro',
      started_at: started.toISOString(),
      ended_at: ended.toISOString(),
      duration_sec: mins * 60,
      planned_sec: mins * 60,
      completed: true,
      note: manualNote.trim(),
    });
    setManualNote('');
    pushToast({ title: `Logged ${mins} min session`, variant: 'success' });
  };

  const timerBody = (
    <div className="flex flex-col items-center gap-6 w-full">
      {!fullscreen && (
        <SegmentedControl
          value={timer.mode}
          onChange={(mode) => {
            timer.pause();
            timer.setConfig({ mode });
            timer.reset();
          }}
          options={[
            { value: 'pomodoro', label: 'Pomodoro' },
            { value: 'stopwatch', label: 'Stopwatch' },
          ]}
        />
      )}

      {linkedTask && (
        <p className="text-sm font-medium text-[var(--text-muted)]">
          Focusing on: <strong className="text-[var(--text)]">{linkedTask.title}</strong>
        </p>
      )}

      {timer.mode === 'pomodoro' && (
        <div className="flex items-center gap-2">
          {(
            [
              ['focus', `Focus (${timer.focusMinutes}m)`],
              ['short_break', `Break (${timer.shortBreakMinutes}m)`],
              ['long_break', `Long (${timer.longBreakMinutes}m)`],
            ] as const
          ).map(([p, label]) => (
            <Chip
              key={p}
              active={timer.phase === p}
              accent="var(--accent-tasks)"
              onClick={() => timer.setPhase(p)}
            >
              {label}
            </Chip>
          ))}
        </div>
      )}

      <div className="relative flex items-center justify-center">
        {timer.running && (
          <div
            aria-hidden="true"
            className="animate-focus-pulse pointer-events-none absolute rounded-full blur-3xl"
            style={{
              width: fullscreen ? 320 : 250,
              height: fullscreen ? 320 : 250,
              background:
                timer.phase === 'focus'
                  ? 'radial-gradient(circle, rgba(99,102,241,0.45), rgba(139,92,246,0.12) 70%, transparent)'
                  : 'radial-gradient(circle, rgba(16,185,129,0.4), rgba(20,184,166,0.1) 70%, transparent)',
            }}
          />
        )}
        <ProgressRing
          value={timer.mode === 'stopwatch' ? elapsed % 3600 : elapsed}
          max={timer.mode === 'stopwatch' ? 3600 : Math.max(1, planned)}
          size={fullscreen ? 290 : 236}
          strokeWidth={fullscreen ? 14 : 12}
          color={timer.phase === 'focus' ? '#6366F1' : '#10B981'}
          gradientTo={timer.phase === 'focus' ? '#8B5CF6' : '#14B8A6'}
          glow
          label="Focus timer"
        >
          <span
            className={`font-display font-extrabold tracking-tight tabular-nums leading-none ${
              fullscreen ? 'text-[3.75rem]' : 'text-[2.9rem]'
            }`}
          >
            {formatTimerSec(displaySec)}
          </span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)] mt-2.5">
            {timer.mode === 'stopwatch' ? 'Elapsed' : `Cycle ${timer.cycle} · ${timer.phase.replace('_', ' ')}`}
          </span>
        </ProgressRing>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <Button size="lg" onClick={() => (timer.running ? timer.pause() : timer.start())}>
          {timer.running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          {timer.running ? 'Pause' : 'Start'}
        </Button>
        <Button variant="outline" size="lg" onClick={() => timer.reset()}>
          <RotateCcw className="h-4 w-4" /> Reset
        </Button>
        {elapsed >= 10 && (
          <Button variant="secondary" size="lg" onClick={() => void handleSaveSession()}>
            <Save className="h-4 w-4" /> Save
          </Button>
        )}
      </div>

      {/* Offline Ambient Sounds */}
      <div className="flex flex-col items-center gap-2.5 w-full max-w-[400px]">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <Headphones className="h-3.5 w-3.5 text-[var(--text-muted)] mr-1" />
          {(
            [
              ['off', 'Off'],
              ['brown', 'Brown noise'],
              ['rain', 'Soft rain'],
              ['hum', 'Warm hum'],
            ] as Array<[AmbientKind, string]>
          ).map(([k, lbl]) => (
            <Chip
              key={k}
              active={ambient === k}
              accent="var(--accent-tasks)"
              onClick={() => setAmbient(k)}
              className="text-[11px] min-h-[28px] py-1 px-2.5"
            >
              {lbl}
            </Chip>
          ))}
        </div>
        {ambient !== 'off' && (
          <div className="flex items-center gap-2 w-full max-w-[220px]">
            <VolumeX className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="range"
              aria-label="Ambient volume"
              min={0.02}
              max={0.5}
              step={0.02}
              value={ambientVol}
              onChange={(e) => setAmbientVol(Number(e.target.value))}
              className="flex-1 accent-[var(--accent-tasks)]"
            />
            <Volume2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[var(--text-muted)]">
        <button
          type="button"
          onClick={() => timer.setConfig({ soundEnabled: !timer.soundEnabled })}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 cursor-pointer hover:bg-[var(--surface-alt)]"
        >
          {timer.soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          Chime {timer.soundEnabled ? 'on' : 'off'}
        </button>
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={timer.wakeLockEnabled}
            onChange={(e) => timer.setConfig({ wakeLockEnabled: e.target.checked })}
          />
          Keep screen awake
        </label>
        <button
          type="button"
          onClick={() => setFullscreen((f) => !f)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 cursor-pointer hover:bg-[var(--surface-alt)]"
        >
          {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          {fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
        </button>
      </div>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-[var(--bg)] flex flex-col items-center justify-center p-6">
        {timerBody}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5 items-start">
      <Card className="p-6 sm:p-8 flex flex-col items-center">{timerBody}</Card>

      <div className="space-y-4">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Link session</h2>
          <div>
            <Label htmlFor="fc-sub">Subject</Label>
            <Select
              id="fc-sub"
              value={timer.subjectId ?? ''}
              onChange={(e) => timer.setConfig({ subjectId: e.target.value || null })}
            >
              <option value="">None</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="fc-task">Task</Label>
            <Select
              id="fc-task"
              value={timer.taskId ?? ''}
              onChange={(e) => timer.setConfig({ taskId: e.target.value || null })}
            >
              <option value="">None</option>
              {tasks.filter((t) => t.status !== 'done').map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="fc-habit">Habit</Label>
            <Select
              id="fc-habit"
              value={timer.habitId ?? ''}
              onChange={(e) => timer.setConfig({ habitId: e.target.value || null })}
            >
              <option value="">None</option>
              {habits.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </Select>
          </div>
          {(timer.taskId || timer.habitId) && (
            <div className="space-y-1.5 pt-2 border-t border-[var(--border)] text-xs text-[var(--text-muted)]">
              {timer.taskId && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoCompleteTask}
                    onChange={(e) => setAutoCompleteTask(e.target.checked)}
                  />
                  Auto-complete task on save
                </label>
              )}
              {timer.habitId && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoCompleteHabit}
                    onChange={(e) => setAutoCompleteHabit(e.target.checked)}
                  />
                  Auto-complete habit on save
                </label>
              )}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-semibold">Manual entry</h2>
          <form onSubmit={handleManualLog} className="space-y-3">
            <div>
              <Label htmlFor="fc-manmin">Minutes</Label>
              <Input
                id="fc-manmin"
                type="number"
                min={1}
                value={manualMin}
                onChange={(e) => setManualMin(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="fc-mannote">Note</Label>
              <Input
                id="fc-mannote"
                value={manualNote}
                onChange={(e) => setManualNote(e.target.value)}
                placeholder="Forgot to start timer..."
              />
            </div>
            <Button type="submit" variant="secondary" className="w-full">
              Log session
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

function StudyStatsTab() {
  const { focusSessions, subjects, settings } = useUserData();
  const { pushToast } = useUIStore();
  const today = todayLocal();
  const studyGoal = settings?.study_goal_min ?? 120;

  const data = useMemo(() => {
    const todayMin = Math.round(
      focusSessions
        .filter((s) => toLocalDateStr(new Date(s.started_at)) === today)
        .reduce((a, b) => a + b.duration_sec, 0) / 60,
    );

    const daily = [];
    for (let i = 6; i >= 0; i--) {
      const date = shiftDateStr(today, -i);
      const mins = Math.round(
        focusSessions
          .filter((s) => toLocalDateStr(new Date(s.started_at)) === date)
          .reduce((a, b) => a + b.duration_sec, 0) / 60,
      );
      daily.push({ date: date.slice(5), minutes: mins });
    }

    const totalSec = focusSessions.reduce((a, b) => a + b.duration_sec, 0);
    const bySubject = new Map<string, number>();
    for (const s of focusSessions) {
      const key = s.subject_id ?? 'untagged';
      bySubject.set(key, (bySubject.get(key) ?? 0) + s.duration_sec);
    }

    const subjectRows = Array.from(bySubject.entries())
      .map(([id, sec]) => {
        const sub = subjects.find((s) => s.id === id);
        return {
          id,
          name: sub?.name ?? 'General',
          color: sub?.color ?? '#5B5BD6',
          minutes: Math.round(sec / 60),
          pct: totalSec > 0 ? Math.round((sec / totalSec) * 100) : 0,
        };
      })
      .sort((a, b) => b.minutes - a.minutes);

    const recent = [...focusSessions]
      .sort((a, b) => b.started_at.localeCompare(a.started_at))
      .slice(0, 12);

    return {
      todayMin,
      daily,
      totalMin: Math.round(totalSec / 60),
      subjectRows,
      recent,
    };
  }, [focusSessions, subjects, today]);

  const goalPct = Math.min(100, Math.round((data.todayMin / Math.max(1, studyGoal)) * 100));

  return (
    <div className="space-y-4">
      {/* Today goal + totals */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 space-y-2">
          <p className="text-xs text-[var(--text-muted)]">Today vs daily goal</p>
          <p className="text-2xl font-bold tabular-nums">
            {formatDurationMin(data.todayMin)}
            <span className="text-xs font-normal text-[var(--text-muted)] ml-1.5">
              / {formatDurationMin(studyGoal)}
            </span>
          </p>
          <div className="h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-tasks)] transition-all"
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[var(--text-muted)]">Total logged focus</p>
          <p className="text-3xl font-bold tabular-nums mt-1">{formatDurationMin(data.totalMin)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[var(--text-muted)]">Sessions completed</p>
          <p className="text-3xl font-bold tabular-nums mt-1">{focusSessions.length}</p>
        </Card>
      </div>

      <Card className="p-5 space-y-3">
        <h2 className="text-base font-semibold">Last 7 days (minutes)</h2>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.daily}>
              <defs>
                <linearGradient id="focusBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" />
                  <stop offset="100%" stopColor="#6366F1" stopOpacity={0.75} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={11} axisLine={false} tickLine={false} />
              <YAxis stroke="var(--text-muted)" fontSize={11} axisLine={false} tickLine={false} width={32} />
              <Tooltip
                cursor={{ fill: 'var(--surface-alt)', opacity: 0.45 }}
                content={<GlassTooltip valueFormatter={(v) => `${v} min`} />}
              />
              <Bar dataKey="minutes" name="Focus" fill="url(#focusBarGrad)" radius={[10, 10, 4, 4]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {data.subjectRows.length > 0 && (
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold">By subject</h2>
          <div className="space-y-2.5">
            {data.subjectRows.map((item) => (
              <div key={item.id} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    {item.name}
                  </span>
                  <span className="font-semibold tabular-nums text-xs text-[var(--text-muted)]">
                    {formatDurationMin(item.minutes)} · {item.pct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {data.recent.length > 0 && (
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold">Recent sessions</h2>
          <div className="space-y-1.5">
            {data.recent.map((s) => {
              const sub = subjects.find((x) => x.id === s.subject_id);
              const dt = new Date(s.started_at);
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-[12px] border border-[var(--border)] px-3.5 py-2.5 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: sub?.color ?? '#5B5BD6' }}
                      />
                      <span className="font-semibold tabular-nums">
                        {formatDurationMin(s.duration_sec / 60)}
                      </span>
                      <span className="text-xs text-[var(--text-muted)] capitalize">
                        {sub?.name ?? 'General'} · {s.mode}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] tabular-nums mt-0.5 truncate">
                      {toLocalDateStr(dt)} · {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {s.note ? ` · ${s.note}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete focus session"
                    onClick={async () => {
                      const ok = await confirmAction({
                        title: 'Delete focus session?',
                        description: `Remove this ${formatDurationMin(s.duration_sec / 60)} focus session from your stats?`,
                        confirmLabel: 'Delete',
                        variant: 'danger',
                      });
                      if (!ok) return;
                      void softDeleteAndQueue('focus_sessions', s.id);
                      pushToast({
                        title: 'Focus session deleted',
                        undoLabel: 'Undo',
                        onUndo: () => void restoreSoftDeleted('focus_sessions', s.id),
                      });
                    }}
                    className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
