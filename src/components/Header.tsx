'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { InboxButton } from '@/components/InboxButton';
import { NotificationBell } from '@/components/NotificationBell';
import { keuanganNav } from '@/lib/navigation';
import { useTeks } from '@/lib/bahasa/teks';

interface HeaderProps {
  onMenuClick?: () => void;
}

export const HeaderSlot = ({ className }: { className?: string }) => (
  <span data-header-slot className={`flex shrink-0 items-center gap-1.5 print:hidden ${className ?? ''}`} />
);

const KEUANGAN_PREFIXES = keuanganNav.map((n) => n.href.split('/').slice(0, 3).join('/'));
const isKeuanganPage = (path: string | null) =>
  !!path && KEUANGAN_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));

export const Header = ({ onMenuClick }: HeaderProps) => {
  const { tr } = useTeks();
  const pathname = usePathname();
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const find = () =>
      setSlot(
        [...document.querySelectorAll<HTMLElement>('[data-header-slot]')].find(
          (el) => el.getClientRects().length > 0,
        ) ?? null,
      );
    find();
    const mo = new MutationObserver(find);
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', find);
    return () => {
      mo.disconnect();
      window.removeEventListener('resize', find);
    };
  }, [pathname]);

  const menu = (
    <button
      type="button"
      onClick={onMenuClick}
      aria-label={tr('Buka menu')}
      className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 md:hidden"
    >
      <Menu size={22} />
    </button>
  );

  const icons = isKeuanganPage(pathname);
  if (slot)
    return createPortal(
      <>
        {icons && (
          <>
            <InboxButton />
            <NotificationBell />
          </>
        )}
        {menu}
      </>,
      slot,
    );

  return (
    <header
      className={`flex items-center justify-between gap-3 px-4 pt-3 md:justify-end md:px-8 md:pt-4 print:hidden ${icons ? '' : 'md:hidden'}`}
    >
      {menu}
      {icons && (
        <span className="flex items-center gap-1.5">
          <InboxButton />
          <NotificationBell />
        </span>
      )}
    </header>
  );
};
