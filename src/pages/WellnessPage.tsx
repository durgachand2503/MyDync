import { useMemo, useState } from 'react';
import { Droplets, Moon, Smile, Trash2, Undo2 } from 'lucide-react';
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
import { logMood, logSleep, logWater, softDeleteAndQueue } from '@/db/actions';
import { useUIStore } from '@/store';
import {
  formatDurationMin,
  resolveSleepWindow,
  shiftDateStr,
  toLocalDateStr,
  todayLocal,
} from '@/lib/dates';
import { formatWater } from '@/lib/utils';
import { Button, Card, Chip, Input, Label } from '@/components/ui/primitives';
import { ProgressRing } from '@/components/charts/ProgressRing';
import { RatingPicker } from '@/components/cards/CommonCards';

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

  // Sleep state
  const [bedtime, setBedtime] = useState('23:00');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [sleepQuality, setSleepQuality] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [sleepNote, setSleepNote] = useState('');

  // Mood state
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [moodNote, setMoodNote] = useState('');

  const todayWaterLogs = useMemo(
    () =>
      waterLogs
        .filter((w) => toLocalDateStr(new Date(w.logged_at)) === today)
        .sort((a, b) => b.logged_at.localeCompare(a.logged_at)),
    [waterLogs, today],
  );
  const totalWater = todayWaterLogs.reduce((a, b) => a + b.amount_ml, 0);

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
    await logWater(userId, ml);
    pushToast({ title: `+${formatWater(ml, unit)} logged`, variant: 'success' });
  };

  const undoLastWater = async () => {
    const last = todayWaterLogs[0];
    if (!last) return;
    await softDeleteAndQueue('water_logs', last.id);
    pushToast({ title: 'Removed last water entry' });
  };

  const handleSaveSleep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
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
    pushToast({ title: `Logged ${formatDurationMin(durationMin)} of sleep`, variant: 'success' });
  };

  const handleSaveMood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    await logMood(userId, {
      logged_at: new Date().toISOString(),
      mood,
      energy,
      tags: selectedTags,
      note: moodNote.trim(),
    });
    setSelectedTags([]);
    setMoodNote('');
    pushToast({ title: 'Mood check-in saved', variant: 'success' });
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

      {/* Water section */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <ProgressRing
            value={totalWater}
            max={waterGoal}
            size={120}
            strokeWidth={10}
            color="var(--accent-wellness)"
            label="Daily hydration"
          >
            <Droplets className="h-5 w-5 text-[var(--accent-wellness)] mb-0.5" />
            <span className="text-base font-bold tabular-nums">{formatWater(totalWater, unit)}</span>
          </ProgressRing>

          <div className="flex-1 w-full space-y-3 text-center sm:text-left">
            <div>
              <h2 className="text-lg font-semibold">Water intake</h2>
              <p className="text-sm text-[var(--text-muted)] tabular-nums">
                Goal: {formatWater(waterGoal, unit)} · {Math.min(100, Math.round((totalWater / waterGoal) * 100))}%
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              {[150, 250, 500].map((ml) => (
                <Button key={ml} variant="secondary" size="sm" onClick={() => void addWater(ml)}>
                  +{ml} ml
                </Button>
              ))}
              {todayWaterLogs.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => void undoLastWater()}>
                  <Undo2 className="h-3.5 w-3.5" /> Undo last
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
              className="flex gap-2 max-w-[260px] mx-auto sm:mx-0"
            >
              <Input
                type="number"
                min={1}
                placeholder="Custom ml"
                value={customWater}
                onChange={(e) => setCustomWater(e.target.value)}
                className="h-9"
              />
              <Button type="submit" size="sm">Add</Button>
            </form>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Sleep */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Moon className="h-5 w-5 text-[var(--accent-wellness)]" />
            <h2 className="text-base font-semibold">Sleep</h2>
          </div>

          <form onSubmit={handleSaveSleep} className="space-y-3.5">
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
              Calculated duration: <strong className="text-[var(--text)]">{formatDurationMin(sleepPreview.durationMin)}</strong>
            </p>
            <div>
              <Label>Quality (1–5)</Label>
              <RatingPicker value={sleepQuality} onChange={setSleepQuality} color="var(--accent-wellness)" />
            </div>
            <div>
              <Label htmlFor="sl-note">Note (optional)</Label>
              <Input id="sl-note" value={sleepNote} onChange={(e) => setSleepNote(e.target.value)} placeholder="Restful, woke up early..." />
            </div>
            <Button type="submit" className="w-full" style={{ backgroundColor: 'var(--accent-wellness)' }}>
              Log sleep
            </Button>
          </form>

          <div className="h-[180px] w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sleepChart}>
                <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={12} />
                <YAxis stroke="var(--text-muted)" fontSize={12} />
                <Tooltip cursor={{ fill: 'var(--surface-alt)', opacity: 0.5 }} />
                <Bar dataKey="hours" fill="var(--accent-wellness)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {recentSleepLogs.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-[var(--border)]">
              <p className="text-xs font-medium text-[var(--text-muted)]">Recent logs</p>
              {recentSleepLogs.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 text-xs rounded-[10px] px-2.5 py-1.5 hover:bg-[var(--surface-alt)]"
                >
                  <span className="tabular-nums text-[var(--text-muted)]">{s.sleep_date}</span>
                  <span className="font-semibold tabular-nums flex-1">
                    {formatDurationMin(s.duration_min)} · Q{s.quality}/5
                  </span>
                  <button
                    type="button"
                    aria-label={`Delete sleep log for ${s.sleep_date}`}
                    onClick={() => {
                      void softDeleteAndQueue('sleep_logs', s.id);
                      pushToast({ title: 'Sleep log removed' });
                    }}
                    className="p-1 rounded-full text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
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
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Smile className="h-5 w-5 text-[var(--accent-wellness)]" />
              <h2 className="text-base font-semibold">Mood & energy</h2>
            </div>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              Today avg: {avgMood} / {avgEnergy}
            </span>
          </div>

          <form onSubmit={handleSaveMood} className="space-y-4">
            <div>
              <Label>Mood</Label>
              <RatingPicker
                value={mood}
                onChange={setMood}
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
            <Button type="submit" className="w-full" style={{ backgroundColor: 'var(--accent-wellness)' }}>
              Save check-in
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
