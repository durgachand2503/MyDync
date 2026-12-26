import { Lock, Trophy } from 'lucide-react';
import { useUserData } from '@/app/useUserData';
import { levelFromXp } from '@/lib/analytics';
import { Card } from '@/components/ui/primitives';

export function AchievementsPage() {
  const { profile, achievements, userAchievements } = useUserData();
  const xp = profile?.xp ?? 0;
  const lvl = levelFromXp(xp);
  const unlockedKeys = new Set(userAchievements.map((u) => u.achievement_key));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[1.75rem] font-bold tracking-tight">Achievements</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Celebrate consistency with XP, levels, and personal milestones.
        </p>
      </div>

      <Card className="p-6 space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Current level</p>
            <p className="text-3xl font-bold tabular-nums">Level {lvl.level}</p>
          </div>
          <p className="text-sm text-[var(--text-muted)] tabular-nums">
            {lvl.xpInLevel} / {lvl.xpNeeded} XP to level {lvl.level + 1} · {xp} total XP
          </p>
        </div>
        <div className="h-3 rounded-full bg-[var(--surface-alt)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
            style={{ width: `${lvl.progressPct}%` }}
          />
        </div>
      </Card>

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
