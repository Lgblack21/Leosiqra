import { type Env } from "../dasar/env";
import { generateId, nowIso, todayWIB } from "../dasar/umum";
import { SALE_LINES_MAX, shopText, shopMoney } from "./dasar";
import { stockTableMissing } from "./stok-balik";
import { json, parseJson } from "../dasar/http";
import { isRealDateStr } from "../dasar/masukan";

export const STOCK_NOT_READY = "Stok bahan belum aktif (menunggu pembaruan database). Coba lagi nanti.";
export const STOCK_MAX_MATERIALS = 500;
export const r3 = (n: number) => Math.round(n * 1000) / 1000;
export const stockNum = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= 1e9 ? r3(v) : null);
export type StockMoveInput = { materialId: string; qty: number; kind: "awal" | "beli" | "masuk" | "pakai" | "jual"; key: string; cost?: number | null; note?: string | null; byName?: string | null; byStaffId?: string };
let stockStaffIdCol: { ok: boolean; at: number } | null = null;

const stockStaffIdReady = async (env: Env) => {
  if (stockStaffIdCol && (stockStaffIdCol.ok || Date.now() - stockStaffIdCol.at < 60_000)) return stockStaffIdCol.ok;
  let ok = false;
  try {
    await env.DB.prepare("SELECT by_staff_id FROM shop_stock_moves LIMIT 0").all();
    ok = true;
  } catch (e) {
    if (!(e instanceof Error && /no such column/i.test(e.message))) throw e;
  }
  stockStaffIdCol = { ok, at: Date.now() };
  return ok;
};

export const stockMoveStatements = (env: Env, ownerId: string, shopId: string, m: StockMoveInput, date: string, txId?: string, ref: "transactions" | "shop_entries" = "transactions") => {
  const id = generateId();
  const now = nowIso();
  const sid = typeof m.byStaffId === "string";
  const refCheck = ref === "shop_entries" ? "EXISTS (SELECT 1 FROM shop_entries WHERE id = ? AND owner_id = ?)" : "EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)";
  return [
    env.DB.prepare(
      `INSERT OR IGNORE INTO shop_stock_moves (id, owner_id, shop_id, material_id, kind, qty, cost, note, ref_tx_id, ref_key, by_name, date, created_at${sid ? ", by_staff_id" : ""})
       SELECT ?, ?, ?, id, ?, ?, ?, ?, ?, ?, ?, ?, ?${sid ? ", ?" : ""} FROM shop_materials WHERE id = ? AND owner_id = ? AND shop_id = ? AND archived_at IS NULL${txId ? ` AND ${refCheck}` : ""}`
    ).bind(id, ownerId, shopId, m.kind, m.qty, m.cost ?? null, m.note ?? null, txId ?? null, m.key, m.byName ?? null, date, now, ...(sid ? [m.byStaffId] : []), m.materialId, ownerId, shopId, ...(txId ? [txId, ownerId] : [])),
    env.DB.prepare("UPDATE shop_materials SET stock = ROUND(stock + ?, 3), updated_at = ? WHERE id = ? AND owner_id = ? AND EXISTS (SELECT 1 FROM shop_stock_moves WHERE id = ?)").bind(m.qty, now, m.materialId, ownerId, id),
  ];
};

export const parseRecipe = (raw: string | null) => {
  try {
    const v = JSON.parse(raw ?? "[]");
    return (Array.isArray(v) ? v : []).filter((x) => x && typeof x.m === "string" && typeof x.q === "number" && x.q > 0).map((x) => ({ m: String(x.m), q: Number(x.q) }));
  } catch { return []; }
};

