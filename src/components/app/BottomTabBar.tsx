'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Home, ListOrdered, Wallet, LayoutGrid } from 'lucide-react';
import { cn } from '@/lib/utils';
import { lightTap } from '@/lib/haptics';
import { useTeks, type Teks } from '@/lib/bahasa/teks';
import { usePitaColor } from '@/components/app/AppTopBand';

interface TabItem {
  key: string;
  label: Teks;
  icon: React.ElementType;
  href: string;
  /** Rute lain yang membuat tab ini aktif (halaman di dalam menu tab tsb). */
  also?: string[];
}

// 4 tab + tombol + (Fab) di tengah — kolom ke-3 sengaja kosong untuk Fab.
const LEFT: TabItem[] = [
  { key: 'home', label: 'Beranda', icon: Home, href: '/app' },
  { key: 'transactions', label: 'Transaksi', icon: ListOrdered, href: '/app/transactions' },
];
const RIGHT: TabItem[] = [
  { key: 'assets', label: 'Rekening', icon: Wallet, href: '/app/wallet' },
  {
    key: 'more',
    label: 'Lainnya',
    icon: LayoutGrid,
    href: '/app/more',
    also: [
      '/app/statistics',
      '/app/profile',
      '/app/debts',
      '/app/savings',
      '/app/barangku',
      '/app/langganan',
      '/app/ladang',
      '/app/koleksi',
      '/app/cards',
      '/app/budget',
      '/app/recurring',
      '/app/investments',
    ],
  },
];

function Tab({ tab, pathname }: { tab: TabItem; pathname: string }) {
  const { tr } = useTeks();
  const Icon = tab.icon;
  const active =
    tab.href === '/app'
      ? pathname === '/app'
      : pathname.startsWith(tab.href) || Boolean(tab.also?.some((p) => pathname.startsWith(p)));
  return (
    <Link
      href={tab.href}
      onClick={lightTap}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative flex flex-col items-center gap-1 pt-3 pb-2 fs-10.5 font-bold transition-colors',
        active ? 'text-white' : 'text-white/55',
      )}
    >
      <span className="relative flex h-8 w-12 items-center justify-center">
        {/* Kilau di belakang ikon aktif, meluncur antar tab (shared layout). */}
        {active && (
          <motion.span
            layoutId="tab-pill"
            className="absolute inset-0 rounded-2xl bg-white/15 ring-1 ring-white/20"
            transition={{ type: 'spring', stiffness: 500, damping: 38 }}
          />
        )}
        <motion.span
          animate={{ scale: active ? 1.08 : 1, y: active ? -1 : 0 }}
          whileTap={{ scale: 0.85 }}
          transition={{ type: 'spring', stiffness: 500, damping: 22 }}
          className="relative flex items-center justify-center"
        >
          <Icon size={21} strokeWidth={active ? 2.4 : 2} fill={active ? 'currentColor' : 'none'} fillOpacity={0.18} />
        </motion.span>
      </span>
      {tr(tab.label)}
    </Link>
  );
}

export function BottomTabBar() {
  const { tr } = useTeks();
  const pathname = usePathname();
  const color = usePitaColor();
  return (
    // Bilah bawah berwarna penuh dengan sudut atas membulat (pola aplikasi bank); tombol + di tengah.
    <nav
      data-bottom-bar
      style={{ backgroundColor: color }}
      className="fixed inset-x-0 bottom-0 z-30 rounded-t-[26px] pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_-12px_rgba(15,23,42,0.3)] dark:ring-1 dark:ring-white/[0.06]"
    >
      <div className="mx-auto grid max-w-md grid-cols-5">
        {LEFT.map((t) => (
          <Tab key={t.key} tab={t} pathname={pathname} />
        ))}
        <span aria-hidden className="flex items-end justify-center pb-2 fs-10.5 font-bold text-white/80">
          {tr('Catat')}
        </span>
        {RIGHT.map((t) => (
          <Tab key={t.key} tab={t} pathname={pathname} />
        ))}
      </div>
    </nav>
  );
}
