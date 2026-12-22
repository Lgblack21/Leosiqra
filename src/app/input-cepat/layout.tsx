import type { Metadata, Viewport } from 'next';
import { InputCepatShell } from '@/components/input-cepat/InputCepatShell';
import { WEB_BAR, themeColorFor } from '@/lib/themeColor';

// Metadata terpisah supaya saat "Add to Home Screen"/"Install app" (iPhone
// Safari maupun Android Chrome), ikonnya membuka halaman ini dalam mode
// standalone (tanpa address bar) dengan judul "Input Cepat". `manifest` dipakai
// Android/Chrome untuk mode standalone; `appleWebApp` dipakai iOS Safari.
export const metadata: Metadata = {
  title: 'Input Cepat · Leosiqra',
  description: 'Catat transaksi harian dengan cepat dari layar utama HP kamu.',
  // id & scope sendiri (lihat manifest) supaya bisa terpasang berdampingan
  // dengan aplikasi utama Leosiqra tanpa saling "merebut" link di Android,
  // dan ikonnya beda supaya tidak tertukar di layar utama.
  manifest: '/input-cepat-manifest.json',
  icons: {
    icon: '/images/ikon/input-cepat-192.png',
    apple: '/images/ikon/input-cepat-180.png',
  },
  // Status bar tembus (sama dengan /app): warna pita tema sampai ke area jam iPhone
  // (diisi StatusBarShield, karena iOS tidak mengikuti theme-color untuk PWA terpasang).
  appleWebApp: {
    capable: true,
    title: 'Input Cepat',
    statusBarStyle: 'black-translucent',
  },
};

// Mode aplikasi: kunci zoom sejak render pertama (lihat juga NoZoomGuard).
export const viewport: Viewport = {
  themeColor: themeColorFor(WEB_BAR),
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function InputCepatLayout({ children }: { children: React.ReactNode }) {
  return <InputCepatShell>{children}</InputCepatShell>;
}
