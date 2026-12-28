import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { parseJson, json } from "../dasar/http";
import { generateId } from "../dasar/umum";

export async function handleAdminLogs(request: Request, env: Env) {
  const authResult = await requireSession(env, request, "admin");
  if (authResult.error) {
    return authResult.error;
  }

  if (request.method === "POST") {
    const payload = await parseJson<{
      action?: string;
      target?: string;
      note?: string;
      color?: string;
    }>(request);

    const postLogTimestamp = new Date().toISOString();
    await env.DB.prepare(
      "INSERT INTO admin_logs (id, admin_email, action, target, note, color, timestamp, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    )
      .bind(
        generateId(),
        authResult.session.user.email,
        payload.action ?? "admin.action",
        payload.target ?? "unknown",
        payload.note ?? "",
        payload.color ?? "slate",
        postLogTimestamp,
        postLogTimestamp
      )
      .run();
    return json({ ok: true }, { status: 201 });
  }

  const url = new URL(request.url);
  const rawLimit = Number(url.searchParams.get("limit") ?? "20");
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;
  const rows = await env.DB.prepare(
    `SELECT id, admin_email, action, target, note, color, created_at
       FROM admin_logs
      ORDER BY created_at DESC
      LIMIT ?`
  )
    .bind(limit)
    .all();

  return json({ items: rows.results });
}
