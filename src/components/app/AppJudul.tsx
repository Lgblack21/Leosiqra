'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { usePitaColor } from '@/components/app/AppTopBand';
import { lightTap } from '@/lib/haptics';
import { useTombolKembali } from '@/lib/tombolKembali';
import { useTeks } from '@/lib/bahasa/teks';
import { cn } from '@/lib/utils';

export function AppJudul({
  judul,
  keterangan,
  aksi,
  kembali,
  className,
}: {
  judul: string;
  keterangan?: string;
  aksi?: ReactNode;
  kembali?: () => void;
  className?: string;
}) {
  const { tr } = useTeks();
  const router = useRouter();
  const color = usePitaColor();
  const { setBarOverride } = useTheme();
  useEffect(() => {
    setBarOverride(color);
    return () => setBarOverride(null);
  }, [color, setBarOverride]);
  useTombolKembali(Boolean(kembali), () => kembali?.());

  const mundur = () => {
    lightTap();
    if (kembali) kembali();
    else if (window.history.length > 1) router.back();
    else router.replace('/app/more');
  };

  return (
    <header
      style={{ backgroundColor: color }}
      className={cn(
        'app-pita sticky top-0 z-20 -mt-8 ml-[calc(50%-50vw)] w-screen overflow-hidden rounded-b-[22px] pb-3.5 pt-[calc(env(safe-area-inset-top)+12px)] text-white',
        className,
      )}
    >
      <div className="relative z-[1] mx-auto flex min-h-10 max-w-md items-center gap-3 px-5">
        <button
          type="button"
          onClick={mundur}
          aria-label={tr('Kembali')}
          className="app-tekan -ml-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15"
        >
          <ChevronLeft size={21} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-extrabold leading-tight">{judul}</h1>
          {keterangan ? <p className="mt-0.5 fs-11.5 leading-snug text-white/75">{keterangan}</p> : null}
        </div>
        {aksi ? <div className="flex shrink-0 items-center gap-2">{aksi}</div> : null}
      </div>
    </header>
  );
}

export function AksiJudul({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={() => {
        lightTap();
        onClick();
      }}
      className="app-tekan flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-extrabold text-slate-900"
    >
      {children}
    </button>
  );
}
