import { type Env } from "../dasar/env";

export type MonthlyReport = {
  income: number;
  expense: number;
  txCount: number;
  topCategories: { category: string; total: number }[];
  savingsNet: number;
  budgets: { category: string; amount: number; spent: number }[];
};

export const isInvestmentCategory = (category: string) =>
  category?.toLowerCase().includes("investasi") || category === "Saham" || category === "Deposito";

export const buildMonthlyReport = async (env: Env, userId: string, ym: string): Promise<MonthlyReport> => {
  const [txRes, savingsRes, budgetRes] = await env.DB.batch([
    env.DB.prepare(
      `SELECT type, category, COUNT(*) as n, SUM(COALESCE(NULLIF(amount_idr, 0), amount)) as total
         FROM transactions
        WHERE user_id = ? AND substr(date, 1, 7) = ? AND type IN ('pemasukan', 'pengeluaran')
          AND COALESCE(related_type, '') <> 'investasi'
        GROUP BY type, category`
    ).bind(userId, ym),
    env.DB.prepare(
      `SELECT SUM(CASE WHEN transaction_type = 'Penarikan' THEN -1 ELSE 1 END * COALESCE(NULLIF(amount_idr, 0), amount)) as total
         FROM savings
        WHERE user_id = ? AND substr(date, 1, 7) = ?`
    ).bind(userId, ym),
    env.DB.prepare(
      `SELECT category, amount FROM budgets WHERE user_id = ? AND type = 'pengeluaran' AND period = 'monthly'`
    ).bind(userId),
  ]);

  let income = 0;
  let expense = 0;
  let txCount = 0;
  const byCategory = new Map<string, number>();
  for (const row of (txRes.results ?? []) as { type: string; category: string; n: number; total: number }[]) {
    const total = Number(row.total) || 0;
    if (row.type === "pengeluaran") {
      if (isInvestmentCategory(row.category)) continue;
      expense += total;
      byCategory.set(row.category, (byCategory.get(row.category) ?? 0) + total);
    } else {
      income += total;
    }
    txCount += Number(row.n) || 0;
  }
  const topCategories = [...byCategory.entries()]
    .filter(([, total]) => total > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([category, total]) => ({ category, total }));
  const savingsNet = Number(((savingsRes.results ?? [])[0] as { total?: number } | undefined)?.total) || 0;
  const budgets = ((budgetRes.results ?? []) as { category: string; amount: number }[])
    .filter((b) => Number(b.amount) > 0)
    .map((b) => ({ category: b.category, amount: Number(b.amount), spent: byCategory.get(b.category) ?? 0 }));
  return { income, expense, txCount, topCategories, savingsNet, budgets };
};
