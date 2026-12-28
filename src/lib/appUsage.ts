'use client';

import { cloudflareApi } from '@/lib/cloudflare-api';
import { isStandaloneDisplay } from '@/lib/pushNotifications';

export type InstalledApp = 'leosiqra' | 'input-cepat';

const REPORT_EVERY_MS = 12 * 60 * 60 * 1000;

export function reportAppOpened(app: InstalledApp) {
  if (typeof window === 'undefined' || !isStandaloneDisplay()) return;
  const key = `leosiqra:app-opened-reported:${app}`;
  try {
    const last = Number(localStorage.getItem(key) || 0);
    if (Date.now() - last < REPORT_EVERY_MS) return;
    localStorage.setItem(key, String(Date.now()));
  } catch {
  }
  cloudflareApi('/api/member/app-opened', { method: 'POST', json: { app } }).catch(() => {
  });
}
