import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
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
} from 'recharts';
import { useAuth } from '@/app/AuthContext';
import { useUserData } from '@/app/useUserData';
import {
  addSavingsGoal,
  addTransaction,
  putAndQueue,
  restoreSoftDeleted,
  softDeleteAndQueue,
  upsertBudget,
  upsertBudgetItem,
} from '@/db/actions';
import { useUIStore } from '@/store';
import { checkBudgetAlert, expenseVsSavingsRatio } from '@/lib/analytics';
import { currentMonthStr, todayLocal } from '@/lib/dates';
import { downloadTextFile, formatMoney, parseMajorToMinor } from '@/lib/utils';
import type { Transaction, TransactionType } from '@/types';
import { Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';

export function FinancePage() {
  const { userId } = useAuth();
  const { profile, categories, transactions, budgets, budgetItems, savingsGoals } = useUserData();
  const { pushToast } = useUIStore();

  const currency = profile?.currency ?? 'INR';
  const month = currentMonthStr();
  const [txOpen, setTxOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all');

  // Quick entry / edit state
  const [amount, setAmount] = useState('');
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [catId, setCatId] = useState('');
  const [goalId, setGoalId] = useState('');
  const [occurredOn, setOccurredOn] = useState(todayLocal());
  const [note, setNote] = useState('');

  // Goal / budget state
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [budgetInput, setBudgetInput] = useState('');
  const [catLimitsInput, setCatLimitsInput] = useState<Record<string, string>>({});

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.kind === 'expense'),
    [categories],
  );

  const summary = useMemo(() => {
    const monthTxs = transactions.filter((t) => t.occurred_on.startsWith(month));
    const spent = monthTxs
      .filter((t) => t.type === 'expense')
      .reduce((a, b) => a + b.amount_minor, 0);
    const saved = monthTxs
      .filter((t) => t.type === 'savings')
      .reduce((a, b) => a + b.amount_minor, 0);
    const currentBudget = budgets.find((b) => b.month === month);
    const budgetMinor = currentBudget?.total_minor ?? 0;
    const alert = checkBudgetAlert(spent, budgetMinor);
    const ratioPct = Math.round(expenseVsSavingsRatio(spent, saved) * 100);

    // Category spend map
    const byCat = new Map<string, number>();
    for (const tx of monthTxs.filter((t) => t.type === 'expense')) {
      const k = tx.category_id ?? 'other';
      byCat.set(k, (byCat.get(k) ?? 0) + tx.amount_minor);
    }
    const donut = Array.from(byCat.entries()).map(([id, minor]) => {
      const cat = categories.find((c) => c.id === id);
      return {
        name: cat?.name ?? 'Other',
        value: currency === 'JPY' ? minor : minor / 100,
        color: cat?.color ?? '#F2A33A',
      };
    });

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
      alert,
      ratioPct,
      donut,
      categoryBudgets,
      dailyBars,
    };
  }, [transactions, budgets, budgetItems, categories, month, currency]);

  const openTxModal = () => {
    setEditingTx(null);
    setAmount('');
    setTxType('expense');
    const first = categories.find((c) => c.kind === 'expense');
    setCatId(first?.id ?? '');
    setGoalId('');
    setOccurredOn(todayLocal());
    setNote('');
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
    setTxOpen(true);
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

    if (editingTx) {
      await putAndQueue('transactions', {
        ...editingTx,
        type: txType,
        amount_minor: minor,
        category_id: catId || null,
        goal_id: txType === 'savings' && goalId ? goalId : null,
        occurred_on: occurredOn,
        note: note.trim(),
      });
      pushToast({ title: 'Transaction updated', variant: 'success' });
    } else {
      await addTransaction(userId, {
        type: txType,
        amount_minor: minor,
        category_id: catId || null,
        goal_id: txType === 'savings' && goalId ? goalId : null,
        occurred_on: occurredOn,
        note: note.trim(),
        recurring_rule_id: null,
      });
      pushToast({ title: 'Transaction saved', variant: 'success' });
    }

    setEditingTx(null);
    setAmount('');
    setNote('');
    setTxOpen(false);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !goalName.trim()) return;
    const minor = parseMajorToMinor(goalTarget, currency);
    if (minor <= 0) return;
    await addSavingsGoal(userId, { name: goalName.trim(), target_minor: minor, deadline: null });
    setGoalName('');
    setGoalTarget('');
    setGoalOpen(false);
    pushToast({ title: 'Savings goal added', variant: 'success' });
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    const minor = budgetInput.trim() ? parseMajorToMinor(budgetInput, currency) : 0;
    const savedBudget = await upsertBudget(userId, month, minor);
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
  };

  const exportCsv = () => {
    const header = 'date,type,category,amount_minor,note';
    const rows = transactions
      .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on))
      .map((t) => {
        const cat = categories.find((c) => c.id === t.category_id)?.name ?? '';
        return `${t.occurred_on},${t.type},"${cat}",${t.amount_minor},"${t.note.replaceAll('"', '""')}"`;
      });
    downloadTextFile(`life-tracker-finance-${month}.csv`, [header, ...rows].join('\n'), 'text/csv');
  };

  const visibleTxs = summary.monthTxs
    .filter((t) => filterType === 'all' || t.type === filterType)
    .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[1.75rem] font-bold tracking-tight">Finance</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Track expenses, savings deposits, and budgets for {month}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-4 w-4" /> CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={openBudgetModal}>
            Set budget
          </Button>
          <Button onClick={openTxModal} style={{ backgroundColor: 'var(--accent-finance)' }}>
            <Plus className="h-4 w-4" /> Log entry
          </Button>
        </div>
      </div>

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

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Spent this month</p>
          <p className="text-2xl font-bold tabular-nums mt-1">{formatMoney(summary.spent, currency)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Saved this month</p>
          <p className="text-2xl font-bold tabular-nums mt-1 text-[var(--accent-habits)]">
            {formatMoney(summary.saved, currency)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Budget remaining</p>
          <p className="text-2xl font-bold tabular-nums mt-1">
            {summary.budgetMinor > 0
              ? formatMoney(Math.max(0, summary.budgetMinor - summary.spent), currency)
              : '—'}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Savings ratio</p>
          <p className="text-2xl font-bold tabular-nums mt-1">{summary.ratioPct}%</p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold">Spending by category</h2>
          {summary.donut.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-10 text-center">No expenses this month.</p>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={summary.donut} dataKey="value" nameKey="name" innerRadius={56} outerRadius={86} paddingAngle={2}>
                    {summary.donut.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold">Daily spend</h2>
          {summary.dailyBars.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-10 text-center">Log expenses to see daily bars.</p>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.dailyBars}>
                  <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="amount" fill="var(--accent-finance)" radius={[6, 6, 0, 0]} />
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

      {/* Savings goals */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <PiggyBank className="h-4 w-4 text-[var(--accent-habits)]" /> Savings goals
          </h2>
          <Button size="sm" variant="secondary" onClick={() => setGoalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Add goal
          </Button>
        </div>
        {savingsGoals.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">No savings goals yet.</p>
        ) : (
          <div className="space-y-3">
            {savingsGoals.map((goal) => {
              const saved = transactions
                .filter((t) => t.type === 'savings' && t.goal_id === goal.id)
                .reduce((a, b) => a + b.amount_minor, 0);
              const pct = Math.min(100, Math.round((saved / goal.target_minor) * 100));
              return (
                <div key={goal.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm gap-2">
                    <span className="font-medium truncate">{goal.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="tabular-nums text-[var(--text-muted)]">
                        {formatMoney(saved, currency)} / {formatMoney(goal.target_minor, currency)} ({pct}%)
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete goal ${goal.name}`}
                        onClick={() => {
                          void softDeleteAndQueue('savings_goals', goal.id);
                          pushToast({
                            title: `Deleted goal "${goal.name}"`,
                            undoLabel: 'Undo',
                            onUndo: () => void restoreSoftDeleted('savings_goals', goal.id),
                          });
                        }}
                        className="p-1 rounded-full text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                    <div className="h-full rounded-full bg-[var(--accent-habits)]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Transactions list */}
      <Card className="p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Transactions</h2>
          <Select
            aria-label="Filter transactions"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as 'all' | TransactionType)}
            className="w-[140px] h-9"
          >
            <option value="all">All types</option>
            <option value="expense">Expenses</option>
            <option value="savings">Savings</option>
          </Select>
        </div>
        {visibleTxs.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] py-4 text-center">No entries for this period.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-left text-xs text-[var(--text-muted)]">
                  <th className="py-2 pr-3 font-medium">Date</th>
                  <th className="py-2 pr-3 font-medium">Category</th>
                  <th className="py-2 pr-3 font-medium">Note</th>
                  <th className="py-2 text-right font-medium">Amount</th>
                  <th className="py-2 w-20" />
                </tr>
              </thead>
              <tbody>
                {visibleTxs.map((tx) => {
                  const cat = categories.find((c) => c.id === tx.category_id);
                  return (
                    <tr key={tx.id} className="border-b border-[var(--border)] last:border-0">
                      <td className="py-2.5 pr-3 tabular-nums text-[var(--text-muted)]">{tx.occurred_on}</td>
                      <td className="py-2.5 pr-3 font-medium">{cat?.name ?? (tx.type === 'savings' ? 'Savings' : 'Expense')}</td>
                      <td className="py-2.5 pr-3 text-[var(--text-muted)]">{tx.note || '—'}</td>
                      <td
                        className="py-2.5 text-right font-semibold tabular-nums"
                        style={{ color: tx.type === 'savings' ? 'var(--accent-habits)' : 'var(--text)' }}
                      >
                        {tx.type === 'savings' ? '+' : '−'}
                        {formatMoney(tx.amount_minor, currency)}
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          aria-label="Edit transaction"
                          onClick={() => openEditTxModal(tx)}
                          className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--primary)] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete transaction"
                          onClick={() => {
                            void softDeleteAndQueue('transactions', tx.id);
                            pushToast({
                              title: 'Transaction deleted',
                              undoLabel: 'Undo',
                              onUndo: () => void restoreSoftDeleted('transactions', tx.id),
                            });
                          }}
                          className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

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
                  const first = categories.find((c) => c.kind === next);
                  if (first) setCatId(first.id);
                }}
              >
                <option value="expense">Expense</option>
                <option value="savings">Savings deposit</option>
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
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>

      <Modal open={goalOpen} onOpenChange={setGoalOpen} title="New savings goal">
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <Label htmlFor="sg-name">Goal name</Label>
            <Input id="sg-name" required value={goalName} onChange={(e) => setGoalName(e.target.value)} placeholder="Emergency fund" />
          </div>
          <div>
            <Label htmlFor="sg-target">Target ({currency})</Label>
            <Input id="sg-target" required inputMode="decimal" value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} placeholder="1000" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setGoalOpen(false)}>Cancel</Button>
            <Button type="submit">Create goal</Button>
          </div>
        </form>
      </Modal>

      <Modal open={budgetOpen} onOpenChange={setBudgetOpen} title={`Monthly budget (${month})`}>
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
            <Button type="submit">Save budget</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
