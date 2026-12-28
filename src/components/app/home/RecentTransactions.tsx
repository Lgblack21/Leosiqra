'use client';

import Link from 'next/link';
import { Receipt } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isIncomingTransaction } from '@/lib/utils';
import { Transaction } from '@/lib/services/transactionService';
import { StaggerList, StaggerItem } from '@/components/app/FadeIn';
import { categoryVisual, useCategoryStyles } from '@/lib/categoryEmoji';
import { useTeks } from '@/lib/bahasa/teks';

interface RecentTransactionsProps {
  transactions: Transaction[];
}

const formatAmount = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: currency || 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
};

export function RecentTransactions({ transactions }: RecentTransactionsProps) {
  const { tr, tgl, kat } = useTeks();
  useCategoryStyles(); // gambar ulang begitu emoji/warna kategori kustom dimuat
  // Catatan Hutang/Piutang (type "debt") bukan arus uang — jangan tampil
  // sebagai uang keluar di sini (sama seperti halaman web).
  const recent = transactions
    .filter((tx) => tx.type !== 'debt')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);

  return (
    <div>
      <div className="flex items-center justify-between mb-3 px-1">
        <h2 className="text-sm font-black text-slate-900 dark:text-white">{tr('Transaksi Terbaru')}</h2>
        <Link href="/app/transactions" className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
          {tr('Lihat semua')}
        </Link>
      </div>
      {recent.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-8 text-center">
          <Receipt size={24} className="mx-auto text-slate-300 dark:text-slate-600" />
          <p className="text-xs font-medium text-slate-400 dark:text-slate-500 mt-2">{tr('Belum ada transaksi.')}</p>
        </div>
      ) : (
        // Satu kartu dengan pemisah — sama dengan daftar di tab Transaksi.
        <StaggerList className="overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {recent.map((tx) => {
            const incoming = isIncomingTransaction(tx);
            // Emoji kategori, sama dengan Catatan terbaru di Ringkasan web.
            const visual = categoryVisual(tx.category, tx.type);
            return (
              <StaggerItem key={tx.id}>
                <div className="flex items-center gap-3 px-4 py-3">
                  <span
                    aria-hidden
                    className={cn(
                      'app-ikon w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 fsh-20 dark:bg-slate-800',
                      visual.tile,
                    )}
                  >
                    {visual.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {kat(tx.category || 'Umum')}
                    </p>
                    <p className="fs-11 font-medium text-slate-400 dark:text-slate-500">
                      {tgl(new Date(tx.date), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <p
                    className={cn(
                      'text-sm font-black tabular-nums shrink-0',
                      incoming ? 'text-emerald-600' : 'text-rose-500',
                    )}
                  >
                    {incoming ? '+' : '-'}
                    {formatAmount(tx.amount, tx.currency || 'IDR')}
                  </p>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerList>
      )}
    </div>
  );
}
