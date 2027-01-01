import { z } from 'zod';

/** Form validation schemas */
export const waterAmountSchema = z.number().finite().positive().max(20000);

export const moodFormSchema = z.object({
  mood: z.number().int().min(1).max(5),
  energy: z.number().int().min(1).max(5),
  tags: z.array(z.string().max(40)).max(20),
  note: z.string().max(1000),
});

export const sleepFormSchema = z.object({
  sleep_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  duration_min: z.number().int().min(1).max(24 * 60),
  quality: z.number().int().min(1).max(5),
  note: z.string().max(1000),
});

export const taskFormSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(300),
  priority: z.enum(['high', 'medium', 'low']),
  notes: z.string().max(10000).optional(),
});

export const transactionFormSchema = z.object({
  type: z.enum(['expense', 'savings', 'income']),
  amount_minor: z.number().int().positive().max(1_000_000_000_000),
  occurred_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().max(500),
});

/** Sync & backup import envelope validation */
export const syncedRowSchema = z
  .object({
    id: z.string().min(1),
    updated_at: z.string().min(1),
  })
  .passthrough();

const achievementRowSchema = z
  .object({
    key: z.string().min(1),
  })
  .passthrough();

export const backupEnvelopeSchema = z.record(z.string(), z.unknown());

/**
 * Filters a table's imported rows through Zod so malformed entries are skipped
 * cleanly instead of corrupting IndexedDB or blocking the Supabase outbox.
 */
export function validateBackupTableRows(
  tableName: string,
  rows: unknown,
): { valid: Array<Record<string, unknown>>; skipped: number } {
  if (!Array.isArray(rows)) return { valid: [], skipped: 0 };
  const schema = tableName === 'achievements' ? achievementRowSchema : syncedRowSchema;
  const valid: Array<Record<string, unknown>> = [];
  let skipped = 0;
  for (const item of rows) {
    const res = schema.safeParse(item);
    if (res.success) {
      valid.push(res.data as Record<string, unknown>);
    } else {
      skipped += 1;
    }
  }
  return { valid, skipped };
}
