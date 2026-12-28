'use client';

import { useState, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import { liburStore, parseYmd, rentangLibur, semuaLibur, sumberTahun, tahunTersedia, ymd } from '@/lib/hariLibur';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';
import { LembarLibur } from './LembarLibur';

const HARI: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };

export function KalenderLibur({ variant, onClose }: { variant: 'web' | 'app'; onClose: () => void }) {
  const { tr, tgl, libur } = useTeks();
  const fmt = (d: Date, o = HARI) => tgl(d, o);
  useSyncExternalStore(liburStore.subscribe, liburStore.versi, () => 0);
  const years = tahunTersedia();
  const [year, setYear] = useState(() =>
    years.includes(new Date().getFullYear()) ? new Date().getFullYear() : years[0],
  );
  const list = semuaLibur().filter((h) => h.date.startsWith(String(year)));
  const panjang = rentangLibur(new Date(year, 0, 1), new Date(year + 1, 0, 1)).filter((r) => r.hari >= 3);
  const today = ymd(new Date());
  const months = [...new Set(list.map((h) => h.date.slice(0, 7)))];
  return (
    <LembarLibur variant={variant} label={tr('Tanggal merah')} onClose={onClose}>
      <div className="flex items-center gap-2 px-5 pb-2 pt-4">
        <p className="min-w-0 flex-1 fsh-20 font-black">{tr('Tanggal merah')}</p>
        <div className="flex rounded-full bg-slate-200/70 p-0.5 dark:bg-slate-800">
          {years.map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => setYear(y)}
              className={cn(
                'h-8 rounded-full px-3 fs-12.5 font-bold',
                year === y ? 'bg-white shadow-sm dark:bg-slate-950' : 'text-slate-500',
              )}
            >
              {y}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label={tr('Tutup')}
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-slate-200/70"
        >
          <X size={18} />
        </button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-6 pt-1">
        <p className="fs-12.5 text-slate-500">
          {tr('{a} libur nasional · {b} cuti bersama · {c} libur panjang. Sesuai SKB 3 Menteri {y}', {
            a: list.filter((h) => h.jenis === 'libur').length,
            b: list.filter((h) => h.jenis === 'cuti').length,
            c: panjang.length,
            y: year,
          })}
          {sumberTahun(year) === 'api' ? tr(' (data API Indonesia).') : '.'}
        </p>
        {panjang.length ? (
          <section className="rounded-2xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <p className="mb-1.5 fs-12.5 font-black">{tr('🎉 Libur panjang')}</p>
            {panjang.map((r) => (
              <p key={ymd(r.mulai)} className="flex justify-between gap-2 py-0.5 fs-12.5">
                <span className="min-w-0 truncate text-slate-600 dark:text-slate-300">
                  {[...new Set(r.libur.map((l) => libur(l.nama)))].join(' + ')}
                </span>
                <span className="shrink-0 font-bold">
                  {fmt(r.mulai, { day: 'numeric', month: 'short' })}–
                  {fmt(r.selesai, { day: 'numeric', month: 'short' })} · {tr('{n} hari', { n: r.hari })}
                </span>
              </p>
            ))}
          </section>
        ) : null}
        {months.map((m) => (
          <section key={m}>
            <p className="mb-1.5 fs-12 font-black uppercase tracking-wider text-slate-400">
              {fmt(parseYmd(`${m}-01`), { month: 'long', year: 'numeric' })}
            </p>
            <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
              {list
                .filter((h) => h.date.startsWith(m))
                .map((h) => (
                  <div
                    key={h.date + h.jenis}
                    className={cn(
                      'flex items-center gap-3 border-b border-slate-100 px-3 py-2.5 last:border-0 dark:border-slate-800',
                      h.date < today && 'opacity-50',
                    )}
                  >
                    <span className="w-20 shrink-0 fs-12.5 font-bold">{fmt(parseYmd(h.date))}</span>
                    <span className="min-w-0 flex-1 fs-13">{libur(h.nama)}</span>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2 py-0.5 fs-11 font-bold',
                        h.jenis === 'libur' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700',
                      )}
                    >
                      {h.jenis === 'libur' ? tr('Libur') : tr('Cuti bersama')}
                    </span>
                  </div>
                ))}
            </div>
          </section>
        ))}
      </div>
    </LembarLibur>
  );
}
