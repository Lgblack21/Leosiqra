import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { nowIso } from "../dasar/umum";

const FOCUS_KINDS = ["belajar", "kerja", "baca", "usaha", "lainnya"] as const;
const focusTableMissing = (e: unknown) => e instanceof Error && /no such table: focus_sessions/i.test(e.message);
const isIsoTime = (v: unknown): v is string => typeof v === "string" && v.length <= 40 && !Number.isNaN(Date.parse(v));

export async function handleMemberFocus(request: Request, env: Env, pathname: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  try {
    if (pathname === "/api/member/focus" && request.method === "GET") {
      const since = new Date(Date.now() + 7 * 3600_000 - 90 * 86400_000).toISOString().slice(0, 10);
      const rows = await env.DB.prepare(
        "SELECT id, kind, label, planned_min, focus_sec, completed, started_at, ended_at, date FROM focus_sessions WHERE user_id = ? AND date >= ? ORDER BY started_at DESC LIMIT 1000"
      ).bind(userId, since).all();
      return json({ items: rows.results ?? [], ready: true });
    }
    if (pathname === "/api/member/focus" && request.method === "POST") {
      const raw = await parseJson<Record<string, unknown>>(request);
      const id = typeof raw.id === "string" && /^[0-9a-f-]{36}$/i.test(raw.id) ? raw.id : null;
      if (!id) return json({ error: "Sesi tidak valid." }, { status: 400 });
      const kind = (FOCUS_KINDS as readonly unknown[]).includes(raw.kind) ? (raw.kind as string) : "lainnya";
      const label = typeof raw.label === "string" ? raw.label.trim().slice(0, 80) || null : null;
      const planned = Number.isInteger(raw.planned_min) && (raw.planned_min as number) >= 1 && (raw.planned_min as number) <= 240 ? (raw.planned_min as number) : null;
      const focusSec = Number.isInteger(raw.focus_sec) && (raw.focus_sec as number) >= 0 && (raw.focus_sec as number) <= 4 * 3600 ? (raw.focus_sec as number) : null;
      if (!planned || focusSec === null || !isIsoTime(raw.started_at) || !isIsoTime(raw.ended_at)) return json({ error: "Data sesi tidak lengkap." }, { status: 400 });
      let start = Date.parse(raw.started_at);
      let end = Date.parse(raw.ended_at);
      const skew = end - Date.now();
      if (skew > 0 && skew <= 2 * 86400_000) { start -= skew; end -= skew; }
      if (end < start || end > Date.now() + 60_000 || start < Date.now() - 90 * 86400_000 || focusSec > Math.ceil((end - start) / 1000) + 5) {
        return json({ error: "Waktu sesi tidak masuk akal." }, { status: 400 });
      }
      const date = new Date(start + 7 * 3600_000).toISOString().slice(0, 10);
      const res = await env.DB.prepare(
        `INSERT OR IGNORE INTO focus_sessions (id, user_id, kind, label, planned_min, focus_sec, completed, started_at, ended_at, date, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(id, userId, kind, label, planned, focusSec, raw.completed === true ? 1 : 0, new Date(start).toISOString(), new Date(end).toISOString(), date, nowIso()).run();
      return json({ ok: true, duplicate: !res.meta.changes }, { status: res.meta.changes ? 201 : 200 });
    }
    const m = /^\/api\/member\/focus\/([0-9a-f-]{36})$/i.exec(pathname);
    if (m && request.method === "DELETE") {
      const res = await env.DB.prepare("DELETE FROM focus_sessions WHERE id = ? AND user_id = ?").bind(m[1], userId).run();
      if (!res.meta.changes) return json({ error: "Sesi tidak ditemukan." }, { status: 404 });
      return json({ ok: true });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (e) {
    if (focusTableMissing(e)) {
      if (request.method === "GET") return json({ items: [], ready: false });
      return json({ error: "Rekap fokus belum aktif (menunggu pembaruan database). Sesi disimpan di perangkat dulu." }, { status: 503 });
    }
    if (e instanceof Error && e.message === "Payload JSON tidak valid.") return json({ error: "Payload JSON tidak valid." }, { status: 400 });
    throw e;
  }
}
