'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { LeoMascot } from '@/components/mascot/LeoMascot';
import {
  AS_OF,
  BI_RATE,
  LPS,
  SBN_KIND_INFO,
  SBN_RETAIL,
  SBN_SOURCES,
  TAX_DEPOSITO,
  TAX_SBN,
  isStale,
  monthlyNet,
} from '@/lib/sbnData';
import { cn, formatIDR } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Semua angka dari lib/sbnData.ts (resmi, diperbarui manual, bertanggal AS_OF).

const pct = (n: number) => `${n.toLocaleString('id-ID', { maximumFractionDigits: 2 })}%`;
const AMOUNTS = [1_000_000, 5_000_000, 10_000_000, 50_000_000, 100_000_000];
type Filter = 'semua' | 'tetap' | 'mengambang' | 'syariah' | 'dijual';

export function TabSbn() {
  const reduce = useReducedMotion();
  const { b, tr, trBebas, tgl, ringkas } = useTeks();
  const fmtDate = (ymd: string) =>
    tgl(new Date(`${ymd}T00:00:00`), { day: 'numeric', month: 'short', year: 'numeric' });
  const amountLabel = (n: number) => (b === 'id' ? `Rp ${n / 1_000_000} jt` : ringkas(n));
  const [amount, setAmount] = useState(10_000_000);
  const [filter, setFilter] = useState<Filter>('semua');
  const [sort, setSort] = useState<'kupon' | 'tenor'>('kupon');
  const top = SBN_RETAIL[0];
  const stale = isStale();

  const ladder = [
    {
      label: tr('Deposito LPS'),
      sub: tr('dijamin, paling tinggi'),
      rate: LPS.bankUmum,
      cls: 'from-slate-200 to-slate-300 text-slate-700',
    },
    {
      label: 'BI-Rate',
      sub: tr('diputuskan {t}', { t: fmtDate(BI_RATE.decided) }),
      rate: BI_RATE.rate,
      cls: 'from-violet-200 to-violet-300 text-violet-900',
    },
    {
      label: tr('SBN ritel'),
      sub: top ? tr('tertinggi: {a}', { a: top.code }) : '',
      rate: top?.coupon ?? 0,
      cls: 'from-teal-500 to-emerald-600 text-white',
    },
  ];
  const maxRate = Math.max(...ladder.map((l) => l.rate));

  const compare = [
    ...SBN_RETAIL.slice(0, 5).map((s) => ({
      key: s.code,
      label: s.code,
      sub: pct(s.coupon),
      value: monthlyNet(amount, s.coupon, TAX_SBN),
      color: SBN_KIND_INFO[s.kind].color,
    })),
    {
      key: 'dep',
      label: tr('Deposito'),
      sub: tr('bunga LPS {a}', { a: pct(LPS.bankUmum) }),
      value: monthlyNet(amount, LPS.bankUmum, TAX_DEPOSITO),
      color: '#94a3b8',
    },
  ];
  const maxMonthly = Math.max(...compare.map((c) => c.value), 1);

  const list = SBN_RETAIL.filter((s) =>
    filter === 'tetap'
      ? !s.floating
      : filter === 'mengambang'
        ? s.floating
        : filter === 'syariah'
          ? SBN_KIND_INFO[s.kind].syariah
          : filter === 'dijual'
            ? SBN_KIND_INFO[s.kind].tradable
            : true,
  ).sort((a, b) => (sort === 'kupon' ? b.coupon - a.coupon : b.tenorYears - a.tenorYears));
  const scaleMax = 8;

  return (
    <div className="space-y-4">
      {stale && (
        <p className="flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-2.5 fs-13 text-amber-800 ring-1 ring-amber-100">
          <AlertTriangle size={16} className="shrink-0" />{' '}
          {tr('Angka di halaman ini per {t} dan mungkin sudah berubah — cek sumber resminya di bawah.', {
            t: fmtDate(AS_OF),
          })}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-[28px] bg-white p-5 ring-1 ring-slate-100">
          <p className="fs-11 font-bold uppercase tracking-[0.14em] text-slate-400">{tr('Tangga bunga')}</p>
          <h2 className="fsh-20 font-extrabold tracking-tight text-slate-900">
            {tr('SBN ritel sampai {a} setahun', { a: top ? pct(top.coupon) : '—' })}
          </h2>
          {/* Tinggi batang proporsional terhadap bunga tertinggi (85% area); Leo duduk di atas batang tertinggi. */}
          <div className="mt-4 grid h-60 grid-cols-3 items-end gap-2.5">
            {ladder.map((l, i) => {
              const h = (l.rate / maxRate) * 78;
              const tallest = l.rate === maxRate;
              return (
                <div key={l.label} className="relative flex h-full flex-col justify-end">
                  {tallest && (
                    <motion.div
                      initial={reduce ? false : { y: 30, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.7, type: 'spring', stiffness: 260, damping: 18 }}
                      className="absolute inset-x-0 flex justify-center"
                      style={{ bottom: `calc(${h}% - 10px)` }}
                    >
                      <LeoMascot mood="happy" size={60} />
                    </motion.div>
                  )}
                  <motion.div
                    initial={reduce ? false : { height: 0 }}
                    animate={{ height: `${h}%` }}
                    transition={{ duration: 0.7, delay: i * 0.12, ease: 'easeOut' }}
                    className={cn(
                      'flex items-start justify-center rounded-t-[18px] bg-gradient-to-b pt-2 fs-15 font-extrabold tabular-nums',
                      l.cls,
                    )}
                  >
                    {pct(l.rate)}
                  </motion.div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2.5 text-center">
            {ladder.map((l) => (
              <div key={l.label}>
                <p className="fs-13 font-semibold text-slate-800">{l.label}</p>
                <p className="fs-11 text-slate-400">{l.sub}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[28px] bg-white p-5 ring-1 ring-slate-100">
          <p className="fs-11 font-bold uppercase tracking-[0.14em] text-slate-400">{tr('Sebulan dapat berapa?')}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {AMOUNTS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAmount(a)}
                className={cn(
                  'rounded-full px-3 py-1.5 fs-13 font-semibold',
                  a === amount ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                )}
              >
                {amountLabel(a)}
              </button>
            ))}
          </div>
          <ul className="mt-4 space-y-3">
            {compare.map((c, i) => (
              <li key={c.key} className="grid grid-cols-[92px_minmax(0,1fr)_auto] items-center gap-3">
                <div className="min-w-0">
                  <p className="truncate fs-13 font-semibold text-slate-900">{c.label}</p>
                  <p className="truncate fs-11 text-slate-400">{c.sub}</p>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    key={`${c.key}-${amount}`}
                    initial={reduce ? false : { width: 0 }}
                    animate={{ width: `${(c.value / maxMonthly) * 100}%` }}
                    transition={{ duration: 0.6, delay: i * 0.05 }}
                    className="h-full rounded-full"
                    style={{ background: c.color }}
                  />
                </div>
                <p className="w-24 text-right fs-14 font-bold text-slate-900 tabular-nums">{formatIDR(c.value)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 fs-11 text-slate-400">
            {tr(
              'Per bulan setelah pajak: kupon SBN {a}%, bunga deposito {d}%. Kupon mengambang (SBR/ST) bisa berubah tiap 3 bulan, tapi tidak turun di bawah kupon awalnya.',
              { a: TAX_SBN, d: TAX_DEPOSITO },
            )}
          </p>
        </section>
      </div>

      <section className="rounded-[28px] bg-white p-5 ring-1 ring-slate-100">
        <div className="flex items-baseline justify-between">
          <p className="fs-11 font-bold uppercase tracking-[0.14em] text-slate-400">{tr('Seri ritel')}</p>
          <p className="fs-12 text-slate-400">{tr('{n} seri · per {t}', { n: list.length, t: fmtDate(AS_OF) })}</p>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['semua', 'Semua'],
                ['tetap', 'Kupon tetap'],
                ['mengambang', 'Mengambang'],
                ['syariah', 'Syariah'],
                ['dijual', 'Bisa dijual'],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={cn(
                  'rounded-full px-3 py-1.5 fs-12 font-semibold',
                  filter === k ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                )}
              >
                {tr(l)}
              </button>
            ))}
          </div>
          <div className="flex rounded-full bg-slate-100 p-0.5">
            {(['kupon', 'tenor'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setSort(k)}
                className={cn(
                  'rounded-full px-3 py-1 fs-12 font-semibold capitalize',
                  sort === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500',
                )}
              >
                {tr(k)}
              </button>
            ))}
          </div>
        </div>
        <div className="relative mt-4 h-4 fs-10 font-semibold text-slate-400" aria-hidden>
          <span
            className="absolute -translate-x-1/2"
            style={{ left: `calc(56px + (100% - 56px) * ${LPS.bankUmum / scaleMax})` }}
          >
            {tr('LPS {a}', { a: pct(LPS.bankUmum) })}
          </span>
          <span
            className="absolute -translate-x-1/2"
            style={{ left: `calc(56px + (100% - 56px) * ${BI_RATE.rate / scaleMax})` }}
          >
            {tr('BI {a}', { a: pct(BI_RATE.rate) })}
          </span>
        </div>
        <ul className="divide-y divide-slate-100">
          {list.map((s, i) => {
            const info = SBN_KIND_INFO[s.kind];
            return (
              <motion.li
                key={s.code}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="py-3"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl fs-11 font-extrabold"
                    style={{ background: `${info.color}1a`, color: info.color }}
                  >
                    {s.kind}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="fs-15 font-bold text-slate-900">{s.code}</p>
                    <p className="truncate fs-12 text-slate-500">
                      {tr('{n} tahun', { n: s.tenorYears })} · {tr(s.floating ? 'mengambang' : 'tetap')} ·{' '}
                      {tr(info.tradable ? 'bisa dijual' : 'bisa dicairkan awal')}
                      {info.syariah ? ` · ${tr('syariah')}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="fs-17 font-extrabold text-slate-900 tabular-nums">{pct(s.coupon)}</p>
                    <p className="fs-11 text-slate-500 tabular-nums">
                      ≈ {tr('{a}/bln', { a: formatIDR(monthlyNet(amount, s.coupon, TAX_SBN)) })}
                    </p>
                  </div>
                </div>
                <div className="relative ml-14 mt-2 h-2 rounded-full bg-slate-100">
                  <motion.div
                    initial={reduce ? false : { width: 0 }}
                    animate={{ width: `${(s.coupon / scaleMax) * 100}%` }}
                    transition={{ duration: 0.6, delay: 0.1 + i * 0.04 }}
                    className="h-full rounded-full"
                    style={{ background: info.color }}
                  />
                  <span
                    aria-hidden
                    className="absolute -top-1 h-4 w-0.5 bg-slate-400"
                    style={{ left: `${(LPS.bankUmum / scaleMax) * 100}%` }}
                  />
                  <span
                    aria-hidden
                    className="absolute -top-1 h-4 w-0.5 bg-violet-400"
                    style={{ left: `${(BI_RATE.rate / scaleMax) * 100}%` }}
                  />
                </div>
              </motion.li>
            );
          })}
        </ul>
        <p className="mt-2 fs-11 text-slate-400">
          {tr(
            '≈ per bulan dari {a} setelah pajak {p}%. Seri hanya bisa dibeli saat masa penawaran; seri yang sudah beredar dijual-beli di pasar sekunder.',
            { a: amountLabel(amount), p: TAX_SBN },
          )}
        </p>
      </section>

      <section className="rounded-[28px] bg-white p-5 ring-1 ring-slate-100">
        <p className="fs-11 font-bold uppercase tracking-[0.14em] text-slate-400">{tr('Sumber')}</p>
        <ul className="mt-2 divide-y divide-slate-100">
          {SBN_SOURCES.map((src) => (
            <li key={src.name}>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 py-2.5 hover:bg-slate-50"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <span className="min-w-0 flex-1">
                  <span className="block fs-14 font-semibold text-slate-900">{src.name}</span>
                  <span className="block fs-12 text-slate-500">{trBebas(src.what)}</span>
                </span>
                <ExternalLink size={15} className="shrink-0 text-slate-400" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2 fs-11 text-slate-400">
          {tr('Angka resmi per {t}. Bukan ajakan membeli — pilihannya tetap di kamu.', { t: fmtDate(AS_OF) })}
        </p>
      </section>
    </div>
  );
}
