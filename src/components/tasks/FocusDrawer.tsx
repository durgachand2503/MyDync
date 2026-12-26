import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play, RotateCcw, Save } from 'lucide-react';
import { logFocusSession, toggleTaskComplete } from '@/db/actions';
import { formatDurationMin, formatTimerSec } from '@/lib/dates';
import { playSoftChime } from '@/lib/notifications';
import type { Task } from '@/types';
import { Button, Chip, Modal } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/charts/ProgressRing';
import { useUIStore } from '@/store';

interface FocusDrawerProps {
  userId: string | null;
  task: Task | null;
  onClose: () => void;
}

const PRESETS = [
  { label: '25 / 5', focus: 25, breakMin: 5 },
  { label: '30 / 5', focus: 30, breakMin: 5 },
  { label: '45 / 10', focus: 45, breakMin: 10 },
];

export function FocusDrawer({ userId, task, onClose }: FocusDrawerProps) {
  const pushToast = useUIStore((s) => s.pushToast);
  const [focusMin, setFocusMin] = useState(25);
  const [customMin, setCustomMin] = useState('25');
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [autoComplete, setAutoComplete] = useState(true);

  const plannedSec = focusMin * 60;
  const remainingSec = Math.max(0, plannedSec - elapsedSec);

  // Reset when switching tasks
  useEffect(() => {
    setRunning(false);
    setElapsedSec(0);
  }, [task?.id]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= plannedSec) {
          setRunning(false);
          playSoftChime();
          return plannedSec;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, plannedSec]);

  const handleSelectPreset = (mins: number) => {
    setRunning(false);
    setElapsedSec(0);
    setFocusMin(mins);
    setCustomMin(String(mins));
  };

  const handleSave = async () => {
    if (!userId || !task) return;
    const durationSec = Math.max(60, elapsedSec);
    const ended = new Date();
    const started = new Date(ended.getTime() - durationSec * 1000);

    await logFocusSession(userId, {
      subject_id: task.subject_id,
      task_id: task.id,
      habit_id: null,
      mode: 'pomodoro',
      started_at: started.toISOString(),
      ended_at: ended.toISOString(),
      duration_sec: durationSec,
      planned_sec: plannedSec,
      completed: durationSec >= plannedSec * 0.9,
      note: `Focused on ${task.title}`,
    });

    if (autoComplete && task.status !== 'done') {
      await toggleTaskComplete(userId, task);
    }

    pushToast({
      title: `Logged ${formatDurationMin(durationSec / 60)} on "${task.title}"`,
      variant: 'success',
    });
    setRunning(false);
    setElapsedSec(0);
    onClose();
  };

  return (
    <Modal
      open={Boolean(task)}
      onOpenChange={(open) => {
        if (!open) {
          setRunning(false);
          onClose();
        }
      }}
      title={task ? task.title : 'Focus session'}
      description="Stay present with a contextual countdown linked directly to this task."
    >
      <div className="flex flex-col items-center gap-5 pt-1">
        {/* Preset selector */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {PRESETS.map((p) => (
            <Chip
              key={p.label}
              active={focusMin === p.focus}
              accent="var(--primary)"
              onClick={() => handleSelectPreset(p.focus)}
            >
              {p.label}
            </Chip>
          ))}
          <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-2.5 py-1">
            <input
              type="number"
              min={5}
              max={180}
              value={customMin}
              onChange={(e) => {
                setCustomMin(e.target.value);
                const val = Number(e.target.value);
                if (val >= 5 && val <= 180) {
                  setRunning(false);
                  setElapsedSec(0);
                  setFocusMin(val);
                }
              }}
              aria-label="Custom focus minutes"
              className="w-10 bg-transparent text-xs font-semibold font-num text-center focus:outline-none"
            />
            <span className="text-[10px] text-[var(--text-muted)]">min</span>
          </div>
        </div>

        {/* Radial Timer */}
        <ProgressRing
          value={elapsedSec}
          max={Math.max(1, plannedSec)}
          size={196}
          strokeWidth={11}
          color="var(--primary)"
          gradientTo="var(--primary-end)"
          glow
          label="Contextual focus timer"
        >
          <span className="font-display text-4xl font-extrabold font-num tracking-tight leading-none">
            {formatTimerSec(remainingSec)}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mt-2">
            {running ? 'Focusing' : elapsedSec > 0 ? 'Paused' : 'Ready'}
          </span>
        </ProgressRing>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button onClick={() => setRunning((r) => !r)}>
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Pause' : elapsedSec > 0 ? 'Resume' : 'Start focus'}
            </Button>
          </motion.div>
          <Button
            variant="outline"
            onClick={() => {
              setRunning(false);
              setElapsedSec(0);
            }}
          >
            <RotateCcw className="h-4 w-4" /> Reset
          </Button>
          {elapsedSec >= 10 && (
            <Button variant="secondary" onClick={() => void handleSave()}>
              <Save className="h-4 w-4" /> Save & log
            </Button>
          )}
        </div>

        {task && task.status !== 'done' && (
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={autoComplete}
              onChange={(e) => setAutoComplete(e.target.checked)}
            />
            Mark task complete when saving session
          </label>
        )}
      </div>
    </Modal>
  );
}
