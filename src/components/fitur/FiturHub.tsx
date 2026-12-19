'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Bot,
  Compass,
  HeartPulse,
  LayoutGrid,
  LifeBuoy,
  NotebookPen,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Store,
  X,
  type LucideIcon,
} from 'lucide-react';
import { HeaderSlot } from '@/components/Header';
import { LeoBadge } from '@/components/ai/LeoGuide';
import { OPEN_PALETTE_EVENT } from '@/components/fitur/CommandPalette';
import { useFiturStatus, type Saran, type Status } from '@/components/fitur/useFiturStatus';
import { FITUR, GOALS, TONE, isNew, type Fitur, type GoalId } from '@/lib/fiturCatalog';
import { useFeatures } from '@/lib/useFeatures';
import { usePlan } from '@/lib/usePlan';
import { sidebarFeatures } from '@/lib/features';
import { keuanganNav } from '@/lib/navigation';
import { openSettings } from '@/lib/settingsPanel';
import { APP_VERSION } from '@/lib/version';
import { cn } from '@/lib/utils';

// Fitur lainnya: fitur yang belum ada di menu samping, dikelompokkan per tujuan.
// Hero gelap (cari + saring per tujuan + "Untukmu hari ini"), lalu tiap tujuan satu baris:
// judul di kiri, kartu fitur di kanan. Baris kedua kartu = status dari data user (kalau ada).

const SIDEBAR_KEUANGAN = [...keuanganNav.map((n) => n.href), '/transactions/input'];

const GOAL_ICON: Record<GoalId, LucideIcon> = {
  catat: NotebookPen,
  harta: Sprout,
  rencana: Compass,
  hidup: HeartPulse,
  usaha: Store,
  leo: Bot,
  bantuan: LifeBuoy,
};

// Warna titik di pil tujuan (hero gelap) & garis aksen kartu.
const DOT: Record<string, string> = {
  sky: 'bg-sky-400',
  emerald: 'bg-emerald-400',
  violet: 'bg-violet-400',
  rose: 'bg-rose-400',
  amber: 'bg-amber-400',
  indigo: 'bg-indigo-400',
  slate: 'bg-slate-400',
};

const toneText = (s?: Status) =>
  s?.tone === 'good'
    ? 'text-emerald-600 dark:text-emerald-400'
    : s?.tone === 'warn'
      ? 'text-amber-600 dark:text-amber-400'
      : s?.tone === 'bad'
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-slate-500 dark:text-slate-400';

const toneDot = (s?: Status) =>
  s?.tone === 'good'
    ? 'bg-emerald-500'
    : s?.tone === 'warn'
      ? 'bg-amber-500'
      : s?.tone === 'bad'
        ? 'bg-rose-500'
        : 'bg-slate-300 dark:bg-slate-600';

