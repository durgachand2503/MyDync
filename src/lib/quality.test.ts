import { describe, expect, it } from 'vitest';
import { scrubSensitiveData, scrubSensitiveText } from './telemetry';
import {
  moodFormSchema,
  sleepFormSchema,
  taskFormSchema,
  transactionFormSchema,
  validateBackupTableRows,
  waterAmountSchema,
} from './validation';

describe('Phase 5: Sentry PII scrubbing', () => {
  it('redacts emails, bearer tokens, JWTs, and money amounts from strings', () => {
    const raw =
      'User alice@example.com paid ₹1,250.50 via Bearer abc123def token eyJhbGciOiJIUzI1NiJ9.payload12345.sig67890';
    const scrubbed = scrubSensitiveText(raw);
    expect(scrubbed).not.toContain('alice@example.com');
    expect(scrubbed).not.toContain('1,250.50');
    expect(scrubbed).not.toContain('abc123def');
    expect(scrubbed).not.toContain('eyJhbGciOi');
    expect(scrubbed).toContain('[EMAIL_REDACTED]');
    expect(scrubbed).toContain('[AMOUNT_REDACTED]');
    expect(scrubbed).toContain('Bearer [REDACTED]');
    expect(scrubbed).toContain('[JWT_REDACTED]');
  });

  it('recursively strips diary, money, SMS, email, token, and pin keys from objects', () => {
    const obj = {
      route: '/diary',
      diary_entry: 'Private journal text',
      body_text: 'Secret thoughts',
      amount_minor: 500000,
      sms_body: 'Rs 500 debited from HDFC',
      userEmail: 'test@example.com',
      authorization: 'Bearer xyz',
      pinHash: 'abcd',
      nested: { merchant: 'Amazon', note: 'Gift', safeCount: 3 },
    };
    const out = scrubSensitiveData(obj) as Record<string, unknown>;
    expect(out.route).toBe('/diary');
    expect(out.diary_entry).toBe('[REDACTED]');
    expect(out.body_text).toBe('[REDACTED]');
    expect(out.amount_minor).toBe('[REDACTED]');
    expect(out.sms_body).toBe('[REDACTED]');
    expect(out.userEmail).toBe('[REDACTED]');
    expect(out.authorization).toBe('[REDACTED]');
    expect(out.pinHash).toBe('[REDACTED]');
    expect((out.nested as Record<string, unknown>).merchant).toBe('[REDACTED]');
    expect((out.nested as Record<string, unknown>).note).toBe('[REDACTED]');
    expect((out.nested as Record<string, unknown>).safeCount).toBe(3);
  });
});

describe('Phase 5: Zod validation schemas', () => {
  it('validates form inputs safely', () => {
    expect(waterAmountSchema.safeParse(250).success).toBe(true);
    expect(waterAmountSchema.safeParse(-50).success).toBe(false);
    expect(moodFormSchema.safeParse({ mood: 5, energy: 4, tags: ['calm'], note: 'Good' }).success).toBe(true);
    expect(moodFormSchema.safeParse({ mood: 9, energy: 4, tags: [], note: '' }).success).toBe(false);
    expect(sleepFormSchema.safeParse({ sleep_date: '2027-01-01', duration_min: 480, quality: 4, note: '' }).success).toBe(true);
    expect(taskFormSchema.safeParse({ title: '  ', priority: 'high' }).success).toBe(false);
    expect(transactionFormSchema.safeParse({ type: 'income', amount_minor: 50000, occurred_on: '2027-01-01', note: 'Salary' }).success).toBe(true);
    expect(transactionFormSchema.safeParse({ type: 'income', amount_minor: -1, occurred_on: '2027-01-01', note: '' }).success).toBe(false);
  });

  it('filters malformed backup rows and keeps valid records intact', () => {
    const res = validateBackupTableRows('transactions', [
      { id: 'tx-1', updated_at: '2027-01-01T00:00:00Z', type: 'income', amount_minor: 1000 },
      { bad: true },
      null,
      { id: '', updated_at: '2027-01-01T00:00:00Z' },
    ]);
    expect(res.valid).toHaveLength(1);
    expect(res.skipped).toBe(3);

    const ach = validateBackupTableRows('achievements', [
      { key: 'first_habit', category: 'habits' },
      { invalid: 123 },
    ]);
    expect(ach.valid).toHaveLength(1);
    expect(ach.skipped).toBe(1);
  });
});
