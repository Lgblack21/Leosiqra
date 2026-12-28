import { type Env } from "../dasar/env";
import { parseRecipe } from "./stok";
import { stockTableMissing } from "./stok-balik";
import { type SaleLine, SALE_LINES_MAX } from "./dasar";

export const costTableMissing = (e: unknown) => e instanceof Error && /no such table: shop_costs/i.test(e.message);
export const COST_NOT_READY = "Harga modal belum aktif (menunggu pembaruan database). Coba lagi nanti.";
export const r2 = (n: number) => Math.round(n * 100) / 100;

export const costSources = async (env: Env, ownerId: string, shopId: string, keys?: string[]) => {
  const recipe = new Map<string, number>();
  const manual = new Map<string, number>();
  if (keys && !keys.length) return { recipe, manual };
  const inKeys = keys ? ` AND product_key IN (${keys.map(() => "?").join(",")})` : "";
  try {
    const recipes = (await env.DB.prepare(`SELECT product_key, items_json FROM shop_recipes WHERE shop_id = ? AND owner_id = ?${inKeys}`).bind(shopId, ownerId, ...(keys ?? [])).all<{ product_key: string; items_json: string }>()).results ?? [];
    if (recipes.length) {
      const avg = new Map(
        ((await env.DB.prepare(
          "SELECT material_id, SUM(cost) AS c, SUM(qty) AS q FROM shop_stock_moves WHERE owner_id = ? AND shop_id = ? AND kind = 'beli' AND reverted_at IS NULL AND cost IS NOT NULL AND qty > 0 GROUP BY material_id"
        ).bind(ownerId, shopId).all<{ material_id: string; c: number; q: number }>()).results ?? []).filter((x) => x.q > 0).map((x) => [x.material_id, x.c / x.q])
      );
      for (const r of recipes) {
        const items = parseRecipe(r.items_json);
        if (items.length && items.every((i) => avg.has(i.m))) recipe.set(r.product_key, r2(items.reduce((a, i) => a + i.q * (avg.get(i.m) ?? 0), 0)));
      }
    }
  } catch (e) { if (!stockTableMissing(e)) throw e; }
  try {
    const rows = (await env.DB.prepare(`SELECT product_key, cost FROM shop_costs WHERE owner_id = ? AND shop_id = ?${inKeys}`).bind(ownerId, shopId, ...(keys ?? [])).all<{ product_key: string; cost: number }>()).results ?? [];
    for (const m of rows) manual.set(m.product_key, r2(Number(m.cost) || 0));
  } catch (e) { if (!costTableMissing(e)) throw e; }
  return { recipe, manual };
};

export const productUnitCosts = async (env: Env, ownerId: string, shopId: string, keys?: string[]) => {
  const { recipe, manual } = await costSources(env, ownerId, shopId, keys);
  const out = new Map<string, { cost: number; src: "manual" | "resep" }>();
  for (const [k, c] of recipe) out.set(k, { cost: c, src: "resep" });
  for (const [k, c] of manual) out.set(k, { cost: c, src: "manual" });
  return out;
};

export const saleCost = async (env: Env, ownerId: string, shopId: string, items: SaleLine[] | undefined, modal?: number | null) => {
  const lines = items ?? [];
  if (modal !== undefined && modal !== null) return { items: lines, cogs: Math.round(modal), src: "transaksi" as const };
  try {
    const keys = [...new Set(lines.map((l) => l.key ?? "").filter(Boolean))].slice(0, SALE_LINES_MAX);
    const unit = await productUnitCosts(env, ownerId, shopId, keys);
    const costed = lines.map((l) => {
      const c = l.key ? unit.get(l.key) : undefined;
      return c ? { ...l, cost: c.cost, costSrc: c.src } : l;
    });
    const all = costed.length > 0 && costed.every((l) => "cost" in l);
    return { items: costed, cogs: all ? Math.round(costed.reduce((a, l) => a + ("cost" in l ? (l.cost as number) * l.qty : 0), 0)) : null, src: "produk" as const };
  } catch (e) {
    console.error("Hitung modal penjualan gagal:", e instanceof Error ? e.message : e);
    return { items: lines, cogs: null, src: "produk" as const };
  }
};
