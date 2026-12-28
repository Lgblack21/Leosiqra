import { type McpToolDef, McpToolError } from "./dasar";
import { mcpShopRow, mcpShopProducts } from "./usaha";
import { parseKasirStyle, sanitizeKasirStyle, KASIR_HTML_MAX, KASIR_IMAGES_MAX, safeImageUrl } from "../usaha/tampilan-kasir";
import { nowIso } from "../dasar/umum";
import { shopText } from "../usaha/dasar";

export const mcpSetKasirStyle: McpToolDef["run"] = async (env, auth, args) => {
  const r = await mcpShopRow(env, auth, args.shop_id);
  if (!("style_json" in r)) throw new McpToolError("Tampilan kasir belum aktif di server (pembaruan database belum dijalankan).");
  const cur = parseKasirStyle(r.style_json);
  const input: Record<string, unknown> = { ...args };
  if (args.categoryImages && typeof args.categoryImages === "object" && !Array.isArray(args.categoryImages)) {
    const merged: Record<string, unknown> = { ...cur.categoryImages };
    for (const [k, v] of Object.entries(args.categoryImages as Record<string, unknown>)) { if (v === "" || v === null) delete merged[k]; else merged[k] = v; }
    input.categoryImages = merged;
  }
  const next = sanitizeKasirStyle(input, cur);
  await env.DB.prepare("UPDATE shops SET style_json = ?, updated_at = ? WHERE id = ? AND user_id = ?").bind(JSON.stringify(next), nowIso(), r.id, auth.userId).run();
  const { customHtml, ...shown } = next;
  return { data: { ok: true, shop_id: r.id, kasir_style: { ...shown, has_custom_html: customHtml.length > 0 } }, summary: `tampilan kasir ${String(r.name).slice(0, 30)}: ${next.theme}/${next.layout}` };
};

export const mcpSetKasirTemplate: McpToolDef["run"] = async (env, auth, args) => {
  const r = await mcpShopRow(env, auth, args.shop_id);
  if (!("style_json" in r)) throw new McpToolError("Tampilan kasir belum aktif di server.");
  if (typeof args.html !== "string" || !args.html.trim()) throw new McpToolError("html wajib diisi.");
  if (args.html.length > KASIR_HTML_MAX) throw new McpToolError(`html maksimal ${KASIR_HTML_MAX} karakter.`);
  const next = sanitizeKasirStyle({ mode: "bebas", customHtml: args.html }, parseKasirStyle(r.style_json));
  await env.DB.prepare("UPDATE shops SET style_json = ?, updated_at = ? WHERE id = ? AND user_id = ?").bind(JSON.stringify(next), nowIso(), r.id, auth.userId).run();
  return { data: { ok: true, shop_id: r.id, mode: "bebas", length: next.customHtml.length }, summary: `desain kasir bebas ${String(r.name).slice(0, 30)} (${next.customHtml.length} karakter)` };
};

export const mcpSetCatalogImages: McpToolDef["run"] = async (env, auth, args) => {
  const r = await mcpShopRow(env, auth, args.shop_id);
  if (!("style_json" in r)) throw new McpToolError("Tampilan kasir belum aktif di server.");
  const cur = parseKasirStyle(r.style_json);
  const images = { ...cur.categoryImages };
  const rejected: string[] = [];
  for (const c of Array.isArray(args.categories) ? args.categories.slice(0, KASIR_IMAGES_MAX) : []) {
    const o = c && typeof c === "object" ? (c as Record<string, unknown>) : {};
    const group = shopText(o.group, 40);
    if (!group) continue;
    if (o.image_url === "" || o.image_url === null) { delete images[group]; continue; }
    const u = safeImageUrl(o.image_url);
    if (u) images[group] = u; else rejected.push(group);
  }
  let logoUrl = cur.logoUrl;
  if (args.logo_url !== undefined) {
    logoUrl = args.logo_url === "" || args.logo_url === null ? "" : safeImageUrl(args.logo_url);
    if (args.logo_url && !logoUrl) rejected.push("logo");
  }
  const next = sanitizeKasirStyle({ logoUrl, categoryImages: images }, cur);
  await env.DB.prepare("UPDATE shops SET style_json = ?, updated_at = ? WHERE id = ? AND user_id = ?").bind(JSON.stringify(next), nowIso(), r.id, auth.userId).run();
  const dropped = Object.keys(images).filter((g) => !(g in next.categoryImages) && !rejected.includes(g));
  const groups = new Set(mcpShopProducts(r).map((p) => p.group).filter(Boolean));
  const unknown = Object.keys(next.categoryImages).filter((g) => !groups.has(g));
  return {
    data: { ok: true, shop_id: r.id, logo_url: next.logoUrl || null, category_images: next.categoryImages, ...(rejected.length ? { rejected_invalid: rejected, rule: "https publik atau data:image ≤8.000 karakter" } : {}), ...(dropped.length ? { dropped_total_limit: dropped } : {}), ...(unknown.length ? { warning_unknown_categories: unknown } : {}) },
    summary: `gambar katalog ${String(r.name).slice(0, 30)}: ${Object.keys(next.categoryImages).length} kategori${next.logoUrl ? " + logo" : ""}`,
  };
};
