'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Bitcoin,
  Calculator,
  ChevronRight,
  Coins,
  Globe2,
  Minus,
  Newspaper,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Investment } from '@/lib/services/investmentService';
import { auth, db } from '@/lib/cf-client';
import { onAuthStateChanged } from '@/lib/cf-auth';
import { collection, query, where, onSnapshot, orderBy } from '@/lib/cf-firestore';
import type { useMarketData } from '@/lib/hooks/useMarketData';
import { NilaiOtomatis } from './NilaiOtomatis';
import { CryptoWatchlistModal } from '@/components/modals/CryptoWatchlistModal';
import { CoinOption } from '@/lib/coingecko';
import { LogoImage } from '@/components/ui/LogoImage';
import { LPS, SBN_RETAIL, TAX_DEPOSITO, TAX_SBN } from '@/lib/sbnData';
import { KabarList, type KabarState } from '@/components/investasi/TabKabar';
import type { InvestTab } from '@/components/investasi/InvestShell';
import { useModal } from '@/context/ModalContext';
import { cn, formatIDR } from '@/lib/utils';
import { useTeks, type AlatTeks, type Teks } from '@/lib/bahasa/teks';

// Total portofolio = semua posisi non-Planned, dalam IDR (amountIDR/currentValueIDR).

type Kind = 'Saham' | 'Deposito' | 'Lainnya';
const KIND: Record<
  Kind,
  {
    label: Teks;
    belum: Teks;
    tambah: Teks;
    color: string;
    href: string;
    modal: 'saham' | 'deposito' | 'investasi_lain';
    emoji: string;
  }
> = {
  Saham: {
    label: 'Saham',
    belum: 'Belum ada saham',
    tambah: 'Tambah saham',
    color: '#6366f1',
    href: '/investasi/saham',
    modal: 'saham',
    emoji: '📈',
  },
  Deposito: {
    label: 'Deposito',

    belum: 'Belum ada deposito',
    tambah: 'Tambah deposito',
    color: '#10b981',
    href: '/investasi/deposito',
    modal: 'deposito',
    emoji: '🏦',
  },
  Lainnya: {
    label: 'Lainnya',

    belum: 'Belum ada investasi lainnya',
    tambah: 'Tambah investasi lainnya',
    color: '#f59e0b',
    href: '/investasi/lainnya',
    modal: 'investasi_lain',
    emoji: '🪙',
  },
};
const idrInvested = (i: Investment) => Number(i.amountIDR) || Number(i.amountInvested) || 0;
const idrCurrent = (i: Investment) => Number(i.currentValueIDR) || Number(i.currentValue) || 0;
const shortId = (n: number) =>
  Math.abs(n) >= 1e9
    ? `Rp${(n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`
    : Math.abs(n) >= 1e6
      ? `Rp${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 })} jt`
      : Math.abs(n) >= 1e3
        ? `Rp${Math.round(n / 1e3)} rb`
        : formatIDR(n);

// Simulasi: bunga sederhana setelah pajak. Pilihan = deposito milik user +
// contoh umum (PERKIRAAN — bunga bisa diubah).
type Preset = { id: string; label: string; rate: number; tax: number; note: string };
// Seri SBN ritel dengan kupon tertinggi + deposito di bunga penjaminan LPS
// (lib/sbnData.ts, angka resmi per tanggal tertentu) + contoh reksa dana.
const contohUmum = (tr: AlatTeks['tr']): Preset[] => [
  ...SBN_RETAIL.slice(0, 2).map((s) => ({
    id: s.code,
    label: s.code,
    rate: s.coupon,
    tax: TAX_SBN,
    note: tr(s.floating ? 'kupon {k} (mengambang), pajak {p}%' : 'kupon {k} (tetap), pajak {p}%', {
      k: s.code,
      p: TAX_SBN,
    }),
  })),
  {
    id: 'dep',
    label: tr('Deposito LPS'),
    rate: LPS.bankUmum,
    tax: TAX_DEPOSITO,
    note: tr('deposito di bunga penjaminan LPS {p}%', { p: LPS.bankUmum }),
  },
  {
    id: 'rdpu',
    label: tr('Reksa dana pasar uang'),
    rate: 4.5,
    tax: 0,
    note: tr('contoh imbal hasil reksa dana pasar uang (perkiraan), tanpa pajak'),
  },
];
const PERIODS: { id: string; label: Teks; months: number }[] = [
  { id: '1b', label: '1 bln', months: 1 },
  { id: '3b', label: '3 bln', months: 3 },
  { id: '6b', label: '6 bln', months: 6 },
  { id: '1t', label: '1 thn', months: 12 },
  { id: '5t', label: '5 thn', months: 60 },
];
const STEP = 1_000_000;

