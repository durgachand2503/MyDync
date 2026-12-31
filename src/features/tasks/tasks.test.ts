import { describe, expect, it } from 'vitest';
import { parseNaturalTask, parseTaskNotes, serializeTaskNotes } from './tasks';

describe('Natural-language task parsing & subtasks', () => {
  it('parses tomorrow, time, and priority from inline text', () => {
    const ref = new Date('2026-12-26T10:00:00.000Z');
    const parsed = parseNaturalTask('Submit report tomorrow 5pm !high', ref);
    expect(parsed.title).toBe('Submit report');
    expect(parsed.priority).toBe('high');
    expect(parsed.dueAt).toBeDefined();
    const due = new Date(parsed.dueAt!);
    expect(due.getDate()).toBe(27);
    expect(due.getHours()).toBe(17);
  });

  it('round-trips notes and subtasks cleanly', () => {
    const raw = serializeTaskNotes('Keep slides short', [
      { id: '1', text: 'Draft outline', done: true },
      { id: '2', text: 'Record demo', done: false },
    ]);
    const parsed = parseTaskNotes(raw);
    expect(parsed.text).toBe('Keep slides short');
    expect(parsed.subtasks).toHaveLength(2);
    expect(parsed.subtasks[0]).toMatchObject({ text: 'Draft outline', done: true });
    expect(parsed.subtasks[1]).toMatchObject({ text: 'Record demo', done: false });
  });
});
