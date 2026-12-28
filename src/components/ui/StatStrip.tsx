import type { ReactNode } from 'react';
import { ArrowDownLeft, ArrowUpRight, Scale, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

// Strip angka ringkas yang sama di halaman keuangan (Transaksi, Laporan): Keluar / Masuk / Selisih.
// Tiap kolom punya ikon berwarna kecil supaya cepat dibaca; angka tabular & terpotong rapi di HP.
export type StatTone = 'out' | 'in' | 'net' | 'neg';
const TONE: Record<StatTone, { tile: string; text: string; icon: LucideIcon }> = {
  out: { tile: 'bg-rose-50 text-rose-600', text: 'text-slate-900', icon: ArrowUpRight },
  in: { tile: 'bg-emerald-50 text-emerald-600', text: 'text-emerald-600', icon: ArrowDownLeft },
  net: { tile: 'bg-indigo-50 text-indigo-600', text: 'text-slate-900', icon: Scale },
  neg: { tile: 'bg-rose-50 text-rose-600', text: 'text-rose-600', icon: Scale },
};

export function StatStrip({ items, className }: { items: { label: string; value: ReactNode; tone: StatTone; title?: string }[]; className?: string }) {
  return (
    <div className={cn('grid grid-cols-3 gap-2 md:gap-3', className)}>
      {items.map((x) => {
        const t = TONE[x.tone];
        const Icon = t.icon;
        return (
          <div key={x.label} className="min-w-0 rounded-[20px] bg-white p-3 ring-1 ring-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:p-4">
            <p className="flex items-center gap-1.5 fs-11 font-semibold uppercase tracking-wide text-slate-400 md:fs-12">
              <span className={cn('hidden h-6 w-6 shrink-0 items-center justify-center rounded-lg sm:flex', t.tile)}>
                <Icon size={13} />
              </span>
              <span className="truncate">{x.label}</span>
            </p>
            <p className={cn('mt-1 truncate fs-15 font-extrabold tabular-nums tracking-tight md:fsh-20', t.text)} title={x.title}>
              {x.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}
