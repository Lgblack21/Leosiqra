import type { Metadata, Viewport } from 'next';

// Olahragaku bisa dipasang sendiri di layar utama (Android Chrome & iPhone Safari), terpisah dari
// aplikasi Leosiqra: id & scope /olahragaku, ikon hijau dumbel, judul "Olahragaku". Pola sama dengan
// /input-cepat & /tim. Akun & data tetap sama (cookie sesi leosiqra.com); di dalamnya tidak ada
// tautan ke halaman Leosiqra lain (OlahragakuShell).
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
  themeColor: '#f8fafc', // bawaan terang (tema Olahragaku sendiri); mode malam diatur ThemeProvider
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function OlahragakuLayout({ children }: { children: React.ReactNode }) {
  return children;
}
