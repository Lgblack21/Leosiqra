import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { sanitizeItemFields } from "./isi";
import { generateId, nowIso } from "../dasar/umum";
import { handleItemScan } from "./scan";
import { handleItemAppraise } from "./taksir";
import { handleItemSell } from "./jual";
import { deleteItemPhotos, sniffImageType } from "../dasar/gambar";
import { checkItemPhotoRateLimit, ITEM_PHOTO_MAX_BYTES, itemsTableMissing } from "./dasar";

const ITEMS_MAX_PER_USER = 500;

const ITEM_COLUMNS =
  "id, name, brand, variant, category, purchase_price, currency, purchase_date, warranty_until, value_mode, manual_value, note, status, CASE WHEN photo_key IS NULL THEN 0 ELSE 1 END AS has_photo, created_at, updated_at";

export async function handleItemRoutes(request: Request, env: Env, pathname: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  try {
    if (pathname === "/api/member/items") {
      if (request.method === "GET") {
        const rows = await env.DB.prepare(`SELECT ${ITEM_COLUMNS} FROM items WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`)
          .bind(userId, ITEMS_MAX_PER_USER)
          .all();
        return json({ items: rows.results ?? [] });
      }
      if (request.method === "POST") {
        const parsed = sanitizeItemFields(await parseJson<Record<string, unknown>>(request), false);
        if (!parsed.ok) return json({ error: parsed.error }, { status: 400 });
        const f = parsed.fields;
        const id = generateId();
        const now = nowIso();
        const result = await env.DB.prepare(
          `INSERT INTO items (id, user_id, name, brand, variant, category, purchase_price, currency, purchase_date, warranty_until, value_mode, manual_value, note, status, created_at, updated_at)
           SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'aktif', ?, ?
            WHERE (SELECT COUNT(*) FROM items WHERE user_id = ?) < ?`
        )
          .bind(
            id, userId, f.name!, f.brand ?? null, f.variant ?? null, f.category!, f.purchase_price ?? 0, f.currency ?? "IDR",
            f.purchase_date ?? null, f.warranty_until ?? null, f.value_mode ?? "auto", f.manual_value ?? null, f.note ?? null,
            now, now, userId, ITEMS_MAX_PER_USER
          )
          .run();
        if (!result.meta.changes) return json({ error: `Maksimal ${ITEMS_MAX_PER_USER} barang.` }, { status: 409 });
        return json({ ok: true, id }, { status: 201 });
      }
      return json({ error: "Method not allowed" }, { status: 405 });
    }

    if (pathname === "/api/member/items/scan") {
      if (request.method !== "POST") return json({ error: "Method not allowed" }, { status: 405 });
      return await handleItemScan(request, env, userId);
    }
    if (pathname === "/api/member/items/appraise") {
      if (request.method !== "POST") return json({ error: "Method not allowed" }, { status: 405 });
      return await handleItemAppraise(request, env, userId);
    }

    const rest = pathname.slice("/api/member/items/".length);
    const [id, action, extra] = rest.split("/");
    if (!id || extra !== undefined || !/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Not found" }, { status: 404 });
    const row = await env.DB.prepare("SELECT id, photo_key, updated_at FROM items WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .first<{ id: string; photo_key: string | null; updated_at: string }>();
    if (!row) return json({ error: "Barang tidak ditemukan." }, { status: 404 });

    if (action === "sell" && request.method === "POST") return await handleItemSell(request, env, userId, id);
    if (!action && request.method === "PUT") {
      const parsed = sanitizeItemFields(await parseJson<Record<string, unknown>>(request), true);
      if (!parsed.ok) return json({ error: parsed.error }, { status: 400 });
      const entries = Object.entries(parsed.fields);
      if (!entries.length) return json({ error: "Tidak ada yang diubah." }, { status: 400 });
      const resetReminder = parsed.fields.warranty_until !== undefined;
      await env.DB.prepare(
        `UPDATE items SET ${entries.map(([k]) => `${k} = ?`).join(", ")}${resetReminder ? ", warranty_reminded_for = NULL" : ""}, updated_at = ? WHERE id = ? AND user_id = ?`
      )
        .bind(...entries.map(([, v]) => v), nowIso(), id, userId)
        .run();
      return json({ ok: true });
    }

    if (!action && request.method === "DELETE") {
      await env.DB.prepare("DELETE FROM items WHERE id = ? AND user_id = ?").bind(id, userId).run();
      await deleteItemPhotos(env, [row.photo_key]);
      return json({ ok: true });
    }

    if (action === "photo") {
      if (request.method === "GET") {
        if (!row.photo_key) return json({ error: "Barang ini belum punya foto." }, { status: 404 });
        const obj = await env.FILES_BUCKET?.get(row.photo_key);
        if (!obj) return json({ error: "Foto tidak ada." }, { status: 404 });
        return new Response(obj.body, {
          headers: {
            "content-type": obj.httpMetadata?.contentType || "image/jpeg",
            "cache-control": "private, max-age=86400",
            "x-content-type-options": "nosniff",
            "content-security-policy": "default-src 'none'; sandbox",
          },
        });
      }
      if (request.method === "PUT") {
        if (!env.FILES_BUCKET) return json({ error: "Penyimpanan foto belum aktif." }, { status: 503 });
        const payload = await parseJson<{ imageBase64?: unknown }>(request);
        if (typeof payload.imageBase64 !== "string" || !payload.imageBase64) return json({ error: "Foto wajib dikirim." }, { status: 400 });
        if (!(await checkItemPhotoRateLimit(env, userId))) return json({ error: "Terlalu sering mengunggah foto. Coba lagi sebentar lagi." }, { status: 429 });
        if (payload.imageBase64.length > Math.ceil((ITEM_PHOTO_MAX_BYTES * 4) / 3) + 100) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
        let bytes: Uint8Array;
        try {
          const binary = atob(payload.imageBase64.replace(/^data:[^,]*,/, "").replace(/\s/g, ""));
          bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
        } catch {
          return json({ error: "Foto tidak terbaca." }, { status: 400 });
        }
        if (bytes.length > ITEM_PHOTO_MAX_BYTES) return json({ error: "Foto terlalu besar (maks 2 MB)." }, { status: 413 });
        const type = sniffImageType(bytes);
        if (!type) return json({ error: "Format foto harus JPG, PNG, atau WebP." }, { status: 400 });
        const key = `items/${userId}/${id}-${generateId().slice(0, 8)}`;
        await env.FILES_BUCKET.put(key, bytes, { httpMetadata: { contentType: type } });
        const res = await env.DB.prepare("UPDATE items SET photo_key = ?, updated_at = ? WHERE id = ? AND user_id = ?").bind(key, nowIso(), id, userId).run();
        if (!res.meta.changes) {
          await deleteItemPhotos(env, [key]);
          return json({ error: "Barang tidak ditemukan." }, { status: 404 });
        }
        await deleteItemPhotos(env, [row.photo_key]);
        return json({ ok: true });
      }
      if (request.method === "DELETE") {
        await env.DB.prepare("UPDATE items SET photo_key = NULL, updated_at = ? WHERE id = ? AND user_id = ?").bind(nowIso(), id, userId).run();
        await deleteItemPhotos(env, [row.photo_key]);
        return json({ ok: true });
      }
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    if (itemsTableMissing(error)) {
      console.error("Barangku: tabel items belum ada (migrasi 0023 belum diterapkan)");
      return json({ error: "Fitur Barangku belum aktif. Coba lagi nanti." }, { status: 503 });
    }
    if (error instanceof Error && error.message === "Payload JSON tidak valid.") {
      return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    }
    throw error;
  }
}
