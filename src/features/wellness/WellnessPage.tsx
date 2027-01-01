import { useMemo, useState } from 'react';
import { Droplets, Moon, Plus, Smile, Trash2, Undo2 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { GlassTooltip } from '@/components/ui/charts/GlassTooltip';
import { MoodFace, MOOD_META } from '@/components/ui/MoodFace';
import { WaterFillBackground } from '@/components/ui/WaterFillBackground';
import { useAuth } from '@/app/providers/AuthContext';
import { useUserData } from '@/app/useUserData';
import { logMood, logSleep, logWater, softDeleteAndQueue } from '@/db/actions';
import { useUIStore } from '@/app/store';
import {
  formatDurationMin,
  resolveSleepWindow,
  shiftDateStr,
  toLocalDateStr,
  todayLocal,
} from '@/lib/dates';
import { formatWater } from '@/lib/utils';
import { Button, Card, Chip, Input, Label, Modal } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/ui/charts/ProgressRing';
import { RatingPicker } from '@/features/home';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { useSubmitGuard } from '@/hooks/useSubmitGuard';

const MOOD_TAGS = ['calm', 'stressed', 'motivated', 'tired', 'anxious', 'happy', 'focused', 'grateful'];
const MOOD_EMOJIS = ['😞', '😕', '😐', '🙂', '😄'];

export function WellnessPage() {
  const { userId } = useAuth();
  const { profile, settings, waterLogs, sleepLogs, moodLogs } = useUserData();
  const { pushToast } = useUIStore();
  const today = todayLocal();

  const unit = profile?.units ?? 'ml';
  const waterGoal = settings?.water_goal_ml ?? 2000;
  const [customWater, setCustomWater] = useState('');

  // Sleep modal & form state
  const [sleepOpen, setSleepOpen] = useState(false);
  const [bedtime, setBedtime] = useState('23:00');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [sleepQuality, setSleepQuality] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [sleepNote, setSleepNote] = useState('');

  // Mood modal & form state
  const [moodOpen, setMoodOpen] = useState(false);
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [moodNote, setMoodNote] = useState('');
  const waterGuard = useSubmitGuard();
  const sleepGuard = useSubmitGuard();
  const moodGuard = useSubmitGuard();
  const [optimisticWaterDelta, setOptimisticWaterDelta] = useState(0);

  const todayWaterLogs = useMemo(
    () =>
      waterLogs
        .filter((w) => toLocalDateStr(new Date(w.logged_at)) === today)
        .sort((a, b) => b.logged_at.localeCompare(a.logged_at)),
    [waterLogs, today],
  );
  const totalWater = Math.max(
    0,
    todayWaterLogs.reduce((a, b) => a + b.amount_ml, 0) + optimisticWaterDelta,
  );

  const sleepChart = useMemo(() => {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = shiftDateStr(today, -i);
      const dayEntries = sleepLogs
        .filter((s) => s.sleep_date === d)
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      const entry = dayEntries[0];
      out.push({
        day: d.slice(5),
        hours: entry ? Number((entry.duration_min / 60).toFixed(1)) : 0,
      });
    }
    return out;
  }, [sleepLogs, today]);

  const sleepPreview = useMemo(
    () => resolveSleepWindow(today, bedtime, wakeTime),
    [today, bedtime, wakeTime],
  );

  const recentSleepLogs = useMemo(
    () => [...sleepLogs].sort((a, b) => b.sleep_date.localeCompare(a.sleep_date) || b.updated_at.localeCompare(a.updated_at)).slice(0, 5),
    [sleepLogs],
  );

  const recentMoodLogs = useMemo(
    () =>
      [...moodLogs]
        .sort((a, b) => b.logged_at.localeCompare(a.logged_at))
        .slice(0, 8),
    [moodLogs],
  );

  const todayMoods = moodLogs.filter((m) => toLocalDateStr(new Date(m.logged_at)) === today);
  const avgMood =
    todayMoods.length > 0
      ? (todayMoods.reduce((a, b) => a + b.mood, 0) / todayMoods.length).toFixed(1)
      : '—';
  const avgEnergy =
    todayMoods.length > 0
      ? (todayMoods.reduce((a, b) => a + b.energy, 0) / todayMoods.length).toFixed(1)
      : '—';

  const addWater = async (ml: number) => {
    if (!userId || ml <= 0) return;
    await waterGuard.run(async () => {
      // Update progress ring & liquid wave immediately (0 ms optimistic feedback)
      setOptimisticWaterDelta((d) => d + ml);
      try {
        await logWater(userId, ml);
        pushToast({ title: `+${formatWater(ml, unit)} logged`, variant: 'success' });
      } catch {
        pushToast({ title: 'Could not log water', variant: 'danger' });
      } finally {
        setOptimisticWaterDelta((d) => d - ml);
      }
    });
  };

  const undoLastWater = async () => {
    const last = todayWaterLogs[0];
    if (!last) return;
    await waterGuard.run(async () => {
      setOptimisticWaterDelta((d) => d - last.amount_ml);
      try {
        await softDeleteAndQueue('water_logs', last.id);
        pushToast({ title: 'Removed last water entry' });
      } catch {
        pushToast({ title: 'Could not undo water entry', variant: 'danger' });
      } finally {
        setOptimisticWaterDelta((d) => d + last.amount_ml);
      }
    });
  };

  const handleSaveSleep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    await sleepGuard.run(async () => {
      const { bedtimeIso, wakeIso, durationMin } = resolveSleepWindow(today, bedtime, wakeTime);
      await logSleep(userId, {
        sleep_date: today,
        bedtime_at: bedtimeIso,
        wake_at: wakeIso,
        duration_min: durationMin,
        quality: sleepQuality,
        note: sleepNote.trim(),
      });
      setSleepNote('');
      setSleepOpen(false);
      pushToast({ title: `Logged ${formatDurationMin(durationMin)} of sleep`, variant: 'success' });
    });
  };

  const handleSaveMood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    await moodGuard.run(async () => {
      await logMood(userId, {
        logged_at: new Date().toISOString(),
        mood,
        energy,
        tags: selectedTags,
        note: moodNote.trim(),
      });
      setSelectedTags([]);
      setMoodNote('');
      setMoodOpen(false);
      pushToast({ title: 'Mood check-in saved', variant: 'success' });
    });
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[1.75rem] font-bold tracking-tight">Wellness</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Keep hydration, sleep, mood, and energy in sync.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Water section with glowing gauge & true 0%-100% liquid wave */}
        <Card className={`relative overflow-hidden p-6 flex flex-col justify-between gap-5 ${totalWater >= waterGoal ? 'border-cyan-400/50 shadow-[0_0_28px_-10px_rgba(34,211,238,0.5)]' : ''}`}>
          <WaterFillBackground pct={Math.round((totalWater / Math.max(1, waterGoal)) * 100)} />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Droplets className="h-5 w-5 text-sky-300" />
              <h2 className="font-display text-base font-bold">Hydration</h2>
            </div>
            <span className="text-xs text-[var(--text)]/80 tabular-nums">
              Goal {formatWater(waterGoal, unit)}
            </span>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-4">
            <ProgressRing
              value={totalWater}
              max={waterGoal}
              size={136}
              strokeWidth={11}
              color="#0EA5E9"
              gradientTo="#06B6D4"
              glow
              label="Daily hydration"
            >
              <Droplets className="h-4.5 w-4.5 text-cyan-400 mb-0.5" />
              <span className="font-display text-lg font-extrabold tabular-nums">
                {formatWater(totalWater, unit)}
              </span>
            </ProgressRing>

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {[150, 250, 500].map((ml) => (
                <Button key={ml} variant="secondary" size="sm" onClick={() => void addWater(ml)}>
                  +{ml} ml
                </Button>
              ))}
              {todayWaterLogs.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => void undoLastWater()}>
                  <Undo2 className="h-3.5 w-3.5" /> Undo
                </Button>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const val = Number(customWater);
                if (val > 0) {
                  void addWater(val);
                  setCustomWater('');
                }
              }}
              className="flex gap-2 w-full"
            >
              <Input
                type="number"
                min={1}
                placeholder="Custom ml"
                value={customWater}
                onChange={(e) => setCustomWater(e.target.value)}
                className="h-9 flex-1"
              />
              <Button type="submit" size="sm" disabled={waterGuard.saving}>
                {waterGuard.saving ? 'Saving...' : 'Add'}
              </Button>
            </form>
          </div>
        </Card>

        {/* Sleep */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Moon className="h-5 w-5 text-[var(--accent-wellness)]" />
              <h2 className="text-base font-semibold">Sleep</h2>
            </div>
            <Button
              size="sm"
              onClick={() => setSleepOpen(true)}
              style={{ backgroundColor: 'var(--accent-wellness)' }}
            >
              <Plus className="h-4 w-4" /> Log sleep
            </Button>
          </div>

          {recentSleepLogs[0] ? (
            <div className="flex items-baseline justify-between gap-2 rounded-[14px] bg-[var(--surface-alt)] px-4 py-3">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Latest sleep</p>
                <p className="text-2xl font-bold tabular-nums">
                  {formatDurationMin(recentSleepLogs[0].duration_min)}
                </p>
              </div>
              <div className="text-right text-xs text-[var(--text-muted)] tabular-nums">
                <p className="font-medium text-[var(--text)]">Quality {recentSleepLogs[0].quality}/5</p>
                <p>{recentSleepLogs[0].sleep_date}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              No sleep logged yet. Click &ldquo;Log sleep&rdquo; to record bedtime and wake time.
            </p>
          )}

          <div className="h-[190px] w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sleepChart}>
                <defs>
                  <linearGradient id="sleepBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#6366F1" stopOpacity={0.75} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={11} axisLine={false} tickLine={false} width={28} />
                <Tooltip
                  cursor={{ fill: 'var(--surface-alt)', opacity: 0.45 }}
                  content={<GlassTooltip valueFormatter={(v) => `${v}h`} />}
                />
                <Bar dataKey="hours" name="Sleep" fill="url(#sleepBarGrad)" radius={[10, 10, 4, 4]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {recentSleepLogs.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-[var(--border)]">
              <p className="text-xs font-medium text-[var(--text-muted)]">Recent logs</p>
              {recentSleepLogs.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 text-xs rounded-[10px] px-2.5 py-2 hover:bg-[var(--surface-alt)]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-[var(--text-muted)]">{s.sleep_date}</span>
                      <span className="font-semibold tabular-nums">
                        {formatDurationMin(s.duration_min)} · Q{s.quality}/5
                      </span>
                    </div>
                    {s.note && (
                      <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">{s.note}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete sleep log for ${s.sleep_date}`}
                    onClick={async () => {
                      const ok = await confirmAction({
                        title: 'Delete sleep log?',
                        description: `Remove your sleep entry for ${s.sleep_date}?`,
                        confirmLabel: 'Delete',
                        variant: 'danger',
                      });
                      if (!ok) return;
                      void softDeleteAndQueue('sleep_logs', s.id);
                      pushToast({ title: 'Sleep log removed' });
                    }}
                    className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Mood & Energy */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Smile className="h-5 w-5 text-[var(--accent-wellness)]" />
              <h2 className="text-base font-semibold">Mood & energy</h2>
            </div>
            <Button
              size="sm"
              onClick={() => setMoodOpen(true)}
              style={{ backgroundColor: 'var(--accent-wellness)' }}
            >
              <Plus className="h-4 w-4" /> Check-in
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[14px] bg-[var(--surface-alt)] px-4 py-3">
              <p className="text-xs text-[var(--text-muted)]">Today avg mood</p>
              <p className="text-2xl font-bold tabular-nums mt-0.5">
                {avgMood}
                {todayMoods.length > 0 && <span className="text-sm font-normal text-[var(--text-muted)]"> / 5</span>}
              </p>
            </div>
            <div className="rounded-[14px] bg-[var(--surface-alt)] px-4 py-3">
              <p className="text-xs text-[var(--text-muted)]">Today avg energy</p>
              <p className="text-2xl font-bold tabular-nums mt-0.5">
                {avgEnergy}
                {todayMoods.length > 0 && <span className="text-sm font-normal text-[var(--text-muted)]"> / 5</span>}
              </p>
            </div>
          </div>

          {recentMoodLogs.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-4 text-center">
              No check-ins yet. Click &ldquo;Check-in&rdquo; to log how you&apos;re feeling.
            </p>
          ) : (
            <div className="space-y-2 pt-2 border-t border-[var(--border)]">
              <p className="text-xs font-medium text-[var(--text-muted)]">Recent check-ins</p>
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-0.5">
                {recentMoodLogs.map((m) => {
                  const dt = new Date(m.logged_at);
                  const dateLabel = toLocalDateStr(dt);
                  const timeLabel = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  return (
                    <div
                      key={m.id}
                      className="rounded-[14px] border border-[var(--border)] px-3.5 py-2.5 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <MoodFace level={m.mood} size={34} />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold tabular-nums">
                              {MOOD_META[m.mood].label} · Energy {m.energy}/5
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                              {dateLabel} · {timeLabel}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label="Delete mood check-in"
                          onClick={async () => {
                            const ok = await confirmAction({
                              title: 'Delete mood check-in?',
                              description: 'This removes the selected check-in from your Wellness history.',
                              confirmLabel: 'Delete',
                              variant: 'danger',
                            });
                            if (!ok) return;
                            void softDeleteAndQueue('mood_logs', m.id);
                            pushToast({ title: 'Check-in removed' });
                          }}
                          className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {m.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {m.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-[var(--surface-alt)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      {m.note && (
                        <p className="text-xs text-[var(--text-muted)]">{m.note}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Log Sleep Modal */}
      <Modal
        open={sleepOpen}
        onOpenChange={setSleepOpen}
        title="Log sleep"
        description="Enter your bedtime and wake time — duration adjusts across midnight automatically."
      >
        <form onSubmit={handleSaveSleep} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="sl-bed">Bedtime</Label>
              <Input id="sl-bed" type="time" value={bedtime} onChange={(e) => setBedtime(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="sl-wake">Wake time</Label>
              <Input id="sl-wake" type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} />
            </div>
          </div>
          <p className="text-xs text-[var(--text-muted)] tabular-nums">
            Calculated duration:{' '}
            <strong className="text-[var(--text)]">{formatDurationMin(sleepPreview.durationMin)}</strong>
          </p>
          <div>
            <Label>Quality (1–5)</Label>
            <RatingPicker value={sleepQuality} onChange={setSleepQuality} color="var(--accent-wellness)" />
          </div>
          <div>
            <Label htmlFor="sl-note">Note (optional)</Label>
            <Input
              id="sl-note"
              value={sleepNote}
              onChange={(e) => setSleepNote(e.target.value)}
              placeholder="Restful, woke up early..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setSleepOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={sleepGuard.saving} style={{ backgroundColor: 'var(--accent-wellness)' }}>
              {sleepGuard.saving ? 'Saving...' : 'Save sleep'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Mood & Energy Check-in Modal */}
      <Modal open={moodOpen} onOpenChange={setMoodOpen} title="Mood & energy check-in">
        <form onSubmit={handleSaveMood} className="space-y-4">
          <div>
            <Label>Mood</Label>
            <RatingPicker
              value={mood}
              onChange={setMood}
              moodFaces
              labels={MOOD_EMOJIS}
              color="var(--accent-wellness)"
            />
          </div>
          <div>
            <Label>Energy (1–5)</Label>
            <RatingPicker
              value={energy}
              onChange={setEnergy}
              color="var(--accent-habits)"
            />
          </div>
          <div>
            <Label>Tags</Label>
            <div className="flex flex-wrap gap-1.5">
              {MOOD_TAGS.map((tag) => (
                <Chip
                  key={tag}
                  active={selectedTags.includes(tag)}
                  accent="var(--accent-wellness)"
                  onClick={() => toggleTag(tag)}
                >
                  {tag}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <Label htmlFor="md-note">Note (optional)</Label>
            <Input
              id="md-note"
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder="What shaped your mood?"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setMoodOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={moodGuard.saving} style={{ backgroundColor: 'var(--accent-wellness)' }}>
              {moodGuard.saving ? 'Saving...' : 'Save check-in'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
