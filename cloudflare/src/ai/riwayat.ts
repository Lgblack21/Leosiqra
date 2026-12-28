import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { generateId, nowIso } from "../dasar/umum";

export async function handleGetAiChatHistory(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;

  let item:
    | { id: string; user_id: string; messages_json: string; updated_at: string }
    | { user_id: string; messages_json: string; updated_at: string }
    | null = null;
  try {
    item = await env.DB.prepare(
      "SELECT id, user_id, messages_json, updated_at FROM ai_chats WHERE user_id = ?"
    )
      .bind(authResult.session.user.id)
      .first<{ id: string; user_id: string; messages_json: string; updated_at: string }>();
  } catch {
    item = await env.DB.prepare(
      "SELECT user_id, messages_json, updated_at FROM ai_chats WHERE user_id = ?"
    )
      .bind(authResult.session.user.id)
      .first<{ user_id: string; messages_json: string; updated_at: string }>();
  }

  if (!item) {
    return json({ item: null });
  }

  return json({
    item: {
      id: "id" in item ? item.id : item.user_id,
      user_id: item.user_id,
      messages: JSON.parse(item.messages_json),
      updated_at: item.updated_at,
    },
  });
}

export async function handlePutAiChatHistory(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const payload = await parseJson<{ messages?: unknown[] }>(request);
  const messages = (Array.isArray(payload.messages) ? payload.messages : [])
    .filter((m): m is Record<string, unknown> => typeof m === "object" && m !== null)
    .slice(-200)
    .map((m) => {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(m)) {
        if (typeof v === "string") out[k] = v.slice(0, 20_000);
        else if (typeof v === "number" || typeof v === "boolean" || v === null) out[k] = v;
        else if (typeof v === "object" && JSON.stringify(v).length <= 1000) out[k] = v;
      }
      return out;
    });
  try {
    const existing = await env.DB.prepare("SELECT id FROM ai_chats WHERE user_id = ?")
      .bind(authResult.session.user.id)
      .first<{ id: string }>();

    if (existing) {
      await env.DB.prepare("UPDATE ai_chats SET messages_json = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
        .bind(JSON.stringify(messages), existing.id)
        .run();
      return json({ ok: true, id: existing.id });
    }

    const id = generateId();
    await env.DB.prepare("INSERT INTO ai_chats (id, user_id, messages_json, updated_at) VALUES (?, ?, ?, ?)")
      .bind(id, authResult.session.user.id, JSON.stringify(messages), nowIso())
      .run();
    return json({ ok: true, id }, { status: 201 });
  } catch {
    const existingLegacy = await env.DB.prepare("SELECT user_id FROM ai_chats WHERE user_id = ?")
      .bind(authResult.session.user.id)
      .first<{ user_id: string }>();

    if (existingLegacy) {
      await env.DB.prepare("UPDATE ai_chats SET messages_json = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?")
        .bind(JSON.stringify(messages), authResult.session.user.id)
        .run();
      return json({ ok: true, id: authResult.session.user.id });
    }

    await env.DB.prepare(
      "INSERT INTO ai_chats (user_id, messages_json, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)"
    )
      .bind(authResult.session.user.id, JSON.stringify(messages))
      .run();
    return json({ ok: true, id: authResult.session.user.id }, { status: 201 });
  }
}

export async function handleDeleteAiChatHistory(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  await env.DB.prepare("DELETE FROM ai_chats WHERE user_id = ?")
    .bind(authResult.session.user.id)
    .run();
  return json({ ok: true });
}
