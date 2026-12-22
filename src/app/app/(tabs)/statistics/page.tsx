'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, PieChart } from 'lucide-react';
import { transactionService, Transaction } from '@/lib/services/transactionService';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { auth } from '@/lib/cf-client';
import { isInvestmentFlow } from '@/lib/utils';
import { TxTypeToggle, TxType } from '@/components/app/TxTypeToggle';
import { CategoryBreakdownChart, CategorySlice } from '@/components/app/statistics/CategoryBreakdownChart';
import { AppTopBand, AppSheet } from '@/components/app/AppTopBand';
import { FadeIn } from '@/components/app/FadeIn';
import { AnimatedNumber } from '@/components/app/AnimatedNumber';
import { useTeks } from '@/lib/bahasa/teks';

const MAX_SLICES = 6;

const formatIDR = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

export default function StatisticsPage() {
  const { tr, tgl } = useTeks();
  const [transactions, setTransactions] = useState<Transaction[]>(() => transactionService.cachedUserTransactions() ?? []);
  const [selectedMonth, setSelectedMonth] = useState(() => startOfMonth(new Date()));
  const [type, setType] = useState<TxType>('pengeluaran');

  useEffect(() => {
    const load = () =>
      transactionService
        .getUserTransactions(auth.currentUser?.uid ?? '')
        .then(setTransactions)
        .catch(() => setTransactions([]));
    load();
    return subscribeToCollectionChanges('transactions', load);
  }, []);

  const monthTx = useMemo(() => {
    return transactions.filter((t) => {
      const d = new Date(t.date);
      return (
        t.type === type &&
        !isInvestmentFlow(t) && // beli/jual investasi = pindah dana, bukan belanja/penghasilan
        d.getFullYear() === selectedMonth.getFullYear() &&
        d.getMonth() === selectedMonth.getMonth()
      );
    });
  }, [transactions, selectedMonth, type]);

  const { slices, total } = useMemo(() => {
    const byCategory = new Map<string, number>();
    for (const t of monthTx) {
      const amt = Number(t.amountIDR) || Number(t.amount) || 0;
      const key = t.category?.trim() || 'Umum';
      byCategory.set(key, (byCategory.get(key) ?? 0) + amt);
    }
    const sorted = Array.from(byCategory.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    let result: CategorySlice[] = sorted;
    if (sorted.length > MAX_SLICES) {
      const head = sorted.slice(0, MAX_SLICES - 1);
      const tailSum = sorted.slice(MAX_SLICES - 1).reduce((s, x) => s + x.amount, 0);
      result = [...head, { category: 'Lainnya', amount: tailSum }];
    }
    const total = sorted.reduce((s, x) => s + x.amount, 0);
    return { slices: result, total };
  }, [monthTx]);

  const shiftMonth = (delta: number) => {
    setSelectedMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <div>
      <AppTopBand title={tr('Statistik')} diam="semua" bawah={<TxTypeToggle value={type} onChange={setType} />}>
        <div className="mt-4 rounded-3xl bg-white/10 p-4 ring-1 ring-white/15">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label={tr('Bulan sebelumnya')}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/20 active:scale-95 transition-transform"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="text-sm font-black capitalize">{tgl(selectedMonth, { month: 'long', year: 'numeric' })}</span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label={tr('Bulan berikutnya')}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/20 active:scale-95 transition-transform"
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <p className="mt-4 text-xs font-bold text-white/75 uppercase tracking-widest">
            {type === 'pengeluaran' ? tr('Total pengeluaran') : tr('Total pemasukan')}
          </p>
          <p className="text-3xl font-black mt-1 tabular-nums">
            <AnimatedNumber value={total} format={formatIDR} />
          </p>
        </div>
      </AppTopBand>

      <AppSheet className="space-y-6 pb-8">
        <FadeIn delay={0.1}>
          <h2 className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3 px-1">
            {tr('Berdasarkan Kategori')}
          </h2>
          {slices.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-8 text-center">
              <PieChart size={24} className="mx-auto text-slate-300 dark:text-slate-600" />
              <p className="text-xs font-medium text-slate-400 dark:text-slate-500 mt-2">
                {tr('Belum ada transaksi bulan ini.')}
              </p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-4">
              <CategoryBreakdownChart data={slices} />
            </div>
          )}
        </FadeIn>
      </AppSheet>
    </div>
  );
}
