import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import { assertOwnAccounts } from "../uang/catat";
import { generateId, nowIso } from "../dasar/umum";
import { resolveIdrAmount } from "../uang/kurs";
import { buildInvestmentPosition, requireOwnedAccount, POSITION_COLUMNS, positionValue } from "./posisi";
import {
  type InvestmentLedgerRow,
  investmentEffectStatements,
  investmentTxLabel,
  loadInvestmentRow,
  deleteLinkedInvestmentTxStatement,
} from "./buku-besar";

export async function handleListInvestments(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const url = new URL(request.url);
  const type = url.searchParams.get("type");
  const rows = type
    ? await env.DB.prepare(
        `SELECT *
           FROM investments
          WHERE user_id = ? AND type = ?
          ORDER BY created_at DESC`
      )
        .bind(authResult.session.user.id, type)
        .all()
    : await env.DB.prepare(
        `SELECT *
           FROM investments
          WHERE user_id = ?
          ORDER BY created_at DESC`
      )
        .bind(authResult.session.user.id)
        .all();

  return json({ items: rows.results });
}

export async function handleCreateInvestment(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<Record<string, unknown>>(request);
  const accountError = await assertOwnAccounts(env, authResult.session.user.id, [payload.account_id]);
  if (accountError) return accountError;
  const id = generateId();
  const currency = String(payload.currency ?? "IDR");
  const amountInvested = Number(payload.amount_invested ?? 0);
  const currentValue = Number(payload.current_value ?? 0);
  const amountIdr = await resolveIdrAmount(currency, amountInvested, payload.amount_idr);
  const currentValueIdr = await resolveIdrAmount(currency, currentValue, payload.current_value_idr);
  await env.DB.prepare(
    `INSERT INTO investments (
      id, user_id, name, type, platform, amount_invested, amount_idr, current_value, current_value_idr,
      return_percentage, tax_percentage, currency, duration_months, transaction_type, category, account_id,
      logo_url, quantity, unit, price_per_unit, stock_code, exchange_code, shares_count, price_per_share,
      date_invested, target_date, duration_days, status, maturity_action, related_investment_id, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      authResult.session.user.id,
      String(payload.name ?? ""),
      String(payload.type ?? "Lainnya"),
      payload.platform ?? null,
      amountInvested,
      amountIdr,
      currentValue,
      currentValueIdr,
      Number(payload.return_percentage ?? 0),
      Number(payload.tax_percentage ?? 0),
      String(payload.currency ?? "IDR"),
      Number(payload.duration_months ?? 0),
      payload.transaction_type ?? null,
      payload.category ?? null,
      payload.account_id ?? null,
      payload.logo_url ?? null,
      Number(payload.quantity ?? 0),
      payload.unit ?? null,
      Number(payload.price_per_unit ?? 0),
      payload.stock_code ?? null,
      payload.exchange_code ?? null,
      Number(payload.shares_count ?? 0),
      Number(payload.price_per_share ?? 0),
      payload.date_invested ?? null,
      payload.target_date ?? null,
      Number(payload.duration_days ?? 0),
      payload.status ?? "Active",
      payload.maturity_action ?? null,
      payload.related_investment_id ?? null,
      nowIso(),
      nowIso()
    )
    .run();

  return json({ ok: true, id }, { status: 201 });
}

export async function handleUpdateInvestment(request: Request, env: Env, investmentId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<Record<string, unknown>>(request);
  const accountError = await assertOwnAccounts(env, authResult.session.user.id, [payload.account_id]);
  if (accountError) return accountError;
  const allowed = new Set([
    "name",
    "type",
    "platform",
    "amount_invested",
    "amount_idr",
    "current_value",
    "current_value_idr",
    "return_percentage",
    "tax_percentage",
    "currency",
    "duration_months",
    "transaction_type",
    "category",
    "account_id",
    "logo_url",
    "quantity",
    "unit",
    "price_per_unit",
    "stock_code",
    "exchange_code",
    "shares_count",
    "price_per_share",
    "date_invested",
    "target_date",
    "duration_days",
    "status",
    "maturity_action",
    "related_investment_id",
  ]);
  const entries = Object.entries(payload).filter(([key]) => allowed.has(key));
  if (entries.length === 0) {
    return json({ error: "Tidak ada field yang bisa diperbarui." }, { status: 400 });
  }

  const assignments = entries.map(([key]) => `${key} = ?`).join(", ");
  const values = entries.map(([, value]) => value);
  const result = await env.DB.prepare(
    `UPDATE investments
        SET ${assignments}, updated_at = ?
      WHERE id = ? AND user_id = ?`
  )
    .bind(...values, nowIso(), investmentId, authResult.session.user.id)
    .run();

  if (!result.meta.changes) {
    return json({ error: "Investasi tidak ditemukan." }, { status: 404 });
  }

  return json({ ok: true });
}

export async function handleInvestmentEntry(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const payload = await parseJson<Record<string, unknown>>(request);

  const built = await buildInvestmentPosition(payload);
  if ("error" in built) return json({ error: built.error }, { status: 400 });
  const account = await requireOwnedAccount(env, userId, payload.account_id);
  if (!account) return json({ error: "Pilih rekening sumber dana." }, { status: 400 });

  const clientId = typeof payload.id === "string" && /^[0-9a-f-]{16,64}$/i.test(payload.id) ? payload.id : null;
  const id = clientId ?? generateId();
  const pos = built.position;
  const cols = ["id", "user_id", "account_id", ...POSITION_COLUMNS, "created_at", "updated_at"];
  const now = nowIso();
  const values = [id, userId, account.id, ...POSITION_COLUMNS.map((c) => positionValue(pos, c)), now, now];
  const row: InvestmentLedgerRow = {
    id, name: String(pos.name), type: String(pos.type), transaction_type: String(pos.transaction_type),
    amount_invested: Number(pos.amount_invested), amount_idr: Number(pos.amount_idr),
    current_value: Number(pos.current_value), current_value_idr: Number(pos.current_value_idr),
    currency: String(pos.currency), account_id: account.id,
  };
  const guard = { sql: "EXISTS (SELECT 1 FROM investments WHERE id = ? AND user_id = ? AND created_at = ?)", binds: [id, userId, now] };
  try {
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO investments (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`).bind(...values),
      ...investmentEffectStatements(env, userId, row, 1, guard, { date: built.date, note: `[Baru] ${investmentTxLabel(row)}` }),
    ]);
  } catch (error) {
    if (clientId) {
      const existing = await env.DB.prepare("SELECT 1 AS ok FROM investments WHERE id = ? AND user_id = ?")
        .bind(clientId, userId)
        .first<{ ok: number }>();
      if (existing) return json({ ok: true, id, duplicate: true });
    }
    throw error;
  }
  if (pos.exchange_code === "SBN") {
    const raw = (payload.sbn ?? {}) as Record<string, unknown>;
    const kupon = Number(raw.kupon);
    const jt = typeof raw.jatuh_tempo === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.jatuh_tempo) ? raw.jatuh_tempo : null;
    if (Number.isFinite(kupon) && kupon > 0 && kupon < 0.5) {
      const info = { sbn: { kupon: Math.round(kupon * 1e6) / 1e6, jatuhTempo: jt, mengambang: raw.mengambang === true } };
      await env.DB.prepare("UPDATE investments SET payload_json = ? WHERE id = ? AND user_id = ?").bind(JSON.stringify(info), id, userId).run().catch((e) => console.error("SBN payload:", e));
    }
  }
  return json({ ok: true, id }, { status: 201 });
}

