import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Cake } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useCalendarExtrasStore } from '@/features/calendar';
import { formatMonthDay, getUpcomingBirthdays, todayInTimezone } from '@/features/calendar';
import { Card } from '@/components/ui/primitives';

export function UpcomingBirthdaysCard() {
  const { profile } = useAuth();
  const birthdays = useCalendarExtrasStore((s) => s.birthdays);
  const tz = profile?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const today = todayInTimezone(tz);

  const upcoming = useMemo(
    () => getUpcomingBirthdays(birthdays, today, 60).slice(0, 4),
    [birthdays, today],
  );

  return (
    <Card className="p-5 sm:p-6 space-y-3.5 h-full flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--accent-diary)_16%,transparent)] text-[var(--accent-diary)]">
            <Cake className="h-4 w-4" />
          </span>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Upcoming Birthdays
          </h2>
        </div>
        <Link
          to="/calendar?open=birthdays"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-diary)] hover:underline whitespace-nowrap"
        >
          Manage <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {upcoming.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)] py-2">
          No upcoming birthdays in the next 60 days.{' '}
          <Link to="/calendar?open=birthdays" className="text-[var(--accent-diary)] font-semibold hover:underline">
            Add one
          </Link>{' '}
          to get reminded 7 days before, 1 day before, and on the day.
        </p>
      ) : (
        <ul className="space-y-2">
          {upcoming.map((item) => {
            const label =
              item.daysUntil === 0
                ? 'Today'
                : item.daysUntil === 1
                  ? 'Tomorrow'
                  : `In ${item.daysUntil}d`;
            return (
              <li
                key={item.birthday.id}
                className="flex items-center justify-between gap-3 rounded-[12px] bg-[var(--surface-alt)]/45 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {item.birthday.isSelf ? `${item.birthday.name} (You)` : item.birthday.name}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] font-num">
                    {formatMonthDay(item.birthday.month, item.birthday.day)}
                    {item.observedFromLeapDay ? ' · obs. Feb 28' : ''}
                    {item.turningAge ? ` · Turns ${item.turningAge}` : ''}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold font-num shrink-0 whitespace-nowrap ${
                    item.daysUntil === 0
                      ? 'bg-[var(--accent-diary)] text-white'
                      : 'bg-[var(--surface)] text-[var(--text-muted)]'
                  }`}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
