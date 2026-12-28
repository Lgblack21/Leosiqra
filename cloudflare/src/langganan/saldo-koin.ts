import { type Env } from "../dasar/env";

export const coinBalances = async (env: Env, userId: string) => {
  const row = await env.DB.prepare(
    `SELECT COALESCE(SUM(amount), 0) AS total,
            COALESCE(SUM(CASE WHEN cashable = 1 THEN amount ELSE 0 END), 0) AS cash
       FROM coin_ledger WHERE user_id = ?`
  )
    .bind(userId)
    .first<{ total: number; cash: number }>();
  const total = Number(row?.total) || 0;
  return { balance: total, cashable: Math.max(0, Math.min(total, Number(row?.cash) || 0)) };
};
