'use client';

import Link from 'next/link';
import { HeaderSlot } from '@/components/Header';
import { FITUR, GOALS, TONE, isNew, type Fitur } from '@/lib/fiturCatalog';
import { useFeatures } from '@/lib/useFeatures';
import { sidebarFeatures } from '@/lib/features';
import { keuanganNav } from '@/lib/navigation';
import { APP_VERSION } from '@/lib/version';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Fitur lainnya: fitur yang belum ada di menu samping, ikon + nama saja, rapi seperti
// menu aplikasi bank, dikelompokkan per tujuan.

const SIDEBAR_KEUANGAN = [...keuanganNav.map((n) => n.href), '/transactions/input'];

function FiturIcon({ f, to }: { f: Fitur; to: string }) {
  const { tr, trBebas } = useTeks();
  const t = TONE[GOALS.find((g) => g.id === f.goal)?.tone ?? 'slate'];
  const Icon = f.icon;
  return (
    <Link
      href={to}
      title={trBebas(f.sub)}
      className="group relative flex flex-col items-center gap-1.5 rounded-2xl px-0.5 py-2 text-center"
    >
      <span
        className={cn(
          'flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-[0_6px_14px_-8px_rgba(15,23,42,0.55)] transition-transform group-hover:-translate-y-0.5 group-hover:scale-105 md:h-[52px] md:w-[52px]',
          t.tile,
        )}
      >
        <Icon size={23} strokeWidth={1.9} />
      </span>
      {isNew(f, APP_VERSION) ? (
        <span className="absolute right-1 top-0 rounded-full bg-gradient-to-r from-fuchsia-500 to-orange-400 px-1.5 py-px fs-9 font-black uppercase text-white">
          {tr('Baru')}
        </span>
      ) : null}
      <span className="line-clamp-2 fs-11.5 font-semibold leading-tight text-slate-700 md:fs-12.5 dark:text-slate-200">
        {trBebas(f.label)}
      </span>
    </Link>
  );
}

export function FiturHub({ variant = 'web' }: { variant?: 'web' | 'app' }) {
  const { tr, trBebas } = useTeks();
  const { active } = useFeatures();
  // Yang sudah ada di menu samping tidak diulang: menu Keuangan, tombol Catat, dan fitur yang tampil di sana.
  const inSidebar = new Set<string>([...SIDEBAR_KEUANGAN, ...sidebarFeatures(active).map((f) => f.href)]);
  const href = (f: Fitur) => (variant === 'app' && f.appHref ? f.appHref : f.href);
  const groups = GOALS.map((g) => ({
    ...g,
    items: FITUR.filter((f) => f.goal === g.id && !inSidebar.has(f.href)),
  })).filter((g) => g.items.length);

  return (
    <div className={cn('mx-auto max-w-4xl pb-14 text-slate-900 dark:text-white', variant === 'app' && 'px-4 pt-2')}>
      <div className="mb-4 flex md:mb-6 items-start justify-between gap-3">
        <div>
          <h1 className="fsh-30 font-black tracking-tight md:fsh-36">{tr('Fitur lainnya')}</h1>
          <p className="fs-14 text-slate-500 dark:text-slate-400">{tr('Fitur yang belum ada di menu samping.')}</p>
        </div>
        {variant === 'web' ? <HeaderSlot /> : null}
      </div>

      {/* Seperti menu aplikasi bank: tiap kelompok satu kartu, ikon 4 kolom. Web: kartu 2 kolom supaya tidak panjang. */}
      <div className="grid gap-3 md:grid-cols-2 md:gap-4">
        {groups.map((g) => (
          <section
            key={g.id}
            className="rounded-[22px] bg-white px-3 pb-2 pt-3.5 ring-1 ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800"
          >
            <h2 className="mb-1 px-2 fs-13 font-black text-slate-800 dark:text-slate-100">{trBebas(g.label)}</h2>
            <div className="grid grid-cols-4">
              {g.items.map((f) => (
                <FiturIcon key={f.key} f={f} to={href(f)} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
