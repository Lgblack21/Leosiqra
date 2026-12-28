'use client';

import Link from 'next/link';
import { Receipt, ReceiptText } from 'lucide-react';
import type { Account } from '@/lib/services/accountService';
import type { Transaction } from '@/lib/services/transactionService';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { jumlahIdr, transaksiHariIni, txTitle, type JenisHarian } from '@/components/app/transactions/txDisplay';
import { categoryVisual, useCategoryStyles } from '@/lib/categoryEmoji';
import { useBalanceVisibility } from '@/lib/hooks/useBalanceVisibility';
import { cn, formatIDR, formatMoney } from '@/lib/utils';
import { lightTap } from '@/lib/haptics';
import { useTeks } from '@/lib/bahasa/teks';

interface Props {
  isOpen: boolean;
  jenis: JenisHarian;
  transactions: Transaction[];
  accounts: Account[];
  onClose: () => void;
  onPilih: (tx: Transaction) => void;
}

export function HariIniSheet({ isOpen, jenis, transactions, accounts, onClose, onPilih }: Props) {
  const { tr, kat } = useTeks();
  useCategoryStyles();
  const [hidden] = useBalanceVisibility();
  const masuk = jenis === 'pemasukan';
  const tanda = masuk ? '+' : '−';
  const warna = masuk ? 'text-masuk' : 'text-keluar';
  const daftar = transaksiHariIni(transactions, jenis).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={masuk ? tr('Masuk hari ini') : tr('Keluar hari ini')}>
      <div className="flex items-end justify-between gap-3">
        <p className={cn('min-w-0 truncate text-2xl font-black tabular-nums', warna)}>
          {hidden ? 'Rp ••••••' : formatIDR(jumlahIdr(daftar))}
        </p>
        <p className="shrink-0 pb-1 fs-11 font-bold text-slate-400">{tr('{n} transaksi', { n: daftar.length })}</p>
      </div>

      {daftar.length === 0 ? (
        <div className="mt-4 rounded-3xl bg-slate-50 p-8 text-center dark:bg-slate-800/60">
          <Receipt size={24} className="mx-auto text-slate-300 dark:text-slate-600" />
          <p className="mt-2 text-sm font-bold text-slate-500 dark:text-slate-400">
            {masuk ? tr('Belum ada pemasukan hari ini.') : tr('Belum ada pengeluaran hari ini.')}
          </p>
        </div>
      ) : (
        <div className="mt-4 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
          {daftar.map((t) => {
            const visual = categoryVisual(t.category, t.type);
            const rekening = accounts.find((a) => a.id === t.accountId)?.name;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  lightTap();
                  onPilih(t);
                }}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-slate-50 dark:active:bg-slate-800"
              >
                <span
                  aria-hidden
                  className={cn(
                    'app-ikon flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] fsh-20 dark:bg-slate-800',
                    visual.tile,
                  )}
                >
                  {visual.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">
                    {txTitle(t, kat)}
                  </span>
                  <span className="block truncate fs-11 font-medium text-slate-400 dark:text-slate-500">
                    {[kat(t.subCategory || t.category), rekening].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <span className={cn('shrink-0 text-sm font-black tabular-nums', warna)}>
                  {hidden ? '••••' : `${tanda}${formatMoney(t.amount, t.currency || 'IDR')}`}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <Link
        href="/app/transactions"
        onClick={() => {
          lightTap();
          onClose();
        }}
        className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-slate-100 py-3.5 text-sm font-black text-slate-900 dark:bg-slate-800 dark:text-white"
      >
        <ReceiptText size={16} /> {tr('Jejak transaksi')}
      </Link>
    </BottomSheet>
  );
}
