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

const rp = (n: number) => `Rp${Math.round(n).toLocaleString('id-ID')}`;
const nf = (n: number) => Math.round(n).toLocaleString('id-ID');
const monthsLabel = (m: number) => (m === 12 ? '1 tahun' : `${m} bulan`);

const perks = (t: PaidTier): string[] => {
  const l = TIER_LIMITS[t];
  const base = [
    `Chat Leo ${l.chat}×, scan struk ${l.scan}×, catat suara ${l.voice}× per hari`,
    `${l.story} ilustrasi AI Cerita per bulan`,
    `${l.wallets} dompet bersama, ${l.members} orang per dompet`,
    `${l.staff} akun tim Usahaku`,
  ];
  if (t === 'BASIC') return base;
  if (t === 'PRO')
    return ['Program Olahragaku dan fitur PRO Usahaku', 'Catat lewat Claude/ChatGPT, aplikasi terhubung', ...base];
  return ['Semua yang ada di PRO', ...base];
};

/** Harga satu paket + durasi; kalau admin punya dua entri kembar, yang termurah menang. */
const findPkg = (pkgs: ProPackage[], tier: PaidTier, months: number) =>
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
          aria-label="Lama langganan"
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
                {monthsLabel(m)}
                <span
                  className={cn(
                    'fs-11',
                    save ? 'text-emerald-600 dark:text-emerald-400' : 'font-medium text-slate-400',
                  )}
                >
                  {save ? `hemat ${save}%` : 'harga normal'}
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
                <span className="fs-18 font-extrabold text-slate-900 dark:text-white">{TIER_LABEL[t]}</span>
                {current === t ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 fs-11 font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    Paketmu
                  </span>
                ) : packages.some((x) => packageTier(x) === t && x.isPopular) ? (
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 fs-11 font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    Populer
                  </span>
                ) : null}
              </span>
              <span className="fs-13 text-slate-500 dark:text-slate-400">{TIER_TAGLINE[t]}</span>
              {p ? (
                <>
                  <span className="mt-3 flex items-baseline gap-1 text-slate-900 dark:text-white">
                    <span className="fsh-26 font-black tracking-tight">{rp(p.price / months)}</span>
                    <span className="fs-13 text-slate-500 dark:text-slate-400">/bulan</span>
                  </span>
                  <span className="fs-12 text-slate-500 dark:text-slate-400">
                    {months > 1
                      ? `${rp(p.price)} untuk ${monthsLabel(months)}${save ? `, hemat ${save}%` : ''}`
                      : 'Bayar per bulan'}
                  </span>
                  {Number(p.bonus) > 0 && (
                    <span className="mt-3 flex items-center gap-1.5 rounded-2xl bg-amber-50 px-3 py-2 fs-13 font-bold text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                      <Coins size={15} className="shrink-0" /> Bonus {nf(Number(p.bonus))} LSQ
                    </span>
                  )}
                </>
              ) : (
                <span className="mt-3 fs-13 text-slate-500">Belum ada untuk {monthsLabel(months)}</span>
              )}
              <span className="mt-4 block space-y-2">
                {perks(t).map((x) => (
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

/** Perkiraan sisa masa aktif setelah pindah paket (rumus sama dengan applyTierStmt di Worker). */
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
  const to = packageTier(selected);
  const [now] = useState(() => Date.now());
  if (current === 'FREE' || current === to || !expiredAt) return null;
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
      Sisa {Math.floor(days)} hari {TIER_LABEL[current]}-mu tidak hangus. Nilainya jadi sekitar{' '}
      {Math.floor((days * from) / target)} hari {TIER_LABEL[to]}, ditambah {monthsLabel(selected.durationMonths)} yang
      kamu beli.
      {tierRank(to) < tierRank(current) ? ` Fitur ${TIER_LABEL[current]} berhenti begitu pembayaran disetujui.` : ''}
    </p>
  );
}
