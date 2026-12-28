import type { Transaction } from '@/lib/services/transactionService';
import { isInvestmentFlow, toLocalDateString } from '@/lib/utils';

export type TxKind = 'in' | 'out' | 'transfer';

export const txKind = (tx: Transaction): TxKind => {
  if (tx.type === 'transfer' || tx.type === 'topup' || isInvestmentFlow(tx)) return 'transfer';
  if (tx.type === 'pemasukan') return 'in';
  return 'out';
};

export const txTitle = (tx: Transaction, kat: (nama: string) => string = (n) => n) => {
  const note = (tx.note || '').replace(/^\[[^\]]+\]\s*/, '').trim();
  return note || kat(tx.subCategory || tx.category || 'Transaksi');
};

export const toIdr = (tx: Transaction) => Number(tx.amountIDR) || Number(tx.amount) || 0;

export type JenisHarian = 'pemasukan' | 'pengeluaran';

export const transaksiHariIni = (transactions: Transaction[], jenis: JenisHarian) => {
  const today = toLocalDateString();
  return transactions.filter(
    (t) => t.type === jenis && !isInvestmentFlow(t) && toLocalDateString(new Date(t.date)) === today,
  );
};

export const jumlahIdr = (transactions: Transaction[]) => transactions.reduce((s, t) => s + toIdr(t), 0);
