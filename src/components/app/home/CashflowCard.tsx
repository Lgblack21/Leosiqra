'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ChevronRight as Arrow } from 'lucide-react';
import { Transaction } from '@/lib/services/transactionService';
import { isInvestmentFlow } from '@/lib/utils';
import { categoryVisual, useCategoryStyles } from '@/lib/categoryEmoji';
import { useBalanceVisibility } from '@/lib/hooks/useBalanceVisibility';
import { AnimatedNumber } from '@/components/app/AnimatedNumber';
import { lightTap } from '@/lib/haptics';
import { useTeks } from '@/lib/bahasa/teks';

// Catatan keuangan di Beranda: cincin pengeluaran per kategori bulan terpilih.
// Aturan hitung sama dengan tab Statistik (tanpa beli/jual investasi, pakai amountIDR).
const COLORS = ['#6366f1', '#14b8a6', '#f59e0b', '#ec4899', '#0ea5e9', '#94a3b8'];
const MAX = 6;
const R = 70;
const STROKE = 16;
const C = 2 * Math.PI * R;

const formatIDR = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

export function CashflowCard({ transactions }: { transactions: Transaction[] }) {
  const { tr, tgl, kat } = useTeks();
  useCategoryStyles();
  const [hidden] = useBalanceVisibility();
  const [month, setMonth] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const now = new Date();
  const isCurrent = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();

  const { slices, total } = useMemo(() => {
    const by = new Map<string, number>();
    for (const t of transactions) {
      if (t.type !== 'pengeluaran' || isInvestmentFlow(t)) continue;
      const d = new Date(t.date);
      if (d.getFullYear() !== month.getFullYear() || d.getMonth() !== month.getMonth()) continue;
      const key = t.category?.trim() || 'Umum';
      by.set(key, (by.get(key) ?? 0) + (Number(t.amountIDR) || Number(t.amount) || 0));
    }
    const sorted = [...by.entries()]
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
    const head = sorted.slice(0, MAX - 1);
    const rest = sorted.slice(MAX - 1).reduce((s, x) => s + x.amount, 0);
    const list = rest > 0 ? [...head, { category: 'Lainnya', amount: rest }] : head;
    return { slices: list, total: sorted.reduce((s, x) => s + x.amount, 0) };
  }, [transactions, month]);

  // Busur per kategori + posisi emoji di tengah busur (seperti penanda di cincin).
  const fracs = slices.map((s) => (total > 0 ? s.amount / total : 0));
  const arcs = slices.map((s, i) => {
    const frac = fracs[i];
    const start = fracs.slice(0, i).reduce((a, b) => a + b, 0);
    const mid = (start + frac / 2) * 2 * Math.PI - Math.PI / 2;
    return {
      ...s,
      color: COLORS[i % COLORS.length],
      dash: Math.max(frac * C - (slices.length > 1 ? 3 : 0), 0),
      offset: -start * C,
      x: 90 + R * Math.cos(mid),
      y: 90 + R * Math.sin(mid),
      frac,
      emoji: s.category === 'Lainnya' ? '•••' : categoryVisual(s.category, 'pengeluaran').emoji,
    };
  });

  const shift = (d: number) => {
    lightTap();
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + d, 1));
  };

  return (
    <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 pb-3">
      <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-1.5 py-1.5 ring-1 ring-slate-100 dark:bg-slate-800/60 dark:ring-slate-700/60">
        <button
          type="button"
          onClick={() => shift(-1)}
          aria-label={tr('Bulan sebelumnya')}
          className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 active:bg-white dark:text-slate-400 dark:active:bg-slate-700"
        >
          <ChevronLeft size={17} />
        </button>
        <span className="text-sm font-black capitalize text-slate-800 dark:text-white">
          {tgl(month, { month: 'long', year: 'numeric' })}
        </span>
        <button
          type="button"
          onClick={() => shift(1)}
          disabled={isCurrent}
          aria-label={tr('Bulan berikutnya')}
          className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 active:bg-white disabled:opacity-30 dark:text-slate-400 dark:active:bg-slate-700"
        >
          <ChevronRight size={17} />
        </button>
      </div>

      <div className="relative mx-auto mt-4 h-[180px] w-[180px]">
        <svg viewBox="0 0 180 180" className="h-full w-full">
          <circle
            cx="90"
            cy="90"
            r={R}
            fill="none"
            strokeWidth={STROKE}
            className="stroke-slate-100 dark:stroke-slate-800"
          />
          {arcs.map((a) => (
            <circle
              key={a.category}
              cx="90"
              cy="90"
              r={R}
              fill="none"
              stroke={a.color}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={`${a.dash} ${C}`}
              strokeDashoffset={a.offset}
              transform="rotate(-90 90 90)"
              style={{
                transition:
                  'stroke-dasharray .6s cubic-bezier(.16,1,.3,1), stroke-dashoffset .6s cubic-bezier(.16,1,.3,1)',
              }}
            />
          ))}
        </svg>
        {arcs
          .filter((a) => a.frac >= 0.07)
          .map((a) => (
            <span
              key={`e-${a.category}`}
              aria-hidden
              className="absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white fs-13 shadow-md ring-2 dark:bg-slate-800"
              style={{
                left: `${(a.x / 180) * 100}%`,
                top: `${(a.y / 180) * 100}%`,
                ['--tw-ring-color' as string]: a.color,
              }}
            >
              {a.emoji === '•••' ? <span className="fs-9 font-black text-slate-500">•••</span> : a.emoji}
            </span>
          ))}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="fs-11 font-bold text-slate-400">{tr('Total pengeluaran')}</span>
          <span className="mt-0.5 text-[17px] font-black tabular-nums text-slate-900 dark:text-white">
            {hidden ? 'Rp ••••' : <AnimatedNumber value={total} format={formatIDR} />}
          </span>
        </div>
      </div>

      {arcs.length === 0 ? (
        <p className="mt-3 text-center text-xs font-semibold text-slate-400">
          {tr('Belum ada pengeluaran di bulan ini.')}
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 px-1">
          {arcs.slice(0, 4).map((a) => (
            <li key={`l-${a.category}`} className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: a.color }} />
              <span className="min-w-0 flex-1 truncate fs-12 font-semibold text-slate-600 dark:text-slate-300">
                {kat(a.category)}
              </span>
              <span className="fs-12 font-black tabular-nums text-slate-900 dark:text-white">
                {Math.round(a.frac * 100)}%
              </span>
            </li>
          ))}
        </ul>
      )}

      <Link
        href="/app/statistics"
        onClick={lightTap}
        className="mt-3 flex items-center justify-center gap-1 border-t border-slate-100 pt-3 text-sm font-black text-indigo-600 dark:border-slate-800 dark:text-indigo-400"
      >
        {tr('Lihat detail statistik')} <Arrow size={15} />
      </Link>
    </section>
  );
}
