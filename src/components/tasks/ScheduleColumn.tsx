import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  MoreHorizontal,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Subject, Task, TaskPriority } from '@/types';
import { parseTaskNotes, serializeTaskNotes, type SubtaskItem } from '@/lib/tasks';
import { shiftDateStr, toLocalDateStr } from '@/lib/dates';
import { uuid, cn } from '@/lib/utils';
import { Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';

interface ScheduleColumnProps {
  selectedDate: string;
  tasks: Task[];
  subjects: Subject[];
  selectedSubjectId: string;
  onToggleTask: (task: Task) => void;
  onUpdateTask: (task: Task) => Promise<void>;
  onCreateScheduledTask: (input: {
    title: string;
    time: string;
    priority: TaskPriority;
    subjectId: string | null;
  }) => Promise<void>;
  onDeleteTask: (task: Task) => void;
  onFocusTask: (task: Task) => void;
}

function formatTimeLabel(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatTime24(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function ScheduleColumn({
  selectedDate,
  tasks,
  subjects,
  selectedSubjectId,
  onToggleTask,
  onUpdateTask,
  onCreateScheduledTask,
  onDeleteTask,
  onFocusTask,
}: ScheduleColumnProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [subInput, setSubInput] = useState<Record<string, string>>({});

  // Add to schedule modal
  const [addOpen, setAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('09:00');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newSubjectId, setNewSubjectId] = useState(selectedSubjectId);

  // Edit time modal
  const [editingTimeTask, setEditingTimeTask] = useState<Task | null>(null);
  const [editTimeValue, setEditTimeValue] = useState('09:00');

  const scheduled = useMemo(() => {
    return tasks
      .filter((t) => {
        if (t.deleted_at || !t.due_at) return false;
        if (selectedSubjectId && t.subject_id !== selectedSubjectId) return false;
        return toLocalDateStr(new Date(t.due_at)) === selectedDate;
      })
      .sort((a, b) => (a.due_at ?? '').localeCompare(b.due_at ?? ''));
  }, [tasks, selectedDate, selectedSubjectId]);

  const handleToggleSubtask = async (task: Task, subId: string) => {
    const parsed = parseTaskNotes(task.notes);
    const updatedSubs = parsed.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s));
    await onUpdateTask({ ...task, notes: serializeTaskNotes(parsed.text, updatedSubs) });
  };

  const handleAddSubtask = async (task: Task) => {
    const text = (subInput[task.id] ?? '').trim();
    if (!text) return;
    const parsed = parseTaskNotes(task.notes);
    const nextSubs: SubtaskItem[] = [...parsed.subtasks, { id: uuid(), text, done: false }];
    await onUpdateTask({ ...task, notes: serializeTaskNotes(parsed.text, nextSubs) });
    setSubInput((prev) => ({ ...prev, [task.id]: '' }));
  };

  const handleMoveTomorrow = async (task: Task) => {
    const tomorrow = shiftDateStr(selectedDate, 1);
    const time = task.due_at ? formatTime24(task.due_at) : '09:00';
    const nextIso = new Date(`${tomorrow}T${time}:00`).toISOString();
    await onUpdateTask({ ...task, due_at: nextIso, status: task.status === 'inbox' ? 'todo' : task.status });
    setMenuId(null);
  };

  const handleSaveTime = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTimeTask) return;
    const nextIso = new Date(`${selectedDate}T${editTimeValue || '09:00'}:00`).toISOString();
    await onUpdateTask({ ...editingTimeTask, due_at: nextIso });
    setEditingTimeTask(null);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await onCreateScheduledTask({
      title: newTitle.trim(),
      time: newTime || '09:00',
      priority: newPriority,
      subjectId: newSubjectId || selectedSubjectId || null,
    });
    setNewTitle('');
    setAddOpen(false);
  };

  return (
    <Card className="p-4 sm:p-5 flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
            <Clock className="h-3.5 w-3.5" />
          </span>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">
              Schedule
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] font-num">
              {scheduled.length} time-slotted
            </p>
          </div>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            setNewSubjectId(selectedSubjectId);
            setAddOpen(true);
          }}
          aria-label="Add to schedule"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[image:var(--grad-primary)] text-white shadow-sm hover:brightness-110 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </motion.button>
      </div>

      {scheduled.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-8 gap-2">
          <CalendarPlus className="h-6 w-6 text-[var(--text-muted)] opacity-50" />
          <p className="text-xs text-[var(--text-muted)] max-w-[200px]">
            No timed tasks for this day yet. Tap <strong>+</strong> to plan your blocks.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 flex-1">
          {scheduled.map((task) => {
            const sub = subjects.find((s) => s.id === task.subject_id);
            const parsed = parseTaskNotes(task.notes);
            const subDone = parsed.subtasks.filter((s) => s.done).length;
            const expanded = expandedId === task.id;
            const menuOpen = menuId === task.id;
            const done = task.status === 'done';

            return (
              <div
                key={task.id}
                className={cn(
                  'relative rounded-[16px] border p-3 transition-colors',
                  done
                    ? 'border-[var(--border)] bg-[var(--surface-alt)]/30 opacity-75'
                    : 'border-[var(--border)] bg-[var(--surface-alt)]/55 hover:border-[var(--border-strong)]',
                )}
              >
                <div className="flex items-start gap-2.5">
                  {/* Time slot column */}
                  <div className="shrink-0 w-[60px] pt-0.5 text-left">
                    <p className="text-[11px] font-bold font-num text-[var(--text)] leading-tight">
                      {task.due_at ? formatTimeLabel(task.due_at) : '--:--'}
                    </p>
                    {sub && (
                      <span
                        className="inline-block h-1 w-6 rounded-full mt-1"
                        style={{ backgroundColor: sub.color }}
                      />
                    )}
                  </div>

                  {/* Check + Title + Subtask pill */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleTask(task)}
                        aria-label={`Mark ${task.title} ${done ? 'incomplete' : 'complete'}`}
                        className="mt-0.5 text-[var(--text-muted)] hover:text-[var(--accent-tasks)] shrink-0 cursor-pointer"
                      >
                        {done ? (
                          <CheckCircle2 className="h-4.5 w-4.5 text-[var(--accent-habits)]" />
                        ) : (
                          <Circle className="h-4.5 w-4.5" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            'text-sm font-semibold leading-snug',
                            done && 'line-through text-[var(--text-muted)]',
                          )}
                        >
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <button
                            type="button"
                            onClick={() => setExpandedId(expanded ? null : task.id)}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-[10px] font-semibold font-num text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                          >
                            {expanded ? (
                              <ChevronDown className="h-3 w-3" />
                            ) : (
                              <ChevronRight className="h-3 w-3" />
                            )}
                            subtasks {subDone}/{parsed.subtasks.length}
                          </button>
                          {!done && (
                            <button
                              type="button"
                              onClick={() => onFocusTask(task)}
                              title="Start focus session on this task"
                              className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--primary)] hover:brightness-105 cursor-pointer"
                            >
                              <Play className="h-2.5 w-2.5" /> Focus
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ... Action menu */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      aria-label={`Actions for ${task.title}`}
                      onClick={() => setMenuId(menuOpen ? null : task.id)}
                      className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)] cursor-pointer"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                    {menuOpen && (
                      <div
                        className="absolute right-0 mt-1 w-44 rounded-[14px] border border-[var(--border-strong)] bg-[var(--glass-strong)] backdrop-blur-2xl shadow-[var(--shadow-popover)] p-1.5 z-30"
                        onMouseLeave={() => setMenuId(null)}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditTimeValue(task.due_at ? formatTime24(task.due_at) : '09:00');
                            setEditingTimeTask(task);
                            setMenuId(null);
                          }}
                          className="w-full text-left rounded-[10px] px-2.5 py-2 text-xs hover:bg-[var(--surface-alt)] cursor-pointer"
                        >
                          Edit time
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleMoveTomorrow(task)}
                          className="w-full text-left rounded-[10px] px-2.5 py-2 text-xs hover:bg-[var(--surface-alt)] cursor-pointer"
                        >
                          Move to tomorrow
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onFocusTask(task);
                            setMenuId(null);
                          }}
                          className="w-full text-left rounded-[10px] px-2.5 py-2 text-xs hover:bg-[var(--surface-alt)] cursor-pointer"
                        >
                          Start focus timer
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteTask(task);
                            setMenuId(null);
                          }}
                          className="w-full flex items-center gap-1.5 text-left rounded-[10px] px-2.5 py-2 text-xs text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Inline expandable subtasks */}
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 pt-2.5 border-t border-[var(--border)] space-y-2 pl-2">
                        {parsed.subtasks.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => void handleToggleSubtask(task, st.id)}
                            className="w-full flex items-center gap-2 text-left text-xs cursor-pointer hover:opacity-85"
                          >
                            <span
                              className={cn(
                                'flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border',
                                st.done
                                  ? 'border-transparent bg-[var(--accent-habits)] text-white'
                                  : 'border-[var(--border-strong)]',
                              )}
                            >
                              {st.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                            </span>
                            <span className={cn(st.done && 'line-through text-[var(--text-muted)]')}>
                              {st.text}
                            </span>
                          </button>
                        ))}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleAddSubtask(task);
                          }}
                          className="flex gap-1.5 pt-1"
                        >
                          <input
                            type="text"
                            value={subInput[task.id] ?? ''}
                            onChange={(e) =>
                              setSubInput((prev) => ({ ...prev, [task.id]: e.target.value }))
                            }
                            placeholder="Add subtask..."
                            className="flex-1 h-8 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--primary)]"
                          />
                          <button
                            type="submit"
                            className="rounded-[10px] bg-[var(--surface)] border border-[var(--border)] px-2.5 text-xs font-semibold hover:bg-[var(--surface-alt)] cursor-pointer"
                          >
                            Add
                          </button>
                        </form>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}

      {/* Add to schedule modal */}
      <Modal
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add to schedule"
        description={`Schedule a task block for ${selectedDate}.`}
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div>
            <Label htmlFor="sch-title">Task title</Label>
            <Input
              id="sch-title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Deep work: design review"
              required
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="sch-time">Time</Label>
              <Input
                id="sch-time"
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="sch-prio">Priority</Label>
              <Select
                id="sch-prio"
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="sch-area">Life area</Label>
            <Select
              id="sch-area"
              value={newSubjectId}
              onChange={(e) => setNewSubjectId(e.target.value)}
            >
              <option value="">None</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit" className="w-full">
            Schedule task
          </Button>
        </form>
      </Modal>

      {/* Edit time modal */}
      <Modal
        open={Boolean(editingTimeTask)}
        onOpenChange={(open) => !open && setEditingTimeTask(null)}
        title="Edit scheduled time"
      >
        <form onSubmit={handleSaveTime} className="space-y-4">
          <div>
            <Label htmlFor="ed-time">New time for {editingTimeTask?.title}</Label>
            <Input
              id="ed-time"
              type="time"
              value={editTimeValue}
              onChange={(e) => setEditTimeValue(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full">
            Save time
          </Button>
        </form>
      </Modal>
    </Card>
  );
}
