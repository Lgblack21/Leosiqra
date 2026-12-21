'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Home, ListOrdered, Wallet, LayoutGrid } from 'lucide-react';
import { cn } from '@/lib/utils';
import { lightTap } from '@/lib/haptics';

interface TabItem {
  key: string;
  label: string;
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
  { key: 'assets', label: 'Aset', icon: Wallet, href: '/app/wallet' },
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
        'relative flex flex-col items-center gap-0.5 pt-2 pb-1.5 fs-10 font-bold transition-colors',
        active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500',
      )}
    >
      {/* Pil latar ikon aktif meluncur antar tab (shared layout). */}
      <span className="relative flex h-8 w-14 items-center justify-center">
        {active && (
          <motion.span
            layoutId="tab-pill"
            className="absolute inset-0 rounded-full bg-gradient-to-b from-indigo-50 to-indigo-100/70 ring-1 ring-indigo-100 dark:from-indigo-500/20 dark:to-indigo-500/10 dark:ring-indigo-400/20"
            transition={{ type: 'spring', stiffness: 500, damping: 38 }}
          />
        )}
        <motion.span
          animate={{ scale: active ? 1.1 : 1, y: active ? -1 : 0 }}
          whileTap={{ scale: 0.85 }}
          transition={{ type: 'spring', stiffness: 500, damping: 22 }}
          className="relative flex items-center justify-center"
        >
          <Icon size={20} strokeWidth={active ? 2.5 : 2} />
        </motion.span>
      </span>
      {tab.label}
    </Link>
  );
}

export function BottomTabBar() {
  const pathname = usePathname();
  return (
    // Dok mengambang: terpisah dari tepi layar, sudut membulat, kaca buram.
    <nav
      data-bottom-bar
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)]"
    >
      <div className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 rounded-[26px] border border-white/70 bg-white/85 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.28),0_2px_6px_rgba(15,23,42,0.05)] backdrop-blur-xl backdrop-saturate-150 dark:border-white/[0.07] dark:bg-slate-900/85 dark:shadow-[0_12px_32px_-12px_rgba(0,0,0,0.7)]">
        {LEFT.map((t) => (
          <Tab key={t.key} tab={t} pathname={pathname} />
        ))}
        <span aria-hidden />
        {RIGHT.map((t) => (
          <Tab key={t.key} tab={t} pathname={pathname} />
        ))}
      </div>
    </nav>
  );
}
