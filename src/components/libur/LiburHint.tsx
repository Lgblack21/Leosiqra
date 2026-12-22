'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { hariKerjaSebelum, isHariKerja, liburPada, liburStore } from '@/lib/hariLibur';
import { muatHariLibur } from '@/lib/hariLiburApi';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Peringatan kecil di transaksi rutin: jatuh tempo di tanggal merah / akhir pekan → bank bisa tutup,
// sarankan hari kerja sebelumnya.
export function LiburHint({ date, className }: { date: Date; className?: string }) {
  const { tr, tgl, libur: namaLibur } = useTeks();
  useSyncExternalStore(liburStore.subscribe, liburStore.versi, () => 0);
  useEffect(() => {
    void muatHariLibur();
  }, []);
  if (isHariKerja(date)) return null;
  const libur = liburPada(date);
  const alasan = libur.length ? namaLibur(libur[0].nama) : '';
  return (
    <p
      className={cn(
        'rounded-xl bg-amber-50 px-2.5 py-1.5 fs-11.5 font-semibold leading-snug text-amber-800 dark:bg-amber-500/10 dark:text-amber-200',
        className,
      )}
    >
      📅{' '}
      {tr(
        alasan
          ? 'Jatuh di {x} ({a}). Transfer/bayar paling aman {t}.'
          : 'Jatuh di {x}. Transfer/bayar paling aman {t}.',
        {
          x: tr(libur.length ? 'tanggal merah' : 'akhir pekan'),
          a: alasan,
          t: tgl(hariKerjaSebelum(date), { weekday: 'short', day: 'numeric', month: 'short' }),
        },
      )}
    </p>
  );
}
