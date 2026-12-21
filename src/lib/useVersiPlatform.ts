'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { APP_BUILD, APP_VERSION, NATIVE_CODE_BASE, PLATFORM_NAMA, type Platform } from '@/lib/version';

// Versi yang muncul ke user, sesuai cara dia membuka Leosiqra:
//   browser biasa      → "Web 4.13.0 · build 283"
//   PWA terpasang      → "PWA 4.13.0 · build 283"
//   APK / Play Store   → "Android 1.0.0"  (isi tampilan tetap ikut web 4.13.0)
//   App Store          → "iOS 1.0.0"
// Prerender/hidrasi selalu mulai sebagai "Web", lalu diganti setelah terpasang di klien.
export type VersiPlatform = {
  platform: Platform;
  nama: string; // Web | PWA | Android | iOS
  versi: string; // nomor versi jalur yang sedang dipakai
  label: string; // "Web 4.13.0 · build 283" / "Android 1.0.0"
  // Hanya di aplikasi native: versi isi (web) yang sedang dimuat, mis. "4.13.0 · build 283".
  isi?: string;
  // APK lama sebelum versi dipisah (nomor versinya masih ikut web, mis. 4.10.0).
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
  // Server/prerender = false, klien = cek mode tampilan (hindari beda hasil saat hidrasi).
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
