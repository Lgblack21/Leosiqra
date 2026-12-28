'use client';

import Link from 'next/link';
import { Bell } from 'lucide-react';
import { lightTap } from '@/lib/haptics';
import { useNotifications } from '@/components/notifications/NotificationList';
import { useTeks } from '@/lib/bahasa/teks';

// Lonceng di Beranda /app → /app/notifikasi. Angka belum dibaca dimuat saat
// Beranda dibuka & saat aplikasi aktif lagi (tanpa polling).
export function NotificationButton() {
  const { tr } = useTeks();
  const { unread } = useNotifications();
  return (
    <Link
      href="/app/notifikasi"
      onClick={lightTap}
      aria-label={unread ? tr('Notifikasi, {n} belum dibaca', { n: unread }) : tr('Notifikasi')}
      className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25 active:scale-95 transition-transform"
    >
      <Bell size={16} />
      {unread > 0 && (
        <span className="absolute -right-1 -top-1 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 fs-9 font-bold text-white ring-2 ring-indigo-700 dark:ring-slate-900">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </Link>
  );
}
