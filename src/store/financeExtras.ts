import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { uuid } from '@/lib/utils';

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
  addIncome: (entry: Omit<IncomeEntry, 'id' | 'created_at'>) => void;
  deleteIncome: (id: string) => void;
  clearIncomes: () => void;
}

/**
 * Local-first Income ledger for true Income vs. Expense vs. Savings cash flow.
 * Stored separately so existing Supabase `transactions` CHECK constraints
 * (`expense` | `savings`) remain 100% compatible without breaking sync.
 */
export const useFinanceExtrasStore = create<FinanceExtrasState>()(
  persist(
    (set) => ({
      incomes: [],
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
    }),
    {
      name: 'mydync-income-ledger',
    },
  ),
);
