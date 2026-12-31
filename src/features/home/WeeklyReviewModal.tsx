import { useMemo, useState } from 'react';
import { ArrowRight, CalendarArrowUp, CheckCircle2, Sparkles } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useUserData } from '@/app/useUserData';
import { putAndQueue, upsertDiaryEntry } from '@/db/actions';
import { useUIStore } from '@/app/store';
import { shiftDateStr, toLocalDateStr, todayLocal } from '@/lib/dates';
import { Button, Input, Label, Modal, Textarea } from '@/components/ui/primitives';

interface WeeklyReviewModalProps {
  open: boolean;
  onClose: () => void;
}

export function WeeklyReviewModal({ open, onClose }: WeeklyReviewModalProps) {
  const { userId } = useAuth();
  const { habits, habitLogs, tasks, focusSessions, diaryEntries } = useUserData();
  const { pushToast } = useUIStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [wins, setWins] = useState('');
  const [blockers, setBlockers] = useState('');
  const [priority1, setPriority1] = useState('');
  const [priority2, setPriority2] = useState('');
  const [priority3, setPriority3] = useState('');
  const [saving, setSaving] = useState(false);

  const today = todayLocal();
  const weekStart = shiftDateStr(today, -6);

  const stats = useMemo(() => {
    const completedTasks = tasks.filter(
      (t) => t.completed_at && toLocalDateStr(new Date(t.completed_at)) >= weekStart,
    ).length;
    const overdueTasks = tasks.filter(
      (t) => t.status !== 'done' && t.due_at && toLocalDateStr(new Date(t.due_at)) < today,
    );
    const focusMin = Math.round(
      focusSessions
        .filter((s) => toLocalDateStr(new Date(s.started_at)) >= weekStart)
        .reduce((a, b) => a + b.duration_sec, 0) / 60,
    );
    const habitCheckins = habitLogs.filter(
      (l) => !l.deleted_at && l.log_date >= weekStart && l.status === 'done',
    ).length;
    const bestStreak = habits.reduce((m, h) => Math.max(m, h.current_streak), 0);

    return { completedTasks, overdueTasks, focusMin, habitCheckins, bestStreak };
  }, [tasks, focusSessions, habitLogs, habits, weekStart, today]);

  const handleCarryOverAll = async () => {
    const tmr = shiftDateStr(today, 1);
    await Promise.all(
      stats.overdueTasks.map((t) =>
        putAndQueue('tasks', {
          ...t,
          due_at: new Date(`${tmr}T10:00:00`).toISOString(),
        }),
      ),
    );
    pushToast({
      title: `Moved ${stats.overdueTasks.length} task${stats.overdueTasks.length === 1 ? '' : 's'} to tomorrow`,
      variant: 'success',
    });
  };

  const handleSaveToDiary = async () => {
    if (!userId) return;
    setSaving(true);
    const existing = diaryEntries.find((d) => d.entry_date === today);
    const priorities = [priority1, priority2, priority3].map((p) => p.trim()).filter(Boolean);

    const blocks: string[] = [
      `<h2>Weekly Review (${weekStart} to ${today})</h2>`,
      `<p><strong>Highlights:</strong> ${stats.habitCheckins} habit check-ins · ${stats.completedTasks} tasks done · ${Math.round(stats.focusMin / 60 * 10) / 10}h focus · ${stats.bestStreak}d best streak</p>`,
    ];
    if (wins.trim()) blocks.push(`<h3>Wins</h3><p>${wins.trim()}</p>`);
    if (blockers.trim()) blocks.push(`<h3>What slowed me down</h3><p>${blockers.trim()}</p>`);
    if (priorities.length > 0) {
      blocks.push(
        `<h3>Top priorities for next week</h3><ul>${priorities.map((p) => `<li>${p}</li>`).join('')}</ul>`,
      );
    }

    const plainText = [
      `Weekly Review (${weekStart} to ${today})`,
      `Highlights: ${stats.habitCheckins} habit check-ins, ${stats.completedTasks} tasks done, ${stats.focusMin}m focus`,
      wins.trim() ? `Wins: ${wins.trim()}` : '',
      blockers.trim() ? `Blockers: ${blockers.trim()}` : '',
      priorities.length ? `Top priorities: ${priorities.join('; ')}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const prevText = existing?.body_text ? `${existing.body_text}\n\n` : '';
    const mergedTags = Array.from(new Set([...(existing?.tags ?? []), 'weekly-review']));

    await upsertDiaryEntry(userId, today, {
      title: existing?.title || `Weekly Review · ${today}`,
      body_json: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: prevText + plainText }],
          },
        ],
      },
      body_text: prevText + plainText,
      mood: existing?.mood ?? 4,
      tags: mergedTags,
    });

    setSaving(false);
    setStep(1);
    onClose();
    pushToast({ title: 'Weekly review saved to Diary', variant: 'success' });
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={`Weekly Review · Step ${step} of 4`}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-1.5 rounded-full transition-colors"
              style={{
                backgroundColor: n <= step ? 'var(--primary)' : 'var(--surface-alt)',
              }}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/50 p-3.5">
                <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">Habit check-ins</p>
                <p className="font-display text-2xl font-bold font-num mt-1">{stats.habitCheckins}</p>
              </div>
              <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/50 p-3.5">
                <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">Tasks done</p>
                <p className="font-display text-2xl font-bold font-num mt-1">{stats.completedTasks}</p>
              </div>
              <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/50 p-3.5">
                <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">Deep focus</p>
                <p className="font-display text-2xl font-bold font-num mt-1">
                  {(stats.focusMin / 60).toFixed(1)}h
                </p>
              </div>
              <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/50 p-3.5">
                <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">Best streak</p>
                <p className="font-display text-2xl font-bold font-num mt-1">{stats.bestStreak}d</p>
              </div>
            </div>
            <div>
              <Label htmlFor="wr-wins">Biggest wins this week</Label>
              <Textarea
                id="wr-wins"
                value={wins}
                onChange={(e) => setWins(e.target.value)}
                placeholder="What went well that you want to repeat?"
                className="min-h-[90px]"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            {stats.overdueTasks.length === 0 ? (
              <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)]/40 p-6 text-center space-y-2">
                <CheckCircle2 className="h-7 w-7 mx-auto text-[var(--accent-habits)]" />
                <p className="text-sm font-semibold">Zero overdue tasks!</p>
                <p className="text-xs text-[var(--text-muted)]">Your slate is clean heading into next week.</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">
                    {stats.overdueTasks.length} overdue task{stats.overdueTasks.length === 1 ? '' : 's'}
                  </p>
                  <Button size="sm" variant="secondary" onClick={() => void handleCarryOverAll()}>
                    <CalendarArrowUp className="h-3.5 w-3.5" /> Move all to tomorrow
                  </Button>
                </div>
                <ul className="max-h-[200px] overflow-y-auto space-y-1.5">
                  {stats.overdueTasks.map((t) => (
                    <li
                      key={t.id}
                      className="rounded-[12px] border border-[var(--border)] px-3 py-2 text-xs font-medium truncate"
                    >
                      {t.title}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <Label htmlFor="wr-blockers">What slowed you down or drained energy?</Label>
            <Textarea
              id="wr-blockers"
              value={blockers}
              onChange={(e) => setBlockers(e.target.value)}
              placeholder="Any friction, skipped habits, or distractions to simplify next week..."
              className="min-h-[120px]"
            />
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
              Pick up to 3 outcomes that will make next week a win.
            </p>
            <Input
              value={priority1}
              onChange={(e) => setPriority1(e.target.value)}
              placeholder="Priority #1"
            />
            <Input
              value={priority2}
              onChange={(e) => setPriority2(e.target.value)}
              placeholder="Priority #2 (optional)"
            />
            <Input
              value={priority3}
              onChange={(e) => setPriority3(e.target.value)}
              placeholder="Priority #3 (optional)"
            />
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => (step === 1 ? onClose() : setStep((s) => (s - 1) as 1 | 2 | 3 | 4))}
          >
            {step === 1 ? 'Cancel' : 'Back'}
          </Button>
          {step < 4 ? (
            <Button size="sm" onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}>
              Next <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button size="sm" onClick={() => void handleSaveToDiary()} disabled={saving}>
              {saving ? 'Saving...' : 'Save to Diary'}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
