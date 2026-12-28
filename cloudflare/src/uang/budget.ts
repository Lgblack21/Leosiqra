import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { generateId, nowIso } from "../dasar/umum";

export async function handleListBudgets(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const rows = await env.DB.prepare(
    `SELECT *
       FROM budgets
      WHERE user_id = ?
      ORDER BY created_at DESC`
  )
    .bind(authResult.session.user.id)
    .all();

  return json({ items: rows.results });
}

export async function handleCreateBudget(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<{ type?: string; category?: string; amount?: number; period?: string }>(request);
  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount <= 0) return json({ error: "Nominal budget harus lebih dari 0." }, { status: 400 });
  if (!["pengeluaran", "pemasukan"].includes(payload.type ?? "pengeluaran")) {
    return json({ error: "Jenis budget harus pengeluaran atau pemasukan." }, { status: 400 });
  }
  if (!["monthly", "yearly"].includes(payload.period ?? "monthly")) {
    return json({ error: "Periode budget harus bulanan atau tahunan." }, { status: 400 });
  }
  const id = generateId();
  await env.DB.prepare(
    "INSERT INTO budgets (id, user_id, type, category, amount, period, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(
      id,
      authResult.session.user.id,
      payload.type ?? "pengeluaran",
      String(payload.category ?? "").trim() || "Umum",
      amount,
      payload.period ?? "monthly",
      nowIso(),
      nowIso()
    )
    .run();

  return json({ ok: true, id }, { status: 201 });
}

export async function handleUpdateBudget(request: Request, env: Env, budgetId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<Record<string, unknown>>(request);
  const allowed = new Set(["type", "category", "amount", "period"]);
  const entries = Object.entries(payload).filter(([key]) => allowed.has(key));
  if (entries.length === 0) {
    return json({ error: "Tidak ada field yang bisa diperbarui." }, { status: 400 });
  }
  if (payload.amount !== undefined && !(Number.isFinite(Number(payload.amount)) && Number(payload.amount) > 0)) {
    return json({ error: "Nominal budget harus lebih dari 0." }, { status: 400 });
  }
  if (payload.type !== undefined && !["pengeluaran", "pemasukan"].includes(String(payload.type))) {
    return json({ error: "Jenis budget harus pengeluaran atau pemasukan." }, { status: 400 });
  }
  if (payload.period !== undefined && !["monthly", "yearly"].includes(String(payload.period))) {
    return json({ error: "Periode budget harus bulanan atau tahunan." }, { status: 400 });
  }

  const assignments = entries.map(([key]) => `${key} = ?`).join(", ");
  const values = entries.map(([, value]) => value);
  const result = await env.DB.prepare(
    `UPDATE budgets
        SET ${assignments}
      WHERE id = ? AND user_id = ?`
  )
    .bind(...values, budgetId, authResult.session.user.id)
    .run();

  if (!result.meta.changes) {
    return json({ error: "Budget tidak ditemukan." }, { status: 404 });
  }

  return json({ ok: true });
}

export async function handleDeleteBudget(request: Request, env: Env, budgetId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const result = await env.DB.prepare("DELETE FROM budgets WHERE id = ? AND user_id = ?")
    .bind(budgetId, authResult.session.user.id)
    .run();

  if (!result.meta.changes) {
    return json({ error: "Budget tidak ditemukan." }, { status: 404 });
  }

  return json({ ok: true });
}
