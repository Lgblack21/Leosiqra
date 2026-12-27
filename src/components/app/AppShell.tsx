'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { App as CapacitorApp } from '@capacitor/app';
import { auth } from '@/lib/cf-client';
import { onAuthStateChanged } from '@/lib/cf-auth';
import { ThemeProvider, readResolvedTheme, useTheme } from '@/context/ThemeContext';
import { useTema } from '@/lib/tema';
import { StatusBarShield, usePitaColor } from '@/components/app/AppTopBand';
import { APP_BAR, applyBarColor } from '@/lib/themeColor';
import { ENTRANCE_BAR } from '@/components/app/AppEntrance';
import { useIosStandaloneShield } from '@/components/app/AppAuthLayout';
import { teruskanSplash } from '@/lib/splashLanjut';
import { AppTour } from '@/components/app/AppTour';
import { reportAppOpened } from '@/lib/appUsage';
import { BrandSplash, sisaSplashMs } from '@/components/app/BrandSplash';
import { initNativePush } from '@/lib/nativePush';
import { mulaiNotifBank } from '@/lib/notifBank';
import { syncPushSubscription } from '@/lib/pushNotifications';
import { prefersWebLayout, webPathFor } from '@/lib/device';
import { openAppNotificationUrl } from '@/lib/txPrefill';
import { useAppLinkGuard } from '@/lib/useAppLinkGuard';
import { useLangDokumen } from '@/lib/bahasa/teks';
import { isAppMode } from '@/lib/authNext';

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
  // (logout → /masuk → login lagi = sesi baru).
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

  // Tautan ke halaman web member di komponen bersama → versi /app-nya.
  useAppLinkGuard(true);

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
    let pindahTimer: ReturnType<typeof setTimeout> | undefined;

    const unsub = onAuthStateChanged(auth, (user) => {
      clearTimeout(safetyTimer);
      if (!user) {
        // Dibuka sebagai aplikasi (APK atau PWA terpasang) → layar masuk aplikasi;
        // /app di browser biasa tetap ke perkenalan /mulai.
        // Logo pembuka tetap terlihat sebentar dulu (sama seperti saat sudah masuk), baru pindah.
        const tujuan = `${isAppMode() ? '/masuk' : '/mulai'}?next=${encodeURIComponent(pathname)}`;
        hideSplash();
        clearTimeout(pindahTimer);
        pindahTimer = setTimeout(() => router.replace(tujuan), sisaSplashMs());
        return;
      }
      // Tablet (layar sentuh ≥ 600dp — APK, PWA, atau browser): pakai tampilan
      // web lengkap web member yang dirancang untuk layar lebar; HP tetap /app.
      if (prefersWebLayout()) {
        teruskanSplash(); // halaman web melanjutkan splash yang sama, bukan layar kosong
        window.location.replace(webPathFor(pathname));
        return;
      }
      reportAppOpened('leosiqra');
      // Android: izin & token push (sekali per buka app). Ketuk notifikasi →
      // halaman versi app; pengingat bernominal → sheet Tambah Transaksi.
      const forcePush = !pushBoundRef.current;
      pushBoundRef.current = true;
      void initNativePush(user.uid, (url) => openAppNotificationUrl(url, router.push), forcePush);
      mulaiNotifBank(() => router.push('/app/inbox'));
      // Web/PWA: izin notifikasi sudah diberi → langganan push dipasang otomatis.
      if (!Capacitor.isNativePlatform()) void syncPushSubscription(user.uid);
      setUserName(user.displayName ?? null);
      setLoading(false);
      hideSplash();
    });
    return () => {
      unsub();
      clearTimeout(safetyTimer);
      clearTimeout(pindahTimer);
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
  useLangDokumen();
  return (
    <div className={resolvedTheme === 'dark' ? 'dark' : ''}>
      <StatusBarShield color={pita} />
      {children}
      <AppTour />
    </div>
  );
}

/** Bilah status selama splash: iPhone PWA (jam putih) diberi warna pita, selain itu menyatu dengan latar splash. */
function SplashStatusBar() {
  const { info } = useTema();
  const ios = useIosStandaloneShield();
  useEffect(() => applyBarColor(ENTRANCE_BAR), []);
  return ios ? <StatusBarShield color={info.pita[readResolvedTheme()]} className="z-[10000]" /> : null;
}
