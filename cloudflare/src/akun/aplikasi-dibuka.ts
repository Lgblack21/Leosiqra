import { type Env } from "../dasar/env";
import { requireSession } from "./akses";
import { parseJson, json } from "../dasar/http";
import { nowIso } from "../dasar/umum";

const APP_OPENED_KEYS: Record<string, string> = { leosiqra: "$.appOpenedLeosiqra", "input-cepat": "$.appOpenedInputCepat" };

export async function handleAppOpened(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const payload = await parseJson<{ app?: unknown }>(request);
  const path = typeof payload.app === "string" ? APP_OPENED_KEYS[payload.app] : undefined;
  if (!path) return json({ error: "Aplikasi tidak dikenal." }, { status: 400 });
  await env.DB.prepare(
    `UPDATE users
        SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END, ?, ?)
      WHERE id = ?`
  )
    .bind(path, nowIso(), authResult.session.user.id)
    .run();
  return json({ ok: true });
}
