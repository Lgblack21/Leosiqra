'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { appHrefFor } from '@/lib/appUrl';

/**
 * Tautan ke halaman web member yang diketuk di tampilan HP (komponen bersama dengan
 * web, mis. "Lihat halaman Anggaran" → /budget) dibelokkan ke versi /app-nya.
 * Capture di window supaya jalan sebelum handler <Link> milik Next. Rute yang belum
 * punya versi HP (lihat daftar di lib/appUrl) dibiarkan ke web.
 */
export function useAppLinkGuard(enabled: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!enabled) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      const next = appHrefFor(url.pathname + url.search + url.hash);
      if (!next) return;
      e.preventDefault();
      e.stopPropagation();
      router.push(next);
    };
    window.addEventListener('click', onClick, true);
    return () => window.removeEventListener('click', onClick, true);
  }, [enabled, router]);
}
