'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { App as CapacitorApp } from '@capacitor/app';
import { auth } from '@/lib/cf-client';
import { onAuthStateChanged } from '@/lib/cf-auth';
import { ThemeProvider, readResolvedTheme, useTheme } from '@/context/ThemeContext';
import { useTema } from '@/lib/tema';
import { usePitaColor } from '@/components/app/AppTopBand';
import { APP_BAR } from '@/lib/themeColor';
import { AppTour } from '@/components/app/AppTour';
import { reportAppOpened } from '@/lib/appUsage';
import { BrandSplash } from '@/components/app/BrandSplash';
import { initNativePush } from '@/lib/nativePush';
import { syncPushSubscription } from '@/lib/pushNotifications';
import { prefersWebLayout, webPathFor } from '@/lib/device';
import { openAppNotificationUrl } from '@/lib/txPrefill';

// Native splash (drawable/splash.png) cuma nyala sekilas selama Android/iOS
// nyiapin Activity — begitu WebView aktif dia langsung ilang, dan APK ini
// muat /app dari server jarak jauh (server.url), jadi ada jeda kosong putih
// sebelum kontennya beneran nongol. launchAutoHide di-set false di
// capacitor.config.ts supaya splash TETAP nempel sampai baris ini yang
// nyuruh dia ilang — persis pas /app siap ditampilkan, bukan tebak-tebakan
// durasi tetap.
const hideSplash = () => {
  if (Capacitor.isNativePlatform()) {
    SplashScreen.hide();
  }
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  // Sekali per pemasangan AppShell: daftar ulang token push walau user sama
  // (logout → /mulai → login lagi = sesi baru).
  const pushBoundRef = useRef(false);
  pathnameRef.current = pathname;

  // Tanpa ini, tombol back hardware Android langsung nutup app (keluar ke
  // launcher) dari halaman manapun di /app/* — dikonfirmasi langsung lewat
  // emulator. Daftar listener sekali di root, baca pathname via ref supaya
  // gak perlu re-attach tiap ganti rute.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listenerPromise = CapacitorApp.addListener('backButton', () => {
      if (pathnameRef.current === '/app') {
        CapacitorApp.minimizeApp();
      } else {
        router.back();
      }
    });
    return () => {
      listenerPromise.then((listener) => listener.remove());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Layar pembuka web (BrandSplash, terang + logo) sudah tampil begitu halaman
  // ini ter-render, jadi splash native (yang versi dark-mode-nya gelap) cukup
  // sampai di sini — tidak perlu menunggu cek sesi selesai.
  useEffect(() => {
    hideSplash();
  }, []);

  // Pakai onAuthStateChanged (bukan panggil /api/auth/me langsung) supaya
  // auth.currentUser terisi — CategorySelect/CurrencySelect yang dipakai di
  // Add Transaction sheet & onboarding butuh itu untuk query data user
  // (lihat pola yang sama di src/app/input-cepat/page.tsx).
  useEffect(() => {
    // Jaring pengaman — kalau karena sebab apa pun cek sesi gak pernah
    // selesai (network macet, dll), splash jangan nyangkut permanen; blank
    // putih masih lebih baik daripada splash yang gak bisa hilang.
    const safetyTimer = setTimeout(hideSplash, 8000);

    const unsub = onAuthStateChanged(auth, (user) => {
      clearTimeout(safetyTimer);
      if (!user) {
        router.replace(`${Capacitor.isNativePlatform() ? '/masuk' : '/mulai'}?next=${encodeURIComponent(pathname)}`);
        hideSplash();
        return;
      }
      // Tablet (layar sentuh ≥ 600dp — APK, PWA, atau browser): pakai tampilan
      // web lengkap web member yang dirancang untuk layar lebar; HP tetap /app.
      if (prefersWebLayout()) {
        window.location.replace(webPathFor(pathname));
        return;
      }
      reportAppOpened('leosiqra');
      // Android: izin & token push (sekali per buka app). Ketuk notifikasi →
      // halaman versi app; pengingat bernominal → sheet Tambah Transaksi.
      const forcePush = !pushBoundRef.current;
      pushBoundRef.current = true;
      void initNativePush(user.uid, (url) => openAppNotificationUrl(url, router.push), forcePush);
      // Web/PWA: izin notifikasi sudah diberi → langganan push dipasang otomatis.
      if (!Capacitor.isNativePlatform()) void syncPushSubscription(user.uid);
      setUserName(user.displayName ?? null);
      setLoading(false);
      hideSplash();
    });
    return () => {
      unsub();
      clearTimeout(safetyTimer);
    };
  }, [router, pathname]);

  return (
    <>
      <BrandSplash ready={!loading} greetingName={userName} />
      {loading && <SplashStatusBar />}
      {!loading && (
        <ThemeProvider barColors={APP_BAR} withTema>
          <ThemedShell>{children}</ThemedShell>
        </ThemeProvider>
      )}
    </>
  );
}

// Kelas .dark diterapkan di div pembungkus ini, bukan <html> root — supaya
// dark mode terisolasi penuh dari /* yang berbagi root layout,
// tanpa perlu menyentuh file itu sama sekali.
function ThemedShell({ children }: { children: React.ReactNode }) {
  const { resolvedTheme } = useTheme();
  const pita = usePitaColor();
  return (
    <div className={resolvedTheme === 'dark' ? 'dark' : ''}>
      <StatusBarShield color={pita} />
      {children}
      <AppTour />
    </div>
  );
}

/**
 * Latar area jam iPhone. PWA iOS dipasang dengan status bar "black-translucent" (lihat
 * app/app/layout.tsx): halaman tembus sampai ke belakang jam dan teks jam selalu putih,
 * jadi area itu kita isi warna pita tema sendiri. Tingginya env(safe-area-inset-top), yang
 * bernilai 0 di Android/APK/tab browser biasa — di sana elemen ini praktis tidak ada.
 */
function StatusBarShield({ color, className }: { color: string; className?: string }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 top-0 h-[env(safe-area-inset-top)] ${className ?? 'z-[80]'}`}
      style={{ backgroundColor: color }}
    />
  );
}

const noSubscribe = () => () => {};

/** Selama splash (sebelum ThemeProvider), di atas splash putih supaya jam tetap terbaca. */
function SplashStatusBar() {
  const { info } = useTema();
  const mode = useSyncExternalStore(noSubscribe, readResolvedTheme, () => null);
  if (!mode) return null;
  return <StatusBarShield color={info.pita[mode]} className="z-[10000]" />;
}
