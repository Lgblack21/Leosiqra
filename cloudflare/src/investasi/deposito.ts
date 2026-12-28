import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { loadInvestmentRow, round2, type InvestmentLedgerRow, investmentEffectStatements } from "./buku-besar";
import { json } from "../dasar/http";
import { requireOwnedAccount } from "./posisi";
import { todayWIB, generateId, nowIso } from "../dasar/umum";
import { computeDepositResult, findProjectionRowId, daysBetweenIso } from "./bunga";
import { resolveIdrAmount } from "../uang/kurs";
import { NON_ACCOUNT_IDS } from "../uang/catat";

export async function handleDepositCairkan(request: Request, env: Env, investmentId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const dep = await loadInvestmentRow(env, userId, investmentId);
  if (!dep) return json({ error: "Deposito tidak ditemukan." }, { status: 404 });
  if (dep.type !== "Deposito" || dep.transaction_type !== "Penempatan" || dep.status !== "Active") {
    return json({ error: "Deposito ini sudah tidak aktif." }, { status: 409 });
  }
  const account = await requireOwnedAccount(env, userId, dep.account_id);
  if (!account) return json({ error: "Rekening sumber deposito tidak ditemukan." }, { status: 400 });

  const today = todayWIB();
  const invested = Number(dep.amount_invested) || 0;
  const matured = !dep.target_date || dep.target_date.slice(0, 10) <= today;
  const interest = matured
    ? round2(computeDepositResult(invested, Number(dep.return_percentage) || 0, Number(dep.tax_percentage) || 0, Number(dep.duration_days) || 0).interestOnly)
    : 0;
  const total = round2(invested + interest);
  const idrRatio = invested > 0 && Number(dep.amount_idr) > 0 ? Number(dep.amount_idr) / invested : 1;
  const closeId = generateId();
  const now = nowIso();
  const closing: InvestmentLedgerRow = {
    id: closeId, name: `${dep.name} (Dicairkan${matured ? "" : " - Awal"})`, type: "Deposito", transaction_type: "Penarikan",
    amount_invested: invested, amount_idr: invested * idrRatio, current_value: total, current_value_idr: total * idrRatio,
    currency: dep.currency, account_id: account.id,
  };
  const guard = { sql: "EXISTS (SELECT 1 FROM investments WHERE id = ? AND user_id = ?)", binds: [closeId, userId] };
  const projectionId = await findProjectionRowId(env, dep.id, userId, dep.name ?? "");
  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO investments (id, user_id, name, type, platform, category, amount_invested, amount_idr, current_value,
                                current_value_idr, return_percentage, tax_percentage, currency, transaction_type, account_id,
                                date_invested, target_date, duration_days, status, related_investment_id, created_at, updated_at)
       SELECT ?, ?, ?, 'Deposito', platform, category, ?, ?, ?, ?, return_percentage, tax_percentage, currency, 'Penarikan', ?,
              ?, ?, duration_days, 'Closed', id, ?, ?
         FROM investments WHERE id = ? AND user_id = ? AND status = 'Active'`
    ).bind(
      closeId, userId, closing.name, closing.amount_invested, closing.amount_idr, total, closing.current_value_idr, account.id,
      `${today}T00:00:00.000Z`, `${today}T00:00:00.000Z`, now, now, dep.id, userId
    ),
    env.DB.prepare(`UPDATE investments SET status = 'Closed', updated_at = ? WHERE id = ? AND user_id = ? AND ${guard.sql}`)
      .bind(now, dep.id, userId, ...guard.binds),
    ...(projectionId
      ? [env.DB.prepare(`DELETE FROM investments WHERE id = ? AND user_id = ? AND status = 'Planned' AND ${guard.sql}`).bind(projectionId, userId, ...guard.binds)]
      : []),
    ...investmentEffectStatements(env, userId, closing, 1, guard, {
      date: today,
      note: matured ? `Deposito ${dep.name} dicairkan` : `Deposito ${dep.name} dicairkan sebelum jatuh tempo, bunga hangus`,
    }),
  ]);
  if (!results[0]?.meta.changes) return json({ error: "Deposito ini baru saja berubah. Muat ulang lalu coba lagi." }, { status: 409 });
  return json({ ok: true, id: closeId, total, matured }, { status: 201 });
}

interface DepositRow {
  id: string;
  user_id: string;
  name: string;
  platform: string | null;
  amount_invested: number;
  amount_idr: number;
  return_percentage: number;
  tax_percentage: number;
  currency: string;
  category: string | null;
  account_id: string | null;
  date_invested: string;
  target_date: string;
  maturity_action: string | null;
}

const addMonthsIso = (iso: string, months: number) => {
  const d = new Date(iso);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString();
};

const processMaturedDeposit = async (env: Env, inv: DepositRow) => {
  const invested = Number(inv.amount_invested) || 0;
  const rate = Number(inv.return_percentage) || 0;
  const taxRate = Number(inv.tax_percentage) || 0;
  const currency = inv.currency || "IDR";
  const days = daysBetweenIso(inv.date_invested, inv.target_date);
  const raw = computeDepositResult(invested, rate, taxRate, days);
  const interestOnly = round2(raw.interestOnly);
  const totalResult = round2(invested + interestOnly);
  const action = inv.maturity_action || "cairkan";
  const today = inv.target_date.slice(0, 10);
  const projectionId = await findProjectionRowId(env, inv.id, inv.user_id, inv.name);
  const now = nowIso();
  const token = `${now}#${generateId()}`;
  const claimed = { sql: "EXISTS (SELECT 1 FROM investments WHERE id = ? AND updated_at = ?)", binds: [inv.id, token] };
  const claimWhere = "id = ? AND user_id = ? AND status = 'Active' AND target_date = ?";

  if (action === "cairkan") {
    const totalResultIdr = await resolveIdrAmount(currency, totalResult, undefined);
    const investedIdr = await resolveIdrAmount(currency, invested, undefined);
    const closingId = generateId();
    const closing: InvestmentLedgerRow = {
      id: closingId, name: `${inv.name} (Dicairkan)`, type: "Deposito", transaction_type: "Penarikan",
      amount_invested: invested, amount_idr: investedIdr, current_value: totalResult, current_value_idr: totalResultIdr,
      currency, account_id: inv.account_id,
    };
    await env.DB.batch([
      env.DB.prepare(`UPDATE investments SET status = 'Closed', updated_at = ? WHERE ${claimWhere}`)
        .bind(token, inv.id, inv.user_id, inv.target_date),
      env.DB.prepare(
        `INSERT INTO investments (
          id, user_id, name, type, platform, amount_invested, amount_idr, current_value, current_value_idr,
          return_percentage, tax_percentage, currency, transaction_type, category, account_id,
          date_invested, target_date, duration_days, status, related_investment_id, created_at, updated_at
        ) SELECT ?, ?, ?, 'Deposito', ?, ?, ?, ?, ?, ?, ?, ?, 'Penarikan', ?, ?, ?, ?, ?, 'Closed', ?, ?, ? WHERE ${claimed.sql}`
      ).bind(
        closingId, inv.user_id, closing.name, inv.platform, invested, investedIdr, totalResult, totalResultIdr, rate, taxRate,
        currency, inv.category, inv.account_id, inv.target_date, inv.target_date, days, inv.id, now, now, ...claimed.binds
      ),
      ...(projectionId
        ? [env.DB.prepare(`DELETE FROM investments WHERE id = ? AND status = 'Planned' AND ${claimed.sql}`).bind(projectionId, ...claimed.binds)]
        : []),
      ...investmentEffectStatements(env, inv.user_id, closing, 1, claimed, {
        date: today,
        note: `[Otomatis] Deposito ${inv.name} cair jatuh tempo (pokok+bunga)`,
        label: "Deposito - Penarikan (Otomatis)",
      }),
    ]);
    return;
  }

  const newDateInvested = inv.target_date;
  const newTargetDate = addMonthsIso(inv.target_date, 1);
  const newDurationDays = daysBetweenIso(newDateInvested, newTargetDate);

  if (action === "aro_bunga") {
    const interestOnlyIdr = await resolveIdrAmount(currency, interestOnly, undefined);
    const nextResult = computeDepositResult(invested, rate, taxRate, newDurationDays);
    const nextTotalIdr = await resolveIdrAmount(currency, nextResult.totalResult, undefined);
    const hasAccount = Boolean(inv.account_id) && !NON_ACCOUNT_IDS.has(inv.account_id ?? "");
    await env.DB.batch([
      env.DB.prepare(`UPDATE investments SET date_invested = ?, target_date = ?, duration_days = ?, updated_at = ? WHERE ${claimWhere}`)
        .bind(newDateInvested, newTargetDate, newDurationDays, token, inv.id, inv.user_id, inv.target_date),
      ...(hasAccount
        ? [
            env.DB.prepare(`UPDATE accounts SET balance = ROUND(balance + ?, 2) WHERE id = ? AND user_id = ? AND ${claimed.sql}`)
              .bind(interestOnly, inv.account_id, inv.user_id, ...claimed.binds),
            env.DB.prepare(
              `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id,
                                         date, display_date, note, status, related_id, related_type, created_at, updated_at)
               SELECT ?, ?, 'pemasukan', ?, ?, 'Investasi', 'Deposito - Bunga (Otomatis)', ?, ?, ?, ?, ?, 'VERIFIED', ?, 'investasi', ?, ?
                WHERE ${claimed.sql}`
            ).bind(
              generateId(), inv.user_id, round2(interestOnly), interestOnlyIdr, currency, inv.account_id, today, today,
              `[Otomatis] Bunga deposito ${inv.name} cair ke rekening, pokok diperpanjang 1 bulan`, inv.id, now, now, ...claimed.binds
            ),
          ]
        : []),
      env.DB.prepare(
        `UPDATE users SET total_income = ROUND(COALESCE(total_income, 0) + ?, 2), total_wealth = ROUND(COALESCE(total_wealth, 0) + ?, 2)
          WHERE id = ? AND ${claimed.sql}`
      ).bind(interestOnly, interestOnly, inv.user_id, ...claimed.binds),
      ...(projectionId
        ? [
            env.DB.prepare(
              `UPDATE investments SET amount_invested = ?, amount_idr = ?, current_value = ?, current_value_idr = ?,
                      date_invested = ?, target_date = ?, duration_days = ?, updated_at = ?
                WHERE id = ? AND ${claimed.sql}`
            ).bind(
              nextResult.totalResult, nextTotalIdr, nextResult.totalResult, nextTotalIdr, newTargetDate, newTargetDate,
              newDurationDays, now, projectionId, ...claimed.binds
            ),
          ]
        : []),
    ]);
    return;
  }

  if (action === "aro_full") {
    const newInvested = totalResult;
    const newInvestedIdr = await resolveIdrAmount(currency, newInvested, undefined);
    const nextResult = computeDepositResult(newInvested, rate, taxRate, newDurationDays);
    const nextTotalIdr = await resolveIdrAmount(currency, nextResult.totalResult, undefined);
    await env.DB.batch([
      env.DB.prepare(
        `UPDATE investments SET amount_invested = ?, amount_idr = ?, current_value = ?, current_value_idr = ?,
                date_invested = ?, target_date = ?, duration_days = ?, updated_at = ?
          WHERE ${claimWhere}`
      ).bind(
        newInvested, newInvestedIdr, newInvested, newInvestedIdr, newDateInvested, newTargetDate, newDurationDays, token,
        inv.id, inv.user_id, inv.target_date
      ),
      env.DB.prepare(`UPDATE users SET total_investment = ROUND(COALESCE(total_investment, 0) + ?, 2) WHERE id = ? AND ${claimed.sql}`)
        .bind(interestOnly, inv.user_id, ...claimed.binds),
      ...(projectionId
        ? [
            env.DB.prepare(
              `UPDATE investments SET amount_invested = ?, amount_idr = ?, current_value = ?, current_value_idr = ?,
                      date_invested = ?, target_date = ?, duration_days = ?, updated_at = ?
                WHERE id = ? AND ${claimed.sql}`
            ).bind(
              nextResult.totalResult, nextTotalIdr, nextResult.totalResult, nextTotalIdr, newTargetDate, newTargetDate,
              newDurationDays, now, projectionId, ...claimed.binds
            ),
          ]
        : []),
    ]);
  }
};

export const processMaturedDeposits = async (env: Env) => {
  const { results } = await env.DB.prepare(
    `SELECT id, user_id, name, platform, amount_invested, amount_idr, return_percentage, tax_percentage,
            currency, category, account_id, date_invested, target_date, maturity_action
       FROM investments
      WHERE type = 'Deposito' AND status = 'Active' AND transaction_type = 'Penempatan'
        AND target_date IS NOT NULL AND target_date <= ?`
  )
    .bind(nowIso())
    .all<DepositRow>();

  for (const inv of results ?? []) {
    try {
      await processMaturedDeposit(env, inv);
    } catch (error) {
      console.error(`Gagal memproses jatuh tempo deposito ${inv.id}:`, error);
    }
  }
};
