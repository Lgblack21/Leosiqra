'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '@/context/ThemeContext';
import { useTombolKembali } from '@/lib/tombolKembali';

export function LembarLibur({
  label,
  variant,
  onClose,
  children,
}: {
  label: string;
  variant: 'web' | 'app';
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { resolvedTheme } = useTheme();
  useTombolKembali(true, onClose);
  useEffect(() => {
    const sebelum = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = sebelum;
    };
  }, []);
  useEffect(() => {
    const tekan = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', tekan);
    return () => window.removeEventListener('keydown', tekan);
  }, [onClose]);
  const lembar = (
    <div
      className="fixed inset-0 z-[70] !m-0 flex items-end justify-center bg-black/50 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-[#f6f7fb] text-slate-900 sm:max-w-lg sm:rounded-[28px] dark:bg-slate-950 dark:text-white"
      >
        {children}
      </div>
    </div>
  );
  return variant === 'app'
    ? createPortal(<div className={resolvedTheme === 'dark' ? 'dark' : undefined}>{lembar}</div>, document.body)
    : lembar;
}
