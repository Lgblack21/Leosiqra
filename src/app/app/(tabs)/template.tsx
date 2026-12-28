'use client';

import { usePathname } from 'next/navigation';

const TAB_UTAMA = new Set(['/app', '/app/transactions', '/app/wallet', '/app/more']);

export default function TabsTemplate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  return <div className={TAB_UTAMA.has(path) ? undefined : 'tab-enter'}>{children}</div>;
}
