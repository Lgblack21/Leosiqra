import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { shopText } from "../usaha/dasar";
import { nowIso, todayWIB, generateId } from "../dasar/umum";
import { deleteItemPhotos } from "../dasar/gambar";
import { ITEM_MAX_PRICE, listingsTableMissing } from "./dasar";
import { isRealDateStr } from "../dasar/masukan";
import { quickTxBalanceStatements } from "../uang/catat";

const LISTING_COLUMNS =
  "l.id, l.item_id, l.name, l.variant, l.condition, l.completeness, l.minus, l.area, CASE WHEN l.photo_key IS NULL THEN 0 ELSE 1 END AS has_photo, l.appraisal_json, l.price, l.title, l.description, l.status, l.sold_price, l.sold_at, l.created_at, l.updated_at, i.status AS item_status, CASE WHEN i.photo_key IS NULL THEN 0 ELSE 1 END AS item_has_photo, i.updated_at AS item_updated_at";

export async function handleListingRoutes(request: Request, env: Env, pathname: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  try {
    if (pathname === "/api/member/listings") {
      if (request.method !== "GET") return json({ error: "Method not allowed" }, { status: 405 });
      const since = new Date(Date.now() - 90 * 864e5).toISOString();
      const rows = await env.DB.prepare(
        `SELECT ${LISTING_COLUMNS} FROM listings l LEFT JOIN items i ON i.id = l.item_id AND i.user_id = l.user_id
          WHERE l.user_id = ? AND (l.status = 'dijual' OR l.updated_at >= ?) ORDER BY l.updated_at DESC LIMIT 200`
      ).bind(userId, since).all();
      return json({ items: rows.results ?? [] });
    }
    const rest = pathname.slice("/api/member/listings/".length);
    const [id, action, extra] = rest.split("/");
    if (!id || extra !== undefined || !/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Not found" }, { status: 404 });
    const row = await env.DB.prepare("SELECT id, item_id, name, status, photo_key FROM listings WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .first<{ id: string; item_id: string | null; name: string; status: string; photo_key: string | null }>();
    if (!row) return json({ error: "Iklan tidak ditemukan." }, { status: 404 });

    if (!action && request.method === "PUT") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const sets: string[] = [];
      const vals: (string | number | null)[] = [];
      if (raw.price !== undefined) {
        if (typeof raw.price !== "number" || !Number.isFinite(raw.price) || raw.price <= 0 || raw.price > 1e11) return json({ error: "Harga tidak valid." }, { status: 400 });
        sets.push("price = ?"); vals.push(Math.round(raw.price));
      }
      if (raw.title !== undefined) { sets.push("title = ?"); vals.push(shopText(raw.title, 90) || row.name); }
      if (raw.description !== undefined) {
        sets.push("description = ?");
        vals.push(typeof raw.description === "string" ? raw.description.replace(/[\u0000-\u0008\u000b-\u001f<>]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 1500) : "");
      }
      if (raw.status !== undefined) {
        if (raw.status !== "batal" && raw.status !== "dijual") return json({ error: "Status tidak dikenal." }, { status: 400 });
        if (row.status === "terjual") return json({ error: "Barang ini sudah laku." }, { status: 409 });
        sets.push("status = ?"); vals.push(raw.status);
      }
      if (!sets.length) return json({ error: "Tidak ada yang diubah." }, { status: 400 });
      await env.DB.prepare(`UPDATE listings SET ${sets.join(", ")}, updated_at = ? WHERE id = ? AND user_id = ?`).bind(...vals, nowIso(), id, userId).run();
      return json({ ok: true });
    }
    if (!action && request.method === "DELETE") {
      await env.DB.prepare("DELETE FROM listings WHERE id = ? AND user_id = ?").bind(id, userId).run();
      await deleteItemPhotos(env, [row.photo_key]);
      return json({ ok: true });
    }
    if (action === "photo" && request.method === "GET") {
      if (!row.photo_key) return json({ error: "Belum ada foto." }, { status: 404 });
      const obj = await env.FILES_BUCKET?.get(row.photo_key);
      if (!obj) return json({ error: "Foto tidak ada." }, { status: 404 });
      return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "private, max-age=86400", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
    }
    if (action === "sold" && request.method === "POST") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const price = typeof raw.price === "number" && Number.isFinite(raw.price) && raw.price > 0 && raw.price <= ITEM_MAX_PRICE ? Math.round(raw.price) : null;
      if (!price) return json({ error: "Isi harga lakunya." }, { status: 400 });
      if (row.status !== "dijual") return json({ error: "Iklan ini sudah tidak aktif." }, { status: 409 });
      const date = isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= "2000-01-01" ? raw.date : todayWIB();
      const now = nowIso();
      if (row.item_id) {
        const item = await env.DB.prepare("SELECT status, manual_value FROM items WHERE id = ? AND user_id = ?").bind(row.item_id, userId).first<{ status: string; manual_value: number | null }>();
        if (item?.status === "terjual") {
          await env.DB.prepare("UPDATE listings SET status = 'terjual', sold_price = ?, sold_at = ?, updated_at = ? WHERE id = ? AND user_id = ? AND status = 'dijual'")
            .bind(Math.round(Number(item.manual_value) || price), date, now, id, userId).run();
          return json({ error: "Barang ini sudah dicatat laku di Barangku, jadi tidak dicatat lagi. Iklannya sudah ditutup." }, { status: 409 });
        }
      }
      const stmts: D1PreparedStatement[] = [];
      const listingOpen = "EXISTS (SELECT 1 FROM listings l WHERE l.id = ? AND l.user_id = ? AND l.status = 'dijual' AND NOT EXISTS (SELECT 1 FROM items i WHERE i.id = l.item_id AND i.user_id = l.user_id AND i.status = 'terjual'))";
      let txId: string | null = null;
      if (raw.account_id) {
        const account = typeof raw.account_id === "string"
          ? await env.DB.prepare("SELECT id FROM accounts WHERE id = ? AND user_id = ? AND COALESCE(currency, 'IDR') = 'IDR'").bind(raw.account_id, userId).first<{ id: string }>()
          : null;
        if (!account) return json({ error: "Pilih rekening Rupiah." }, { status: 400 });
        txId = generateId();
        stmts.push(
          env.DB.prepare(
            `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id, date, display_date, note, status, related_id, related_type, payload_json, created_at, updated_at)
             SELECT ?, ?, 'pemasukan', ?, ?, 'Pemasukan', 'Jual Barang', 'IDR', ?, ?, ?, ?, 'VERIFIED', ?, 'item', ?, ?, ? WHERE ${listingOpen}`
          ).bind(txId, userId, price, price, account.id, date, date, `Jual ${row.name}`.slice(0, 200), row.item_id ?? row.id, JSON.stringify({ listingId: row.id }), now, now, id, userId),
          ...quickTxBalanceStatements(env, userId, txId, account.id, "pemasukan", price)
        );
      }
      if (row.item_id) {
        stmts.push(env.DB.prepare(`UPDATE items SET status = 'terjual', manual_value = ?, value_mode = 'manual', updated_at = ? WHERE id = ? AND user_id = ? AND status = 'aktif' AND ${listingOpen}`).bind(price, now, row.item_id, userId, id, userId));
      }
      stmts.push(env.DB.prepare("UPDATE listings SET status = 'terjual', sold_price = ?, sold_at = ?, updated_at = ? WHERE id = ? AND user_id = ? AND status = 'dijual'").bind(price, date, now, id, userId));
      const results = await env.DB.batch(stmts);
      if (!results[results.length - 1]?.meta.changes) return json({ error: "Iklan ini baru saja berubah. Muat ulang lalu coba lagi." }, { status: 409 });
      if (txId) {
        try {
          const durableId = env.REALTIME_ROOM.idFromName(`member:${userId}`);
          await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", { method: "POST", body: JSON.stringify({ event: "transaction.created", payload: { id: txId, userId } }) });
        } catch {  }
      }
      return json({ ok: true, transactionId: txId }, { status: 201 });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    if (listingsTableMissing(error)) {
      console.error("Ladangku: tabel listings belum ada (migrasi 0028 belum diterapkan)");
      return json({ error: "Daftar jualan belum aktif. Coba lagi nanti." }, { status: 503 });
    }
    if (error instanceof Error && error.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw error;
  }
}
