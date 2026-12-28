'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarDays, ChevronRight, Lightbulb, Wallet, X } from 'lucide-react';
import { hariKerjaSebelum, liburStore, parseYmd, rentangLibur, ymd, type Rentang } from '@/lib/hariLibur';
import type { ARTIKEL_LIBUR } from '@/lib/bahasa/artikelLibur';
import { kunciLibur } from '@/lib/bahasa/namaBawaan';
import { useTeks } from '@/lib/bahasa/teks';
import { cn } from '@/lib/utils';
import { KalenderLibur } from './KalenderLibur';
import { LembarLibur } from './LembarLibur';
import { jarakHari, SampulLibur } from './SampulLibur';

const HARI: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };

let artikel: typeof ARTIKEL_LIBUR | null = null;
let unduhan: Promise<void> | null = null;
const pendengar = new Set<() => void>();
export const muatArtikel = () =>
  (unduhan ??= import('@/lib/bahasa/artikelLibur').then(
    (m) => {
      artikel = m.ARTIKEL_LIBUR;
      pendengar.forEach((cb) => cb());
    },
    () => {
      unduhan = null;
    },
  ));
const pantau = (cb: () => void) => {
  pendengar.add(cb);
  return () => void pendengar.delete(cb);
};

const rentangKeDepan = () => {
  const kini = parseYmd(ymd(new Date()));
  const sampai = new Date(kini);
  sampai.setDate(sampai.getDate() + 400);
  return rentangLibur(kini, sampai);
};
const namaUnik = (r: Rentang) => [...new Set(r.libur.map((l) => l.nama))];

