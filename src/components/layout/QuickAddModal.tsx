import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  Wallet,
  Droplets,
  Smile,
  BookOpen,
  Timer,
} from 'lucide-react';
import { useUIStore, useTimerStore } from '@/store';
import { useAuth } from '@/app/AuthContext';
import { useUserData } from '@/app/useUserData';
import {
  addTransaction,
  createTask,
  logMood,
  logWater,
  upsertDiaryEntry,
} from '@/db/actions';
import { todayLocal } from '@/lib/dates';
import { parseMajorToMinor } from '@/lib/utils';
import { Button, Input, Label, Modal, Select, Textarea } from '@/components/ui/primitives';
import { RatingPicker } from '@/components/cards/CommonCards';

export function QuickAddModal() {
  const { quickAddOpen, setQuickAddOpen, quickAddInitial, pushToast } = useUIStore();
  const { userId } = useAuth();
  const { profile, categories } = useUserData();
  const navigate = useNavigate();

  const [step, setStep] = useState<'menu' | 'task' | 'finance' | 'mood' | 'diary'>('menu');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [amount, setAmount] = useState('');
  const [txType, setTxType] = useState<'expense' | 'savings'>('expense');
  const [txCategoryId, setTxCategoryId] = useState('');
  const [txNote, setTxNote] = useState('');
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [moodNote, setMoodNote] = useState('');
  const [diaryNote, setDiaryNote] = useState('');

  useEffect(() => {
    if (quickAddOpen) {
      setStep(quickAddInitial);
      const first = categories.find((c) => c.kind === 'expense');
      if (first) setTxCategoryId(first.id);
    }
  }, [quickAddOpen, quickAddInitial, categories]);

  const close = () => {
    setQuickAddOpen(false);
    setTaskTitle('');
    setAmount('');
    setTxNote('');
    setMoodNote('');
    setDiaryNote('');
  };

  if (!userId) return null;

  const currency = profile?.currency ?? 'INR';

  const handleWater = async () => {
    await logWater(userId, 250);
    pushToast({ title: '+250 ml logged', variant: 'success' });
    close();
  };

  const handleStartFocus = () => {
    useTimerStore.getState().setConfig({ mode: 'pomodoro' });
    useTimerStore.getState().start();
    close();
    navigate('/tasks?tab=focus');
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await createTask(userId, { title: taskTitle, priority: taskPriority });
    pushToast({ title: 'Task added', variant: 'success' });
    close();
  };

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const minor = parseMajorToMinor(amount, currency);
    if (minor <= 0) return;
    await addTransaction(userId, {
      type: txType,
      amount_minor: minor,
      category_id: txCategoryId || null,
      goal_id: null,
      occurred_on: todayLocal(),
      note: txNote,
      recurring_rule_id: null,
    });
    pushToast({ title: txType === 'expense' ? 'Expense logged' : 'Savings deposit logged', variant: 'success' });
    close();
  };

  const handleSaveMood = async (e: React.FormEvent) => {
    e.preventDefault();
    await logMood(userId, {
      logged_at: new Date().toISOString(),
      mood,
      energy,
      tags: [],
      note: moodNote,
    });
    pushToast({ title: 'Mood check-in saved', variant: 'success' });
    close();
  };

  const handleSaveDiary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!diaryNote.trim()) return;
    await upsertDiaryEntry(userId, todayLocal(), {
      body_text: diaryNote,
      body_json: {
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: diaryNote }] }],
      },
    });
    pushToast({ title: 'Diary note saved', variant: 'success' });
    close();
  };

  const titles = {
    menu: 'Quick add',
    task: 'New task',
    finance: 'Expense or savings',
    mood: 'Mood & energy check-in',
    diary: 'Quick diary note',
  };

  return (
    <Modal open={quickAddOpen} onOpenChange={setQuickAddOpen} title={titles[step]}>
      {step === 'menu' && (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setStep('task')}
            className="flex flex-col items-start gap-2 rounded-[16px] border border-[var(--border)] p-4 text-left hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
          >
            <CheckSquare className="h-5 w-5 text-[var(--accent-tasks)]" />
            <span className="text-sm font-semibold">Task</span>
          </button>
          <button
            type="button"
            onClick={() => setStep('finance')}
            className="flex flex-col items-start gap-2 rounded-[16px] border border-[var(--border)] p-4 text-left hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
          >
            <Wallet className="h-5 w-5 text-[var(--accent-finance)]" />
            <span className="text-sm font-semibold">Expense / savings</span>
          </button>
          <button
            type="button"
            onClick={() => void handleWater()}
            className="flex flex-col items-start gap-2 rounded-[16px] border border-[var(--border)] p-4 text-left hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
          >
            <Droplets className="h-5 w-5 text-[var(--accent-wellness)]" />
            <span className="text-sm font-semibold">Water +250 ml</span>
          </button>
          <button
            type="button"
            onClick={() => setStep('mood')}
            className="flex flex-col items-start gap-2 rounded-[16px] border border-[var(--border)] p-4 text-left hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
          >
            <Smile className="h-5 w-5 text-[var(--accent-wellness)]" />
            <span className="text-sm font-semibold">Mood check-in</span>
          </button>
          <button
            type="button"
            onClick={() => setStep('diary')}
            className="flex flex-col items-start gap-2 rounded-[16px] border border-[var(--border)] p-4 text-left hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
          >
            <BookOpen className="h-5 w-5 text-[var(--accent-diary)]" />
            <span className="text-sm font-semibold">Diary note</span>
          </button>
          <button
            type="button"
            onClick={handleStartFocus}
            className="flex flex-col items-start gap-2 rounded-[16px] border border-[var(--border)] p-4 text-left hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
          >
            <Timer className="h-5 w-5 text-[var(--primary)]" />
            <span className="text-sm font-semibold">Start focus</span>
          </button>
        </div>
      )}

      {step === 'task' && (
        <form onSubmit={handleSaveTask} className="space-y-4">
          <div>
            <Label htmlFor="qa-task">Task title</Label>
            <Input
              id="qa-task"
              autoFocus
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="What needs to get done?"
            />
          </div>
          <div>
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
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setStep('menu')}>Back</Button>
            <Button type="submit">Add task</Button>
          </div>
        </form>
      )}

      {step === 'finance' && (
        <form onSubmit={handleSaveTx} className="space-y-4">
          <div>
            <Label htmlFor="qa-amt">Amount ({currency})</Label>
            <Input
              id="qa-amt"
              autoFocus
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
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
                  if (first) setTxCategoryId(first.id);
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
                {categories
                  .filter((c) => c.kind === txType)
                  .map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
              </Select>
            </div>
          </div>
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
            <Button variant="ghost" onClick={() => setStep('menu')}>Back</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      )}

      {step === 'mood' && (
        <form onSubmit={handleSaveMood} className="space-y-4">
          <div>
            <Label>Mood</Label>
            <RatingPicker
              value={mood}
              onChange={setMood}
              moodFaces
              labels={['Low', 'Down', 'Okay', 'Good', 'Great']}
            />
          </div>
          <div>
            <Label>Energy</Label>
            <RatingPicker
              value={energy}
              onChange={setEnergy}
              color="var(--accent-habits)"
            />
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
            <Button variant="ghost" onClick={() => setStep('menu')}>Back</Button>
            <Button type="submit">Log check-in</Button>
          </div>
        </form>
      )}

      {step === 'diary' && (
        <form onSubmit={handleSaveDiary} className="space-y-4">
          <div>
            <Label htmlFor="qa-diary">Today&apos;s quick note</Label>
            <Textarea
              id="qa-diary"
              autoFocus
              value={diaryNote}
              onChange={(e) => setDiaryNote(e.target.value)}
              placeholder="Write a quick thought..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setStep('menu')}>Back</Button>
            <Button type="submit">Save note</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
