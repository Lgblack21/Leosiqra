'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ChevronRight, Lightbulb, Sparkles } from 'lucide-react';
import { cn, formatIDR } from '@/lib/utils';
import { weeklyInsightService, type WeeklyInsight } from '@/lib/services/insightService';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import { useTeks, type AlatTeks } from '@/lib/bahasa/teks';

// Insight mingguan AI Leosiqra (dihitung Worker dari 7 hari terakhir). Dipakai di
// Beranda aplikasi HP (target "app") dan Dashboard web (target "web") — CTA
// mengarah ke halaman yang sesuai untuk masing-masing.
const TONE = {
  warning: { icon: AlertTriangle, box: 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  positive: { icon: Sparkles, box: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  info: { icon: Lightbulb, box: 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' },
} as const;

// Kalimatnya disusun Worker dalam bahasa Indonesia. Bahasa lain disusun ulang di sini dari angka
// mentahnya (`nilai`); Worker lama / kartu yang belum dikenal tetap tampil apa adanya.
const susun = (
  item: WeeklyInsight,
  { b, tr, trBebas, kat }: AlatTeks,
): { title: string; body: string; cta: string } => {
  const asli = { title: item.title, body: item.body, cta: trBebas(item.cta.label) };
  const v = item.nilai;
  if (b === 'id' || !v) return asli;
  const rp = (n?: number) => formatIDR(n ?? 0);
  const banding = tr('7 hari terakhir {a}, minggu sebelumnya {b}.', { a: rp(v.kini), b: rp(v.lalu) });
  switch (v.jenis) {
    case 'naik':
      return {
        ...asli,
        title: tr('Pengeluaran {k} naik {p}% minggu ini', { k: kat(v.kategori ?? ''), p: v.persen ?? 0 }),
        body: banding,
      };
    case 'turun':
      return {
        ...asli,
        title: tr('Pengeluaran turun {p}% minggu ini', { p: v.persen ?? 0 }),
        body: `${banding} ${tr('Pertahankan!')}`,
      };
    case 'nabung':
      return {
        ...asli,
        title: tr('Kamu konsisten nabung {n} minggu berturut-turut, lanjutkan!', { n: v.jumlah ?? 0 }),
        body: tr('Setoran bersih minggu ini {a}.', { a: rp(v.kini) }),
      };
    case 'nabung-jeda':
      return {
        ...asli,
        title: tr('Sudah {n} minggu berturut-turut nabung — jangan putus minggu ini', { n: v.jumlah ?? 0 }),
        body: tr('Belum ada setoran tabungan dalam 7 hari terakhir.'),
      };
    case 'rekap':
      return {
        ...asli,
        title: tr('Minggu ini keluar {a} dari {n} transaksi', { a: rp(v.kini), n: v.jumlah ?? 0 }),
        body: tr('Terbesar: {k} ({a}).', { k: kat(v.kategori ?? ''), a: rp(v.terbesar) }),
      };
    case 'kosong':
      return {
        ...asli,
        title: tr('Belum ada pengeluaran tercatat 7 hari terakhir'),
        body: tr('Catat pengeluaranmu supaya AI Leosiqra bisa memberi insight mingguan yang akurat.'),
      };
    default:
      return asli;
  }
};

const WATCH = ['transactions', 'savings'] as const;

export function WeeklyInsights({ target, className }: { target: 'web' | 'app'; className?: string }) {
  const alat = useTeks();
  const { tr } = alat;
  const [items, setItems] = useState<WeeklyInsight[]>([]);

  useEffect(() => {
    const load = () =>
      weeklyInsightService
        .getWeeklyInsights()
        .then(setItems)
        .catch(() => {
          /* pelengkap — gagal muat (mis. Worker lama) cukup disembunyikan */
        });
    load();
    const unsubs = WATCH.map((c) => subscribeToCollectionChanges(c, load));
    return () => unsubs.forEach((u) => u());
  }, []);

  if (items.length === 0) return null;

  return (
    <div
      className={cn(
        'rounded-3xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-5',
        className,
      )}
    >
      <div className="flex items-center gap-2 mb-3">
        <Sparkles size={16} className="text-indigo-600 dark:text-indigo-400" />
        <h2 className="text-sm font-black text-slate-900 dark:text-white">{tr('Insight Mingguan')}</h2>
        <span className="fs-10 font-bold text-slate-400 dark:text-slate-500">{tr('7 hari terakhir')}</span>
      </div>
      <div className={cn('grid gap-2', target === 'web' && 'md:grid-cols-3')}>
        {items.map((item) => {
          const tone = TONE[item.tone] ?? TONE.info;
          const Icon = tone.icon;
          const teks = susun(item, alat);
          return (
            <div key={item.id} className="flex gap-3 rounded-2xl border border-slate-100 dark:border-slate-800 p-3.5">
              <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center shrink-0', tone.box)}>
                <Icon size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{teks.title}</p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">{teks.body}</p>
                <Link
                  href={target === 'app' ? item.cta.app : item.cta.web}
                  className="inline-flex items-center gap-0.5 mt-2 text-xs font-bold text-indigo-600 dark:text-indigo-400"
                >
                  {teks.cta} <ChevronRight size={14} />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