export async function handleInvestmentRebook(request: Request, env: Env, investmentId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const payload = await parseJson<Record<string, unknown>>(request);
  const old = await loadInvestmentRow(env, userId, investmentId);
  if (!old) return json({ error: "Investasi tidak ditemukan." }, { status: 404 });
  if (old.status === "Planned") return json({ error: "Baris proyeksi tidak bisa diedit." }, { status: 409 });

  const keepCode = payload.stock_code === undefined && (old.exchange_code === "RD" || old.exchange_code === "OBL" || old.exchange_code === "SBN") ? { stock_code: old.stock_code, exchange_code: old.exchange_code } : {};
  const built = await buildInvestmentPosition({ ...payload, ...keepCode, type: payload.type ?? old.type });
  if ("error" in built) return json({ error: built.error }, { status: 400 });
  const account = await requireOwnedAccount(env, userId, payload.account_id ?? old.account_id);
  if (!account) return json({ error: "Pilih rekening sumber dana." }, { status: 400 });

  const now = nowIso();
  const token = `${now}#${generateId()}`;
  const pos: Record<string, unknown> = { ...built.position, status: old.status === "Closed" && built.position.transaction_type !== "Penarikan" ? old.status : built.position.status };
  const assignments = [...POSITION_COLUMNS, "account_id"].map((c) => `${c} = ?`).join(", ");
  const newRow: InvestmentLedgerRow = {
    id: old.id, name: String(pos.name), type: String(pos.type), transaction_type: String(pos.transaction_type),
    amount_invested: Number(pos.amount_invested), amount_idr: Number(pos.amount_idr),
    current_value: Number(pos.current_value), current_value_idr: Number(pos.current_value_idr),
    currency: String(pos.currency), account_id: account.id,
  };
  const guard = { sql: "EXISTS (SELECT 1 FROM investments WHERE id = ? AND user_id = ? AND updated_at = ?)", binds: [old.id, userId, token] };
  const results = await env.DB.batch([
    env.DB.prepare(`UPDATE investments SET updated_at = ? WHERE id = ? AND user_id = ? AND updated_at IS ?`)
      .bind(token, old.id, userId, old.updated_at),
    ...investmentEffectStatements(env, userId, old, -1, guard),
    deleteLinkedInvestmentTxStatement(env, userId, old, guard),
    env.DB.prepare(`UPDATE investments SET ${assignments} WHERE id = ? AND user_id = ? AND ${guard.sql}`)
      .bind(...POSITION_COLUMNS.map((c) => positionValue(pos, c)), account.id, old.id, userId, ...guard.binds),
    ...investmentEffectStatements(env, userId, newRow, 1, guard, { date: built.date, note: `[Update] ${investmentTxLabel(newRow)}` }),
  ]);
  if (!results[0]?.meta.changes) return json({ error: "Investasi ini baru saja berubah. Muat ulang lalu coba lagi." }, { status: 409 });
  return json({ ok: true, id: old.id });
}

