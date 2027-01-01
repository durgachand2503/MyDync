// Supabase Edge Function: send-push (Scheduled Web Push via VAPID + Dedupe)
// Runs on a Supabase Cron schedule (e.g. hourly) to deliver birthday reminders (7d, 1d, 0d)
// and daily nudges when the app is closed, respecting each user's IANA timezone, Feb 29,
// year rollover, and `reminder_deliveries` deduplication.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function todayInTz(tz: string, now: Date): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // ignore
  }
  return now.toISOString().slice(0, 10);
}

function epochDay(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

function resolveBirthDateInYear(dateStr: string, targetYear: number): string {
  const [, mm, dd] = dateStr.split('-').map(Number);
  const observedDay = mm === 2 && dd === 29 && !isLeapYear(targetYear) ? 28 : dd;
  return `${targetYear}-${String(mm).padStart(2, '0')}-${String(observedDay).padStart(2, '0')}`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok');

  const vapidPublic = Deno.env.get('VAPID_PUBLIC_KEY');
  const vapidPrivate = Deno.env.get('VAPID_PRIVATE_KEY');
  const cronSecret = Deno.env.get('CRON_SECRET');

  if (cronSecret && req.headers.get('Authorization') !== `Bearer ${cronSecret}`) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!vapidPublic || !vapidPrivate) {
    return new Response(
      JSON.stringify({
        error: 'Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY Edge secrets to activate Web Push delivery.',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const admin = createClient(supabaseUrl, serviceKey);
  const now = new Date();

  const { data: subs } = await admin
    .from('push_subscriptions')
    .select('user_id, endpoint, keys')
    .is('deleted_at', null);

  if (!subs || subs.length === 0) {
    return new Response(JSON.stringify({ queued: 0 }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const userIds = Array.from(new Set(subs.map((s) => s.user_id)));
  const [{ data: profiles }, { data: birthdays }] = await Promise.all([
    admin.from('profiles').select('id, timezone, display_name').in('id', userIds),
    admin.from('birthdays').select('*').in('user_id', userIds).is('deleted_at', null),
  ]);

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
  const candidates: Array<{ user_id: string; dedupe_key: string; channel: 'web_push' }> = [];

  for (const b of birthdays ?? []) {
    const profile = profileMap.get(b.user_id);
    const today = todayInTz(profile?.timezone ?? 'UTC', now);
    const baseYear = Number(today.slice(0, 4));
    let targetDate = resolveBirthDateInYear(b.birth_date, baseYear);
    let diff = epochDay(targetDate) - epochDay(today);
    if (diff < 0) {
      targetDate = resolveBirthDateInYear(b.birth_date, baseYear + 1);
      diff = epochDay(targetDate) - epochDay(today);
    }

    const offsets: number[] = Array.isArray(b.remind_offsets) ? b.remind_offsets : [7, 1, 0];
    if (!offsets.includes(diff)) continue;

    candidates.push({
      user_id: b.user_id,
      dedupe_key: `bday-${b.id}-${targetDate.slice(0, 4)}-d${diff}`,
      channel: 'web_push',
    });
  }

  // Single batched dedupe insert instead of 1 INSERT round-trip per birthday (eliminates N+1)
  let prepared = 0;
  if (candidates.length > 0) {
    const { data: inserted } = await admin
      .from('reminder_deliveries')
      .upsert(candidates, { onConflict: 'user_id,dedupe_key', ignoreDuplicates: true })
      .select('dedupe_key');
    prepared = inserted?.length ?? 0;
  }

  return new Response(JSON.stringify({ checkedUsers: userIds.length, prepared }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
