'use client';

import { useEffect, type ReactNode } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { useTema } from '@/lib/tema';
import { cn } from '@/lib/utils';

/** Warna pita kepala & bilah bawah aplikasi HP untuk tema + mode aktif. */
export function usePitaColor() {
  const { info } = useTema();
  const { resolvedTheme } = useTheme();
  return info.pita[resolvedTheme];
}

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
  const color = usePitaColor();
  const { setBarOverride } = useTheme();
  // Bilah status HP = warna pita yang sama persis (hex dari lib/tema), lewat ThemeProvider.
  useEffect(() => {
    setBarOverride(color);
    return () => setBarOverride(null);
  }, [color, setBarOverride]);

  return (
    <header
      style={{ backgroundColor: color }}
      className={cn(
        'app-pita relative overflow-hidden text-white',
        'pt-[calc(env(safe-area-inset-top)+18px)] pb-12',
        className,
      )}
    >
      {/* Garis lengkung tipis — sedikit saja, supaya pita terasa hidup tanpa ramai. */}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 400 300"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M-20 150 C 90 90, 210 210, 420 110"
          stroke="white"
          strokeOpacity="0.16"
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M-20 205 C 120 150, 250 260, 420 175"
          stroke="white"
          strokeOpacity="0.09"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M200 -10 C 260 60, 330 70, 420 40"
          stroke="white"
          strokeOpacity="0.12"
          strokeWidth="1"
          strokeDasharray="2 6"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="relative mx-auto max-w-md px-5">
        {(title || actions) && (
          <div className="flex min-h-10 items-center justify-between gap-3">
            {typeof title === 'string' ? <h1 className="truncate text-lg font-extrabold">{title}</h1> : title}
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
    <div className="app-lembar relative -mt-7 min-h-[60vh] overflow-hidden rounded-t-[28px]">
      {/* Dua garis tipis warna tema di latar lembar (jarang, hanya di bagian atas). */}
      <svg
        aria-hidden
        className="app-garis pointer-events-none absolute inset-x-0 top-0 h-[1100px] w-full"
        viewBox="0 0 400 1100"
        preserveAspectRatio="none"
        fill="none"
      >
        <path d="M-30 260 C 120 170, 260 420, 430 300" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
        <path
          d="M-30 820 C 140 700, 240 980, 430 860"
          strokeWidth="1"
          strokeDasharray="3 7"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className={cn('relative mx-auto max-w-md px-5 pt-6', className)}>{children}</div>
    </div>
  );
}
