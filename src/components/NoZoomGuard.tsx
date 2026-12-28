'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Capacitor } from '@capacitor/core';
import { isStandaloneDisplay } from '@/lib/pushNotifications';

const APP_ROUTES = /^\/(app|input-cepat|olahragaku)(\/|$)/;
const COVER_ROUTES = /^\/(app|input-cepat|olahragaku|tim|masuk)(\/|$)/;
const lockedViewport = (cover: boolean) =>
  `width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no${cover ? ', viewport-fit=cover' : ''}`;

export function NoZoomGuard() {
  const pathname = usePathname();

  useEffect(() => {
    const locked = Capacitor.isNativePlatform() || isStandaloneDisplay() || APP_ROUTES.test(pathname ?? '');
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    const html = document.documentElement;
    if (!locked || !meta) return;

    const original = meta.getAttribute('content') ?? '';
    meta.setAttribute('content', lockedViewport(COVER_ROUTES.test(pathname ?? '')));
    html.classList.add('no-zoom');

    const blockGesture = (e: Event) => e.preventDefault();
    const blockMultiTouch = (e: TouchEvent) => {
      if (e.touches.length > 1) e.preventDefault();
    };
    document.addEventListener('gesturestart', blockGesture, { passive: false });
    document.addEventListener('gesturechange', blockGesture, { passive: false });
    document.addEventListener('touchmove', blockMultiTouch, { passive: false });

    return () => {
      meta.setAttribute('content', original);
      html.classList.remove('no-zoom');
      document.removeEventListener('gesturestart', blockGesture);
      document.removeEventListener('gesturechange', blockGesture);
      document.removeEventListener('touchmove', blockMultiTouch);
    };
  }, [pathname]);

  return null;
}