export async function handleDeleteInvestment(request: Request, env: Env, investmentId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }
  const userId = authResult.session.user.id;

  if (new URL(request.url).searchParams.get("reverse") !== "1") {
    const result = await env.DB.prepare("DELETE FROM investments WHERE id = ? AND user_id = ?")
      .bind(investmentId, userId)
      .run();

    if (!result.meta.changes) {
      return json({ error: "Investasi tidak ditemukan." }, { status: 404 });
    }

    return json({ ok: true });
  }

  const row = await loadInvestmentRow(env, userId, investmentId);
  if (!row) return json({ error: "Investasi tidak ditemukan." }, { status: 404 });

  const guard = { sql: "EXISTS (SELECT 1 FROM investments WHERE id = ? AND user_id = ?)", binds: [row.id, userId] };
  const statements: D1PreparedStatement[] = [
    ...investmentEffectStatements(env, userId, row, -1, guard),
    deleteLinkedInvestmentTxStatement(env, userId, row, guard),
  ];
  if (row.related_investment_id && (row.transaction_type === "Jual" || row.transaction_type === "Penjualan")) {
    const qtyCol = row.type === "Saham" ? "shares_count" : "quantity";
    const soldQty = Number(row.type === "Saham" ? row.shares_count : row.quantity) || 0;
    statements.push(
      env.DB.prepare(
        `UPDATE investments SET ${qtyCol} = COALESCE(${qtyCol}, 0) + ?, amount_invested = amount_invested + ?,
                amount_idr = COALESCE(amount_idr, 0) + ?, current_value = current_value + ?,
                current_value_idr = COALESCE(current_value_idr, 0) + ?, status = 'Active', updated_at = ?
          WHERE id = ? AND user_id = ? AND status IN ('Active', 'Closed') AND ${guard.sql}`
      ).bind(
        soldQty, Number(row.amount_invested) || 0, Number(row.amount_idr) || 0, Number(row.amount_invested) || 0,
        Number(row.amount_idr) || 0, nowIso(), row.related_investment_id, userId, ...guard.binds
      )
    );
  } else if (row.related_investment_id && row.type === "Deposito" && row.transaction_type === "Penarikan") {
    statements.push(
      env.DB.prepare(
        `UPDATE investments SET status = 'Active', updated_at = ?
          WHERE id = ? AND user_id = ? AND transaction_type = 'Penempatan' AND status = 'Closed' AND ${guard.sql}`
      ).bind(nowIso(), row.related_investment_id, userId, ...guard.binds)
    );
  }
  statements.push(
    env.DB.prepare("DELETE FROM investments WHERE id = ? AND user_id = ?").bind(row.id, userId),
  );
  const results = await env.DB.batch(statements);
  if (!results[results.length - 1]?.meta.changes) {
    return json({ error: "Investasi tidak ditemukan." }, { status: 404 });
  }
  return json({ ok: true });
}
