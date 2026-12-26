import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Droplet, Plus, Sparkles, Trash2 } from 'lucide-react';
import { logMood, logWater, softDeleteAndQueue } from '@/db/actions';
import { useDailyChecklist } from '@/hooks/useDailyCheckin';
import { toLocalDateStr } from '@/lib/dates';
import { formatWater } from '@/lib/utils';
import type { MoodLog, WaterLog, WaterUnit } from '@/types';
import { Card } from '@/components/ui/primitives';
import { useUIStore } from '@/store';

interface TrackersColumnProps {
  userId: string | null;
  selectedDate: string;
  waterLogs: WaterLog[];
  waterGoalMl: number;
  unit: WaterUnit;
  moodLogs: MoodLog[];
}

const DROP_ML = 250;

export function TrackersColumn({
  userId,
  selectedDate,
  waterLogs,
  waterGoalMl,
  unit,
  moodLogs,
}: TrackersColumnProps) {
  const pushToast = useUIStore((s) => s.pushToast);
  const checklist = useDailyChecklist(userId, selectedDate);
  const [newCheckLabel, setNewCheckLabel] = useState('');

  const { dayWaterLogs, totalWaterMl, totalDrops, filledDrops } = useMemo(() => {
    const logs = waterLogs
      .filter((w) => !w.deleted_at && toLocalDateStr(new Date(w.logged_at)) === selectedDate)
      .sort((a, b) => a.logged_at.localeCompare(b.logged_at));
    const total = logs.reduce((acc, w) => acc + w.amount_ml, 0);
    const goalDrops = Math.max(4, Math.min(12, Math.round(waterGoalMl / DROP_ML)));
    const filled = Math.min(goalDrops, Math.round(total / DROP_ML));
    return {
      dayWaterLogs: logs,
      totalWaterMl: total,
      totalDrops: goalDrops,
      filledDrops: filled,
    };
  }, [waterLogs, selectedDate, waterGoalMl]);

  const latestMood = useMemo(() => {
    const forDay = moodLogs
      .filter((m) => !m.deleted_at && toLocalDateStr(new Date(m.logged_at)) === selectedDate)
      .sort((a, b) => b.logged_at.localeCompare(a.logged_at));
    return forDay[0] ?? null;
  }, [moodLogs, selectedDate]);

  const handleTapDrop = async (targetDrop: number) => {
    if (!userId) return;
    // Tapping the currently-filled highest drop toggles it down by 1
    const desiredDrops = targetDrop === filledDrops ? targetDrop - 1 : targetDrop;
    const desiredMl = desiredDrops * DROP_ML;
    const deltaMl = desiredMl - totalWaterMl;

    if (deltaMl > 0) {
      const stamp = new Date(`${selectedDate}T${new Date().toTimeString().slice(0, 8)}`).toISOString();
      await logWater(userId, deltaMl, stamp);
    } else if (deltaMl < 0) {
      // Remove latest water logs until at or below desiredMl, then re-add remainder if needed
      let removed = 0;
      const toRemove = Math.abs(deltaMl);
      for (let i = dayWaterLogs.length - 1; i >= 0 && removed < toRemove; i--) {
        const entry = dayWaterLogs[i];
        await softDeleteAndQueue('water_logs', entry.id);
        removed += entry.amount_ml;
      }
      const leftover = removed - toRemove;
      if (leftover > 0) {
        const stamp = new Date(`${selectedDate}T${new Date().toTimeString().slice(0, 8)}`).toISOString();
        await logWater(userId, leftover, stamp);
      }
    }
  };

  const handleMoodPick = async (mood: 1 | 2 | 3 | 4 | 5) => {
    if (!userId) return;
    const stamp = new Date(`${selectedDate}T${new Date().toTimeString().slice(0, 8)}`).toISOString();
    await logMood(userId, {
      mood,
      energy: (latestMood?.energy ?? 3) as 1 | 2 | 3 | 4 | 5,
      tags: latestMood?.tags ?? [],
      note: latestMood?.note ?? '',
      logged_at: stamp,
    });
    pushToast({ title: `Mood set to ${mood}/5`, variant: 'success' });
  };

  const handleEnergyPick = async (energy: 1 | 2 | 3 | 4 | 5) => {
    if (!userId) return;
    const stamp = new Date(`${selectedDate}T${new Date().toTimeString().slice(0, 8)}`).toISOString();
    await logMood(userId, {
      mood: (latestMood?.mood ?? 3) as 1 | 2 | 3 | 4 | 5,
      energy,
      tags: latestMood?.tags ?? [],
      note: latestMood?.note ?? '',
      logged_at: stamp,
    });
    pushToast({ title: `Energy set to ${energy}/5`, variant: 'success' });
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckLabel.trim()) return;
    checklist.addItem(newCheckLabel);
    setNewCheckLabel('');
  };

  return (
    <Card className="p-4 sm:p-5 flex flex-col gap-5 h-full">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--accent-wellness)_18%,transparent)] text-[var(--accent-wellness)]">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">
            Trackers & Check-ins
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            Synced with Wellness
          </p>
        </div>
      </div>

      {/* Interactive Water Drop Counter */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold">Water drops</span>
          <span className="font-num text-[var(--text-muted)]">
            {formatWater(totalWaterMl, unit)} / {formatWater(waterGoalMl, unit)}
          </span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
          {Array.from({ length: totalDrops }, (_, idx) => {
            const n = idx + 1;
            const active = n <= filledDrops;
            return (
              <motion.button
                key={n}
                type="button"
                whileTap={{ scale: 0.86 }}
                onClick={() => void handleTapDrop(n)}
                aria-label={`Set hydration to ${n} of ${totalDrops} glasses`}
                aria-pressed={active}
                className={`flex h-9 items-center justify-center rounded-[12px] border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent-wellness)]/50 bg-[color-mix(in_srgb,var(--accent-wellness)_18%,transparent)] text-[var(--accent-wellness)]'
                    : 'border-[var(--border)] bg-[var(--surface-alt)]/45 text-[var(--text-muted)] opacity-55 hover:opacity-100'
                }`}
              >
                <Droplet className="h-4 w-4" fill={active ? 'currentColor' : 'none'} />
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Mood & Energy 1-5 Segmented Selectors */}
      <div className="space-y-3 pt-2 border-t border-[var(--border)]">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Mood</span>
            <span className="font-num text-[var(--text-muted)]">
              {latestMood ? `${latestMood.mood}/5` : 'Not logged'}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5 rounded-[14px] bg-[var(--surface-alt)]/70 p-1">
            {([1, 2, 3, 4, 5] as const).map((n) => {
              const active = latestMood?.mood === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => void handleMoodPick(n)}
                  aria-pressed={active}
                  className={`h-8 rounded-[10px] text-xs font-bold font-num transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--primary)] text-[var(--primary-foreground)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Energy</span>
            <span className="font-num text-[var(--text-muted)]">
              {latestMood ? `${latestMood.energy}/5` : 'Not logged'}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5 rounded-[14px] bg-[var(--surface-alt)]/70 p-1">
            {([1, 2, 3, 4, 5] as const).map((n) => {
              const active = latestMood?.energy === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => void handleEnergyPick(n)}
                  aria-pressed={active}
                  className={`h-8 rounded-[10px] text-xs font-bold font-num transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-wellness)] text-white shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Supplement & Routine Checklist */}
      <div className="space-y-2.5 pt-2 border-t border-[var(--border)] flex-1 flex flex-col">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold">Daily checklist</span>
          <span className="font-num text-[var(--text-muted)]">
            {checklist.items.filter((i) => i.done).length}/{checklist.items.length}
          </span>
        </div>

        {checklist.syncError && (
          <p className="text-[11px] text-[var(--danger)]">{checklist.syncError}</p>
        )}

        <ul className="space-y-1.5 flex-1">
          {checklist.items.map((item) => (
            <li
              key={item.id}
              className="group flex items-center gap-2 rounded-[12px] px-2 py-1.5 hover:bg-[var(--surface-alt)]/55 transition-colors"
            >
              <button
                type="button"
                onClick={() => checklist.toggleItem(item.id)}
                className="flex-1 flex items-center gap-2.5 text-left text-xs cursor-pointer min-w-0"
              >
                <span
                  className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[6px] border transition-colors ${
                    item.done
                      ? 'border-transparent bg-[var(--accent-habits)] text-white'
                      : 'border-[var(--border-strong)] bg-[var(--surface)]'
                  }`}
                >
                  {item.done && <Check className="h-3 w-3" strokeWidth={2.75} />}
                </span>
                <span className={item.done ? 'line-through text-[var(--text-muted)] truncate' : 'truncate'}>
                  {item.label}
                </span>
              </button>
              <button
                type="button"
                aria-label={`Remove ${item.label}`}
                onClick={() => checklist.removeItem(item.id)}
                className="opacity-40 group-hover:opacity-100 p-1 text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>

        <form onSubmit={handleAddChecklist} className="flex gap-1.5 pt-1">
          <input
            type="text"
            value={newCheckLabel}
            onChange={(e) => setNewCheckLabel(e.target.value)}
            placeholder="Add supplement / routine..."
            className="flex-1 h-9 rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)]/50 px-2.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--primary)]"
          />
          <button
            type="submit"
            aria-label="Add checklist item"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--surface-alt)] border border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </form>
      </div>
    </Card>
  );
}
