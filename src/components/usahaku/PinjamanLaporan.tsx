'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { subscribeToCollectionChanges } from '@/lib/cf-firestore';
import type { Shop } from '@/lib/services/shopService';
import { shopLoanService, type LoanReport } from '@/lib/services/shopLoanService';
import { rekapLaporan } from '@/lib/usaha/pinjaman';
import { cn, formatIDR } from '@/lib/utils';
import { PeriodPicker, usePeriodLabel } from './BerandaUsaha';
import { BatangLancar, ChipStatus, DeretAngka, panelCls } from './PinjamanUi';
import { useTeks } from '@/lib/bahasa/teks';

// Laporan usaha Pinjaman per periode + Excel (Ringkasan · Peminjam · Angsuran). Tahap 2 rancangan pinjaman.
export function PinjamanLaporan({ shop }: { shop: Shop }) {
  const { b, tr, trBebas } = useTeks();
  const periodLabel = usePeriodLabel();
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
    return <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 fs-13 font-semibold text-rose-600 dark:bg-rose-500/10">{trBebas(error)}</p>;
  if (!data || !k) return <div className="h-72 animate-pulse rounded-[28px] bg-slate-200/70 dark:bg-slate-800" />;
  const label = periodLabel(range ?? data.range);
  const akhir = data.range.to === data.today ? tr('hari ini') : tr('per {t}', { t: data.range.to });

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
          {xls === 'busy' ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} {tr('Unduh Excel')}
        </button>
      </div>
      {xls === 'err' && <p className="fs-12 font-semibold text-rose-600">{tr('Excel gagal dibuat. Coba lagi.')}</p>}
      {data.truncated && <p className="fs-12 text-amber-700">{tr('Data periode ini sangat banyak — sebagian tidak ikut. Persempit periodenya.')}</p>}

      <DeretAngka
        items={[
          {
            label: tr('Pendapatan {a}', { a: label }),
            nilai: formatIDR(k.pendapatan),
            ket: `${tr('admin {a}', { a: formatIDR(k.admin) })} · ${tr('jasa {a}', { a: formatIDR(k.jasa) })}${k.denda > 0 ? ` · ${tr('denda {a}', { a: formatIDR(k.denda) })}` : ''}`,
            tone: 'text-emerald-700 dark:text-emerald-300',
          },
          { label: tr('Angsuran masuk'), nilai: formatIDR(k.masuk.total), ket: tr('{n} kali bayar', { n: k.masuk.n }) },
          { label: tr('Pinjaman keluar'), nilai: formatIDR(k.cair.pokok), ket: `${tr('{n} pinjaman', { n: k.cair.n })} · ${tr('diserahkan {a}', { a: formatIDR(k.cair.diserahkan) })}` },
          { label: tr('Uang beredar {a}', { a: akhir }), nilai: formatIDR(k.beredar), ket: tr('modal di luar {a}', { a: formatIDR(k.modal) }) },
        ]}
      />

      <section className={cn(panelCls, 'p-4 md:p-5')}>
        <h2 className="mb-3 fs-15 font-extrabold text-slate-900 dark:text-white">{tr('Kelancaran {a}', { a: akhir })}</h2>
        <BatangLancar
          items={[
            { key: 'lancar', label: tr('Lancar'), n: k.aktif - k.telat.reduce((a, t) => a + t.n, 0) },
            ...k.telat.map((t) => ({ key: t.g, label: tr('Telat {a}', { a: trBebas(t.g) }), n: t.n, ket: t.n ? formatIDR(t.tagihan) : undefined })),
          ]}
        />
        {k.lunasDiPeriode > 0 && <p className="mt-2 fs-12 text-slate-500 dark:text-slate-400">{tr('{n} pinjaman lunas di periode ini.', { n: k.lunasDiPeriode })}</p>}
      </section>

      <section className={cn(panelCls, 'p-4 md:p-5')}>
        <p className="fs-15 font-extrabold text-slate-900 dark:text-white">{tr('Per peminjam')}</p>
        {k.rows.length === 0 ? (
          <p className="mt-2 fs-13 text-slate-500">{tr('Tidak ada pinjaman di periode ini.')}</p>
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
                    {formatIDR(x.l.principal)} · {x.l.count}× {formatIDR(x.l.installment)} {trBebas(x.l.frequency)} · {tr('cair {t}', { t: x.l.disbursedOn })}
                  </p>
                </div>
                <dl className="mt-2 grid grid-cols-3 gap-2 md:contents">
                  {(
                    [
                      [b === 'id' ? 'Masuk' : tr('Sudah masuk'), formatIDR(x.masuk), 'text-slate-900 dark:text-white'],
                      [tr('Untung'), formatIDR(x.jasa + x.admin), 'text-emerald-700 dark:text-emerald-300'],
                      [tr('Sisa'), formatIDR(x.sisa), 'text-slate-900 dark:text-white'],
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
          {tr('Pendapatan = admin (saat uang diserahkan) + jasa (diakui sedikit-sedikit tiap angsuran masuk). Uang yang diserahkan bukan biaya, angsuran bukan omzet.')}
        </p>
      </section>
    </div>
  );
}
