'use client';

import { useEffect, useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, Eye, EyeOff } from 'lucide-react';
import { Account } from '@/lib/services/accountService';
import { Transaction } from '@/lib/services/transactionService';
import { exchangeRateService, ExchangeRates } from '@/lib/services/exchangeRateService';
import { isInvestmentFlow } from '@/lib/utils';
import { AnimatedNumber } from '@/components/app/AnimatedNumber';
import { useBalanceVisibility } from '@/lib/hooks/useBalanceVisibility';
import { lightTap } from '@/lib/haptics';
import { cn } from '@/lib/utils';
import { SkyScene, skyPeriod } from '@/components/dashboard/SkyScene';

// Langit ikut jam — sama dengan kartu sapaan Ringkasan web (hex, bukan kelas
// slate/indigo, supaya tidak ikut dibalik mode gelap).
const SKY = {
  morning: 'from-[#075985] via-[#3b82f6] to-[#c4b5fd]',
  day: 'from-[#3730a3] via-[#6366f1] to-[#c4b5fd]',
  evening: 'from-[#4c1d95] via-[#be185d] to-[#fb923c]',
  night: 'from-[#050816] via-[#141a4a] to-[#3b2a7a]',
} as const;

interface BalanceCardProps {
  accounts: Account[];
  transactions: Transaction[];
}

const formatIDR = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

export function BalanceCard({ accounts, transactions }: BalanceCardProps) {
  const [fxRates, setFxRates] = useState<ExchangeRates>({});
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

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl bg-gradient-to-b text-white p-6 pb-5 shadow-lg shadow-indigo-200 dark:shadow-none ring-1 ring-white/10',
        SKY[skyPeriod(clock?.getHours() ?? 12)],
      )}
    >
      <SkyScene now={clock} />
      <div className="relative flex items-center gap-2">
        <p className="text-xs font-bold text-white/70 uppercase tracking-widest">Total Saldo</p>
        <button
          type="button"
          onClick={() => {
            lightTap();
            toggleHidden();
          }}
          className="text-white/70 p-0.5"
          aria-label={hidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
        >
          {hidden ? <EyeOff size={13} /> : <Eye size={13} />}
        </button>
      </div>
      <p className="relative text-3xl font-black mt-1 tabular-nums">
        {hidden ? 'Rp ••••••••' : <AnimatedNumber value={totalBalance} format={formatIDR} />}
      </p>
      <div className="relative grid grid-cols-2 gap-3 mt-14">
        <div className="bg-slate-950/25 ring-1 ring-white/15 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-1.5 text-white/70 fs-11 font-bold">
            <ArrowUpCircle size={13} /> Pemasukan
          </div>
          <p className="text-sm font-black mt-1 tabular-nums">
            {hidden ? 'Rp ••••' : <AnimatedNumber value={income} format={formatIDR} />}
          </p>
        </div>
        <div className="bg-slate-950/25 ring-1 ring-white/15 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-1.5 text-white/70 fs-11 font-bold">
            <ArrowDownCircle size={13} /> Pengeluaran
          </div>
          <p className="text-sm font-black mt-1 tabular-nums">
            {hidden ? 'Rp ••••' : <AnimatedNumber value={expense} format={formatIDR} />}
          </p>
        </div>
      </div>
    </div>
  );
}
