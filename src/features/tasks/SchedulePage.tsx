import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  GripVertical,
  Pencil,
  Play,
  Plus,
  Repeat,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useUserData } from '@/app/useUserData';
import { bulkPutAndQueue, putAndQueue, toggleTaskComplete } from '@/db/actions';
import { useTimerStore, useUIStore } from '@/app/store';
import {
  getBlocksForDate,
  SCHEDULE_CATEGORY_META,
  useScheduleStore,
  type ScheduleBlock,
  type ScheduleCategory,
} from '@/features/tasks';
import {
  formatDurationMin,
  formatReadableDate,
  shiftDateStr,
  toLocalDateStr,
  todayLocal,
} from '@/lib/dates';
import type { Task } from '@/types';
import { Button, Card, Input, Label, Modal, Select, Textarea } from '@/components/ui/primitives';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { cn } from '@/lib/utils';

const START_HOUR = 5; // 5 AM
const END_HOUR = 23; // 11 PM
const HOUR_HEIGHT = 64; // px per hour
const SNAP_MIN = 15; // snap dragging & resizing to 15-minute steps
const START_MIN = START_HOUR * 60;
const MAX_MIN = (END_HOUR + 1) * 60;
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);

function formatMinTo12h(totalMin: number): string {
  const clamped = ((totalMin % 1440) + 1440) % 1440;
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function formatHourShort(hour24: number): string {
  const h = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${h} ${hour24 >= 12 ? 'PM' : 'AM'}`;
}

function minToHHMM(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function hhmmToMin(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 9 * 60;
  return h * 60 + m;
}

function snapTo(min: number, step = SNAP_MIN): number {
  return Math.round(min / step) * step;
}

type ActiveDrag =
  | {
      kind: 'block-move';
      id: string;
      originY: number;
      originStartMin: number;
      durationMin: number;
      previewStartMin: number;
    }
  | {
      kind: 'block-resize';
      id: string;
      originY: number;
      originDurationMin: number;
      startMin: number;
      previewDurationMin: number;
    }
  | {
      kind: 'task-move';
      task: Task;
      originY: number;
      originStartMin: number;
      previewStartMin: number;
    };

export function SchedulePage({ embedded = false }: { embedded?: boolean }) {
  const { userId } = useAuth();
  const navigate = useNavigate();
  const { tasks } = useUserData();
  const { pushToast } = useUIStore();
  const timer = useTimerStore();
  const { blocks, addBlock, updateBlock, deleteBlock, toggleBlockDone, copyDayTo } =
    useScheduleStore();

  const today = todayLocal();
  const [selectedDate, setSelectedDate] = useState(today);
  const [nowMin, setNowMin] = useState(() => {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  });

  // Pointer drag state (move blocks, resize blocks, move scheduled tasks)
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const dragRef = useRef<ActiveDrag | null>(null);
  dragRef.current = activeDrag;

  // HTML5 drag-and-drop state (unscheduled queue -> timeline)
  const [draggingUnscheduledId, setDraggingUnscheduledId] = useState<string | null>(null);
  const [dropPreviewMin, setDropPreviewMin] = useState<number | null>(null);
  const [mobilePane, setMobilePane] = useState<'timeline' | 'queue'>('timeline');
  const timelineRef = useRef<HTMLDivElement | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleBlock | null>(null);
  const [title, setTitle] = useState('');
  const [startHHMM, setStartHHMM] = useState('09:00');
  const [durationMin, setDurationMin] = useState('60');
  const [category, setCategory] = useState<ScheduleCategory>('focus');
  const [repeat, setRepeat] = useState<'none' | 'daily' | 'weekdays'>('none');
  const [note, setNote] = useState('');

  // Keep live current-time line accurate every minute
  useEffect(() => {
    const id = window.setInterval(() => {
      const n = new Date();
      setNowMin(n.getHours() * 60 + n.getMinutes());
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Global pointer move / up listeners while dragging inside the timeline
  useEffect(() => {
    if (!activeDrag) return;

    const onMove = (e: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const deltaY = e.clientY - cur.originY;
      const deltaMin = (deltaY / HOUR_HEIGHT) * 60;

      if (cur.kind === 'block-move') {
        const nextStart = Math.max(
          START_MIN,
          Math.min(MAX_MIN - cur.durationMin, snapTo(cur.originStartMin + deltaMin)),
        );
        setActiveDrag({ ...cur, previewStartMin: nextStart });
      } else if (cur.kind === 'block-resize') {
        const nextDur = Math.max(
          15,
          Math.min(MAX_MIN - cur.startMin, snapTo(cur.originDurationMin + deltaMin)),
        );
        setActiveDrag({ ...cur, previewDurationMin: nextDur });
      } else if (cur.kind === 'task-move') {
        const nextStart = Math.max(
          START_MIN,
          Math.min(MAX_MIN - 30, snapTo(cur.originStartMin + deltaMin)),
        );
        setActiveDrag({ ...cur, previewStartMin: nextStart });
      }
    };

    const onUp = () => {
      const cur = dragRef.current;
      setActiveDrag(null);
      if (!cur) return;

      if (cur.kind === 'block-move' && cur.previewStartMin !== cur.originStartMin) {
        updateBlock(cur.id, { startMin: cur.previewStartMin });
        pushToast({ title: `Moved to ${formatMinTo12h(cur.previewStartMin)}` });
      } else if (
        cur.kind === 'block-resize' &&
        cur.previewDurationMin !== cur.originDurationMin
      ) {
        updateBlock(cur.id, { durationMin: cur.previewDurationMin });
        pushToast({ title: `Duration set to ${formatDurationMin(cur.previewDurationMin)}` });
      } else if (cur.kind === 'task-move' && cur.previewStartMin !== cur.originStartMin) {
        const h = Math.floor(cur.previewStartMin / 60);
        const m = cur.previewStartMin % 60;
        const dueIso = new Date(
          `${selectedDate}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`,
        ).toISOString();
        void putAndQueue('tasks', { ...cur.task, due_at: dueIso });
        pushToast({
          title: `Rescheduled to ${formatMinTo12h(cur.previewStartMin)}`,
          description: cur.task.title,
          variant: 'success',
        });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [Boolean(activeDrag), selectedDate, updateBlock, pushToast]);

  const dayBlocks = useMemo(
    () => getBlocksForDate(blocks, selectedDate),
    [blocks, selectedDate],
  );

  // Tasks that have a due_at time on selectedDate
  const scheduledTasks = useMemo(() => {
    return tasks
      .filter((t) => t.due_at && toLocalDateStr(new Date(t.due_at)) === selectedDate)
      .map((t) => {
        const d = new Date(t.due_at!);
        return {
          task: t,
          startMin: d.getHours() * 60 + d.getMinutes(),
        };
      })
      .sort((a, b) => a.startMin - b.startMin);
  }, [tasks, selectedDate]);

  // Open tasks without a slot on selectedDate
  const unscheduledTasks = useMemo(() => {
    const rank = { high: 0, medium: 1, low: 2 };
    return tasks
      .filter(
        (t) =>
          t.status !== 'done' &&
          (!t.due_at || toLocalDateStr(new Date(t.due_at)) !== selectedDate),
      )
      .sort((a, b) => rank[a.priority] - rank[b.priority])
      .slice(0, 12);
  }, [tasks, selectedDate]);

  const stats = useMemo(() => {
    const totalPlannedMin = dayBlocks.reduce((acc, b) => acc + b.durationMin, 0);
    const doneBlocks = dayBlocks.filter((b) => b.completedDates.includes(selectedDate)).length;
    const doneTasks = scheduledTasks.filter((s) => s.task.status === 'done').length;
    return {
      count: dayBlocks.length + scheduledTasks.length,
      totalPlannedMin,
      doneCount: doneBlocks + doneTasks,
    };
  }, [dayBlocks, scheduledTasks, selectedDate]);

  const openNewBlock = (presetStartMin?: number) => {
    setEditing(null);
    setTitle('');
    const roundedNow = Math.min(22 * 60, Math.max(START_MIN, Math.ceil(nowMin / 30) * 30));
    setStartHHMM(minToHHMM(presetStartMin ?? (selectedDate === today ? roundedNow : 9 * 60)));
    setDurationMin('60');
    setCategory('focus');
    setRepeat('none');
    setNote('');
    setModalOpen(true);
  };

  const openEditBlock = (block: ScheduleBlock) => {
    setEditing(block);
    setTitle(block.title);
    setStartHHMM(minToHHMM(block.startMin));
    setDurationMin(String(block.durationMin));
    setCategory(block.category);
    setRepeat(block.repeat);
    setNote(block.note);
    setModalOpen(true);
  };

  const handleSaveBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const startMin = hhmmToMin(startHHMM);
    const dur = Math.max(15, Math.min(480, Number(durationMin) || 60));

    if (editing) {
      updateBlock(editing.id, {
        title: title.trim(),
        startMin,
        durationMin: dur,
        category,
        repeat,
        note: note.trim(),
      });
      pushToast({ title: 'Block updated', variant: 'success' });
    } else {
      addBlock({
        date: selectedDate,
        title: title.trim(),
        startMin,
        durationMin: dur,
        category,
        repeat,
        note: note.trim(),
      });
      pushToast({ title: 'Time block scheduled', variant: 'success' });
    }
    setModalOpen(false);
  };

  const findNextFreeMin = (): number => {
    const busy: Array<[number, number]> = [
      ...dayBlocks.map((b) => [b.startMin, b.startMin + b.durationMin] as [number, number]),
      ...scheduledTasks.map((s) => [s.startMin, s.startMin + 45] as [number, number]),
    ];
    let candidate =
      selectedDate === today ? Math.max(START_MIN, Math.ceil(nowMin / 30) * 30) : 9 * 60;
    while (candidate + 45 <= MAX_MIN) {
      const collides = busy.some(([s, e]) => candidate < e && candidate + 45 > s);
      if (!collides) return candidate;
      candidate += 30;
    }
    return 18 * 60;
  };

  const scheduleTaskAtMin = async (task: Task, slotMin: number) => {
    const clamped = Math.max(START_MIN, Math.min(MAX_MIN - 30, slotMin));
    const h = Math.floor(clamped / 60);
    const m = clamped % 60;
    const dueIso = new Date(
      `${selectedDate}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`,
    ).toISOString();
    await putAndQueue('tasks', { ...task, status: 'todo', due_at: dueIso });
    pushToast({
      title: `Scheduled at ${formatMinTo12h(clamped)}`,
      description: task.title,
      variant: 'success',
    });
  };

  const handleAutoPlan = async () => {
    const targets = unscheduledTasks.slice(0, 4);
    if (targets.length === 0) {
      pushToast({ title: 'No unscheduled tasks to place.' });
      return;
    }
    let cursor =
      selectedDate === today ? Math.max(START_MIN, Math.ceil(nowMin / 30) * 30) : 9 * 60;
    const busy: Array<[number, number]> = [
      ...dayBlocks.map((b) => [b.startMin, b.startMin + b.durationMin] as [number, number]),
      ...scheduledTasks.map((s) => [s.startMin, s.startMin + 45] as [number, number]),
    ];
    const plannedUpdates = [];
    for (const task of targets) {
      while (cursor + 45 <= MAX_MIN) {
        const collides = busy.some(([s, e]) => cursor < e && cursor + 45 > s);
        if (!collides) break;
        cursor += 30;
      }
      if (cursor >= MAX_MIN) break;
      const h = Math.floor(cursor / 60);
      const m = cursor % 60;
      plannedUpdates.push({
        ...task,
        status: 'todo' as const,
        due_at: new Date(
          `${selectedDate}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`,
        ).toISOString(),
      });
      busy.push([cursor, cursor + 45]);
      cursor += 60;
    }
    if (plannedUpdates.length > 0) {
      await bulkPutAndQueue('tasks', plannedUpdates);
    }
    pushToast({
      title: `Auto-planned ${plannedUpdates.length} task${plannedUpdates.length === 1 ? '' : 's'}`,
      variant: 'success',
    });
  };

  const handleCopyYesterday = () => {
    const yesterday = shiftDateStr(selectedDate, -1);
    const copied = copyDayTo(yesterday, selectedDate);
    if (copied > 0) {
      pushToast({
        title: `Copied ${copied} block${copied === 1 ? '' : 's'} from yesterday`,
        variant: 'success',
      });
    } else {
      pushToast({ title: 'No new blocks from yesterday to copy.' });
    }
  };

  const handleStartFocus = (titleText: string, durMin: number, taskId?: string) => {
    timer.setConfig({
      mode: 'pomodoro',
      focusMinutes: Math.max(5, Math.min(120, durMin)),
      taskId: taskId ?? null,
    });
    timer.setPhase('focus');
    timer.start();
    pushToast({ title: `Focus started: ${titleText}`, variant: 'success' });
    navigate('/tasks?tab=focus');
  };

  // Convert clientY to snapped minutes on the timeline (for external HTML5 drop)
  const getMinFromClientY = (clientY: number): number => {
    const rect = timelineRef.current?.getBoundingClientRect();
    if (!rect) return 9 * 60;
    const relY = Math.max(0, Math.min(rect.height, clientY - rect.top));
    const rawMin = visibleStartMin + (relY / HOUR_HEIGHT) * 60;
    return Math.max(START_MIN, Math.min(MAX_MIN - 30, snapTo(rawMin)));
  };

  const handleTimelineDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!draggingUnscheduledId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropPreviewMin(getMinFromClientY(e.clientY));
  };

  const handleTimelineDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/mydync-task-id') || draggingUnscheduledId;
    const targetMin = getMinFromClientY(e.clientY);
    setDraggingUnscheduledId(null);
    setDropPreviewMin(null);
    if (!taskId) return;
    const task = tasks.find((t) => t.id === taskId);
    if (task) await scheduleTaskAtMin(task, targetMin);
  };

  const isToday = selectedDate === today;
  const nowLineTop =
    isToday && nowMin >= START_MIN && nowMin <= MAX_MIN
      ? ((nowMin - START_MIN) / 60) * HOUR_HEIGHT
      : null;

  // On mobile/initial render, show the first scheduled item or current hour instead of empty 5am–6am rows
  const earliestItemHour = useMemo(() => {
    const mins = [
      ...dayBlocks.map((b) => b.startMin),
      ...scheduledTasks.map((s) => s.startMin),
    ];
    if (mins.length === 0) return START_HOUR;
    return Math.max(START_HOUR, Math.floor(Math.min(...mins) / 60));
  }, [dayBlocks, scheduledTasks]);

  const [compactStart, setCompactStart] = useState(true);
  const effectiveStartHour = useMemo(() => {
    if (!compactStart) return START_HOUR;
    if (dayBlocks.length === 0 && scheduledTasks.length === 0) {
      return isToday ? Math.max(START_HOUR, Math.min(18, Math.floor(nowMin / 60) - 1)) : 8;
    }
    return Math.max(START_HOUR, Math.min(earliestItemHour - 1, 18));
  }, [compactStart, dayBlocks.length, scheduledTasks.length, isToday, nowMin, earliestItemHour]);

  const visibleStartMin = effectiveStartHour * 60;
  const visibleHours = HOURS.filter((h) => h >= effectiveStartHour);

  return (
    <div className="space-y-4 sm:space-y-5 min-w-0">
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight flex items-center gap-2.5">
              <CalendarClock className="h-6 w-6 text-[var(--primary)] shrink-0" />
              <span className="truncate">Daily Scheduler</span>
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
              Drag tasks or blocks onto the timeline, or resize block durations.
            </p>
          </div>
          <Button onClick={() => openNewBlock()} className="w-full sm:w-auto justify-center">
            <Plus className="h-4 w-4" /> Add block
          </Button>
        </div>
      )}

      {/* Date Navigation & Daily Summary Bar */}
      <Card className="p-3 sm:p-4 space-y-2.5 md:space-y-0 md:flex md:items-center md:justify-between md:gap-3">
        <div className="flex items-center justify-between md:justify-start gap-1 sm:gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous day"
            onClick={() => setSelectedDate((d) => shiftDateStr(d, -1))}
            className="h-8 w-8 shrink-0"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0 flex-1 md:flex-none md:min-w-[148px] text-center">
            <p className="text-sm font-bold truncate leading-tight">
              {formatReadableDate(selectedDate)}
              {isToday && (
                <span className="ml-1.5 text-[10px] font-semibold text-[var(--primary)]">
                  · Today
                </span>
              )}
            </p>
            {!isToday && (
              <p className="text-[10px] text-[var(--text-muted)] font-num">{selectedDate}</p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next day"
            onClick={() => setSelectedDate((d) => shiftDateStr(d, 1))}
            className="h-8 w-8 shrink-0"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          {!isToday && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setSelectedDate(today)}
              className="shrink-0 h-7 px-2.5 text-[11px]"
            >
              Today
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)] md:pt-0 md:border-t-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="rounded-full bg-[var(--surface-alt)] px-2.5 py-1 text-[11px] font-semibold font-num whitespace-nowrap">
              {stats.doneCount}/{stats.count} done
            </span>
            <span className="rounded-full bg-[var(--primary-soft)] text-[var(--primary)] px-2.5 py-1 text-[11px] font-semibold font-num whitespace-nowrap">
              {formatDurationMin(stats.totalPlannedMin)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyYesterday}
              className="h-8 px-2.5 text-xs"
            >
              <Copy className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Copy yesterday</span>
              <span className="sm:hidden">Copy</span>
            </Button>
            {embedded && (
              <Button size="sm" onClick={() => openNewBlock()} className="h-8 px-3 text-xs">
                <Plus className="h-3.5 w-3.5" /> Add
                <span className="hidden sm:inline"> block</span>
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Mobile & Tablet Pane Switcher (keeps timeline + tasks 1 tap apart) */}
      <div className="grid grid-cols-2 gap-1.5 rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/65 p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePane('timeline')}
          className={cn(
            'rounded-[12px] py-2 text-xs font-semibold transition-colors cursor-pointer min-h-[38px]',
            mobilePane === 'timeline'
              ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
              : 'text-[var(--text-muted)]',
          )}
        >
          Timeline ({stats.count})
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('queue')}
          className={cn(
            'rounded-[12px] py-2 text-xs font-semibold transition-colors cursor-pointer min-h-[38px]',
            mobilePane === 'queue'
              ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
              : 'text-[var(--text-muted)]',
          )}
        >
          Unscheduled ({unscheduledTasks.length})
        </button>
      </div>

      {/* Main Layout: Hourly Timeline + Unscheduled Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-4 sm:gap-5 items-start min-w-0">
        {/* Interactive Drag-and-Drop Timeline */}
        <Card
          className={cn(
            'p-3 sm:p-5 overflow-hidden min-w-0',
            mobilePane !== 'timeline' && 'hidden lg:block',
          )}
        >
          {effectiveStartHour > START_HOUR && (
            <button
              type="button"
              onClick={() => setCompactStart(false)}
              className="w-full mb-2.5 rounded-[10px] border border-dashed border-[var(--border)] bg-[var(--surface-alt)]/45 py-1.5 text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer transition-colors"
            >
              Show earlier hours (5 AM – {formatHourShort(effectiveStartHour - 1)})
            </button>
          )}
          <div
            ref={timelineRef}
            onDragOver={handleTimelineDragOver}
            onDragLeave={() => setDropPreviewMin(null)}
            onDrop={(e) => void handleTimelineDrop(e)}
            className={cn(
              'relative w-full min-w-0',
              activeDrag && 'select-none cursor-grabbing',
            )}
            style={{ height: visibleHours.length * HOUR_HEIGHT }}
          >
            {/* Hour Grid Rows */}
            {visibleHours.map((hour) => {
              const top = (hour - effectiveStartHour) * HOUR_HEIGHT;
              return (
                <div
                  key={hour}
                  className="absolute inset-x-0 flex items-start group"
                  style={{ top, height: HOUR_HEIGHT }}
                >
                  <span className="w-12 sm:w-16 shrink-0 -mt-2 text-[10px] sm:text-[11px] font-medium font-num text-[var(--text-muted)] select-none pr-1 whitespace-nowrap">
                    <span className="sm:hidden">{formatHourShort(hour)}</span>
                    <span className="hidden sm:inline">{formatMinTo12h(hour * 60)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => openNewBlock(hour * 60)}
                    aria-label={`Add block at ${formatMinTo12h(hour * 60)}`}
                    className="flex-1 h-full border-t border-dashed border-[var(--border)] hover:bg-[var(--primary-soft)]/30 active:bg-[var(--primary-soft)]/30 transition-colors cursor-pointer text-left px-2 flex items-start justify-end pt-1"
                  >
                    <span className="opacity-0 group-hover:opacity-100 text-[10px] font-semibold text-[var(--primary)] transition-opacity">
                      + Block
                    </span>
                  </button>
                </div>
              );
            })}

            {/* Drop Slot Preview when dragging from Unscheduled Queue */}
            {dropPreviewMin !== null && (
              <div
                className="pointer-events-none absolute left-[52px] sm:left-[70px] right-0.5 sm:right-1 z-30 rounded-[12px] border-2 border-dashed border-[var(--primary)] bg-[var(--primary-soft)]/60 flex items-center px-3 text-xs font-bold text-[var(--primary)] font-num"
                style={{
                  top: ((dropPreviewMin - visibleStartMin) / 60) * HOUR_HEIGHT + 2,
                  height: 44,
                }}
              >
                Drop at {formatMinTo12h(dropPreviewMin)}
              </div>
            )}

            {/* Current Time Indicator */}
            {nowLineTop !== null && nowMin >= visibleStartMin && (
              <div
                className="pointer-events-none absolute left-11 sm:left-14 right-0 z-20 flex items-center"
                style={{ top: ((nowMin - visibleStartMin) / 60) * HOUR_HEIGHT }}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--danger)] shadow-[0_0_8px_var(--danger)] shrink-0" />
                <div className="h-[2px] flex-1 bg-[var(--danger)]/85" />
              </div>
            )}

            {/* Draggable & Resizable Time Blocks */}
            {dayBlocks.map((block) => {
              const isMoving = activeDrag?.kind === 'block-move' && activeDrag.id === block.id;
              const isResizing = activeDrag?.kind === 'block-resize' && activeDrag.id === block.id;
              const displayStart = isMoving ? activeDrag.previewStartMin : block.startMin;
              const displayDuration = isResizing
                ? activeDrag.previewDurationMin
                : block.durationMin;

              const clampedStart = Math.max(visibleStartMin, displayStart);
              const top = ((clampedStart - visibleStartMin) / 60) * HOUR_HEIGHT + 2;
              const height = Math.max(44, (displayDuration / 60) * HOUR_HEIGHT - 4);
              const meta = SCHEDULE_CATEGORY_META[block.category];
              const done = block.completedDates.includes(selectedDate);

              return (
                <motion.div
                  key={block.id}
                  className={cn(
                    'absolute left-[52px] sm:left-[70px] right-0.5 sm:right-1 rounded-[14px] border px-1.5 sm:px-2.5 py-1.5 sm:py-2 flex flex-col justify-between backdrop-blur-md transition-shadow touch-none overflow-hidden',
                    isMoving || isResizing
                      ? 'z-30 shadow-xl ring-2 ring-[var(--primary)]/60 opacity-95'
                      : 'z-10',
                    done && 'opacity-60',
                  )}
                  style={{
                    top,
                    height,
                    backgroundColor: `color-mix(in srgb, ${meta.color} 15%, var(--surface))`,
                    borderColor: `color-mix(in srgb, ${meta.color} 45%, var(--border))`,
                  }}
                >
                  <div className="flex items-start justify-between gap-1 sm:gap-2 min-w-0">
                    <div className="flex items-start gap-1 sm:gap-1.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.currentTarget.setPointerCapture?.(e.pointerId);
                          setActiveDrag({
                            kind: 'block-move',
                            id: block.id,
                            originY: e.clientY,
                            originStartMin: block.startMin,
                            durationMin: block.durationMin,
                            previewStartMin: block.startMin,
                          });
                        }}
                        aria-label={`Drag ${block.title}`}
                        title="Drag to move"
                        className="mt-0.5 p-1 text-[var(--text-muted)] hover:text-[var(--text)] cursor-grab active:cursor-grabbing shrink-0 touch-none"
                      >
                        <GripVertical className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleBlockDone(block.id, selectedDate)}
                        aria-label={`Mark ${block.title} ${done ? 'undone' : 'done'}`}
                        className="mt-1 shrink-0 cursor-pointer"
                        style={{ color: meta.color }}
                      >
                        {done ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className={cn('text-xs font-bold truncate leading-tight', done && 'line-through')}>
                          {block.title}
                        </p>
                        <p className="text-[10px] text-[var(--text-muted)] font-num flex items-center gap-1 sm:gap-1.5 truncate mt-0.5">
                          <span className={cn((isMoving || isResizing) && 'font-bold text-[var(--primary)]')}>
                            {formatMinTo12h(displayStart)} · {formatDurationMin(displayDuration)}
                          </span>
                          <span className="hidden sm:inline font-semibold" style={{ color: meta.color }}>
                            {meta.label}
                          </span>
                          {block.repeat !== 'none' && (
                            <span className="hidden md:inline-flex items-center gap-0.5 capitalize">
                              <Repeat className="h-2.5 w-2.5" /> {block.repeat}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0 shrink-0">
                      {!done && (
                        <button
                          type="button"
                          onClick={() => handleStartFocus(block.title, block.durationMin)}
                          title="Start focus timer"
                          aria-label={`Start focus for ${block.title}`}
                          className="p-1 sm:p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--primary)] cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditBlock(block)}
                        aria-label={`Edit ${block.title}`}
                        className="p-1 sm:p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: 'Delete time block?',
                            description: `Remove "${block.title}" from your daily schedule?`,
                            confirmLabel: 'Delete',
                            variant: 'danger',
                          });
                          if (!ok) return;
                          deleteBlock(block.id);
                          pushToast({ title: 'Block deleted' });
                        }}
                        aria-label={`Delete ${block.title}`}
                        className="hidden sm:inline-flex p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Bottom Resize Handle */}
                  <div
                    role="separator"
                    aria-label={`Resize ${block.title} duration`}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      setActiveDrag({
                        kind: 'block-resize',
                        id: block.id,
                        originY: e.clientY,
                        originDurationMin: block.durationMin,
                        startMin: block.startMin,
                        previewDurationMin: block.durationMin,
                      });
                    }}
                    title="Drag bottom edge to resize duration"
                    className="h-3 -mx-2 -mb-1.5 sm:-mx-2.5 sm:-mb-2 cursor-ns-resize flex items-center justify-center group touch-none"
                  >
                    <span className="h-1 w-8 rounded-full bg-[var(--border-strong)] opacity-45 group-hover:opacity-100 transition-opacity" />
                  </div>
                </motion.div>
              );
            })}

            {/* Draggable Due Tasks Overlaid on Timeline */}
            {scheduledTasks.map(({ task, startMin }) => {
              const isMovingTask =
                activeDrag?.kind === 'task-move' && activeDrag.task.id === task.id;
              const displayStart = isMovingTask ? activeDrag.previewStartMin : startMin;

              if (displayStart < visibleStartMin || displayStart > MAX_MIN) return null;
              const top = ((displayStart - visibleStartMin) / 60) * HOUR_HEIGHT + 2;
              const done = task.status === 'done';
              const accent =
                task.priority === 'high'
                  ? 'var(--danger)'
                  : task.priority === 'medium'
                    ? 'var(--accent-finance)'
                    : 'var(--accent-tasks)';

              return (
                <div
                  key={`task-${task.id}`}
                  className={cn(
                    'absolute left-[52px] sm:left-[70px] right-0.5 sm:right-1 rounded-[12px] border border-dashed px-1.5 sm:px-2.5 py-1.5 flex items-center justify-between gap-1.5 sm:gap-2 bg-[var(--surface)]/92 backdrop-blur-md transition-shadow touch-none overflow-hidden',
                    isMovingTask
                      ? 'z-30 shadow-xl ring-2 ring-[var(--primary)]/60'
                      : 'z-10',
                    done && 'opacity-55',
                  )}
                  style={{ top, minHeight: 40, borderColor: accent }}
                >
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      setActiveDrag({
                        kind: 'task-move',
                        task,
                        originY: e.clientY,
                        originStartMin: startMin,
                        previewStartMin: startMin,
                      });
                    }}
                    aria-label={`Drag task ${task.title}`}
                    title="Drag to reschedule"
                    className="p-1 text-[var(--text-muted)] hover:text-[var(--text)] cursor-grab active:cursor-grabbing shrink-0 touch-none"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => userId && void toggleTaskComplete(userId, task)}
                    className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-[var(--accent-habits)] shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0" style={{ color: accent }} />
                    )}
                    <span className={cn('text-xs font-semibold truncate', done && 'line-through')}>
                      {task.title}
                    </span>
                    <span
                      className={cn(
                        'hidden sm:inline rounded-full bg-[var(--surface-alt)] px-1.5 py-0.5 text-[9px] font-semibold shrink-0 font-num',
                        isMovingTask ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]',
                      )}
                    >
                      Task · {formatMinTo12h(displayStart)}
                    </span>
                  </button>
                  {!done && (
                    <button
                      type="button"
                      onClick={() => handleStartFocus(task.title, 25, task.id)}
                      title="Focus on this task"
                      className="p-1 rounded-full text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer shrink-0"
                    >
                      <Play className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Right Panel (Desktop) / Tabbed Queue (Mobile & Tablet) */}
        <Card
          className={cn(
            'p-4 sm:p-5 space-y-4 lg:sticky lg:top-24 min-w-0',
            mobilePane !== 'queue' && 'hidden lg:block',
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">Unscheduled Tasks</h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Drag any task onto an hour slot, or tap + Slot.
              </p>
            </div>
            {unscheduledTasks.length > 0 && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void handleAutoPlan()}
                title="Auto-place top tasks into open slots"
              >
                <Wand2 className="h-3.5 w-3.5" /> Auto
              </Button>
            )}
          </div>

          {unscheduledTasks.length === 0 ? (
            <div className="py-6 text-center space-y-1.5">
              <Sparkles className="h-5 w-5 mx-auto text-[var(--text-muted)] opacity-55" />
              <p className="text-xs text-[var(--text-muted)]">All open tasks are scheduled!</p>
            </div>
          ) : (
            <ul className="space-y-2 max-h-[420px] overflow-y-auto">
              {unscheduledTasks.map((task) => (
                <li
                  key={task.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/mydync-task-id', task.id);
                    e.dataTransfer.effectAllowed = 'move';
                    setDraggingUnscheduledId(task.id);
                  }}
                  onDragEnd={() => {
                    setDraggingUnscheduledId(null);
                    setDropPreviewMin(null);
                  }}
                  className={cn(
                    'rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 px-2.5 py-2.5 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing hover:border-[var(--primary)]/50 transition-colors',
                    draggingUnscheduledId === task.id && 'opacity-45',
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <GripVertical className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{task.title}</p>
                      <p className="text-[10px] capitalize text-[var(--text-muted)]">
                        {task.priority} priority
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void scheduleTaskAtMin(task, findNextFreeMin())}
                    className="h-7 px-2 text-[11px] text-[var(--primary)] shrink-0"
                  >
                    + Slot
                  </Button>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-3 border-t border-[var(--border)] space-y-1.5 text-[11px] text-[var(--text-muted)]">
            <p className="font-semibold text-[var(--text)]">Drag controls</p>
            <p>
              • Grab the <strong>⋮⋮</strong> handle on any block or task to reschedule in 15-min steps.
              <br />• Drag a block&apos;s bottom handle to resize its duration.
              <br />• Drag unscheduled tasks from here directly onto any hour row.
            </p>
          </div>
        </Card>
      </div>

      {/* Add / Edit Block Modal */}
      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? 'Edit time block' : 'Add time block'}
      >
        <form onSubmit={handleSaveBlock} className="space-y-4">
          <div>
            <Label htmlFor="sb-title">Title</Label>
            <Input
              id="sb-title"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Deep study, Gym, Team sync"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="sb-start">Start time</Label>
              <Input
                id="sb-start"
                type="time"
                value={startHHMM}
                onChange={(e) => setStartHHMM(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="sb-dur">Duration</Label>
              <Select
                id="sb-dur"
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
              >
                <option value="15">15 min</option>
                <option value="30">30 min</option>
                <option value="45">45 min</option>
                <option value="60">1 hour</option>
                <option value="90">1h 30m</option>
                <option value="120">2 hours</option>
                <option value="180">3 hours</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="sb-cat">Category</Label>
              <Select
                id="sb-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ScheduleCategory)}
              >
                {Object.entries(SCHEDULE_CATEGORY_META).map(([k, meta]) => (
                  <option key={k} value={k}>
                    {meta.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="sb-rep">Repeat</Label>
              <Select
                id="sb-rep"
                value={repeat}
                onChange={(e) => setRepeat(e.target.value as 'none' | 'daily' | 'weekdays')}
              >
                <option value="none">Just this day</option>
                <option value="daily">Every day</option>
                <option value="weekdays">Weekdays (Mon–Fri)</option>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="sb-note">Note (optional)</Label>
            <Textarea
              id="sb-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional checklist or goal for this block..."
              className="min-h-[70px]"
            />
          </div>

            <div className="flex justify-between gap-2">
              {editing ? (
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={async () => {
                    const ok = await confirmAction({
                      title: 'Delete time block?',
                      description: `Remove "${editing.title}" from your daily schedule?`,
                      confirmLabel: 'Delete',
                      variant: 'danger',
                    });
                    if (!ok) return;
                    deleteBlock(editing.id);
                    setModalOpen(false);
                    pushToast({ title: 'Block deleted' });
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">{editing ? 'Save block' : 'Schedule block'}</Button>
              </div>
            </div>
        </form>
      </Modal>
    </div>
  );
}
