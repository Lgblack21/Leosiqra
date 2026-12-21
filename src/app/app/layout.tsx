import type { Metadata, Viewport } from 'next';
import AppShell from '@/components/app/AppShell';
import { APP_BAR, themeColorFor } from '@/lib/themeColor';

// Mode aplikasi: kunci zoom sejak render pertama (lihat juga NoZoomGuard) —
// halaman tidak ter-zoom sendiri saat input difokus atau ter-pinch tak sengaja.
export const viewport: Viewport = {
  themeColor: themeColorFor(APP_BAR),
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

// iPhone (PWA dari layar utama): status bar tembus supaya warna pita tema sampai ke area jam.
// iOS tidak mengikuti theme-color untuk PWA terpasang, jadi area itu diisi sendiri
// (StatusBarShield di AppShell) dan halaman yang tidak punya pita diberi jarak atas (globals.css).
export const metadata: Metadata = {
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Leosiqra' },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
