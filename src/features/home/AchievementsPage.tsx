import { useMemo } from 'react';
import { Lock, Sparkles, Trophy } from 'lucide-react';
import { useUserData } from '@/app/useUserData';
import { levelFromXp } from '@/lib/analytics';
import { Card } from '@/components/ui/primitives';

export function AchievementsPage() {
  const { profile, achievements, userAchievements, habits, focusSessions, diaryEntries } =
    useUserData();
  const xp = profile?.xp ?? 0;
  const lvl = levelFromXp(xp);
  const unlockedKeys = new Set(userAchievements.map((u) => u.achievement_key));

  const nextAchievement = useMemo(() => {
    const locked = achievements.filter((a) => !unlockedKeys.has(a.key));
    if (locked.length === 0) return null;

    const bestStreak = habits.reduce((m, h) => Math.max(m, h.longest_streak, h.current_streak), 0);
    const totalFocusMin = Math.round(focusSessions.reduce((a, b) => a + b.duration_sec, 0) / 60);
    const diaryCount = diaryEntries.filter((d) => d.body_text.trim().length > 0).length;

    const scored = locked.map((a) => {
      let current: number;
      if (a.category === 'streak' || a.key.includes('streak')) current = bestStreak;
      else if (a.category === 'focus' || a.key.includes('focus')) current = totalFocusMin;
      else if (a.category === 'diary' || a.key.includes('diary')) current = diaryCount;
      else current = lvl.level;
      const pct = Math.min(99, Math.round((current / Math.max(1, a.threshold)) * 100));
      return { achievement: a, current, pct };
    });

    return scored.sort((a, b) => b.pct - a.pct)[0];
  }, [achievements, unlockedKeys, habits, focusSessions, diaryEntries, lvl.level]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[1.75rem] font-bold tracking-tight">Achievements</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Celebrate consistency with XP, levels, and personal milestones.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-6 space-y-3 lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--text-muted)]">Current level</p>
              <p className="font-display text-3xl font-bold font-num">Level {lvl.level}</p>
            </div>
            <p className="text-sm text-[var(--text-muted)] font-num">
              {lvl.xpInLevel} / {lvl.xpNeeded} XP to level {lvl.level + 1} · {xp} total XP
            </p>
          </div>
          <div className="h-3 rounded-full bg-[var(--surface-alt)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[image:var(--grad-primary)] transition-all duration-300"
              style={{ width: `${lvl.progressPct}%` }}
            />
          </div>
        </Card>

        {nextAchievement && (
          <Card className="p-6 flex flex-col justify-between gap-3 border-[var(--primary)]/25 bg-[color-mix(in_srgb,var(--primary)_5%,var(--surface))]">
            <div className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--primary)]">
                  Next badge
                </p>
                <p className="text-sm font-bold truncate">{nextAchievement.achievement.title}</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {nextAchievement.achievement.description}
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-num text-[var(--text-muted)]">
                <span>
                  {Math.min(nextAchievement.current, nextAchievement.achievement.threshold)} /{' '}
                  {nextAchievement.achievement.threshold}
                </span>
                <span className="font-bold text-[var(--primary)]">{nextAchievement.pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--primary)] transition-all duration-500"
                  style={{ width: `${nextAchievement.pct}%` }}
                />
              </div>
            </div>
          </Card>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {achievements.map((a) => {
          const unlocked = unlockedKeys.has(a.key);
          return (
            <Card
              key={a.key}
              className={`p-5 flex items-start gap-3.5 ${unlocked ? 'border-[var(--accent-finance)]' : 'opacity-70'}`}
            >
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]"
                style={{
                  backgroundColor: unlocked
                    ? 'color-mix(in srgb, var(--accent-finance) 16%, transparent)'
                    : 'var(--surface-alt)',
                  color: unlocked ? 'var(--accent-finance)' : 'var(--text-muted)',
                }}
              >
                {unlocked ? <Trophy className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
              </div>
              <div className="min-w-0">
                <p className="font-semibold">{a.title}</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">{a.description}</p>
                <p className="text-[11px] font-medium mt-1.5 capitalize" style={{ color: unlocked ? 'var(--accent-habits)' : 'var(--text-muted)' }}>
                  {unlocked ? 'Unlocked' : a.category}
                </p>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
