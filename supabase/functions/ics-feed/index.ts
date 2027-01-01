// Supabase Edge Function: ics-feed (Phase 1 — Private Calendar Feed, MVP)
// Serves tasks with due times, focus blocks, and habit reminders as iCalendar (.ics).
// Looks up the hashed token in calendar_feeds using the service role key.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

function escapeIcs(text: string): string {
  return (text || '')
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replaceAll('\r\n', '\\n')
    .replaceAll('\r', '')
    .replaceAll('\n', '\\n');
}

function toIcsDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method !== 'GET') {
    return new Response('Method not allowed', { status: 405 });
  }

  const url = new URL(req.url);
  const token = url.searchParams.get('token')?.trim();
  if (!token || !/^[a-f0-9]{48}$/i.test(token)) {
    return new Response('Invalid feed token', { status: 400 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const admin = createClient(supabaseUrl, serviceKey);

  const tokenHash = await sha256Hex(token);
  const { data: feed, error: feedErr } = await admin
    .from('calendar_feeds')
    .select('user_id, revoked_at, deleted_at')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (feedErr || !feed || feed.revoked_at || feed.deleted_at) {
    return new Response('Calendar feed not found or revoked', { status: 404 });
  }

  const userId = feed.user_id;
  const [tasksRes, focusRes, habitsRes] = await Promise.all([
    admin
      .from('tasks')
      .select('id, title, notes, due_at, status')
      .eq('user_id', userId)
      .is('deleted_at', null)
      .not('due_at', 'is', null),
    admin
      .from('focus_sessions')
      .select('id, started_at, ended_at, mode, note')
      .eq('user_id', userId)
      .is('deleted_at', null)
      .order('started_at', { ascending: false })
      .limit(200),
    admin
      .from('habits')
      .select('id, name, notes, reminder_times, calendar_reminder')
      .eq('user_id', userId)
      .is('deleted_at', null)
      .is('archived_at', null)
      .eq('calendar_reminder', true),
  ]);

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MyDync//Calendar Feed//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:MyDync',
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
  ];

  const nowStamp = toIcsDateTime(new Date().toISOString());

  for (const task of tasksRes.data ?? []) {
    if (!task.due_at) continue;
    const start = new Date(task.due_at);
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    lines.push(
      'BEGIN:VEVENT',
      `UID:task-${task.id}@lifetracker`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${toIcsDateTime(start.toISOString())}`,
      `DTEND:${toIcsDateTime(end.toISOString())}`,
      `SUMMARY:${escapeIcs((task.status === 'done' ? '[Done] ' : '') + task.title)}`,
      `DESCRIPTION:${escapeIcs(task.notes ?? '')}`,
      'END:VEVENT',
    );
  }

  for (const session of focusRes.data ?? []) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:focus-${session.id}@lifetracker`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${toIcsDateTime(session.started_at)}`,
      `DTEND:${toIcsDateTime(session.ended_at)}`,
      `SUMMARY:${escapeIcs(`Focus (${session.mode})`)}`,
      `DESCRIPTION:${escapeIcs(session.note ?? '')}`,
      'END:VEVENT',
    );
  }

  const today = new Date();
  for (const habit of habitsRes.data ?? []) {
    for (const timeStr of habit.reminder_times ?? []) {
      const [hh, mm] = String(timeStr).split(':').map(Number);
      if (!Number.isFinite(hh) || !Number.isFinite(mm)) continue;
      const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), hh, mm, 0));
      const end = new Date(start.getTime() + 15 * 60 * 1000);
      lines.push(
        'BEGIN:VEVENT',
        `UID:habit-${habit.id}-${hh}${mm}@lifetracker`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${toIcsDateTime(start.toISOString())}`,
        `DTEND:${toIcsDateTime(end.toISOString())}`,
        'RRULE:FREQ=DAILY',
        `SUMMARY:${escapeIcs(`Habit: ${habit.name}`)}`,
        `DESCRIPTION:${escapeIcs(habit.notes ?? '')}`,
        'END:VEVENT',
      );
    }
  }

  lines.push('END:VCALENDAR');

  return new Response(lines.join('\r\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Cache-Control': 'private, max-age=300, stale-while-revalidate=300',
    },
  });
});
