'use client';

import { cn, toLocalDateString } from '@/lib/utils';
import { lightTap } from '@/lib/haptics';
import type { DebtDue } from '@/lib/debtDue';
import { useTeks } from '@/lib/bahasa/teks';

// Pilihan jatuh tempo hutang/piutang (opsional): tanpa, sekali (tanggal), atau
// tiap bulan (tanggal 1–31, untuk cicilan). Dipakai form tambah & detail.
const MODES = [
  ['none', 'Tanpa'],
  ['once', 'Sekali'],
  ['monthly', 'Tiap bulan'],
] as const;

const inputClass =
  'w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3.5 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500';

export function DueDateField({ value, onChange }: { value: DebtDue | null; onChange: (v: DebtDue | null) => void }) {
  const { tr } = useTeks();
  const mode = !value ? 'none' : 'date' in value ? 'once' : 'monthly';
  const today = toLocalDateString();
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="text-xs font-black text-slate-500 dark:text-slate-400">{tr('Jatuh tempo')}</span>
        <div className="flex gap-1 rounded-full bg-slate-100 dark:bg-slate-800 p-1">
          {MODES.map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                lightTap();
                if (m === 'none') onChange(null);
                else if (m === 'once') onChange({ date: value && 'date' in value ? value.date : today });
                else onChange({ day: value && 'day' in value ? value.day : Number(today.slice(8, 10)) });
              }}
              className={cn(
                'rounded-full px-3 py-1.5 fs-11 font-black transition-colors',
                mode === m ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-400',
              )}
            >
              {tr(label)}
            </button>
          ))}
        </div>
      </div>
      {value && 'date' in value && (
        <input
          type="date"
          value={value.date}
          min={today}
          onChange={(e) => e.target.value && onChange({ date: e.target.value })}
          className={inputClass}
          aria-label={tr('Tanggal jatuh tempo')}
        />
      )}
      {value && 'day' in value && (
        <select
          value={value.day}
          onChange={(e) => onChange({ day: Number(e.target.value) })}
          className={inputClass}
          aria-label={tr('Tanggal jatuh tempo tiap bulan')}
        >
          {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {tr('Tiap tanggal {d}', { d })}
            </option>
          ))}
        </select>
      )}
      {value && <p className="fs-11 text-slate-400 px-1">{tr('Kamu diingatkan 3 hari & 1 hari sebelumnya.')}</p>}
    </div>
  );
}
