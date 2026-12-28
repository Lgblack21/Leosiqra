'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, PieChart } from 'lucide-react';
import { transactionService, Transaction } from '@/lib/services/transactionService';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { auth } from '@/lib/cf-client';
import { cn, isInvestmentFlow } from '@/lib/utils';
import { lightTap } from '@/lib/haptics';
import { TrenBulanan } from '@/components/app/statistics/TrenBulanan';
import { TxTypeToggle, TxType } from '@/components/app/TxTypeToggle';
import { CategoryBreakdownChart, CategorySlice } from '@/components/app/statistics/CategoryBreakdownChart';
import { AppTopBand, AppSheet } from '@/components/app/AppTopBand';
import { FadeIn } from '@/components/app/FadeIn';
import { AnimatedNumber } from '@/components/app/AnimatedNumber';
import { useTeks } from '@/lib/bahasa/teks';

const MAX_SLICES = 6;

const formatIDR = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

const nilai = (t: Transaction) => Number(t.amountIDR) || Number(t.amount) || 0;

const geser = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);

const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

export default function StatisticsPage() {
  const { tr, tgl } = useTeks();
  const router = useRouter();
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

  const arus = useMemo(() => {
    const perBulan = new Map<number, { pengeluaran: number; pemasukan: number }>();
    for (const t of transactions) {
      if ((t.type !== 'pengeluaran' && t.type !== 'pemasukan') || isInvestmentFlow(t)) continue;
      const kunci = startOfMonth(new Date(t.date)).getTime();
      const isi = perBulan.get(kunci) ?? { pengeluaran: 0, pemasukan: 0 };
      isi[t.type] += nilai(t);
      perBulan.set(kunci, isi);
    }
    return perBulan;
  }, [transactions]);
  const arusBulan = (d: Date) => arus.get(d.getTime()) ?? { pengeluaran: 0, pemasukan: 0 };

  const monthTx = useMemo(
    () =>
      transactions.filter(
        (t) =>
          t.type === type &&
          !isInvestmentFlow(t) &&
          startOfMonth(new Date(t.date)).getTime() === selectedMonth.getTime(),
      ),
    [transactions, selectedMonth, type],
  );

  const { slices, total } = useMemo(() => {
    const byCategory = new Map<string, number>();
    for (const t of monthTx) {
      const amt = nilai(t);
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
    lightTap();
    setSelectedMonth((prev) => geser(prev, delta));
  };

  const hariIni = new Date();
  const bulanIni = startOfMonth(hariIni);
  const berjalan = selectedMonth.getTime() === bulanIni.getTime();
  const jarak = (bulanIni.getFullYear() - selectedMonth.getFullYear()) * 12 + bulanIni.getMonth() - selectedMonth.getMonth();
  const akhirTren = geser(bulanIni, -Math.floor(jarak / 6) * 6);
  const tren = [-5, -4, -3, -2, -1, 0].map((n) => {
    const bulan = geser(akhirTren, n);
    return { bulan, jumlah: arusBulan(bulan)[type] };
  });

  const hari = berjalan ? hariIni.getDate() : new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0).getDate();
  const selisih = arusBulan(selectedMonth).pemasukan - arusBulan(selectedMonth).pengeluaran;
  const lalu = arusBulan(geser(selectedMonth, -1))[type];
  const beda = lalu > 0 ? Math.round(((total - lalu) / lalu) * 100) : 0;
  const bandingkan =
    berjalan || lalu <= 0
      ? lalu > 0
        ? tr('Bulan lalu sebulan penuh {a}', { a: formatIDR(lalu) })
        : null
      : beda === 0
        ? tr('Sama dengan bulan sebelumnya')
        : beda > 0
          ? tr('Naik {n}% dari bulan sebelumnya', { n: beda })
          : tr('Turun {n}% dari bulan sebelumnya', { n: -beda });

  const angka = [
    { label: tr('Rata-rata per hari'), isi: formatIDR(total / hari) },
    { label: tr('Jumlah transaksi'), isi: String(monthTx.length) },
    { label: tr('Sisa'), isi: formatIDR(selisih), merah: selisih < 0 },
  ];

  return (
    <div>
      <AppTopBand
        title={
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => {
                lightTap();
                if (window.history.length > 1) router.back();
                else router.replace('/app/more');
              }}
              aria-label={tr('Kembali')}
              className="app-tekan -ml-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15"
            >
              <ChevronLeft size={21} />
            </button>
            <h1 className="truncate text-lg font-extrabold">{tr('Statistik')}</h1>
          </div>
        }
        diam="semua" bawah={<TxTypeToggle value={type} onChange={setType} />}>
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
              disabled={berjalan}
              aria-label={tr('Bulan berikutnya')}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/20 active:scale-95 transition-transform disabled:opacity-35"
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
          {bandingkan ? <p className="mt-1 fs-12 font-semibold text-white/80">{bandingkan}</p> : null}
        </div>
      </AppTopBand>

      <AppSheet className="space-y-6 pb-8">
        <FadeIn>
          <dl className="grid grid-cols-3 divide-x divide-slate-100 rounded-3xl border border-slate-100 bg-white py-4 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {angka.map((a) => (
              <div key={a.label} className="min-w-0 px-2 text-center">
                <dt className="fs-10.5 font-semibold leading-tight text-slate-500 dark:text-slate-400">{a.label}</dt>
                <dd
                  className={cn(
                    'mt-1 truncate fs-13 font-black tabular-nums',
                    a.merah ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white',
                  )}
                >
                  {a.isi}
                </dd>
              </div>
            ))}
          </dl>
        </FadeIn>
        <FadeIn delay={0.05}>
          <h2 className="fs-10 font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3 px-1">
            {type === 'pengeluaran' ? tr('Pengeluaran 6 bulan') : tr('Pemasukan 6 bulan')}
          </h2>
          <div className="rounded-3xl border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <TrenBulanan data={tren} terpilih={selectedMonth} onPilih={setSelectedMonth} />
          </div>
        </FadeIn>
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
