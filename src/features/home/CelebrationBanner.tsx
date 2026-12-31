import { useEffect, useMemo } from 'react';
import { Cake, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/app/providers/AuthContext';
import { useCalendarExtrasStore } from '@/features/calendar';
import { getBirthdaysOnDate, todayInTimezone } from '@/features/calendar';
import { fetchPublicHolidays } from '@/features/calendar';
import { supabase } from '@/lib/supabase';

/**
 * Displays a warm, dismissible greeting banner on the Home page when today is:
 * - The user's own birthday ("Happy Birthday, <Name>!")
 * - A friend/family birthday
 * - A public holiday in the user's selected region (default: India — Andhra Pradesh)
 */
export function CelebrationBanner() {
  const { profile } = useAuth();
  const {
    holidayRegion,
    holidayCache,
    setHolidayCache,
    birthdays,
    dismissedGreetings,
    dismissGreeting,
  } = useCalendarExtrasStore();

  const tz = profile?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const today = todayInTimezone(tz);
  const year = Number(today.slice(0, 4));
  const cacheKey = `${holidayRegion}:${year}`;
  const cached = holidayCache[cacheKey];
  const displayName = profile?.display_name?.trim() || 'friend';

  // Fetch & cache holidays silently if missing or older than 7 days
  useEffect(() => {
    const stale =
      !cached || Date.now() - new Date(cached.fetchedAt).getTime() > 7 * 24 * 60 * 60 * 1000;
    if (!stale) return;
    let cancelled = false;
    void fetchPublicHolidays(
      holidayRegion,
      year,
      import.meta.env.VITE_SUPABASE_URL as string | undefined,
      (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as
        | string
        | undefined,
    ).then((res) => {
      if (!cancelled && res.items.length > 0) {
        setHolidayCache({
          region: res.region,
          year: res.year,
          items: res.items,
          source: res.source,
          fetchedAt: res.fetchedAt,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [holidayRegion, year, cached, setHolidayCache]);

  const activeGreetings = useMemo(() => {
    const list: Array<{ id: string; kind: 'self_bday' | 'bday' | 'holiday'; title: string; subtitle: string }> = [];

    const todaysBirthdays = getBirthdaysOnDate(birthdays, today);
    for (const item of todaysBirthdays) {
      const id = `bday-${item.birthday.id}`;
      if (dismissedGreetings[`${today}:${id}`]) continue;
      if (item.birthday.isSelf) {
        list.push({
          id,
          kind: 'self_bday',
          title: `Happy Birthday, ${displayName}!`,
          subtitle: item.turningAge
            ? `Wishing you a brilliant chapter as you turn ${item.turningAge}.`
            : 'Wishing you a calm, joyful, and unforgettable year ahead.',
        });
      } else {
        list.push({
          id,
          kind: 'bday',
          title: `Today is ${item.birthday.name}'s birthday`,
          subtitle: item.turningAge
            ? `They turn ${item.turningAge} today — send a warm wish!`
            : 'Don’t forget to send a birthday wish today!',
        });
      }
    }

    const holidaysToday = (cached?.items ?? []).filter((h) => h.date === today);
    for (const h of holidaysToday) {
      const id = `holiday-${h.date}-${h.name}`;
      if (dismissedGreetings[`${today}:${id}`]) continue;
      list.push({
        id,
        kind: 'holiday',
        title: `Happy ${h.name}, ${displayName}`,
        subtitle: h.type === 'regional' ? 'Regional public holiday' : 'Public holiday today',
      });
    }

    // Keep Home calm: show at most the top 2 greetings
    return list.slice(0, 2);
  }, [birthdays, cached?.items, today, displayName, dismissedGreetings]);

  // Suppress unused import lint warning cleanly while keeping supabase ready
  void supabase;

  if (activeGreetings.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <AnimatePresence initial={false}>
        {activeGreetings.map((g) => {
          const isBirthday = g.kind === 'self_bday' || g.kind === 'bday';
          return (
            <motion.div
              key={g.id}
              initial={{ opacity: 0, y: -6, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, height: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="card-surface px-4 py-3.5 sm:px-5 flex items-center justify-between gap-3 border-[var(--accent-diary)]/35 bg-[color-mix(in_srgb,var(--accent-diary)_7%,var(--surface))]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: isBirthday
                      ? 'color-mix(in srgb, var(--accent-diary) 16%, transparent)'
                      : 'var(--primary-soft)',
                    color: isBirthday ? 'var(--accent-diary)' : 'var(--primary)',
                  }}
                >
                  {isBirthday ? <Cake className="h-4.5 w-4.5" /> : <Sparkles className="h-4.5 w-4.5" />}
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm sm:text-base font-bold leading-snug">
                    {g.title}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] truncate">{g.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label={`Dismiss ${g.title}`}
                onClick={() => dismissGreeting(today, g.id)}
                className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
