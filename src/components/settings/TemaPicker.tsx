'use client';

import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TEMAS, useTema, type Tema } from '@/lib/tema';
import { lightTap } from '@/lib/haptics';
import { useTeks } from '@/lib/bahasa/teks';

// Pemilih Tema warna — dipakai panel Pengaturan web (Tampilan & menu utama) dan
// Profil di aplikasi HP. Tiap kartu memakai data-tema-pratinjau, jadi warna &
// motif di dalamnya adalah warna tema itu sendiri (bukan tema yang sedang aktif).

/** Mini tampilan aplikasi dengan warna & motif satu tema. Selalu terang. */
export function TemaPreview({ t, className, active }: { t: Tema; className?: string; active?: boolean }) {
  return (
    <span
      data-tema-pratinjau={t.id}
      className={cn('relative block overflow-hidden rounded-[16px] ring-1 ring-black/5', className)}
      style={{ backgroundColor: 'var(--tema-bg)' }}
    >
      <span aria-hidden className="tema-pola-overlay absolute inset-0" />
      <span className="absolute inset-x-2 top-2 flex h-[30%] items-center gap-1.5 rounded-[10px] bg-gradient-to-r from-indigo-600 to-violet-600 px-2">
        <span className="h-3 w-3 rounded-full bg-[#fff]/80" />
        <span className="h-1.5 w-8 rounded-full bg-[#fff]/60" />
      </span>
      <span className="absolute left-2 top-[44%] flex h-[30%] w-[58%] flex-col justify-center gap-1 rounded-[10px] bg-[#fff] px-2 shadow-sm">
        <span className="h-1.5 w-[70%] rounded-full bg-indigo-600/25" />
        <span className="h-1.5 w-[45%] rounded-full bg-indigo-600/60" />
      </span>
      <span className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-[13px] shadow-md">
        {t.emoji}
      </span>
      {active && (
        <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#fff] text-indigo-600 shadow">
          <Check size={12} strokeWidth={3} />
        </span>
      )}
    </span>
  );
}

/** Kisi kartu tema (halaman Tampilan). */
export function TemaGrid({ onPick }: { onPick?: () => void }) {
  const { trBebas } = useTeks();
  const { tema, setTema } = useTema();
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
      {TEMAS.map((t) => {
        const on = tema === t.id;
        return (
          <button
            key={t.id}
            type="button"
            aria-pressed={on}
            onClick={() => {
              lightTap();
              setTema(t.id);
              onPick?.();
            }}
            className={cn(
              'rounded-[20px] p-1.5 text-left ring-1 transition active:scale-[0.98]',
              on
                ? 'bg-indigo-50 ring-2 ring-indigo-500 dark:bg-indigo-500/10'
                : 'ring-slate-200 hover:ring-slate-300 dark:ring-slate-700',
            )}
          >
            <TemaPreview t={t} active={on} className="h-24" />
            <span className="mt-1.5 block px-1 fs-13 font-bold text-slate-900 dark:text-white">{trBebas(t.nama)}</span>
            <span className="block px-1 pb-0.5 fs-11 leading-snug text-slate-500 dark:text-slate-400">
              {trBebas(t.desc)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Deret bulatan tema yang bisa digeser (menu utama Pengaturan, Profil HP). */
export function TemaStrip({ className }: { className?: string }) {
  const { tr, trBebas } = useTeks();
  const { tema, setTema } = useTema();
  return (
    <div className={cn('no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 py-1', className)}>
      {TEMAS.map((t) => {
        const on = tema === t.id;
        return (
          <button
            key={t.id}
            type="button"
            aria-pressed={on}
            aria-label={tr('Tema {x}', { x: trBebas(t.nama) })}
            onClick={() => {
              lightTap();
              setTema(t.id);
            }}
            className="flex w-[68px] shrink-0 flex-col items-center gap-1.5"
          >
            <span
              data-tema-pratinjau={t.id}
              className={cn(
                'relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-[18px] text-xl transition',
                on
                  ? 'ring-[3px] ring-indigo-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900'
                  : 'ring-1 ring-black/5',
              )}
              style={{ backgroundColor: 'var(--tema-bg)' }}
            >
              <span aria-hidden className="tema-pola-overlay absolute inset-0" />
              <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-r from-indigo-500 to-violet-500" />
              <span className="relative drop-shadow">{t.emoji}</span>
            </span>
            <span
              className={cn(
                'w-full truncate text-center fs-11 font-semibold',
                on ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400',
              )}
            >
              {trBebas(t.nama)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
