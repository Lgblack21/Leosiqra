import { type Env } from "../dasar/env";
import { isPromoAuthorized } from "./izin";
import { json } from "../dasar/http";

export const promoHistoryLoad = async (env: Env) => {
  const obj = await env.FILES_BUCKET?.get(PROMO_HISTORY_KEY);
  return (obj ? JSON.parse(await obj.text()) : []) as PromoHistoryItem[];
};

export const promoHistorySave = (env: Env, items: PromoHistoryItem[]) =>
  env.FILES_BUCKET?.put(PROMO_HISTORY_KEY, JSON.stringify(items.slice(-365)), { httpMetadata: { contentType: "application/json" } });

export const PROMO_HISTORY_KEY = "promo/history.json";

export async function handlePromoHistory(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const bucket = env.FILES_BUCKET;
  if (!bucket) return json({ error: "Penyimpanan belum dikonfigurasi." }, { status: 503 });
  if (request.method === "GET") {
    const obj = await bucket.get(PROMO_HISTORY_KEY);
    return json({ items: obj ? JSON.parse(await obj.text()) : [] });
  }
  const body = await request.text();
  if (body.length > 300_000) return json({ error: "Riwayat terlalu besar." }, { status: 413 });
  let items: unknown;
  try {
    items = (JSON.parse(body) as { items?: unknown }).items;
  } catch {
    return json({ error: "JSON tidak valid." }, { status: 400 });
  }
  if (!Array.isArray(items)) return json({ error: "items harus array." }, { status: 400 });
  const current = await bucket.get(PROMO_HISTORY_KEY);
  if (current) {
    const saved = new Map(
      (JSON.parse(await current.text()) as PromoHistoryItem[]).filter((it) => it && it.id).map((it) => [it.id, it])
    );
    for (const it of items as PromoHistoryItem[]) {
      const prev = it && it.id ? saved.get(it.id) : undefined;
      if (!prev) continue;
      if (it.rating === undefined && prev.rating !== undefined) Object.assign(it, { rating: prev.rating, ratedAt: prev.ratedAt });
      if (!it.note && prev.note) it.note = prev.note;
    }
  }
  await bucket.put(PROMO_HISTORY_KEY, JSON.stringify(items.slice(-365)), {
    httpMetadata: { contentType: "application/json" },
  });
  return json({ ok: true, count: Math.min(items.length, 365) });
}

export type PromoHistoryItem = { id?: string; tgMessageId?: number; rating?: number; note?: string; ratedAt?: string };
