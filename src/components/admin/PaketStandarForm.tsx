'use client';

import { useState } from 'react';
import { PAID_TIERS, STANDARD_PRICING, TIER_LABEL, buildStandardPackages, type StandardPricing } from '@/lib/paket';
import type { ProPackage } from '@/lib/services/adminService';

const field =
  'w-full px-3 py-2.5 bg-white border border-slate-100 rounded-lg text-sm font-bold focus:ring-2 focus:ring-indigo-100 outline-none';
const label = 'fs-10 font-black text-slate-400 uppercase tracking-widest';

/** Isi harga bulanan & diskon → bikin 12 paket (3 paket × 1/3/6/12 bulan). Baru tersimpan
 *  setelah admin menekan tombol simpan pengaturan. */
export function PaketStandarForm({ onApply, count }: { onApply: (p: ProPackage[]) => void; count: number }) {
  const [v, setV] = useState<StandardPricing>(STANDARD_PRICING);
  const valid =
    PAID_TIERS.every((t) => v.monthly[t] >= 1000) &&
    ([3, 6, 12] as const).every((m) => v.discount[m] >= 0 && v.discount[m] <= 90);
  return (
    <div className="space-y-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-5">
      <p className="text-sm font-black text-slate-900">Buat daftar paket otomatis</p>
      <div className="grid grid-cols-3 gap-3">
        {PAID_TIERS.map((t) => (
          <label key={t} className="space-y-1.5">
            <span className={label}>{TIER_LABEL[t]} / bulan</span>
            <input
              type="number"
              value={v.monthly[t]}
              onChange={(e) => setV({ ...v, monthly: { ...v.monthly, [t]: Number(e.target.value) } })}
              className={field}
            />
          </label>
        ))}
        {([3, 6, 12] as const).map((m) => (
          <label key={m} className="space-y-1.5">
            <span className={label}>Diskon {m} bulan (%)</span>
            <input
              type="number"
              value={v.discount[m]}
              onChange={(e) => setV({ ...v, discount: { ...v.discount, [m]: Number(e.target.value) } })}
              className={field}
            />
          </label>
        ))}
      </div>
      <button
        type="button"
        disabled={!valid}
        onClick={() => {
          if (
            count > 0 &&
            !confirm(
              `Ganti ${count} paket di daftar dengan 12 paket baru? Belum tersimpan sebelum kamu menekan simpan.`,
            )
          )
            return;
          onApply(buildStandardPackages(v));
        }}
        className="rounded-xl bg-indigo-600 px-4 py-2.5 fs-12 font-black text-white hover:bg-indigo-700 disabled:opacity-50"
      >
        Isi daftar paket
      </button>
      <p className="fs-11 font-medium text-slate-500">
        Harga berdiskon dibulatkan ke bawah ke kelipatan Rp500. Cek daftarnya di bawah, lalu simpan pengaturan supaya
        tampil ke member. Harga tukar LSQ ikut harga 1 bulan.
      </p>
    </div>
  );
}
