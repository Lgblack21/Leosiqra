import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { generateId, nowIso } from "../dasar/umum";

export async function handleListCurrencies(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;

  const rows = await env.DB.prepare(
    `SELECT *
       FROM currencies
      WHERE user_id = ?
      ORDER BY created_at DESC`
  )
    .bind(authResult.session.user.id)
    .all();
  return json({ items: rows.results });
}

export async function handleCreateCurrency(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const payload = await parseJson<Record<string, unknown>>(request);
  const id = generateId();

  await env.DB.prepare(
    "INSERT INTO currencies (id, user_id, code, name, symbol, is_default, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(
      id,
      authResult.session.user.id,
      String(payload.code ?? "IDR"),
      String(payload.name ?? "Rupiah"),
      String(payload.symbol ?? "Rp"),
      Number(payload.is_default ?? payload.isDefault ?? 0) ? 1 : 0,
      nowIso(),
      nowIso()
    )
    .run();
  return json({ ok: true, id }, { status: 201 });
}

export async function handleDeleteCurrency(request: Request, env: Env, currencyId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const result = await env.DB.prepare("DELETE FROM currencies WHERE id = ? AND user_id = ?")
    .bind(currencyId, authResult.session.user.id)
    .run();
  if (!result.meta.changes) {
    return json({ error: "Mata uang tidak ditemukan." }, { status: 404 });
  }
  return json({ ok: true });
}
