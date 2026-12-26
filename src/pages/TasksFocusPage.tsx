import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { useAuth } from '@/app/AuthContext';
import { useUserData } from '@/app/useUserData';
import {
  addSubject,
  createTask,
  logFocusSession,
  restoreSoftDeleted,
  softDeleteAndQueue,
  toggleTaskComplete,
} from '@/db/actions';
import { useTimerStore, useUIStore } from '@/store';
import { formatDurationMin, formatTimerSec, shiftDateStr, toLocalDateStr, todayLocal } from '@/lib/dates';
import type { Task, TaskPriority } from '@/types';
import { Button, Card, Chip, Input, Label, Modal, SegmentedControl, Select } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/charts/ProgressRing';

type TaskView = 'today' | 'upcoming' | 'inbox' | 'all' | 'completed';

export function TasksFocusPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'focus' ? 'focus' : searchParams.get('tab') === 'stats' ? 'stats' : 'tasks';
  const [tab, setTab] = useState<'tasks' | 'focus' | 'stats'>(initialTab);

  useEffect(() => {
    const param = searchParams.get('tab');
    if (param === 'focus' || param === 'stats' || param === 'tasks') setTab(param);
  }, [searchParams]);

  const handleTabChange = (next: 'tasks' | 'focus' | 'stats') => {
    setTab(next);
    setSearchParams(next === 'tasks' ? {} : { tab: next }, { replace: true });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[1.75rem] font-bold tracking-tight">Tasks & Focus</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Capture tasks quickly and protect uninterrupted focus blocks.
          </p>
        </div>
        <SegmentedControl
          value={tab}
          onChange={handleTabChange}
          accent="var(--accent-tasks)"
          options={[
            { value: 'tasks', label: 'Tasks' },
            { value: 'focus', label: 'Focus timer' },
            { value: 'stats', label: 'Study stats' },
          ]}
        />
      </div>

      {tab === 'tasks' && <TasksTab />}
      {tab === 'focus' && <FocusTab />}
      {tab === 'stats' && <StudyStatsTab />}
    </div>
  );
}

