'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { applyBarColor } from '@/lib/themeColor';
import { cn } from '@/lib/utils';

// Warna CSS apa pun (termasuk oklch dari tema) → #rrggbb untuk <meta theme-color>.
const toHex = (color: string): string => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const ctx = cv.getContext('2d');
  if (!ctx) return color;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/**
 * Pita kepala berwarna di atas halaman tab /app (pola aplikasi bank): judul + tombol di kanan,
 * isi tambahan (saldo, bulan) di bawahnya. Bilah status HP ikut warna pita selama halaman ini
 * terbuka, lalu kembali ke warna latar saat pindah halaman.
 */
export function AppTopBand({
  title,
  actions,
  children,
  className,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const { resolvedTheme, barColor } = useTheme();

  useEffect(() => {
    // rAF: jalan setelah efek ThemeProvider (yang juga memasang warna bilah) di commit yang sama.
    const id = requestAnimationFrame(() => {
      if (ref.current) applyBarColor(toHex(getComputedStyle(ref.current).backgroundColor));
    });
    return () => {
      cancelAnimationFrame(id);
      if (barColor) applyBarColor(barColor);
    };
  }, [resolvedTheme, barColor]);

  return (
    <header
      ref={ref}
      className={cn(
        'app-pita relative overflow-hidden bg-indigo-700 text-white dark:bg-slate-900',
        'pt-[calc(env(safe-area-inset-top)+18px)] pb-12',
        className,
      )}
    >
      <div className="relative mx-auto max-w-md px-5">
        {(title || actions) && (
          <div className="flex min-h-10 items-center justify-between gap-3">
            {typeof title === 'string' ? <h1 className="truncate text-xl font-black">{title}</h1> : title}
            {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
          </div>
        )}
        {children}
      </div>
    </header>
  );
}

/** Lembar isi yang menumpuk di atas pita (sudut atas membulat). */
export function AppSheet({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="app-lembar relative -mt-7 min-h-[60vh] rounded-t-[28px]">
      <div className={cn('mx-auto max-w-md px-5 pt-6', className)}>{children}</div>
    </div>
  );
}