const namaJenis = (k: Kind | 'Semua', tr: AlatTeks['tr'], kat: AlatTeks['kat']) =>
  k === 'Lainnya' ? kat('Lainnya') : tr(k);

// Donat alokasi (SVG): satu lingkaran per jenis, digeser lewat stroke-dashoffset.
function Donut({ alloc, total, reduce }: { alloc: { k: Kind; value: number }[]; total: number; reduce: boolean }) {
  const { tr, kat } = useTeks();
  const R = 52;
  const C = 2 * Math.PI * R;
  const top = alloc.slice().sort((a, b) => b.value - a.value)[0];
  let acc = 0;
  return (
    <div className="relative h-32 w-32 shrink-0 md:h-40 md:w-40">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle cx="64" cy="64" r={R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="14" />
        {total > 0 &&
          alloc.map((a) => {
            const len = (a.value / total) * C;
            const gap = alloc.length > 1 ? Math.min(3, len / 3) : 0;
            const off = acc;
            acc += len;
            return (
              <motion.circle
                key={a.k}
                cx="64"
                cy="64"
                r={R}
                fill="none"
                stroke={KIND[a.k].color}
                strokeWidth="14"
                strokeLinecap="butt"
                strokeDasharray={`${Math.max(0, len - gap)} ${C}`}
                initial={reduce ? false : { strokeDashoffset: -off + len }}
                animate={{ strokeDashoffset: -off }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
              />
            );
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {top ? (
          <>
            <span className="fs-20 font-extrabold leading-none tabular-nums">
              {Math.round((top.value / total) * 100)}%
            </span>
            <span className="mt-0.5 fs-11 font-semibold text-white/60">{namaJenis(top.k, tr, kat)}</span>
          </>
        ) : (
          <span className="px-4 fs-11 font-semibold text-white/60">{tr('Belum ada aset')}</span>
        )}
      </div>
    </div>
  );
}

export function TabInvestasiku({
  market,
  kabar,
  go,
}: {
  market: ReturnType<typeof useMarketData>;
  kabar: KabarState;
  go: (t: InvestTab) => void;
}) {
  const reduce = useReducedMotion();
  const { openModal } = useModal();
  const { b, tr, trBebas, kat, tgl, ringkas } = useTeks();
  const short = (n: number) => (b === 'id' ? shortId(n) : ringkas(n));
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<'Semua' | Kind>('Semua');

  useEffect(() => {
    let unsubInv: (() => void) | null = null;
    const unsub = onAuthStateChanged(auth, (u) => {
      if (!u) {
        setInvestments([]);
        return;
      }
      const q = query(collection(db, 'investments'), where('userId', '==', u.uid), orderBy('dateInvested', 'desc'));
      unsubInv = onSnapshot(q, (snap) => {
        setInvestments(
          snap.docs
            .map((doc) => {
              const d = doc.data();
              return {
                ...d,
                id: doc.id,
                amountInvested: Number(d.amountInvested) || 0,
                currentValue: Number(d.currentValue) || 0,
                returnPercentage: Number(d.returnPercentage) || 0,
                dateInvested: d.dateInvested?.toDate?.() ?? new Date(),
                createdAt: d.createdAt?.toDate?.() ?? new Date(),
              } as Investment;
            })
            // Baris proyeksi "(Hasil Akhir)" deposito berstatus Planned — bukan posisi nyata.
            .filter((inv) => inv.status !== 'Planned'),
        );
        setLoaded(true);
      });
    });
    return () => {
      unsub();
      if (unsubInv) unsubInv();
    };
  }, []);

  const totalModal = investments.reduce((s, i) => s + idrInvested(i), 0);
  const totalNilai = investments.reduce((s, i) => s + idrCurrent(i), 0);
  const selisih = totalNilai - totalModal;
  const roi = totalModal > 0 ? (selisih / totalModal) * 100 : 0;
  const byKind = (k: Kind) =>
    investments.filter((i) => (k === 'Lainnya' ? i.type !== 'Saham' && i.type !== 'Deposito' : i.type === k));
  const alloc = (Object.keys(KIND) as Kind[])
    .map((k) => ({ k, value: byKind(k).reduce((s, i) => s + idrCurrent(i), 0) }))
    .filter((a) => a.value > 0);
  const shown = (tab === 'Semua' ? investments : byKind(tab)).slice().sort((a, b) => idrCurrent(b) - idrCurrent(a));

  const presets: Preset[] = useMemo(() => {
    const mine = investments
      .filter((i) => i.type === 'Deposito' && i.status === 'Active' && i.returnPercentage > 0)
      .slice(0, 2)
      .map((i) => ({
        id: `my-${i.id}`,
        label: i.name.replace(/\s*\(.*\)$/, ''),
        rate: i.returnPercentage,
        tax: i.taxPercentage ?? 20,
        note: tr('bunga depositomu'),
      }));
    return [...mine, ...contohUmum(tr)];
  }, [investments, tr]);
  const [amount, setAmount] = useState(10_000_000);
  const [editing, setEditing] = useState(false);
  const [presetId, setPresetId] = useState<string>(SBN_RETAIL[0]?.code ?? 'dep');
  const [rateOverride, setRateOverride] = useState<Record<string, string>>({});
  const [periodId, setPeriodId] = useState('1t');
  const preset = presets.find((p) => p.id === presetId) ?? presets[0];
  const rate = Number((rateOverride[preset.id] ?? String(preset.rate)).replace(',', '.')) || 0;
  const period = PERIODS.find((p) => p.id === periodId) ?? PERIODS[3];
  const netYear = (rate / 100) * (1 - preset.tax / 100);
  const gain = Math.round(amount * netYear * (period.months / 12));
  const bars = Array.from({ length: 12 }, (_, k) =>
    Math.round(amount * netYear * ((period.months * (k + 1)) / 12 / 12)),
  );
  const maxBar = Math.max(1, ...bars);
  const endDate = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() + period.months);
    return tgl(d, { day: 'numeric', month: 'short', year: 'numeric' });
  })();

  const m = market;
  const goldGram = m.gold ? m.gold.price_idr / 31.1035 : 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <section className="web-keep relative overflow-hidden rounded-[28px] bg-slate-950 p-5 text-white shadow-[0_24px_60px_-28px_rgba(2,6,23,0.7)] md:p-7">
            <span
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-emerald-500/25 blur-3xl"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-indigo-500/25 blur-3xl"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
                maskImage: 'radial-gradient(ellipse at 70% 30%, black, transparent 70%)',
                WebkitMaskImage: 'radial-gradient(ellipse at 70% 30%, black, transparent 70%)',
              }}
            />
            <div className="relative grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 fs-11 font-bold uppercase tracking-wider text-white/75 ring-1 ring-white/10">
                  <Sparkles size={12} className="text-emerald-300" /> {tr('Nilai investasi')}
                </p>
                <p className="mt-2 fsh-34 font-extrabold leading-none tracking-tight tabular-nums md:fsh-40">
                  {formatIDR(totalNilai)}
                </p>
                {totalModal > 0 ? (
                  <p
                    className={cn(
                      'mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 fs-13 font-bold tabular-nums',
                      selisih >= 0 ? 'bg-emerald-400/15 text-emerald-300' : 'bg-rose-400/15 text-rose-300',
                    )}
                  >
                    {selisih >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                    {selisih >= 0 ? '+' : '−'}
                    {short(Math.abs(selisih))} ({roi >= 0 ? '+' : ''}
                    {roi.toLocaleString('id-ID', { maximumFractionDigits: 2 })}%)
                    <span className="font-medium text-white/50">{tr('dari modal')}</span>
                  </p>
                ) : (
                  <p className="mt-3 max-w-sm fs-13 text-white/65">
                    {tr(
                      'Catat saham, deposito, emas, reksa dana, atau kripto yang kamu punya. Nilainya ikut harga pasar.',
                    )}
                  </p>
                )}
                <dl className="mt-5 grid max-w-md grid-cols-3 divide-x divide-white/10 rounded-2xl bg-white/[0.06] py-3 ring-1 ring-white/10">
                  {[
                    { k: tr('Modal'), v: short(totalModal) },
                    {
                      k: tr(selisih >= 0 ? 'Untung' : 'Rugi'),
                      v: totalModal > 0 ? short(Math.abs(selisih)) : '—',
                      tone: totalModal > 0 ? (selisih >= 0 ? 'text-emerald-300' : 'text-rose-300') : '',
                    },
                    { k: tr('Aset'), v: `${investments.length}` },
                  ].map((s) => (
                    <div key={s.k} className="min-w-0 px-3 text-center">
                      <dt className="fs-11 font-semibold text-white/50">{s.k}</dt>
                      <dd className={cn('truncate fs-15 font-extrabold tabular-nums', s.tone)}>{s.v}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="flex items-center gap-5 md:flex-col md:gap-3">
                <Donut alloc={alloc} total={totalNilai} reduce={!!reduce} />
                <ul className="min-w-0 flex-1 space-y-1.5 md:w-44 md:flex-none">
                  {(alloc.length ? alloc : (Object.keys(KIND) as Kind[]).map((k) => ({ k, value: 0 }))).map((a) => (
                    <li key={a.k}>
                      <button
                        type="button"
                        onClick={() => setTab(a.k)}
                        className="flex w-full items-center gap-2 rounded-lg px-1.5 py-0.5 fs-12 text-white/75 hover:bg-white/10 hover:text-white"
                      >
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: KIND[a.k].color }} />
                        <span className="flex-1 text-left">{namaJenis(a.k, tr, kat)}</span>
                        <span className="font-bold text-white tabular-nums">
                          {totalNilai > 0 ? Math.round((a.value / totalNilai) * 100) : 0}%
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="relative mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
              {(Object.keys(KIND) as Kind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => openModal(KIND[k].modal)}
                  className="flex items-center gap-1.5 rounded-full bg-white/10 py-1.5 pl-1.5 pr-3 fs-12 font-bold text-white ring-1 ring-white/15 transition-colors hover:bg-white/20"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
                    <Plus size={13} />
                  </span>
                  {namaJenis(k, tr, kat)}
                </button>
              ))}
            </div>
          </section>
          <NilaiOtomatis className="-mt-2 px-1" />

          <section>
            <div className="mb-3 flex items-end justify-between gap-2">
              <div>
                <h2 className="fs-18 font-extrabold tracking-tight text-slate-900">{tr('Portofolio')}</h2>
                <p className="fs-12 text-slate-500">{tr('Ketuk kartu untuk menyaring, ketuk aset untuk detail')}</p>
              </div>
            </div>
            <div className="mb-3 grid grid-cols-2 gap-2.5 md:grid-cols-4">
              {(['Semua', 'Saham', 'Deposito', 'Lainnya'] as const).map((t) => {
                const items = t === 'Semua' ? investments : byKind(t);
                const nilai = items.reduce((s, i) => s + idrCurrent(i), 0);
                const modal = items.reduce((s, i) => s + idrInvested(i), 0);
                const p = modal > 0 ? ((nilai - modal) / modal) * 100 : 0;
                const color = t === 'Semua' ? '#0f172a' : KIND[t].color;
                const active = tab === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    aria-pressed={active}
                    className={cn(
                      'relative overflow-hidden rounded-[20px] bg-white p-3.5 text-left ring-1 transition-all',
                      active ? 'shadow-md ring-2' : 'ring-slate-100 hover:-translate-y-0.5 hover:shadow-sm',
                    )}
                    style={
                      active ? ({ '--tw-ring-color': t === 'Semua' ? '#64748b' : color } as CSSProperties) : undefined
                    }
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute -bottom-8 -right-8 h-20 w-20 rounded-full opacity-15"
                      style={{ background: t === 'Semua' ? '#6366f1' : color }}
                    />
                    <span className="flex items-center justify-between">
                      <span className="fs-18">{t === 'Semua' ? '✨' : KIND[t].emoji}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 fs-11 font-bold text-slate-600 tabular-nums">
                        {items.length}
                      </span>
                    </span>
                    <span className="mt-2 block fs-12 font-semibold text-slate-500">{namaJenis(t, tr, kat)}</span>
                    <span className="block truncate fs-16 font-extrabold text-slate-900 tabular-nums">
                      {short(nilai)}
                    </span>
                    <span
                      className={cn(
                        'block fs-11 font-bold tabular-nums',
                        modal === 0 ? 'text-slate-400' : p >= 0 ? 'text-emerald-600' : 'text-rose-600',
                      )}
                    >
                      {modal === 0
                        ? tr('belum ada')
                        : `${p >= 0 ? '+' : ''}${p.toLocaleString('id-ID', { maximumFractionDigits: 2 })}%`}
                    </span>
                  </button>
                );
              })}
            </div>
            {!loaded ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-2xl bg-slate-100" />
                ))}
              </div>
            ) : shown.length === 0 ? (
              <div className="rounded-[24px] bg-white p-8 text-center ring-1 ring-slate-100">
                <p className="text-[40px] leading-none">{tab === 'Semua' ? '🌱' : KIND[tab].emoji}</p>
                <p className="mt-3 fs-15 font-bold text-slate-900">
                  {tr(tab === 'Semua' ? 'Belum ada investasi' : KIND[tab].belum)}
                </p>
                <p className="mx-auto mt-1 max-w-xs fs-13 text-slate-500">
                  {tr('Catat saham, deposito, emas, reksa dana, atau kripto yang kamu punya.')}
                </p>
                <button
                  type="button"
                  onClick={() => openModal(tab === 'Semua' ? 'investasi_lain' : KIND[tab].modal)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 fs-13 font-bold text-white hover:bg-slate-800"
                >
                  <Plus size={15} /> {tr(tab === 'Semua' ? 'Tambah investasi' : KIND[tab].tambah)}
                </button>
              </div>
            ) : (
              <ul className="space-y-2">
                {shown.map((inv, i) => {
                  const kind: Kind = inv.type === 'Saham' || inv.type === 'Deposito' ? inv.type : 'Lainnya';
                  const diff = idrCurrent(inv) - idrInvested(inv);
                  const pct = idrInvested(inv) > 0 ? (diff / idrInvested(inv)) * 100 : inv.returnPercentage || 0;
                  const weight = totalNilai > 0 ? (idrCurrent(inv) / totalNilai) * 100 : 0;
                  return (
                    <motion.li
                      key={inv.id}
                      initial={reduce ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i, 10) * 0.03 }}
                    >
                      <Link
                        href={KIND[kind].href}
                        className="group flex items-center gap-3 rounded-[20px] bg-white px-3.5 py-3 ring-1 ring-slate-100 transition-shadow hover:shadow-md md:px-4"
                      >
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl fs-20"
                          style={{ background: `${KIND[kind].color}1f` }}
                        >
                          {inv.logoUrl ? (
                            <LogoImage
                              src={inv.logoUrl}
                              alt={inv.name}
                              fallbackText={inv.name.slice(0, 3).toUpperCase()}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            KIND[kind].emoji
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate fs-14 font-bold text-slate-900">{inv.name}</p>
                          <p className="truncate fs-12 text-slate-500">
                            {inv.category && kind === 'Lainnya' ? trBebas(inv.category) : namaJenis(kind, tr, kat)}
                            {inv.platform ? ` · ${inv.platform}` : ''}
                            {kind === 'Saham' && inv.sharesCount
                              ? ` · ${tr('{n} lembar', { n: inv.sharesCount.toLocaleString('id-ID') })}`
                              : ''}
                            {kind === 'Deposito' && inv.returnPercentage
                              ? ` · ${tr('{a}%/thn', { a: inv.returnPercentage })}`
                              : ''}
                          </p>
                          <span
                            className="mt-1.5 flex items-center gap-2"
                            title={tr('{a}% dari portofolio', { a: Math.round(weight) })}
                          >
                            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                              <motion.span
                                className="block h-full rounded-full"
                                style={{ background: KIND[kind].color }}
                                initial={reduce ? false : { width: 0 }}
                                animate={{ width: `${Math.max(2, weight)}%` }}
                                transition={{ duration: 0.7, ease: 'easeOut' }}
                              />
                            </span>
                            <span className="w-8 shrink-0 text-right fs-11 font-semibold text-slate-400 tabular-nums">
                              {Math.round(weight)}%
                            </span>
                          </span>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="fs-15 font-extrabold text-slate-900 tabular-nums">{short(idrCurrent(inv))}</p>
                          <span
                            className={cn(
                              'mt-0.5 inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 fs-11 font-bold tabular-nums',
                              diff >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700',
                            )}
                          >
                            {diff >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                            {diff >= 0 ? '+' : ''}
                            {pct.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
                          </span>
                        </div>
                        <ChevronRight
                          size={16}
                          className="hidden shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 sm:block"
                        />
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="overflow-hidden rounded-[28px] bg-white ring-1 ring-slate-100">
            <div className="flex items-center gap-3 px-5 pt-5 md:px-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Calculator size={20} />
              </span>
              <div className="min-w-0">
                <h2 className="fs-17 font-extrabold tracking-tight text-slate-900">{tr('Simulasi hasil')}</h2>
                <p className="fs-12 text-slate-500">{tr('Kalau uangmu ditaruh sekarang, jadi berapa nanti?')}</p>
              </div>
            </div>
            <div className="grid gap-5 p-5 md:grid-cols-2 md:p-6">
              <div className="min-w-0 space-y-4">
                <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-100">
                  <p className="text-center fs-12 font-semibold text-slate-500">{tr('Mau taruh berapa?')}</p>
                  <div className="mt-1 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAmount((a) => Math.max(STEP, a - STEP))}
                      aria-label={tr('Kurangi')}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100"
                    >
                      <Minus size={16} />
                    </button>
                    {editing ? (
                      <input
                        autoFocus
                        inputMode="numeric"
                        value={amount ? amount.toLocaleString('id-ID') : ''}
                        onChange={(e) => setAmount(Math.min(1e12, Number(e.target.value.replace(/\D/g, '')) || 0))}
                        onBlur={() => setEditing(false)}
                        onKeyDown={(e) => e.key === 'Enter' && setEditing(false)}
                        aria-label={tr('Nominal simulasi')}
                        className="w-full min-w-0 bg-transparent text-center fsh-26 font-extrabold tracking-tight text-slate-900 outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        title={tr('Ketuk untuk mengubah')}
                        className="min-w-0 flex-1 truncate fsh-26 font-extrabold tracking-tight text-slate-900 tabular-nums"
                      >
                        <span className="mr-1 fs-15 font-semibold text-slate-400">{tr('Rp')}</span>
                        {amount.toLocaleString('id-ID')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setAmount((a) => Math.min(1e12, a + STEP))}
                      aria-label={tr('Tambah')}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 fs-12 font-semibold text-slate-500">{tr('Ditaruh di')}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {presets.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPresetId(p.id)}
                        className={cn(
                          'rounded-full px-3 py-1.5 fs-12 font-semibold ring-1 transition-colors',
                          p.id === preset.id
                            ? 'bg-emerald-600 text-white ring-emerald-600'
                            : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50',
                        )}
                      >
                        {p.label} ·{' '}
                        {(Number((rateOverride[p.id] ?? String(p.rate)).replace(',', '.')) || 0).toLocaleString(
                          'id-ID',
                        )}
                        %
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1.5 rounded-xl bg-white px-2.5 py-1.5 fs-12 text-slate-500 ring-1 ring-slate-200">
                    {tr('Bunga')}
                    <input
                      inputMode="decimal"
                      value={rateOverride[preset.id] ?? String(preset.rate).replace('.', ',')}
                      onChange={(e) =>
                        setRateOverride((o) => ({
                          ...o,
                          [preset.id]: e.target.value.replace(/[^\d.,]/g, '').slice(0, 5),
                        }))
                      }
                      aria-label={tr('Bunga per tahun')}
                      className="w-12 bg-transparent text-right font-bold text-slate-900 outline-none"
                    />
                    {tr('% / thn')}
                  </label>
                  <span className="fs-11 text-slate-400">{tr('bisa diubah sesuai produk yang kamu lihat')}</span>
                </div>

                <div className="flex rounded-full bg-slate-100 p-1">
                  {PERIODS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPeriodId(p.id)}
                      className={cn(
                        'flex-1 rounded-full py-1.5 fs-12 font-bold transition-colors',
                        p.id === period.id
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800',
                      )}
                    >
                      {tr(p.label)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex min-w-0 flex-col rounded-[22px] bg-gradient-to-br from-emerald-50 via-white to-white p-4 ring-1 ring-emerald-100">
                <p className="fs-12 font-semibold text-slate-500">{tr('Saldo kamu {t}', { t: endDate })}</p>
                <p className="fsh-28 font-extrabold tracking-tight text-slate-900 tabular-nums">
                  {formatIDR(amount + gain)}
                </p>
                <p className="fs-12 text-slate-500">
                  <span className="font-bold text-emerald-600">+{formatIDR(gain)}</span>{' '}
                  {tr('setelah pajak {p}%', { p: preset.tax })}
                </p>
                <div className="mt-auto flex h-28 items-end gap-1 pt-4 md:h-auto md:min-h-28 md:flex-1" aria-hidden>
                  {bars.map((b, k) => (
                    <motion.span
                      key={`${period.id}-${preset.id}-${k}`}
                      initial={reduce ? false : { height: 0 }}
                      animate={{ height: `${Math.max(5, (b / maxBar) * 100)}%` }}
                      transition={{ duration: 0.5, delay: reduce ? 0 : k * 0.03, ease: 'easeOut' }}
                      className={cn(
                        'flex-1 rounded-t-md',
                        k === bars.length - 1
                          ? 'bg-gradient-to-t from-emerald-600 to-teal-400'
                          : 'bg-gradient-to-t from-emerald-300 to-emerald-200',
                      )}
                    />
                  ))}
                </div>
                <div className="mt-1 flex justify-between fs-11 text-slate-400">
                  <span>{tr('Hari ini')}</span>
                  <span>{tr(period.label)}</span>
                </div>
                {preset.id !== 'dep' && preset.tax > 0 && (
                  <p className="mt-3 rounded-xl bg-white px-3 py-2 fs-12 text-slate-600 ring-1 ring-slate-100">
                    {tr('Deposito LPS')} {LPS.bankUmum}%:{' '}
                    <span className="font-semibold">
                      +
                      {formatIDR(
                        Math.round(amount * (LPS.bankUmum / 100) * (1 - TAX_DEPOSITO / 100) * (period.months / 12)),
                      )}
                    </span>
                    {gain > amount * (LPS.bankUmum / 100) * (1 - TAX_DEPOSITO / 100) * (period.months / 12) && (
                      <>
                        {' '}
                        ·{' '}
                        <span className="font-semibold text-emerald-600">
                          {tr('{nama} lebih banyak {n}', {
                            nama: preset.label,
                            n: formatIDR(
                              Math.round(
                                gain - amount * (LPS.bankUmum / 100) * (1 - TAX_DEPOSITO / 100) * (period.months / 12),
                              ),
                            ),
                          })}
                        </span>
                      </>
                    )}
                  </p>
                )}
              </div>
            </div>
            <p className="border-t border-slate-100 bg-slate-50/60 px-5 py-2.5 fs-11 text-slate-400 md:px-6">
              {tr('Hitungan: {a}, bunga sederhana. Ini perkiraan, bukan janji hasil.', { a: preset.note })}
            </p>
          </section>
        </div>
        <aside className="min-w-0 space-y-4">
          <section className="rounded-[24px] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ring-1 ring-slate-100">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="flex items-center gap-2 fs-16 font-extrabold tracking-tight text-slate-900">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Newspaper size={16} />
                </span>
                {tr('Kabar minggu ini')}
              </h2>
              <button
                type="button"
                onClick={() => go('kabar')}
                className="flex items-center gap-0.5 fs-12 font-semibold text-indigo-600 hover:underline"
              >
                {tr('Lihat semua')} <ChevronRight size={14} />
              </button>
            </div>
            <KabarList kabar={kabar} limit={3} compact onOpenAll={() => go('kabar')} />
          </section>
          <div id="pasar" className="scroll-mt-20" />
          <section className="rounded-[24px] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ring-1 ring-slate-100">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 fs-16 font-extrabold tracking-tight text-slate-900">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Coins size={16} />
                </span>
                {tr('Harga pasar')}
              </h2>
              <button
                type="button"
                onClick={() => void m.refresh()}
                disabled={m.loading}
                aria-label={tr('Perbarui harga')}
                className="flex items-center gap-1 rounded-full px-2 py-1 fs-11 font-semibold text-slate-500 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw size={13} className={m.loading ? 'animate-spin' : ''} />
                {m.lastUpdated
                  ? m.lastUpdated.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
                  : '…'}
              </button>
            </div>
            {m.error && <p className="mb-2 rounded-xl bg-rose-50 px-3 py-2 fs-12 text-rose-600">{trBebas(m.error)}</p>}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100/60 p-3">
                <p className="fs-11 font-semibold text-amber-700">{tr('🥇 Emas / gram')}</p>
                <p className="mt-0.5 fs-15 font-extrabold text-slate-900 tabular-nums">
                  {goldGram ? short(goldGram) : '—'}
                </p>
                {m.gold && (
                  <p
                    className={cn(
                      'fs-11 font-semibold tabular-nums',
                      m.gold.change_24h >= 0 ? 'text-emerald-600' : 'text-rose-600',
                    )}
                  >
                    {m.gold.change_24h >= 0 ? '+' : ''}
                    {m.gold.change_24h.toFixed(2)}% {tr('24j')}
                  </p>
                )}
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-sky-50 to-sky-100/60 p-3">
                <p className="fs-11 font-semibold text-sky-700">{tr('💵 USD / IDR')}</p>
                <p className="mt-0.5 fs-15 font-extrabold text-slate-900 tabular-nums">
                  {m.usdIdrRate ? Math.round(m.usdIdrRate).toLocaleString('id-ID') : '—'}
                </p>
                <p className="fs-11 text-slate-500">{tr('kurs tengah')}</p>
              </div>
            </div>
          </section>

          <section className="rounded-[24px] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ring-1 ring-slate-100">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="flex items-center gap-2 fs-16 font-extrabold tracking-tight text-slate-900">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <Bitcoin size={16} />
                </span>
                {tr('Kripto')}
              </h3>
              <button
                type="button"
                onClick={() => m.setShowWatchlistModal(true)}
                className="flex items-center gap-1 fs-12 font-semibold text-indigo-600 hover:underline"
              >
                <Settings2 size={13} /> {tr('Pilih koin')}
              </button>
            </div>
            {m.loading && !m.lastUpdated ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-10 animate-pulse rounded-xl bg-slate-100" />
                ))}
              </div>
            ) : m.cryptoData.length === 0 ? (
              <p className="py-4 text-center fs-13 text-slate-500">{tr('Data kripto belum tersedia.')}</p>
            ) : (
              <ul className="space-y-1">
                {m.cryptoData.map((c) => (
                  <li key={c.id} className="flex items-center gap-2.5 rounded-xl px-1 py-1.5">
                    <LogoImage
                      src={c.logoUrl}
                      alt={c.name}
                      fallbackText={c.icon}
                      className="h-8 w-8 shrink-0 rounded-full border border-slate-100 bg-white object-contain"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate fs-13 font-semibold text-slate-900">{c.name}</p>
                      <p className="fs-11 text-slate-400">{c.symbol}</p>
                    </div>
                    <div className="text-right">
                      <p className="fs-13 font-bold text-slate-900 tabular-nums">
                        {m.usdIdrRate
                          ? short(c.current_price * m.usdIdrRate)
                          : `$${c.current_price.toLocaleString('en-US')}`}
                      </p>
                      <p
                        className={cn(
                          'fs-11 font-semibold tabular-nums',
                          c.price_change_percentage_24h >= 0 ? 'text-emerald-600' : 'text-rose-600',
                        )}
                      >
                        {c.price_change_percentage_24h >= 0 ? '+' : ''}
                        {c.price_change_percentage_24h.toFixed(2)}%
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-[24px] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ring-1 ring-slate-100">
            <h3 className="flex items-center gap-2 mb-2 fs-16 font-extrabold tracking-tight text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Globe2 size={16} />
              </span>
              {tr('Kurs ke Rupiah')}
            </h3>
            {m.exchangeRates.length === 0 ? (
              <p className="py-3 text-center fs-13 text-slate-500">
                {m.loading ? tr('Memuat…') : tr('Data kurs belum tersedia.')}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {m.exchangeRates.map((r) => {
                  const code = /\(([A-Z]{3,5})\)/.exec(r.from)?.[1] ?? r.from;
                  return (
                    <li key={r.from} className="flex items-center justify-between py-2">
                      <span className="fs-13 text-slate-600">
                        <span className="font-semibold text-slate-900">{code}</span>{' '}
                        {r.from.replace(/\s*\([A-Z]+\)$/, '')}
                      </span>
                      <span className="fs-13 font-bold text-slate-900 tabular-nums">
                        {r.rate >= 100
                          ? Math.round(r.rate).toLocaleString('id-ID')
                          : r.rate.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-2 flex items-center gap-1 fs-11 text-slate-400">
              <ShieldCheck size={12} /> {tr('Sumber: CoinGecko & Open Exchange Rates · perbarui otomatis tiap menit')}
            </p>
          </section>
        </aside>
      </div>

      <CryptoWatchlistModal
        isOpen={m.showWatchlistModal}
        onClose={() => m.setShowWatchlistModal(false)}
        initialSelected={m.cryptoData.map(
          (c): CoinOption => ({ id: c.id, name: c.name, symbol: c.symbol.split('/')[0], logoUrl: c.logoUrl }),
        )}
        onSave={m.handleSaveWatchlist}
      />
    </div>
  );
}
