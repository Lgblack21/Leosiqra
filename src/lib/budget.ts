import type { Budget } from '@/lib/services/budgetService';
import type { Transaction } from '@/lib/services/transactionService';

export const budgetRealization = (budget: Budget, periodTransactions: Transaction[]) => {
  const category = budget.category.toLowerCase();
  const total = periodTransactions
    .filter((t) => t.type === budget.type && (t.category || '').toLowerCase() === category)
    .reduce((sum, t) => sum + (Number(t.amountIDR) || Number(t.amount) || 0), 0);
  const percentage = budget.amount > 0 ? (total / budget.amount) * 100 : 0;
  return { total, percentage, isOver: percentage > 100 };
};

export type BudgetPeriod = { start: Date; end: Date };

export const budgetPeriodStartingIn = (y: number, m: number, startDay: number): BudgetPeriod => ({
  start: new Date(y, m, startDay),
  end: new Date(y, m + 1, startDay),
});

export const budgetPeriodMonthOf = (startDay: number, ref = new Date()) => {
  const d = new Date(ref.getFullYear(), ref.getMonth() - (ref.getDate() < startDay ? 1 : 0), 1);
  return { y: d.getFullYear(), m: d.getMonth() };
};

export const currentBudgetPeriod = (startDay: number, ref = new Date()): BudgetPeriod => {
  const { y, m } = budgetPeriodMonthOf(startDay, ref);
  return budgetPeriodStartingIn(y, m, startDay);
};

export const inBudgetPeriod = (date: string | Date, p: BudgetPeriod) => {
  const d =
    typeof date === 'string'
      ? new Date(`${date.slice(0, 10)}T00:00:00`)
      : new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return d >= p.start && d < p.end;
};

const tglId = (d: Date, opsi: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('id-ID', opsi).format(d);

export const formatBudgetPeriod = (p: BudgetPeriod, tgl = tglId) => {
  const last = new Date(p.end.getFullYear(), p.end.getMonth(), p.end.getDate() - 1);
  const f = (d: Date, year: boolean) =>
    tgl(d, { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) });
  return `${f(p.start, p.start.getFullYear() !== last.getFullYear())} – ${f(last, true)}`;
};
