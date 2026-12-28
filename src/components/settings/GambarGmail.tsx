'use client';

import { Check, ChevronDown, Search, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Gambar sederhana layar Gmail untuk tutorial meneruskan email bank (EmailMasukPanel & /panduan).
// Digambar sendiri, bukan tangkapan layar: ikut bahasa & tema, dan tidak memuat data siapa pun.

export type JenisGambar = 'cari' | 'tambah' | 'filter';

const sorot = 'rounded-md outline-2 outline-offset-2 outline-rose-500';
const Garis = ({ w }: { w: string }) => <span className={cn('block h-1.5 rounded-full bg-slate-200', w)} />;
const Kotak = () => <span className="h-3.5 w-3.5 shrink-0 rounded-sm border-2 border-slate-400" />;
const Lain = ({ w }: { w: string }) => (
  <p className="flex items-center gap-2">
    <Kotak /> <Garis w={w} />
  </p>
);
const Isian = ({ children, className }: { children?: React.ReactNode; className?: string }) => (
  <span
    className={cn(
      'block min-w-0 truncate rounded border border-slate-300 bg-white px-2 py-1 fs-11 text-slate-800',
      className,
    )}
  >
    {children ?? '\u00a0'}
  </span>
);
const Tombol = ({ children, utama }: { children: React.ReactNode; utama?: boolean }) => (
  <span
    className={cn(
      'inline-block rounded px-2.5 py-1 fs-11 font-semibold',
      utama ? 'bg-blue-600 text-white' : 'border border-slate-300 bg-slate-100 text-slate-800',
    )}
  >
    {children}
  </span>
);

export function GambarGmail({
  jenis,
  alamat = 'catat-xxxxxxxx@leosiqra.com',
  pengirim = 'bca.co.id OR klikbca.com',
}: {
  jenis: JenisGambar;
  alamat?: string;
  pengirim?: string;
}) {
  const { tr } = useTeks();

  return (
    <div aria-hidden className="space-y-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3">
      {jenis === 'cari' && (
        <>
          <span className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 fs-11 text-slate-400">
            <Search size={12} /> <span className="flex-1">{tr('Telusuri email')}</span>
            <span className={cn('text-slate-700', sorot)}>
              <SlidersHorizontal size={14} />
            </span>
          </span>
          <div className="space-y-2.5 rounded-xl border border-slate-200 p-3 shadow-sm">
            <div className="flex items-center gap-3 fs-11 text-slate-600">
              <span className="w-12">{tr('Dari')}</span>
              <Isian className={cn('flex-1', sorot)}>{pengirim}</Isian>
            </div>
            <div className="flex items-center gap-3 fs-11 text-slate-600">
              <span className="w-12">{tr('Kepada')}</span>
              <Isian className="flex-1" />
            </div>
            <div className="flex items-center justify-end gap-3">
              <span className={cn('fs-11 font-semibold text-slate-700', sorot)}>{tr('Buat filter')}</span>
              <Tombol utama>{tr('Telusuri')}</Tombol>
            </div>
          </div>
        </>
      )}
      {jenis !== 'cari' && (
        <div className="space-y-2.5 fs-11 text-slate-700">
          <Lain w="w-28" />
          <div className={cn('flex flex-wrap items-center gap-2', jenis === 'filter' && sorot)}>
            {jenis === 'filter' ? (
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-sm bg-blue-600 text-white">
                <Check size={11} strokeWidth={3} />
              </span>
            ) : (
              <Kotak />
            )}
            <span>{tr('Teruskan')}</span>
            {jenis === 'filter' ? (
              <span className="flex min-w-0 max-w-full items-center gap-1 rounded border border-slate-300 px-2 py-1">
                <span className="truncate">{alamat}</span> <ChevronDown size={11} className="shrink-0" />
              </span>
            ) : (
              <span className={cn('ml-2 font-semibold text-blue-600', sorot)}>{tr('Tambahkan alamat penerusan')}</span>
            )}
          </div>
          <Lain w="w-20" />
          {jenis === 'filter' ? (
            <div className="flex justify-end">
              <span className={sorot}>
                <Tombol utama>{tr('Buat filter')}</Tombol>
              </span>
            </div>
          ) : (
            <div className="space-y-2 rounded-xl border border-slate-200 p-2.5 shadow-sm">
              <Isian className={sorot}>{alamat}</Isian>
              <div className="flex justify-end">
                <Tombol utama>{tr('Berikutnya')}</Tombol>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
