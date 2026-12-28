import { type Env } from "../dasar/env";
import { requireSession, inputOnly } from "./akses";
import { json, parseJson } from "../dasar/http";
import { statusIzin, catatIzin } from "../izin";
import { JENIS_IZIN, type JenisIzin } from "../../../src/lib/persetujuan";
import { hapusDataKesehatan } from "../hapus-akun";

export async function handleIzin(request: Request, env: Env) {
  const auth = await requireSession(env, request);
  if (auth.error) return auth.error;
  const userId = auth.session.user.id;
  if (request.method === "GET") return json({ izin: await statusIzin(env.DB, userId) });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, { status: 405 });
  const payload = await parseJson<{ jenis?: unknown; setuju?: unknown }>(request);
  if (!(JENIS_IZIN as unknown[]).includes(payload.jenis) || typeof payload.setuju !== "boolean") {
    return json({ error: "Pilihan izin tidak valid." }, { status: 400 });
  }
  const jenis = payload.jenis as JenisIzin;
  if (auth.session.scope === "input" && (jenis !== "ai" || !payload.setuju)) return inputOnly();
  if (jenis === "kesehatan" && !payload.setuju) await hapusDataKesehatan(env, userId);
  await catatIzin(env.DB, userId, jenis, payload.setuju);
  return json({ ok: true, izin: await statusIzin(env.DB, userId) });
}

export async function handleRiwayatPrivasi(request: Request, env: Env, url: URL) {
  const auth = await requireSession(env, request);
  if (auth.error) return auth.error;
  const userId = auth.session.user.id;
  if (request.method === "GET") {
    const item = await env.DB.prepare(
      `SELECT (SELECT COUNT(*) FROM inbox_items WHERE user_id = ?1 AND source = 'notif') AS notif,
              (SELECT COUNT(*) FROM inbox_items WHERE user_id = ?1 AND source = 'email') AS email,
              (SELECT CASE WHEN json_valid(messages_json) THEN json_array_length(messages_json) ELSE 0 END FROM ai_chats WHERE user_id = ?1) AS ai`
    )
      .bind(userId)
      .first<{ notif: number; email: number; ai: number | null }>();
    return json({ notif: item?.notif ?? 0, email: item?.email ?? 0, ai: item?.ai ?? 0 });
  }
  if (request.method !== "DELETE") return json({ error: "Method not allowed" }, { status: 405 });
  const jenis = url.searchParams.get("jenis");
  if (jenis === "ai") {
    const r = await env.DB.prepare("DELETE FROM ai_chats WHERE user_id = ?").bind(userId).run();
    return json({ ok: true, dihapus: r.meta.changes });
  }
  if (jenis !== "notif" && jenis !== "email") return json({ error: "Jenis riwayat tidak dikenal." }, { status: 400 });
  const r = await env.DB.prepare("DELETE FROM inbox_items WHERE user_id = ? AND source = ?").bind(userId, jenis).run();
  return json({ ok: true, dihapus: r.meta.changes });
}
