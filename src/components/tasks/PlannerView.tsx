import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { useUserData } from '@/app/useUserData';
import {
  addSubject,
  createTask,
  putAndQueue,
  restoreSoftDeleted,
  softDeleteAndQueue,
  toggleTaskComplete,
  upsertHabitLog,
} from '@/db/actions';
import { useUIStore } from '@/store';
import { todayLocal } from '@/lib/dates';
import { parseNaturalTask } from '@/lib/tasks';
import type { Habit, Task, TaskPriority } from '@/types';
import { Button, Input, Label, Modal } from '@/components/ui/primitives';
import { WeekDateStrip } from './WeekDateStrip';
import { CategoryProgressRow } from './CategoryProgressRow';
import { ScheduleColumn } from './ScheduleColumn';
import { TrackersColumn } from './TrackersColumn';
import { TasksHabitsColumn } from './TasksHabitsColumn';
import { FocusDrawer } from './FocusDrawer';

type MobileColumn = 'schedule' | 'trackers' | 'tasks';

const AREA_COLORS = ['#6366F1', '#10B981', '#F43F5E', '#F59E0B', '#0EA5E9', '#8B5CF6'];

export function PlannerView() {
  const { userId } = useAuth();
  const {
    profile,
    settings,
    tasks,
    subjects,
    habits,
    habitLogs,
    waterLogs,
    moodLogs,
  } = useUserData();
  const pushToast = useUIStore((s) => s.pushToast);

  const today = todayLocal();
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [mobileCol, setMobileCol] = useState<MobileColumn>('schedule');
  const [focusTask, setFocusTask] = useState<Task | null>(null);

  // New life area modal
  const [areaOpen, setAreaOpen] = useState(false);
  const [areaName, setAreaName] = useState('');
  const [areaColor, setAreaColor] = useState(AREA_COLORS[0]);

  const waterGoalMl = settings?.water_goal_ml ?? 2000;
  const unit = profile?.units ?? 'ml';

  const handleToggleTask = (task: Task) => {
    if (!userId) return;
    void toggleTaskComplete(userId, task);
  };

  const handleUpdateTask = async (task: Task) => {
    await putAndQueue('tasks', task);
  };

  const handleDeleteTask = (task: Task) => {
    void softDeleteAndQueue('tasks', task.id);
    pushToast({
      title: `Deleted "${task.title}"`,
      undoLabel: 'Undo',
      onUndo: () => void restoreSoftDeleted('tasks', task.id),
    });
  };

  const handleCreateScheduledTask = async (input: {
    title: string;
    time: string;
    priority: TaskPriority;
    subjectId: string | null;
  }) => {
    if (!userId) return;
    const dueIso = new Date(`${selectedDate}T${input.time}:00`).toISOString();
    await createTask(userId, {
      title: input.title,
      priority: input.priority,
      status: 'todo',
      due_at: dueIso,
      subject_id: input.subjectId,
    });
    pushToast({ title: `Scheduled "${input.title}"`, variant: 'success' });
  };

  const handleQuickAddTask = async (raw: string) => {
    if (!userId) return;
    const parsed = parseNaturalTask(raw);
    const dueIso =
      parsed.dueAt ?? new Date(`${selectedDate}T18:00:00`).toISOString();
    await createTask(userId, {
      title: parsed.title,
      priority: parsed.priority ?? 'medium',
      status: 'todo',
      due_at: dueIso,
      subject_id: selectedSubjectId || null,
    });
    pushToast({ title: `Added "${parsed.title}"`, variant: 'success' });
  };

  const handleToggleHabit = (habit: Habit) => {
    if (!userId) return;
    const existing = habitLogs.find(
      (l) => !l.deleted_at && l.habit_id === habit.id && l.log_date === selectedDate,
    );
    const isDone = existing?.status === 'done' || (existing?.count ?? 0) >= habit.target_count;
    void upsertHabitLog({
      userId,
      habit,
      logDate: selectedDate,
      count: isDone ? 0 : habit.target_count,
      status: isDone ? 'skipped' : 'done',
    });
    if (!isDone) {
      pushToast({ title: `${habit.name} completed (+10 XP)`, variant: 'success' });
    }
  };

  const handleQuickCreateArea = async (name: string, color: string) => {
    if (!userId) return;
    await addSubject(userId, name, color);
    pushToast({ title: `Added area "${name}"`, variant: 'success' });
  };

  const handleCreateAreaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !areaName.trim()) return;
    await addSubject(userId, areaName.trim(), areaColor);
    setAreaName('');
    setAreaOpen(false);
    pushToast({ title: `Created area "${areaName.trim()}"`, variant: 'success' });
  };

  return (
    <div className="space-y-4">
      {/* 1. Top 7-day Date Strip */}
      <WeekDateStrip
        selectedDate={selectedDate}
        today={today}
        tasks={tasks}
        onSelectDate={setSelectedDate}
      />

      {/* 2. Category Progress Row */}
      <CategoryProgressRow
        selectedDate={selectedDate}
        tasks={tasks}
        subjects={subjects}
        selectedSubjectId={selectedSubjectId}
        onSelectSubject={setSelectedSubjectId}
        onQuickCreateArea={(name, color) => void handleQuickCreateArea(name, color)}
        onOpenNewSubject={() => setAreaOpen(true)}
      />

      {/* Mobile / Tablet segmented column switcher (< lg) */}
      <div className="flex lg:hidden rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 shadow-xs">
        {(
          [
            ['schedule', 'Schedule'],
            ['trackers', 'Trackers'],
            ['tasks', 'Tasks'],
          ] as Array<[MobileColumn, string]>
        ).map(([key, label]) => {
          const active = mobileCol === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setMobileCol(key)}
              className={`relative flex-1 rounded-full py-2 text-xs font-semibold transition-colors cursor-pointer min-h-[38px] ${
                active ? 'text-[var(--primary-foreground)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="planner-mobile-col"
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-full bg-[var(--primary)]"
                />
              )}
              {label}
            </button>
          );
        })}
      </div>

      {/* 3. Multi-column Planner Grid (3 columns on desktop, segmented on mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <div className={mobileCol === 'schedule' ? 'block' : 'hidden lg:block'}>
          <ScheduleColumn
            selectedDate={selectedDate}
            tasks={tasks}
            subjects={subjects}
            selectedSubjectId={selectedSubjectId}
            onToggleTask={handleToggleTask}
            onUpdateTask={handleUpdateTask}
            onCreateScheduledTask={handleCreateScheduledTask}
            onDeleteTask={handleDeleteTask}
            onFocusTask={setFocusTask}
          />
        </div>

        <div className={mobileCol === 'trackers' ? 'block' : 'hidden lg:block'}>
          <TrackersColumn
            userId={userId}
            selectedDate={selectedDate}
            waterLogs={waterLogs}
            waterGoalMl={waterGoalMl}
            unit={unit}
            moodLogs={moodLogs}
          />
        </div>

        <div className={mobileCol === 'tasks' ? 'block' : 'hidden lg:block'}>
          <TasksHabitsColumn
            selectedDate={selectedDate}
            tasks={tasks}
            subjects={subjects}
            selectedSubjectId={selectedSubjectId}
            habits={habits}
            habitLogs={habitLogs}
            onQuickAddTask={handleQuickAddTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            onFocusTask={setFocusTask}
            onToggleHabit={handleToggleHabit}
          />
        </div>
      </div>

      {/* Contextual Focus Timer Drawer / Modal */}
      <FocusDrawer userId={userId} task={focusTask} onClose={() => setFocusTask(null)} />

      {/* New Life Area Modal */}
      <Modal
        open={areaOpen}
        onOpenChange={setAreaOpen}
        title="New life area"
        description="Group tasks, schedule blocks, and focus minutes by area (e.g., Work, Fitness, Study)."
      >
        <form onSubmit={handleCreateAreaSubmit} className="space-y-4">
          <div>
            <Label htmlFor="area-name">Area name</Label>
            <Input
              id="area-name"
              value={areaName}
              onChange={(e) => setAreaName(e.target.value)}
              placeholder="e.g. Health, Career, Creative"
              required
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label>Color</Label>
            <div className="flex flex-wrap gap-2">
              {AREA_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setAreaColor(hex)}
                  aria-label={`Select color ${hex}`}
                  className={`h-8 w-8 rounded-full border-2 cursor-pointer transition-transform ${
                    areaColor === hex ? 'border-[var(--text)] scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
          <Button type="submit" className="w-full">
            <Plus className="h-4 w-4" /> Create area
          </Button>
        </form>
      </Modal>
    </div>
  );
}
