import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { parseJson, json } from "../dasar/http";
import { loadInvestmentRow, INVESTMENT_OUTFLOW_TYPES, round2, type InvestmentLedgerRow, investmentEffectStatements } from "./buku-besar";
import { requireOwnedAccount, dayOf } from "./posisi";
import { todayWIB, generateId, nowIso } from "../dasar/umum";

export async function handleInvestmentSell(request: Request, env: Env, investmentId: string) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const userId = authResult.session.user.id;
  const payload = await parseJson<Record<string, unknown>>(request);

  const orig = await loadInvestmentRow(env, userId, investmentId);
  if (!orig) return json({ error: "Posisi tidak ditemukan." }, { status: 404 });
  const isStock = orig.type === "Saham";
  if (!(isStock || orig.type === "Lainnya") || orig.status !== "Active" || !INVESTMENT_OUTFLOW_TYPES.has(orig.transaction_type ?? "")) {
    return json({ error: "Posisi ini tidak bisa dijual." }, { status: 409 });
  }
  const held = Number(isStock ? orig.shares_count : orig.quantity) || 0;
  const qty = Number(payload.quantity);
  const price = Number(payload.price);
  if (!(qty > 0) || !(price > 0)) return json({ error: "Jumlah dan harga jual harus lebih dari 0." }, { status: 400 });
  if (qty > held + 1e-9) return json({ error: `Jumlah melebihi yang dimiliki (${held}).` }, { status: 400 });
  const account = (await requireOwnedAccount(env, userId, payload.account_id)) ?? (await requireOwnedAccount(env, userId, orig.account_id));
  if (!account) return json({ error: "Pilih rekening tujuan dana." }, { status: 400 });
  const date = dayOf(payload.date, todayWIB());
  if (date > todayWIB()) return json({ error: "Tanggal tidak boleh di masa depan." }, { status: 400 });

  const invested = Number(orig.amount_invested) || 0;
  const costSold = round2(held > 0 ? (invested * qty) / held : 0);
  const proceeds = round2(qty * price);
  const remaining = round2(held - qty);
  const keep = held > 0 ? remaining / held : 0;
  const idrRatio = invested > 0 && Number(orig.amount_idr) > 0 ? Number(orig.amount_idr) / invested : 1;
  const saleId = generateId();
  const now = nowIso();
  const saleType = isStock ? "Jual" : "Penjualan";
  const sale: InvestmentLedgerRow = {
    id: saleId, name: orig.name, type: orig.type, transaction_type: saleType,
    amount_invested: costSold, amount_idr: costSold * idrRatio, current_value: proceeds, current_value_idr: proceeds * idrRatio,
    currency: orig.currency, account_id: account.id,
  };
  const qtyCol = isStock ? "shares_count" : "quantity";
  const guard = { sql: "EXISTS (SELECT 1 FROM investments WHERE id = ? AND user_id = ?)", binds: [saleId, userId] };
  const results = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO investments (id, user_id, name, type, platform, category, logo_url, amount_invested, amount_idr,
                                current_value, current_value_idr, return_percentage, currency, transaction_type, account_id,
                                ${qtyCol}, ${isStock ? "price_per_share, stock_code, exchange_code" : "price_per_unit, unit"},
                                date_invested, status, related_investment_id, created_at, updated_at)
       SELECT ?, ?, name, type, platform, category, logo_url, ?, ?, ?, ?, ?, currency, ?, ?, ?, ?,
              ${isStock ? "stock_code, exchange_code" : "unit"}, ?, 'Closed', id, ?, ?
         FROM investments WHERE id = ? AND user_id = ? AND status = 'Active' AND ${qtyCol} = ?`
    ).bind(
      saleId, userId, sale.amount_invested, sale.amount_idr, proceeds, sale.current_value_idr,
      costSold > 0 ? ((proceeds - costSold) / costSold) * 100 : 0, saleType, account.id, qty, price,
      `${date}T00:00:00.000Z`, now, now, orig.id, userId, held
    ),
    env.DB.prepare(
      `UPDATE investments SET ${qtyCol} = ?, amount_invested = amount_invested * ?, amount_idr = amount_idr * ?,
              current_value = current_value * ?, current_value_idr = current_value_idr * ?, status = ?, updated_at = ?
        WHERE id = ? AND user_id = ? AND ${guard.sql}`
    ).bind(remaining, keep, keep, keep, keep, remaining > 0 ? "Active" : "Closed", now, orig.id, userId, ...guard.binds),
    ...investmentEffectStatements(env, userId, sale, 1, guard, {
      date,
      note: `Penjualan ${qty} ${isStock ? "lembar" : orig.unit || "unit"} ${orig.name ?? ""} @ ${price} (${proceeds - costSold >= 0 ? "untung" : "rugi"} ${round2(Math.abs(proceeds - costSold))})`,
    }),
  ]);
  if (!results[0]?.meta.changes) return json({ error: "Posisi ini baru saja berubah. Muat ulang lalu coba lagi." }, { status: 409 });
  return json({ ok: true, id: saleId, proceeds, costBasis: costSold, remaining }, { status: 201 });
}
