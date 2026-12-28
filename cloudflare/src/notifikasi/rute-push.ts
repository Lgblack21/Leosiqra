import { type Env } from "../dasar/env";
import { json, parseJson } from "../dasar/http";
import { requireSession } from "../akun/akses";
import { nowIso, generateId } from "../dasar/umum";
import { NATIVE_PUSH_MAX_TOKENS, isMissingNativePushTable } from "./push";

export async function handleVapidPublicKey(env: Env) {
  if (!env.VAPID_PUBLIC_KEY) {
    return json({ error: "Push notification belum dikonfigurasi di server." }, { status: 503 });
  }
  return json({ publicKey: env.VAPID_PUBLIC_KEY });
}

export async function handleCreatePushSubscription(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const payload = await parseJson<{
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  }>(request);
  if (!payload.endpoint || !payload.keys?.p256dh || !payload.keys?.auth) {
    return json({ error: "Data subscription tidak lengkap." }, { status: 400 });
  }
  const userAgent = request.headers.get("user-agent") || null;
  const existing = await env.DB.prepare("SELECT id FROM push_subscriptions WHERE endpoint = ?")
    .bind(payload.endpoint)
    .first<{ id: string }>();
  if (existing) {
    await env.DB.prepare(
      `UPDATE push_subscriptions
          SET user_id = ?, p256dh = ?, auth = ?, user_agent = ?, updated_at = ?
        WHERE id = ?`
    )
      .bind(authResult.session.user.id, payload.keys.p256dh, payload.keys.auth, userAgent, nowIso(), existing.id)
      .run();
    return json({ ok: true, id: existing.id });
  }
  const id = generateId();
  await env.DB.prepare(
    `INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth, user_agent, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      authResult.session.user.id,
      payload.endpoint,
      payload.keys.p256dh,
      payload.keys.auth,
      userAgent,
      nowIso(),
      nowIso()
    )
    .run();
  return json({ ok: true, id }, { status: 201 });
}

export async function handleDeletePushSubscription(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const payload = await parseJson<{ endpoint?: string }>(request);
  if (!payload.endpoint) {
    return json({ error: "endpoint wajib diisi." }, { status: 400 });
  }
  await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ? AND user_id = ?")
    .bind(payload.endpoint, authResult.session.user.id)
    .run();
  return json({ ok: true });
}

export async function handleNativePushToken(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const { session } = authResult;
  const payload = await parseJson<{ token?: unknown; platform?: unknown }>(request);
  const token = typeof payload.token === "string" ? payload.token.trim() : "";
  if (token.length < 20 || token.length > 4096 || !/^[\w:.\-]+$/.test(token)) {
    return json({ error: "Token perangkat tidak valid." }, { status: 400 });
  }
  try {
    if (request.method === "DELETE") {
      await env.DB.prepare("DELETE FROM native_push_tokens WHERE token = ? AND user_id = ?").bind(token, session.user.id).run();
      return json({ ok: true });
    }
    const platform = payload.platform === "ios" ? "ios" : "android";
    const now = nowIso();
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO native_push_tokens (token, user_id, session_id, platform, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(token) DO UPDATE SET user_id = excluded.user_id, session_id = excluded.session_id,
           platform = excluded.platform, updated_at = excluded.updated_at`
      ).bind(token, session.user.id, session.sessionId, platform, now, now),
      env.DB.prepare(
        `DELETE FROM native_push_tokens WHERE user_id = ? AND token NOT IN (
           SELECT token FROM native_push_tokens WHERE user_id = ? ORDER BY updated_at DESC, created_at DESC LIMIT ?)`
      ).bind(session.user.id, session.user.id, NATIVE_PUSH_MAX_TOKENS),
    ]);
    return json({ ok: true });
  } catch (error) {
    if (isMissingNativePushTable(error)) return json({ error: "Notifikasi aplikasi belum aktif." }, { status: 503 });
    throw error;
  }
}
