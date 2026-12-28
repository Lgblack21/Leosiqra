import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json, parseJson } from "../dasar/http";
import {
  clientTxId,
  ownTxExists,
  assertOwnAccounts,
  sanitizeDebtDue,
  sanitizeTxTags,
  insertTransactionRecord,
  quickTxBalanceStatements,
  debtBalanceDelta,
} from "./catat";
import { todayWIB, generateId, nowIso } from "../dasar/umum";
import { resolveIdrAmount } from "./kurs";
import { isShopBookPersonalTx, SHOP_BOOK_TX_LOCKED } from "../usaha/buku-pribadi";
import { stockRevertStatements } from "../usaha/stok-balik";
import { deleteAttachmentsForTransactions } from "./lampiran";
import { deletePlacesForTransactions } from "./tempat";

export async function handleListTransactions(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const url = new URL(request.url);
  const rawLimit = Number(url.searchParams.get("limit") ?? "50");
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 2000) : 50;
  const inputOnlyScope = authResult.session.scope === "input";
  const rows = await env.DB.prepare(
    `SELECT *
       FROM transactions
      WHERE user_id = ?${inputOnlyScope ? " AND substr(date, 1, 10) >= ?" : ""}
      ORDER BY date DESC, created_at DESC
      LIMIT ?`
  )
    .bind(
      ...(inputOnlyScope
        ? [authResult.session.user.id, new Date(Date.now() + 7 * 3_600_000 - 86_400_000).toISOString().slice(0, 10), limit]
        : [authResult.session.user.id, limit])
    )
    .all();

  return json({ items: rows.results });
}

export async function handleCreateTransaction(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<{
    type?: string;
    amount?: number;
    amount_idr?: number;
    category?: string;
    sub_category?: string;
    currency?: string;
    account_id?: string;
    target_account_id?: string;
    date?: string;
    display_date?: string;
    note?: string;
    status?: string;
    lender_name?: string;
    total_debt?: number;
    installment_tenor?: number;
    monthly_interest?: number;
    total_interest?: number;
    payment_status?: string;
    related_id?: string;
    related_type?: string;
    apply_balance?: boolean;
    tags?: unknown;
    due?: unknown;
    id?: unknown;
  }>(request);
  const clientId = clientTxId(payload.id);
  if (await ownTxExists(env, authResult.session.user.id, clientId)) return json({ ok: true, id: clientId, duplicate: true });
  const accountError = await assertOwnAccounts(env, authResult.session.user.id, [payload.account_id, payload.target_account_id]);
  if (accountError) return accountError;

  if (!payload.type || !payload.amount || !payload.date) {
    return json({ error: "type, amount, dan date wajib diisi." }, { status: 400 });
  }
  if (typeof payload.category !== "string") {
    return json({ error: "Kategori wajib dipilih." }, { status: 400 });
  }
  if (typeof payload.account_id !== "string") {
    return json({ error: "Rekening wajib dipilih." }, { status: 400 });
  }
  const due = payload.type === "debt" ? sanitizeDebtDue(payload.due) : undefined;
  if (payload.type === "debt" && payload.due != null && !due) return json({ error: "Jatuh tempo tidak valid." }, { status: 400 });
  const tagList = sanitizeTxTags(payload.tags);
  const extra: Record<string, unknown> = { ...(tagList?.length ? { tags: tagList } : {}), ...(due ? { due } : {}) };

  const { id, balanceApplied } = await insertTransactionRecord(env, authResult.session.user.id, {
    ...(clientId ? { id: clientId } : {}),
    type: payload.type,
    amount: payload.amount,
    amountIdr: payload.amount_idr,
    category: payload.category,
    subCategory: payload.sub_category,
    currency: payload.currency,
    accountId: payload.account_id,
    targetAccountId: payload.target_account_id,
    date: payload.date,
    displayDate: payload.display_date,
    status: payload.status,
    lenderName: payload.lender_name,
    totalDebt: payload.total_debt,
    installmentTenor: payload.installment_tenor,
    monthlyInterest: payload.monthly_interest,
    totalInterest: payload.total_interest,
    paymentStatus: payload.payment_status,
    relatedId: payload.related_id,
    relatedType: payload.related_type,
    note: payload.note,
    applyDebtBalance: payload.apply_balance === true,
    ...(Object.keys(extra).length ? { payload: extra } : {}),
  }).catch(async (error) => {
    if (clientId && (await ownTxExists(env, authResult.session.user.id, clientId))) return { id: clientId, balanceApplied: payload.apply_balance === true };
    throw error;
  });

  return json({ ok: true, id, balance_applied: balanceApplied }, { status: 201 });
}

