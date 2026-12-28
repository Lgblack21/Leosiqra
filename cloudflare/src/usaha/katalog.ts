import { type Env } from "../dasar/env";
import { isMissingColumn, shopText, shopMoney } from "./dasar";
import { safeImageUrl, sanitizeKasirStyle } from "./tampilan-kasir";

export const SHOPS_MAX_PER_USER = 5;
export const USAHA_AI_MOVED = "Fitur AI Usahaku sekarang memakai AI-mu sendiri (Claude/ChatGPT lewat Hubungkan ke AI). Muat ulang halaman.";
export const SHOP_PRODUCTS_MAX = 500;
export const shopsTableMissing = (error: unknown) => error instanceof Error && /no such table: shops/.test(error.message);
const SHOP_COLUMNS = "id, name, tagline, description, emoji, products_json, plan_json, contact_wa, payment_note, area, link_url, promoted_at, created_at, updated_at";
export const styleColumnMissing = (error: unknown) => error instanceof Error && /no such column: style_json/.test(error.message);
const hookColumnMissing = (error: unknown) => error instanceof Error && /no such column: hook_/.test(error.message);

const SHOP_COLUMN_SETS = [
  `${SHOP_COLUMNS}, style_json, hook_account_id, hook_last_at, CASE WHEN hook_hash IS NULL THEN 0 ELSE 1 END AS hook_on, catalog_synced_at, kind, channels_json`,
  `${SHOP_COLUMNS}, style_json, hook_account_id, hook_last_at, CASE WHEN hook_hash IS NULL THEN 0 ELSE 1 END AS hook_on, catalog_synced_at`,
  `${SHOP_COLUMNS}, style_json, hook_account_id, hook_last_at, CASE WHEN hook_hash IS NULL THEN 0 ELSE 1 END AS hook_on`,
  `${SHOP_COLUMNS}, style_json`,
  SHOP_COLUMNS,
];

export const selectShops = async (env: Env, userId: string, where = "", binds: unknown[] = []) => {
  for (const [k, cols] of SHOP_COLUMN_SETS.entries()) {
    try {
      return (await env.DB.prepare(`SELECT ${cols} FROM shops WHERE user_id = ?${where} ORDER BY created_at DESC LIMIT ?`).bind(userId, ...binds, SHOPS_MAX_PER_USER).all<Record<string, unknown>>()).results ?? [];
    } catch (e) {
      if (k === SHOP_COLUMN_SETS.length - 1 || !(isMissingColumn(e))) throw e;
    }
  }
  return [];
};

