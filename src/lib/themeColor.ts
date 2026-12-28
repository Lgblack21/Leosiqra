// Warna bilah sistem HP (status bar & bilah navigasi Android di PWA/Chrome) —
// diatur lewat <meta name="theme-color">. Dulu ungu (#4f46e5) dan menempel di
// bawah layar; sekarang menyatu dengan latar halaman dan ikut terang/gelap.
// Nilai statis (sebelum JS jalan) ikut tema HP lewat media query; begitu
// ThemeProvider aktif, warnanya ikut pilihan tema di Pengaturan (bisa beda
// dari tema HP).
import type { Viewport } from 'next';
import { setNativeBarColor } from '@/lib/bilahSistem';

export type BarColors = { light: string; dark: string };

/** Latar web web member (bg-[#f6f7fb]) & versi gelapnya (--web-bg). */
export const WEB_BAR: BarColors = { light: '#f6f7fb', dark: '#0b1020' };
/** Latar /app (bg-slate-50 / dark:bg-slate-950). */
export const APP_BAR: BarColors = { light: '#f8fafc', dark: '#020617' };

export const themeColorFor = (c: BarColors): Viewport['themeColor'] => [
  { media: '(prefers-color-scheme: light)', color: c.light },
  { media: '(prefers-color-scheme: dark)', color: c.dark },
];

/**
 * Timpa semua <meta name="theme-color"> dengan satu warna. Mengembalikan
 * fungsi untuk memulihkan isi aslinya (dipanggil saat ThemeProvider dilepas,
 * mis. pindah ke halaman publik yang tidak punya mode gelap sendiri).
 */
export function applyBarColor(color: string): () => void {
  // APK Android: warnai juga area bilah status native (meta theme-color tidak berlaku di WebView).
  setNativeBarColor(color);
  const metas = Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'));
  const saved = metas.map((m) => [m, m.content] as const);
  if (metas.length === 0) {
    const m = document.createElement('meta');
    m.name = 'theme-color';
    m.content = color;
    document.head.appendChild(m);
    return () => m.remove();
  }
  metas.forEach((m) => (m.content = color));
  return () => {
    saved.forEach(([m, c]) => (m.content = c));
    if (saved[0]) setNativeBarColor(saved[0][1]);
  };
}
