import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json } from "../dasar/http";
import { nowIso } from "../dasar/umum";
import { isMissingNativePushTable } from "./push";

const isMissingNotifDeletedCol = (error: unknown) => /no such column:\s*deleted_at/i.test(error instanceof Error ? error.message : String(error));

export async function handleNotificationRoutes(request: Request, env: Env, pathname: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const sub = pathname.slice("/api/member/notifications".length).replace(/^\//, "");
  try {
    if (!sub && request.method === "GET") {
      const listOf = (live: string) => env.DB.batch([
        env.DB.prepare(`SELECT id, title, body, url, read_at, created_at FROM notifications WHERE user_id = ?${live} ORDER BY created_at DESC LIMIT 50`).bind(userId),
        env.DB.prepare(`SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL${live}`).bind(userId),
      ]);
      const [list, count] = await listOf(" AND deleted_at IS NULL").catch((error) => {
        if (isMissingNotifDeletedCol(error)) return listOf("");
        throw error;
      });
      const items = ((list.results ?? []) as { id: string; title: string; body: string; url: string | null; read_at: string | null; created_at: string }[]).map((r) => ({
        id: r.id, title: r.title, body: r.body, url: r.url, read: !!r.read_at, createdAt: r.created_at,
      }));
      return json({ items, unread: Number((count.results?.[0] as { n: number } | undefined)?.n ?? 0) });
    }
    if (sub === "read-all" && request.method === "POST") {
      await env.DB.prepare("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL").bind(nowIso(), userId).run();
      return json({ ok: true });
    }
    const m = /^([A-Za-z0-9_-]{1,64})\/read$/.exec(sub);
    if (m && request.method === "POST") {
      await env.DB.prepare("UPDATE notifications SET read_at = COALESCE(read_at, ?) WHERE id = ? AND user_id = ?").bind(nowIso(), m[1], userId).run();
      return json({ ok: true });
    }
    const idOnly = /^([A-Za-z0-9_-]{1,64})$/.exec(sub);
    const restore = /^([A-Za-z0-9_-]{1,64})\/restore$/.exec(sub);
    if ((idOnly && request.method === "DELETE") || (restore && request.method === "POST")) {
      const id = (idOnly ?? restore)![1];
      try {
        await env.DB.prepare(
          idOnly
            ? "UPDATE notifications SET deleted_at = COALESCE(deleted_at, ?) WHERE id = ? AND user_id = ?"
            : "UPDATE notifications SET deleted_at = NULL WHERE id = ? AND user_id = ?"
        ).bind(...(idOnly ? [nowIso(), id, userId] : [id, userId])).run();
      } catch (error) {
        if (isMissingNotifDeletedCol(error)) {
          return json({ error: "Hapus notifikasi belum aktif. Coba lagi nanti." }, { status: 503 });
        }
        throw error;
      }
      return json({ ok: true });
    }
    return json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    if (/no such table:\s*notifications/i.test(error instanceof Error ? error.message : String(error))) {
      return request.method === "GET" ? json({ items: [], unread: 0 }) : json({ ok: true });
    }
    throw error;
  }
}

export const cleanupNotifications = async (env: Env) => {
  try {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM notifications WHERE created_at < ?").bind(new Date(Date.now() - 60 * 86400000).toISOString()),
      env.DB.prepare(
        `DELETE FROM notifications WHERE id IN (
           SELECT id FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at DESC) AS rn FROM notifications) WHERE rn > 100)`
      ),
    ]);
  } catch (error) {
    if (!/no such table:\s*notifications/i.test(error instanceof Error ? error.message : String(error))) throw error;
  }
  try {
    await env.DB.prepare("DELETE FROM native_push_tokens WHERE session_id NOT IN (SELECT id FROM sessions)").run();
  } catch (error) {
    if (!isMissingNativePushTable(error)) throw error;
  }
};
