import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { uuid } from '@/lib/utils';

export type BillFrequency = 'one_time' | 'weekly' | 'monthly' | 'yearly';

export const BILL_FREQUENCY_LABEL: Record<BillFrequency, string> = {
  one_time: 'One-time',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

export const BILL_FREQUENCY_SHORT: Record<Exclude<BillFrequency, 'one_time'>, string> = {
  weekly: '/wk',
  monthly: '/mo',
  yearly: '/yr',
};

export function monthlyEquivalentMinor(amountMinor: number, freq: BillFrequency): number {
  if (freq === 'weekly') return Math.round((amountMinor * 52) / 12);
  if (freq === 'yearly') return Math.round(amountMinor / 12);
  return amountMinor;
}

export function normalizeBillKey(label: string): string {
  return label.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function isBillCategoryName(name: string | undefined | null): boolean {
  if (!name) return false;
  return /\b(bill|bills|subscription|subscriptions|insurance|emi|rent|utility|utilities)\b/i.test(
    name,
  );
}

export interface IncomeEntry {
  id: string;
  source: string;
  amount_minor: number;
  occurred_on: string; // YYYY-MM-DD
  note: string;
  created_at: string;
}

interface FinanceExtrasState {
  incomes: IncomeEntry[];
  /** Stored per normalized bill label/note so recurring bills remember weekly/monthly/yearly */
  billFrequencies: Record<string, BillFrequency>;
  /** Optional transaction-level override keyed by transaction id */
  txBillFrequencies: Record<string, BillFrequency>;
  addIncome: (entry: Omit<IncomeEntry, 'id' | 'created_at'>) => void;
  deleteIncome: (id: string) => void;
  clearIncomes: () => void;
  setBillFrequency: (label: string, frequency: BillFrequency, txId?: string) => void;
  getBillFrequency: (label: string, txId?: string) => BillFrequency;
}

/**
 * Local-first Finance bill recurrence frequencies + legacy income migration buffer.
 * New income entries are persisted directly in Dexie `transactions` (`type: 'income'`)
 * and synced via the outbox to Supabase (see migration 20261231000003).
 */
export const useFinanceExtrasStore = create<FinanceExtrasState>()(
  persist(
    (set, get) => ({
      incomes: [],
      billFrequencies: {},
      txBillFrequencies: {},
      addIncome: (entry) =>
        set((s) => ({
          incomes: [
            {
              ...entry,
              id: uuid(),
              created_at: new Date().toISOString(),
            },
            ...s.incomes,
          ],
        })),
      deleteIncome: (id) =>
        set((s) => ({
          incomes: s.incomes.filter((i) => i.id !== id),
        })),
      clearIncomes: () => set({ incomes: [] }),
      setBillFrequency: (label, frequency, txId) =>
        set((s) => {
          const nextBill = { ...s.billFrequencies };
          const nextTx = { ...s.txBillFrequencies };
          const key = normalizeBillKey(label);
          if (key) nextBill[key] = frequency;
          if (txId) nextTx[txId] = frequency;
          return { billFrequencies: nextBill, txBillFrequencies: nextTx };
        }),
      getBillFrequency: (label, txId) => {
        const s = get();
        if (txId && s.txBillFrequencies[txId]) return s.txBillFrequencies[txId];
        const key = normalizeBillKey(label);
        if (key && s.billFrequencies[key]) return s.billFrequencies[key];
        return 'monthly';
      },
    }),
    {
      name: 'mydync-income-ledger',
    },
  ),
);
