import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { parseJson, json } from "../dasar/http";
import { isRealDateStr } from "../dasar/masukan";
import { todayWIB, nowIso, generateId } from "../dasar/umum";
import { sanitizeDebtDue, quickTxBalanceStatements } from "./catat";

const SPLIT_MAX_PEOPLE = 20;

export async function handleSplitDebt(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const raw = await parseJson<Record<string, unknown>>(request);
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
  const total = typeof raw.total === "number" && Number.isFinite(raw.total) ? Math.round(raw.total) : 0;
  if (total < 1 || total > 1e12) return json({ error: "Isi total tagihannya." }, { status: 400 });
  const note = text(raw.note, 120);
  const myCategory = text(raw.my_category, 60) || "Lainnya";
  const seenNames = new Set<string>();
  const names = (Array.isArray(raw.names) ? raw.names : []).map((n) => text(n, 60)).filter((n) => n && !seenNames.has(n.toLowerCase()) && seenNames.add(n.toLowerCase()));
  if (!names.length) return json({ error: "Isi minimal satu nama yang ikut patungan." }, { status: 400 });
  if (names.length > SPLIT_MAX_PEOPLE) return json({ error: `Maksimal ${SPLIT_MAX_PEOPLE} orang.` }, { status: 400 });
  const includeMe = raw.include_me !== false;
  const requestId = typeof raw.request_id === "string" && /^[0-9a-f-]{36}$/i.test(raw.request_id) ? raw.request_id : null;
  if (!requestId) return json({ error: "Permintaan tidak valid. Muat ulang halaman." }, { status: 400 });
  const date = isRealDateStr(raw.date) && raw.date <= todayWIB() && raw.date >= "2000-01-01" ? raw.date : todayWIB();
  const due = sanitizeDebtDue(raw.due);
  const accountRow = typeof raw.account_id === "string" && raw.account_id
    ? await env.DB.prepare("SELECT id FROM accounts WHERE id = ? AND user_id = ? AND COALESCE(currency, 'IDR') = 'IDR'").bind(raw.account_id, userId).first<{ id: string }>()
    : null;
  if (!accountRow) return json({ error: "Pilih rekening Rupiah." }, { status: 400 });
  const applyBalance = raw.apply_balance !== false;
  const account = applyBalance ? accountRow : null;
  const parts = names.length + (includeMe ? 1 : 0);
  const base = Math.floor(total / parts);
  const shares = names.map((_, i) => base + (i === 0 ? total - base * parts : 0));
  const myShare = includeMe ? base : 0;
  const now = nowIso();
  const anchorId = generateId();
  const label = note || "Patungan";
  const anchorExists = "EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)";
  const stmts: D1PreparedStatement[] = [];
  const debtIds: string[] = [];
  names.forEach((name, i) => {
    const id = i === 0 ? anchorId : generateId();
    debtIds.push(id);
    const payload = JSON.stringify({ splitId: requestId, split: { total, people: parts }, ...(account ? { balanceApplied: true } : {}), ...(due ? { due } : {}) });
    const values = [id, userId, shares[i], shares[i], accountRow.id, name, shares[i], date, date, `[Patungan] ${label}`, payload, now, now];
    stmts.push(
      i === 0
        ? env.DB.prepare(
            `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id, lender_name, total_debt, installment_tenor,
               monthly_interest, total_interest, date, display_date, note, status, payment_status, payload_json, created_at, updated_at)
             SELECT ?, ?, 'debt', ?, ?, 'Piutang', 'Piutang', 'IDR', ?, ?, ?, 0, 0, 0, ?, ?, ?, 'PENDING', 'belum', ?, ?, ?
              WHERE NOT EXISTS (SELECT 1 FROM transactions WHERE user_id = ? AND type = 'debt' AND json_valid(payload_json) AND json_extract(payload_json, '$.splitId') = ?)`
          ).bind(...values, userId, requestId)
        : env.DB.prepare(
            `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id, lender_name, total_debt, installment_tenor,
               monthly_interest, total_interest, date, display_date, note, status, payment_status, payload_json, created_at, updated_at)
             SELECT ?, ?, 'debt', ?, ?, 'Piutang', 'Piutang', 'IDR', ?, ?, ?, 0, 0, 0, ?, ?, ?, 'PENDING', 'belum', ?, ?, ?
              WHERE ${anchorExists}`
          ).bind(...values, anchorId, userId)
    );
  });
  if (account) {
    stmts.push(env.DB.prepare(`UPDATE accounts SET balance = balance - ? WHERE id = ? AND user_id = ? AND ${anchorExists}`).bind(total - myShare, account.id, userId, anchorId, userId));
    if (myShare > 0) {
      const myId = generateId();
      stmts.push(
        env.DB.prepare(
          `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id, date, display_date, note, status, payload_json, created_at, updated_at)
           SELECT ?, ?, 'pengeluaran', ?, ?, ?, NULL, 'IDR', ?, ?, ?, ?, 'VERIFIED', ?, ?, ? WHERE ${anchorExists}`
        ).bind(myId, userId, myShare, myShare, myCategory, account.id, date, date, `Bagianku — ${label}`, JSON.stringify({ splitId: requestId }), now, now, anchorId, userId),
        ...quickTxBalanceStatements(env, userId, myId, account.id, "pengeluaran", myShare)
      );
    }
  }
  const results = await env.DB.batch(stmts);
  if (!results[0]?.meta.changes) return json({ error: "Patungan ini sudah tercatat." }, { status: 409 });
  try {
    const durableId = env.REALTIME_ROOM.idFromName(`member:${userId}`);
    await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", { method: "POST", body: JSON.stringify({ event: "transaction.created", payload: { id: anchorId, userId } }) });
  } catch {  }
  return json({ ok: true, ids: debtIds, shares: names.map((name, i) => ({ name, amount: shares[i] })), myShare }, { status: 201 });
}

