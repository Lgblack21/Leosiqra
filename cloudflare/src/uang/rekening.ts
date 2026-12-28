import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { generateId, nowIso, todayWIB } from "../dasar/umum";
import { applyCardCycleFields, applyCardIdentityFields, hasCardCycleFields, hasCardIdentityFields } from "./kartu";
import { resolveIdrAmount } from "./kurs";

export async function handleListAccounts(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const rows = await env.DB.prepare(
    `SELECT *
       FROM accounts
      WHERE user_id = ?
      ORDER BY sort_order ASC, created_at DESC`
  )
    .bind(authResult.session.user.id)
    .all();

  return json({ items: rows.results });
}

export async function handleCreateAccount(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<Record<string, unknown>>(request);
  const id = generateId();
  const extra: Record<string, unknown> = {};
  if (payload.card_color) extra.cardColor = payload.card_color;
  if (payload.credit_limit !== undefined) extra.creditLimit = Number(payload.credit_limit) || 0;
  applyCardCycleFields(payload, extra);
  const identityError = applyCardIdentityFields(payload, extra);
  if (identityError) return json({ error: identityError }, { status: 400 });
  const payloadJson = Object.keys(extra).length ? JSON.stringify(extra) : null;

  const maxRow = await env.DB.prepare(
    `SELECT MAX(sort_order) as maxOrder FROM accounts WHERE user_id = ?`
  )
    .bind(authResult.session.user.id)
    .first<{ maxOrder: number | null }>();
  const nextOrder = (maxRow?.maxOrder ?? -1) + 1;

  await env.DB.prepare(
    `INSERT INTO accounts (
      id, user_id, name, type, currency, balance, initial_balance, base_value, logo_url, logo_label, payload_json, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      authResult.session.user.id,
      String(payload.name ?? ""),
      String(payload.type ?? ""),
      String(payload.currency ?? "IDR"),
      Number(payload.balance ?? 0),
      Number(payload.initial_balance ?? 0),
      Number(payload.base_value ?? 0),
      payload.logo_url ?? null,
      payload.logo_label ?? null,
      payloadJson,
      nextOrder,
      nowIso(),
      nowIso()
    )
    .run();

  return json({ ok: true, id }, { status: 201 });
}

export async function handleReorderAccounts(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<{ ids?: string[] }>(request);
  const ids = Array.isArray(payload.ids) ? payload.ids : [];
  if (ids.length === 0) {
    return json({ error: "ids wajib diisi." }, { status: 400 });
  }

  for (let i = 0; i < ids.length; i++) {
    await env.DB.prepare(
      `UPDATE accounts SET sort_order = ?, updated_at = ? WHERE id = ? AND user_id = ?`
    )
      .bind(i, nowIso(), ids[i], authResult.session.user.id)
      .run();
  }

  return json({ ok: true });
}

export async function handleUpdateAccount(request: Request, env: Env, accountId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<Record<string, unknown>>(request);
  const allowed = new Set([
    "name",
    "type",
    "currency",
    "balance",
    "initial_balance",
    "base_value",
    "logo_url",
    "logo_label",
  ]);
  const entries = Object.entries(payload).filter(([key]) => allowed.has(key));

  if (payload.card_color !== undefined || payload.credit_limit !== undefined || hasCardCycleFields(payload) || hasCardIdentityFields(payload)) {
    const existing = await env.DB.prepare("SELECT payload_json FROM accounts WHERE id = ? AND user_id = ?")
      .bind(accountId, authResult.session.user.id)
      .first<{ payload_json: string | null }>();
    let payloadObj: Record<string, unknown> = {};
    if (existing?.payload_json) {
      try {
        payloadObj = JSON.parse(existing.payload_json);
      } catch {
      }
    }
    if (payload.card_color !== undefined) payloadObj.cardColor = payload.card_color;
    if (payload.credit_limit !== undefined) payloadObj.creditLimit = Number(payload.credit_limit) || 0;
    applyCardCycleFields(payload, payloadObj);
    const identityError = applyCardIdentityFields(payload, payloadObj);
    if (identityError) return json({ error: identityError }, { status: 400 });
    entries.push(["payload_json", JSON.stringify(payloadObj)]);
  }

  if (entries.length === 0) {
    return json({ error: "Tidak ada field yang bisa diperbarui." }, { status: 400 });
  }

  const assignments = entries.map(([key]) => `${key} = ?`).join(", ");
  const values = entries.map(([, value]) => value);
  const result = await env.DB.prepare(
    `UPDATE accounts
        SET ${assignments}
      WHERE id = ? AND user_id = ?`
  )
    .bind(...values, accountId, authResult.session.user.id)
    .run();

  if (!result.meta.changes) {
    return json({ error: "Akun tidak ditemukan." }, { status: 404 });
  }

  return json({ ok: true });
}

export async function handleDeleteAccount(request: Request, env: Env, accountId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const userId = authResult.session.user.id;

  const usage = await env.DB.prepare(
    "SELECT COUNT(*) AS total FROM transactions WHERE account_id = ? AND user_id = ?"
  )
    .bind(accountId, userId)
    .first<{ total: number }>();
  const transactionCount = Number(usage?.total ?? 0);
  const inUseResponse = (count?: number) =>
    json(
      {
        error: `Rekening ini masih dipakai oleh ${count ? `${count} ` : ""}transaksi, jadi belum bisa dihapus. Hapus transaksinya dulu di Riwayat Transaksi.`,
        transactionCount: count ?? null,
      },
      { status: 409 }
    );

  if (transactionCount > 0) {
    return inUseResponse(transactionCount);
  }

  try {
    const result = await env.DB.prepare("DELETE FROM accounts WHERE id = ? AND user_id = ?")
      .bind(accountId, userId)
      .run();

    if (!result.meta.changes) {
      return json({ error: "Akun tidak ditemukan." }, { status: 404 });
    }
  } catch (error) {
    if (String(error).includes("FOREIGN KEY constraint failed")) {
      return inUseResponse();
    }
    throw error;
  }

  return json({ ok: true });
}

export async function handleAdjustAccountBalance(request: Request, env: Env, accountId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<{ delta?: number }>(request);
  const delta = Number(payload.delta ?? 0);
  if (!Number.isFinite(delta) || Math.abs(delta) > 1e15) return json({ error: "Perubahan saldo tidak valid." }, { status: 400 });
  const result = await env.DB.prepare(
    `UPDATE accounts
        SET balance = balance + ?
      WHERE id = ? AND user_id = ?`
  )
    .bind(delta, accountId, authResult.session.user.id)
    .run();

  if (!result.meta.changes) {
    return json({ error: "Akun tidak ditemukan." }, { status: 404 });
  }

  return json({ ok: true });
}
const ADJUST_DAILY_MAX_DAYS = 60;

export async function handleAdjustAccountToActual(request: Request, env: Env, accountId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const payload = await parseJson<{ actual?: unknown; expected?: unknown; note?: unknown; request_id?: unknown; date?: unknown; daily?: unknown }>(request);
  const daily = payload.daily === true;
  const actual = Math.round(Number(payload.actual) * 100) / 100;
  const expected = Number(payload.expected);
  const ref = String(payload.request_id ?? "").trim();
  if (!Number.isFinite(actual) || Math.abs(actual) > 1e15) return json({ error: "Saldo sebenarnya tidak valid." }, { status: 400 });
  if (!Number.isFinite(expected)) return json({ error: "Muat ulang halaman lalu coba lagi." }, { status: 400 });
  if (!/^[A-Za-z0-9-]{8,64}$/.test(ref)) return json({ error: "Permintaan tidak valid. Muat ulang halaman lalu coba lagi." }, { status: 400 });
  const rawDate = String(payload.date ?? "");
  const today = todayWIB();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) && rawDate <= today ? rawDate : today;
  const userNote = String(payload.note ?? "").replace(/\s+/g, " ").trim().slice(0, 120);

  const account = await env.DB.prepare("SELECT id, name, type, currency, balance FROM accounts WHERE id = ? AND user_id = ?")
    .bind(accountId, userId)
    .first<{ id: string; name: string; type: string | null; currency: string | null; balance: number | null }>();
  if (!account) return json({ error: "Rekening tidak ditemukan." }, { status: 404 });
  if (account.type === "Credit Card" || account.type === "kartu") {
    return json({ error: "Tagihan kartu kredit diperbaiki lewat edit kartu, bukan penyesuaian saldo." }, { status: 400 });
  }

  const refTaken = `CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.adjustRef') END = ?`;
  const already = await env.DB.prepare(`SELECT id FROM transactions WHERE user_id = ? AND ${refTaken} LIMIT 1`).bind(userId, ref).first<{ id: string }>();
  if (already) return json({ ok: true, duplicate: true, id: already.id });

  const before = Math.round((Number(account.balance) || 0) * 100) / 100;
  if (Math.abs(before - expected) >= 0.005) {
    return json({ error: "Saldo rekening ini baru saja berubah. Cek lagi angkanya lalu simpan ulang.", balance: before }, { status: 409 });
  }
  const delta = Math.round((actual - before) * 100) / 100;
  if (delta === 0) return json({ error: "Saldo sudah sama dengan yang tercatat — tidak ada yang perlu disesuaikan." }, { status: 400 });

  const side = delta > 0 ? "Masuk" : "Keluar";
  const amount = Math.abs(delta);
  const currency = account.currency || "IDR";
  const amountIdr = await resolveIdrAmount(currency, amount, undefined);
  const now = nowIso();
  if (daily) return adjustAsDailyTransactions(env, { userId, accountId, ref, before, actual, delta, amount, amountIdr, currency, date, userNote, now });
  const iso = `${date}T00:00:00.000Z`;
  const displayDate = new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
  const note = `Penyesuaian saldo${userNote ? ` · ${userNote}` : ""}`;
  const meta = JSON.stringify({ adjustRef: ref, adjustment: true, before, after: actual });
  const id = generateId();
  const balanceOk = "ABS(COALESCE(balance, 0) - ?) < 0.005";

  const res = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id, target_account_id,
                                 date, display_date, note, status, payload_json, created_at, updated_at)
       SELECT ?, ?, 'transfer', ?, ?, 'Penyesuaian saldo', ?, ?, ?, NULL, ?, ?, ?, 'VERIFIED', ?, ?, ?
        WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = ? AND ${refTaken})
          AND EXISTS (SELECT 1 FROM accounts WHERE id = ? AND user_id = ? AND ${balanceOk})`
    ).bind(id, userId, amount, amountIdr, `Penyesuaian ${side}`, currency, accountId, iso, displayDate, note, meta, now, now, userId, ref, accountId, userId, before),
    env.DB.prepare(
      `UPDATE accounts SET balance = ROUND(balance + ?, 2)
        WHERE id = ? AND user_id = ? AND ${balanceOk} AND EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)`
    ).bind(delta, accountId, userId, before, id, userId),
  ]);
  if (!res[0].meta.changes) {
    const dup = await env.DB.prepare(`SELECT id FROM transactions WHERE user_id = ? AND ${refTaken} LIMIT 1`).bind(userId, ref).first<{ id: string }>();
    if (dup) return json({ ok: true, duplicate: true, id: dup.id });
    return json({ error: "Saldo rekening ini baru saja berubah. Cek lagi angkanya lalu simpan ulang." }, { status: 409 });
  }
  return json({ ok: true, id, delta, balance: actual }, { status: 201 });
}

async function adjustAsDailyTransactions(
  env: Env,
  a: { userId: string; accountId: string; ref: string; before: number; actual: number; delta: number; amount: number; amountIdr: number; currency: string; date: string; userNote: string; now: string }
) {
  const { userId, accountId, ref, before, actual, delta, amount, currency, date, now } = a;
  const DAY = 86400e3;
  const last = await env.DB.prepare(
    `SELECT MAX(d) AS d FROM (
       SELECT date(substr(date, 1, 19), '+7 hours') AS d FROM transactions
        WHERE user_id = ? AND (account_id = ? OR target_account_id = ?)
     ) WHERE d <= ?`
  ).bind(userId, accountId, accountId, date).first<{ d: string | null }>();
  const endMs = Date.parse(`${date}T00:00:00Z`);
  let startMs = endMs;
  if (last?.d && /^\d{4}-\d{2}-\d{2}$/.test(last.d) && last.d < date) startMs = Date.parse(`${last.d}T00:00:00Z`) + DAY;
  startMs = Math.max(startMs, endMs - (ADJUST_DAILY_MAX_DAYS - 1) * DAY);
  const unit = currency === "IDR" || currency === "JPY" ? 1 : 0.01;
  const units = Math.round(amount / unit);
  const days = Math.max(1, Math.min(Math.round((endMs - startMs) / DAY) + 1, units));
  startMs = endMs - (days - 1) * DAY;
  const base = Math.floor(units / days);
  const parts = Array.from({ length: days }, (_, k) => {
    const u = k === days - 1 ? units - base * (days - 1) : base;
    return Math.round(u * unit * 100) / 100;
  });
  const rate = amount > 0 ? a.amountIdr / amount : 1;
  const type = delta > 0 ? "pemasukan" : "pengeluaran";
  const category = delta > 0 ? "Pemasukan tak tercatat" : "Pengeluaran tak tercatat";
  const note = `Penyesuaian saldo${a.userNote ? ` · ${a.userNote}` : ""}${days > 1 ? " · dibagi per hari" : ""}`;
  const fmt = new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "long", year: "numeric", timeZone: "UTC" });
  const refTaken = `CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.adjustRef') END = ?`;
  const balanceOk = "ABS(COALESCE(balance, 0) - ?) < 0.005";
  const ids = parts.map(() => generateId());
  const firstExists = "EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)";
  const insertSql = `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id, target_account_id,
                                 date, display_date, note, status, payload_json, created_at, updated_at)
       SELECT ?, ?, ?, ?, ?, ?, NULL, ?, ?, NULL, ?, ?, ?, 'VERIFIED', ?, ?, ?`;
  const stmts: D1PreparedStatement[] = parts.map((part, k) => {
    const day = new Date(startMs + k * DAY).toISOString().slice(0, 10);
    const iso = `${day}T00:00:00.000Z`;
    const meta = JSON.stringify(
      k === 0
        ? { adjustRef: ref, adjustment: true, daily: true, before, after: actual, parts: days }
        : { adjustGroup: ref, adjustment: true, daily: true }
    );
    const values = [ids[k], userId, type, part, Math.round(part * rate * 100) / 100, category, currency, accountId, iso, fmt.format(new Date(iso)), note, meta, now, now];
    return k === 0
      ? env.DB.prepare(`${insertSql}
        WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = ? AND ${refTaken})
          AND EXISTS (SELECT 1 FROM accounts WHERE id = ? AND user_id = ? AND ${balanceOk})`).bind(...values, userId, ref, accountId, userId, before)
      : env.DB.prepare(`${insertSql} WHERE ${firstExists}`).bind(...values, ids[0], userId);
  });
  stmts.push(
    env.DB.prepare(
      `UPDATE accounts SET balance = ROUND(balance + ?, 2)
        WHERE id = ? AND user_id = ? AND ${balanceOk} AND ${firstExists}`
    ).bind(delta, accountId, userId, before, ids[0], userId),
    env.DB.prepare(
      type === "pemasukan"
        ? `UPDATE users SET total_income = COALESCE(total_income, 0) + ?, total_wealth = COALESCE(total_wealth, 0) + ? WHERE id = ? AND ${firstExists}`
        : `UPDATE users SET total_expenses = COALESCE(total_expenses, 0) + ?, total_wealth = COALESCE(total_wealth, 0) - ? WHERE id = ? AND ${firstExists}`
    ).bind(amount, amount, userId, ids[0], userId)
  );
  const res = await env.DB.batch(stmts);
  if (!res[0].meta.changes) {
    const dup = await env.DB.prepare(`SELECT id FROM transactions WHERE user_id = ? AND ${refTaken} LIMIT 1`).bind(userId, ref).first<{ id: string }>();
    if (dup) return json({ ok: true, duplicate: true, id: dup.id });
    return json({ error: "Saldo rekening ini baru saja berubah. Cek lagi angkanya lalu simpan ulang." }, { status: 409 });
  }
  return json(
    { ok: true, id: ids[0], delta, balance: actual, daily: true, days, from: new Date(startMs).toISOString().slice(0, 10), to: date },
    { status: 201 }
  );
}
