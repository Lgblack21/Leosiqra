import { Capacitor } from '@capacitor/core';

// Pilihan tampilan manual lewat ?tampilan=hp|web|otomatis (tersimpan di perangkat):
// 'hp' = selalu /app, 'web' = selalu /membership, kosong = otomatis per layar.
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

// Tablet = layar sentuh dengan sisi terpendek ≥ 600dp (batas "tablet" Android;
// iPad mini = 744). screen.width/height dalam CSS px = dp dan tidak berubah saat
// layar diputar. Laptop/desktop (pointer utama mouse) tidak dihitung tablet,
// jadi /app di browser desktop tetap tampil versi HP (dipakai untuk pratinjau).
export function isTabletScreen(): boolean {
  if (typeof window === 'undefined') return false;
  const shortest = Math.min(window.screen.width, window.screen.height);
  if (shortest < 600) return false;
  if (Capacitor.isNativePlatform()) return true;
  const touch = navigator.maxTouchPoints > 0 && window.matchMedia?.('(pointer: coarse)').matches;
  return Boolean(touch);
}

// /app di perangkat ini sebaiknya dialihkan ke tampilan web /membership?
// Berlaku untuk APK, aplikasi PWA yang dipasang dari Chrome, dan browser biasa.
export function prefersWebLayout(): boolean {
  const pref = readLayoutPref();
  if (pref === 'hp') return false;
  if (pref === 'web') return true;
  return isTabletScreen();
}

// Halaman /app/x yang punya padanan /membership/x — sisanya ke Ringkasan.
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
};

export function webPathFor(appPath: string): string {
  const seg = appPath.replace(/^\/app\/?/, '').split('/')[0] ?? '';
  if (SAME_PATH.includes(seg)) return `/membership/${seg}`;
  if (MAPPED[seg]) return `/membership/${MAPPED[seg]}`;
  return '/membership/dashboard';
}

// Menu utama untuk user yang sudah masuk, sesuai perangkat: HP → /app,
// tablet & komputer → /membership/dashboard (sama dengan pengalihan di AppShell).
export function homePathForDevice(): string {
  if (typeof window === 'undefined') return '/membership/dashboard';
  const pref = readLayoutPref();
  if (pref === 'hp') return '/app';
  if (pref === 'web') return '/membership/dashboard';
  if (isTabletScreen()) return '/membership/dashboard';
  if (Capacitor.isNativePlatform()) return '/app';
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  return coarse ? '/app' : '/membership/dashboard';
}
