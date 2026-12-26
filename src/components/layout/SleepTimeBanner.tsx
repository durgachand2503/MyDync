import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Moon, X } from 'lucide-react';
import { useUserData } from '@/app/useUserData';
import { formatTime12h, isWithinQuietHours } from '@/lib/notifications';

const SNOOZE_KEY = 'mydync-sleep-banner-snooze-until';

export function SleepTimeBanner() {
  const { settings } = useUserData();
  const [snoozedUntil, setSnoozedUntil] = useState<number>(() => {
    try {
      return Number(sessionStorage.getItem(SNOOZE_KEY) ?? 0);
    } catch {
      return 0;
    }
  });

  const start = settings?.quiet_hours_start;
  const end = settings?.quiet_hours_end;
  if (!start || !end) return null;
  if (!isWithinQuietHours(start, end)) return null;
  if (snoozedUntil > Date.now()) return null;

  const handleSnooze = () => {
    const until = Date.now() + 30 * 60_000;
    setSnoozedUntil(until);
    try {
      sessionStorage.setItem(SNOOZE_KEY, String(until));
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="w-full max-w-[1280px] mx-auto px-4 md:px-6 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[18px] border border-[var(--primary)]/35 bg-[color-mix(in_srgb,var(--primary)_12%,var(--surface))] px-3.5 py-2.5 backdrop-blur-xl">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
            <Moon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold leading-tight">
              It&apos;s sleeping time
            </p>
            <p className="text-[11px] text-[var(--text-muted)] font-num truncate">
              Scheduled rest: {formatTime12h(start)} – {formatTime12h(end)} · Wind down for better tomorrow energy.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          <Link
            to="/wellness"
            className="rounded-full bg-[var(--primary)] px-3 py-1.5 text-[11px] font-semibold text-[var(--primary-foreground)] hover:brightness-110 transition-all"
          >
            Log sleep
          </Link>
          <button
            type="button"
            onClick={handleSnooze}
            aria-label="Dismiss sleep reminder for 30 minutes"
            title="Snooze 30 min"
            className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
