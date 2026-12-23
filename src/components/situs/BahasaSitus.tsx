'use client';

import { ChevronDown, Globe, Info } from 'lucide-react';
import { useTeks } from '@/lib/bahasa/teks';
import { DAFTAR_BAHASA, setBahasa, useBahasa, type Bahasa } from '@/lib/bahasaDepan';
import { cn } from '@/lib/utils';

/** Pilihan bahasa website. Label pendek yang terlihat, <select> asli di atasnya (menu bawaan HP & keyboard). */
export function PilihBahasaSitus({ putih = false, className }: { putih?: boolean; className?: string }) {
  const b = useBahasa();
  return (
    <span
      className={cn(
        'relative inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 fs-14 font-semibold transition-colors focus-within:ring-2 focus-within:ring-brand-blue',
        putih ? 'text-white hover:bg-white/10' : 'text-slate-700 hover:bg-brand-soft',
        className,
      )}
    >
      <Globe size={17} aria-hidden />
      <span aria-hidden>{DAFTAR_BAHASA.find((x) => x.kode === b)?.label}</span>
      <ChevronDown size={14} aria-hidden className="opacity-60" />
      <select
        aria-label="Bahasa / Language / 语言"
        value={b}
        onChange={(e) => setBahasa(e.target.value as Bahasa)}
        // fs-16: di bawah 16px Safari iPhone memperbesar halaman saat diketuk.
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-white fs-16 text-slate-900 opacity-0"
      >
        {DAFTAR_BAHASA.map(({ kode, nama }) => (
          <option key={kode} value={kode} lang={kode === 'zh' ? 'zh-Hans' : kode}>
            {nama}
          </option>
        ))}
      </select>
    </span>
  );
}

/** Di halaman yang isinya baru ada dalam bahasa Indonesia (artikel, dokumen legal). */
export function CatatanBahasa({ className }: { className?: string }) {
  const { b, tr } = useTeks(true);
  if (b === 'id') return null;
  return (
    <p
      lang={b === 'zh' ? 'zh-Hans' : b}
      className={cn('flex items-start gap-2 rounded-xl bg-white px-4 py-3 fs-14 text-slate-600 ring-1 ring-slate-200', className)}
    >
      <Info size={17} aria-hidden className="mt-0.5 shrink-0 text-brand-blue" />
      {tr('Halaman ini baru tersedia dalam bahasa Indonesia.')}
    </p>
  );
}
