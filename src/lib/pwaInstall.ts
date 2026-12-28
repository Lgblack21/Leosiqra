'use client';

import { useSyncExternalStore } from 'react';
import { isStandaloneDisplay } from '@/lib/pushNotifications';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

let started = false;
export function startInstallPromptCapture() {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    installed = true;
    notify();
  });
}

type Snapshot = 'available' | 'installed' | 'unavailable';
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const getSnapshot = (): Snapshot => (installed ? 'installed' : deferred ? 'available' : 'unavailable');

export function useInstallPrompt() {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => 'unavailable' as Snapshot);
  const promptInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const ev = deferred;
    if (!ev) return 'unavailable';
    await ev.prompt();
    const { outcome } = await ev.userChoice;
    deferred = null;
    if (outcome === 'accepted') installed = true;
    notify();
    return outcome;
  };
  return { state, promptInstall };
}

export type Platform = 'ios' | 'android' | 'desktop';

export function detectPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/android/i.test(ua)) return 'android';
  if (
    /Linux/.test(ua) &&
    !/CrOS/.test(ua) &&
    navigator.maxTouchPoints > 0 &&
    window.matchMedia?.('(pointer: coarse)').matches
  ) {
    return 'android';
  }
  return 'desktop';
}

export function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined' || isNativeApp()) return false;
  return /FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly|Twitter|WhatsApp|; wv\)/i.test(navigator.userAgent);
}

export function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export { isStandaloneDisplay };
