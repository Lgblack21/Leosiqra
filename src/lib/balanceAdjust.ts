import type { Transaction } from '@/lib/services/transactionService';

// Hitungan bersama untuk "Sesuaikan saldo" (web AccountDetail + HP AdjustBalanceSheet).
// Harus sejalan dengan handleAdjustAccountToActual / adjustAsDailyTransactions di Worker.

export const ADJ_MAX_DAYS = 60;

// Tanggal transaksi dalam WIB (sama dengan cara server mencari "transaksi terakhir").
export const wibDay = (d: Date) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 10);

export const newAdjustRequestId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

/** Selisih saldo sebenarnya − tercatat, dibulatkan ke sen. null kalau input kosong/tidak valid. */
export const adjustDelta = (actual: number | null, balance: number) =>
  actual !== null && Number.isFinite(actual) ? Math.round((actual - (balance || 0)) * 100) / 100 : null;

/** Pratinjau "catat harian": sehari setelah transaksi terakhir rekening ini s.d. hari ini (maks 60 hari). */
export function adjustDailyPlan(accountId: string, currency: string, delta: number, transactions: Transaction[]) {
  const today = wibDay(new Date());
  const last = transactions
    .filter((t) => t.accountId === accountId || t.targetAccountId === accountId)
    .map((t) => wibDay(t.date))
    .filter((d) => d <= today)
    .sort()
    .pop();
  const DAY = 86400e3;
  const endMs = Date.parse(`${today}T00:00:00Z`);
  let startMs = last && last < today ? Date.parse(`${last}T00:00:00Z`) + DAY : endMs;
  startMs = Math.max(startMs, endMs - (ADJ_MAX_DAYS - 1) * DAY);
  const units = Math.round(Math.abs(delta) / (currency === 'IDR' || currency === 'JPY' ? 1 : 0.01));
  const days = Math.max(1, Math.min(Math.round((endMs - startMs) / DAY) + 1, units));
  const from = new Date(endMs - (days - 1) * DAY).toISOString().slice(0, 10);
  return { days, from, to: today, last, perDay: Math.abs(delta) / days };
}
