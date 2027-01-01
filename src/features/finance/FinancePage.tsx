import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  PiggyBank,
  Plus,
  Repeat,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { GlassTooltip } from '@/components/ui/charts/GlassTooltip';
import { useAuth } from '@/app/providers/AuthContext';
import { useUserData } from '@/app/useUserData';
import { db } from '@/db';
import {
  addSavingsGoal,
  addTransaction,
  putAndQueue,
  restoreSoftDeleted,
  softDeleteAndQueue,
  upsertBudget,
  upsertBudgetItem,
} from '@/db/actions';
import { useUIStore } from '@/app/store';
import {
  BILL_FREQUENCY_LABEL,
  BILL_FREQUENCY_SHORT,
  isBillCategoryName,
  monthlyEquivalentMinor,
  normalizeBillKey,
  useFinanceExtrasStore,
  type BillFrequency,
} from '@/features/finance';
import { checkBudgetAlert, expenseVsSavingsRatio } from '@/lib/analytics';
import { currentMonthStr, diffDays, todayLocal } from '@/lib/dates';
import { downloadTextFile, formatMoney, parseMajorToMinor } from '@/lib/utils';
import type { SavingsGoal, Transaction, TransactionType } from '@/types';
import { useSubmitGuard } from '@/hooks/useSubmitGuard';
import { Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { SmsTransactionsCard } from '@/features/finance';
import { useSmsTransactionsStore } from '@/features/finance';

function shiftMonthStr(monthStr: string, delta: number): string {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, (m ?? 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthStr: string): string {
  const [y, m] = monthStr.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

function daysRemainingInMonth(monthStr: string, todayStr: string): number {
  const [y, m] = monthStr.split('-').map(Number);
  const lastDay = new Date(y, m ?? 1, 0).getDate();
  const todayDay = Number(todayStr.slice(8, 10));
  return Math.max(1, lastDay - todayDay + 1);
}

export function FinancePage() {
  const { userId } = useAuth();
  const { profile, categories, transactions, budgets, budgetItems, savingsGoals } = useUserData();
  const { pushToast } = useUIStore();
  const {
    incomes: legacyIncomes,
    billFrequencies,
    txBillFrequencies,
    clearIncomes,
    setBillFrequency,
  } = useFinanceExtrasStore();

  // One-time non-destructive migration: move any localStorage-only income entries
  // into Dexie `transactions` (type: 'income') using their stable client UUID so
  // they persist across reloads, devices, backups, and guest->account sign-in.
  useEffect(() => {
    if (!userId || legacyIncomes.length === 0) return;
    let cancelled = false;
    void (async () => {
      try {
        // Keep an untouched safety backup in localStorage
        const existingBackup = localStorage.getItem('mydync-income-ledger-backup');
        if (!existingBackup) {
          localStorage.setItem('mydync-income-ledger-backup', JSON.stringify(legacyIncomes));
        }
        for (const inc of legacyIncomes) {
          const exists = await db.transactions.get(inc.id);
          if (exists) continue;
          const label = inc.note?.trim()
            ? `${inc.source} — ${inc.note.trim()}`
            : inc.source;
          await putAndQueue('transactions', {
            id: inc.id,
            user_id: userId,
            type: 'income',
            amount_minor: inc.amount_minor,
            category_id: null,
            goal_id: null,
            occurred_on: inc.occurred_on,
            note: label,
            recurring_rule_id: null,
            created_at: inc.created_at || new Date().toISOString(),
            updated_at: new Date().toISOString(),
            deleted_at: null,
          });
        }
        if (!cancelled) clearIncomes();
      } catch {
        // Leave legacy entries intact so nothing is ever lost
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, legacyIncomes, clearIncomes]);

  const [incomeOpen, setIncomeOpen] = useState(false);
  const [incSource, setIncSource] = useState('');
  const [incAmount, setIncAmount] = useState('');
  const [incDate, setIncDate] = useState(todayLocal());
  const [incNote, setIncNote] = useState('');

  const currency = profile?.currency ?? 'INR';
  const today = todayLocal();
  const thisMonth = currentMonthStr();
  const [selectedMonth, setSelectedMonth] = useState(thisMonth);

  // Modals
  const [txOpen, setTxOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);

  // Filters & sorting
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all');
  const [filterCategoryId, setFilterCategoryId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Transaction form state
  const [amount, setAmount] = useState('');
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [catId, setCatId] = useState('');
  const [goalId, setGoalId] = useState('');
  const [occurredOn, setOccurredOn] = useState(today);
  const [note, setNote] = useState('');
  const [billFreq, setBillFreq] = useState<BillFrequency>('monthly');
  const [editingSuggestionId, setEditingSuggestionId] = useState<string | null>(null);
  const markSmsAdded = useSmsTransactionsStore((s) => s.markAdded);

  // Goal / budget form state
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('');
  const [budgetInput, setBudgetInput] = useState('');
  const [catLimitsInput, setCatLimitsInput] = useState<Record<string, string>>({});

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.kind === 'expense'),
    [categories],
  );

  const summary = useMemo(() => {
    const monthTxs = transactions.filter((t) => t.occurred_on.startsWith(selectedMonth));
    const spent = monthTxs
      .filter((t) => t.type === 'expense')
      .reduce((a, b) => a + b.amount_minor, 0);
    const saved = monthTxs
      .filter((t) => t.type === 'savings')
      .reduce((a, b) => a + b.amount_minor, 0);
    const currentBudget = budgets.find((b) => b.month === selectedMonth);
    const budgetMinor = currentBudget?.total_minor ?? 0;
    const alert = checkBudgetAlert(spent, budgetMinor);
    const ratioPct = Math.round(expenseVsSavingsRatio(spent, saved) * 100);
    const usedPct = budgetMinor > 0 ? Math.min(100, Math.round((spent / budgetMinor) * 100)) : 0;
    const remainingMinor = Math.max(0, budgetMinor - spent);
    const daysLeft = selectedMonth === thisMonth ? daysRemainingInMonth(selectedMonth, today) : 0;
    const safePerDayMinor =
      selectedMonth === thisMonth && budgetMinor > 0 && remainingMinor > 0
        ? Math.floor(remainingMinor / daysLeft)
        : 0;

    // Category spend breakdown
    const byCat = new Map<string, number>();
    for (const tx of monthTxs.filter((t) => t.type === 'expense')) {
      const k = tx.category_id ?? 'other';
      byCat.set(k, (byCat.get(k) ?? 0) + tx.amount_minor);
    }
    const donut = Array.from(byCat.entries())
      .map(([id, minor]) => {
        const cat = categories.find((c) => c.id === id);
        return {
          id,
          name: cat?.name ?? 'Other',
          minor,
          value: currency === 'JPY' ? minor : minor / 100,
          pct: spent > 0 ? Math.round((minor / spent) * 100) : 0,
          color: cat?.color ?? '#F2A33A',
        };
      })
      .sort((a, b) => b.minor - a.minor);

    // Per-category budget progress
    const categoryBudgets = currentBudget
      ? budgetItems
          .filter((bi) => bi.budget_id === currentBudget.id && bi.limit_minor > 0)
          .map((bi) => {
            const cat = categories.find((c) => c.id === bi.category_id);
            const catSpent = byCat.get(bi.category_id) ?? 0;
            return {
              id: bi.id,
              name: cat?.name ?? 'Category',
              color: cat?.color ?? '#F2A33A',
              spent: catSpent,
              limit: bi.limit_minor,
              alert: checkBudgetAlert(catSpent, bi.limit_minor),
            };
          })
      : [];

    // Daily spending bars
    const byDay = new Map<string, number>();
    for (const tx of monthTxs.filter((t) => t.type === 'expense')) {
      byDay.set(tx.occurred_on, (byDay.get(tx.occurred_on) ?? 0) + tx.amount_minor);
    }
    const dailyBars = Array.from(byDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([d, minor]) => ({
        day: d.slice(8),
        amount: currency === 'JPY' ? minor : minor / 100,
      }));

    return {
      monthTxs,
      spent,
      saved,
      currentBudget,
      budgetMinor,
      usedPct,
      remainingMinor,
      daysLeft,
      safePerDayMinor,
      alert,
      ratioPct,
      donut,
      categoryBudgets,
      dailyBars,
    };
  }, [transactions, budgets, budgetItems, categories, selectedMonth, thisMonth, today, currency]);

  const recurringBills = useMemo(() => {
    const recurringKw = /\b(rent|netflix|spotify|youtube|prime|icloud|apple|google one|subscription|sub|sip|emi|wifi|broadband|internet|bill|recharge|gym|electricity|insurance)\b/i;
    const byKey = new Map<
      string,
      { label: string; months: Set<string>; latestMinor: number; latestDate: string; categoryId: string | null; keywordMatch: boolean }
    >();

    for (const tx of transactions) {
      if (tx.type !== 'expense') continue;
      const trimmed = tx.note.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase().replace(/\s+/g, ' ');
      const m = tx.occurred_on.slice(0, 7);
      const existing = byKey.get(key);
      const kw = recurringKw.test(trimmed);
      if (!existing) {
        byKey.set(key, {
          label: trimmed,
          months: new Set([m]),
          latestMinor: tx.amount_minor,
          latestDate: tx.occurred_on,
          categoryId: tx.category_id,
          keywordMatch: kw,
        });
      } else {
        existing.months.add(m);
        if (kw) existing.keywordMatch = true;
        if (tx.occurred_on >= existing.latestDate) {
          existing.latestDate = tx.occurred_on;
          existing.latestMinor = tx.amount_minor;
        }
      }
    }

    const items = Array.from(byKey.values())
      .filter((r) => {
        const key = normalizeBillKey(r.label);
        const explicitFreq = billFrequencies[key];
        if (explicitFreq === 'one_time') return false;
        const cat = categories.find((c) => c.id === r.categoryId);
        return (
          explicitFreq === 'weekly' ||
          explicitFreq === 'monthly' ||
          explicitFreq === 'yearly' ||
          r.months.size >= 2 ||
          r.keywordMatch ||
          isBillCategoryName(cat?.name)
        );
      })
      .sort((a, b) => b.latestMinor - a.latestMinor)
      .slice(0, 12)
      .map((r) => {
        const key = normalizeBillKey(r.label);
        const stored = billFrequencies[key];
        const frequency: Exclude<BillFrequency, 'one_time'> =
          stored === 'weekly' || stored === 'monthly' || stored === 'yearly' ? stored : 'monthly';
        return {
          ...r,
          monthCount: r.months.size,
          categoryName: categories.find((c) => c.id === r.categoryId)?.name ?? 'Expense',
          frequency,
          monthlyEqMinor: monthlyEquivalentMinor(r.latestMinor, frequency),
        };
      });

    const totalMinor = items.reduce((acc, i) => acc + i.monthlyEqMinor, 0);
    return { items, totalMinor };
  }, [transactions, categories, billFrequencies]);

  const cashFlow = useMemo(() => {
    const monthIncomes = transactions
      .filter((t) => t.type === 'income' && t.occurred_on.startsWith(selectedMonth))
      .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on));
    const totalIncomeMinor = monthIncomes.reduce((a, b) => a + b.amount_minor, 0);
    const netMinor = totalIncomeMinor - summary.spent;
    const trueSavingsRatePct =
      totalIncomeMinor > 0 ? Math.round((netMinor / totalIncomeMinor) * 100) : null;
    const unitDiv = currency === 'JPY' ? 1 : 100;
    const bars = [
      { label: 'Income', value: totalIncomeMinor / unitDiv, fill: '#10B981' },
      { label: 'Expenses', value: summary.spent / unitDiv, fill: '#F59E0B' },
      { label: 'Saved', value: summary.saved / unitDiv, fill: '#6366F1' },
    ];
    return { monthIncomes, totalIncomeMinor, netMinor, trueSavingsRatePct, bars };
  }, [transactions, selectedMonth, summary.spent, summary.saved, currency]);

  const incomeGuard = useSubmitGuard();
  const txGuard = useSubmitGuard();
  const goalGuard = useSubmitGuard();
  const budgetGuard = useSubmitGuard();

  const handleAddIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    const minor = parseMajorToMinor(incAmount, currency);
    if (!incSource.trim() || minor <= 0) return;
    await incomeGuard.run(async () => {
      const combinedNote = incNote.trim()
        ? `${incSource.trim()} — ${incNote.trim()}`
        : incSource.trim();
      await addTransaction(userId, {
        type: 'income',
        amount_minor: minor,
        category_id: null,
        goal_id: null,
        occurred_on: incDate || today,
        note: combinedNote,
        recurring_rule_id: null,
      });
      setIncSource('');
      setIncAmount('');
      setIncNote('');
      setIncomeOpen(false);
      pushToast({ title: 'Income logged & queued for sync', variant: 'success' });
    });
  };

  const visibleTxs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = summary.monthTxs.filter((t) => {
      if (filterType !== 'all' && t.type !== filterType) return false;
      if (filterCategoryId && t.category_id !== filterCategoryId) return false;
      if (q) {
        const catName = categories.find((c) => c.id === t.category_id)?.name ?? '';
        const match =
          t.note.toLowerCase().includes(q) ||
          catName.toLowerCase().includes(q) ||
          t.occurred_on.includes(q);
        if (!match) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      const cmp =
        sortBy === 'date'
          ? a.occurred_on.localeCompare(b.occurred_on) || a.created_at.localeCompare(b.created_at)
          : a.amount_minor - b.amount_minor;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [summary.monthTxs, filterType, filterCategoryId, searchQuery, categories, sortBy, sortDir]);

  const toggleSort = (col: 'date' | 'amount') => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  const openTxModal = (preset?: { type?: TransactionType; goalId?: string }) => {
    const nextType = preset?.type ?? 'expense';
    setEditingTx(null);
    setAmount('');
    setTxType(nextType);
    const first = categories.find((c) => c.kind === nextType);
    setCatId(first?.id ?? '');
    setGoalId(preset?.goalId ?? '');
    setOccurredOn(selectedMonth === thisMonth ? today : `${selectedMonth}-01`);
    setNote('');
    setBillFreq('monthly');
    setTxOpen(true);
  };

  const openEditTxModal = (tx: Transaction) => {
    setEditingTx(tx);
    setAmount(currency === 'JPY' ? String(tx.amount_minor) : String(tx.amount_minor / 100));
    setTxType(tx.type);
    setCatId(tx.category_id ?? '');
    setGoalId(tx.goal_id ?? '');
    setOccurredOn(tx.occurred_on);
    setNote(tx.note);
    const savedTxFreq = txBillFrequencies[tx.id];
    const savedLabelFreq = billFrequencies[normalizeBillKey(tx.note)];
    setBillFreq(savedTxFreq ?? savedLabelFreq ?? 'monthly');
    setTxOpen(true);
  };

  const openGoalModal = (goal?: SavingsGoal) => {
    if (goal) {
      setEditingGoal(goal);
      setGoalName(goal.name);
      setGoalTarget(currency === 'JPY' ? String(goal.target_minor) : String(goal.target_minor / 100));
      setGoalDeadline(goal.deadline ?? '');
    } else {
      setEditingGoal(null);
      setGoalName('');
      setGoalTarget('');
      setGoalDeadline('');
    }
    setGoalOpen(true);
  };

  const openBudgetModal = () => {
    const current = summary.currentBudget;
    setBudgetInput(
      current && current.total_minor > 0
        ? String(currency === 'JPY' ? current.total_minor : current.total_minor / 100)
        : '',
    );
    const map: Record<string, string> = {};
    if (current) {
      for (const bi of budgetItems.filter((item) => item.budget_id === current.id)) {
        if (bi.limit_minor > 0) {
          map[bi.category_id] = String(currency === 'JPY' ? bi.limit_minor : bi.limit_minor / 100);
        }
      }
    }
    setCatLimitsInput(map);
    setBudgetOpen(true);
  };

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    const minor = parseMajorToMinor(amount, currency);
    if (minor <= 0) return;

    await txGuard.run(async () => {
      const selectedCatName = categories.find((c) => c.id === catId)?.name;
      const isBill = txType === 'expense' && isBillCategoryName(selectedCatName);

      if (editingTx) {
        await putAndQueue('transactions', {
          ...editingTx,
          type: txType,
          amount_minor: minor,
          category_id: txType === 'income' ? null : catId || null,
          goal_id: txType === 'savings' && goalId ? goalId : null,
          occurred_on: occurredOn,
          note: note.trim(),
        });
        if (isBill && note.trim()) {
          setBillFrequency(note.trim(), billFreq, editingTx.id);
        }
        pushToast({
          title: txType === 'income' ? 'Income updated' : 'Transaction updated',
          variant: 'success',
        });
      } else {
        const created = await addTransaction(userId, {
          type: txType,
          amount_minor: minor,
          category_id: txType === 'income' ? null : catId || null,
          goal_id: txType === 'savings' && goalId ? goalId : null,
          occurred_on: occurredOn,
          note: note.trim(),
          recurring_rule_id: null,
        });
        if (isBill && note.trim()) {
          setBillFrequency(note.trim(), billFreq, created.id);
        }
        if (editingSuggestionId) {
          markSmsAdded(editingSuggestionId);
          setEditingSuggestionId(null);
        }
        pushToast({
          title:
            txType === 'income'
              ? 'Income logged & queued for sync'
              : txType === 'savings'
                ? 'Deposit saved'
                : 'Expense logged',
          variant: 'success',
        });
      }

      setEditingTx(null);
      setTxOpen(false);
    });
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !goalName.trim()) return;
    const minor = parseMajorToMinor(goalTarget, currency);
    if (minor <= 0) return;
    await goalGuard.run(async () => {
      if (editingGoal) {
        await putAndQueue('savings_goals', {
          ...editingGoal,
          name: goalName.trim(),
          target_minor: minor,
          deadline: goalDeadline || null,
        });
        pushToast({ title: 'Savings goal updated', variant: 'success' });
      } else {
        await addSavingsGoal(userId, {
          name: goalName.trim(),
          target_minor: minor,
          deadline: goalDeadline || null,
        });
        pushToast({ title: 'Savings goal added', variant: 'success' });
      }
      setEditingGoal(null);
      setGoalOpen(false);
    });
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    await budgetGuard.run(async () => {
      const minor = budgetInput.trim() ? parseMajorToMinor(budgetInput, currency) : 0;
      const savedBudget = await upsertBudget(userId, selectedMonth, minor);
      for (const cat of expenseCategories) {
        const raw = catLimitsInput[cat.id]?.trim() ?? '';
        const limitMinor = raw ? parseMajorToMinor(raw, currency) : 0;
        const existing = budgetItems.find(
          (bi) => bi.budget_id === savedBudget.id && bi.category_id === cat.id,
        );
        if (limitMinor > 0 || existing) {
          await upsertBudgetItem(userId, savedBudget.id, cat.id, limitMinor);
        }
      }
      setBudgetOpen(false);
      pushToast({ title: 'Monthly budget updated', variant: 'success' });
    });
  };

  const exportCsv = () => {
    const header = 'date,type,category,amount,amount_minor,note';
    const rows = transactions
      .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on))
      .map((t) => {
        const cat = categories.find((c) => c.id === t.category_id)?.name ?? '';
        const major = currency === 'JPY' ? t.amount_minor : (t.amount_minor / 100).toFixed(2);
        return `${t.occurred_on},${t.type},"${cat}",${major},${t.amount_minor},"${t.note.replaceAll('"', '""')}"`;
      });
    downloadTextFile(`mydync-finance-${selectedMonth}.csv`, [header, ...rows].join('\n'), 'text/csv');
  };

  const SortIcon = ({ col }: { col: 'date' | 'amount' }) => {
    if (sortBy !== col) return null;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 inline ml-0.5" />
    ) : (
      <ArrowDown className="h-3 w-3 inline ml-0.5" />
    );
  };

  return (
    <div className="space-y-5">
      {/* Header + Month Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-[1.75rem] font-bold tracking-tight">Finance</h1>
          <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-1 py-0.5">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setSelectedMonth((m) => shiftMonthStr(m, -1))}
              className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-2 text-xs font-semibold tabular-nums min-w-[116px] text-center">
              {formatMonthLabel(selectedMonth)}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setSelectedMonth((m) => shiftMonthStr(m, 1))}
              className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-4 w-4" /> CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={openBudgetModal}>
            Set budget
          </Button>
          <Button onClick={() => openTxModal()} className="bg-[image:var(--grad-finance)] shadow-[0_6px_20px_-6px_rgba(245,158,11,0.55)]">
            <Plus className="h-4 w-4" /> Log entry
          </Button>
        </div>
      </div>

      {/* Budget Alert Banner */}
      {summary.alert !== 'ok' && summary.budgetMinor > 0 && (
        <div
          className={`flex items-center gap-2.5 rounded-[16px] border px-4 py-3 text-sm ${
            summary.alert === 'exceeded'
              ? 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
              : 'border-[var(--accent-finance)] bg-[color-mix(in_srgb,var(--accent-finance)_12%,transparent)] text-[var(--accent-finance)]'
          }`}
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            {summary.alert === 'exceeded'
              ? 'You have reached or exceeded your monthly budget.'
              : 'Heads up: you have used over 80% of your monthly budget.'}
          </span>
        </div>
      )}

      {/* Top stats + Overall budget hero bar */}
      <Card className="p-5 space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-[18px] bg-[var(--surface-alt)]/65 border border-[var(--border)] p-4 space-y-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-amber-500/15 text-amber-400">
              <Wallet className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">Spent</p>
              <p className="font-display text-xl sm:text-2xl font-bold tabular-nums mt-0.5">{formatMoney(summary.spent, currency)}</p>
            </div>
          </div>
          <div className="rounded-[18px] bg-[var(--surface-alt)]/65 border border-[var(--border)] p-4 space-y-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-emerald-500/15 text-emerald-400">
              <PiggyBank className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">Saved</p>
              <p className="font-display text-xl sm:text-2xl font-bold tabular-nums mt-0.5 text-[var(--accent-habits)]">
                {formatMoney(summary.saved, currency)}
              </p>
            </div>
          </div>
          <div className="rounded-[18px] bg-[var(--surface-alt)]/65 border border-[var(--border)] p-4 space-y-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-sky-500/15 text-sky-400">
              <ArrowDown className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">Remaining</p>
              <p className="font-display text-xl sm:text-2xl font-bold tabular-nums mt-0.5">
                {summary.budgetMinor > 0 ? formatMoney(summary.remainingMinor, currency) : '—'}
              </p>
            </div>
          </div>
          <div className="rounded-[18px] bg-[var(--surface-alt)]/65 border border-[var(--border)] p-4 space-y-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-violet-500/15 text-violet-400">
              <ArrowUp className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-[var(--text-muted)]">Savings ratio</p>
              <p className="font-display text-xl sm:text-2xl font-bold tabular-nums mt-0.5">{summary.ratioPct}%</p>
            </div>
          </div>
        </div>

        {summary.budgetMinor > 0 ? (
          <div className="space-y-1.5 pt-3 border-t border-[var(--border)]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[var(--text-muted)] tabular-nums">
                Monthly budget: <strong className="text-[var(--text)]">{summary.usedPct}%</strong> of{' '}
                {formatMoney(summary.budgetMinor, currency)}
              </span>
              {summary.safePerDayMinor > 0 && (
                <span className="text-[var(--text-muted)] tabular-nums">
                  Safe to spend:{' '}
                  <strong className="text-[var(--text)]">
                    {formatMoney(summary.safePerDayMinor, currency)}/day
                  </strong>{' '}
                  ({summary.daysLeft}d left)
                </span>
              )}
            </div>
            <div className="h-2.5 rounded-full bg-[var(--surface-alt)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${summary.usedPct}%`,
                  backgroundColor:
                    summary.alert === 'exceeded'
                      ? 'var(--danger)'
                      : summary.alert === 'warning'
                        ? 'var(--accent-finance)'
                        : 'var(--accent-habits)',
                }}
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--border)] text-xs text-[var(--text-muted)]">
            <span>No monthly budget set for {formatMonthLabel(selectedMonth)}.</span>
            <Button size="sm" variant="ghost" onClick={openBudgetModal}>
              Set budget
            </Button>
          </div>
        )}
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold">Spending by category</h2>
          {summary.donut.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-[var(--text-muted)]">No expenses logged for this month.</p>
              <Button size="sm" variant="secondary" onClick={() => openTxModal({ type: 'expense' })}>
                <Plus className="h-3.5 w-3.5" /> Log expense
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr] items-center gap-4">
              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.donut}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={56}
                      outerRadius={82}
                      paddingAngle={4}
                      cornerRadius={6}
                      stroke="none"
                    >
                      {summary.donut.map((entry) => (
                        <Cell key={entry.id} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={
                        <GlassTooltip
                          valueFormatter={(v) => `${currency === 'INR' ? '₹' : `${currency} `}${Number(v).toLocaleString()}`}
                        />
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2 text-sm">
                {summary.donut.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate font-medium">{item.name}</span>
                    </span>
                    <span className="tabular-nums text-xs text-[var(--text-muted)] shrink-0">
                      <strong className="text-[var(--text)]">{formatMoney(item.minor, currency)}</strong> · {item.pct}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold">Daily spend</h2>
          {summary.dailyBars.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-[var(--text-muted)]">Log expenses to see daily spending bars.</p>
            </div>
          ) : (
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.dailyBars}>
                  <defs>
                    <linearGradient id="finBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F59E0B" />
                      <stop offset="100%" stopColor="#F97316" stopOpacity={0.68} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={11} axisLine={false} tickLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} axisLine={false} tickLine={false} width={44} />
                  <Tooltip
                    cursor={{ fill: 'var(--surface-alt)', opacity: 0.45 }}
                    content={
                      <GlassTooltip
                        valueFormatter={(v) => `${currency === 'INR' ? '₹' : `${currency} `}${Number(v).toLocaleString()}`}
                      />
                    }
                  />
                  <Bar dataKey="amount" name="Spent" fill="url(#finBarGrad)" radius={[10, 10, 4, 4]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Per-category budget progress */}
      {summary.categoryBudgets.length > 0 && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Category budgets</h2>
            <Button size="sm" variant="ghost" onClick={openBudgetModal}>
              Edit limits
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {summary.categoryBudgets.map((cb) => {
              const pct = Math.min(100, Math.round((cb.spent / cb.limit) * 100));
              const barColor =
                cb.alert === 'exceeded'
                  ? 'var(--danger)'
                  : cb.alert === 'warning'
                    ? 'var(--accent-finance)'
                    : cb.color;
              return (
                <div key={cb.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cb.color }} />
                      {cb.name}
                    </span>
                    <span className="tabular-nums text-xs text-[var(--text-muted)]">
                      {formatMoney(cb.spent, currency)} / {formatMoney(cb.limit, currency)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* On-Device SMS Transaction Detection (Android + iPhone Paste/Shortcuts) */}
      <SmsTransactionsCard
        userId={userId}
        currency={currency}
        categories={categories}
        onEditSuggestion={(preset) => {
          setEditingTx(null);
          setEditingSuggestionId(preset.suggestionId);
          setTxType(preset.type);
          setAmount(currency === 'JPY' ? String(preset.amountMinor) : String(preset.amountMinor / 100));
          setCatId(preset.categoryId);
          setGoalId('');
          setOccurredOn(preset.occurredOn);
          setNote(preset.note);
          setBillFreq('monthly');
          setTxOpen(true);
        }}
      />

      {/* Income & Monthly Cash Flow (synced via Dexie + Supabase transactions) */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Income & Cash Flow</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Saved safely to your offline database and synced across your devices.
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setIncDate(selectedMonth === thisMonth ? today : `${selectedMonth}-01`);
              setIncomeOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" /> Log income
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 items-center">
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3">
                <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">Income</p>
                <p className="font-display text-sm sm:text-lg font-bold font-num text-[var(--accent-habits)] mt-0.5 tabular-nums whitespace-nowrap">
                  {formatMoney(cashFlow.totalIncomeMinor, currency)}
                </p>
              </div>
              <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 p-3">
                <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">Net flow</p>
                <p
                  className="font-display text-sm sm:text-lg font-bold font-num mt-0.5 tabular-nums whitespace-nowrap"
                  style={{
                    color: cashFlow.netMinor < 0 ? 'var(--danger)' : 'var(--text)',
                  }}
                >
                  {formatMoney(cashFlow.netMinor, currency)}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/45 px-3 py-2.5 sm:p-3 flex items-center justify-between sm:block">
                <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">Net rate</p>
                <p className="font-display text-sm sm:text-lg font-bold font-num sm:mt-0.5 tabular-nums">
                  {cashFlow.trueSavingsRatePct !== null ? `${cashFlow.trueSavingsRatePct}%` : '—'}
                </p>
              </div>
            </div>

            {cashFlow.monthIncomes.length > 0 && (
              <ul className="space-y-1.5 max-h-[150px] overflow-y-auto">
                {cashFlow.monthIncomes.map((inc) => (
                  <li
                    key={inc.id}
                    className="flex items-center justify-between gap-2 rounded-[12px] border border-[var(--border)] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold">{inc.note || 'Income'}</span>
                      <span className="text-[var(--text-muted)] ml-2 font-num">{inc.occurred_on}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="font-bold font-num text-[var(--accent-habits)] mr-1">
                        +{formatMoney(inc.amount_minor, currency)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Edit income ${inc.note || 'entry'}`}
                        onClick={() => openEditTxModal(inc)}
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete income ${inc.note || 'entry'}`}
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: 'Delete income entry?',
                            description: `Remove "${inc.note || 'Income'}" (${formatMoney(inc.amount_minor, currency)})?`,
                            confirmLabel: 'Delete',
                            variant: 'danger',
                          });
                          if (ok) {
                            await softDeleteAndQueue('transactions', inc.id);
                            pushToast({
                              title: 'Income entry deleted',
                              undoLabel: 'Undo',
                              onUndo: () => void restoreSoftDeleted('transactions', inc.id),
                            });
                          }
                        }}
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="h-[150px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cashFlow.bars}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={10} axisLine={false} tickLine={false} width={44} />
                <Tooltip
                  cursor={{ fill: 'var(--surface-alt)', opacity: 0.45 }}
                  content={
                    <GlassTooltip
                      valueFormatter={(v) => `${currency === 'INR' ? '₹' : `${currency} `}${Number(v).toLocaleString()}`}
                    />
                  }
                />
                <Bar dataKey="value" name="Amount" radius={[8, 8, 4, 4]}>
                  {cashFlow.bars.map((b) => (
                    <Cell key={b.label} fill={b.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Card>

      {/* Likely Recurring Bills & Subscriptions */}
      {recurringBills.items.length > 0 && (
        <Card className="p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Repeat className="h-4 w-4 text-[var(--accent-finance)]" /> Likely recurring bills & subscriptions
            </h2>
            <span className="text-xs font-semibold tabular-nums text-[var(--text-muted)]">
              Est. {formatMoney(recurringBills.totalMinor, currency)}/mo
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {recurringBills.items.map((bill) => (
              <div
                key={bill.label.toLowerCase()}
                className="flex items-center justify-between gap-2.5 rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)]/55 px-3 py-2.5 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold truncate">{bill.label}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {bill.categoryName}
                    {bill.monthCount >= 2 ? ` · ${bill.monthCount} mos` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label={`Billing frequency for ${bill.label}`}
                    value={bill.frequency}
                    onChange={(e) => {
                      const next = e.target.value as BillFrequency;
                      setBillFrequency(bill.label, next);
                      pushToast({
                        title: `${bill.label} set to ${BILL_FREQUENCY_LABEL[next]}`,
                        variant: 'success',
                      });
                    }}
                    className="h-7 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2 text-[10px] font-semibold text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-finance)] cursor-pointer"
                  >
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                    <option value="one_time">One-time</option>
                  </select>
                  <div className="text-right">
                    <span className="font-bold font-num text-[var(--accent-finance)] block leading-tight">
                      {formatMoney(bill.latestMinor, currency)}
                    </span>
                    <span className="text-[9px] font-medium text-[var(--text-muted)] font-num">
                      {BILL_FREQUENCY_SHORT[bill.frequency]}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Savings goals */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <PiggyBank className="h-4.5 w-4.5 text-[var(--accent-habits)]" /> Savings goals
          </h2>
          <Button size="sm" variant="secondary" onClick={() => openGoalModal()}>
            <Plus className="h-3.5 w-3.5" /> Add goal
          </Button>
        </div>
        {savingsGoals.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            Create a savings goal to track deposits toward a target amount.
          </p>
        ) : (
          <div className="space-y-3.5">
            {savingsGoals.map((goal) => {
              const saved = transactions
                .filter((t) => t.type === 'savings' && t.goal_id === goal.id)
                .reduce((a, b) => a + b.amount_minor, 0);
              const pct = Math.min(100, Math.round((saved / goal.target_minor) * 100));
              const daysLeftGoal = goal.deadline ? diffDays(goal.deadline, today) : null;
              return (
                <div
                  key={goal.id}
                  className="rounded-[14px] border border-[var(--border)] p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <span className="font-semibold truncate">{goal.name}</span>
                      {daysLeftGoal !== null && (
                        <span className="ml-2 text-xs text-[var(--text-muted)] tabular-nums">
                          {daysLeftGoal > 0
                            ? `${daysLeftGoal}d left`
                            : daysLeftGoal === 0
                              ? 'Due today'
                              : 'Deadline passed'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openTxModal({ type: 'savings', goalId: goal.id })}
                        className="h-8 text-xs px-2.5"
                      >
                        <Plus className="h-3 w-3" /> Deposit
                      </Button>
                      <button
                        type="button"
                        aria-label={`Edit goal ${goal.name}`}
                        onClick={() => openGoalModal(goal)}
                        className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete goal ${goal.name}`}
                        onClick={async () => {
                          const ok = await confirmAction({
                            title: 'Delete savings goal?',
                            description: `"${goal.name}" will be removed. Linked transactions remain safe.`,
                            confirmLabel: 'Delete goal',
                            variant: 'danger',
                          });
                          if (!ok) return;
                          void softDeleteAndQueue('savings_goals', goal.id);
                          pushToast({
                            title: `Deleted goal "${goal.name}"`,
                            undoLabel: 'Undo',
                            onUndo: () => void restoreSoftDeleted('savings_goals', goal.id),
                          });
                        }}
                        className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tabular-nums">
                    <span>
                      {formatMoney(saved, currency)} / {formatMoney(goal.target_minor, currency)}
                    </span>
                    <span className="font-semibold text-[var(--accent-habits)]">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent-habits)] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Transactions table with search, category filter & sorting */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Transactions</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-none">
              <Search className="h-3.5 w-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                className="pl-8 h-9 w-full sm:w-[170px]"
              />
            </div>
            <Select
              aria-label="Filter by type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'all' | TransactionType)}
              className="w-[120px] h-9"
            >
              <option value="all">All types</option>
              <option value="expense">Expenses</option>
              <option value="savings">Savings</option>
              <option value="income">Income</option>
            </Select>
            <Select
              aria-label="Filter by category"
              value={filterCategoryId}
              onChange={(e) => setFilterCategoryId(e.target.value)}
              className="w-[140px] h-9"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
            <button
              type="button"
              onClick={() => toggleSort('date')}
              className={`rounded-[10px] border border-[var(--border)] px-2.5 h-9 text-xs font-medium cursor-pointer ${
                sortBy === 'date' ? 'bg-[var(--surface-alt)] text-[var(--text)]' : 'text-[var(--text-muted)]'
              }`}
            >
              Date <SortIcon col="date" />
            </button>
            <button
              type="button"
              onClick={() => toggleSort('amount')}
              className={`rounded-[10px] border border-[var(--border)] px-2.5 h-9 text-xs font-medium cursor-pointer ${
                sortBy === 'amount' ? 'bg-[var(--surface-alt)] text-[var(--text)]' : 'text-[var(--text-muted)]'
              }`}
            >
              Amount <SortIcon col="amount" />
            </button>
          </div>
        </div>

        {visibleTxs.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <Wallet className="h-6 w-6 mx-auto text-[var(--text-muted)] opacity-50" />
            <p className="text-sm text-[var(--text-muted)]">
              {summary.monthTxs.length === 0
                ? `No entries for ${formatMonthLabel(selectedMonth)}.`
                : 'No entries match your filters.'}
            </p>
            {summary.monthTxs.length === 0 && (
              <Button size="sm" variant="secondary" onClick={() => openTxModal()}>
                <Plus className="h-3.5 w-3.5" /> Log entry
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {Array.from(
              visibleTxs.reduce((map, tx) => {
                const list = map.get(tx.occurred_on) ?? [];
                list.push(tx);
                map.set(tx.occurred_on, list);
                return map;
              }, new Map<string, Transaction[]>()),
            ).map(([dateKey, items]) => (
              <div key={dateKey} className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] px-1 tabular-nums">
                  {dateKey === today ? `Today · ${dateKey}` : dateKey}
                </p>
                <div className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-alt)]/30 divide-y divide-[var(--border)] overflow-hidden">
                  {items.map((tx) => {
                    const cat = categories.find((c) => c.id === tx.category_id);
                    const isPositive = tx.type === 'savings' || tx.type === 'income';
                    const iconColor =
                      cat?.color ??
                      (tx.type === 'income'
                        ? '#10B981'
                        : tx.type === 'savings'
                          ? '#6366F1'
                          : '#F59E0B');
                    return (
                      <div key={tx.id} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-[var(--surface-alt)]/60 transition-colors">
                        <span
                          className="flex h-9 w-9 items-center justify-center rounded-full shrink-0"
                          style={{
                            backgroundColor: `color-mix(in srgb, ${iconColor} 16%, transparent)`,
                            color: iconColor,
                          }}
                        >
                          {tx.type === 'savings' ? (
                            <PiggyBank className="h-4 w-4" />
                          ) : (
                            <Wallet className="h-4 w-4" />
                          )}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {cat?.name ??
                              (tx.type === 'income'
                                ? 'Income'
                                : tx.type === 'savings'
                                  ? 'Savings'
                                  : 'Expense')}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] truncate">
                            {tx.note ||
                              (tx.type === 'income'
                                ? 'Income entry'
                                : tx.type === 'savings'
                                  ? 'Savings deposit'
                                  : 'Expense')}
                          </p>
                        </div>
                        <span
                          className="font-display text-sm font-bold tabular-nums whitespace-nowrap"
                          style={{ color: isPositive ? 'var(--accent-habits)' : 'var(--text)' }}
                        >
                          {isPositive ? '+' : '−'}
                          {formatMoney(tx.amount_minor, currency)}
                        </span>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            aria-label="Edit transaction"
                            onClick={() => openEditTxModal(tx)}
                            className="p-2 rounded-full text-[var(--text-muted)] hover:text-[var(--primary)] hover:bg-[var(--surface)] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete transaction"
                            onClick={async () => {
                              const ok = await confirmAction({
                                title: 'Delete transaction?',
                                description: `Remove this ${formatMoney(tx.amount_minor, currency)} ${tx.type} entry${tx.note ? ` ("${tx.note}")` : ''}?`,
                                confirmLabel: 'Delete',
                                variant: 'danger',
                              });
                              if (!ok) return;
                              void softDeleteAndQueue('transactions', tx.id);
                              pushToast({
                                title: 'Transaction deleted',
                                undoLabel: 'Undo',
                                onUndo: () => void restoreSoftDeleted('transactions', tx.id),
                              });
                            }}
                            className="p-2 rounded-full text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Log / Edit Transaction Modal */}
      <Modal open={txOpen} onOpenChange={setTxOpen} title={editingTx ? 'Edit entry' : 'Log entry'}>
        <form onSubmit={handleSaveTx} className="space-y-4">
          <div>
            <Label htmlFor="fin-amt">Amount ({currency})</Label>
            <Input
              id="fin-amt"
              autoFocus
              required
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="fin-type">Type</Label>
              <Select
                id="fin-type"
                value={txType}
                onChange={(e) => {
                  const next = e.target.value as TransactionType;
                  setTxType(next);
                  if (next === 'income') {
                    setCatId('');
                    setGoalId('');
                  } else {
                    const first = categories.find((c) => c.kind === next);
                    setCatId(first?.id ?? '');
                  }
                }}
              >
                <option value="expense">Expense</option>
                <option value="savings">Savings deposit</option>
                <option value="income">Income</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="fin-date">Date</Label>
              <Input
                id="fin-date"
                type="date"
                value={occurredOn}
                onChange={(e) => setOccurredOn(e.target.value)}
              />
            </div>
          </div>
          {txType !== 'income' && (
            <div>
              <Label htmlFor="fin-cat">Category</Label>
              <Select id="fin-cat" value={catId} onChange={(e) => setCatId(e.target.value)}>
                {categories
                  .filter((c) => c.kind === txType)
                  .map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
              </Select>
            </div>
          )}
          {txType === 'expense' &&
            isBillCategoryName(categories.find((c) => c.id === catId)?.name) && (
              <div>
                <Label>Bill frequency</Label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['one_time', 'weekly', 'monthly', 'yearly'] as BillFrequency[]).map((f) => {
                    const active = billFreq === f;
                    return (
                      <button
                        key={f}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setBillFreq(f)}
                        className={`h-9 rounded-[12px] border text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-transparent text-white shadow-sm'
                            : 'border-[var(--border)] bg-[var(--surface-alt)]/60 text-[var(--text-muted)] hover:text-[var(--text)]'
                        }`}
                        style={active ? { backgroundColor: 'var(--accent-finance)' } : undefined}
                      >
                        {BILL_FREQUENCY_LABEL[f]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          {txType === 'savings' && savingsGoals.length > 0 && (
            <div>
              <Label htmlFor="fin-goal">Link to savings goal</Label>
              <Select id="fin-goal" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
                <option value="">None</option>
                {savingsGoals.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </Select>
            </div>
          )}
          <div>
            <Label htmlFor="fin-note">Note</Label>
            <Input
              id="fin-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setTxOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={txGuard.saving} style={{ backgroundColor: 'var(--accent-finance)' }}>
              {txGuard.saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* New / Edit Savings Goal Modal */}
      <Modal open={goalOpen} onOpenChange={setGoalOpen} title={editingGoal ? 'Edit savings goal' : 'New savings goal'}>
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <Label htmlFor="sg-name">Goal name</Label>
            <Input
              id="sg-name"
              required
              autoFocus
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="Emergency fund"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="sg-target">Target ({currency})</Label>
              <Input
                id="sg-target"
                required
                inputMode="decimal"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="50000"
              />
            </div>
            <div>
              <Label htmlFor="sg-deadline">Deadline (optional)</Label>
              <Input
                id="sg-deadline"
                type="date"
                value={goalDeadline}
                onChange={(e) => setGoalDeadline(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setGoalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={goalGuard.saving}>
              {goalGuard.saving ? 'Saving...' : editingGoal ? 'Save changes' : 'Create goal'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Monthly Budget Modal */}
      <Modal open={budgetOpen} onOpenChange={setBudgetOpen} title={`Budget (${formatMonthLabel(selectedMonth)})`}>
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <div>
            <Label htmlFor="bg-total">Total limit ({currency})</Label>
            <Input
              id="bg-total"
              inputMode="decimal"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              placeholder="e.g., 25000"
            />
          </div>

          {expenseCategories.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                Optional per-category limits ({currency})
              </p>
              <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                {expenseCategories.map((cat) => (
                  <div key={cat.id} className="flex items-center gap-3">
                    <span className="flex items-center gap-2 text-sm flex-1 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <Input
                      aria-label={`${cat.name} budget limit`}
                      inputMode="decimal"
                      value={catLimitsInput[cat.id] ?? ''}
                      onChange={(e) =>
                        setCatLimitsInput((prev) => ({ ...prev, [cat.id]: e.target.value }))
                      }
                      placeholder="No limit"
                      className="w-[120px] h-9"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setBudgetOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={budgetGuard.saving}>
              {budgetGuard.saving ? 'Saving...' : 'Save budget'}
            </Button>
          </div>
        </form>
      </Modal>
      <Modal open={incomeOpen} onOpenChange={setIncomeOpen} title="Log income">
        <form onSubmit={handleAddIncome} className="space-y-4">
          <div>
            <Label htmlFor="inc-source">Source</Label>
            <Input
              id="inc-source"
              required
              autoFocus
              value={incSource}
              onChange={(e) => setIncSource(e.target.value)}
              placeholder="e.g., Salary, Freelance, Allowance"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="inc-amt">Amount ({currency})</Label>
              <Input
                id="inc-amt"
                type="number"
                step="0.01"
                min="0"
                required
                value={incAmount}
                onChange={(e) => setIncAmount(e.target.value)}
                placeholder="0"
              />
            </div>
            <div>
              <Label htmlFor="inc-date">Date</Label>
              <Input
                id="inc-date"
                type="date"
                value={incDate}
                onChange={(e) => setIncDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="inc-note">Note (optional)</Label>
            <Input
              id="inc-note"
              value={incNote}
              onChange={(e) => setIncNote(e.target.value)}
              placeholder="Optional note"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setIncomeOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={incomeGuard.saving}>
              {incomeGuard.saving ? 'Saving...' : 'Save income'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
