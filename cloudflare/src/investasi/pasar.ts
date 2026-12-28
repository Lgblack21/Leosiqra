import { type Env } from "../dasar/env";
import { isPromoAuthorized } from "../promo/izin";
import { json } from "../dasar/http";
import { nowIso } from "../dasar/umum";
import { requireSession } from "../akun/akses";

export type MarketFund = { i: string; n: string; v: number; d: string; t: string; c: string; m: string; s: number };
export type MarketBond = { c: string; n: string; r: number | null; k: string; f: string; m: string; p: number | null; d: string | null; cur: string; g: number; s: number };
const MARKET_KEYS = { funds: "market/funds-v1.json", bonds: "market/bonds-v1.json" } as const;
const marketMemo: Partial<Record<keyof typeof MARKET_KEYS, { at: number; items: unknown[] }>> = {};

export async function marketItems<T>(env: Env, kind: keyof typeof MARKET_KEYS): Promise<T[]> {
  const memo = marketMemo[kind];
  if (memo && Date.now() - memo.at < 30 * 60e3) return memo.items as T[];
  const obj = await env.FILES_BUCKET?.get(MARKET_KEYS[kind]).catch(() => null);
  if (!obj) return [];
  try {
    const v = JSON.parse(await obj.text()) as { items?: unknown[] };
    const items = Array.isArray(v.items) ? v.items : [];
    marketMemo[kind] = { at: Date.now(), items };
    return items as T[];
  } catch {
    return [];
  }
}

export const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export const BOND_CODE_RE = /\b((?:ORI|SR|SBR|ST|FR|PBS|VR|SPN|SPNS|INDON|INDOIS)\d{2,4}(?:T\d{1,2})?)\b/i;

export async function handlePromoMarketData(request: Request, env: Env) {
  if (!isPromoAuthorized(request, env)) return json({ error: "Unauthorized" }, { status: 401 });
  const kind = new URL(request.url).searchParams.get("kind");
  if (kind !== "funds" && kind !== "bonds") return json({ error: "kind harus funds atau bonds." }, { status: 400 });
  if (!env.FILES_BUCKET) return json({ error: "R2 belum aktif." }, { status: 503 });
  const text = await request.text();
  if (text.length > 2_000_000) return json({ error: "Data terlalu besar." }, { status: 413 });
  let items: unknown[] = [];
  try {
    const v = JSON.parse(text) as { items?: unknown[] };
    items = Array.isArray(v.items) ? v.items : [];
  } catch {
    return json({ error: "JSON tidak valid." }, { status: 400 });
  }
  const ok = kind === "funds"
    ? items.filter((x): x is MarketFund => Boolean(x && typeof x === "object" && typeof (x as MarketFund).i === "string" && typeof (x as MarketFund).n === "string" && typeof (x as MarketFund).v === "number" && (x as MarketFund).v > 0))
    : items.filter((x): x is MarketBond => Boolean(x && typeof x === "object" && typeof (x as MarketBond).c === "string" && /^[A-Z0-9-]{2,24}$/.test((x as MarketBond).c) && typeof (x as MarketBond).m === "string"));
  if (ok.length < 300) return json({ error: `Data terlalu sedikit (${ok.length}) — tidak disimpan.` }, { status: 422 });
  await env.FILES_BUCKET.put(MARKET_KEYS[kind], JSON.stringify({ at: nowIso(), items: ok }), { httpMetadata: { contentType: "application/json" } });
  delete marketMemo[kind];
  return json({ ok: true, kind, count: ok.length });
}

export async function handleMarketList(request: Request, env: Env, kind: keyof typeof MARKET_KEYS) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const obj = await env.FILES_BUCKET?.get(MARKET_KEYS[kind]).catch(() => null);
  if (!obj) return json({ at: null, items: [] });
  return new Response(obj.body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "private, max-age=1800" } });
}
