import { todayWIB } from "../dasar/umum";
import { round2 } from "./buku-besar";
import { daysBetweenIso, computeDepositResult } from "./bunga";
import { resolveIdrAmount } from "../uang/kurs";
import { type Env } from "../dasar/env";
import { NON_ACCOUNT_IDS } from "../uang/catat";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;

export const dayOf = (value: unknown, fallback: string) => {
  const s = typeof value === "string" ? value.trim() : "";
  return ISO_DAY.test(s) ? s.slice(0, 10) : fallback;
};

export const buildInvestmentPosition = async (payload: Record<string, unknown>) => {
  const type = String(payload.type ?? "");
  const txType = String(payload.transaction_type ?? "");
  const allowed: Record<string, string[]> = {
    Saham: ["Beli"],
    Lainnya: ["Pembelian"],
    Deposito: ["Penempatan", "Bunga", "Penarikan"],
  };
  if (!allowed[type]?.includes(txType)) return { error: "Jenis investasi/transaksi tidak didukung." } as const;
  const currency = String(payload.currency ?? "IDR").toUpperCase() || "IDR";
  const name = String(payload.name ?? payload.stock_code ?? "").trim();
  if (!name) return { error: "Nama investasi wajib diisi." } as const;
  const today = todayWIB();
  const dateInvested = dayOf(payload.date_invested, today);
  if (dateInvested > today) return { error: "Tanggal tidak boleh di masa depan." } as const;

  let invested = 0;
  let current = 0;
  const extra: Record<string, unknown> = {};
  if (type === "Saham") {
    const shares = Number(payload.shares_count);
    const price = Number(payload.price_per_share);
    if (!(shares > 0) || !(price > 0)) return { error: "Jumlah lembar dan harga per lembar harus lebih dari 0." } as const;
    invested = round2(shares * price);
    const cur = Number(payload.current_value);
    current = cur > 0 ? cur : invested;
    Object.assign(extra, {
      shares_count: shares, price_per_share: price,
      stock_code: String(payload.stock_code ?? name).trim().toUpperCase(),
      exchange_code: String(payload.exchange_code ?? "IDX").trim().toUpperCase() || "IDX",
    });
  } else if (type === "Lainnya") {
    const qty = Number(payload.quantity);
    const price = Number(payload.price_per_unit);
    if (!(qty > 0) || !(price > 0)) return { error: "Jumlah dan harga per unit harus lebih dari 0." } as const;
    invested = round2(qty * price);
    const cur = Number(payload.current_value);
    current = cur > 0 ? cur : invested;
    Object.assign(extra, { quantity: qty, price_per_unit: price, unit: payload.unit ? String(payload.unit) : null });
    const ex = String(payload.exchange_code ?? "").trim().toUpperCase();
    const code = String(payload.stock_code ?? "").trim().toUpperCase();
    if ((ex === "RD" && /^[0-9]{1,10}$/.test(code)) || ((ex === "OBL" || ex === "SBN") && /^[A-Z0-9-]{2,24}$/.test(code))) Object.assign(extra, { stock_code: code, exchange_code: ex });
  } else {
    invested = Number(payload.amount_invested);
    if (!(invested > 0)) return { error: "Nominal deposito harus lebih dari 0." } as const;
    const rate = Math.max(0, Number(payload.return_percentage) || 0);
    const tax = Math.min(100, Math.max(0, Number(payload.tax_percentage) || 0));
    const targetDate = dayOf(payload.target_date, "");
    if (!targetDate || targetDate <= dateInvested) return { error: "Tanggal jatuh tempo harus setelah tanggal penempatan." } as const;
    const days = daysBetweenIso(`${dateInvested}T00:00:00Z`, `${targetDate}T00:00:00Z`);
    current = round2(computeDepositResult(invested, rate, tax, days).totalResult);
    const action = String(payload.maturity_action ?? "cairkan");
    Object.assign(extra, {
      return_percentage: rate, tax_percentage: tax, target_date: `${targetDate}T00:00:00.000Z`, duration_days: days,
      maturity_action: txType === "Penempatan" ? (["cairkan", "aro_bunga", "aro_full"].includes(action) ? action : "cairkan") : null,
    });
  }
  const ratio = currency === "IDR" ? 1 : (await resolveIdrAmount(currency, 1, undefined)) || 1;
  return {
    position: {
      name: type === "Saham" ? String(extra.stock_code) : name,
      type, transaction_type: txType, currency,
      platform: payload.platform ? String(payload.platform).trim() : null,
      category: payload.category ? String(payload.category) : type,
      logo_url: payload.logo_url ? String(payload.logo_url) : null,
      amount_invested: invested, amount_idr: invested * ratio,
      current_value: current, current_value_idr: current * ratio,
      return_percentage: invested > 0 && type !== "Deposito" ? ((current - invested) / invested) * 100 : Number(extra.return_percentage ?? 0),
      date_invested: `${dateInvested}T00:00:00.000Z`,
      status: txType === "Penarikan" ? "Closed" : "Active",
      ...extra,
    } as Record<string, unknown>,
    date: dateInvested,
  } as const;
};

export const POSITION_COLUMNS = [
  "name", "type", "transaction_type", "currency", "platform", "category", "logo_url", "amount_invested", "amount_idr",
  "current_value", "current_value_idr", "return_percentage", "tax_percentage", "date_invested", "target_date",
  "duration_days", "status", "maturity_action", "shares_count", "price_per_share", "stock_code", "exchange_code",
  "quantity", "price_per_unit", "unit",
] as const;

const POSITION_DEFAULTS: Record<string, unknown> = { platform: "", tax_percentage: 0, return_percentage: 0, currency: "IDR" };
export const positionValue = (pos: Record<string, unknown>, column: string) => pos[column] ?? POSITION_DEFAULTS[column] ?? null;

export const requireOwnedAccount = async (env: Env, userId: string, accountId: unknown) => {
  if (typeof accountId !== "string" || NON_ACCOUNT_IDS.has(accountId)) return null;
  return env.DB.prepare("SELECT id, currency FROM accounts WHERE id = ? AND user_id = ?")
    .bind(accountId, userId)
    .first<{ id: string; currency: string | null }>();
};
