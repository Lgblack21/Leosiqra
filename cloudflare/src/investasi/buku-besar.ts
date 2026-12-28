import { type Env } from "../dasar/env";
import { NON_ACCOUNT_IDS } from "../uang/catat";
import { nowIso, generateId } from "../dasar/umum";

export const INVESTMENT_OUTFLOW_TYPES = new Set(["Penempatan", "Beli", "Pembelian"]);
const INVESTMENT_SALE_TYPES = new Set(["Jual", "Penjualan", "Penarikan"]);
const INVESTMENT_EFFECT_TYPES = new Set([...INVESTMENT_OUTFLOW_TYPES, ...INVESTMENT_SALE_TYPES, "Bunga"]);

export type InvestmentLedgerRow = {
  id: string;
  name: string | null;
  type: string | null;
  transaction_type: string | null;
  amount_invested: number;
  amount_idr: number | null;
  current_value: number;
  current_value_idr: number | null;
  currency: string | null;
  account_id: string | null;
};

type InvestmentEffect = {
  balance: number;
  income: number;
  expenses: number;
  investment: number;
  tx: { type: "pemasukan" | "pengeluaran"; amount: number; amountIdr: number } | null;
};

export const round2 = (n: number) => Math.round(n * 100) / 100;

const investmentEffect = (row: InvestmentLedgerRow): InvestmentEffect => {
  const invested = round2(Number(row.amount_invested) || 0);
  const current = round2(Number(row.current_value) || 0);
  const type = row.transaction_type ?? "";
  const investedIdr = Number(row.amount_idr) || invested;
  const currentIdr = Number(row.current_value_idr) || current;
  if (INVESTMENT_OUTFLOW_TYPES.has(type)) {
    return { balance: -invested, income: 0, expenses: invested, investment: invested, tx: { type: "pengeluaran", amount: invested, amountIdr: investedIdr } };
  }
  if (INVESTMENT_SALE_TYPES.has(type)) {
    return { balance: current, income: current, expenses: 0, investment: -invested, tx: { type: "pemasukan", amount: current, amountIdr: currentIdr } };
  }
  if (type === "Bunga") {
    const interest = round2(Math.max(0, current - invested));
    const ratio = current > 0 ? currentIdr / current : 1;
    return { balance: interest, income: interest, expenses: 0, investment: 0, tx: { type: "pemasukan", amount: interest, amountIdr: interest * ratio } };
  }
  return { balance: 0, income: 0, expenses: 0, investment: 0, tx: null };
};

export const investmentTxLabel = (row: InvestmentLedgerRow) => {
  const t = row.transaction_type ?? "";
  if (row.type === "Deposito") return `Deposito - ${t}`;
  if (row.type === "Saham") return `${t === "Jual" ? "Jual" : "Beli"} Saham ${row.name ?? ""}`.trim();
  return `${t} ${row.name ?? ""}`.trim();
};

export const investmentEffectStatements = (
  env: Env,
  userId: string,
  row: InvestmentLedgerRow,
  sign: 1 | -1,
  guard: { sql: string; binds: unknown[] },
  tx?: { date: string; note: string; label?: string }
) => {
  const effect = investmentEffect(row);
  const statements: D1PreparedStatement[] = [];
  const hasAccount = Boolean(row.account_id) && !NON_ACCOUNT_IDS.has(row.account_id ?? "");
  if (hasAccount && effect.balance !== 0) {
    statements.push(
      env.DB.prepare(`UPDATE accounts SET balance = ROUND(balance + ?, 2) WHERE id = ? AND user_id = ? AND ${guard.sql}`)
        .bind(sign * effect.balance, row.account_id, userId, ...guard.binds)
    );
  }
  if (effect.income || effect.expenses || effect.investment) {
    statements.push(
      env.DB.prepare(
        `UPDATE users SET total_income = ROUND(COALESCE(total_income, 0) + ?, 2), total_expenses = ROUND(COALESCE(total_expenses, 0) + ?, 2),
                          total_wealth = ROUND(COALESCE(total_wealth, 0) + ?, 2), total_investment = ROUND(COALESCE(total_investment, 0) + ?, 2)
          WHERE id = ? AND ${guard.sql}`
      ).bind(
        sign * effect.income, sign * effect.expenses, sign * (effect.income - effect.expenses), sign * effect.investment,
        userId, ...guard.binds
      )
    );
  }
  if (sign === 1 && tx && effect.tx && hasAccount && effect.tx.amount > 0) {
    const now = nowIso();
    statements.push(
      env.DB.prepare(
        `INSERT INTO transactions (id, user_id, type, amount, amount_idr, category, sub_category, currency, account_id,
                                   date, display_date, note, status, related_id, related_type, created_at, updated_at)
         SELECT ?, ?, ?, ?, ?, 'Investasi', ?, ?, ?, ?, ?, ?, 'VERIFIED', ?, 'investasi', ?, ? WHERE ${guard.sql}`
      ).bind(
        generateId(), userId, effect.tx.type, round2(effect.tx.amount), effect.tx.amountIdr, tx.label ?? investmentTxLabel(row),
        row.currency || "IDR", row.account_id, tx.date, tx.date, tx.note, row.id, now, now, ...guard.binds
      )
    );
  }
  return statements;
};

export const deleteLinkedInvestmentTxStatement = (env: Env, userId: string, row: InvestmentLedgerRow, guard: { sql: string; binds: unknown[] }) => {
  const effect = investmentEffect(row);
  return env.DB.prepare(
    `DELETE FROM transactions WHERE user_id = ? AND related_type = 'investasi' AND related_id = ? AND type = ? AND ${guard.sql}`
  ).bind(userId, row.id, effect.tx?.type ?? "-", ...guard.binds);
};

const INVESTMENT_LEDGER_COLUMNS =
  "id, name, type, transaction_type, amount_invested, amount_idr, current_value, current_value_idr, currency, account_id";

export const loadInvestmentRow = (env: Env, userId: string, id: string) =>
  env.DB.prepare(`SELECT ${INVESTMENT_LEDGER_COLUMNS}, status, shares_count, quantity, price_per_share, price_per_unit,
                         return_percentage, tax_percentage, date_invested, target_date, duration_days, platform,
                         category, stock_code, exchange_code, logo_url, unit, updated_at, related_investment_id
                    FROM investments WHERE id = ? AND user_id = ?`)
    .bind(id, userId)
    .first<InvestmentLedgerRow & {
      status: string | null; shares_count: number | null; quantity: number | null; price_per_share: number | null;
      price_per_unit: number | null; return_percentage: number | null; tax_percentage: number | null;
      date_invested: string | null; target_date: string | null; duration_days: number | null; platform: string | null;
      category: string | null; stock_code: string | null; exchange_code: string | null; logo_url: string | null;
      unit: string | null; updated_at: string | null; related_investment_id: string | null;
    }>();
