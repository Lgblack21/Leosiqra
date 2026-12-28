import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { pickPayloadValue } from "../dasar/masukan";
import { nowIso, generateId } from "../dasar/umum";
import { readUserPrefs } from "../akun/preferensi";

export async function handleListCategories(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;

  const rows = await env.DB.prepare(
    `SELECT *
       FROM categories
      WHERE user_id = ?
      ORDER BY category ASC, sort_order ASC, created_at ASC`
  )
    .bind(authResult.session.user.id)
    .all();
  return json({ items: rows.results });
}

export async function handleCreateCategory(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;

  const payload = await parseJson<Record<string, unknown>>(request);
  const userId = authResult.session.user.id;
  const category = String(payload.category ?? "Lainnya").trim() || "Lainnya";
  if (category.length > 60) return json({ error: "Nama kategori terlalu panjang (maks 60 huruf)." }, { status: 400 });

  let subs: string[];
  if (payload.subCategories !== undefined) {
    const raw = payload.subCategories;
    if (!Array.isArray(raw) || raw.length < 1 || raw.length > 30 || raw.some((s) => typeof s !== "string")) {
      return json({ error: "Daftar subkategori tidak valid (1–30 nama)." }, { status: 400 });
    }
    subs = [...new Set((raw as string[]).map((s) => s.trim()).filter(Boolean))];
    if (subs.length === 0) subs = ["Umum"];
    if (subs.some((s) => s.length > 60)) return json({ error: "Nama subkategori terlalu panjang (maks 60 huruf)." }, { status: 400 });
  } else {
    subs = [String(pickPayloadValue(payload, "sub_category", "subCategory") ?? "General")];
  }

  const maxRow = await env.DB.prepare(
    `SELECT MAX(sort_order) as maxOrder FROM categories WHERE user_id = ? AND category = ?`
  )
    .bind(userId, category)
    .first<{ maxOrder: number | null }>();
  const firstOrder = (maxRow?.maxOrder ?? -1) + 1;
  const status = String(payload.status ?? "ACTIVE");
  const now = nowIso();
  const ids = subs.map(() => generateId());

  await env.DB.batch(
    subs.map((sub, i) =>
      env.DB.prepare(
        "INSERT INTO categories (id, user_id, category, sub_category, status, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(ids[i], userId, category, sub, status, firstOrder + i, now, now)
    )
  );

  return json({ ok: true, id: ids[0], ids }, { status: 201 });
}

export async function handleUpdateCategory(request: Request, env: Env, categoryId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;

  const payload = await parseJson<Record<string, unknown>>(request);
  const updates = new Map<string, unknown>();
  if (payload.category !== undefined) updates.set("category", payload.category);
  if (payload.sub_category !== undefined || payload.subCategory !== undefined) {
    updates.set("sub_category", pickPayloadValue(payload, "sub_category", "subCategory"));
  }
  if (payload.status !== undefined) updates.set("status", payload.status);
  if (payload.sort_order !== undefined || payload.sortOrder !== undefined) {
    updates.set("sort_order", Number(pickPayloadValue(payload, "sort_order", "sortOrder")) || 0);
  }

  if (updates.size === 0) {
    return json({ error: "Tidak ada field yang bisa diperbarui." }, { status: 400 });
  }

  const assignments = Array.from(updates.keys()).map((key) => `${key} = ?`).join(", ");
  const values = Array.from(updates.values());
  const result = await env.DB.prepare(
    `UPDATE categories
        SET ${assignments}, updated_at = ?
      WHERE id = ? AND user_id = ?`
  )
    .bind(...values, nowIso(), categoryId, authResult.session.user.id)
    .run();

  if (!result.meta.changes) {
    return json({ error: "Kategori tidak ditemukan." }, { status: 404 });
  }
  return json({ ok: true });
}

export async function handleReorderCategories(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;

  const payload = await parseJson<{ ids?: string[] }>(request);
  const ids = Array.isArray(payload.ids) ? payload.ids : [];
  if (ids.length === 0) {
    return json({ error: "ids wajib diisi." }, { status: 400 });
  }

  for (let i = 0; i < ids.length; i++) {
    await env.DB.prepare(
      `UPDATE categories SET sort_order = ?, updated_at = ? WHERE id = ? AND user_id = ?`
    )
      .bind(i, nowIso(), ids[i], authResult.session.user.id)
      .run();
  }

  return json({ ok: true });
}

export async function handleDeleteCategory(request: Request, env: Env, categoryId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;

  const result = await env.DB.prepare("DELETE FROM categories WHERE id = ? AND user_id = ?")
    .bind(categoryId, authResult.session.user.id)
    .run();
  if (!result.meta.changes) {
    return json({ error: "Kategori tidak ditemukan." }, { status: 404 });
  }
  return json({ ok: true });
}

const RESERVED_CATEGORY_NAMES = new Set(["hutang", "piutang", "transfer", "top up", "topup", "tabungan", "investasi", "saham", "deposito"]);

export async function handleRenameCategoryGroup(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const payload = await parseJson<{ from?: unknown; to?: unknown }>(request);
  const from = typeof payload.from === "string" ? payload.from.trim() : "";
  const to = typeof payload.to === "string" ? payload.to.replace(/\s+/g, " ").trim() : "";
  if (!from || !to) return json({ error: "Nama kategori lama dan baru wajib diisi." }, { status: 400 });
  if (to.length > 40) return json({ error: "Nama kategori maksimal 40 karakter." }, { status: 400 });
  if (from === to) return json({ ok: true, changed: 0 });
  const lowFrom = from.toLowerCase();
  const lowTo = to.toLowerCase();
  if (RESERVED_CATEGORY_NAMES.has(lowFrom) || RESERVED_CATEGORY_NAMES.has(lowTo) || lowTo.includes("investasi")) {
    return json({ error: "Kategori sistem (hutang, transfer, tabungan, investasi) tidak bisa diganti namanya atau dipakai sebagai nama baru." }, { status: 400 });
  }

  const exists = await env.DB.prepare(
    `SELECT 1 AS ok FROM transactions WHERE user_id = ? AND category = ?
     UNION SELECT 1 FROM categories WHERE user_id = ? AND category = ?
     UNION SELECT 1 FROM budgets WHERE user_id = ? AND category = ? LIMIT 1`
  ).bind(userId, from, userId, from, userId, from).first();
  if (!exists) return json({ error: "Kategori tidak ditemukan." }, { status: 404 });

  const taken = await env.DB.prepare(
    `SELECT category FROM (
       SELECT category FROM transactions WHERE user_id = ?
       UNION SELECT category FROM categories WHERE user_id = ?
       UNION SELECT category FROM budgets WHERE user_id = ?
     ) WHERE lower(category) = ? AND category <> ? LIMIT 1`
  ).bind(userId, userId, userId, lowTo, from).first<{ category: string }>();
  if (taken) return json({ error: `Nama "${taken.category}" sudah dipakai kategori lain. Pilih nama lain.` }, { status: 409 });

  const prefs = await readUserPrefs(env, userId);
  const styles = { ...prefs.categoryStyles };
  const kinds = { ...prefs.categoryKinds };
  if (styles[from]) { styles[to] = styles[from]; delete styles[from]; }
  if (kinds[from]) { kinds[to] = kinds[from]; delete kinds[from]; }
  const now = nowIso();
  const results = await env.DB.batch([
    env.DB.prepare("UPDATE transactions SET category = ? WHERE user_id = ? AND category = ?").bind(to, userId, from),
    env.DB.prepare("UPDATE categories SET category = ?, updated_at = ? WHERE user_id = ? AND category = ?").bind(to, now, userId, from),
    env.DB.prepare("UPDATE budgets SET category = ?, updated_at = ? WHERE user_id = ? AND category = ?").bind(to, now, userId, from),
    env.DB.prepare("UPDATE recurring SET category = ?, updated_at = ? WHERE user_id = ? AND category = ?").bind(to, now, userId, from),
    env.DB.prepare(
      `UPDATE users SET metadata_json = json_set(CASE WHEN json_valid(metadata_json) THEN metadata_json ELSE '{}' END,
              '$.prefs.categoryStyles', json(?), '$.prefs.categoryKinds', json(?))
        WHERE id = ?`
    ).bind(JSON.stringify(styles), JSON.stringify(kinds), userId),
  ]);
  return json({ ok: true, name: to, transactions: results[0]?.meta?.changes ?? 0 });
}
