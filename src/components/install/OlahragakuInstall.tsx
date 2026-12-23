'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Download, Check, ChevronDown } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { InstallAnimation } from '@/components/install/InstallAnimation';
import { useInstallPrompt, detectPlatform, isInAppBrowser, isStandaloneDisplay, type Platform } from '@/lib/pwaInstall';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Pemasangan Olahragaku HARUS dari halaman /olahragaku: dialog install browser memasang aplikasi milik
// halaman yang sedang dibuka (manifest Olahragaku), bukan aplikasi Leosiqra utama. Pola sama dengan
// InputCepatInstall. Tidak tampil saat sudah dibuka sebagai aplikasi (standalone).
function InstallBody({ platform }: { platform: Platform }) {
  const { tr } = useTeks();
  const { state, promptInstall } = useInstallPrompt();
  const [showSteps, setShowSteps] = useState(state !== 'available');
  const inApp = isInAppBrowser();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[14px] shadow-md">
          <Image src="/images/ikon/olahragaku-maskable-192.png" alt="" fill sizes="48px" className="object-cover" />
        </span>
        <p className="text-sm leading-snug text-slate-600 dark:text-slate-300">
          {tr('Pasang')} <b>{tr('Olahragaku')}</b>{' '}
          {tr(
            'di layar utama sebagai aplikasi sendiri. Akunnya sama dengan Leosiqra, tapi isinya cuma olahraga, makan, dan timbangan — tidak tercampur dengan keuangan.',
          )}
        </p>
      </div>
      {inApp && (
        <p className="rounded-2xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">
          {tr('Buka halaman ini di {a} dulu — browser di dalam aplikasi lain tidak bisa memasang aplikasi.', {
            a: platform === 'ios' ? 'Safari' : 'Chrome',
          })}
        </p>
      )}
      {state === 'installed' ? (
        <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-3 text-sm font-bold text-emerald-700">
          <Check size={16} /> {tr('Olahragaku terpasang — buka dari layar utama.')}
        </p>
      ) : state === 'available' ? (
        <button
          type="button"
          onClick={() => promptInstall().then((r) => r !== 'accepted' && setShowSteps(true))}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-lime-400 py-3.5 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/20 active:scale-[0.99]"
        >
          <Download size={16} /> {tr('Pasang Olahragaku')}
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => setShowSteps((v) => !v)}
        className="flex w-full items-center justify-center gap-1 text-xs font-bold text-slate-500"
      >
        {showSteps ? tr('Sembunyikan langkah') : tr('Lihat langkah pemasangan')}
        <ChevronDown size={14} className={cn('transition-transform', showSteps && 'rotate-180')} />
      </button>
      {showSteps && <InstallAnimation platform={platform} app="olahragaku" compact />}
    </div>
  );
}

export function OlahragakuInstall() {
  const { tr } = useTeks();
  const [platform, setPlatform] = useState<Platform>('android');
  const [hidden, setHidden] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Hanya bisa dideteksi di browser (halaman diprerender statis).
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deteksi perangkat & mode standalone setelah hydrate
    setPlatform(detectPlatform() === 'ios' ? 'ios' : 'android');
    const standalone = isStandaloneDisplay();
    setHidden(standalone);
    const fromLink = new URLSearchParams(window.location.search).get('install') === '1';
    if (fromLink && !standalone) setOpen(true);
  }, []);

  if (hidden) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mx-auto flex items-center gap-2 rounded-full bg-white px-4 py-2 fs-12 font-bold text-slate-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800"
      >
        <span className="relative h-5 w-5 overflow-hidden rounded-md">
          <Image src="/images/ikon/olahragaku-maskable-192.png" alt="" fill sizes="20px" className="object-cover" />
        </span>
        {tr('Pasang Olahragaku di layar utama')}
      </button>
      <BottomSheet isOpen={open} onClose={() => setOpen(false)} title={tr('Pasang Olahragaku')}>
        <InstallBody platform={platform} />
      </BottomSheet>
    </>
  );
}
