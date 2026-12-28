import type { Metadata, Viewport } from 'next';
import { InputCepatShell } from '@/components/input-cepat/InputCepatShell';
import { WEB_BAR, themeColorFor } from '@/lib/themeColor';

export const metadata: Metadata = {
  title: 'Input Cepat · Leosiqra',
  description: 'Catat transaksi harian dengan cepat dari layar utama HP kamu.',
  manifest: '/input-cepat-manifest.json',
  icons: {
    icon: '/images/ikon/input-cepat-192.png',
    apple: '/images/ikon/input-cepat-180.png',
  },
  appleWebApp: {
    capable: true,
    title: 'Input Cepat',
    statusBarStyle: 'black-translucent',
  },
};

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
