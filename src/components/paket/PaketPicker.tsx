'use client';

import { useMemo, useState } from 'react';
import { Check, Coins } from 'lucide-react';
import type { ProPackage } from '@/lib/services/adminService';
import {
  PAID_TIERS,
  TIER_LABEL,
  TIER_LIMITS,
  TIER_TAGLINE,
  packageSaving,
  packageTier,
  tierRank,
  type PaidTier,
  type Tier,
} from '@/lib/paket';
import { cn } from '@/lib/utils';
import { useTeks, type AlatTeks } from '@/lib/bahasa/teks';

const rp = (n: number) => `Rp${Math.round(n).toLocaleString('id-ID')}`;
const nf = (n: number) => Math.round(n).toLocaleString('id-ID');
const monthsLabel = (m: number, { tr }: AlatTeks) => (m === 12 ? tr('1 tahun') : tr('{n} bulan', { n: m }));

export const perks = (t: PaidTier, { tr }: AlatTeks): string[] => {
  const l = TIER_LIMITS[t];
  const base = [
    tr('Chat Leo {a}×, scan struk {b}×, catat suara {c}× per hari', { a: l.chat, b: l.scan, c: l.voice }),
    tr('{n} ilustrasi AI Cerita per bulan', { n: l.story }),
    tr('{a} dompet bersama, {b} orang per dompet', { a: l.wallets, b: l.members }),
    tr('{n} akun tim Usahaku', { n: l.staff }),
  ];
  if (t === 'BASIC') return base;
  if (t === 'PRO')
    return [
      tr('Program Olahragaku dan fitur PRO Usahaku'),
      tr('Catat lewat Claude/ChatGPT, aplikasi terhubung'),
      ...base,
    ];
  return [tr('Semua yang ada di PRO'), ...base];
};

/** Harga satu paket + durasi; kalau admin punya dua entri kembar, yang termurah menang. */
export const findPkg = (pkgs: ProPackage[], tier: PaidTier, months: number) =>
  pkgs
    .filter((p) => packageTier(p) === tier && Number(p.durationMonths) === months)
    .sort((a, b) => a.price - b.price)[0];

