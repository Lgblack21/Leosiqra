import { type Env } from "../dasar/env";
import { nowIso } from "../dasar/umum";

export const stockTableMissing = (e: unknown) => e instanceof Error && /no such table: shop_(materials|stock_moves|recipes)/i.test(e.message);

export const stockRevertStatements = async (env: Env, userId: string, txIds: string[], ref: "transactions" | "shop_entries" = "transactions") => {
  if (!txIds.length) return [];
  const inList = txIds.map(() => "?").join(",");
  try {
    const has = await env.DB.prepare(`SELECT 1 FROM shop_stock_moves WHERE owner_id = ? AND ref_tx_id IN (${inList}) AND reverted_at IS NULL LIMIT 1`).bind(userId, ...txIds).first();
    if (!has) return [];
  } catch (e) {
    if (stockTableMissing(e)) return [];
    throw e;
  }
  const now = nowIso();
  const stillThere = ref === "shop_entries" ? `EXISTS (SELECT 1 FROM shop_entries WHERE owner_id = ? AND id IN (${inList}))` : `EXISTS (SELECT 1 FROM transactions WHERE user_id = ? AND id IN (${inList}))`;
  const afterOpname = (t: string) => `NOT EXISTS (SELECT 1 FROM shop_stock_moves o WHERE o.material_id = ${t}.material_id AND o.kind = 'opname' AND o.reverted_at IS NULL AND o.created_at > ${t}.created_at)`;
  return [
    env.DB.prepare(
      `UPDATE shop_materials SET stock = ROUND(stock - COALESCE((SELECT SUM(m.qty) FROM shop_stock_moves m WHERE m.material_id = shop_materials.id AND m.owner_id = ? AND m.ref_tx_id IN (${inList}) AND m.reverted_at IS NULL AND ${afterOpname("m")}), 0), 3), updated_at = ?
        WHERE owner_id = ? AND id IN (SELECT material_id FROM shop_stock_moves WHERE owner_id = ? AND ref_tx_id IN (${inList}) AND reverted_at IS NULL) AND ${stillThere}`
    ).bind(userId, ...txIds, now, userId, userId, ...txIds, userId, ...txIds),
    env.DB.prepare(`UPDATE shop_stock_moves SET reverted_at = ? WHERE owner_id = ? AND ref_tx_id IN (${inList}) AND reverted_at IS NULL AND ${afterOpname("shop_stock_moves")} AND ${stillThere}`).bind(now, userId, ...txIds, userId, ...txIds),
  ];
};
