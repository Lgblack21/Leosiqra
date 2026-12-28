import { type Env } from "../dasar/env";
import { readUserPrefs } from "../akun/preferensi";
import { sniffImageType } from "../dasar/gambar";
import { generateId, nowIso } from "../dasar/umum";
import { attachmentTableMissing, deleteAttachmentRows } from "./lampiran";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";

const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
const ATTACHMENTS_PER_TRANSACTION = 3;

export const stashReceiptAttachment = async (env: Env, userId: string, base64: string) => {
  try {
    if (!env.FILES_BUCKET) return null;
    if (!(await readUserPrefs(env, userId)).saveAttachments) return null;
    const clean = base64.replace(/^data:[^,]*,/, "").replace(/\s/g, "");
    const binary = atob(clean);
    if (binary.length > ATTACHMENT_MAX_BYTES) return null;
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const type = sniffImageType(bytes);
    if (!type) return null;
    const id = generateId();
    const key = `attachments/${userId}/${id}`;
    await env.DB.prepare(
      "INSERT INTO transaction_attachments (id, user_id, transaction_id, r2_key, content_type, size, created_at) VALUES (?, ?, NULL, ?, ?, ?, ?)"
    )
      .bind(id, userId, key, type, bytes.length, nowIso())
      .run();
    try {
      await env.FILES_BUCKET.put(key, bytes, { httpMetadata: { contentType: type } });
    } catch (error) {
      await env.DB.prepare("DELETE FROM transaction_attachments WHERE id = ?").bind(id).run();
      throw error;
    }
    return id;
  } catch (error) {
    if (!attachmentTableMissing(error)) console.error("Simpan lampiran struk gagal:", error instanceof Error ? error.message : error);
    return null;
  }
};

export const cleanupPendingAttachments = async (env: Env) => {
  try {
    const rows = await env.DB.prepare(
      "SELECT id, r2_key FROM transaction_attachments WHERE transaction_id IS NULL AND created_at < ? LIMIT 500"
    )
      .bind(new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .all<{ id: string; r2_key: string }>();
    await deleteAttachmentRows(env, rows.results ?? []);
  } catch (error) {
    if (!attachmentTableMissing(error)) console.error("Bersih-bersih lampiran gagal:", error instanceof Error ? error.message : error);
  }
};

export async function handleAttachmentRoutes(request: Request, env: Env, pathname: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  try {
    if (pathname === "/api/member/attachments" && request.method === "GET") {
      const rows = await env.DB.prepare(
        "SELECT id, transaction_id FROM transaction_attachments WHERE user_id = ? AND transaction_id IS NOT NULL ORDER BY created_at ASC"
      )
        .bind(userId)
        .all();
      return json({ items: rows.results ?? [] });
    }

    const rest = pathname.slice("/api/member/attachments/".length);
    const [id, action] = rest.split("/");
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Not found" }, { status: 404 });
    const row = await env.DB.prepare("SELECT id, transaction_id, r2_key, content_type FROM transaction_attachments WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .first<{ id: string; transaction_id: string | null; r2_key: string; content_type: string }>();
    if (!row) return json({ error: "Lampiran tidak ditemukan." }, { status: 404 });

    if (action === "link" && request.method === "POST") {
      const payload = await parseJson<{ transactionId?: unknown }>(request);
      const transactionId = String(payload.transactionId ?? "");
      const tx = await env.DB.prepare("SELECT id FROM transactions WHERE id = ? AND user_id = ?").bind(transactionId, userId).first();
      if (!tx) return json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
      const result = await env.DB.prepare(
        `UPDATE transaction_attachments SET transaction_id = ?
          WHERE id = ? AND user_id = ? AND transaction_id IS NULL
            AND (SELECT COUNT(*) FROM transaction_attachments WHERE transaction_id = ?) < ?`
      )
        .bind(transactionId, id, userId, transactionId, ATTACHMENTS_PER_TRANSACTION)
        .run();
      if (!result.meta.changes) return json({ error: "Lampiran sudah tertaut atau batas lampiran tercapai." }, { status: 409 });
      return json({ ok: true });
    }

    if (!action && request.method === "GET") {
      const obj = await env.FILES_BUCKET?.get(row.r2_key);
      if (!obj) return json({ error: "File lampiran tidak ada." }, { status: 404 });
      return new Response(obj.body, {
        headers: {
          "content-type": row.content_type,
          "cache-control": "private, max-age=3600",
          "x-content-type-options": "nosniff",
          "content-security-policy": "default-src 'none'; sandbox",
        },
      });
    }

    if (!action && request.method === "DELETE") {
      await deleteAttachmentRows(env, [row]);
      return json({ ok: true });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    if (attachmentTableMissing(error)) {
      console.error("Lampiran: tabel transaction_attachments belum ada (migrasi 0018 belum diterapkan)");
      return json({ error: "Fitur lampiran belum aktif. Coba lagi nanti." }, { status: 503 });
    }
    if (error instanceof Error && error.message === "Payload JSON tidak valid.") {
      return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    }
    throw error;
  }
}
