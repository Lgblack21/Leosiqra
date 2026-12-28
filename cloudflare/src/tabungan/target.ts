import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json } from "../dasar/http";

type SavingsGoalRow = {
  id: string;
  name: string;
  category: string;
  account_id: string | null;
  amount: number;
  interval: string;
  next_date: string;
  status: string;
  payload_json: string | null;
};

export async function handleListSavingsGoals(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;

  const { results: goalRows } = await env.DB.prepare(
    `SELECT id, name, category, account_id, amount, interval, next_date, status, payload_json
       FROM recurring
      WHERE user_id = ? AND type = 'Tabungan'
      ORDER BY created_at DESC`
  )
    .bind(userId)
    .all<SavingsGoalRow>();

  const { results: totalsRows } = await env.DB.prepare(
    `SELECT category,
            SUM(CASE WHEN transaction_type = 'Penarikan' THEN -1 ELSE 1 END * COALESCE(NULLIF(amount_idr, 0), amount)) as total
       FROM savings
      WHERE user_id = ?
      GROUP BY category`
  )
    .bind(userId)
    .all<{ category: string; total: number }>();
  const totalsByCategory = new Map((totalsRows ?? []).map((r) => [r.category, r.total || 0]));

  const items = (goalRows ?? []).map((row) => {
    let targetAmount: number | null = null;
    let icon: string | null = null;
    let color: string | null = null;
    let targetDate: string | null = null;
    if (row.payload_json) {
      try {
        const parsed = JSON.parse(row.payload_json) as { targetAmount?: number; icon?: string; color?: string; targetDate?: string };
        targetAmount = typeof parsed.targetAmount === "number" ? parsed.targetAmount : null;
        icon = typeof parsed.icon === "string" ? parsed.icon : null;
        color = typeof parsed.color === "string" ? parsed.color : null;
        targetDate = typeof parsed.targetDate === "string" ? parsed.targetDate : null;
      } catch {
      }
    }
    const currentTotal = totalsByCategory.get(row.category) ?? 0;
    const progressPercent = targetAmount && targetAmount > 0 ? Math.min(100, (currentTotal / targetAmount) * 100) : null;

    return {
      id: row.id,
      name: row.name,
      category: row.category,
      accountId: row.account_id,
      monthlyAmount: row.amount,
      interval: row.interval,
      nextDate: row.next_date,
      status: row.status,
      targetAmount,
      currentTotal,
      progressPercent,
      icon,
      color,
      targetDate,
    };
  });

  return json({ items });
}
