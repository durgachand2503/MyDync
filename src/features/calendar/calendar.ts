import type { FocusSession, Habit, Task } from '@/types';

function escapeIcs(text: string): string {
  return (text || '')
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replaceAll('\r\n', '\\n')
    .replaceAll('\r', '')
    .replaceAll('\n', '\\n');
}

function unescapeIcs(text: string): string {
  return (text || '')
    .replaceAll('\\n', '\n')
    .replaceAll('\\N', '\n')
    .replaceAll('\\,', ',')
    .replaceAll('\\;', ';')
    .replaceAll('\\\\', '\\');
}

function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** Builds a zero-OAuth Google Calendar "Add event" URL for any task */
export function buildGoogleCalendarUrl(task: Task): string {
  const start = task.due_at ? new Date(task.due_at) : new Date();
  const durationMin = task.duration_min && task.duration_min > 0 ? task.duration_min : 30;
  const end = new Date(start.getTime() + durationMin * 60 * 1000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: task.title,
    dates: `${toIcsUtc(start)}/${toIcsUtc(end)}`,
    details: task.notes || 'Scheduled in MyDync',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Exports all tasks, focus blocks, and calendar-enabled habits as a single .ics bundle */
export function buildFullIcsExport(input: {
  tasks: Task[];
  focusSessions: FocusSession[];
  habits: Habit[];
}): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MyDync//Calendar Export//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:MyDync',
  ];

  const nowStamp = toIcsUtc(new Date());

  for (const task of input.tasks) {
    if (task.deleted_at || !task.due_at) continue;
    const start = new Date(task.due_at);
    const dur = task.duration_min && task.duration_min > 0 ? task.duration_min : 30;
    const end = new Date(start.getTime() + dur * 60 * 1000);
    lines.push(
      'BEGIN:VEVENT',
      `UID:task-${task.id}@lifetracker`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${toIcsUtc(start)}`,
      `DTEND:${toIcsUtc(end)}`,
      `SUMMARY:${escapeIcs((task.status === 'done' ? '[Done] ' : '') + task.title)}`,
      `DESCRIPTION:${escapeIcs(task.notes ?? '')}`,
      'END:VEVENT',
    );
  }

  for (const session of input.focusSessions) {
    if (session.deleted_at) continue;
    lines.push(
      'BEGIN:VEVENT',
      `UID:focus-${session.id}@lifetracker`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${toIcsUtc(new Date(session.started_at))}`,
      `DTEND:${toIcsUtc(new Date(session.ended_at))}`,
      `SUMMARY:${escapeIcs(`Focus (${session.mode})`)}`,
      `DESCRIPTION:${escapeIcs(session.note ?? '')}`,
      'END:VEVENT',
    );
  }

  const today = new Date();
  for (const habit of input.habits) {
    if (habit.deleted_at || habit.archived_at || !habit.calendar_reminder) continue;
    for (const timeStr of habit.reminder_times ?? []) {
      const [hh, mm] = String(timeStr).split(':').map(Number);
      if (!Number.isFinite(hh) || !Number.isFinite(mm)) continue;
      const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), hh, mm, 0);
      const end = new Date(start.getTime() + 15 * 60 * 1000);
      lines.push(
        'BEGIN:VEVENT',
        `UID:habit-${habit.id}-${hh}${mm}@lifetracker`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${toIcsUtc(start)}`,
        `DTEND:${toIcsUtc(end)}`,
        'RRULE:FREQ=DAILY',
        `SUMMARY:${escapeIcs(`Habit: ${habit.name}`)}`,
        `DESCRIPTION:${escapeIcs(habit.notes ?? '')}`,
        'END:VEVENT',
      );
    }
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export interface ImportedCalendarEvent {
  title: string;
  dueAt: string; // ISO string
  notes: string;
}

function parseIcsDate(raw: string): Date | null {
  const clean = raw.trim();
  // YYYYMMDDTHHMMSSZ or YYYYMMDDTHHMMSS
  const dtMatch = clean.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  if (dtMatch) {
    const [, y, mo, d, h, mi, s = '00', isUtc] = dtMatch;
    if (isUtc) {
      return new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s)));
    }
    return new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s));
  }
  // All-day YYYYMMDD
  const dateMatch = clean.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (dateMatch) {
    const [, y, mo, d] = dateMatch;
    return new Date(Number(y), Number(mo) - 1, Number(d), 9, 0, 0);
  }
  return null;
}

/** Lightweight client-side .ics parser to import Google/Apple/Outlook events into MyDync tasks */
export function parseIcsEvents(icsText: string): ImportedCalendarEvent[] {
  // Unfold RFC 5545 folded lines
  const unfolded = icsText.replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const events: ImportedCalendarEvent[] = [];
  let inEvent = false;
  let summary = '';
  let description = '';
  let dtStart: Date | null = null;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      summary = '';
      description = '';
      dtStart = null;
      continue;
    }
    if (line === 'END:VEVENT') {
      if (inEvent && summary.trim() && dtStart && !Number.isNaN(dtStart.getTime())) {
        events.push({
          title: unescapeIcs(summary.trim()),
          dueAt: dtStart.toISOString(),
          notes: unescapeIcs(description.trim()),
        });
      }
      inEvent = false;
      continue;
    }
    if (!inEvent) continue;

    if (line.startsWith('SUMMARY:')) {
      summary = line.slice('SUMMARY:'.length);
    } else if (line.startsWith('DESCRIPTION:')) {
      description = line.slice('DESCRIPTION:'.length);
    } else if (line.startsWith('DTSTART')) {
      const idx = line.indexOf(':');
      if (idx !== -1) dtStart = parseIcsDate(line.slice(idx + 1));
    }
  }

  return events;
}
