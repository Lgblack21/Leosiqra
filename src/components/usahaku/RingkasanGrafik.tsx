'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Trophy } from 'lucide-react';
import { fetchShopReport, summarize, tglPendek, type ShopReport, type Summary } from '@/lib/shopReport';
import type { ShopBook } from '@/lib/services/shopBookService';
import { cn, formatIDR } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Ringkasan toko memakai data & rumus yang SAMA dengan menu Laporan (summarize), supaya angka laba
// di dua halaman itu tidak pernah beda.
export function useRingkasanToko(shopId: string, book: ShopBook) {
  const { from, to } = book.range;
  const key = `${shopId}|${from}|${to}`;
  const [got, setGot] = useState<{ key: string; report: ShopReport | null } | null>(null);
  useEffect(() => {
    if (!from || !to) return;
    let alive = true;
    fetchShopReport(shopId, from, to)
      .then((report) => alive && setGot({ key, report: report.truncated ? null : report }))
      .catch(() => alive && setGot({ key, report: null }));
    return () => {
      alive = false;
    };
    // `book` berubah tiap ada catatan baru → tarik ulang.
  }, [shopId, from, to, key, book]);
  const current = got?.key === key ? got : null;
  const sum = useMemo(() => (current?.report ? summarize(current.report) : null), [current]);
  return { sum, loading: Boolean(from && to) && !current };
}

const card = 'rounded-[26px] bg-white p-4 ring-1 ring-slate-100 md:p-5 dark:bg-slate-900 dark:ring-slate-800';
type Ember = { key: string; label: string };
/** Nama batang grafik: tanggal ("22 Des") atau bulan ("Des 26"); `sumbu` = teks pendek di bawah grafik. */
function useNamaEmber() {
  const { b, tgl } = useTeks();
  const hari = (k: string) => (b === 'id' ? tglPendek(k) : tgl(new Date(`${k}T00:00:00`), { day: 'numeric', month: 'short' }));
  const bulan = (x: Ember) => (b === 'id' ? x.label : tgl(new Date(`${x.key.slice(0, 7)}-01T00:00:00`), { month: 'short', year: '2-digit' }));
  return {
    nama: (x: Ember) => (x.key.length === 10 ? hari(x.key) : bulan(x)),
    sumbu: (x: Ember) => (x.key.length === 10 ? x.label : bulan(x)),
  };
}

export function GrafikOmzet({ sum, label }: { sum: Summary; label: string }) {
  const { tr } = useTeks();
  const { nama, sumbu } = useNamaEmber();
  const [pick, setPick] = useState<number | null>(null);
  const list = sum.buckets;
  const max = Math.max(1, ...list.map((b) => b.omzet));
  const step = Math.max(1, Math.ceil(list.length / 6));
  const now = pick === null ? null : list[pick];
  return (
    <section className={card}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="fs-15 font-extrabold text-slate-900 dark:text-white">
            {tr(sum.monthly ? 'Omzet per bulan' : 'Omzet per hari')}
          </p>
          <p className="fs-12 text-slate-500 dark:text-slate-400">
            {sum.best?.omzet ? tr('Paling ramai {a}', { a: nama(sum.best) }) : tr('Belum ada penjualan {a}', { a: label })}
          </p>
        </div>
        <p aria-live="polite" className="text-right">
          <span className="block fs-12 text-slate-500 dark:text-slate-400">
            {now ? nama(now) : tr('Rata-rata per hari')}
          </span>
          <span className="block fs-15 font-extrabold tabular-nums text-slate-900 dark:text-white">
            {formatIDR(now ? now.omzet : sum.perHari)}
          </span>
        </p>
      </div>
      <div
        className="mt-4 flex h-36 items-end border-b border-slate-200 dark:border-slate-700"
        onMouseLeave={() => setPick(null)}
      >
        {list.map((b, i) => (
          <button
            key={b.key}
            type="button"
            onMouseEnter={() => setPick(i)}
            onFocus={() => setPick(i)}
            onClick={() => setPick(i)}
            aria-label={`${nama(b)}: ${formatIDR(b.omzet)}`}
            className="flex h-full min-w-0 flex-1 items-end justify-center px-px outline-none"
          >
            <span
              className={cn(
                'block w-full max-w-7 rounded-t transition-colors',
                pick === null || pick === i ? 'bg-emerald-500' : 'bg-emerald-200 dark:bg-emerald-900',
              )}
              style={{ height: b.omzet > 0 ? `max(3px, ${(b.omzet / max) * 100}%)` : 0 }}
            />
          </button>
        ))}
      </div>
      <div aria-hidden className="mt-1.5 flex">
        {list.map((b, i) => (
          <span key={b.key} className="relative h-4 min-w-0 flex-1">
            {i % step === 0 && (
              <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap fs-11 tabular-nums text-slate-500 dark:text-slate-400">
                {sumbu(b)}
              </span>
            )}
          </span>
        ))}
      </div>
    </section>
  );
}

export function ProdukTerlaris({ sum, onLaporan }: { sum: Summary; onLaporan?: () => void }) {
  const { tr } = useTeks();
  const top = sum.products.slice(0, 5);
  const max = Math.max(1, ...top.map((p) => p.omzet));
  return (
    <section className={cn(card, 'flex flex-col')}>
      <p className="flex items-center gap-1.5 fs-15 font-extrabold text-slate-900 dark:text-white">
        <Trophy size={16} className="text-amber-500" /> {tr('Produk terlaris')}
      </p>
      <ul className="mt-3 flex-1 space-y-3">
        {top.map((p) => (
          <li key={p.name}>
            <div className="flex items-baseline justify-between gap-3 fs-13">
              <span className="min-w-0 truncate font-bold text-slate-800 dark:text-slate-100">
                {p.name}{' '}
                <span className="font-medium text-slate-500 dark:text-slate-400">{p.qty.toLocaleString('id-ID')}×</span>
              </span>
              <span className="shrink-0 font-extrabold tabular-nums text-slate-900 dark:text-white">
                {formatIDR(p.omzet)}
              </span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(p.omzet / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {onLaporan && (
        <button
          type="button"
          onClick={onLaporan}
          className="mt-3 flex items-center gap-0.5 self-start fs-13 font-bold text-emerald-700 hover:underline dark:text-emerald-300"
        >
          {tr('Lihat laporan lengkap')} <ChevronRight size={15} />
        </button>
      )}
    </section>
  );
}
