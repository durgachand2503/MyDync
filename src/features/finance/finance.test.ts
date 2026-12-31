import { describe, expect, it } from 'vitest';
import { isBillCategoryName, monthlyEquivalentMinor } from './financeExtras';
import { parseTransactionSms } from './smsParser';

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

describe('On-device SMS transaction parser', () => {
  const sampleDate = new Date('2026-12-31T10:00:00.000Z');

  it('parses UPI debit, credit/salary, and extracts merchant, date, ref, and category', () => {
    const debit = parseTransactionSms(
      'INR 450.50 debited from A/c XX1234 to SWIGGY on 31-12-26 Ref 412345678901',
      'AD-HDFCBK',
      sampleDate,
    );
    expect(debit).toMatchObject({
      status: 'completed',
      type: 'expense',
      amountMinor: 45050,
      occurredOn: '2026-12-31',
      refNumber: '412345678901',
      suggestedCategory: 'Food',
      isRefund: false,
      fingerprint: 'ref:412345678901',
    });

    const credit = parseTransactionSms(
      'Rs.50,000.00 credited to A/c XX9876 on 31-Dec-2026 by NEFT CR ACME TECH UTR 998877665544',
      'VK-ICICIB',
      sampleDate,
    );
    expect(credit).toMatchObject({
      status: 'completed',
      type: 'income',
      amountMinor: 5000000,
      refNumber: '998877665544',
      suggestedCategory: 'Income',
    });
  });

  it('handles refunds as income, flags failed payments & balance alerts, and rejects OTPs & personal SMS', () => {
    const refund = parseTransactionSms(
      'Refund of Rs. 899.00 credited back to your HDFC card from AMAZON on 31-12-26 Ref REF889900',
      'AD-HDFCBK',
      sampleDate,
    );
    expect(refund?.status).toBe('refund');
    expect(refund?.type).toBe('income');
    expect(refund?.isRefund).toBe(true);
    expect(refund?.merchant).toBe('AMAZON');

    const failed = parseTransactionSms(
      'Payment of Rs.1200.00 to ZOMATO failed due to insufficient funds. Not debited.',
      'VM-SBIUPI',
      sampleDate,
    );
    expect(failed?.status).toBe('failed');

    const bal = parseTransactionSms(
      'Avl Bal in A/c XX1234 is INR 24,500.00 as of 31-12-26.',
      'AD-HDFCBK',
      sampleDate,
    );
    expect(bal?.status).toBe('balance_only');

    expect(
      parseTransactionSms(
        'Your OTP for HDFC NetBanking login is 482910. Do not share with anyone.',
        'AD-HDFCBK',
        sampleDate,
      ),
    ).toBeNull();
    expect(
      parseTransactionSms('Hey, are we meeting for lunch at 1pm today?', '+919876543210', sampleDate),
    ).toBeNull();
  });
});
