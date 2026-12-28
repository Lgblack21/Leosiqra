'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDownCircle, ArrowUpCircle, Eye, EyeOff, Landmark, ReceiptText, Wallet } from 'lucide-react';
import { Account } from '@/lib/services/accountService';
import { Transaction } from '@/lib/services/transactionService';
import { exchangeRateService, ExchangeRates } from '@/lib/services/exchangeRateService';
import { isInvestmentFlow } from '@/lib/utils';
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
}

const formatIDR = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

export function BalanceCard({ accounts, transactions }: BalanceCardProps) {
  const { tr } = useTeks();
  const [fxRates, setFxRates] = useState<ExchangeRates>({});
  const leo = useLeoPrefs();
  const [hidden, toggleHidden] = useBalanceVisibility();
  // Jam diisi di klien saja (static export) — sebelum itu langit siang.
  const [clock, setClock] = useState<Date | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- jam perangkat, baru ada di klien (static export)
    setClock(new Date());
    const id = window.setInterval(() => setClock(new Date()), 5 * 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    exchangeRateService
      .getLatestRates()
      .then(setFxRates)
      .catch(() => {});
  }, []);

  const totalBalance = accounts.reduce(
    (sum, acc) => sum + exchangeRateService.convert(acc.balance, acc.currency || 'IDR', 'IDR', fxRates),
    0,
  );

  // Bulan berjalan — sama seperti kartu ringkasan di dashboard web.
  const now = new Date();
  const monthTx = transactions.filter((t) => {
    const d = new Date(t.date);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  // Pemasukan/pengeluaran riil (sama dengan dashboard web): transfer antar
  // rekening sendiri & beli/jual investasi tidak dihitung.
  const income = monthTx
    .filter((t) => t.type === 'pemasukan' && !isInvestmentFlow(t))
    .reduce((s, t) => s + (Number(t.amountIDR) || Number(t.amount) || 0), 0);
  const expense = monthTx
    .filter((t) => t.type === 'pengeluaran' && !isInvestmentFlow(t))
    .reduce((s, t) => s + (Number(t.amountIDR) || Number(t.amount) || 0), 0);

  // Latar sama persis dengan kartu sapaan Ringkasan web: ilustrasi tema bulan / tanggal merah
  // (public/hero), langit ikut jam, matahari/bulan bergerak.
  const at = clock ?? new Date(2026, 0, 15, 12);
  const holiday = clock && leo.seasonal ? currentHoliday(clock) : null;
  const month = monthTheme(at);
  const theme = holidayTheme(holiday);
  const heroImg = (holiday && heroImage(`hari/${holiday.key}`)) || heroImage(`bulan/${month.slug}`);
  const sky = skyGradient(skyPeriod(at.getHours()), theme);

  return (
    // Kartu rekening utama: langit ikut jam di atas, ringkasan bulan & pintasan di bawah.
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
        <p className="relative mt-3 fs-11 font-bold uppercase tracking-widest text-white/80 [text-shadow:0_1px_6px_rgba(0,0,0,.25)]">
          {tr('Total saldo')}
        </p>
        <p className="relative text-[30px] font-black leading-tight tabular-nums [text-shadow:0_2px_12px_rgba(0,0,0,.25)]">
          {hidden ? 'Rp ••••••••' : <AnimatedNumber value={totalBalance} format={formatIDR} />}
        </p>
      </div>
      <div className="grid grid-cols-2 divide-x divide-slate-100 px-1 py-3.5 dark:divide-slate-800">
        <div className="flex items-center gap-2.5 px-3">
          <span className="app-ikon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
            <ArrowUpCircle size={17} />
          </span>
          <div className="min-w-0">
            <p className="fs-11 font-bold text-slate-400">{tr('Masuk bulan ini')}</p>
            <p className="truncate text-sm font-black tabular-nums text-slate-900 dark:text-white">
              {hidden ? 'Rp ••••' : <AnimatedNumber value={income} format={formatIDR} />}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 px-3">
          <span className="app-ikon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:text-rose-400">
            <ArrowDownCircle size={17} />
          </span>
          <div className="min-w-0">
            <p className="fs-11 font-bold text-slate-400">{tr('Keluar bulan ini')}</p>
            <p className="truncate text-sm font-black tabular-nums text-slate-900 dark:text-white">
              {hidden ? 'Rp ••••' : <AnimatedNumber value={expense} format={formatIDR} />}
            </p>
          </div>
        </div>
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