function Spark({ data }: { data: number[] }) {
  const max = Math.max(...data, 1);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${28 - (v / max) * 24}`).join(' ');
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-7 w-full" aria-hidden>
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Badges({ f, showPro }: { f: Fitur; showPro: boolean }) {
  return (
    <>
      {isNew(f, APP_VERSION) ? (
        <span className="shrink-0 rounded-full bg-gradient-to-r from-fuchsia-500 to-orange-400 px-2 py-0.5 fs-9.5 font-black uppercase tracking-wider text-white">
          Baru
        </span>
      ) : null}
      {showPro && f.pro ? (
        <span
          title={f.pro}
          className="shrink-0 rounded-md bg-gradient-to-r from-violet-500 to-fuchsia-500 px-1.5 py-0.5 fs-9.5 font-black tracking-wider text-white"
        >
          PRO
        </span>
      ) : null}
    </>
  );
}

function FiturCard({ f, s, to, showPro }: { f: Fitur; s?: Status; to: string; showPro: boolean }) {
  const tone = GOALS.find((g) => g.id === f.goal)?.tone ?? 'slate';
  const t = TONE[tone];
  const Icon = f.icon;
  return (
    <Link
      href={to}
      className={cn(
        'group relative flex items-center gap-3.5 overflow-hidden rounded-[20px] bg-white p-3 ring-1 ring-slate-200/70 transition duration-200 sm:flex-col sm:items-stretch sm:gap-0 sm:rounded-[22px] sm:p-4',
        'hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-18px_rgba(15,23,42,0.35)] hover:ring-slate-300',
        'dark:bg-slate-900 dark:ring-slate-800 dark:hover:ring-slate-700',
      )}
    >
      {/* Cahaya warna tujuan di pojok, makin terang saat disorot. */}
      <span
        className={cn(
          'pointer-events-none absolute -right-10 -top-10 hidden h-28 w-28 rounded-full bg-gradient-to-br opacity-[0.12] blur-2xl transition-opacity group-hover:opacity-30 sm:block',
          t.tile,
        )}
      />
      <span className="relative flex shrink-0 items-start gap-2">
        <span
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br text-white shadow-[0_8px_18px_-10px_rgba(15,23,42,0.6)] transition-transform group-hover:scale-105 sm:h-12 sm:w-12 sm:rounded-[15px]',
            t.tile,
          )}
        >
          <Icon size={21} strokeWidth={2} />
        </span>
        <span className="ml-auto hidden items-center gap-1.5 sm:flex">
          <Badges f={f} showPro={showPro} />
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-400 transition group-hover:bg-slate-900 group-hover:text-white dark:bg-slate-800 dark:group-hover:bg-white dark:group-hover:text-slate-900">
            <ArrowUpRight size={16} />
          </span>
        </span>
      </span>
      <span className="relative min-w-0 flex-1 sm:flex sm:flex-col">
        <span className="flex items-center gap-1.5 sm:mt-3.5">
          <span className="truncate fs-15 font-black leading-tight text-slate-900 sm:fs-16 dark:text-white">
            {f.label}
          </span>
          <span className="flex items-center gap-1.5 sm:hidden">
            <Badges f={f} showPro={showPro} />
          </span>
        </span>
        <span
          className={cn(
            'mt-0.5 block truncate fs-13',
            s ? toneText(s) : 'text-slate-500 dark:text-slate-400',
            'sm:hidden',
          )}
        >
          {s?.text ?? f.sub}
        </span>
        <span className="mt-0.5 hidden truncate fs-13 text-slate-500 sm:block dark:text-slate-400">{f.sub}</span>
        {s ? (
          <span className="mt-auto hidden pt-3 sm:block">
            {s.spark ? (
              <span className={cn('mb-1 block', t.text)}>
                <Spark data={s.spark} />
              </span>
            ) : null}
            {typeof s.progress === 'number' ? (
              <span className="mb-2 block h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <span
                  className={cn('block h-full rounded-full bg-gradient-to-r', t.tile)}
                  style={{ width: `${Math.round(Math.min(1, Math.max(0, s.progress)) * 100)}%` }}
                />
              </span>
            ) : null}
            <span
              className={cn(
                'flex items-center gap-1.5 border-t border-slate-100 pt-2.5 fs-12.5 font-semibold dark:border-slate-800',
                toneText(s),
              )}
            >
              <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', toneDot(s))} />
              <span className="truncate">{s.text}</span>
            </span>
          </span>
        ) : null}
      </span>
      <ArrowUpRight size={16} className="relative shrink-0 text-slate-300 sm:hidden dark:text-slate-600" />
    </Link>
  );
}

function SaranCard({ s }: { s: Saran }) {
  return (
    <Link
      href={s.href}
      className="group flex items-start gap-3 rounded-[18px] bg-white/[.07] p-3.5 ring-1 ring-white/10 transition hover:bg-white/[.12]"
    >
      <span
        className={cn(
          'mt-1 h-8 w-1.5 shrink-0 rounded-full',
          s.tone === 'warn' ? 'bg-amber-300' : s.tone === 'good' ? 'bg-emerald-300' : 'bg-sky-300',
        )}
      />
      <span className="min-w-0 flex-1">
        <span className="block fs-14 font-black">{s.title}</span>
        <span className="mt-0.5 block fs-12.5 leading-snug text-white/65">{s.text}</span>
      </span>
      <ArrowUpRight size={16} className="mt-0.5 shrink-0 text-white/40 transition group-hover:text-white" />
    </Link>
  );
}

export function FiturHub({ variant = 'web' }: { variant?: 'web' | 'app' }) {
  const { status, saran } = useFiturStatus();
  const { active } = useFeatures();
  const isPro = usePlan();
  const [q, setQ] = useState('');
  const [goal, setGoal] = useState<GoalId | 'semua'>('semua');

  // Yang sudah ada di menu samping tidak diulang: menu Keuangan, tombol Catat, dan fitur yang tampil di sana.
  const all = useMemo(() => {
    const inSidebar = new Set<string>([...SIDEBAR_KEUANGAN, ...sidebarFeatures(active).map((f) => f.href)]);
    return FITUR.filter((f) => !inSidebar.has(f.href));
  }, [active]);

  const term = q.trim().toLowerCase();
  const match = (f: Fitur) => !term || `${f.label} ${f.sub} ${f.keywords ?? ''}`.toLowerCase().includes(term);
  const goals = GOALS.map((g) => ({ ...g, items: all.filter((f) => f.goal === g.id) })).filter((g) => g.items.length);
  const shown = goals
    .filter((g) => goal === 'semua' || g.id === goal)
    .map((g) => ({ ...g, items: g.items.filter(match) }))
    .filter((g) => g.items.length);

  const href = (f: Fitur) => (variant === 'app' && f.appHref ? f.appHref : f.href);
  const openPalette = () => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));

  return (
    <div className={cn('mx-auto max-w-6xl pb-14 text-slate-900 dark:text-white', variant === 'app' && 'px-4 pt-2')}>
      {/* Hero */}
      <section className="web-keep relative overflow-hidden rounded-[30px] bg-slate-950 p-5 text-white shadow-[0_24px_60px_-30px_rgba(2,6,23,0.8)] sm:p-7">
        <div className="pointer-events-none absolute -left-24 -top-28 h-72 w-72 rounded-full bg-gradient-to-br from-indigo-500/40 to-sky-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-10 h-72 w-72 rounded-full bg-gradient-to-br from-fuchsia-500/30 to-orange-400/25 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '22px 22px',
          }}
        />

        <div className="relative grid gap-6 xl:grid-cols-[1fr_340px] xl:items-start">
          <div className="min-w-0">
            <div className="flex items-start justify-between gap-3">
              <p className="flex items-center gap-2 fs-11.5 font-black uppercase tracking-[0.2em] text-sky-300">
                <LayoutGrid size={13} /> Semua fitur
              </p>
              {variant === 'web' ? <HeaderSlot className="xl:hidden" /> : null}
            </div>
            <h1 className="mt-2 fsh-32 font-black tracking-tight md:fsh-42">Fitur lainnya</h1>
            <p className="mt-1.5 max-w-xl fs-14.5 leading-relaxed text-white/65">
              {all.length} fitur yang belum ada di menu samping, dikelompokkan per tujuan. Pilih yang kamu butuhkan hari
              ini.
            </p>

            <div className="mt-5 flex items-center gap-2">
              <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-2xl bg-white/[.08] px-4 ring-1 ring-white/15 transition focus-within:bg-white/[.12] focus-within:ring-sky-300/60">
                <Search size={18} className="shrink-0 text-white/50" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Cari di halaman ini…"
                  className="min-w-0 flex-1 bg-transparent fs-14.5 font-semibold text-white outline-none placeholder:font-medium placeholder:text-white/40"
                />
                {q ? (
                  <button
                    type="button"
                    onClick={() => setQ('')}
                    aria-label="Hapus pencarian"
                    className="rounded-full p-1 text-white/50 hover:bg-white/10 hover:text-white"
                  >
                    <X size={15} />
                  </button>
                ) : null}
              </label>
              <button
                type="button"
                onClick={openPalette}
                title="Cari semua fitur, termasuk yang di menu samping"
                className="hidden h-12 shrink-0 items-center gap-2 rounded-2xl bg-[#fff] px-4 fs-13 font-black text-[#0f172a] transition hover:bg-[#e0f2fe] sm:flex"
              >
                <Sparkles size={15} /> Cari semua
                <kbd className="rounded-md bg-[#f1f5f9] px-1.5 py-0.5 font-mono fs-10.5 font-bold text-[#64748b]">
                  Ctrl K
                </kbd>
              </button>
            </div>

            {/* Saring per tujuan */}
            <div className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
              {[
                { id: 'semua' as const, label: 'Semua', tone: '', n: all.length },
                ...goals.map((g) => ({ id: g.id, label: g.label, tone: g.tone, n: g.items.length })),
              ].map((c) => {
                const on = goal === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setGoal(c.id)}
                    aria-pressed={on}
                    className={cn(
                      'flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 fs-13 font-bold transition',
                      on
                        ? 'bg-[#fff] text-[#0f172a]'
                        : 'bg-white/[.07] text-white/75 ring-1 ring-white/10 hover:bg-white/[.12]',
                    )}
                  >
                    {c.tone ? <span className={cn('h-2 w-2 rounded-full', DOT[c.tone])} /> : null}
                    {c.label}
                    <span className={cn('fs-11.5 font-black', on ? 'text-[#94a3b8]' : 'text-white/40')}>{c.n}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Untukmu hari ini */}
          {saran.length ? (
            <div className="min-w-0">
              <div className="mb-2.5 flex items-center gap-2.5">
                <LeoBadge topic="investasi" size={36} />
                <p className="flex items-center gap-1.5 fs-11.5 font-black uppercase tracking-[0.18em] text-amber-300">
                  <Sparkles size={12} /> Untukmu hari ini
                </p>
                {variant === 'web' ? <HeaderSlot className="ml-auto hidden xl:flex" /> : null}
              </div>
              <div className="space-y-2">
                {saran.map((s) => (
                  <SaranCard key={s.key + s.title} s={s} />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Daftar per tujuan */}
      <div className="mt-8 space-y-9">
        {shown.map((g) => {
          const t = TONE[g.tone];
          const GIcon = GOAL_ICON[g.id];
          return (
            <section key={g.id} id={`tujuan-${g.id}`} className="grid gap-4 xl:grid-cols-[220px_1fr] xl:gap-6">
              <div className="flex items-center gap-3 xl:sticky xl:top-6 xl:block xl:self-start">
                <span
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl xl:mb-3 xl:h-12 xl:w-12',
                    t.soft,
                    t.text,
                  )}
                >
                  <GIcon size={21} />
                </span>
                <div className="min-w-0">
                  <h2 className="flex items-center gap-2 fs-18 font-black tracking-tight">
                    {g.label}
                    <span className={cn('rounded-full px-2 py-px fs-11.5 font-black', t.soft, t.text)}>
                      {g.items.length}
                    </span>
                  </h2>
                  <p className="fs-13 leading-snug text-slate-500 dark:text-slate-400">{g.sub}</p>
                </div>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
                {g.items.map((f) => (
                  <FiturCard key={f.key} f={f} s={status[f.key]} to={href(f)} showPro={isPro === false} />
                ))}
              </div>
            </section>
          );
        })}

        {!shown.length ? (
          <div className="rounded-[24px] bg-white px-6 py-10 text-center ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800">
            <p className="fs-16 font-black">Tidak ada fitur yang cocok</p>
            <p className="mx-auto mt-1 max-w-sm fs-13.5 text-slate-500 dark:text-slate-400">
              Halaman ini hanya berisi fitur di luar menu samping. Coba cari di semua fitur.
            </p>
            <button
              type="button"
              onClick={openPalette}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-slate-900 px-4 fs-13 font-bold text-white dark:bg-white dark:text-slate-900"
            >
              <Search size={15} /> Cari semua fitur
            </button>
          </div>
        ) : null}
      </div>

      {/* Atur menu samping */}
      {variant === 'web' ? (
        <button
          type="button"
          onClick={() => openSettings('fitur')}
          className="group mt-10 flex w-full items-center gap-4 rounded-[24px] bg-gradient-to-r from-indigo-50 via-violet-50 to-fuchsia-50 p-4 text-left ring-1 ring-indigo-100 transition hover:ring-indigo-200 sm:p-5 dark:from-indigo-500/10 dark:via-violet-500/10 dark:to-fuchsia-500/10 dark:ring-indigo-500/20"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
            <SlidersHorizontal size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block fs-15 font-black">Sering pakai salah satunya?</span>
            <span className="block fs-13 text-slate-500 dark:text-slate-400">
              Pasang di menu samping supaya sekali klik. Atur di Pengaturan, Fitur.
            </span>
          </span>
          <span className="hidden shrink-0 items-center gap-1 rounded-full bg-white px-3.5 py-2 fs-13 font-bold text-indigo-600 shadow-sm transition group-hover:bg-indigo-600 group-hover:text-white sm:flex dark:bg-slate-900 dark:text-indigo-300">
            Atur menu <ArrowUpRight size={14} />
          </span>
        </button>
      ) : null}
    </div>
  );
}
