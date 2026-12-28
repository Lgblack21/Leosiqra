'use client';

import { useTeks } from '@/lib/bahasa/teks';
import { useDiToko } from '@/lib/useDiToko';
import { cn } from '@/lib/utils';

const APK_TANPA_NOTIF = 'https://github.com/Lgblack21/Leosiqra/releases/download/app-v1.1.0/leosiqra-android-1.1.0.apk';

export function BantuanBlokir({ className, onWhite = false }: { className?: string; onWhite?: boolean }) {
  const { tr } = useTeks();
  if (useDiToko()) return null;
  return (
    <details
      className={cn(
        'rounded-2xl bg-slate-50 px-4 py-3 text-left fs-13 leading-relaxed text-slate-600',
        !onWhite && 'dark:bg-slate-800/60 dark:text-slate-300',
        className,
      )}
    >
      <summary className={cn('cursor-pointer font-semibold text-slate-800', !onWhite && 'dark:text-slate-100')}>
        {tr('Pemasangan diblokir Play Protect?')}
      </summary>
      <p className="mt-2">
        {tr(
          'Google bisa memblokir APK dari luar Play Store yang meminta akses notifikasi. Leosiqra memakainya untuk fitur baca notifikasi bank, yang mati sampai kamu menyalakannya sendiri.',
        )}
      </p>
      <p className="mt-2">
        {tr('Kalau terblokir, pakai versi 1.1.0 yang tidak meminta izin itu. Akun dan datanya sama, hanya tanpa fitur baca notifikasi.')}
      </p>
      <a
        href={APK_TANPA_NOTIF}
        className={cn('mt-2 inline-block font-bold text-indigo-600 hover:underline', !onWhite && 'dark:text-indigo-300')}
      >
        {tr('Unduh versi tanpa baca notifikasi')}
      </a>
    </details>
  );
}