export async function handleQuickTransaction(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }
  const userId = authResult.session.user.id;

  const payload = await parseJson<{
    type?: string;
    amount?: number;
    category?: string;
    sub_category?: string;
    account?: string;
    account_id?: string;
    note?: string;
    date?: string;
    id?: unknown;
  }>(request);
  const clientId = clientTxId(payload.id);
  if (await ownTxExists(env, userId, clientId)) return json({ ok: true, id: clientId, duplicate: true });

  const rawType = typeof payload.type === "string" ? payload.type.trim().toLowerCase() : "";
  const type = rawType === "pemasukan" ? "pemasukan" : rawType === "pengeluaran" ? "pengeluaran" : null;
  const amount = Number(payload.amount);
  if (!type || !Number.isFinite(amount) || amount <= 0) {
    return json({ error: "type (pengeluaran/pemasukan) dan amount wajib diisi." }, { status: 400 });
  }
  const accountIdParam = typeof payload.account_id === "string" ? payload.account_id.trim() : "";
  const accountName = typeof payload.account === "string" ? payload.account.trim() : "";
  if (!accountIdParam && !accountName) {
    return json({ error: "account wajib diisi." }, { status: 400 });
  }
  const today = todayWIB();
  const rawDate = typeof payload.date === "string" ? payload.date.trim().slice(0, 10) : "";
  if (rawDate && (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate) || rawDate > today)) {
    return json({ error: "Tanggal harus format YYYY-MM-DD dan tidak boleh di masa depan." }, { status: 400 });
  }
  const date = rawDate || today;

  const accounts = await env.DB.prepare("SELECT id, name, currency FROM accounts WHERE user_id = ?")
    .bind(userId)
    .all<{ id: string; name: string; currency: string }>();

  let match: { id: string; name: string; currency: string } | undefined;
  if (accountIdParam) {
    match = accounts.results?.find((a) => a.id === accountIdParam);
  } else {
    const needle = accountName.toLowerCase();
    match = accounts.results?.find((a) => a.name.toLowerCase() === needle);
    if (!match) {
      const partial = (accounts.results ?? []).filter((a) => a.name.toLowerCase().includes(needle));
      if (partial.length > 1) {
        return json(
          { error: `Nama akun "${accountName}" cocok ke beberapa rekening: ${partial.map((a) => a.name).join(", ")}. Tulis lebih lengkap.` },
          { status: 409 }
        );
      }
      match = partial[0];
    }
  }

  if (!match) {
    const available = (accounts.results ?? []).map((a) => a.name).join(", ") || "(belum ada rekening)";
    return json({ error: `Akun "${accountName || accountIdParam}" tidak ditemukan. Akun tersedia: ${available}` }, { status: 404 });
  }

  const currency = match.currency || "IDR";
  const amountIdr = await resolveIdrAmount(currency, amount, undefined);
  const id = clientId ?? generateId();
  const now = nowIso();

  try {
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO transactions (
           id, user_id, type, amount, amount_idr, category, sub_category, currency,
           account_id, date, display_date, note, status, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'VERIFIED', ?, ?)`
      ).bind(
        id, userId, type, amount, amountIdr, payload.category?.trim() || "Lainnya", payload.sub_category?.trim() || null,
        currency, match.id, date, date, payload.note?.trim() || null, now, now
      ),
      ...quickTxBalanceStatements(env, userId, id, match.id, type, amount),
    ]);
  } catch (error) {
    if (await ownTxExists(env, userId, clientId)) return json({ ok: true, id: clientId, duplicate: true });
    throw error;
  }

  try {
    const durableId = env.REALTIME_ROOM.idFromName(`member:${userId}`);
    await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", {
      method: "POST",
      body: JSON.stringify({ event: "transaction.created", payload: { id, userId } }),
    });
  } catch (error) {
    console.error("Realtime publish quick-transaction gagal (transaksi tetap tercatat):", error);
  }

  return json({ ok: true, id, matchedAccount: match.name, currency }, { status: 201 });
}

export async function handleUpdateTransaction(request: Request, env: Env, transactionId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }

  const payload = await parseJson<Record<string, unknown>>(request);
  const accountError = await assertOwnAccounts(env, authResult.session.user.id, [payload.account_id, payload.target_account_id]);
  if (accountError) return accountError;
  if (["type", "amount", "amount_idr", "currency", "account_id", "target_account_id", "related_id", "related_type"].some((k) => payload[k] !== undefined) && (await isShopBookPersonalTx(env, authResult.session.user.id, transactionId))) {
    return json({ error: SHOP_BOOK_TX_LOCKED }, { status: 409 });
  }
  const allowed = new Set([
    "type",
    "amount",
    "amount_idr",
    "category",
    "sub_category",
    "currency",
    "account_id",
    "target_account_id",
    "date",
    "display_date",
    "note",
    "status",
    "payment_status",
    "related_id",
    "related_type",
  ]);

  const entries = Object.entries(payload).filter(([key]) => allowed.has(key));
  const tags = payload.tags !== undefined ? sanitizeTxTags(payload.tags) : null;
  if (payload.tags !== undefined && tags === null) return json({ error: "Tag harus berupa daftar." }, { status: 400 });
  if (payload.reviewed !== undefined && typeof payload.reviewed !== "boolean") return json({ error: "reviewed harus true/false." }, { status: 400 });
  const reviewed = typeof payload.reviewed === "boolean" ? payload.reviewed : null;
  const due = sanitizeDebtDue(payload.due);
  if (payload.due !== undefined && due === undefined) return json({ error: "Jatuh tempo tidak valid." }, { status: 400 });
  if (due !== undefined) {
    const row = await env.DB.prepare("SELECT type FROM transactions WHERE id = ? AND user_id = ?")
      .bind(transactionId, authResult.session.user.id)
      .first<{ type: string | null }>();
    if (!row) return json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
    if (row.type !== "debt") return json({ error: "Jatuh tempo hanya untuk hutang/piutang." }, { status: 400 });
  }
  if (entries.length === 0 && tags === null && reviewed === null && due === undefined) {
    return json({ error: "Tidak ada field yang bisa diperbarui." }, { status: 400 });
  }

  const moneyFields = ["type", "amount", "amount_idr", "currency", "account_id", "category", "sub_category"];
  if (entries.some(([key]) => moneyFields.includes(key))) {
    const current = await env.DB.prepare("SELECT type, payload_json FROM transactions WHERE id = ? AND user_id = ?")
      .bind(transactionId, authResult.session.user.id)
      .first<{ type: string | null; payload_json: string | null }>();
    if (current?.type === "debt" && /"balanceApplied"\s*:\s*true/.test(current.payload_json ?? "")) {
      return json(
        { error: "Nominal/rekening catatan ini sudah memengaruhi saldo. Hapus catatannya lalu catat ulang supaya saldo tetap benar." },
        { status: 409 }
      );
    }
  }

  const assignments = [
    ...entries.map(([key]) => `${key} = ?`),
    ...(tags !== null || reviewed !== null || due !== undefined
      ? [
          `payload_json = ${due !== undefined ? "json_remove(" : ""}json_set(CASE WHEN json_valid(payload_json) THEN payload_json ELSE '{}' END${tags !== null ? ", '$.tags', json(?)" : ""}${reviewed !== null ? ", '$.reviewed', json(?)" : ""}${due ? ", '$.due', json(?)" : ""})${due !== undefined ? `, '$.dueRemindedFor'${due === null ? ", '$.due'" : ""})` : ""}`,
        ]
      : []),
  ].join(", ");
  const values = [
    ...entries.map(([, value]) => value),
    ...(tags !== null ? [JSON.stringify(tags)] : []),
    ...(reviewed !== null ? [reviewed ? "true" : "false"] : []),
    ...(due ? [JSON.stringify(due)] : []),
  ];

  const result = await env.DB.prepare(
    `UPDATE transactions
        SET ${assignments}
      WHERE id = ? AND user_id = ?`
  )
    .bind(...values, transactionId, authResult.session.user.id)
    .run();

  if (!result.meta.changes) {
    return json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
  }

  return json({ ok: true });
}

type DeletableTransactionRow = {
  id: string;
  type: string | null;
  amount: number | null;
  category: string | null;
  sub_category: string | null;
  payload_json: string | null;
  account_id: string | null;
  target_account_id: string | null;
  date: string | null;
  note: string | null;
  created_at: string | null;
  related_type?: string | null;
};

async function findTransferPair(env: Env, userId: string, row: DeletableTransactionRow) {
  const match = /^(.+) (Keluar|Masuk)$/.exec(row.sub_category ?? "");
  if (!match || !row.note || !row.date || !row.account_id) return null;
  const [, label, side] = match;
  const otherSide = side === "Keluar" ? "Masuk" : "Keluar";
  const expectedNote = row.note.replace(`[${label} ${side}]`, `[${label} ${otherSide}]`);
  if (expectedNote === row.note) return null;

  if (side === "Keluar") {
    if (!row.target_account_id || row.target_account_id === "Wallet") return null;
    return env.DB.prepare(
      `SELECT id, type, amount, category, sub_category, payload_json, account_id, target_account_id, date, note, created_at
         FROM transactions
        WHERE user_id = ? AND id != ? AND sub_category = ? AND account_id = ? AND date = ? AND note = ?
        ORDER BY ABS(julianday(created_at) - julianday(?)) ASC
        LIMIT 1`
    )
      .bind(userId, row.id, `${label} Masuk`, row.target_account_id, row.date, expectedNote, row.created_at)
      .first<DeletableTransactionRow>();
  }

  return env.DB.prepare(
    `SELECT id, type, amount, category, sub_category, payload_json, account_id, target_account_id, date, note, created_at
       FROM transactions
      WHERE user_id = ? AND id != ? AND sub_category = ? AND target_account_id = ? AND date = ? AND note = ?
      ORDER BY ABS(julianday(created_at) - julianday(?)) ASC
      LIMIT 1`
  )
    .bind(userId, row.id, `${label} Keluar`, row.account_id, row.date, expectedNote, row.created_at)
    .first<DeletableTransactionRow>();
}

function buildReversalStatements(env: Env, userId: string, row: DeletableTransactionRow) {
  if (row.related_type === "import") return [];
  const amount = Number(row.amount) || 0;
  const statements: D1PreparedStatement[] = [];
  const stillExists = "EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)";
  const isTransferSide = row.type === "transfer" || row.type === "topup";
  const side = /(Keluar|Masuk)$/.exec(row.sub_category ?? "")?.[1];

  let balanceDelta = 0;
  if (row.type === "pemasukan") balanceDelta = -amount;
  else if (row.type === "pengeluaran") balanceDelta = amount;
  else if (isTransferSide && side === "Keluar") balanceDelta = amount;
  else if (isTransferSide && side === "Masuk") balanceDelta = -amount;
  else if (row.type === "debt") {
    let applied = false;
    try {
      applied = Boolean((JSON.parse(row.payload_json || "{}") as { balanceApplied?: boolean }).balanceApplied);
    } catch {
      applied = false;
    }
    if (applied) balanceDelta = -debtBalanceDelta(row.category, row.sub_category, amount);
  }

  const accountId = row.account_id;
  if (balanceDelta !== 0 && accountId && accountId !== "General" && accountId !== "Wallet") {
    statements.push(
      env.DB.prepare(
        `UPDATE accounts SET balance = balance + ?
          WHERE id = ? AND user_id = ? AND ${stillExists}`
      ).bind(balanceDelta, accountId, userId, row.id, userId)
    );
  }

  if (row.type === "pemasukan") {
    statements.push(
      env.DB.prepare(
        `UPDATE users
            SET total_income = COALESCE(total_income, 0) - ?,
                total_wealth = COALESCE(total_wealth, 0) - ?
          WHERE id = ? AND ${stillExists}`
      ).bind(amount, amount, userId, row.id, userId)
    );
  } else if (row.type === "pengeluaran") {
    statements.push(
      env.DB.prepare(
        `UPDATE users
            SET total_expenses = COALESCE(total_expenses, 0) - ?,
                total_wealth = COALESCE(total_wealth, 0) + ?
          WHERE id = ? AND ${stillExists}`
      ).bind(amount, amount, userId, row.id, userId)
    );
  }

  return statements;
}

export async function handleDeleteTransaction(request: Request, env: Env, transactionId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) {
    return authResult.error;
  }
  const userId = authResult.session.user.id;

  const serverSideReversal = new URL(request.url).searchParams.get("reverse") === "1";
  if (await isShopBookPersonalTx(env, userId, transactionId)) return json({ error: SHOP_BOOK_TX_LOCKED }, { status: 409 });

  if (!serverSideReversal) {
    const revert = await stockRevertStatements(env, userId, [transactionId]);
    const batch = await env.DB.batch([...revert, env.DB.prepare("DELETE FROM transactions WHERE id = ? AND user_id = ?").bind(transactionId, userId)]);
    const result = batch[batch.length - 1];

    if (!result.meta.changes) {
      return json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
    }

    await deleteAttachmentsForTransactions(env, userId, [transactionId]);
    await deletePlacesForTransactions(env, userId, [transactionId]);
    return json({ ok: true, deletedIds: [transactionId] });
  }

  const row = await env.DB.prepare(
    `SELECT id, type, amount, category, sub_category, payload_json, account_id, target_account_id, date, note, created_at, related_type
       FROM transactions
      WHERE id = ? AND user_id = ?`
  )
    .bind(transactionId, userId)
    .first<DeletableTransactionRow>();

  if (!row) {
    return json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
  }

  const rows = [row];
  const pair = await findTransferPair(env, userId, row);
  if (pair) rows.push(pair);

  const statements: D1PreparedStatement[] = [...(await stockRevertStatements(env, userId, rows.map((item) => item.id)))];
  for (const item of rows) {
    statements.push(...buildReversalStatements(env, userId, item));
    statements.push(
      env.DB.prepare("DELETE FROM transactions WHERE id = ? AND user_id = ?").bind(item.id, userId)
    );
  }

  await env.DB.batch(statements);

  await deleteAttachmentsForTransactions(env, userId, rows.map((item) => item.id));
  await deletePlacesForTransactions(env, userId, rows.map((item) => item.id));
  return json({ ok: true, deletedIds: rows.map((item) => item.id) });
}
