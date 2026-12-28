import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Tim · Leosiqra',
  description: 'Aplikasi tim usaha: kasir, petugas, dan penagih.',
  manifest: '/tim-manifest.json',
  icons: {
    icon: '/images/ikon/tim-192.png',
    apple: '/images/ikon/tim-180.png',
  },
  appleWebApp: {
    capable: true,
    title: 'Tim',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: '#0f2a5c',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function TimLayout({ children }: { children: React.ReactNode }) {
  return children;
}
