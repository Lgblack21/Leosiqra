'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { APP_BUILD, APP_VERSION, NATIVE_CODE_BASE, PLATFORM_NAMA, type Platform } from '@/lib/version';

export type VersiPlatform = {
  platform: Platform;
  nama: string;
  versi: string;
  label: string;
  isi?: string;
  lama?: boolean;
};

const build = APP_BUILD ? ` · build ${APP_BUILD}` : '';
const webLabel = (p: 'web' | 'pwa'): VersiPlatform => ({
  platform: p,
  nama: PLATFORM_NAMA[p],
  versi: APP_VERSION,
  label: `${PLATFORM_NAMA[p]} ${APP_VERSION}${build}`,
});

export function isPwaStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    nav.standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    false
  );
}

const noopSubscribe = () => () => {};

export function useVersiPlatform(): VersiPlatform {
  const pwa = useSyncExternalStore(
    noopSubscribe,
    () => !Capacitor.isNativePlatform() && isPwaStandalone(),
    () => false,
  );
  const [native, setNative] = useState<VersiPlatform | null>(null);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const platform: Platform = Capacitor.getPlatform() === 'ios' ? 'ios' : 'android';
    const nama = PLATFORM_NAMA[platform];
    const isi = `${APP_VERSION}${build}`;
    let alive = true;
    CapacitorApp.getInfo()
      .then((info) => {
        if (!alive) return;
        const code = Number(info.build);
        const lama = platform === 'android' && Number.isFinite(code) && code > 1 && code < NATIVE_CODE_BASE;
        setNative({
          platform,
          nama,
          versi: info.version,
          label: lama ? `${nama} versi lama (${info.version})` : `${nama} ${info.version}`,
          isi,
          lama,
        });
      })
      .catch(() => alive && setNative({ platform, nama, versi: '', label: nama, isi }));
    return () => {
      alive = false;
    };
  }, []);

  return native ?? webLabel(pwa ? 'pwa' : 'web');
}
