import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useUserData } from '@/app/useUserData';
import { db } from '@/db';
import { DEFAULT_HABIT_TEMPLATES } from '@/db/seed';
import { bulkPutAndQueue, putAndQueue, unlockAchievementIfNew, upsertBudget } from '@/db/actions';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { currentMonthStr, todayLocal } from '@/lib/dates';
import { parseMajorToMinor, uuid } from '@/lib/utils';
import { Button, Card, Input, Label } from '@/components/ui/primitives';

export function OnboardingPage() {
  const { userId, refreshProfile } = useAuth();
  const { profile, settings } = useUserData();
  const navigate = useNavigate();

  const [selected, setSelected] = useState<string[]>([
    DEFAULT_HABIT_TEMPLATES[0].name,
    DEFAULT_HABIT_TEMPLATES[1].name,
  ]);
  const [waterGoal, setWaterGoal] = useState(String(settings?.water_goal_ml ?? 2000));
  const [monthlyBudget, setMonthlyBudget] = useState('');
  const [saving, setSaving] = useState(false);

  const toggle = (name: string) => {
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name],
    );
  };

  const finish = async (skip = false) => {
    if (!userId || !profile) return;
    setSaving(true);
    const now = new Date().toISOString();

    if (!skip) {
      const habitRows = DEFAULT_HABIT_TEMPLATES.filter((tpl) => selected.includes(tpl.name)).map(
        (tpl, idx) => ({
          id: uuid(),
          user_id: userId,
          name: tpl.name,
          type: tpl.type,
          icon: tpl.icon,
          color: tpl.color,
          routine: tpl.routine,
          sort_order: idx,
          schedule_type: 'daily' as const,
          schedule_days: [0, 1, 2, 3, 4, 5, 6],
          times_per_week: null,
          interval_days: null,
          target_count: tpl.target_count,
          unit: tpl.unit,
          reminder_times: [],
          calendar_reminder: false,
          notes: '',
          start_date: todayLocal(),
          archived_at: null,
          current_streak: 0,
          longest_streak: 0,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        }),
      );
      if (habitRows.length > 0) {
        await bulkPutAndQueue('habits', habitRows);
        await unlockAchievementIfNew(userId, 'first_habit');
      }

      if (settings) {
        await putAndQueue('user_settings', {
          ...settings,
          water_goal_ml: Math.max(500, Number(waterGoal) || 2000),
        });
      }

      const budgetMinor = parseMajorToMinor(monthlyBudget, profile.currency);
      if (budgetMinor > 0) {
        await upsertBudget(userId, currentMonthStr(), budgetMinor);
      }
    }

    await db.profiles.put({ ...profile, onboarding_done: true, updated_at: now });
    // Navigate immediately (optimistic UI); sync profile flag to Supabase in the background
    if (isSupabaseConfigured && supabase && !userId.startsWith('local-')) {
      void supabase
        .from('profiles')
        .update({ onboarding_done: true })
        .eq('id', userId);
    }
    void refreshProfile();
    setSaving(false);
    navigate('/');
  };

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[var(--bg)] px-4 py-10">
      <div className="w-full max-w-[560px] space-y-5">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Set up your daily routine</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Pick a few starter habits and goals. You can change everything later.
          </p>
        </div>

        <Card className="space-y-6 p-6">
          <div>
            <Label>Starter habits</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DEFAULT_HABIT_TEMPLATES.map((tpl) => {
                const active = selected.includes(tpl.name);
                return (
                  <button
                    key={tpl.name}
                    type="button"
                    onClick={() => toggle(tpl.name)}
                    className={`flex items-center justify-between gap-2 rounded-[14px] border px-3.5 py-3 text-left text-sm transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--accent-habits)] bg-[color-mix(in_srgb,var(--accent-habits)_10%,transparent)]'
                        : 'border-[var(--border)] hover:bg-[var(--surface-alt)]'
                    }`}
                  >
                    <div>
                      <p className="font-medium">{tpl.name}</p>
                      <p className="text-xs text-[var(--text-muted)] capitalize">
                        {tpl.routine} · {tpl.type}
                      </p>
                    </div>
                    {active && <Check className="h-4 w-4 text-[var(--accent-habits)] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="ob-water">Daily water goal (ml)</Label>
              <Input
                id="ob-water"
                type="number"
                min={500}
                step={100}
                value={waterGoal}
                onChange={(e) => setWaterGoal(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="ob-budget">Monthly budget ({profile?.currency ?? 'INR'})</Label>
              <Input
                id="ob-budget"
                inputMode="decimal"
                placeholder="Optional"
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button variant="ghost" onClick={() => void finish(true)} disabled={saving}>
              Skip for now
            </Button>
            <Button onClick={() => void finish(false)} disabled={saving}>
              {saving ? 'Saving...' : 'Start tracking'}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
