import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  Wallet,
  Droplets,
  Smile,
  BookOpen,
  Timer,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useUIStore, useTimerStore } from '@/app/store';
import {
  BILL_FREQUENCY_LABEL,
  isBillCategoryName,
  useFinanceExtrasStore,
  type BillFrequency,
} from '@/features/finance';
import { useAuth } from '@/app/providers/AuthContext';
import { useUserData } from '@/app/useUserData';
import { db } from '@/db';
import {
  addTransaction,
  createTask,
  logMood,
  logWater,
  softDeleteAndQueue,
  upsertDiaryEntry,
} from '@/db/actions';
import { shiftDateStr, todayLocal } from '@/lib/dates';
import { parseNaturalTask } from '@/features/tasks';
import { formatMoney, formatWater, parseMajorToMinor } from '@/lib/utils';
import { Button, Input, Label, Modal, Select, Textarea } from '@/components/ui/primitives';
import { RatingPicker } from '@/features/home';
import { MOOD_META } from '@/components/ui/MoodFace';

type QuickAddStep = 'menu' | 'task' | 'finance' | 'mood' | 'diary';
type QuickDueOption = 'today' | 'tomorrow' | 'none';

export function QuickAddModal() {
  const { quickAddOpen, setQuickAddOpen, quickAddInitial, pushToast } = useUIStore();
  const { userId } = useAuth();
  const { profile, categories, subjects } = useUserData();
  const focusMinutes = useTimerStore((s) => s.focusMinutes);
  const navigate = useNavigate();

  const [step, setStep] = useState<QuickAddStep>('menu');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [taskDue, setTaskDue] = useState<QuickDueOption>('today');
  const [taskTime, setTaskTime] = useState('');
  const [taskSubjectId, setTaskSubjectId] = useState('');

  // Finance state
  const [amount, setAmount] = useState('');
  const [txType, setTxType] = useState<'expense' | 'savings'>('expense');
  const [txCategoryId, setTxCategoryId] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txBillFreq, setTxBillFreq] = useState<BillFrequency>('monthly');

  // Mood state
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [moodNote, setMoodNote] = useState('');

  // Diary state
  const [diaryNote, setDiaryNote] = useState('');

  const wasOpenRef = useRef(false);

  const resetForm = (initialStep: QuickAddStep = 'menu') => {
    setStep(initialStep);
    setSaving(false);
    setError(null);
    setTaskTitle('');
    setTaskPriority('medium');
    setTaskDue('today');
    setTaskTime('');
    setTaskSubjectId('');
    setAmount('');
    setTxType('expense');
    setTxCategoryId('');
    setTxNote('');
    setTxBillFreq('monthly');
    setMood(4);
    setEnergy(4);
    setMoodNote('');
    setDiaryNote('');
  };

  // Initialize only on false -> true transition so live Dexie updates never kick
  // the user back to 'menu' or overwrite their selected category mid-typing.
  useEffect(() => {
    if (quickAddOpen && !wasOpenRef.current) {
      resetForm(quickAddInitial);
    }
    wasOpenRef.current = quickAddOpen;
  }, [quickAddOpen, quickAddInitial]);

  // Keep txCategoryId valid for the current txType without resetting the active step.
  const matchingCategories = useMemo(
    () => categories.filter((c) => c.kind === txType),
    [categories, txType],
  );

  useEffect(() => {
    if (!quickAddOpen) return;
    if (matchingCategories.length === 0) {
      if (txCategoryId !== '') setTxCategoryId('');
      return;
    }
    const stillValid = matchingCategories.some((c) => c.id === txCategoryId);
    if (!stillValid) {
      setTxCategoryId(matchingCategories[0].id);
    }
  }, [quickAddOpen, matchingCategories, txCategoryId]);

  const naturalPreview = useMemo(() => {
    if (!taskTitle.trim()) return null;
    const p = parseNaturalTask(taskTitle);
    return p.dueAt || p.priority ? p : null;
  }, [taskTitle]);

  const close = () => {
    setQuickAddOpen(false);
    resetForm('menu');
  };

  if (!userId) return null;

  const currency = profile?.currency ?? 'INR';
  const unit = profile?.units ?? 'ml';
  const waterLabel = unit === 'oz' ? `+${formatWater(250, unit)}` : '+250 ml';

  const handleWater = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const row = await logWater(userId, 250);
      pushToast({
        title: `${waterLabel} water logged`,
        variant: 'success',
        undoLabel: 'Undo',
        onUndo: () => {
          void softDeleteAndQueue('water_logs', row.id);
        },
      });
      close();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not log water right now.';
      setError(message);
      pushToast({ title: 'Failed to log water', description: message, variant: 'danger' });
      setSaving(false);
    }
  };

  const handleStartFocus = () => {
    const timer = useTimerStore.getState();
    if (timer.running) {
      close();
      navigate('/tasks?tab=focus');
      pushToast({ title: 'Focus timer is already running' });
      return;
    }

    const elapsed = timer.getElapsedSec();
    const planned = timer.focusMinutes * 60;
    const shouldStartFresh =
      timer.mode !== 'pomodoro' || timer.phase !== 'focus' || elapsed >= planned;

    if (shouldStartFresh) {
      timer.setConfig({ mode: 'pomodoro' });
      timer.setPhase('focus');
      timer.start();
      pushToast({
        title: `Started ${timer.focusMinutes}m focus session`,
        variant: 'success',
      });
    } else {
      timer.start();
      pushToast({
        title: elapsed > 0 ? 'Focus session resumed' : `Started ${timer.focusMinutes}m focus session`,
        variant: 'success',
      });
    }
    close();
    navigate('/tasks?tab=focus');
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const raw = taskTitle.trim();
    if (!raw) {
      setError('Please enter a task title.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const parsed = parseNaturalTask(raw);
      const today = todayLocal();
      const timeSuffix = taskTime || '18:00';
      let dueAt: string | null = parsed.dueAt ?? null;
      if (!dueAt) {
        if (taskDue === 'today' || (taskDue === 'none' && taskTime)) {
          dueAt = new Date(`${today}T${timeSuffix}:00`).toISOString();
        } else if (taskDue === 'tomorrow') {
          dueAt = new Date(`${shiftDateStr(today, 1)}T${timeSuffix}:00`).toISOString();
        }
      }
      const created = await createTask(userId, {
        title: parsed.title || raw,
        priority: parsed.priority ?? taskPriority,
        status: 'todo',
        due_at: dueAt,
        subject_id: taskSubjectId || null,
      });
      pushToast({
        title: 'Task added',
        description: created.title,
        variant: 'success',
        undoLabel: 'Undo',
        onUndo: () => {
          void softDeleteAndQueue('tasks', created.id);
        },
      });
      close();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save task.';
      setError(message);
      setSaving(false);
    }
  };

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const minor = parseMajorToMinor(amount, currency);
    if (minor <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const created = await addTransaction(userId, {
        type: txType,
        amount_minor: minor,
        category_id: txCategoryId || null,
        goal_id: null,
        occurred_on: todayLocal(),
        note: txNote.trim(),
        recurring_rule_id: null,
      });
      const selectedCatName = categories.find((c) => c.id === txCategoryId)?.name;
      if (txType === 'expense' && isBillCategoryName(selectedCatName) && txNote.trim()) {
        useFinanceExtrasStore.getState().setBillFrequency(txNote.trim(), txBillFreq, created.id);
      }
      pushToast({
        title: txType === 'expense' ? 'Expense logged' : 'Savings deposit logged',
        description: formatMoney(minor, currency),
        variant: 'success',
        undoLabel: 'Undo',
        onUndo: () => {
          void softDeleteAndQueue('transactions', created.id);
        },
      });
      close();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save transaction.';
      setError(message);
      setSaving(false);
    }
  };

  const handleSaveMood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const created = await logMood(userId, {
        logged_at: new Date().toISOString(),
        mood,
        energy,
        tags: [],
        note: moodNote.trim(),
      });
      pushToast({
        title: 'Mood check-in saved',
        description: `${MOOD_META[mood].label} · Energy ${energy}/5`,
        variant: 'success',
        undoLabel: 'Undo',
        onUndo: () => {
          void softDeleteAndQueue('mood_logs', created.id);
        },
      });
      close();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save check-in.';
      setError(message);
      setSaving(false);
    }
  };

  const handleSaveDiary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const trimmed = diaryNote.trim();
    if (!trimmed) {
      setError('Write a short note before saving.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const today = todayLocal();
      const existing = await db.diary_entries
        .where('[user_id+entry_date]')
        .equals([userId, today])
        .first();
      const hasActiveExisting = Boolean(existing && !existing.deleted_at);

      const newParagraph = {
        type: 'paragraph',
        content: [{ type: 'text', text: trimmed }],
      };

      const existingJson = (hasActiveExisting ? existing?.body_json : null) as
        | (Record<string, unknown> & { content?: unknown[] })
        | null;
      const existingContent = Array.isArray(existingJson?.content) ? existingJson.content : [];
      const existingText = hasActiveExisting ? (existing?.body_text ?? '').trim() : '';

      const nextBodyJson: Record<string, unknown> = {
        ...(existingJson ?? {}),
        type: 'doc',
        content: existingContent.length > 0 ? [...existingContent, newParagraph] : [newParagraph],
      };
      const nextBodyText = existingText ? `${existingText}\n\n${trimmed}` : trimmed;

      await upsertDiaryEntry(userId, today, {
        body_text: nextBodyText,
        body_json: nextBodyJson,
      });

      pushToast({
        title: existingText ? 'Appended to today’s diary' : 'Diary note saved',
        variant: 'success',
      });
      close();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save diary note.';
      setError(message);
      setSaving(false);
    }
  };

  const titles: Record<QuickAddStep, string> = {
    menu: 'Quick add',
    task: 'New task',
    finance: 'Expense or savings',
    mood: 'Mood & energy check-in',
    diary: 'Quick diary note',
  };

  const switchStep = (next: QuickAddStep) => {
    setError(null);
    setStep(next);
  };

  return (
    <Modal
      open={quickAddOpen}
      onOpenChange={(open) => {
        if (!open) close();
        else setQuickAddOpen(true);
      }}
      title={titles[step]}
    >
      {error && (
        <div
          role="alert"
          className="mb-3 flex items-center gap-2 rounded-[14px] border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-3 py-2 text-xs font-medium text-[var(--danger)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {step === 'menu' && (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => switchStep('task')}
            className="group flex min-h-[92px] flex-col items-start justify-between gap-2 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-all hover:bg-[var(--surface-alt)] hover:border-[var(--border-strong)] active:scale-[0.97] disabled:opacity-60 cursor-pointer"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[color-mix(in_srgb,var(--accent-tasks)_14%,transparent)] text-[var(--accent-tasks)]">
              <CheckSquare className="h-4.5 w-4.5" />
            </span>
            <div>
              <div className="text-sm font-semibold leading-tight">Task</div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">To-do or reminder</div>
            </div>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => switchStep('finance')}
            className="group flex min-h-[92px] flex-col items-start justify-between gap-2 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-all hover:bg-[var(--surface-alt)] hover:border-[var(--border-strong)] active:scale-[0.97] disabled:opacity-60 cursor-pointer"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[color-mix(in_srgb,var(--accent-finance)_14%,transparent)] text-[var(--accent-finance)]">
              <Wallet className="h-4.5 w-4.5" />
            </span>
            <div>
              <div className="text-sm font-semibold leading-tight">Expense / savings</div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">Log to today&apos;s ledger</div>
            </div>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleWater()}
            className="group flex min-h-[92px] flex-col items-start justify-between gap-2 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-all hover:bg-[var(--surface-alt)] hover:border-[var(--border-strong)] active:scale-[0.97] disabled:opacity-60 cursor-pointer"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[color-mix(in_srgb,var(--accent-wellness)_14%,transparent)] text-[var(--accent-wellness)]">
              {saving ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <Droplets className="h-4.5 w-4.5" />
              )}
            </span>
            <div>
              <div className="text-sm font-semibold leading-tight">Water {waterLabel}</div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                {saving ? 'Logging…' : 'Instant log + Undo'}
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => switchStep('mood')}
            className="group flex min-h-[92px] flex-col items-start justify-between gap-2 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-all hover:bg-[var(--surface-alt)] hover:border-[var(--border-strong)] active:scale-[0.97] disabled:opacity-60 cursor-pointer"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[color-mix(in_srgb,var(--accent-wellness)_14%,transparent)] text-[var(--accent-wellness)]">
              <Smile className="h-4.5 w-4.5" />
            </span>
            <div>
              <div className="text-sm font-semibold leading-tight">Mood check-in</div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">Mood & energy (1–5)</div>
            </div>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => switchStep('diary')}
            className="group flex min-h-[92px] flex-col items-start justify-between gap-2 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-all hover:bg-[var(--surface-alt)] hover:border-[var(--border-strong)] active:scale-[0.97] disabled:opacity-60 cursor-pointer"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[color-mix(in_srgb,var(--accent-diary)_14%,transparent)] text-[var(--accent-diary)]">
              <BookOpen className="h-4.5 w-4.5" />
            </span>
            <div>
              <div className="text-sm font-semibold leading-tight">Diary note</div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">Appends to today</div>
            </div>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleStartFocus}
            className="group flex min-h-[92px] flex-col items-start justify-between gap-2 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-all hover:bg-[var(--surface-alt)] hover:border-[var(--border-strong)] active:scale-[0.97] disabled:opacity-60 cursor-pointer"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[color-mix(in_srgb,var(--primary)_14%,transparent)] text-[var(--primary)]">
              <Timer className="h-4.5 w-4.5" />
            </span>
            <div>
              <div className="text-sm font-semibold leading-tight">Start focus</div>
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                {focusMinutes}m Pomodoro
              </div>
            </div>
          </button>
        </div>
      )}

      {step === 'task' && (
        <form onSubmit={(e) => void handleSaveTask(e)} className="space-y-4">
          <div>
            <Label htmlFor="qa-task">Task title</Label>
            <Input
              id="qa-task"
              autoFocus
              value={taskTitle}
              onChange={(e) => {
                setTaskTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder='Try "Submit report tomorrow 5pm !high"'
            />
            {naturalPreview && (
              <p className="mt-1.5 text-[11px] text-[var(--accent-tasks)]">
                Detected:{' '}
                {naturalPreview.dueAt
                  ? `due ${new Date(naturalPreview.dueAt).toLocaleString([], {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`
                  : ''}
                {naturalPreview.dueAt && naturalPreview.priority ? ' · ' : ''}
                {naturalPreview.priority ? `${naturalPreview.priority} priority` : ''}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="qa-due">When</Label>
              <Select
                id="qa-due"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value as QuickDueOption)}
              >
                <option value="today">Today</option>
                <option value="tomorrow">Tomorrow</option>
                <option value="none">No due date</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="qa-time">Time (optional)</Label>
              <Input
                id="qa-time"
                type="time"
                value={taskTime}
                onChange={(e) => {
                  setTaskTime(e.target.value);
                  if (e.target.value && taskDue === 'none') setTaskDue('today');
                }}
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <Label htmlFor="qa-prio">Priority</Label>
              <Select
                id="qa-prio"
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as 'high' | 'medium' | 'low')}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            </div>
          </div>
          {subjects.length > 0 && (
            <div>
              <Label htmlFor="qa-subject">Tag (optional)</Label>
              <Select
                id="qa-subject"
                value={taskSubjectId}
                onChange={(e) => setTaskSubjectId(e.target.value)}
              >
                <option value="">No tag</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={saving} onClick={() => switchStep('menu')}>
              Back
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Adding…' : 'Add task'}
            </Button>
          </div>
        </form>
      )}

      {step === 'finance' && (
        <form onSubmit={(e) => void handleSaveTx(e)} className="space-y-4">
          <div>
            <Label htmlFor="qa-amt">Amount ({currency})</Label>
            <Input
              id="qa-amt"
              autoFocus
              inputMode="decimal"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (error) setError(null);
              }}
              placeholder="0.00"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="qa-txtype">Type</Label>
              <Select
                id="qa-txtype"
                value={txType}
                onChange={(e) => {
                  const next = e.target.value as 'expense' | 'savings';
                  setTxType(next);
                  const first = categories.find((c) => c.kind === next);
                  setTxCategoryId(first?.id ?? '');
                }}
              >
                <option value="expense">Expense</option>
                <option value="savings">Savings deposit</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="qa-cat">Category</Label>
              <Select
                id="qa-cat"
                value={txCategoryId}
                onChange={(e) => setTxCategoryId(e.target.value)}
              >
                {matchingCategories.length === 0 ? (
                  <option value="">Uncategorized</option>
                ) : (
                  matchingCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))
                )}
              </Select>
            </div>
          </div>
          {txType === 'expense' &&
            isBillCategoryName(categories.find((c) => c.id === txCategoryId)?.name) && (
              <div>
                <Label>Bill frequency</Label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['one_time', 'weekly', 'monthly', 'yearly'] as BillFrequency[]).map((f) => {
                    const active = txBillFreq === f;
                    return (
                      <button
                        key={f}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTxBillFreq(f)}
                        className={`h-9 rounded-[12px] border text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-transparent text-white shadow-sm'
                            : 'border-[var(--border)] bg-[var(--surface-alt)]/60 text-[var(--text-muted)] hover:text-[var(--text)]'
                        }`}
                        style={active ? { backgroundColor: 'var(--accent-finance)' } : undefined}
                      >
                        {BILL_FREQUENCY_LABEL[f]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          <div>
            <Label htmlFor="qa-txnote">Note (optional)</Label>
            <Input
              id="qa-txnote"
              value={txNote}
              onChange={(e) => setTxNote(e.target.value)}
              placeholder="Coffee, groceries, etc."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={saving} onClick={() => switchStep('menu')}>
              Back
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </form>
      )}

      {step === 'mood' && (
        <form onSubmit={(e) => void handleSaveMood(e)} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label className="mb-0">Mood</Label>
              <span className="text-xs font-semibold" style={{ color: MOOD_META[mood].color }}>
                {MOOD_META[mood].label}
              </span>
            </div>
            <RatingPicker
              value={mood}
              onChange={setMood}
              moodFaces
              color={MOOD_META[mood].color}
              labels={['Low', 'Down', 'Okay', 'Good', 'Great']}
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label className="mb-0">Energy</Label>
              <span className="text-xs font-semibold tabular-nums text-[var(--accent-habits)]">
                {energy}/5
              </span>
            </div>
            <RatingPicker value={energy} onChange={setEnergy} color="var(--accent-habits)" />
          </div>
          <div>
            <Label htmlFor="qa-moodnote">Note (optional)</Label>
            <Input
              id="qa-moodnote"
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder="How are you feeling?"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={saving} onClick={() => switchStep('menu')}>
              Back
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Log check-in'}
            </Button>
          </div>
        </form>
      )}

      {step === 'diary' && (
        <form onSubmit={(e) => void handleSaveDiary(e)} className="space-y-4">
          <div>
            <Label htmlFor="qa-diary">Today&apos;s quick note</Label>
            <Textarea
              id="qa-diary"
              autoFocus
              value={diaryNote}
              onChange={(e) => {
                setDiaryNote(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Write a quick thought — it will safely append to today's entry."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={saving} onClick={() => switchStep('menu')}>
              Back
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save note'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
