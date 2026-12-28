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
import { dengarPintasan } from '@/lib/pintasan';
import { tanganiTombolKembali } from '@/lib/tombolKembali';
import { useAppLinkGuard } from '@/lib/useAppLinkGuard';
import { useLangDokumen } from '@/lib/bahasa/teks';
import { isAppMode } from '@/lib/authNext';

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
  const pushBoundRef = useRef(false);
  pathnameRef.current = pathname;

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listenerPromise = CapacitorApp.addListener('backButton', ({ canGoBack }) =>
      tanganiTombolKembali(() => {
        if (pathnameRef.current === '/app') void CapacitorApp.minimizeApp();
        else if (canGoBack) router.back();
        else router.replace('/app');
      }),
    );
    return () => {
      listenerPromise.then((listener) => listener.remove());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useAppLinkGuard(true);

  useEffect(() => {
    hideSplash();
  }, []);

  useEffect(() => {
    const safetyTimer = setTimeout(hideSplash, 8000);
    let pindahTimer: ReturnType<typeof setTimeout> | undefined;

    const unsub = onAuthStateChanged(auth, (user) => {
      clearTimeout(safetyTimer);
      if (!user) {
        const tujuan = `${isAppMode() ? '/masuk' : '/mulai'}?next=${encodeURIComponent(pathname)}`;
        hideSplash();
        clearTimeout(pindahTimer);
        pindahTimer = setTimeout(() => router.replace(tujuan), sisaSplashMs());
        return;
      }
      if (prefersWebLayout()) {
        teruskanSplash();
        window.location.replace(webPathFor(pathname));
        return;
      }
      reportAppOpened('leosiqra');
      const forcePush = !pushBoundRef.current;
      pushBoundRef.current = true;
      void initNativePush(user.uid, (url) => openAppNotificationUrl(url, router.push), forcePush);
      mulaiNotifBank(() => router.push('/app/inbox'));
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

  useEffect(() => {
    if (!loading) return dengarPintasan(router.push);
  }, [loading, router]);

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

function SplashStatusBar() {
  const { info } = useTema();
  const ios = useIosStandaloneShield();
  useEffect(() => applyBarColor(ENTRANCE_BAR), []);
  return ios ? <StatusBarShield color={info.pita[readResolvedTheme()]} className="z-[10000]" /> : null;
}
