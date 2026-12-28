import { todayWIB, generateId, nowIso } from "../dasar/umum";
import { McpToolError, type McpToolDef, mcpCleanText } from "./dasar";
import { buildMonthlyReport } from "../laporan/hitung-bulanan";
import { budgetPeriodBounds } from "../uang/periode-budget";
import { readUserPrefs } from "../akun/preferensi";
import { resolveIdrAmount } from "../uang/kurs";
import { quickTxBalanceStatements } from "../uang/catat";

const MCP_MAX_AMOUNT = 1_000_000_000_000;
const MCP_IDEMPOTENCY_RE = /^[A-Za-z0-9_.:-]{8,100}$/;
const mcpMoney = (value: unknown) => Math.round((Number(value) || 0) * 100) / 100;

const mcpIsValidDay = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

const mcpMonthArg = (value: unknown) => {
  if (value === undefined || value === null || value === "") return todayWIB().slice(0, 7);
  if (typeof value !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    throw new McpToolError("month harus format YYYY-MM, mis. 2026-10.");
  }
  return value;
};

export const mcpListWallets: McpToolDef["run"] = async (env, auth) => {
  const rows = await env.DB.prepare(
    `SELECT id, name, type, currency, balance FROM accounts WHERE user_id = ? ORDER BY sort_order ASC, created_at DESC`
  )
    .bind(auth.userId)
    .all<{ id: string; name: string; type: string; currency: string | null; balance: number }>();
  const wallets = (rows.results ?? []).map((a) => ({
    account_id: a.id,
    name: a.name,
    type: a.type,
    currency: a.currency || "IDR",
    balance: mcpMoney(a.balance),
  }));
  return { data: { wallets }, summary: `${wallets.length} rekening` };
};

export const mcpListTransactions: McpToolDef["run"] = async (env, auth, args) => {
  const month = mcpMonthArg(args.month);
  const where = ["t.user_id = ?", "substr(t.date, 1, 7) = ?"];
  const binds: unknown[] = [auth.userId, month];
  if (args.type !== undefined) {
    if (args.type !== "pemasukan" && args.type !== "pengeluaran") throw new McpToolError("type harus pemasukan atau pengeluaran.");
    where.push("t.type = ?");
    binds.push(args.type);
  }
  const category = mcpCleanText(args.category, 60);
  if (category) {
    where.push("lower(t.category) = lower(?)");
    binds.push(category);
  }
  const accountId = mcpCleanText(args.account_id, 64);
  if (accountId) {
    where.push("t.account_id = ?");
    binds.push(accountId);
  }
  const rawLimit = args.limit === undefined ? 50 : Number(args.limit);
  if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 100) throw new McpToolError("limit harus 1–100.");
  binds.push(rawLimit);
  const rows = await env.DB.prepare(
    `SELECT t.id, t.date, t.type, t.amount, t.amount_idr, t.currency, t.category, t.sub_category, t.note, t.account_id, a.name AS account_name
       FROM transactions t
       LEFT JOIN accounts a ON a.id = t.account_id AND a.user_id = t.user_id
      WHERE ${where.join(" AND ")}
      ORDER BY t.date DESC, t.created_at DESC
      LIMIT ?`
  )
    .bind(...binds)
    .all<{
      id: string; date: string; type: string; amount: number; amount_idr: number; currency: string | null;
      category: string | null; sub_category: string | null; note: string | null; account_id: string; account_name: string | null;
    }>();
  const transactions = (rows.results ?? []).map((t) => ({
    id: t.id,
    date: t.date,
    type: t.type,
    amount: mcpMoney(t.amount),
    currency: t.currency || "IDR",
    amount_idr: mcpMoney(t.amount_idr || t.amount),
    category: t.category,
    sub_category: t.sub_category || null,
    account_id: t.account_id,
    account_name: t.account_name,
    note: mcpCleanText(t.note, 200) || null,
  }));
  return { data: { month, transactions }, summary: `${transactions.length} transaksi ${month}` };
};

export const mcpGetReport: McpToolDef["run"] = async (env, auth, args) => {
  const month = mcpMonthArg(args.month);
  const r = await buildMonthlyReport(env, auth.userId, month);
  return {
    data: {
      month,
      currency: "IDR",
      income: mcpMoney(r.income),
      expense: mcpMoney(r.expense),
      net: mcpMoney(r.income - r.expense),
      transaction_count: r.txCount,
      top_expense_categories: r.topCategories.map((c) => ({ category: c.category, total: mcpMoney(c.total) })),
      savings_net: mcpMoney(r.savingsNet),
      budgets: r.budgets.map((b) => ({ category: b.category, amount: mcpMoney(b.amount), spent: mcpMoney(b.spent) })),
    },
    summary: `laporan ${month}`,
  };
};

