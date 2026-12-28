'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDownCircle, ArrowUpCircle, ChevronRight, Eye, EyeOff, Landmark, ReceiptText, Wallet } from 'lucide-react';
import { Account } from '@/lib/services/accountService';
import { Transaction } from '@/lib/services/transactionService';
import { jumlahIdr, transaksiHariIni, type JenisHarian } from '@/components/app/transactions/txDisplay';
import { useTotalSaldo } from '@/lib/hooks/useTotalSaldo';
import { AnimatedNumber } from '@/components/app/AnimatedNumber';
import { useBalanceVisibility } from '@/lib/hooks/useBalanceVisibility';
import { lightTap } from '@/lib/haptics';
import { cn } from '@/lib/utils';
import { SkyScene, skyPeriod } from '@/components/dashboard/SkyScene';
import { holidayTheme, monthTheme, skyGradient } from '@/components/dashboard/scene/theme';
import { heroImage } from '@/components/dashboard/scene/images';
import { currentHoliday } from '@/lib/season';
import { useLeoPrefs } from '@/lib/useLeoPrefs';
import { useTeks } from '@/lib/bahasa/teks';

interface BalanceCardProps {
  accounts: Account[];
  transactions: Transaction[];
  onSaldo: () => void;
  onHarian: (jenis: JenisHarian) => void;
}

const formatIDR = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

export function BalanceCard({ accounts, transactions, onSaldo, onHarian }: BalanceCardProps) {
  const { tr } = useTeks();
  const totalBalance = useTotalSaldo(accounts);
  const leo = useLeoPrefs();
  const [hidden, toggleHidden] = useBalanceVisibility();
  const [clock, setClock] = useState<Date | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setClock(new Date());
    const id = window.setInterval(() => setClock(new Date()), 5 * 60_000);
    return () => window.clearInterval(id);
  }, []);

  const income = jumlahIdr(transaksiHariIni(transactions, 'pemasukan'));
  const expense = jumlahIdr(transaksiHariIni(transactions, 'pengeluaran'));

  const at = clock ?? new Date(2026, 0, 15, 12);
  const holiday = clock && leo.seasonal ? currentHoliday(clock) : null;
  const month = monthTheme(at);
  const theme = holidayTheme(holiday);
  const heroImg = (holiday && heroImage(`hari/${holiday.key}`)) || heroImage(`bulan/${month.slug}`);
  const sky = skyGradient(skyPeriod(at.getHours()), theme);

  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-[0_18px_40px_-18px_rgba(15,23,42,0.55)] ring-1 ring-white/20 dark:bg-slate-900 dark:ring-white/10">
      <div className={cn('relative min-h-[164px] overflow-hidden bg-gradient-to-b px-5 pb-12 pt-4 text-white', sky)}>
        <SkyScene now={clock} place={month.place} theme={theme} image={clock ? heroImg : null} />
        <div className="relative flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/25 px-3 py-1 fs-11 font-bold ring-1 ring-white/25">
            <Wallet size={12} /> {tr('{n} rekening', { n: accounts.length })}
          </span>
          <button
            type="button"
            onClick={() => {
              lightTap();
              toggleHidden();
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/25 ring-1 ring-white/25"
            aria-label={hidden ? tr('Tampilkan saldo') : tr('Sembunyikan saldo')}
          >
            {hidden ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            lightTap();
            onSaldo();
          }}
          className="relative mt-3 block max-w-full text-left transition-transform active:scale-[0.98]"
        >
          <span className="flex items-center gap-1 fs-11 font-bold uppercase tracking-widest text-white/80 [text-shadow:0_1px_6px_rgba(0,0,0,.25)]">
            {tr('Total saldo')} <ChevronRight size={13} strokeWidth={3} aria-hidden />
          </span>
          <span className="block text-[30px] font-black leading-tight tabular-nums [text-shadow:0_2px_12px_rgba(0,0,0,.25)]">
            {hidden ? 'Rp ••••••••' : <AnimatedNumber value={totalBalance} format={formatIDR} />}
          </span>
        </button>
      </div>
      <div className="grid grid-cols-2 divide-x divide-slate-100 px-1 py-3.5 dark:divide-slate-800">
        <button
          type="button"
          onClick={() => {
            lightTap();
            onHarian('pemasukan');
          }}
          className="flex min-w-0 items-center gap-2.5 px-3 text-left transition-opacity active:opacity-60"
        >
          <span className="app-ikon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <ArrowUpCircle size={17} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="fs-11 font-bold text-slate-400">{tr('Masuk hari ini')}</p>
            <p className="truncate text-sm font-black tabular-nums text-slate-900 dark:text-white">
              {hidden ? 'Rp ••••' : <AnimatedNumber value={income} format={formatIDR} />}
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => {
            lightTap();
            onHarian('pengeluaran');
          }}
          className="flex min-w-0 items-center gap-2.5 px-3 text-left transition-opacity active:opacity-60"
        >
          <span className="app-ikon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:text-rose-400">
            <ArrowDownCircle size={17} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="fs-11 font-bold text-slate-400">{tr('Keluar hari ini')}</p>
            <p className="truncate text-sm font-black tabular-nums text-slate-900 dark:text-white">
              {hidden ? 'Rp ••••' : <AnimatedNumber value={expense} format={formatIDR} />}
            </p>
          </div>
        </button>
      </div>
      <div className="grid grid-cols-2 border-t border-slate-100 dark:border-slate-800">
        <Link
          href="/app/transactions"
          onClick={lightTap}
          className="flex items-center justify-center gap-2 py-3 text-[13px] font-black text-indigo-600 active:bg-slate-50 dark:text-indigo-400 dark:active:bg-slate-800"
        >
          <ReceiptText size={16} /> {tr('Jejak transaksi')}
        </Link>
        <Link
          href="/app/wallet"
          onClick={lightTap}
          className="flex items-center justify-center gap-2 border-l border-slate-100 py-3 text-[13px] font-black text-indigo-600 active:bg-slate-50 dark:border-slate-800 dark:text-indigo-400 dark:active:bg-slate-800"
        >
          <Landmark size={16} /> {tr('Semua rekening')}
        </Link>
      </div>
    </div>
  );
}