export function ArtikelLibur({ variant, onClose }: { variant: 'web' | 'app'; onClose: () => void }) {
  const { tr, tgl, libur, b } = useTeks();
  const isi = useSyncExternalStore(
    pantau,
    () => artikel,
    () => null,
  );
  useSyncExternalStore(liburStore.subscribe, liburStore.versi, () => 0);
  useEffect(() => {
    void muatArtikel();
  }, []);
  const [ke, setKe] = useState(0);
  const [pilih, setPilih] = useState(0);
  const [kalender, setKalender] = useState(false);
  const gulir = useRef<HTMLDivElement>(null);
  const daftar = rentangKeDepan();
  const r = daftar[Math.min(ke, daftar.length - 1)];
  if (!r) return null;
  if (kalender) return <KalenderLibur variant={variant} onClose={() => setKalender(false)} />;

  const pindah = (n: number) => {
    setKe(n);
    setPilih(0);
    gulir.current?.scrollTo({ top: 0 });
  };
  const nama = namaUnik(r);
  const aktif = nama[pilih] ?? nama[0];
  const kunci = kunciLibur(aktif);
  const a = isi && kunci ? isi[kunci][b] : null;
  const n = jarakHari(new Date(), r.mulai);
  const kapan = n <= 0 ? tr('Sedang libur') : n === 1 ? tr('Besok') : tr('{n} hari lagi', { n });
  const berikut = daftar[ke + 1];
  const tanggal = r.hari > 1 ? `${tgl(r.mulai, HARI)} – ${tgl(r.selesai, HARI)}` : tgl(r.mulai, HARI);

  return (
    <LembarLibur variant={variant} label={libur(aktif)} onClose={onClose}>
      <div ref={gulir} className="flex-1 overflow-y-auto">
        <div className="web-keep relative h-52 shrink-0 overflow-hidden text-white">
          <SampulLibur key={aktif} kunci={kunci} besar />
          <span className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />
          <div className="absolute inset-x-4 top-4 flex items-center gap-2">
            {ke > 0 ? (
              <button
                type="button"
                aria-label={tr('Libur sebelumnya')}
                onClick={() => pindah(ke - 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/45 text-white"
              >
                <ArrowLeft size={18} />
              </button>
            ) : null}
            <span className="rounded-full bg-white/90 px-2.5 py-1 fs-11 font-black text-rose-600 shadow-sm">
              {kapan}
            </span>
            <button
              type="button"
              aria-label={tr('Tutup')}
              onClick={onClose}
              className="ml-auto flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/45 text-white"
            >
              <X size={18} />
            </button>
          </div>
          <div className="absolute inset-x-5 bottom-4">
            <p className="fsh-20 font-black leading-tight text-white [text-shadow:0_1px_8px_rgba(0,0,0,.4)]">
              {libur(aktif)}
            </p>
            <p className="mt-1 fs-12.5 font-semibold text-white/85">
              {tanggal} · {tr('{n} hari', { n: r.hari })}
              {r.hari >= 3 ? ` · ${tr('libur panjang')} 🎉` : ''}
            </p>
          </div>
        </div>

        <div className="space-y-4 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4">
          {nama.length > 1 ? (
            <div className="flex flex-wrap gap-2">
              {nama.map((x, i) => (
                <button
                  key={x}
                  type="button"
                  aria-pressed={x === aktif}
                  onClick={() => setPilih(i)}
                  className={cn(
                    'rounded-full px-3 py-1.5 fs-12 font-bold',
                    x === aktif
                      ? 'bg-rose-600 text-white'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800',
                  )}
                >
                  {libur(x)}
                </button>
              ))}
            </div>
          ) : null}

          {a ? (
            <article className="space-y-2.5">
              <h3 className="fsh-20 font-black leading-snug">{a.judul}</h3>
              {a.isi.map((p) => (
                <p key={p} className="fs-14 leading-relaxed text-slate-600 dark:text-slate-300">
                  {p}
                </p>
              ))}
            </article>
          ) : null}

          {a ? (
            <div className="rounded-2xl bg-amber-50 p-4 dark:bg-amber-500/10">
              <p className="flex items-center gap-1.5 fs-12.5 font-black text-amber-700 dark:text-amber-300">
                <Lightbulb size={16} /> {tr('Tahukah kamu?')}
              </p>
              <p className="mt-1.5 fs-13 leading-relaxed text-amber-900 dark:text-amber-100">{a.fakta}</p>
            </div>
          ) : null}

          {a || n > 0 ? (
            <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
              <p className="flex items-center gap-1.5 fs-12.5 font-black text-indigo-600 dark:text-indigo-300">
                <Wallet size={16} /> {tr('Biar dompet aman')}
              </p>
              {a ? <p className="mt-1.5 fs-13 leading-relaxed text-slate-600 dark:text-slate-300">{a.dompet}</p> : null}
              {n > 0 ? (
                <p className="mt-2 fs-12.5 leading-relaxed text-slate-500 dark:text-slate-400">
                  🏦{' '}
                  {tr('Bank tutup — transfer & bayar tagihan paling aman sebelum {d}.', {
                    d: tgl(hariKerjaSebelum(r.mulai), HARI),
                  })}
                </p>
              ) : null}
              {n > 0 && n <= 45 && r.hari >= 3 ? (
                <Link
                  href={variant === 'app' ? '/app/budget' : '/budget'}
                  className="mt-2 inline-flex items-center gap-1 fs-12.5 font-bold text-indigo-600 dark:text-indigo-300"
                >
                  <span className="inline-block first-letter:uppercase">{tr('siapkan anggaran liburan')}</span>
                  <ChevronRight size={14} />
                </Link>
              ) : null}
            </div>
          ) : null}

          {berikut ? (
            <button
              type="button"
              onClick={() => pindah(ke + 1)}
              className="flex w-full items-center gap-3 rounded-2xl bg-white p-2.5 text-left ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
            >
              <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
                <span className="fs-10 font-black uppercase leading-none">
                  {tgl(berikut.mulai, { month: 'short' })}
                </span>
                <span className="fsh-20 font-black leading-tight">{berikut.mulai.getDate()}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block fs-11.5 font-bold text-slate-400">{tr('Sesudah ini')}</span>
                <span className="block truncate fs-14 font-black">{namaUnik(berikut).map(libur).join(' · ')}</span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-slate-400" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setKalender(true)}
            className="mx-auto flex items-center gap-1.5 px-3 py-2 fs-12.5 font-bold text-slate-500 dark:text-slate-400"
          >
            <CalendarDays size={15} /> {tr('Kalender setahun')}
          </button>
        </div>
      </div>
    </LembarLibur>
  );
}
