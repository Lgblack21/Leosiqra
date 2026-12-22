'use client';

import { Check } from 'lucide-react';
import { DAFTAR_BAHASA, setBahasa, useBahasa } from '@/lib/bahasaDepan';
import { lightTap } from '@/lib/haptics';
import { cn } from '@/lib/utils';

/** Pilihan bahasa aplikasi. Nama tiap bahasa ditulis dalam bahasanya sendiri. */
export function PilihBahasa({ onPilih }: { onPilih?: () => void }) {
  const b = useBahasa();
  return (
    <div className="space-y-2">
      {DAFTAR_BAHASA.map(({ kode, nama }) => (
        <button
          key={kode}
          type="button"
          lang={kode === 'zh' ? 'zh-Hans' : kode}
          aria-pressed={b === kode}
          onClick={() => {
            lightTap();
            setBahasa(kode);
            onPilih?.();
          }}
          className={cn(
            'flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-bold transition-colors',
            b === kode
              ? 'border-indigo-600 bg-indigo-600 text-white'
              : 'border-slate-100 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
          )}
        >
          {nama}
          {b === kode && <Check size={16} strokeWidth={3} />}
        </button>
      ))}
    </div>
  );
}
