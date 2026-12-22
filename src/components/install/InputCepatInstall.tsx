'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Download, Check, ChevronDown } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { InstallAnimation } from '@/components/install/InstallAnimation';
import { useInstallPrompt, detectPlatform, isInAppBrowser, isStandaloneDisplay, type Platform } from '@/lib/pwaInstall';
import { cn } from '@/lib/utils';
import { useTeks } from '@/lib/bahasa/teks';

// Pemasangan Input Cepat HARUS dari halaman /input-cepat: dialog install
// browser selalu memasang aplikasi milik halaman yang sedang dibuka
// (manifest Input Cepat), bukan aplikasi Leosiqra utama.
function InstallBody({ platform }: { platform: Platform }) {
  const { tr } = useTeks();
  const { state, promptInstall } = useInstallPrompt();
  const [showSteps, setShowSteps] = useState(state !== 'available');
  const inApp = isInAppBrowser();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[14px] shadow-md">
          <Image src="/images/ikon/input-cepat-192.png" alt="" fill sizes="48px" className="object-cover" />
        </span>
        <p className="text-sm leading-snug text-slate-600">
          {tr(
            'Pasang Input Cepat di layar utama supaya bisa mencatat transaksi dalam hitungan detik — ikonnya berbeda dari aplikasi Leosiqra, jadi tidak tertukar.',
          )}
        </p>
      </div>
      {inApp && (
        <p className="rounded-2xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">
          {tr('Buka halaman ini di {x} dulu — browser di dalam aplikasi lain tidak bisa memasang aplikasi.', {
            x: platform === 'ios' ? 'Safari' : 'Chrome',
          })}
        </p>
      )}
      {state === 'installed' ? (
        <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-3 text-sm font-bold text-emerald-700">
          <Check size={16} /> {tr('Input Cepat terpasang — buka dari layar utama HP.')}
        </p>
      ) : state === 'available' ? (
        <button
          type="button"
          onClick={() => promptInstall().then((r) => r !== 'accepted' && setShowSteps(true))}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-sm font-black text-white shadow-lg shadow-indigo-600/20 active:scale-[0.99]"
        >
          <Download size={16} /> {tr('Pasang Input Cepat')}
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
      {showSteps && <InstallAnimation platform={platform} app="input-cepat" compact />}
      <p className="text-center fs-11 text-slate-400">
        {tr('Mau aplikasi lengkapnya juga?')}{' '}
        <Link href="/install" className="font-bold text-indigo-600">
          {tr('Pasang Leosiqra')}
        </Link>
      </p>
    </div>
  );
}

export function InputCepatInstall() {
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
    const fromInstallPage = new URLSearchParams(window.location.search).get('install') === '1';
    if (fromInstallPage && !standalone) setOpen(true);
  }, []);

  if (hidden) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mx-auto mt-5 flex items-center gap-2 rounded-full bg-white px-4 py-2 fs-11 font-bold text-slate-500 shadow-sm ring-1 ring-slate-100"
      >
        <span className="relative h-5 w-5 overflow-hidden rounded-md">
          <Image src="/images/ikon/input-cepat-192.png" alt="" fill sizes="20px" className="object-cover" />
        </span>
        {tr('Pasang Input Cepat di layar utama HP')}
      </button>
      <BottomSheet isOpen={open} onClose={() => setOpen(false)} title={tr('Pasang Input Cepat')}>
        <InstallBody platform={platform} />
      </BottomSheet>
    </>
  );
}
