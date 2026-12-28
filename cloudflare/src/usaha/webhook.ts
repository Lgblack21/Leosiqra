import { json, parseJson } from "../dasar/http";
import { type Env } from "../dasar/env";
import { isMissingColumn, shopMoney, shopText, shopSaleBuyerBad } from "./dasar";
import {
  shopsTableMissing,
  SHOP_PRODUCTS_MAX,
  sanitizeShopProducts,
  type ShopProduct,
  applyPriceUpdates,
  keepProductExtras,
} from "./katalog";
import { constantTimeEqual, sha256Hex } from "../dasar/kripto";
import { nowIso, todayWIB } from "../dasar/umum";
import { isRealDateStr } from "../dasar/masukan";
import { shopBook } from "./kas";
import { type SaleBook, recordShopSale } from "./penjualan";

const SHOP_HOOK_RE = /^lsq_shk_[A-Za-z0-9_-]{43}$/;
const SHOP_ORDER_RE = /^[A-Za-z0-9_.:#/-]{1,100}$/;
const hookErr = (status: number, error: string) => json({ ok: false, error }, { status });
type HookShopRow = { id: string; user_id: string; name: string; hook_hash: string | null; hook_account_id: string | null; products_json: string | null };

const authShopHook = async (request: Request, env: Env, shopId: string, what: string): Promise<HookShopRow | Response> => {
  if (!/^[0-9a-f-]{36}$/i.test(shopId)) return hookErr(404, "Usaha tidak ditemukan.");
  const key = /^Bearer\s+(\S+)$/i.exec((request.headers.get("authorization") ?? "").trim())?.[1] ?? "";
  if (!SHOP_HOOK_RE.test(key)) return hookErr(401, "Kunci tidak valid. Pakai header Authorization: Bearer <kunci dari Leosiqra>.");
  if (env.MCP_RATE_LIMITER && !(await env.MCP_RATE_LIMITER.limit({ key: `shop-hook:${shopId}` })).success) return hookErr(429, `Terlalu banyak ${what} dalam semenit. Kirim ulang sebentar lagi.`);
  let row: HookShopRow | null;
  try {
    row = await env.DB.prepare("SELECT id, user_id, name, hook_hash, hook_account_id, products_json FROM shops WHERE id = ? AND EXISTS (SELECT 1 FROM users u WHERE u.id = shops.user_id AND u.status <> 'NONAKTIF')").bind(shopId).first<HookShopRow>();
  } catch (e) {
    if (isMissingColumn(e) || shopsTableMissing(e)) return hookErr(503, "Sambungan website belum aktif di Leosiqra.");
    throw e;
  }
  if (!row || !row.hook_hash || !constantTimeEqual(row.hook_hash, await sha256Hex(key))) return hookErr(401, "Kunci tidak cocok atau sambungan sudah diputus.");
  return row;
};

export async function handleShopHookProducts(request: Request, env: Env, shopId: string) {
  const row = await authShopHook(request, env, shopId, "pembaruan harga");
  if (row instanceof Response) return row;
  const raw = await parseJson<Record<string, unknown>>(request).catch(() => null);
  if (!raw || !Array.isArray(raw.products) || !raw.products.length) return hookErr(400, "products wajib: [{ name, price, group?, unit? }].");
  if (raw.products.length > SHOP_PRODUCTS_MAX) return hookErr(400, `Maksimal ${SHOP_PRODUCTS_MAX} produk.`);
  const incoming = sanitizeShopProducts(raw.products).filter((p) => p.price > 0);
  if (!incoming.length) return hookErr(400, "Tidak ada produk valid (name & price Rupiah > 0).");
  const mode = raw.mode === "replace" ? "replace" : raw.mode === "prices" ? "prices" : "update";
  let old: ShopProduct[] = [];
  try { old = sanitizeShopProducts(JSON.parse(row.products_json ?? "[]")); } catch { old = []; }
  if (mode === "prices") {
    const res = applyPriceUpdates(old, incoming.map((p) => ({ name: p.name, ...(p.group ? { group: p.group } : {}), price: p.price })));
    if (res.updated) {
      const at = nowIso();
      try { await env.DB.prepare("UPDATE shops SET products_json = ?, catalog_synced_at = ?, updated_at = ? WHERE id = ?").bind(JSON.stringify(res.next), at, at, row.id).run(); }
      catch (e) { if (!isMissingColumn(e)) throw e; await env.DB.prepare("UPDATE shops SET products_json = ?, updated_at = ? WHERE id = ?").bind(JSON.stringify(res.next), at, row.id).run(); }
    }
    return json({ ok: true, mode, total: res.next.length, updated: res.updated, unchanged: res.unchanged, ...(res.notFound.length ? { not_found: res.notFound } : {}), ...(res.ambiguous.length ? { ambiguous: res.ambiguous } : {}) });
  }
  const key = (p: ShopProduct) => `${p.group ?? ""}|${p.name}`.toLowerCase();
  const byKey = new Map(incoming.map((p) => [key(p), p]));
  let updated = 0, unchanged = 0;
  const kept = old.map((p) => {
    const n = byKey.get(key(p));
    if (!n) return p;
    if (n.price === p.price && (n.unit || "") === (p.unit || "")) { unchanged++; return p; }
    updated++;
    return { ...p, price: n.price, ...(n.unit ? { unit: n.unit } : {}), ...(n.image ? { image: n.image } : {}) };
  });
  const added = incoming.filter((p) => !old.some((o) => key(o) === key(p)));
  const products = keepProductExtras((mode === "replace" ? incoming : [...kept, ...added]).slice(0, SHOP_PRODUCTS_MAX), old);
  const now = nowIso();
  try {
    await env.DB.prepare("UPDATE shops SET products_json = ?, catalog_synced_at = ?, updated_at = ? WHERE id = ?").bind(JSON.stringify(products), now, now, row.id).run();
  } catch (e) {
    if (!isMissingColumn(e)) throw e;
    await env.DB.prepare("UPDATE shops SET products_json = ?, updated_at = ? WHERE id = ?").bind(JSON.stringify(products), now, row.id).run();
  }
  return json({ ok: true, mode, total: products.length, ...(mode === "replace" ? { replaced: true } : { updated, added: added.length, unchanged }) });
}

export async function handleShopHook(request: Request, env: Env, shopId: string) {
  const row = await authShopHook(request, env, shopId, "penjualan");
  if (row instanceof Response) return row;
  const raw = await parseJson<Record<string, unknown>>(request).catch(() => null);
  if (!raw) return hookErr(400, "Body harus JSON.");
  const orderId = typeof raw.order_id === "string" || typeof raw.order_id === "number" ? String(raw.order_id).trim() : "";
  if (!SHOP_ORDER_RE.test(orderId)) return hookErr(400, "order_id wajib (huruf/angka, maks 100) & unik per order.");
  const amount = typeof raw.amount === "number" && Number.isFinite(raw.amount) ? Math.round(raw.amount) : shopMoney(raw.amount) ?? 0;
  if (amount < 1 || amount > 1e11) return hookErr(400, "amount wajib: nominal Rupiah yang diterima (> 0).");
  const qty = Number.isInteger(raw.qty) && (raw.qty as number) >= 1 && (raw.qty as number) <= 9999 ? (raw.qty as number) : 1;
  const buyer = shopText(raw.buyer, 60);
  if (shopSaleBuyerBad(buyer)) return hookErr(400, "Jangan kirim PIN/password/OTP.");
  const date = isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= "2000-01-01" ? raw.date : todayWIB();
  const book = await shopBook(env, row.user_id, row.id);
  const account = book.on
    ? null
    : row.hook_account_id
      ? await env.DB.prepare("SELECT id FROM accounts WHERE id = ? AND user_id = ? AND COALESCE(currency, 'IDR') = 'IDR'").bind(row.hook_account_id, row.user_id).first<{ id: string }>()
      : null;
  if (!book.on && !account) return hookErr(409, "Rekening tujuan sudah tidak ada. Pilih ulang di Leosiqra › Kelola usaha › Sambungkan website.");
  const saleBook: SaleBook | undefined = book.on && book.fallback ? { accountId: book.fallback.id, channel: "Website", channelType: "langsung", payMethod: "transfer", fees: [], reseller: false } : undefined;
  const res = await recordShopSale(env, row.user_id, row, { saleKey: `web:${orderId}`, amount, qty, product: shopText(raw.product, 80), buyer, accountId: account?.id ?? "", date, source: "website", book: saleBook });
  await env.DB.prepare("UPDATE shops SET hook_last_at = ? WHERE id = ?").bind(nowIso(), row.id).run().catch(() => undefined);
  if (!res.ok) return json({ ok: true, duplicate: true, order_id: orderId });
  return json({ ok: true, id: res.id, order_id: orderId }, { status: 201 });
}
