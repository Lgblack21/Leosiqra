'use client';

import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

// Kartu sumber catatan (notifikasi HP, email bank) yang bisa dibuka-tutup lewat judulnya.
// `awalBuka` hanya menentukan keadaan pertama (undefined = belum tahu, statusnya masih dimuat). Sesudah itu
// kartunya tidak menutup sendiri walau statusnya berubah, supaya pengaturan yang sedang diisi tidak hilang.
export function KartuSumber({
  icon: Icon,
  warna,
  judul,
  lencana,
  penjelasan,
  ringkas,
  awalBuka,
  children,
}: {
  icon: React.ElementType;
  warna: string;
  judul: string;
  lencana: React.ReactNode;
  penjelasan: string;
  /** Pengganti penjelasan saat kartu tertutup, mis. kapan email terakhir masuk. */
  ringkas?: string | null;
  awalBuka: boolean | undefined;
  children: React.ReactNode;
}) {
  const id = useId();
  const [pilihan, setPilihan] = useState<boolean | undefined>(awalBuka);
  if (pilihan === undefined && awalBuka !== undefined) setPilihan(awalBuka);
  const buka = pilihan ?? false;
  return (
    <div className="rounded-[24px] bg-white p-4 ring-1 ring-slate-200">
      <button
        type="button"
        onClick={() => setPilihan(!buka)}
        aria-expanded={buka}
        aria-controls={id}
        className="flex w-full items-start gap-3 text-left"
      >
        <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white', warna)}>
          <Icon size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="fs-15 font-bold text-slate-900">{judul}</span>
            {lencana}
          </span>
          <span className="mt-0.5 block fs-13 leading-snug text-slate-500">
            {buka ? penjelasan : (ringkas ?? penjelasan)}
          </span>
        </span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
          <ChevronDown size={18} className={cn('transition-transform', buka && 'rotate-180')} />
        </span>
      </button>
      <div id={id} hidden={!buka} className="mt-4 space-y-4">
        {children}
      </div>
    </div>
  );
}
