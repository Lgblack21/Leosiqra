'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { BookOpen, ChevronRight } from 'lucide-react';
import { hariKerjaSebelum, liburBerikutnya, liburStore, ymd } from '@/lib/hariLibur';
import { muatHariLibur } from '@/lib/hariLiburApi';
import { kunciLibur } from '@/lib/bahasa/namaBawaan';
import { useTeks } from '@/lib/bahasa/teks';
import { ArtikelLibur, muatArtikel } from './ArtikelLibur';
import { jarakHari, SampulLibur } from './SampulLibur';

const HARI: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };
let cache: { key: string; value: ReturnType<typeof liburBerikutnya> } | null = null;
const snapshot = () => {
  const key = `${ymd(new Date())}|${liburStore.versi()}`;
  if (cache?.key !== key) cache = { key, value: liburBerikutnya(new Date()) };
  return cache.value;
};

export function useLiburBerikutnya() {
  const next = useSyncExternalStore(liburStore.subscribe, snapshot, () => null);
  useEffect(() => {
    void muatHariLibur();
    void muatArtikel();
  }, []);
  return next;
}

export function LiburCard({ variant = 'web' }: { variant?: 'web' | 'app' }) {
  const { tr, tgl, libur } = useTeks();
  const fmt = (d: Date, o = HARI) => tgl(d, o);
  const [open, setOpen] = useState(false);
  const now = new Date();
  const next = useLiburBerikutnya();
  if (!next) return null;
  const n = jarakHari(now, next.mulai);
  const sedang = n <= 0;
  const kapan = sedang ? tr('Sedang libur') : n === 1 ? tr('Besok') : tr('{n} hari lagi', { n });
  const panjang = next.hari >= 3;
  const bayar = hariKerjaSebelum(next.mulai);
  const nama = [...new Set(next.libur.map((l) => libur(l.nama)))].join(' · ');
  if (variant === 'app') {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={tr('Libur berikutnya: {nama}, {kapan}. Baca ceritanya', { nama, kapan })}
          className="relative block h-[140px] w-full overflow-hidden rounded-3xl text-left text-white shadow-[0_14px_30px_-18px_rgba(15,23,42,0.6)]"
        >
          <SampulLibur kunci={kunciLibur(next.libur[0].nama)} />
          <span className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 fs-11 font-black text-rose-600 shadow-sm">
            {kapan}
          </span>
          <span className="absolute inset-x-4 bottom-3.5">
            <span className="block truncate fs-16 font-black [text-shadow:0_1px_8px_rgba(0,0,0,.4)]">{nama}</span>
            <span className="mt-0.5 flex items-center gap-1 fs-12 font-semibold text-white/85">
              {fmt(next.mulai)}
              {next.hari > 1 ? ` – ${fmt(next.selesai)}` : ''} · {tr('{n} hari', { n: next.hari })}
              {panjang ? ' 🎉' : ''}
              <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 fs-11 font-bold text-white">
                <BookOpen size={13} /> {tr('Baca ceritanya')}
              </span>
            </span>
          </span>
        </button>
        {open ? <ArtikelLibur variant={variant} onClose={() => setOpen(false)} /> : null}
      </>
    );
  }
  return (
    <>
      <section className="overflow-hidden rounded-[24px] bg-white p-5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
            <span className="fs-10 font-black uppercase leading-none">{fmt(next.mulai, { month: 'short' })}</span>
            <span className="fsh-20 font-black leading-tight">{next.mulai.getDate()}</span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="fs-11.5 font-bold uppercase tracking-wider text-slate-400">
              {tr('Libur berikutnya')} · {kapan}
            </p>
            <p className="truncate fs-15 font-black text-slate-900 dark:text-white">{nama}</p>
            <p className="fs-12.5 text-slate-500">
              {fmt(next.mulai)}
              {next.hari > 1 ? ` – ${fmt(next.selesai)}` : ''} · {tr('{n} hari', { n: next.hari })}
              {panjang ? ` · ${tr('libur panjang')} 🎉` : ''}
            </p>
          </div>
        </div>
        {!sedang ? (
          <ul className="mt-3 space-y-1.5 fs-12.5 text-slate-600 dark:text-slate-300">
            <li>🏦 {tr('Bank tutup — transfer & bayar tagihan paling aman sebelum {d}.', { d: fmt(bayar) })}</li>
            {panjang && n <= 45 ? (
              <li>
                🧳 {tr('{n} hari libur —', { n: next.hari })}{' '}
                <Link href="/budget" className="font-bold text-indigo-600">
                  {tr('siapkan anggaran liburan')}
                </Link>{' '}
                {tr('biar tidak kebablasan.')}
              </li>
            ) : null}
          </ul>
        ) : null}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-3 flex w-full items-center justify-between rounded-xl bg-slate-50 px-3 py-2 fs-12.5 font-bold text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300"
        >
          <span className="flex items-center gap-1.5">
            <BookOpen size={15} /> {tr('Baca ceritanya')}
          </span>
          <ChevronRight size={15} />
        </button>
      </section>
      {open ? <ArtikelLibur variant={variant} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
