import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Olahragaku · Leosiqra',
  description: 'Program diet, latihan, catat makan, dan timbangan dalam satu aplikasi.',
  manifest: '/olahragaku-manifest.json',
  icons: {
    icon: '/images/ikon/olahragaku-192.png',
    apple: '/images/ikon/olahragaku-180.png',
  },
  appleWebApp: {
    capable: true,
    title: 'Olahragaku',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: '#f8fafc',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function OlahragakuLayout({ children }: { children: React.ReactNode }) {
  return children;
}
