'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Loader2, LogOut, UserPlus } from 'lucide-react';
import { useTeks } from '@/lib/bahasa/teks';
import { ruteDemo, type KendaliDemo } from '@/lib/demo/sesi';
import { cn } from '@/lib/utils';

// Halaman layar penuh punya bilah menu sendiri di tengah bawah, jadi penanda pindah ke kiri.
const LAYAR_PENUH = /^\/(app|olahragaku|investment|ladang|usahaku|fokus|cerita|sehat|olahraga|stiker|teduh)(\/|$)/;

/** Penanda "ini demo" + tombol keluar. Pindah ke halaman di luar aplikasi juga mengakhiri demo. */
export default function BilahDemo() {
  const pathname = usePathname() ?? '';
  const { tr } = useTeks(true);
  const [demo, setDemo] = useState<KendaliDemo | null>(null);
  const [status, setStatus] = useState<'siapkan' | 'siap' | 'gagal'>('siapkan');

  useEffect(() => {
    const d = window.__demoLeosiqra;
    if (!d) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hanya diketahui di browser, setelah hydrate
    setDemo(d);
    d.siap.then(
      () => setStatus('siap'),
      () => setStatus('gagal'),
    );
  }, []);
  useEffect(() => {
    if (demo && !ruteDemo(pathname)) demo.keluar(window.location.pathname + window.location.search);
  }, [demo, pathname]);

  if (!demo) return null;
  const kiri = LAYAR_PENUH.test(pathname);
  return (
    <div
      role="status"
      className={cn(
        // HP: kecil di kiri, di atas tab bawah, supaya kepala halaman dan tombol Catat tidak tertutup.
        'pointer-events-none fixed bottom-[calc(env(safe-area-inset-bottom)+88px)] left-3 z-[35] flex print:hidden',
        /\/usahaku(\/|$)/.test(pathname) && 'z-[41]', // sidebar toko = z-40
        'lg:bottom-4',
        !kiri && 'lg:inset-x-0 lg:justify-center',
      )}
    >
      <div className={cn(
          'pointer-events-auto flex items-center gap-1 rounded-full bg-[#071b59] p-1 text-white shadow-[0_12px_30px_-10px_rgba(7,27,89,0.7)] ring-1 ring-white/15',
          status === 'siap' ? 'lg:pl-3.5' : 'pl-3.5',
        )}>
        {status === 'siapkan' && <Loader2 size={14} aria-hidden className="mr-1 animate-spin" />}
        <span className={cn('mr-1.5 whitespace-nowrap fs-12 font-bold', status === 'siap' && 'max-lg:sr-only')}>
          {status === 'siapkan' ? tr('Menyiapkan data contoh…') : status === 'gagal' ? tr('Demo gagal dibuka') : tr('Demo, data contoh')}
        </span>
        <button
          type="button"
          onClick={() => demo.keluar('/auth/register')}
          className={cn('hidden min-h-9 items-center gap-1.5 rounded-full px-3 fs-12 font-bold hover:bg-white/10', !kiri && 'lg:inline-flex')}
        >
          <UserPlus size={14} aria-hidden /> {tr('Daftar Gratis')}
        </button>
        <button
          type="button"
          onClick={() => demo.keluar('/contoh')}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3 fs-12 font-bold text-[#071b59] hover:bg-[#eff4fc]"
        >
          <LogOut size={14} aria-hidden /> {tr('Keluar demo')}
        </button>
      </div>
    </div>
  );
}
