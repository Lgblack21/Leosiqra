import { type Env } from "../dasar/env";
import { requireSession } from "./akses";
import { describeUserAgent, isPermanentSession } from "./sesi";
import { json } from "../dasar/http";

export async function handleListSessions(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;

  const { results } = await env.DB.prepare(
    `SELECT id, user_agent, created_at, last_seen_at, expires_at
       FROM sessions
      WHERE user_id = ? AND expires_at > ?
      ORDER BY last_seen_at DESC`
  )
    .bind(authResult.session.user.id, new Date().toISOString())
    .all<{ id: string; user_agent: string | null; created_at: string; last_seen_at: string; expires_at: string }>();

  const items = (results ?? []).map((s) => ({
    id: s.id,
    device: describeUserAgent(s.user_agent),
    createdAt: s.created_at,
    lastSeenAt: s.last_seen_at,
    isPermanent: isPermanentSession(s.created_at, s.expires_at),
    isCurrent: s.id === authResult.session.sessionId,
  }));

  return json({ items });
}

export async function handleDeleteSession(request: Request, env: Env, sessionId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;

  const result = await env.DB.prepare("DELETE FROM sessions WHERE id = ? AND user_id = ?")
    .bind(sessionId, authResult.session.user.id)
    .run();

  if (!result.meta.changes) {
    return json({ error: "Sesi tidak ditemukan." }, { status: 404 });
  }
  return json({ ok: true });
}
