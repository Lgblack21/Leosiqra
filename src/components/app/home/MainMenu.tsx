'use client';

import Link from 'next/link';
import { BarChart3, LayoutGrid, MessageCircle, PiggyBank, ScanLine, Tags, Target, TrendingUp } from 'lucide-react';
import { lightTap } from '@/lib/haptics';
import { useTeks } from '@/lib/bahasa/teks';

// Menu utama Beranda (8 pintasan, 4 per baris) — ikon berbingkai .app-ikon, warna per fitur.
const ITEMS = [
  {
    icon: MessageCircle,
    label: 'Chat AI',
    href: '/app/assistant/chat',
    color: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400',
  },
  {
    icon: ScanLine,
    label: 'Scan Struk',
    href: '/app/assistant/scan',
    color: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400',
  },
  {
    icon: BarChart3,
    label: 'Statistik',
    href: '/app/statistics',
    color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400',
  },
  {
    icon: Target,
    label: 'Budget',
    href: '/app/budget',
    color: 'bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-400',
  },
  {
    icon: PiggyBank,
    label: 'Tabungan',
    href: '/app/savings',
    color: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
  },
  {
    icon: TrendingUp,
    label: 'Investasi',
    href: '/app/investments',
    color: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
  },
  {
    // Hutang & Piutang tetap ada di Semua fitur (Lainnya).
    icon: Tags,
    label: 'Kategori',
    href: '/app/kategori',
    color: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-500/10 dark:text-fuchsia-400',
  },
  {
    icon: LayoutGrid,
    label: 'Semua fitur',
    href: '/app/more',
    color: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
] as const;

export function MainMenu() {
  const { tr } = useTeks();
  return (
    <section>
      <h2 className="mb-3 px-1 text-sm font-black text-slate-900 dark:text-white">{tr('Menu utama')}</h2>
      <div className="rounded-3xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 py-4">
        <div className="grid grid-cols-4 gap-y-4">
          {ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={lightTap}
                className="app-tekan flex flex-col items-center gap-2 px-1 text-center"
              >
                <span
                  className={`app-ikon flex h-[52px] w-[52px] items-center justify-center rounded-[18px] ${item.color}`}
                >
                  <Icon size={22} strokeWidth={2.1} />
                </span>
                <span className="fs-11 font-bold leading-tight text-slate-700 dark:text-slate-300">
                  {tr(item.label)}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
