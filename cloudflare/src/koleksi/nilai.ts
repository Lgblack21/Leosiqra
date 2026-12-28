import { type Env } from "../dasar/env";
import { cachedIdrRate } from "./dasar";
import { todayWIB } from "../dasar/umum";

export const snapshotCollectibleValue = async (env: Env, userId: string) => {
  const { results } = await env.DB.prepare("SELECT kind, quantity, purchase_price, manual_value, market_price, market_currency FROM collectibles WHERE user_id = ?")
    .bind(userId)
    .all<{ kind: string; quantity: number; purchase_price: number; manual_value: number | null; market_price: number | null; market_currency: string | null }>();
  const rows = results ?? [];
  const rates = new Map<string, number | null>();
  for (const cur of new Set(rows.map((r) => r.market_currency).filter((c): c is string => !!c && c !== "IDR"))) rates.set(cur, await cachedIdrRate(cur));
  let value = 0;
  let cost = 0;
  for (const r of rows) {
    const qty = Number(r.quantity) || 1;
    cost += (Number(r.purchase_price) || 0) * qty;
    const rate = r.market_currency ? rates.get(r.market_currency) : null;
    const unit = (r.kind === "pokemon" || r.kind === "steam") && r.market_price != null && rate ? Number(r.market_price) * rate : r.manual_value != null ? Number(r.manual_value) : Number(r.purchase_price) || 0;
    value += unit * qty;
  }
  if (!rows.length) return;
  await env.DB.prepare(
    `INSERT INTO collectible_value_history (user_id, day, value_idr, cost_idr) VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id, day) DO UPDATE SET value_idr = excluded.value_idr, cost_idr = excluded.cost_idr`
  )
    .bind(userId, todayWIB(), Math.round(value), Math.round(cost))
    .run();
};
