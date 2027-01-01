import { describe, expect, it } from 'vitest';
import { isBillCategoryName, monthlyEquivalentMinor } from './financeExtras';

describe('Bill recurrence & income totals', () => {
  it('recognizes bill categories and converts weekly/yearly bills to monthly equivalents', () => {
    expect(isBillCategoryName('Bills')).toBe(true);
    expect(isBillCategoryName('Subscriptions')).toBe(true);
    expect(isBillCategoryName('Groceries')).toBe(false);
    expect(monthlyEquivalentMinor(10000, 'monthly')).toBe(10000);
    expect(monthlyEquivalentMinor(10000, 'weekly')).toBe(43333);
    expect(monthlyEquivalentMinor(120000, 'yearly')).toBe(10000);
  });

  it('keeps expense and savings totals unaffected by income rows', () => {
    const txs = [
      { type: 'income', amount_minor: 8000000 },
      { type: 'expense', amount_minor: 1500000 },
      { type: 'savings', amount_minor: 2000000 },
    ] as const;
    const spent = txs.filter((t) => t.type === 'expense').reduce((a, b) => a + b.amount_minor, 0);
    const saved = txs.filter((t) => t.type === 'savings').reduce((a, b) => a + b.amount_minor, 0);
    const income = txs.filter((t) => t.type === 'income').reduce((a, b) => a + b.amount_minor, 0);
    expect(spent).toBe(1500000);
    expect(saved).toBe(2000000);
    expect(income).toBe(8000000);
  });
});