/** Pilih durasi lalu salah satu dari Basic / PRO / MAX. Paket yang belum dijual admin tidak tampil. */
export function PaketPicker({
  packages,
  value,
  onChange,
  current,
  sempit,
}: {
  packages: ProPackage[];
  value: string;
  onChange: (id: string) => void;
  current: Tier;
  sempit?: boolean;
}) {
  const teks = useTeks();
  const { tr, trBebas } = teks;
  const durations = useMemo(
    () => [...new Set(packages.map((p) => Number(p.durationMonths) || 1))].sort((a, b) => a - b),
    [packages],
  );
  const tiers = PAID_TIERS.filter((t) => packages.some((p) => packageTier(p) === t));
  const selected = packages.find((p) => p.id === value);
  const months = Number(selected?.durationMonths) || durations[0] || 1;

  const pickMonths = (m: number) => {
    const tier = selected ? packageTier(selected) : 'PRO';
    const next = findPkg(packages, tier, m) ?? tiers.map((t) => findPkg(packages, t, m)).find(Boolean);
    if (next) onChange(next.id);
  };

  return (
    <div className="space-y-4">
      {durations.length > 1 && (
        <div
          role="group"
          aria-label={tr('Lama langganan')}
          className="flex rounded-[22px] bg-slate-100 p-1 dark:bg-slate-800"
        >
          {durations.map((m) => {
            const on = m === months;
            const save = Math.max(
              0,
              ...packages.filter((p) => Number(p.durationMonths) === m).map((p) => packageSaving(p, packages)),
            );
            return (
              <button
                key={m}
                type="button"
                onClick={() => pickMonths(m)}
                aria-pressed={on}
                className={cn(
                  'flex min-w-0 flex-1 flex-col items-center justify-center rounded-[18px] px-1 py-2 fs-13 font-bold leading-tight transition-colors',
                  on ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500',
                )}
              >
                {monthsLabel(m, teks)}
                <span
                  className={cn(
                    'fs-11',
                    save ? 'text-emerald-600 dark:text-emerald-400' : 'font-medium text-slate-400',
                  )}
                >
                  {save ? tr('hemat {a}%', { a: save }) : tr('harga normal')}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className={cn('grid grid-cols-1 gap-3', !sempit && tiers.length > 1 && 'md:grid-cols-3')}>
        {tiers.map((t) => {
          const p = findPkg(packages, t, months);
          const on = Boolean(p) && p?.id === value;
          const save = p ? packageSaving(p, packages) : 0;
          return (
            <button
              key={t}
              type="button"
              disabled={!p}
              onClick={() => p && onChange(p.id)}
              aria-pressed={on}
              className={cn(
                'relative flex flex-col items-stretch rounded-[26px] bg-white p-5 text-left transition-shadow disabled:opacity-50 dark:bg-slate-900',
                on
                  ? 'shadow-xl shadow-indigo-600/10 ring-2 ring-indigo-600 dark:ring-indigo-400'
                  : 'ring-1 ring-slate-200 hover:ring-slate-300 dark:ring-slate-700',
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="fs-18 font-extrabold text-slate-900 dark:text-white">{trBebas(TIER_LABEL[t])}</span>
                {current === t ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 fs-11 font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    {tr('Paketmu')}
                  </span>
                ) : packages.some((x) => packageTier(x) === t && x.isPopular) ? (
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 fs-11 font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    {tr('Populer')}
                  </span>
                ) : null}
              </span>
              <span className="fs-13 text-slate-500 dark:text-slate-400">{trBebas(TIER_TAGLINE[t])}</span>
              {p ? (
                <>
                  <span className="mt-3 flex items-baseline gap-1 text-slate-900 dark:text-white">
                    <span className="fsh-26 font-black tracking-tight">{rp(p.price / months)}</span>
                    <span className="fs-13 text-slate-500 dark:text-slate-400">{tr('/bulan')}</span>
                  </span>
                  <span className="fs-12 text-slate-500 dark:text-slate-400">
                    {months > 1
                      ? `${tr('{a} untuk {b}', { a: rp(p.price), b: monthsLabel(months, teks) })}${save ? `, ${tr('hemat {a}%', { a: save })}` : ''}`
                      : tr('Bayar per bulan')}
                  </span>
                  {p.upgrade && (
                    <span className="mt-3 rounded-2xl bg-emerald-50 px-3 py-2 fs-13 font-bold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
                      {tr('Kamu bayar {a}', { a: rp(p.upgrade.bayar) })}
                      <span className="block fs-12 font-medium">
                        {tr('Dipotong sisa {a}-mu {b}', {
                          a: trBebas(TIER_LABEL[p.upgrade.dari]),
                          b: rp(p.upgrade.potongan),
                        })}
                      </span>
                    </span>
                  )}
                  {Number(p.bonus) > 0 && (
                    <span className="mt-3 flex items-center gap-1.5 rounded-2xl bg-amber-50 px-3 py-2 fs-13 font-bold text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                      <Coins size={15} className="shrink-0" /> {tr('Bonus')} {nf(Number(p.bonus))} LSQ
                    </span>
                  )}
                </>
              ) : (
                <span className="mt-3 fs-13 text-slate-500">
                  {tr('Belum ada untuk {x}', { x: monthsLabel(months, teks) })}
                </span>
              )}
              <span className="mt-4 block space-y-2">
                {perks(t, teks).map((x) => (
                  <span
                    key={x}
                    className="flex items-start gap-2 fs-13 leading-snug text-slate-600 dark:text-slate-300"
                  >
                    <Check size={15} className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400" /> {x}
                  </span>
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Naik paket: potongan dari server. Turun paket: perkiraan sisa masa aktif (rumus sama dengan
 *  applyTierStmt di Worker). */
export function PindahPaketNote({
  packages,
  selected,
  current,
  expiredAt,
}: {
  packages: ProPackage[];
  selected: ProPackage;
  current: Tier;
  expiredAt?: string | null;
}) {
  const teks = useTeks();
  const { tr, trBebas } = teks;
  const to = packageTier(selected);
  const [now] = useState(() => Date.now());
  if (current === 'FREE' || current === to || !expiredAt) return null;
  const naik = selected.upgrade;
  if (naik) {
    return (
      <div className="space-y-1.5 rounded-2xl bg-indigo-50 p-3 fs-13 leading-snug text-indigo-900 dark:bg-indigo-500/10 dark:text-indigo-200">
        <p className="flex justify-between gap-3">
          <span>{tr('Harga paket {a}', { a: selected.name })}</span>
          <span className="shrink-0 tabular-nums">{rp(selected.price)}</span>
        </p>
        <p className="flex justify-between gap-3 font-semibold">
          <span>{tr('Potongan sisa {a}', { a: trBebas(TIER_LABEL[naik.dari]) })}</span>
          <span className="shrink-0 tabular-nums">-{rp(naik.potongan)}</span>
        </p>
        <p>
          {tr('{a} aktif {b}, dihitung dari hari pembayaranmu disetujui.', {
            a: trBebas(TIER_LABEL[to]),
            b: monthsLabel(selected.durationMonths, teks),
          })}
          {naik.hariTambahan >= 1
            ? ` ${tr('Sisa nilainya jadi tambahan sekitar {n} hari.', { n: Math.floor(naik.hariTambahan) })}`
            : ''}
        </p>
      </div>
    );
  }
  const days = Math.max(0, (new Date(expiredAt).getTime() - now) / 86400e3);
  const monthly = (t: PaidTier) => {
    const list = packages.filter((p) => packageTier(p) === t).sort((a, b) => a.durationMonths - b.durationMonths);
    return list[0] ? list[0].price / list[0].durationMonths : 0;
  };
  const from = monthly(current as PaidTier);
  const target = monthly(to);
  if (days < 1 || !from || !target) return null;
  return (
    <p className="rounded-2xl bg-indigo-50 p-3 fs-13 leading-snug text-indigo-900 dark:bg-indigo-500/10 dark:text-indigo-200">
      {tr('Sisa {a} hari {b}-mu tidak hangus. Nilainya jadi sekitar {c} hari {d}, ditambah {e} yang kamu beli.', {
        a: Math.floor(days),
        b: trBebas(TIER_LABEL[current]),
        c: Math.floor((days * from) / target),
        d: trBebas(TIER_LABEL[to]),
        e: monthsLabel(selected.durationMonths, teks),
      })}
      {tierRank(to) < tierRank(current)
        ? ` ${tr('Fitur {a} berhenti begitu pembayaran disetujui.', { a: trBebas(TIER_LABEL[current]) })}`
        : ''}
    </p>
  );
}