export async function handlePayDebt(request: Request, env: Env, debtId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const payload = await parseJson<{ amount?: number; account_id?: string; date?: string }>(request);

  const debt = await env.DB.prepare(
    `SELECT id, amount, amount_idr, currency, category, account_id, lender_name, note, payment_status
       FROM transactions WHERE id = ? AND user_id = ? AND type = 'debt'`
  )
    .bind(debtId, userId)
    .first<{ id: string; amount: number; amount_idr: number; currency: string | null; category: string; account_id: string; lender_name: string | null; note: string | null; payment_status: string | null }>();
  if (!debt) return json({ error: "Catatan hutang/piutang tidak ditemukan." }, { status: 404 });
  if (debt.payment_status === "lunas") return json({ error: "Catatan ini sudah lunas." }, { status: 409 });

  const principal = Number(debt.amount) || 0;
  const paidRow = await env.DB.prepare(
    `SELECT COALESCE(SUM(amount), 0) AS paid FROM transactions WHERE user_id = ? AND related_id = ? AND related_type = 'debt'`
  )
    .bind(userId, debt.id)
    .first<{ paid: number }>();
  const remaining = Math.max(0, Math.round((principal - (Number(paidRow?.paid) || 0)) * 100) / 100);
  if (remaining <= 0) return json({ error: "Tidak ada sisa yang perlu dibayar." }, { status: 409 });

  const requested = Number(payload.amount);
  if (!Number.isFinite(requested) || requested <= 0) {
    return json({ error: "Nominal pembayaran harus lebih dari 0." }, { status: 400 });
  }
  const payNow = Math.min(Math.round(requested * 100) / 100, remaining);
  const settles = remaining - payNow <= 0.005;

  const ownAccount = async (id: unknown) =>
    typeof id === "string" && id
      ? await env.DB.prepare("SELECT id FROM accounts WHERE id = ? AND user_id = ?").bind(id, userId).first<{ id: string }>()
      : null;
  const account = (await ownAccount(payload.account_id)) ?? (await ownAccount(debt.account_id));
  if (!account) {
    return json({ error: "Pilih rekening untuk pembayaran ini.", needAccount: true }, { status: 400 });
  }

  const isHutang = debt.category === "Hutang";
  const financeType = isHutang ? "pengeluaran" : "pemasukan";
  const ratio = principal > 0 && Number(debt.amount_idr) > 0 ? Number(debt.amount_idr) / principal : 1;
  const amountIdr = payNow * ratio;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(payload.date ?? "")) ? String(payload.date) : todayWIB();
  const label = settles ? "Lunas" : "Cicilan";
  const note = `[${label}] ${debt.category} ${debt.lender_name ? `ke/dari ${debt.lender_name}` : ""} - ${debt.note || ""}`.replace(/\s+/g, " ").trim();
  const now = nowIso();
  const paymentId = generateId();
  const inserted = "EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)";

  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency,
         account_id, date, display_date, note, status, related_id, related_type, created_at, updated_at)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'VERIFIED', ?, 'debt', ?, ?
        WHERE (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE user_id = ? AND related_id = ? AND related_type = 'debt') + ? <= ? + 0.005
          AND NOT EXISTS (SELECT 1 FROM transactions WHERE id = ? AND payment_status = 'lunas')`
    ).bind(
      paymentId, userId, financeType, payNow, amountIdr, debt.category, `${debt.category} ${label}`, debt.currency || "IDR",
      account.id, date, date, note, debt.id, now, now,
      userId, debt.id, payNow, principal, debt.id
    ),
    env.DB.prepare(`UPDATE accounts SET balance = balance + ? WHERE id = ? AND user_id = ? AND ${inserted}`)
      .bind(isHutang ? -payNow : payNow, account.id, userId, paymentId, userId),
    env.DB.prepare(
      isHutang
        ? `UPDATE users SET total_expenses = COALESCE(total_expenses, 0) + ?, total_wealth = COALESCE(total_wealth, 0) - ? WHERE id = ? AND ${inserted}`
        : `UPDATE users SET total_income = COALESCE(total_income, 0) + ?, total_wealth = COALESCE(total_wealth, 0) + ? WHERE id = ? AND ${inserted}`
    ).bind(payNow, payNow, userId, paymentId, userId),
    env.DB.prepare(
      `UPDATE transactions SET payment_status = 'lunas', status = 'VERIFIED', updated_at = ?
        WHERE id = ? AND user_id = ? AND ${inserted}
          AND (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE user_id = ? AND related_id = ? AND related_type = 'debt') >= ? - 0.005`
    ).bind(now, debt.id, userId, paymentId, userId, userId, debt.id, principal),
  ]);

  if (!results[0]?.meta.changes) {
    return json({ error: "Tagihan ini baru saja berubah. Muat ulang lalu coba lagi." }, { status: 409 });
  }
  return json({ ok: true, id: paymentId, paid: payNow, remaining: Math.max(0, remaining - payNow), settled: settles }, { status: 201 });
}