export type ShopProduct = { name: string; price: number; unit: string; group?: string; resellerPrice?: number; image?: string; sku?: string; barcode?: string; base?: string; variant?: string };
const productCode = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[^\x21-\x7e]/g, "").replace(/[<>"]/g, "").slice(0, max) : "");
const productImage = (v: unknown) => { const u = typeof v === "string" && /^https:\/\//i.test(v.trim()) ? safeImageUrl(v) : ""; return u.startsWith("https://") ? u : ""; };

export const keepProductExtras = (next: ShopProduct[], old: ShopProduct[]) => {
  const key = (p: ShopProduct) => `${p.group ?? ""}|${p.name}`.toLowerCase();
  const prev = new Map(old.map((p) => [key(p), p]));
  return next.map((p) => {
    const o = prev.get(key(p));
    if (!o) return p;
    return {
      ...p,
      ...(!p.image && o.image ? { image: o.image } : {}),
      ...(!p.sku && o.sku ? { sku: o.sku } : {}),
      ...(!p.barcode && o.barcode ? { barcode: o.barcode } : {}),
      ...(!p.variant && o.base && o.variant ? { base: o.base, variant: o.variant } : {}),
    };
  });
};

export const sanitizeShopProducts = (raw: unknown): ShopProduct[] =>
  (Array.isArray(raw) ? raw : [])
    .map((p) => (p && typeof p === "object" ? (p as Record<string, unknown>) : {}))
    .map((p) => {
      const group = shopText(p.group, 40);
      const reseller = p.resellerPrice === undefined || p.resellerPrice === null || p.resellerPrice === "" ? null : shopMoney(p.resellerPrice);
      const image = productImage(p.image);
      const sku = productCode(p.sku, 40);
      const barcode = productCode(p.barcode, 48);
      const base = shopText(p.base, 60);
      const variant = shopText(p.variant, 40);
      return { name: shopText(p.name, 80), price: shopMoney(p.price) ?? 0, unit: shopText(p.unit, 24), ...(group ? { group } : {}), ...(reseller !== null && reseller > 0 ? { resellerPrice: reseller } : {}), ...(image ? { image } : {}), ...(sku ? { sku } : {}), ...(barcode ? { barcode } : {}), ...(base && variant ? { base, variant } : {}) };
    })
    .filter((p) => p.name)
    .slice(0, SHOP_PRODUCTS_MAX);

type ShopPlan = { modal: number | null; waktu: string; perBulan: [number, number] | null; alasan: string[]; langkah: string[]; pembeli: string; cariDi: string };

const sanitizeShopPlan = (raw: unknown): ShopPlan => {
  const p = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => shopText(x, 200)).filter(Boolean).slice(0, 5) : []);
  const pb = Array.isArray(p.perBulan) ? p.perBulan.map(shopMoney) : [];
  return {
    modal: shopMoney(p.modal),
    waktu: shopText(p.waktu, 40),
    perBulan: pb.length === 2 && pb[0] !== null && pb[1] !== null ? ([Math.min(pb[0], pb[1]), Math.max(pb[0], pb[1])] as [number, number]) : null,
    alasan: list(p.alasan),
    langkah: list(p.langkah),
    pembeli: shopText(p.pembeli, 200),
    cariDi: shopText(p.cariDi, 200),
  };
};

const normalizeWa = (v: unknown) => {
  if (typeof v !== "string") return null;
  let d = v.replace(/\D/g, "");
  if (d.startsWith("0")) d = `62${d.slice(1)}`;
  else if (d.startsWith("8")) d = `62${d}`;
  return /^\d{9,15}$/.test(d) ? d : null;
};

const sanitizeShopLink = (v: unknown): { ok: true; url: string | null } | { ok: false; error: string } => {
  if (v === null || v === "") return { ok: true, url: null };
  if (typeof v !== "string") return { ok: false, error: "Tautan tidak valid." };
  let u: URL;
  try { u = new URL(v.trim()); } catch { return { ok: false, error: "Tautan tidak valid. Contoh: https://shopee.co.id/tokomu" }; }
  if (u.protocol !== "https:" || u.username || u.password || u.href.length > 300) return { ok: false, error: "Tautan harus diawali https:// (maks 300 karakter)." };
  if (/\/(studio|editor|admin|dashboard)(\/|$)/i.test(u.pathname) || /[?&](sessionId|session|token|key)=/i.test(u.search)) {
    return { ok: false, error: "Ini sepertinya tautan editor/admin — pembeli tidak bisa membukanya. Pakai tautan publik tokomu." };
  }
  return { ok: true, url: u.href };
};

type ShopFields = Partial<{ name: string; tagline: string | null; description: string | null; emoji: string | null; products_json: string; plan_json: string | null; contact_wa: string | null; payment_note: string | null; area: string | null; link_url: string | null; style_json: string | null; kind: string | null; channels_json: string | null }>;

export const sanitizeShopFields = (raw: Record<string, unknown>, creating: boolean): { ok: true; fields: ShopFields } | { ok: false; error: string } => {
  const f: ShopFields = {};
  if (raw.name !== undefined || creating) {
    const n = shopText(raw.name, 40);
    if (!n) return { ok: false, error: "Nama usaha wajib diisi." };
    f.name = n;
  }
  if (raw.tagline !== undefined) f.tagline = shopText(raw.tagline, 80) || null;
  if (raw.description !== undefined) f.description = shopText(raw.description, 300) || null;
  if (raw.emoji !== undefined) f.emoji = shopText(raw.emoji, 8) || null;
  if (raw.products !== undefined) {
    if (!Array.isArray(raw.products) || raw.products.length > SHOP_PRODUCTS_MAX) return { ok: false, error: `Produk maksimal ${SHOP_PRODUCTS_MAX}.` };
    const products = sanitizeShopProducts(raw.products);
    for (const [k, label] of [["barcode", "Barcode"], ["sku", "SKU"]] as const) {
      const seen = new Map<string, string>();
      for (const p of products) {
        const v = p[k]?.toLowerCase();
        if (!v) continue;
        if (seen.has(v)) return { ok: false, error: `${label} ${p[k]} dipakai dua produk: ${seen.get(v)} dan ${p.name}.` };
        seen.set(v, p.name);
      }
    }
    f.products_json = JSON.stringify(products);
  }
  if (raw.plan !== undefined) f.plan_json = raw.plan === null ? null : JSON.stringify(sanitizeShopPlan(raw.plan));
  if (raw.contact_wa !== undefined) {
    if (raw.contact_wa === null || raw.contact_wa === "") f.contact_wa = null;
    else {
      const wa = normalizeWa(raw.contact_wa);
      if (!wa) return { ok: false, error: "Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890" };
      f.contact_wa = wa;
    }
  }
  if (raw.payment_note !== undefined) {
    const n = shopText(raw.payment_note, 120);
    if (/\b(pin|password|kata sandi|otp|cvv)\b/i.test(n)) return { ok: false, error: "Jangan tulis PIN, password, OTP, atau CVV di sini." };
    f.payment_note = n || null;
  }
  if (raw.area !== undefined) f.area = shopText(raw.area, 60) || null;
  if (raw.link_url !== undefined) {
    const l = sanitizeShopLink(raw.link_url);
    if (!l.ok) return l;
    f.link_url = l.url;
  }
  if (raw.style !== undefined && !creating) f.style_json = raw.style === null ? null : JSON.stringify(sanitizeKasirStyle(raw.style));
  if (raw.kind !== undefined && !creating) f.kind = (SHOP_KINDS as readonly string[]).includes(raw.kind as string) ? (raw.kind as string) : null;
  if (raw.channels !== undefined && !creating) f.channels_json = raw.channels === null ? null : JSON.stringify(sanitizeShopChannels(raw.channels));
  if (creating && f.products_json === undefined) f.products_json = "[]";
  return { ok: true, fields: f };
};

const SHOP_KINDS = ["kuliner", "online", "kelontong", "jasa", "kue", "topup", "dropship", "fotokopi", "sewa", "tani", "freelance", "pinjaman", "lainnya"] as const;
type ShopChannels = { langsung: string[]; marketplace: string[] };

const sanitizeShopChannels = (raw: unknown): ShopChannels => {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const list = (v: unknown) => (Array.isArray(v) ? [...new Set(v.map((x) => shopText(x, 24)).filter(Boolean))].slice(0, 12) : []);
  return { langsung: list(r.langsung), marketplace: list(r.marketplace) };
};

export type PriceUpdate = { i?: unknown; name?: unknown; group?: unknown; price?: unknown };

export const applyPriceUpdates = (old: ShopProduct[], updates: PriceUpdate[]) => {
  const norm = (v: unknown) => (typeof v === "string" ? shopText(v, 80).toLowerCase() : "");
  const next = old.map((p) => ({ ...p }));
  let updated = 0, unchanged = 0;
  const notFound: string[] = [], invalid: string[] = [], ambiguous: string[] = [];
  for (const u of updates.slice(0, SHOP_PRODUCTS_MAX * 2)) {
    const label = `${typeof u.group === "string" ? `${u.group} · ` : ""}${typeof u.name === "string" ? u.name : `#${String(u.i)}`}`.slice(0, 80);
    const price = shopMoney(u.price);
    if (!price || price < 1) { invalid.push(label); continue; }
    let idx = Number.isInteger(u.i) && (u.i as number) >= 0 && (u.i as number) < next.length ? (u.i as number) : -1;
    if (idx >= 0 && u.name !== undefined && norm(u.name) !== next[idx].name.toLowerCase()) idx = -1;
    if (idx < 0 && u.name !== undefined) {
      const hasGroup = typeof u.group === "string" && u.group.trim() !== "";
      const hits = next.map((p, k) => ({ p, k })).filter(({ p }) => p.name.toLowerCase() === norm(u.name) && (!hasGroup || (p.group ?? "").toLowerCase() === norm(u.group)));
      if (hits.length > 1) { ambiguous.push(label); continue; }
      idx = hits[0]?.k ?? -1;
    }
    if (idx < 0) { notFound.push(label); continue; }
    if (next[idx].price === price) { unchanged++; continue; }
    next[idx].price = price;
    updated++;
  }
  return { next, updated, unchanged, notFound: notFound.slice(0, 50), invalid: invalid.slice(0, 50), ambiguous: ambiguous.slice(0, 50) };
};