export const saleStockMoves = async (env: Env, ownerId: string, shopId: string, items: { key?: string; qty: number }[], saleKey: string, byName?: string): Promise<StockMoveInput[]> => {
  const keys = [...new Set(items.map((i) => i.key ?? "").filter(Boolean))].slice(0, SALE_LINES_MAX);
  if (!keys.length) return [];
  try {
    const rows = (await env.DB.prepare(`SELECT product_key, items_json FROM shop_recipes WHERE shop_id = ? AND owner_id = ? AND product_key IN (${keys.map(() => "?").join(",")})`).bind(shopId, ownerId, ...keys).all<{ product_key: string; items_json: string }>()).results ?? [];
    const need = new Map<string, number>();
    for (const row of rows) {
      const sold = items.filter((i) => i.key === row.product_key).reduce((a, i) => a + i.qty, 0);
      for (const it of parseRecipe(row.items_json)) need.set(it.m, r3((need.get(it.m) ?? 0) + it.q * sold));
    }
    return [...need].filter(([, q]) => q > 0).map(([materialId, q]) => ({ materialId, qty: -q, kind: "jual" as const, key: `sale:${saleKey}:${materialId}`, byName: byName ?? null }));
  } catch (e) {
    if (stockTableMissing(e)) return [];
    throw e;
  }
};

type MaterialRow = { id: string; shop_id: string; name: string; unit: string; stock: number; min_stock: number | null; archived_at: string | null };

export const listMaterials = async (env: Env, ownerId: string, shopIds: string[], withArchived: boolean) => {
  if (!shopIds.length) return [] as MaterialRow[];
  try {
    return (await env.DB.prepare(`SELECT id, shop_id, name, unit, stock, min_stock, archived_at FROM shop_materials WHERE owner_id = ? AND shop_id IN (${shopIds.map(() => "?").join(",")})${withArchived ? "" : " AND archived_at IS NULL"} ORDER BY name COLLATE NOCASE`).bind(ownerId, ...shopIds).all<MaterialRow>()).results ?? [];
  } catch (e) {
    if (stockTableMissing(e)) return [] as MaterialRow[];
    throw e;
  }
};

export const saleItems = (raw: unknown) => (Array.isArray(raw) ? raw : []).slice(0, SALE_LINES_MAX)
  .map((x) => (x && typeof x === "object" ? (x as Record<string, unknown>) : {}))
  .map((x) => ({ name: shopText(x.name, 80), price: shopMoney(x.price) ?? 0, qty: Number.isInteger(x.qty) && (x.qty as number) >= 1 && (x.qty as number) <= 9999 ? (x.qty as number) : 1, key: typeof x.key === "string" ? x.key.slice(0, 170) : "" }))
  .filter((x) => x.name);

export const expenseStockInput = async (env: Env, ownerId: string, shopId: string, raw: unknown) => {
  if (raw === undefined || raw === null) return null;
  const v = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const qty = stockNum(v.qty);
  if (typeof v.material_id !== "string" || !qty || qty <= 0) return "Isi jumlah bahan yang masuk ke stok.";
  try {
    const m = await env.DB.prepare("SELECT id FROM shop_materials WHERE id = ? AND owner_id = ? AND shop_id = ? AND archived_at IS NULL").bind(v.material_id, ownerId, shopId).first();
    if (!m) return "Bahan stok tidak ditemukan.";
  } catch (e) {
    if (stockTableMissing(e)) return STOCK_NOT_READY;
    throw e;
  }
  return { materialId: v.material_id, qty };
};

