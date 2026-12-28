import { Capacitor } from '@capacitor/core';

export const LAYOUT_PREF_KEY = 'leosiqra_tampilan';
export type LayoutPref = 'hp' | 'web' | 'otomatis';

export function readLayoutPref(): LayoutPref {
  if (typeof window === 'undefined') return 'otomatis';
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('tampilan');
    if (fromUrl === 'hp' || fromUrl === 'web' || fromUrl === 'otomatis') {
      if (fromUrl === 'otomatis') localStorage.removeItem(LAYOUT_PREF_KEY);
      else localStorage.setItem(LAYOUT_PREF_KEY, fromUrl);
      return fromUrl;
    }
    const saved = localStorage.getItem(LAYOUT_PREF_KEY);
    return saved === 'hp' || saved === 'web' ? saved : 'otomatis';
  } catch {
    return 'otomatis';
  }
}

export function isTabletScreen(): boolean {
  if (typeof window === 'undefined') return false;
  const shortest = Math.min(window.screen.width, window.screen.height);
  if (shortest < 600) return false;
  if (Capacitor.isNativePlatform()) return true;
  const touch = navigator.maxTouchPoints > 0 && window.matchMedia?.('(pointer: coarse)').matches;
  return Boolean(touch);
}

export function prefersWebLayout(): boolean {
  const pref = readLayoutPref();
  if (pref === 'hp') return false;
  if (pref === 'web') return true;
  return isTabletScreen();
}

const SAME_PATH = [
  'teduh',
  'sehat',
  'olahraga',
  'peta',
  'kanvas',
  'fokus',
  'cerita',
  'stiker',
  'usahaku',
  'cek-keuangan',
  'budget',
  'cards',
  'recurring',
  'makan',
  'langganan',
  'ladang',
  'saran',
  'dompet-bersama',
  'versi',
];
const MAPPED: Record<string, string> = {
  transactions: 'transactions',
  savings: 'tabungan',
  investments: 'investasi',
  profile: 'profile',
  wallet: 'rekening',
  statistics: 'laporan',
  inbox: 'kotak-masuk',
  pajak: 'pajak-center',
  pasar: 'investment',
};

export function webPathFor(appPath: string): string {
  const seg = appPath.replace(/^\/app\/?/, '').split('/')[0] ?? '';
  if (SAME_PATH.includes(seg)) return `/${seg}`;
  if (MAPPED[seg]) return `/${MAPPED[seg]}`;
  return '/dashboard';
}

export function homePathForDevice(): string {
  if (typeof window === 'undefined') return '/dashboard';
  const pref = readLayoutPref();
  if (pref === 'hp') return '/app';
  if (pref === 'web') return '/dashboard';
  if (isTabletScreen()) return '/dashboard';
  if (Capacitor.isNativePlatform()) return '/app';
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  return coarse ? '/app' : '/dashboard';
}
