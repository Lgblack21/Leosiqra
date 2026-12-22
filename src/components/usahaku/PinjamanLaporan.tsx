'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import type { Shop } from '@/lib/services/shopService';
import { shopLoanService, type LoanReport } from '@/lib/services/shopLoanService';
import { rekapLaporan } from '@/lib/usaha/pinjaman';
import { cn, formatIDR } from '@/lib/utils';
import { PeriodPicker, periodLabel } from './BerandaUsaha';
import { BatangLancar, ChipStatus, DeretAngka, panelCls } from './PinjamanUi';

// Laporan usaha Pinjaman per periode + Excel (Ringkasan · Peminjam · Angsuran). Tahap 2 rancangan pinjaman.
export function PinjamanLaporan({ shop }: { shop: Shop }) {
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const [data, setData] = useState<LoanReport | null>(null);
  const [error, setError] = useState('');
  const [xls, setXls] = useState<'idle' | 'busy' | 'err'>('idle');
  const load = useCallback(async () => {
    try {
      setData(await shopLoanService.laporan(shop.id, range));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat laporan.');
    }
  }, [shop.id, range]);
  useEffect(() => {
    void load();
    return subscribeToCollectionChanges('shop_book', load);
  }, [load]);
  const k = useMemo(() => (data ? rekapLaporan(data) : null), [data]);

  const download = async () => {
    if (!data || !k) return;
    setXls('busy');
    try {
      const { buildPinjamanXlsx } = await import('@/lib/pinjamanXlsx');
      const blob = await buildPinjamanXlsx(shop.name, data, k);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Laporan-Pinjaman-${shop.name.replace(/[^\w-]+/g, '-')}-${data.range.from}_${data.range.to}.xlsx`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      setXls('idle');
    } catch {
      setXls('err');
    }
  };

  if (error && !data)
    return <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10">{error}</p>;
  if (!data || !k) return <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />;
  const label = periodLabel(range ?? data.range);
  const akhir = data.range.to === data.today ? 'hari ini' : `per ${data.range.to}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <PeriodPicker range={data.range} onRange={setRange} />
        </div>
        <button
          type="button"
          onClick={download}
          disabled={xls === 'busy'}
          className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 fs-13 font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
        >
          {xls === 'busy' ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Unduh Excel
        </button>
      </div>
      {xls === 'err' && <p className="fs-12 font-semibold text-rose-600">Excel gagal dibuat. Coba lagi.</p>}
      {data.truncated && <p className="fs-12 text-amber-700">Data periode ini sangat banyak — sebagian tidak ikut. Persempit periodenya.</p>}

      <DeretAngka
        items={[
          {
            label: `Pendapatan ${label}`,
            nilai: formatIDR(k.pendapatan),
            ket: `admin ${formatIDR(k.admin)} · jasa ${formatIDR(k.jasa)}${k.denda > 0 ? ` · denda ${formatIDR(k.denda)}` : ''}`,
            tone: 'text-emerald-700 dark:text-emerald-300',
          },
          { label: 'Angsuran masuk', nilai: formatIDR(k.masuk.total), ket: `${k.masuk.n} kali bayar` },
          { label: 'Pinjaman keluar', nilai: formatIDR(k.cair.pokok), ket: `${k.cair.n} pinjaman · diserahkan ${formatIDR(k.cair.diserahkan)}` },
          { label: `Uang beredar ${akhir}`, nilai: formatIDR(k.beredar), ket: `modal di luar ${formatIDR(k.modal)}` },
        ]}
      />

      <section className={cn(panelCls, 'p-4 md:p-5')}>
        <h2 className="mb-3 fs-15 font-extrabold text-slate-900 dark:text-white">Kelancaran {akhir}</h2>
        <BatangLancar
          items={[
            { key: 'lancar', label: 'Lancar', n: k.aktif - k.telat.reduce((a, t) => a + t.n, 0) },
            ...k.telat.map((t) => ({ key: t.g, label: `Telat ${t.g}`, n: t.n, ket: t.n ? formatIDR(t.tagihan) : undefined })),
          ]}
        />
        {k.lunasDiPeriode > 0 && <p className="mt-2 fs-12 text-slate-500 dark:text-slate-400">{k.lunasDiPeriode} pinjaman lunas di periode ini.</p>}
      </section>

      <section className={cn(panelCls, 'p-4 md:p-5')}>
        <p className="fs-15 font-extrabold text-slate-900 dark:text-white">Per peminjam</p>
        {k.rows.length === 0 ? (
          <p className="mt-2 fs-13 text-slate-500">Tidak ada pinjaman di periode ini.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {k.rows.map((x) => (
              <li key={x.l.id} className="gap-x-6 py-3 md:grid md:grid-cols-[minmax(0,1fr)_120px_120px_170px] md:items-center">
                <div className="min-w-0">
                  <p className="flex items-center gap-2">
                    <span className="truncate fs-14 font-bold text-slate-900 dark:text-white">{x.l.borrowerName}</span>
                    <ChipStatus lunas={x.sisa === 0} telat={x.st.telat} />
                  </p>
                  <p className="fs-12 text-slate-500 dark:text-slate-400">
                    {formatIDR(x.l.principal)} · {x.l.count}× {formatIDR(x.l.installment)} {x.l.frequency} · cair {x.l.disbursedOn}
                  </p>
                </div>
                <dl className="mt-2 grid grid-cols-3 gap-2 md:contents">
                  {(
                    [
                      ['Masuk', formatIDR(x.masuk), 'text-slate-900 dark:text-white'],
                      ['Untung', formatIDR(x.jasa + x.admin), 'text-emerald-700 dark:text-emerald-300'],
                      ['Sisa', formatIDR(x.sisa), 'text-slate-900 dark:text-white'],
                    ] as const
                  ).map(([t, v, tone]) => (
                    <div key={t} className="min-w-0 md:text-right">
                      <dt className="fs-11 text-slate-500 dark:text-slate-400">{t}</dt>
                      <dd className={cn('fs-13 font-extrabold tabular-nums', tone)}>{v}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 fs-11 text-slate-500 dark:text-slate-400">
          Pendapatan = admin (saat uang diserahkan) + jasa (diakui sedikit-sedikit tiap angsuran masuk). Uang yang diserahkan
          bukan biaya, angsuran bukan omzet.
        </p>
      </section>
    </div>
  );
}
