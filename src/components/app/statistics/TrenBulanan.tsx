'use client';

import { cn } from '@/lib/utils';
import { lightTap } from '@/lib/haptics';
import { useTeks } from '@/lib/bahasa/teks';

export interface TitikBulan {
  bulan: Date;
  jumlah: number;
}

const formatIDR = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

export function TrenBulanan({
  data,
  terpilih,
  onPilih,
}: {
  data: TitikBulan[];
  terpilih: Date;
  onPilih: (bulan: Date) => void;
}) {
  const { tgl, ringkas } = useTeks();
  const puncak = Math.max(...data.map((d) => d.jumlah), 1);
  return (
    <ul className="grid grid-cols-6 gap-1">
      {data.map(({ bulan, jumlah }) => {
        const aktif = bulan.getTime() === terpilih.getTime();
        return (
          <li key={bulan.getTime()}>
            <button
              type="button"
              onClick={() => {
                lightTap();
                onPilih(bulan);
              }}
              aria-pressed={aktif}
              aria-label={`${tgl(bulan, { month: 'long', year: 'numeric' })}: ${formatIDR(jumlah)}`}
              className="flex w-full flex-col items-center"
            >
              <span
                className={cn(
                  'h-4 whitespace-nowrap fs-10 font-bold tabular-nums',
                  aktif ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400',
                )}
              >
                {jumlah > 0 ? ringkas(jumlah).replace(/^Rp\s*/, '') : '–'}
              </span>
              <span className="mt-1.5 flex h-24 w-full items-end justify-center border-b border-slate-200 dark:border-slate-700">
                <span
                  className={cn(
                    'w-6 rounded-t transition-[height] duration-500',
                    aktif ? 'bg-indigo-600 dark:bg-indigo-400' : 'bg-indigo-200 dark:bg-indigo-400/35',
                  )}
                  style={{ height: `${jumlah > 0 ? Math.max(3, (jumlah / puncak) * 100) : 0}%` }}
                />
              </span>
              <span
                className={cn(
                  'mt-1.5 fs-11',
                  aktif ? 'font-black text-slate-900 dark:text-white' : 'font-semibold text-slate-500 dark:text-slate-400',
                )}
              >
                {tgl(bulan, { month: 'short' })}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
