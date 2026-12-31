import type { Task, TaskPriority } from '@/types';
import { addDays, addMonths, setHours, setMinutes, setSeconds, setMilliseconds } from 'date-fns';

export type TaskRecurrence = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';

export interface SubtaskItem {
  id: string;
  text: string;
  done: boolean;
}

const CHECKBOX_RE = /^\s*[-*]\s+\[([ xX])\]\s+(.*)$/;
const REPEAT_RE = /^\[repeat:(daily|weekdays|weekly|monthly)\]$/i;

/**
 * Extracts plain notes, optional recurrence tag ([repeat:...]), and Markdown
 * checklist subtasks (- [ ] / - [x]) from a task's existing `notes` text field
 * (zero DB migration required, syncs cleanly across devices).
 */
export function parseTaskNotes(raw: string): {
  text: string;
  subtasks: SubtaskItem[];
  recurrence: TaskRecurrence;
} {
  const lines = (raw || '').split('\n');
  const noteLines: string[] = [];
  const subtasks: SubtaskItem[] = [];
  let recurrence: TaskRecurrence = 'none';
  let idx = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    const repMatch = trimmed.match(REPEAT_RE);
    if (repMatch) {
      recurrence = repMatch[1].toLowerCase() as TaskRecurrence;
      continue;
    }
    const match = line.match(CHECKBOX_RE);
    if (match) {
      subtasks.push({
        id: `st-${idx++}`,
        done: match[1].toLowerCase() === 'x',
        text: match[2].trim(),
      });
    } else {
      noteLines.push(line);
    }
  }

  return {
    text: noteLines.join('\n').trim(),
    subtasks,
    recurrence,
  };
}

export function serializeTaskNotes(
  text: string,
  subtasks: SubtaskItem[],
  recurrence: TaskRecurrence = 'none',
): string {
  const parts: string[] = [];
  if (recurrence !== 'none') parts.push(`[repeat:${recurrence}]`);
  const cleanText = text.trim();
  if (cleanText) parts.push(cleanText);
  const cleanSubs = subtasks
    .filter((s) => s.text.trim().length > 0)
    .map((s) => `- [${s.done ? 'x' : ' '}] ${s.text.trim()}`);
  if (cleanSubs.length > 0) parts.push(...cleanSubs);
  return parts.join('\n');
}

export function getNextRecurrenceIso(
  baseIso: string | null,
  recurrence: TaskRecurrence,
): string | null {
  if (recurrence === 'none') return null;
  let d = baseIso ? new Date(baseIso) : new Date();
  if (Number.isNaN(d.getTime())) d = new Date();
  if (recurrence === 'daily') d = addDays(d, 1);
  else if (recurrence === 'weekly') d = addDays(d, 7);
  else if (recurrence === 'monthly') d = addMonths(d, 1);
  else if (recurrence === 'weekdays') {
    d = addDays(d, 1);
    while (d.getDay() === 0 || d.getDay() === 6) d = addDays(d, 1);
  }
  return d.toISOString();
}

export interface ParsedNaturalTask {
  title: string;
  priority?: TaskPriority;
  dueAt?: string;
}

/**
 * Lightweight natural-language task parser (e.g. "Pay rent tomorrow 5pm !high").
 */
export function parseNaturalTask(raw: string, now: Date = new Date()): ParsedNaturalTask {
  let working = raw.trim();
  let priority: TaskPriority | undefined;
  let targetDate: Date | null = null;
  let hour: number | null = null;
  let minute = 0;

  // Priority tags: !high, !medium, !med, !low
  const prioMatch = working.match(/(?:^|\s)!(high|medium|med|low)(?=\s|$)/i);
  if (prioMatch) {
    const p = prioMatch[1].toLowerCase();
    priority = p === 'med' ? 'medium' : (p as TaskPriority);
    working = working.replace(prioMatch[0], ' ');
  }

  // Date keywords: today, tomorrow
  const dateMatch = working.match(/(?:^|\s)(today|tomorrow|tmr)(?=\s|$)/i);
  if (dateMatch) {
    const kw = dateMatch[1].toLowerCase();
    targetDate = kw === 'today' ? new Date(now) : addDays(now, 1);
    working = working.replace(dateMatch[0], ' ');
  }

  // Time: 5pm, 5:30pm, 17:00, 9am
  const timeMatch = working.match(/(?:^|\s)(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)(?=\s|$)/i);
  if (timeMatch) {
    let h = Number(timeMatch[1]);
    const m = timeMatch[2] ? Number(timeMatch[2]) : 0;
    const ampm = timeMatch[3].toLowerCase();
    if (ampm === 'pm' && h < 12) h += 12;
    if (ampm === 'am' && h === 12) h = 0;
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      hour = h;
      minute = m;
      if (!targetDate) targetDate = new Date(now);
      working = working.replace(timeMatch[0], ' ');
    }
  } else {
    const time24 = working.match(/(?:^|\s)(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)(?=\s|$)/i);
    if (time24) {
      hour = Number(time24[1]);
      minute = Number(time24[2]);
      if (!targetDate) targetDate = new Date(now);
      working = working.replace(time24[0], ' ');
    }
  }

  let dueAt: string | undefined;
  if (targetDate) {
    let d = setMilliseconds(setSeconds(targetDate, 0), 0);
    d = setHours(d, hour ?? 18);
    d = setMinutes(d, minute);
    dueAt = d.toISOString();
  }

  return {
    title: working.replace(/\s+/g, ' ').trim() || raw.trim(),
    priority,
    dueAt,
  };
}

function escapeIcs(text: string): string {
  return (text || '')
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replaceAll('\r\n', '\\n')
    .replaceAll('\n', '\\n');
}

function toIcsUtc(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** Builds a single-task iCalendar (.ics) file string (Spec Section 4.2) */
export function buildTaskIcs(task: Task): string {
  const start = task.due_at ? new Date(task.due_at) : new Date();
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MyDync//Task Export//EN',
    'BEGIN:VEVENT',
    `UID:task-${task.id}@lifetracker`,
    `DTSTAMP:${toIcsUtc(new Date().toISOString())}`,
    `DTSTART:${toIcsUtc(start.toISOString())}`,
    `DTEND:${toIcsUtc(end.toISOString())}`,
    `SUMMARY:${escapeIcs(task.title)}`,
    `DESCRIPTION:${escapeIcs(task.notes ?? '')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
