'use client';

import { useEffect, useState } from 'react';
import { exchangeRateService, ExchangeRates } from '@/lib/services/exchangeRateService';
import { useTeks } from '@/lib/bahasa/teks';

// Kurs tengah beberapa mata uang ke rupiah (sumber yang sama dengan konversi saldo).
// Bukan kurs jual/beli bank — ditulis jelas supaya tidak disangka harga transaksi.
const LIST = [
  { code: 'USD', flag: '🇺🇸', unit: 1 },
  { code: 'SGD', flag: '🇸🇬', unit: 1 },
  { code: 'EUR', flag: '🇪🇺', unit: 1 },
  { code: 'JPY', flag: '🇯🇵', unit: 100 },
  { code: 'CNY', flag: '🇨🇳', unit: 1 },
];

const fmt = (n: number) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(n);

export function KursCard() {
  const { tr } = useTeks();
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  useEffect(() => {
    exchangeRateService
      .getLatestRates()
      .then(setRates)
      .catch(() => setRates({}));
  }, []);

  const rows = rates
    ? LIST.filter((c) => rates[c.code] && rates.IDR).map((c) => ({
        ...c,
        idr: exchangeRateService.convert(c.unit, c.code, 'IDR', rates),
      }))
    : [];
  if (rates && rows.length === 0) return null;

  return (
    <section>
      <h2 className="mb-3 px-1 text-sm font-black text-slate-900 dark:text-white">{tr('Kurs mata uang')}</h2>
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 px-4 py-3">
        <div className="flex justify-between border-b border-slate-100 pb-2 fs-11 font-black uppercase tracking-wider text-slate-400 dark:border-slate-800">
          <span>{tr('Mata uang')}</span>
          <span>{tr('Dalam rupiah')}</span>
        </div>
        {rates === null ? (
          <div className="space-y-2 py-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="app-kerangka h-6 rounded-lg" />
            ))}
          </div>
        ) : (
          <ul className="divide-y divide-slate-50 dark:divide-slate-800/70">
            {rows.map((r) => (
              <li key={r.code} className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2.5">
                  <span aria-hidden className="fs-18">
                    {r.flag}
                  </span>
                  <span className="text-sm font-black text-slate-800 dark:text-white">
                    {r.unit > 1 ? `${r.unit} ` : ''}
                    {r.code}
                  </span>
                </span>
                <span className="text-sm font-bold tabular-nums text-slate-700 dark:text-slate-200">
                  Rp{fmt(r.idr)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="pt-1 fs-11 font-medium text-slate-400">
          {tr('Kurs tengah, hanya perkiraan. Kurs bank bisa berbeda.')}
        </p>
      </div>
    </section>
  );
}
