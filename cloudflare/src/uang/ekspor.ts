import { type Env } from "../dasar/env";
import { requireSession } from "../akun/akses";
import { json } from "../dasar/http";
import { csvCell } from "../dasar/masukan";
import { todayWIB } from "../dasar/umum";

export async function handleExportTransactionsCsv(request: Request, env: Env) {
  const authResult = await requireSession(env, request);
  if (authResult.error) return authResult.error;
  const params = new URL(request.url).searchParams;
  const ymd = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) ? v : null);
  const from = ymd(params.get("from"));
  const to = ymd(params.get("to"));
  if ((params.get("from") && !from) || (params.get("to") && !to) || (from && to && from > to)) {
    return json({ error: "Rentang tanggal tidak valid." }, { status: 400 });
  }
  const rows = await transactionExportRows(env, authResult.session.user.id, { from, to });
  const body = "﻿" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const range = from || to ? `-${from ?? "awal"}_${to ?? todayWIB()}` : `-${todayWIB()}`;
  return new Response(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="leosiqra-transaksi${range}.csv"`,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

const TRANSACTION_EXPORT_HEADER = ["Tanggal", "Jenis", "Kategori", "Subkategori", "Rekening", "Rekening tujuan", "Nominal", "Mata uang", "Nominal IDR", "Catatan"];

export const transactionExportRows = async (env: Env, userId: string, range: { from?: string | null; to?: string | null } = {}): Promise<(string | number)[][]> => {
  const accounts = await env.DB.prepare("SELECT id, name FROM accounts WHERE user_id = ?").bind(userId).all<{ id: string; name: string }>();
  const accountName = new Map((accounts.results ?? []).map((a) => [a.id, a.name]));
  const rows = await env.DB.prepare(
    `SELECT date, type, category, sub_category, account_id, target_account_id, amount, currency, amount_idr, note
       FROM transactions WHERE user_id = ?
        AND (? IS NULL OR substr(date, 1, 10) >= ?) AND (? IS NULL OR substr(date, 1, 10) <= ?)
      ORDER BY date DESC, created_at DESC LIMIT 5000`
  )
    .bind(userId, range.from ?? null, range.from ?? null, range.to ?? null, range.to ?? null)
    .all<{ date: string; type: string; category: string | null; sub_category: string | null; account_id: string | null; target_account_id: string | null; amount: number; currency: string | null; amount_idr: number | null; note: string | null }>();
  return [
    TRANSACTION_EXPORT_HEADER,
    ...(rows.results ?? []).map((r) => [
      String(r.date ?? "").slice(0, 10),
      r.type ?? "",
      r.category ?? "",
      r.sub_category ?? "",
      r.account_id ? accountName.get(r.account_id) ?? "" : "",
      r.target_account_id ? accountName.get(r.target_account_id) ?? "" : "",
      Number(r.amount) || 0,
      r.currency || "IDR",
      Number(r.amount_idr ?? r.amount) || 0,
      r.note ?? "",
    ]),
  ];
};