export const mcpGetBudgets: McpToolDef["run"] = async (env, auth) => {
  const today = todayWIB();
  const period = budgetPeriodBounds((await readUserPrefs(env, auth.userId)).budgetStartDay, today);
  const [budgetRes, spentRes] = await env.DB.batch([
    env.DB.prepare(`SELECT category, type, amount, period FROM budgets WHERE user_id = ? ORDER BY created_at DESC`).bind(auth.userId),
    env.DB.prepare(
      `SELECT type, lower(category) AS cat,
              SUM(CASE WHEN substr(date, 1, 10) >= ? AND substr(date, 1, 10) < ? THEN COALESCE(NULLIF(amount_idr, 0), amount) ELSE 0 END) AS month_total,
              SUM(CASE WHEN substr(date, 1, 4) = ? THEN COALESCE(NULLIF(amount_idr, 0), amount) ELSE 0 END) AS year_total
         FROM transactions
        WHERE user_id = ? AND (substr(date, 1, 4) = ? OR substr(date, 1, 10) >= ?) AND type IN ('pemasukan', 'pengeluaran')
        GROUP BY type, lower(category)`
    ).bind(period.from, period.to, today.slice(0, 4), auth.userId, today.slice(0, 4), period.from),
  ]);
  const spent = new Map<string, { month: number; year: number }>();
  for (const row of (spentRes.results ?? []) as { type: string; cat: string | null; month_total: number; year_total: number }[]) {
    spent.set(`${row.type}\u0000${row.cat ?? ""}`, { month: Number(row.month_total) || 0, year: Number(row.year_total) || 0 });
  }
  const budgets = ((budgetRes.results ?? []) as { category: string; type: string; amount: number; period: string }[]).map((b) => {
    const s = spent.get(`${b.type}\u0000${(b.category ?? "").toLowerCase()}`);
    const used = b.period === "yearly" ? s?.year ?? 0 : s?.month ?? 0;
    return {
      category: b.category,
      type: b.type,
      period: b.period,
      period_label: b.period === "yearly" ? today.slice(0, 4) : period.from.slice(8) === "01" ? today.slice(0, 7) : `${period.from} s/d ${period.last}`,
      amount: mcpMoney(b.amount),
      spent: mcpMoney(used),
      percent: Number(b.amount) > 0 ? Math.round((used / Number(b.amount)) * 100) : 0,
    };
  });
  return { data: { currency: "IDR", budgets }, summary: `${budgets.length} budget` };
};

export const mcpListCategories: McpToolDef["run"] = async (env, auth) => {
  const rows = await env.DB.prepare(
    `SELECT category, sub_category FROM categories WHERE user_id = ? ORDER BY category ASC, sort_order ASC, created_at ASC`
  )
    .bind(auth.userId)
    .all<{ category: string; sub_category: string }>();
  const groups = new Map<string, string[]>();
  for (const row of rows.results ?? []) {
    const list = groups.get(row.category) ?? [];
    if (row.sub_category && !list.includes(row.sub_category)) list.push(row.sub_category);
    groups.set(row.category, list);
  }
  const categories = [...groups.entries()].map(([category, sub_categories]) => ({ category, sub_categories }));
  return { data: { categories }, summary: `${categories.length} kategori` };
};

const mcpParseAmount = (value: unknown) => {
  const n = typeof value === "string" && /^\d+(\.\d{1,2})?$/.test(value.trim()) ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n) || n <= 0 || n > MCP_MAX_AMOUNT || Math.abs(Math.round(n * 100) - n * 100) > 1e-6) {
    throw new McpToolError("amount harus angka > 0 (maks 2 desimal), tanpa titik ribuan.");
  }
  return n;
};

