'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { CalendarDays, ChevronRight, X } from 'lucide-react';
import {
  hariKerjaSebelum,
  liburBerikutnya,
  liburStore,
  parseYmd,
  rentangLibur,
  semuaLibur,
  sumberTahun,
  tahunTersedia,
  ymd,
} from '@/lib/hariLibur';
import { muatHariLibur } from '@/lib/hariLiburApi';
import { cn } from '@/lib/utils';
import { FadeImg } from '@/components/ui/FadeImg';
import { currentHoliday } from '@/lib/season';
import { heroImage } from '@/components/dashboard/scene/images';
import { monthTheme } from '@/components/dashboard/scene/theme';
import { useTeks } from '@/lib/bahasa/teks';

const HARI: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };
// Dihitung di browser saja (build statis tidak tahu "hari ini"); di-cache per tanggal supaya snapshot stabil.
let cache: { key: string; value: ReturnType<typeof liburBerikutnya> } | null = null;
const snapshot = () => {
  const key = `${ymd(new Date())}|${liburStore.versi()}`;
  if (cache?.key !== key) cache = { key, value: liburBerikutnya(new Date()) };
  return cache.value;
};
const dayDiff = (a: Date, b: Date) => Math.round((parseYmd(ymd(b)).getTime() - parseYmd(ymd(a)).getTime()) / 86400_000);

// Kartu "Libur berikutnya" (Ringkasan web & Beranda HP): tanggal merah terdekat, libur panjang,
// saran keuangan (bayar sebelum bank libur, siapkan anggaran liburan), dan daftar setahun.
/** Libur terdekat (null = belum termuat / tidak ada); memuat data hari libur sekali. */
export function useLiburBerikutnya() {
  const next = useSyncExternalStore(liburStore.subscribe, snapshot, () => null);
  useEffect(() => {
    void muatHariLibur();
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
  const n = dayDiff(now, next.mulai);
  const sedang = n <= 0;
  const kapan = sedang ? tr('Sedang libur') : n === 1 ? tr('Besok') : tr('{n} hari lagi', { n });
  const panjang = next.hari >= 3;
  const bayar = hariKerjaSebelum(next.mulai);
  const nama = [...new Set(next.libur.map((l) => libur(l.nama)))].join(' · ');
  if (variant === 'app') {
    // HP (PWA & APK): kartu bergambar — ilustrasi hari raya itu (public/hero/hari), kalau belum ada
    // pakai ilustrasi bulannya, kalau belum ada juga gradien + emoji.
    const key = currentHoliday(next.mulai)?.key;
    const img = (key && heroImage(`hari/${key}`)) || heroImage(`bulan/${monthTheme(next.mulai).slug}`);
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={tr('Libur berikutnya: {nama}, {kapan}. Lihat semua tanggal merah', { nama, kapan })}
          className="relative block h-[140px] w-full overflow-hidden rounded-3xl bg-gradient-to-br from-rose-500 via-orange-400 to-amber-300 text-left text-white shadow-[0_14px_30px_-18px_rgba(15,23,42,0.6)]"
        >
          {img ? (
            <FadeImg
              src={img.src}
              alt=""
              decoding="async"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover object-[70%_60%]"
            />
          ) : (
            <span aria-hidden className="absolute -right-2 -top-3 text-[96px] leading-none opacity-90">
              🎉
            </span>
          )}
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
              <ChevronRight size={14} className="ml-auto" />
            </span>
          </span>
        </button>
        {open ? <KalenderLibur onClose={() => setOpen(false)} /> : null}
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
            <CalendarDays size={15} /> {tr('Semua tanggal merah')}
          </span>
          <ChevronRight size={15} />
        </button>
      </section>
      {open ? <KalenderLibur onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function KalenderLibur({ onClose }: { onClose: () => void }) {
  const { tr, tgl, libur } = useTeks();
  const fmt = (d: Date, o = HARI) => tgl(d, o);
  useSyncExternalStore(liburStore.subscribe, liburStore.versi, () => 0);
  const years = tahunTersedia();
  const [year, setYear] = useState(() =>
    years.includes(new Date().getFullYear()) ? new Date().getFullYear() : years[0],
  );
  const list = semuaLibur().filter((h) => h.date.startsWith(String(year)));
  const panjang = rentangLibur(new Date(year, 0, 1), new Date(year + 1, 0, 1)).filter((r) => r.hari >= 3);
  const today = ymd(new Date());
  const months = [...new Set(list.map((h) => h.date.slice(0, 7)))];
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/40 sm:items-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-[#f6f5f1] sm:max-w-lg sm:rounded-[28px] dark:bg-slate-950"
      >
        <div className="flex items-center gap-2 px-5 pb-2 pt-4">
          <p className="min-w-0 flex-1 fsh-20 font-black">{tr('Tanggal merah')}</p>
          <div className="flex rounded-full bg-slate-200/70 p-0.5 dark:bg-slate-800">
            {years.map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => setYear(y)}
                className={cn(
                  'h-8 rounded-full px-3 fs-12.5 font-bold',
                  year === y ? 'bg-white shadow-sm dark:bg-slate-950' : 'text-slate-500',
                )}
              >
                {y}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label={tr('Tutup')}
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-slate-200/70"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-6 pt-1">
          <p className="fs-12.5 text-slate-500">
            {tr('{a} libur nasional · {b} cuti bersama · {c} libur panjang. Sesuai SKB 3 Menteri {y}', {
              a: list.filter((h) => h.jenis === 'libur').length,
              b: list.filter((h) => h.jenis === 'cuti').length,
              c: panjang.length,
              y: year,
            })}
            {sumberTahun(year) === 'api' ? tr(' (data API Indonesia).') : '.'}
          </p>
          {panjang.length ? (
            <section className="rounded-2xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
              <p className="mb-1.5 fs-12.5 font-black">{tr('🎉 Libur panjang')}</p>
              {panjang.map((r) => (
                <p key={ymd(r.mulai)} className="flex justify-between gap-2 py-0.5 fs-12.5">
                  <span className="min-w-0 truncate text-slate-600 dark:text-slate-300">
                    {[...new Set(r.libur.map((l) => libur(l.nama)))].join(' + ')}
                  </span>
                  <span className="shrink-0 font-bold">
                    {fmt(r.mulai, { day: 'numeric', month: 'short' })}–
                    {fmt(r.selesai, { day: 'numeric', month: 'short' })} · {tr('{n} hari', { n: r.hari })}
                  </span>
                </p>
              ))}
            </section>
          ) : null}
          {months.map((m) => (
            <section key={m}>
              <p className="mb-1.5 fs-12 font-black uppercase tracking-wider text-slate-400">
                {fmt(parseYmd(`${m}-01`), { month: 'long', year: 'numeric' })}
              </p>
              <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                {list
                  .filter((h) => h.date.startsWith(m))
                  .map((h) => (
                    <div
                      key={h.date + h.jenis}
                      className={cn(
                        'flex items-center gap-3 border-b border-slate-100 px-3 py-2.5 last:border-0 dark:border-slate-800',
                        h.date < today && 'opacity-50',
                      )}
                    >
                      <span className="w-20 shrink-0 fs-12.5 font-bold">{fmt(parseYmd(h.date))}</span>
                      <span className="min-w-0 flex-1 fs-13">{libur(h.nama)}</span>
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2 py-0.5 fs-11 font-bold',
                          h.jenis === 'libur' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700',
                        )}
                      >
                        {h.jenis === 'libur' ? tr('Libur') : tr('Cuti bersama')}
                      </span>
                    </div>
                  ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
