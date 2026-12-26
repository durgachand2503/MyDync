import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  ExternalLink,
  Flame,
  Plus,
  Settings2,
  Timer,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { useUserData } from '@/app/useUserData';
import {
  createTask,
  restoreSoftDeleted,
  softDeleteAndQueue,
  toggleTaskComplete,
} from '@/db/actions';
import { useUIStore } from '@/store';
import {
  buildFullIcsExport,
  buildGoogleCalendarUrl,
  parseIcsEvents,
} from '@/lib/calendar';
import { isHabitScheduledOnDate } from '@/lib/analytics';
import { formatDurationMin, toLocalDateStr, todayLocal } from '@/lib/dates';
import { downloadTextFile, cn } from '@/lib/utils';
import type { Task, TaskPriority } from '@/types';
import { Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toDateStr(year: number, monthZeroIdx: number, day: number): string {
  return `${year}-${String(monthZeroIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function CalendarPage({ embedded = false }: { embedded?: boolean }) {
  const { userId } = useAuth();
  const { tasks, habits, habitLogs, focusSessions, diaryEntries, subjects } = useUserData();
  const pushToast = useUIStore((s) => s.pushToast);

  const today = todayLocal();
  const [selectedDate, setSelectedDate] = useState(today);
  const [viewYear, setViewYear] = useState(() => Number(today.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(today.slice(5, 7)) - 1);

  // Add event modal
  const [addOpen, setAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('09:00');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newSubjectId, setNewSubjectId] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const { monthLabel, cells } = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const label = firstDay.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0..Sun=6
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const list: Array<{ dateStr: string; day: number; inMonth: boolean }> = [];
    // Leading empty cells from previous month
    const prevDays = new Date(viewYear, viewMonth, 0).getDate();
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = prevDays - i;
      const pm = viewMonth === 0 ? 11 : viewMonth - 1;
      const py = viewMonth === 0 ? viewYear - 1 : viewYear;
      list.push({ dateStr: toDateStr(py, pm, d), day: d, inMonth: false });
    }
    // Current month
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({ dateStr: toDateStr(viewYear, viewMonth, d), day: d, inMonth: true });
    }
    // Trailing cells to fill week row
    let nextDay = 1;
    while (list.length % 7 !== 0) {
      const nm = viewMonth === 11 ? 0 : viewMonth + 1;
      const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
      list.push({ dateStr: toDateStr(ny, nm, nextDay), day: nextDay, inMonth: false });
      nextDay += 1;
    }
    return { monthLabel: label, cells: list };
  }, [viewYear, viewMonth]);

  // Precompute indicator dots per date
  const dotsByDate = useMemo(() => {
    const map = new Map<string, { tasks: number; focus: number; diary: boolean; habitsDone: number }>();
    const ensure = (d: string) => {
      let entry = map.get(d);
      if (!entry) {
        entry = { tasks: 0, focus: 0, diary: false, habitsDone: 0 };
        map.set(d, entry);
      }
      return entry;
    };
    for (const t of tasks) {
      if (t.deleted_at || !t.due_at) continue;
      ensure(toLocalDateStr(new Date(t.due_at))).tasks += 1;
    }
    for (const f of focusSessions) {
      if (f.deleted_at) continue;
      ensure(toLocalDateStr(new Date(f.started_at))).focus += 1;
    }
    for (const d of diaryEntries) {
      if (d.deleted_at || (!d.title.trim() && !d.body_text.trim())) continue;
      ensure(d.entry_date).diary = true;
    }
    for (const hl of habitLogs) {
      if (hl.deleted_at || hl.status !== 'done') continue;
      ensure(hl.log_date).habitsDone += 1;
    }
    return map;
  }, [tasks, focusSessions, diaryEntries, habitLogs]);

  // Selected day agenda details
  const agenda = useMemo(() => {
    const dayTasks = tasks
      .filter((t) => !t.deleted_at && t.due_at && toLocalDateStr(new Date(t.due_at)) === selectedDate)
      .sort((a, b) => (a.due_at ?? '').localeCompare(b.due_at ?? ''));
    const dayFocus = focusSessions
      .filter((f) => !f.deleted_at && toLocalDateStr(new Date(f.started_at)) === selectedDate)
      .sort((a, b) => a.started_at.localeCompare(b.started_at));
    const dayDiary = diaryEntries.find(
      (d) => !d.deleted_at && d.entry_date === selectedDate && (d.title.trim() || d.body_text.trim()),
    );
    const dayHabits = habits.filter(
      (h) => !h.deleted_at && !h.archived_at && h.type === 'build' && isHabitScheduledOnDate(h, selectedDate),
    );
    const doneHabitIds = new Set(
      habitLogs
        .filter((l) => !l.deleted_at && l.log_date === selectedDate && l.status === 'done')
        .map((l) => l.habit_id),
    );

    const totalFocusMin = Math.round(dayFocus.reduce((acc, s) => acc + s.duration_sec, 0) / 60);

    return { dayTasks, dayFocus, totalFocusMin, dayDiary, dayHabits, doneHabitIds };
  }, [tasks, focusSessions, diaryEntries, habits, habitLogs, selectedDate]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const jumpToday = () => {
    setSelectedDate(today);
    setViewYear(Number(today.slice(0, 4)));
    setViewMonth(Number(today.slice(5, 7)) - 1);
  };

  const handleExportIcs = () => {
    const ics = buildFullIcsExport({ tasks, focusSessions, habits });
    downloadTextFile(`mydync-calendar-${today}.ics`, ics, 'text/calendar;charset=utf-8');
    pushToast({ title: 'Exported .ics calendar file', variant: 'success' });
  };

  const handleImportIcs = async (file: File) => {
    if (!userId) return;
    try {
      const text = await file.text();
      const events = parseIcsEvents(text);
      if (events.length === 0) {
        pushToast({ title: 'No calendar events found in that .ics file.', variant: 'danger' });
        return;
      }
      const capped = events.slice(0, 50);
      await Promise.all(
        capped.map((ev) =>
          createTask(userId, {
            title: ev.title,
            due_at: ev.dueAt,
            notes: ev.notes,
            priority: 'medium',
            status: 'todo',
          }),
        ),
      );
      pushToast({
        title: `Imported ${capped.length} event${capped.length === 1 ? '' : 's'} as tasks`,
        variant: 'success',
      });
    } catch {
      pushToast({ title: 'Could not read that .ics file.', variant: 'danger' });
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !newTitle.trim()) return;
    const dueIso = new Date(`${selectedDate}T${newTime || '09:00'}:00`).toISOString();
    await createTask(userId, {
      title: newTitle.trim(),
      due_at: dueIso,
      priority: newPriority,
      subject_id: newSubjectId || null,
      notes: newNotes.trim(),
      status: 'todo',
    });
    setNewTitle('');
    setNewNotes('');
    setAddOpen(false);
    pushToast({ title: 'Event scheduled', variant: 'success' });
  };

  const selectedDateFormatted = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  }, [selectedDate]);

  return (
    <div className="space-y-5">
      {/* Header & Calendar Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {embedded ? (
          <p className="text-sm text-[var(--text-muted)]">
            View tasks, focus sessions, habits, and diary across time — or sync with Google & Apple Calendar.
          </p>
        ) : (
          <div>
            <h1 className="font-display text-[1.85rem] font-bold tracking-tight">Calendar</h1>
            <p className="text-sm text-[var(--text-muted)]">
              See your tasks, focus sessions, habits, and diary across time — or sync with Google & Apple Calendar.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-alt)] cursor-pointer min-h-[38px]">
            <Upload className="h-3.5 w-3.5 text-[var(--primary)]" /> Import .ics
            <input
              type="file"
              accept=".ics,text/calendar"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImportIcs(file);
                e.target.value = '';
              }}
            />
          </label>
          <Button variant="outline" size="sm" onClick={handleExportIcs}>
            <Download className="h-3.5 w-3.5" /> Export .ics
          </Button>
          <Link
            to="/settings?tab=calendar"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-3.5 py-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text)] min-h-[38px]"
          >
            <Settings2 className="h-3.5 w-3.5" /> Live Feed
          </Link>
        </div>
      </div>

      {/* Main Split Layout: Month Grid + Day Agenda */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5 items-start">
        {/* Month Grid */}
        <Card className="p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-lg font-bold">{monthLabel}</h2>
              <button
                type="button"
                onClick={jumpToday}
                className="rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--primary)] hover:brightness-105 cursor-pointer"
              >
                Today
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => shiftMonth(-1)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/60 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => shiftMonth(1)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/60 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((w) => (
              <span key={w} className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] py-1">
                {w}
              </span>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {cells.map((cell) => {
              const active = cell.dateStr === selectedDate;
              const isToday = cell.dateStr === today;
              const dots = dotsByDate.get(cell.dateStr);
              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={cn(
                    'relative flex flex-col items-center justify-between rounded-[14px] p-1.5 sm:p-2 min-h-[54px] sm:min-h-[68px] border transition-all cursor-pointer',
                    active
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)] shadow-xs'
                      : isToday
                        ? 'border-[var(--primary)]/45 bg-[var(--surface-alt)]/40'
                        : 'border-transparent hover:bg-[var(--surface-alt)]/60',
                    !cell.inMonth && 'opacity-38',
                  )}
                >
                  <span
                    className={cn(
                      'text-xs sm:text-sm font-bold font-num',
                      active || isToday ? 'text-[var(--primary)]' : 'text-[var(--text)]',
                    )}
                  >
                    {cell.day}
                  </span>
                  <div className="flex items-center justify-center gap-1 h-2.5 flex-wrap">
                    {dots && dots.tasks > 0 && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: 'var(--accent-tasks)' }}
                        title={`${dots.tasks} task(s)`}
                      />
                    )}
                    {dots && dots.focus > 0 && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: 'var(--accent-finance)' }}
                        title={`${dots.focus} focus session(s)`}
                      />
                    )}
                    {dots && dots.habitsDone > 0 && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: 'var(--accent-habits)' }}
                        title={`${dots.habitsDone} habit(s) done`}
                      />
                    )}
                    {dots && dots.diary && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: 'var(--accent-diary)' }}
                        title="Diary entry"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--border)] text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-tasks)' }} /> Tasks
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-habits)' }} /> Habits
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-finance)' }} /> Focus
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--accent-diary)' }} /> Diary
            </span>
          </div>
        </Card>

        {/* Selected Day Agenda */}
        <Card className="p-5 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--primary)]">
                Selected Day
              </p>
              <h2 className="font-display text-lg font-bold mt-0.5">{selectedDateFormatted}</h2>
            </div>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setAddOpen(true)}
              aria-label="Schedule task on selected day"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[image:var(--grad-primary)] text-white shadow-sm hover:brightness-110 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </motion.button>
          </div>

          {/* Tasks */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5 text-[var(--accent-tasks)]" /> Tasks & Events
              </span>
              <span className="font-num">{agenda.dayTasks.length}</span>
            </div>

            {agenda.dayTasks.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] rounded-[12px] bg-[var(--surface-alt)]/45 px-3 py-2.5">
                Nothing scheduled. Tap <strong>+</strong> to add an event.
              </p>
            ) : (
              <div className="space-y-2">
                {agenda.dayTasks.map((task: Task) => {
                  const done = task.status === 'done';
                  const timeStr = task.due_at
                    ? new Date(task.due_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
                    : '';
                  return (
                    <div
                      key={task.id}
                      className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/40 p-3 space-y-2"
                    >
                      <div className="flex items-start gap-2">
                        <button
                          type="button"
                          onClick={() => userId && void toggleTaskComplete(userId, task)}
                          className="mt-0.5 text-[var(--text-muted)] hover:text-[var(--accent-tasks)] cursor-pointer shrink-0"
                          aria-label={`Toggle ${task.title}`}
                        >
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 text-[var(--accent-habits)]" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className={cn('text-sm font-semibold leading-snug', done && 'line-through opacity-60')}>
                            {task.title}
                          </p>
                          {timeStr && (
                            <p className="text-[11px] font-num text-[var(--text-muted)] mt-0.5">
                              {timeStr}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1 pt-1 border-t border-[var(--border)]/60">
                        <a
                          href={buildGoogleCalendarUrl(task)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold bg-[var(--surface)] border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                        >
                          <ExternalLink className="h-2.5 w-2.5" /> Google Cal
                        </a>
                        <button
                          type="button"
                          aria-label={`Delete ${task.title}`}
                          onClick={() => {
                            void softDeleteAndQueue('tasks', task.id);
                            pushToast({
                              title: `Deleted "${task.title}"`,
                              undoLabel: 'Undo',
                              onUndo: () => void restoreSoftDeleted('tasks', task.id),
                            });
                          }}
                          className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Focus Summary */}
          <div className="space-y-2 pt-3 border-t border-[var(--border)]">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Timer className="h-3.5 w-3.5 text-[var(--accent-finance)]" /> Focus logged
              </span>
              <span className="font-num text-[var(--text)]">
                {formatDurationMin(agenda.totalFocusMin)}
              </span>
            </div>
          </div>

          {/* Habits Summary */}
          <div className="space-y-2 pt-3 border-t border-[var(--border)]">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-[var(--accent-habits)]" /> Habits
              </span>
              <span className="font-num">
                {agenda.dayHabits.filter((h) => agenda.doneHabitIds.has(h.id)).length}/{agenda.dayHabits.length}
              </span>
            </div>
          </div>

          {/* Diary Entry Link */}
          <div className="pt-3 border-t border-[var(--border)]">
            <Link
              to={`/diary/${selectedDate}`}
              className="flex items-center justify-between rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/50 px-3.5 py-2.5 text-xs font-semibold text-[var(--accent-diary)] hover:border-[var(--accent-diary)]/45 transition-colors"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <BookOpen className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  {agenda.dayDiary?.title || (agenda.dayDiary ? 'View diary entry' : 'Write diary for this day')}
                </span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Add Scheduled Event Modal */}
      <Modal
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Schedule event"
        description={`Adds a scheduled task on ${selectedDateFormatted}.`}
      >
        <form onSubmit={handleAddEvent} className="space-y-4">
          <div>
            <Label htmlFor="cal-title">Title</Label>
            <Input
              id="cal-title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Team sync, gym session, study block..."
              required
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cal-time">Time</Label>
              <Input
                id="cal-time"
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="cal-prio">Priority</Label>
              <Select
                id="cal-prio"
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
            <Label htmlFor="cal-area">Area (optional)</Label>
            <Select
              id="cal-area"
              value={newSubjectId}
              onChange={(e) => setNewSubjectId(e.target.value)}
            >
              <option value="">None</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="cal-notes">Notes (optional)</Label>
            <Input
              id="cal-notes"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Details or meeting link..."
            />
          </div>
          <Button type="submit" className="w-full">
            Save to calendar
          </Button>
        </form>
      </Modal>
    </div>
  );
}