export const mcpAddTransaction: McpToolDef["run"] = async (env, auth, args) => {
  const type = args.type === "pemasukan" ? "pemasukan" : args.type === "pengeluaran" ? "pengeluaran" : null;
  if (!type) throw new McpToolError("type harus pemasukan atau pengeluaran.");
  const amount = mcpParseAmount(args.amount);
  const category = mcpCleanText(args.category, 60);
  if (!category) throw new McpToolError("category wajib diisi (lihat list_categories).");
  const subCategory = mcpCleanText(args.sub_category, 60) || null;
  const note = mcpCleanText(args.note, 200) || null;
  const accountId = typeof args.account_id === "string" ? args.account_id.trim() : "";
  const key = typeof args.idempotency_key === "string" ? args.idempotency_key.trim() : "";
  if (!MCP_IDEMPOTENCY_RE.test(key)) {
    throw new McpToolError("idempotency_key wajib: 8–100 karakter huruf/angka/_.:- dan sama persis kalau mengulang panggilan.");
  }
  const today = todayWIB();
  const date = args.date === undefined || args.date === "" ? today : typeof args.date === "string" ? args.date.trim() : "";
  if (!mcpIsValidDay(date) || date > today) throw new McpToolError("date harus YYYY-MM-DD yang valid dan tidak di masa depan.");

  const account = accountId
    ? await env.DB.prepare("SELECT id, name, currency FROM accounts WHERE id = ? AND user_id = ?")
        .bind(accountId, auth.userId)
        .first<{ id: string; name: string; currency: string | null }>()
    : null;
  if (!account) throw new McpToolError("Rekening tidak ditemukan. Panggil list_wallets untuk account_id yang benar.");

  const existing = await env.DB.prepare("SELECT result_id FROM mcp_idempotency WHERE user_id = ? AND key = ?")
    .bind(auth.userId, key)
    .first<{ result_id: string }>();
  if (existing) {
    return {
      data: { ok: true, duplicate: true, id: existing.result_id, message: "Panggilan ini sudah pernah dicatat — tidak dicatat dua kali." },
      summary: "ulang (sudah tercatat)",
    };
  }

  const currency = account.currency || "IDR";
  const amountIdr = await resolveIdrAmount(currency, amount, undefined);
  const id = generateId();
  const now = nowIso();
  const claimed = "EXISTS (SELECT 1 FROM mcp_idempotency WHERE user_id = ? AND key = ? AND result_id = ?)";
  const results = await env.DB.batch([
    env.DB.prepare("INSERT OR IGNORE INTO mcp_idempotency (user_id, key, result_id, created_at) VALUES (?, ?, ?, ?)").bind(
      auth.userId, key, id, now
    ),
    env.DB.prepare(
      `INSERT INTO transactions (
         id, user_id, type, amount, amount_idr, category, sub_category, currency,
         account_id, date, display_date, note, status, created_at, updated_at
       ) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'VERIFIED', ?, ? WHERE ${claimed}`
    ).bind(id, auth.userId, type, amount, amountIdr, category, subCategory, currency, account.id, date, date, note, now, now, auth.userId, key, id),
    ...quickTxBalanceStatements(env, auth.userId, id, account.id, type, amount),
  ]);
  if (!results[1]?.meta.changes) {
    const winner = await env.DB.prepare("SELECT result_id FROM mcp_idempotency WHERE user_id = ? AND key = ?")
      .bind(auth.userId, key)
      .first<{ result_id: string }>();
    return {
      data: { ok: true, duplicate: true, id: winner?.result_id ?? null, message: "Panggilan ini sudah pernah dicatat — tidak dicatat dua kali." },
      summary: "ulang (sudah tercatat)",
    };
  }

  try {
    const durableId = env.REALTIME_ROOM.idFromName(`member:${auth.userId}`);
    await env.REALTIME_ROOM.get(durableId).fetch("https://realtime.internal/publish", {
      method: "POST",
      body: JSON.stringify({ event: "transaction.created", payload: { id, userId: auth.userId } }),
    });
  } catch (error) {
    console.error("Realtime publish MCP add_transaction gagal (transaksi tetap tercatat):", error);
  }
  return {
    data: { ok: true, id, type, amount, currency, category, sub_category: subCategory, date, account_id: account.id, account_name: account.name },
    summary: `${type} ${currency} ${amount} · ${category}`.slice(0, 120),
  };
};

export const mcpSetBudget: McpToolDef["run"] = async (env, auth, args) => {
  const category = mcpCleanText(args.category, 60);
  if (!category) throw new McpToolError("category wajib diisi.");
  const amount = mcpParseAmount(args.amount);
  const type = args.type === undefined || args.type === "pengeluaran" ? "pengeluaran" : args.type === "pemasukan" ? "pemasukan" : null;
  if (!type) throw new McpToolError("type harus pengeluaran atau pemasukan.");
  const now = nowIso();
  const same = "user_id = ? AND type = ? AND period = 'monthly' AND lower(category) = lower(?)";
  const results = await env.DB.batch([
    env.DB.prepare(`UPDATE budgets SET amount = ?, updated_at = ? WHERE ${same}`).bind(amount, now, auth.userId, type, category),
    env.DB.prepare(
      `INSERT INTO budgets (id, user_id, type, category, amount, period, created_at, updated_at)
       SELECT ?, ?, ?, ?, ?, 'monthly', ?, ? WHERE NOT EXISTS (SELECT 1 FROM budgets WHERE ${same})`
    ).bind(generateId(), auth.userId, type, category, amount, now, now, auth.userId, type, category),
  ]);
  const created = Boolean(results[1]?.meta.changes);
  return {
    data: { ok: true, created, category, type, period: "monthly", amount, currency: "IDR" },
    summary: `budget ${category} ${amount}`.slice(0, 120),
  };
};
