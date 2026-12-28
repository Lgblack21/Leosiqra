import { type McpToolDef, McpToolError } from "./dasar";
import { mcpShopRow, mcpShopProducts } from "./usaha";
import {
  SHOP_PRODUCTS_MAX,
  sanitizeShopProducts,
  type ShopProduct,
  applyPriceUpdates,
  type PriceUpdate,
  keepProductExtras,
} from "../usaha/katalog";
import { nowIso } from "../dasar/umum";
import { isMissingColumn } from "../usaha/dasar";

export const mcpSyncShopCatalog: McpToolDef["run"] = async (env, auth, args) => {
  const r = await mcpShopRow(env, auth, args.shop_id);
  if (!Array.isArray(args.products) || !args.products.length) throw new McpToolError("products wajib: SELURUH daftar produk dari website [{ name, price, group, unit? }].");
  if (args.products.length > SHOP_PRODUCTS_MAX) throw new McpToolError(`Maksimal ${SHOP_PRODUCTS_MAX} produk — pilih kategori yang paling penting.`);
  const incoming = sanitizeShopProducts(args.products).filter((p) => p.price > 0);
  if (!incoming.length) throw new McpToolError("Tidak ada produk valid (name & price Rupiah > 0).");
  const old = mcpShopProducts(r);
  const key = (p: ShopProduct) => `${p.group ?? ""}|${p.name}`.toLowerCase();
  const inMap = new Map(incoming.map((p) => [key(p), p]));
  const oldKeys = new Set(old.map(key));
  const label = (p: ShopProduct) => `${p.group ? `${p.group} · ` : ""}${p.name}`;
  const changes: { produk: string; dari: number; jadi: number }[] = [];
  const removed: string[] = [];
  const next: ShopProduct[] = [];
  for (const p of old) {
    const n = inMap.get(key(p));
    if (!n) { removed.push(label(p)); continue; }
    if (n.price !== p.price) changes.push({ produk: label(p), dari: p.price, jadi: n.price });
    next.push({ ...p, price: n.price, ...(n.unit ? { unit: n.unit } : {}), ...(n.image ? { image: n.image } : {}) });
  }
  const added = incoming.filter((p) => !oldKeys.has(key(p)));
  for (const a of added) {
    const at = a.group ? next.map((p) => p.group ?? "").lastIndexOf(a.group) : -1;
    if (at >= 0) next.splice(at + 1, 0, a); else next.push(a);
  }
  const preview = { tambah: added.map(label).slice(0, 60), hapus: removed.slice(0, 60), harga_berubah: changes.slice(0, 60), total_sebelum: old.length, total_sesudah: Math.min(next.length, SHOP_PRODUCTS_MAX) };
  const large = removed.length > 5 && removed.length > old.length * 0.3;
  if (args.apply !== true) {
    return {
      data: { ok: true, applied: false, ...preview, ...(large ? { peringatan: `Akan menghapus ${removed.length} dari ${old.length} produk — pastikan SEMUA halaman website sudah terbaca; untuk tetap menyimpan kirim allow_large_removal: true.` } : {}), langkah: "Tunjukkan ringkasan ini ke pengguna. Kalau setuju, panggil lagi dengan apply: true." },
      summary: `pratinjau sinkron ${String(r.name).slice(0, 30)}: +${added.length} -${removed.length} ~${changes.length}`,
    };
  }
  if (large && args.allow_large_removal !== true) throw new McpToolError(`Ditahan: akan menghapus ${removed.length} dari ${old.length} produk. Pastikan semua halaman website terbaca, lalu kirim ulang dengan allow_large_removal: true kalau pengguna setuju.`);
  const now = nowIso();
  const body = JSON.stringify(next.slice(0, SHOP_PRODUCTS_MAX));
  try { await env.DB.prepare("UPDATE shops SET products_json = ?, catalog_synced_at = ?, updated_at = ? WHERE id = ? AND user_id = ?").bind(body, now, now, r.id, auth.userId).run(); }
  catch (e) { if (!isMissingColumn(e)) throw e; await env.DB.prepare("UPDATE shops SET products_json = ?, updated_at = ? WHERE id = ? AND user_id = ?").bind(body, now, r.id, auth.userId).run(); }
  return { data: { ok: true, applied: true, ...preview, catatan: "Penjualan yang sudah tercatat tidak terpengaruh." }, summary: `sinkron katalog ${String(r.name).slice(0, 30)}: +${added.length} -${removed.length} ~${changes.length}` };
};

export const mcpUpdateShopPrices: McpToolDef["run"] = async (env, auth, args) => {
  const r = await mcpShopRow(env, auth, args.shop_id);
  if (!Array.isArray(args.prices) || !args.prices.length) throw new McpToolError("prices wajib: [{ i, price }] atau [{ name, group, price }] — ambil i dari get_shop.");
  const res = applyPriceUpdates(mcpShopProducts(r), args.prices as PriceUpdate[]);
  if (res.updated) {
    const now = nowIso();
    try {
      await env.DB.prepare("UPDATE shops SET products_json = ?, catalog_synced_at = ?, updated_at = ? WHERE id = ? AND user_id = ?").bind(JSON.stringify(res.next), now, now, r.id, auth.userId).run();
    } catch (e) {
      if (!isMissingColumn(e)) throw e;
      await env.DB.prepare("UPDATE shops SET products_json = ?, updated_at = ? WHERE id = ? AND user_id = ?").bind(JSON.stringify(res.next), now, r.id, auth.userId).run();
    }
  }
  return {
    data: { ok: true, shop_id: r.id, updated: res.updated, unchanged: res.unchanged, ...(res.notFound.length ? { not_found: res.notFound, note: "Produk ini tidak ada di katalog — TIDAK ditambahkan. Pakai set_shop_products kalau memang mau menambah." } : {}), ...(res.invalid.length ? { invalid_price: res.invalid } : {}), ...(res.ambiguous.length ? { ambiguous: res.ambiguous, ambiguous_note: "Nama ada di beberapa kategori — kirim ulang dengan group atau i." } : {}) },
    summary: `harga ${String(r.name).slice(0, 30)}: ${res.updated} diubah, ${res.notFound.length} tidak ketemu`,
  };
};

export const mcpSetShopProducts: McpToolDef["run"] = async (env, auth, args) => {
  const r = await mcpShopRow(env, auth, args.shop_id);
  if (!Array.isArray(args.products) || !args.products.length) throw new McpToolError("products wajib berisi minimal 1 produk.");
  if (args.products.length > SHOP_PRODUCTS_MAX) throw new McpToolError(`Maksimal ${SHOP_PRODUCTS_MAX} produk.`);
  const incoming = sanitizeShopProducts(args.products).filter((p) => p.price > 0);
  if (!incoming.length) throw new McpToolError("Tidak ada produk valid (nama & harga Rupiah > 0).");
  const key = (p: ShopProduct) => `${p.group ?? ""}|${p.name}`.toLowerCase();
  const old = mcpShopProducts(r);
  const products = keepProductExtras(args.mode === "append"
    ? [...old.map((p) => incoming.find((x) => key(x) === key(p)) ?? p), ...incoming.filter((x) => !old.some((p) => key(p) === key(x)))].slice(0, SHOP_PRODUCTS_MAX)
    : incoming, old);
  await env.DB.prepare("UPDATE shops SET products_json = ?, updated_at = ? WHERE id = ? AND user_id = ?").bind(JSON.stringify(products), nowIso(), r.id, auth.userId).run();
  return { data: { ok: true, shop_id: r.id, products: products.length }, summary: `katalog ${String(r.name).slice(0, 30)}: ${products.length} produk` };
};
