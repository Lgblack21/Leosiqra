import { type Env } from "../dasar/env";
import { fetchIdrConversionRate } from "./kurs";
import { generateId, nowIso } from "../dasar/umum";
import { isRealDateStr } from "../dasar/masukan";
import { json } from "../dasar/http";

export const clientTxId = (raw: unknown): string | null =>
  typeof raw === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(raw) ? raw : null;

export const ownTxExists = async (env: Env, userId: string, id: string | null) =>
  Boolean(id && (await env.DB.prepare("SELECT 1 AS ok FROM transactions WHERE id = ? AND user_id = ?").bind(id, userId).first()));

interface TransactionInsertParams {
  id?: string;
  type: string;
  amount: number;
  amountIdr?: number;
  category?: string | null;
  subCategory?: string | null;
  currency?: string;
  accountId?: string | null;
  targetAccountId?: string | null;
  date: string;
  displayDate?: string;
  note?: string | null;
  status?: string;
  lenderName?: string | null;
  totalDebt?: number | null;
  installmentTenor?: number | null;
  monthlyInterest?: number | null;
  totalInterest?: number | null;
  paymentStatus?: string | null;
  relatedId?: string | null;
  relatedType?: string | null;
  applyDebtBalance?: boolean;
  payload?: Record<string, unknown>;
}

const DEBT_KINDS_WITHOUT_CASH = new Set(["Kartu Kredit", "Paylater"]);

export const debtBalanceDelta = (category: string | null | undefined, subCategory: string | null | undefined, amount: number) => {
  if (category === "Piutang") return -amount;
  if (category === "Hutang" && !DEBT_KINDS_WITHOUT_CASH.has(subCategory ?? "")) return amount;
  return 0;
};

export const insertTransactionRecord = async (env: Env, userId: string, params: TransactionInsertParams) => {
  const currency = params.currency ?? "IDR";
  let amountIdr = params.amountIdr;
  if (amountIdr === undefined && currency !== "IDR") {
    const rate = await fetchIdrConversionRate(currency);
    if (rate) {
      amountIdr = params.amount * rate;
    }
  }
  if (amountIdr === undefined) {
    amountIdr = params.amount;
  }

  const id = params.id ?? generateId();

  let debtDelta = 0;
  if (params.type === "debt" && params.applyDebtBalance && params.accountId && !NON_ACCOUNT_IDS.has(params.accountId)) {
    const account = await env.DB.prepare("SELECT currency FROM accounts WHERE id = ? AND user_id = ?")
      .bind(params.accountId, userId)
      .first<{ currency: string | null }>();
    if (account && (account.currency || "IDR") === currency) {
      debtDelta = debtBalanceDelta(params.category, params.subCategory, params.amount);
    }
  }

  const insert = env.DB.prepare(
    `INSERT INTO transactions (
      id, user_id, type, amount, amount_idr, category, sub_category, currency,
      account_id, target_account_id, lender_name, total_debt, installment_tenor,
      monthly_interest, total_interest, date, display_date, note, status,
      payment_status, related_id, related_type, payload_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      userId,
      params.type,
      params.amount,
      amountIdr,
      params.category ?? null,
      params.subCategory ?? null,
      currency,
      params.accountId ?? null,
      params.targetAccountId ?? null,
      params.lenderName ?? null,
      params.totalDebt ?? null,
      params.installmentTenor ?? null,
      params.monthlyInterest ?? null,
      params.totalInterest ?? null,
      params.date,
      params.displayDate ?? params.date,
      params.note ?? null,
      params.status ?? "VERIFIED",
      params.paymentStatus ?? null,
      params.relatedId ?? null,
      params.relatedType ?? null,
      debtDelta !== 0 || params.payload
        ? JSON.stringify({ ...(params.payload ?? {}), ...(debtDelta !== 0 ? { balanceApplied: true } : {}) })
        : null,
      nowIso(),
      nowIso()
    );

  if (debtDelta !== 0) {
    await env.DB.batch([
      insert,
      env.DB.prepare("UPDATE accounts SET balance = balance + ? WHERE id = ? AND user_id = ?").bind(debtDelta, params.accountId, userId),
    ]);
  } else {
    await insert.run();
  }

  const durableId = env.REALTIME_ROOM.idFromName(`member:${userId}`);
  await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", {
    method: "POST",
    body: JSON.stringify({
      event: "transaction.created",
      payload: { id, userId },
    }),
  });

  return { id, balanceApplied: debtDelta !== 0 };
};
export const NON_ACCOUNT_IDS = new Set(["", "General", "Wallet"]);
const TAG_MAX_PER_TX = 5;

export const sanitizeTagName = (raw: unknown) => {
  if (typeof raw !== "string") return "";
  const name = raw.replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim();
  return name.length >= 1 && name.length <= 24 ? name : "";
};

export const sanitizeTxTags = (raw: unknown): string[] | null => {
  if (!Array.isArray(raw)) return null;
  const out: string[] = [];
  for (const t of raw) {
    const name = sanitizeTagName(t);
    if (name && !out.some((x) => x.toLowerCase() === name.toLowerCase())) out.push(name);
    if (out.length >= TAG_MAX_PER_TX) break;
  }
  return out;
};

export type DebtDue = { date: string } | { day: number };

export const sanitizeDebtDue = (raw: unknown): DebtDue | null | undefined => {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (typeof raw !== "object") return undefined;
  const r = raw as { date?: unknown; day?: unknown };
  if (isRealDateStr(r.date)) return { date: r.date };
  if (typeof r.day === "number" && Number.isInteger(r.day) && r.day >= 1 && r.day <= 31) return { day: r.day };
  return undefined;
};

export const assertOwnAccounts = async (env: Env, userId: string, ids: unknown[]): Promise<Response | null> => {
  const toCheck = [
    ...new Set(ids.filter((v): v is string => typeof v === "string" && !NON_ACCOUNT_IDS.has(v))),
  ];
  for (const accountId of toCheck) {
    const owned = await env.DB.prepare("SELECT 1 AS ok FROM accounts WHERE id = ? AND user_id = ?")
      .bind(accountId, userId)
      .first<{ ok: number }>();
    if (!owned) {
      return json({ error: "Rekening tidak ditemukan." }, { status: 400 });
    }
  }
  return null;
};

export const quickTxBalanceStatements = (
  env: Env,
  userId: string,
  txId: string,
  accountId: string,
  type: "pemasukan" | "pengeluaran",
  amount: number
) => [
  env.DB.prepare(
    `UPDATE accounts SET balance = balance + ?
      WHERE id = ? AND user_id = ? AND EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)`
  ).bind(type === "pemasukan" ? amount : -amount, accountId, userId, txId, userId),
  env.DB.prepare(
    type === "pemasukan"
      ? `UPDATE users SET total_income = COALESCE(total_income, 0) + ?, total_wealth = COALESCE(total_wealth, 0) + ?
          WHERE id = ? AND EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)`
      : `UPDATE users SET total_expenses = COALESCE(total_expenses, 0) + ?, total_wealth = COALESCE(total_wealth, 0) - ?
          WHERE id = ? AND EXISTS (SELECT 1 FROM transactions WHERE id = ? AND user_id = ?)`
  ).bind(amount, amount, userId, txId, userId),
];
