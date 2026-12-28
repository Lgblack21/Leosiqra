import { type Env } from "../dasar/env";
import { type McpAuth, McpToolError, type McpToolDef } from "./dasar";
import { selectShops, sanitizeShopProducts, sanitizeShopFields, SHOPS_MAX_PER_USER } from "../usaha/katalog";
import { parseKasirStyle, KASIR_THEMES, KASIR_LAYOUTS, KASIR_CARDS } from "../usaha/tampilan-kasir";
import { generateId, nowIso } from "../dasar/umum";

export const mcpShopRow = async (env: Env, auth: McpAuth, shopId: unknown) => {
  if (typeof shopId !== "string" || !/^[0-9a-f-]{36}$/i.test(shopId)) throw new McpToolError("shop_id tidak valid — ambil dari list_shops.");
  const rows = await selectShops(env, auth.userId, " AND id = ?", [shopId]);
  if (!rows[0]) throw new McpToolError("Usaha tidak ditemukan.");
  return rows[0];
};

export const mcpShopProducts = (r: Record<string, unknown>) => { try { return sanitizeShopProducts(JSON.parse(String(r.products_json ?? "[]"))); } catch { return []; } };

export const mcpListShops: McpToolDef["run"] = async (env, auth) => {
  const rows = await selectShops(env, auth.userId);
  const data = rows.map((r) => {
    const products = mcpShopProducts(r);
    const { customHtml, ...style } = parseKasirStyle(r.style_json);
    return { shop_id: r.id, name: r.name, tagline: r.tagline ?? null, products: products.length, categories: [...new Set(products.map((p) => p.group).filter(Boolean))], website: r.link_url ?? null, kasir_style: { ...style, has_custom_html: customHtml.length > 0 } };
  });
  return {
    data: {
      shops: data,
      kasir_style_options: {
        theme: KASIR_THEMES, layout: KASIR_LAYOUTS, columns: [2, 3, 4], card: KASIR_CARDS, header: ["besar", "ringkas"], strukSide: ["kanan", "kiri"],
        size: ["normal", "besar"], browse: ["katalog", "gulir"], buyer: ["opsional", "wajib"], mode: ["bawaan", "bebas"],
        booleans: ["showUnit", "showStats", "showSearch", "showRecent"], text: ["greeting (≤80)", "receiptFooter (≤120)"],
        images: "logoUrl & categoryImages: https atau data:image (≤8.000 karakter/gambar, total ≤150.000) — lewat set_kasir_style atau set_catalog_images",
      },
    },
    summary: `${data.length} usaha`,
  };
};

export const mcpGetShop: McpToolDef["run"] = async (env, auth, args) => {
  const r = await mcpShopRow(env, auth, args.shop_id);
  return { data: { shop_id: r.id, name: r.name, tagline: r.tagline ?? null, website: r.link_url ?? null, products: mcpShopProducts(r).map((p, i) => ({ i, ...p })), kasir_style: parseKasirStyle(r.style_json) }, summary: `usaha ${String(r.name).slice(0, 40)}` };
};

const MCP_SHOP_INFO_KEYS = ["name", "tagline", "description", "emoji", "contact_wa", "payment_note", "area", "link_url", "plan"] as const;

const mcpShopInfo = (args: Record<string, unknown>, creating: boolean) => {
  const raw: Record<string, unknown> = {};
  for (const k of MCP_SHOP_INFO_KEYS) if (args[k] !== undefined) raw[k] = args[k];
  if (creating && args.products !== undefined) raw.products = Array.isArray(args.products) ? args.products : [];
  const parsed = sanitizeShopFields(raw, creating);
  if (!parsed.ok) throw new McpToolError(parsed.error);
  return parsed.fields;
};

export const mcpCreateShop: McpToolDef["run"] = async (env, auth, args) => {
  const f = mcpShopInfo(args, true);
  const id = generateId();
  const now = nowIso();
  const res = await env.DB.prepare(
    `INSERT INTO shops (id, user_id, name, tagline, description, emoji, products_json, plan_json, contact_wa, payment_note, area, link_url, created_at, updated_at)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM shops WHERE user_id = ?) < ?`
  ).bind(id, auth.userId, f.name!, f.tagline ?? null, f.description ?? null, f.emoji ?? null, f.products_json!, f.plan_json ?? null, f.contact_wa ?? null, f.payment_note ?? null, f.area ?? null, f.link_url ?? null, now, now, auth.userId, SHOPS_MAX_PER_USER).run();
  if (!res.meta.changes) throw new McpToolError(`Maksimal ${SHOPS_MAX_PER_USER} usaha. Hapus salah satu dulu di aplikasi.`);
  return { data: { ok: true, shop_id: id, name: f.name }, summary: `usaha baru ${String(f.name).slice(0, 40)}` };
};

export const mcpUpdateShop: McpToolDef["run"] = async (env, auth, args) => {
  const r = await mcpShopRow(env, auth, args.shop_id);
  const entries = Object.entries(mcpShopInfo(args, false));
  if (!entries.length) throw new McpToolError("Tidak ada yang diubah.");
  await env.DB.prepare(`UPDATE shops SET ${entries.map(([k]) => `${k} = ?`).join(", ")}, updated_at = ? WHERE id = ? AND user_id = ?`)
    .bind(...entries.map(([, v]) => v), nowIso(), r.id, auth.userId).run();
  return { data: { ok: true, shop_id: r.id, changed: entries.map(([k]) => k) }, summary: `info usaha ${String(r.name).slice(0, 30)}: ${entries.map(([k]) => k).join(", ")}`.slice(0, 120) };
};
