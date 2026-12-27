'use client';

import { useEffect, useRef, useState } from 'react';
import { HeartPulse, Loader2, Sparkles } from 'lucide-react';
import { cloudflareApi } from '@/lib/cloudflare-api';
import { pasangPenanganIzin } from '@/lib/mintaIzin';
import type { JenisIzin } from '@/lib/persetujuan';
import { useTeksPrivasi, type KunciPrivasi } from '@/lib/legal/teksPrivasi';
import { cn } from '@/lib/utils';

const ISI: Record<
  JenisIzin,
  { icon: React.ElementType; warna: string; judul: KunciPrivasi; buka: KunciPrivasi; daftar: KunciPrivasi[]; catatan: KunciPrivasi; ya: KunciPrivasi }
> = {
  ai: { icon: Sparkles, warna: 'bg-indigo-600', judul: 'aiJudul', buka: 'aiBuka', daftar: ['ai1', 'ai2', 'ai3'], catatan: 'aiTidak', ya: 'aiYa' },
  kesehatan: { icon: HeartPulse, warna: 'bg-rose-500', judul: 'sehatJudul', buka: 'sehatBuka', daftar: ['sehat1', 'sehat2', 'sehat3'], catatan: 'sehatTidak', ya: 'sehatYa' },
};

/** Lembar persetujuan AI & data kesehatan. Muncul saat fitur yang butuh izin dipakai pertama kali. */
export default function LembarIzin() {
  const tp = useTeksPrivasi();
  const [jenis, setJenis] = useState<JenisIzin | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState(false);
  const antre = useRef<{ jenis: JenisIzin; jawab: (boleh: boolean) => void }[]>([]);
  const kotak = useRef<HTMLDivElement>(null);

  useEffect(() => {
    pasangPenanganIzin(
      (j) =>
        new Promise((jawab) => {
          antre.current.push({ jenis: j, jawab });
          if (antre.current.length === 1) setJenis(j);
        }),
    );
    return () => pasangPenanganIzin(null);
  }, []);

  const tutup = (boleh: boolean) => {
    antre.current.shift()?.jawab(boleh);
    setGalat(false);
    setJenis(antre.current[0]?.jenis ?? null);
  };

  useEffect(() => {
    if (!jenis) return;
    const sebelumnya = document.activeElement as HTMLElement | null;
    kotak.current?.focus();
    const tombol = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      antre.current.shift()?.jawab(false);
      setGalat(false);
      setJenis(antre.current[0]?.jenis ?? null);
    };
    window.addEventListener('keydown', tombol, true);
    return () => {
      window.removeEventListener('keydown', tombol, true);
      sebelumnya?.focus?.();
    };
  }, [jenis]);

  if (!jenis) return null;
  const isi = ISI[jenis];

  const setuju = async () => {
    setSibuk(true);
    setGalat(false);
    try {
      await cloudflareApi('/api/member/izin', { method: 'POST', json: { jenis, setuju: true } });
      tutup(true);
    } catch {
      setGalat(true);
    } finally {
      setSibuk(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9970] flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-6">
      <div
        ref={kotak}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lembar-izin-judul"
        className="flex max-h-[92dvh] w-full max-w-md flex-col rounded-t-[28px] bg-white shadow-2xl outline-none dark:bg-slate-900 sm:rounded-[28px]"
      >
        <div className="flex-1 overflow-y-auto px-6 pt-6">
          <span className={cn('flex h-12 w-12 items-center justify-center rounded-2xl text-white', isi.warna)}>
            <isi.icon size={22} aria-hidden />
          </span>
          <h2 id="lembar-izin-judul" className="mt-4 text-xl font-bold leading-snug text-slate-900 dark:text-white">
            {tp(isi.judul)}
          </h2>
          <p className="mt-2 fs-14 leading-relaxed text-slate-600 dark:text-slate-300">{tp(isi.buka)}</p>
          <ul className="mt-4 space-y-2.5 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
            {isi.daftar.map((k) => (
              <li key={k} className="flex gap-2.5 fs-14 leading-relaxed text-slate-700 dark:text-slate-200">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" aria-hidden />
                {tp(k)}
              </li>
            ))}
          </ul>
          <p className="mt-4 fs-13 leading-relaxed text-slate-500 dark:text-slate-400">
            {tp(isi.catatan)}{' '}
            <a
              href={jenis === 'ai' ? '/privacy#ai' : '/privacy#data-spesifik'}
              target="_blank"
              rel="noopener"
              className="font-semibold text-indigo-600 underline dark:text-indigo-300"
            >
              {tp('baca')}
            </a>
          </p>
          {galat && (
            <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 fs-13 text-rose-700">
              {tp('gagal')}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2 px-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-5 sm:flex-row-reverse">
          <button
            type="button"
            disabled={sibuk}
            onClick={() => void setuju()}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-slate-900 px-5 fs-15 font-bold text-white disabled:opacity-60 dark:bg-indigo-600"
          >
            {sibuk && <Loader2 size={16} className="animate-spin" />} {tp(isi.ya)}
          </button>
          <button
            type="button"
            disabled={sibuk}
            onClick={() => tutup(false)}
            className="min-h-12 flex-1 rounded-full px-5 fs-15 font-bold text-slate-700 ring-1 ring-slate-300 dark:text-slate-200 dark:ring-slate-600"
          >
            {tp('nanti')}
          </button>
        </div>
      </div>
    </div>
  );
}