function TasksTab() {
  const { userId } = useAuth();
  const { tasks, subjects } = useUserData();
  const { pushToast } = useUIStore();
  const today = todayLocal();

  const [view, setView] = useState<TaskView>('today');
  const [inlineTitle, setInlineTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [newSubjectOpen, setNewSubjectOpen] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');

  const filtered = useMemo(() => {
    const prioRank = { high: 0, medium: 1, low: 2 };
    const list = tasks.filter((t) => {
      if (view === 'completed') return t.status === 'done';
      if (t.status === 'done') return false;
      if (view === 'inbox') return t.status === 'inbox';
      if (view === 'today') return !t.due_at || toLocalDateStr(new Date(t.due_at)) <= today;
      if (view === 'upcoming') return Boolean(t.due_at && toLocalDateStr(new Date(t.due_at)) > today);
      return true;
    });
    return list.sort((a, b) => {
      const pd = prioRank[a.priority] - prioRank[b.priority];
      if (pd !== 0) return pd;
      if (a.due_at && b.due_at) return a.due_at.localeCompare(b.due_at);
      return a.due_at ? -1 : b.due_at ? 1 : a.sort_order - b.sort_order;
    });
  }, [tasks, view, today]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !inlineTitle.trim()) return;
    await createTask(userId, {
      title: inlineTitle,
      priority,
      status: view === 'inbox' ? 'inbox' : 'todo',
      due_at: dueDate ? new Date(`${dueDate}T18:00:00`).toISOString() : null,
      subject_id: subjectId || null,
    });
    setInlineTitle('');
    setDueDate('');
  };

  const handleDelete = async (task: Task) => {
    await softDeleteAndQueue('tasks', task.id);
    pushToast({
      title: `Deleted "${task.title}"`,
      undoLabel: 'Undo',
      onUndo: () => void restoreSoftDeleted('tasks', task.id),
    });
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
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['today', 'Today'],
            ['upcoming', 'Upcoming'],
            ['inbox', 'Inbox'],
            ['all', 'All open'],
            ['completed', 'Completed'],
          ] as Array<[TaskView, string]>
        ).map(([k, label]) => (
          <Chip
            key={k}
            active={view === k}
            accent="var(--accent-tasks)"
            onClick={() => setView(k)}
          >
            {label}
          </Chip>
        ))}
      </div>

      {/* Inline quick add */}
      <Card className="p-4">
        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2.5">
          <Input
            value={inlineTitle}
            onChange={(e) => setInlineTitle(e.target.value)}
            placeholder={view === 'inbox' ? 'Brain-dump a task and press Enter...' : 'Add a task and press Enter...'}
            className="flex-1"
          />
          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <Select
              aria-label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-[110px]"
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
              className="w-[148px]"
            />
            <Select
              aria-label="Subject"
              value={subjectId}
              onChange={(e) => {
                if (e.target.value === '__new__') setNewSubjectOpen(true);
                else setSubjectId(e.target.value);
              }}
              className="w-[130px]"
            >
              <option value="">No tag</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
              <option value="__new__">+ New tag</option>
            </Select>
            <Button type="submit">
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
        </form>
      </Card>

      {/* Task list */}
      {filtered.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--text-muted)]">
          No tasks in this view.
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((task) => {
            const subject = subjects.find((s) => s.id === task.subject_id);
            return (
              <Card
                key={task.id}
                className="p-3.5 px-4 flex items-center gap-3 hover:border-[var(--accent-tasks)] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => userId && void toggleTaskComplete(userId, task)}
                  aria-label={`Mark ${task.title} ${task.status === 'done' ? 'incomplete' : 'complete'}`}
                  className="text-[var(--text-muted)] hover:text-[var(--accent-tasks)] cursor-pointer shrink-0"
                >
                  {task.status === 'done' ? (
                    <CheckCircle2 className="h-5 w-5 text-[var(--accent-habits)]" />
                  ) : (
                    <Circle className="h-5 w-5" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium truncate ${task.status === 'done' ? 'line-through text-[var(--text-muted)]' : ''}`}>
                    {task.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-[var(--text-muted)]">
                    <span
                      className="font-medium capitalize"
                      style={{
                        color:
                          task.priority === 'high'
                            ? 'var(--danger)'
                            : task.priority === 'medium'
                              ? 'var(--accent-finance)'
                              : 'var(--text-muted)',
                      }}
                    >
                      {task.priority}
                    </span>
                    {subject && (
                      <span className="rounded-full bg-[var(--surface-alt)] px-2 py-0.5 text-[10px]">
                        {subject.name}
                      </span>
                    )}
                    {task.due_at && (
                      <span>{toLocalDateStr(new Date(task.due_at))}</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${task.title}`}
                  onClick={() => void handleDelete(task)}
                  className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Card>
            );
          })}
        </div>
      )}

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
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 250);
    return () => window.clearInterval(id);
  }, []);

  // Screen Wake Lock while focusing (Spec Section 5.3)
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
    timer.reset();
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5 items-start">
      <Card className="p-6 sm:p-8 flex flex-col items-center gap-6">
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

        <ProgressRing
          value={timer.mode === 'stopwatch' ? elapsed % 3600 : elapsed}
          max={timer.mode === 'stopwatch' ? 3600 : Math.max(1, planned)}
          size={220}
          strokeWidth={12}
          color={timer.phase === 'focus' ? 'var(--accent-tasks)' : 'var(--accent-habits)'}
          label="Focus timer"
        >
          <span className="text-[2.75rem] font-bold tracking-tight tabular-nums leading-none">
            {formatTimerSec(displaySec)}
          </span>
          <span className="text-xs text-[var(--text-muted)] mt-2 capitalize">
            {timer.mode === 'stopwatch' ? 'Elapsed' : `Cycle ${timer.cycle} · ${timer.phase.replace('_', ' ')}`}
          </span>
        </ProgressRing>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <Button
            size="lg"
            onClick={() => (timer.running ? timer.pause() : timer.start())}
          >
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

        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[var(--text-muted)]">
          <button
            type="button"
            onClick={() => timer.setConfig({ soundEnabled: !timer.soundEnabled })}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 cursor-pointer hover:bg-[var(--surface-alt)]"
          >
            {timer.soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            Sound {timer.soundEnabled ? 'on' : 'off'}
          </button>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={timer.wakeLockEnabled}
              onChange={(e) => timer.setConfig({ wakeLockEnabled: e.target.checked })}
            />
            Keep screen awake
          </label>
        </div>
      </Card>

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
  const { focusSessions, subjects } = useUserData();
  const today = todayLocal();

  const data = useMemo(() => {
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

    const bySubject = new Map<string, number>();
    for (const s of focusSessions) {
      const key = s.subject_id ?? 'untagged';
      bySubject.set(key, (bySubject.get(key) ?? 0) + s.duration_sec);
    }

    return {
      daily,
      totalMin: Math.round(focusSessions.reduce((a, b) => a + b.duration_sec, 0) / 60),
      bySubject: Array.from(bySubject.entries()).map(([id, sec]) => ({
        name: subjects.find((s) => s.id === id)?.name ?? 'General',
        minutes: Math.round(sec / 60),
      })),
    };
  }, [focusSessions, subjects, today]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} />
              <YAxis stroke="var(--text-muted)" fontSize={12} />
              <Tooltip />
              <Bar dataKey="minutes" fill="var(--accent-tasks)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {data.bySubject.length > 0 && (
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold">By subject</h2>
          <div className="space-y-2">
            {data.bySubject.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <span>{item.name}</span>
                <span className="font-semibold tabular-nums">{formatDurationMin(item.minutes)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