export async function handleShopStock(request: Request, env: Env, userId: string, shop: { id: string; name: string }, sub: string[], staff?: { id: string; name: string }) {
  try {
    const [what, mid, act] = sub;
    const byName = staff?.name ?? null;
    const sidReady = staff ? await stockStaffIdReady(env) : false;
    const byStaffId = staff && sidReady ? staff.id : undefined;
    if (what === "moves" && mid && act === "revert" && request.method === "POST") {
      const mv = await env.DB.prepare(`SELECT id, material_id, kind, qty, ref_tx_id, by_name, date, reverted_at${sidReady ? ", by_staff_id" : ""} FROM shop_stock_moves WHERE id = ? AND owner_id = ? AND shop_id = ?`).bind(mid, userId, shop.id).first<{ id: string; material_id: string; kind: string; qty: number; ref_tx_id: string | null; by_name: string | null; date: string; reverted_at: string | null; by_staff_id?: string | null }>();
      if (!mv) return json({ error: "Catatan stok tidak ditemukan." }, { status: 404 });
      if (mv.reverted_at) return json({ error: "Catatan ini sudah dibatalkan." }, { status: 409 });
      if (mv.ref_tx_id) return json({ error: "Catatan ini dari penjualan/biaya — batalkan dengan menghapus transaksinya (stok ikut kembali)." }, { status: 400 });
      const ownMove = mv.by_staff_id ? mv.by_staff_id === staff?.id : mv.by_name === staff?.name;
      if (staff && (!ownMove || mv.date !== todayWIB())) return json({ error: "Akun tim hanya bisa membatalkan catatannya sendiri hari ini." }, { status: 403 });
      const later = await env.DB.prepare("SELECT 1 FROM shop_stock_moves WHERE material_id = ? AND owner_id = ? AND kind = 'opname' AND reverted_at IS NULL AND id != ? AND created_at > (SELECT created_at FROM shop_stock_moves WHERE id = ?) LIMIT 1").bind(mv.material_id, userId, mv.id, mv.id).first();
      if (later) return json({ error: "Sudah ada hitung fisik sesudah catatan ini — betulkan angkanya lewat Ubah › Stok sekarang." }, { status: 409 });
      const now = nowIso();
      const res = await env.DB.batch([
        env.DB.prepare("UPDATE shop_stock_moves SET reverted_at = ? WHERE id = ? AND owner_id = ? AND reverted_at IS NULL").bind(now, mv.id, userId),
        env.DB.prepare("UPDATE shop_materials SET stock = ROUND(stock - ?, 3), updated_at = ? WHERE id = ? AND owner_id = ? AND EXISTS (SELECT 1 FROM shop_stock_moves WHERE id = ? AND reverted_at = ?)").bind(mv.qty, now, mv.material_id, userId, mv.id, now),
      ]);
      if (!res[0]?.meta.changes) return json({ error: "Catatan ini sudah dibatalkan." }, { status: 409 });
      return json({ ok: true, qty: -mv.qty });
    }
    if (staff && ((what === "materials" && mid) || what === "recipes")) return json({ error: "Hanya pemilik usaha yang bisa mengubah ini." }, { status: 403 });
    if (!what && request.method === "GET") {
      const materials = await listMaterials(env, userId, [shop.id], true);
      const recipes = (await env.DB.prepare("SELECT product_key, items_json FROM shop_recipes WHERE shop_id = ? AND owner_id = ?").bind(shop.id, userId).all<{ product_key: string; items_json: string }>()).results ?? [];
      const moves = (await env.DB.prepare(
        `SELECT id, material_id, kind, qty, cost, note, by_name, date, created_at, reverted_at, CASE WHEN ref_tx_id IS NULL THEN 0 ELSE 1 END AS linked FROM shop_stock_moves WHERE owner_id = ? AND shop_id = ? ORDER BY created_at DESC LIMIT 200`
      ).bind(userId, shop.id).all()).results ?? [];
      const costs = (await env.DB.prepare(
        `SELECT material_id, SUM(cost) AS c, SUM(qty) AS q FROM shop_stock_moves WHERE owner_id = ? AND shop_id = ? AND kind = 'beli' AND reverted_at IS NULL AND cost IS NOT NULL AND qty > 0 GROUP BY material_id`
      ).bind(userId, shop.id).all<{ material_id: string; c: number; q: number }>()).results ?? [];
      const avg = Object.fromEntries(costs.filter((x) => x.q > 0).map((x) => [x.material_id, Math.round((x.c / x.q) * 100) / 100]));
      if (staff) {
        return json({
          materials: materials.filter((m) => !m.archived_at).map((m) => ({ ...m, avg_cost: null })),
          recipes: recipes.map((r) => ({ product_key: r.product_key, items: parseRecipe(r.items_json) })),
          moves: moves.map((m) => ({ ...(m as Record<string, unknown>), cost: null })),
        });
      }
      return json({ materials: materials.map((m) => ({ ...m, avg_cost: avg[m.id] ?? null })), recipes: recipes.map((r) => ({ product_key: r.product_key, items: parseRecipe(r.items_json) })), moves });
    }
    if (what === "materials" && !mid && request.method === "POST") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const name = shopText(raw.name, 60);
      const unit = shopText(raw.unit, 12) || "pcs";
      const stock = stockNum(raw.stock ?? 0);
      const min = raw.min === null || raw.min === undefined || raw.min === "" ? null : stockNum(raw.min);
      if (!name) return json({ error: "Isi nama bahan." }, { status: 400 });
      if (stock === null || stock < 0) return json({ error: "Stok awal tidak valid." }, { status: 400 });
      if (min !== null && min < 0) return json({ error: "Batas minimum tidak valid." }, { status: 400 });
      const id = generateId();
      const now = nowIso();
      const res = await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO shop_materials (id, owner_id, shop_id, name, unit, stock, min_stock, created_at, updated_at)
           SELECT ?, ?, ?, ?, ?, 0, ?, ?, ? WHERE (SELECT COUNT(*) FROM shop_materials WHERE owner_id = ? AND shop_id = ?) < ?
             AND NOT EXISTS (SELECT 1 FROM shop_materials WHERE owner_id = ? AND shop_id = ? AND archived_at IS NULL AND name = ? COLLATE NOCASE)`
        ).bind(id, userId, shop.id, name, unit, min, now, now, userId, shop.id, STOCK_MAX_MATERIALS, userId, shop.id, name),
        ...(stock > 0 ? stockMoveStatements(env, userId, shop.id, { materialId: id, qty: stock, kind: "awal", key: `awal:${id}`, note: "Stok awal", byName, byStaffId }, todayWIB()) : []),
      ]);
      if (!res[0]?.meta.changes) return json({ error: `Bahan "${name}" sudah ada, atau sudah ${STOCK_MAX_MATERIALS} bahan.` }, { status: 409 });
      return json({ ok: true, id }, { status: 201 });
    }
    if (what === "materials" && mid && request.method === "PUT") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const sets: string[] = [];
      const vals: unknown[] = [];
      if (raw.name !== undefined) { const n = shopText(raw.name, 60); if (!n) return json({ error: "Isi nama bahan." }, { status: 400 }); sets.push("name = ?"); vals.push(n); }
      if (raw.unit !== undefined) { sets.push("unit = ?"); vals.push(shopText(raw.unit, 12) || "pcs"); }
      if (raw.min !== undefined) { const n = raw.min === null || raw.min === "" ? null : stockNum(raw.min); if (n !== null && n < 0) return json({ error: "Batas minimum tidak valid." }, { status: 400 }); sets.push("min_stock = ?"); vals.push(n); }
      if (raw.archived !== undefined) { sets.push("archived_at = ?"); vals.push(raw.archived === true ? nowIso() : null); }
      if (!sets.length) return json({ error: "Tidak ada yang diubah." }, { status: 400 });
      const res = await env.DB.prepare(`UPDATE shop_materials SET ${sets.join(", ")}, updated_at = ? WHERE id = ? AND owner_id = ? AND shop_id = ?`).bind(...vals, nowIso(), mid, userId, shop.id).run();
      if (!res.meta.changes) return json({ error: "Bahan tidak ditemukan." }, { status: 404 });
      return json({ ok: true });
    }
    if (what === "moves" && !mid && request.method === "POST") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id : null;
      if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
      const materialId = typeof raw.material_id === "string" ? raw.material_id : "";
      const mat = await env.DB.prepare("SELECT id, stock FROM shop_materials WHERE id = ? AND owner_id = ? AND shop_id = ? AND archived_at IS NULL").bind(materialId, userId, shop.id).first<{ id: string; stock: number }>();
      if (!mat) return json({ error: "Bahan tidak ditemukan." }, { status: 404 });
      const qty = stockNum(raw.qty);
      const note = shopText(raw.note, 80) || null;
      const date = !staff && isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= "2000-01-01" ? raw.date : todayWIB();
      const kind = raw.kind;
      if (kind === "opname") {
        if (qty === null || qty < 0) return json({ error: "Isi hasil hitung stok (0 atau lebih)." }, { status: 400 });
        const id = generateId();
        const now = nowIso();
        const res = await env.DB.batch([
          env.DB.prepare(
            `INSERT OR IGNORE INTO shop_stock_moves (id, owner_id, shop_id, material_id, kind, qty, note, ref_key, by_name, date, created_at${byStaffId ? ", by_staff_id" : ""})
             SELECT ?, ?, ?, id, 'opname', ROUND(? - stock, 3), ?, ?, ?, ?, ?${byStaffId ? ", ?" : ""} FROM shop_materials WHERE id = ? AND owner_id = ? AND shop_id = ?`
          ).bind(id, userId, shop.id, qty, note ?? `Hitung fisik: ${qty}`, `mv:${requestId}`, byName, date, now, ...(byStaffId ? [byStaffId] : []), mat.id, userId, shop.id),
          env.DB.prepare("UPDATE shop_materials SET stock = ?, updated_at = ? WHERE id = ? AND owner_id = ? AND EXISTS (SELECT 1 FROM shop_stock_moves WHERE id = ?)").bind(qty, now, mat.id, userId, id),
        ]);
        if (!res[0]?.meta.changes) return json({ error: "Perubahan stok ini sudah tercatat." }, { status: 409 });
        return json({ ok: true, delta: r3(qty - mat.stock) }, { status: 201 });
      }
      if (kind !== "masuk" && kind !== "pakai") return json({ error: "Jenis perubahan stok tidak dikenal." }, { status: 400 });
      if (qty === null || qty <= 0) return json({ error: "Isi jumlahnya." }, { status: 400 });
      const res = await env.DB.batch(stockMoveStatements(env, userId, shop.id, { materialId: mat.id, qty: kind === "masuk" ? qty : -qty, kind, key: `mv:${requestId}`, note, byName, byStaffId }, date));
      if (!res[0]?.meta.changes) return json({ error: "Perubahan stok ini sudah tercatat." }, { status: 409 });
      return json({ ok: true }, { status: 201 });
    }
    if (what === "recipes" && !mid && request.method === "PUT") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const key = typeof raw.product_key === "string" ? raw.product_key.slice(0, 170) : "";
      if (!key) return json({ error: "Produk tidak valid." }, { status: 400 });
      const mats = new Set((await listMaterials(env, userId, [shop.id], false)).map((m) => m.id));
      const seen = new Set<string>();
      const items: { m: string; q: number }[] = [];
      for (const x of (Array.isArray(raw.items) ? raw.items : []).slice(0, 15)) {
        const o = x && typeof x === "object" ? (x as Record<string, unknown>) : {};
        const q = stockNum(o.qty);
        if (typeof o.material_id !== "string" || !mats.has(o.material_id) || !q || q <= 0 || seen.has(o.material_id)) continue;
        seen.add(o.material_id);
        items.push({ m: o.material_id, q });
      }
      if (!items.length) await env.DB.prepare("DELETE FROM shop_recipes WHERE shop_id = ? AND owner_id = ? AND product_key = ?").bind(shop.id, userId, key).run();
      else await env.DB.prepare(
        `INSERT INTO shop_recipes (shop_id, product_key, owner_id, items_json, updated_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(shop_id, product_key) DO UPDATE SET items_json = excluded.items_json, updated_at = excluded.updated_at WHERE shop_recipes.owner_id = excluded.owner_id`
      ).bind(shop.id, key, userId, JSON.stringify(items), nowIso()).run();
      return json({ ok: true, items: items.length });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    if (stockTableMissing(e)) return json({ error: STOCK_NOT_READY }, { status: 503 });
    throw e;
  }
}
