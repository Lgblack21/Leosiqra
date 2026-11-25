import type { Metadata, Viewport } from 'next';
import { DM_Serif_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const serifDisplay = DM_Serif_Display({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-serif-display',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
});

const SITE_TITLE = 'Leosiqra — Aplikasi Catatan Keuangan Pribadi & Harian';
const SITE_DESCRIPTION =
  'Aplikasi catatan keuangan pribadi & harian. Catat lewat ketik, suara, atau foto struk; saldo, budget, tabungan, dan hutang otomatis. Gratis 14 hari.';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.leosiqra.com'),
  // Setiap halaman jadi canonical ke dirinya sendiri (via metadataBase) —
  // Search Console sempat melaporkan leosiqra.com/http:// sebagai duplikat
  // dari www.leosiqra.com/https:// karena tidak ada tag canonical eksplisit;
  // ini melengkapi redirect di level Worker (lihat cloudflare/src/index.ts).
  alternates: {
    canonical: './',
  },
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  keywords: [
    'Leosiqra',
    'catatan keuangan pribadi',
    'catatan keuangan harian',
    'aplikasi catatan keuangan pribadi',
    'aplikasi catatan keuangan harian',
    'aplikasi pencatat keuangan',
    'aplikasi pencatat keuangan dengan kalkulasi pajak SPT',
    'aplikasi keuangan pribadi kalkulasi PPh otomatis',
    'manajemen keuangan pribadi',
    'kalkulasi pajak SPT online',
    'dashboard finansial',
    'portfolio investasi',
    'aplikasi budgeting Indonesia',
  ],
  icons: {
    icon: '/images/Logo-new.png',
    apple: '/images/Logo-new.png',
  },
  manifest: '/manifest.json',
  // Diperlukan supaya "Add to Home Screen" di iOS jadi PWA standalone yang
  // benar — Web Push di Safari cuma jalan lewat PWA yang sudah di-install
  // seperti ini, tidak bisa langsung dari tab Safari biasa.
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Leosiqra',
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: 'https://www.leosiqra.com',
    siteName: 'Leosiqra',
    images: ['/images/Logo-new.png'],
    locale: 'id_ID',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/images/Logo-new.png'],
  },
};

export const viewport: Viewport = {
  themeColor: '#4f46e5',
  // Tanpa ini, env(safe-area-inset-*) selalu resolve ke 0 di iOS (dipakai
  // bottom tab bar/FAB/bottom sheet baru di /app supaya tidak ketiban home
  // indicator/notch) — inert untuk halaman lain yang tidak memakainya.
  viewportFit: 'cover',
};

const softwareAppJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Leosiqra',
  applicationCategory: 'FinanceApplication',
  operatingSystem: 'Web',
  description: SITE_DESCRIPTION,
  url: 'https://www.leosiqra.com',
  offers: {
    '@type': 'Offer',
    priceCurrency: 'IDR',
    price: '0',
  },
};

// WebSite + Organization: dipakai Google untuk "nama situs" dan logo di hasil
// pencarian (sebelumnya hanya SoftwareApplication). Tanpa sameAs — tautan sosmed
// belum diverifikasi di kode.
const siteJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': 'https://www.leosiqra.com/#website',
      name: 'Leosiqra',
      url: 'https://www.leosiqra.com/',
      inLanguage: 'id-ID',
      publisher: { '@id': 'https://www.leosiqra.com/#organization' },
    },
    {
      '@type': 'Organization',
      '@id': 'https://www.leosiqra.com/#organization',
      name: 'Leosiqra',
      url: 'https://www.leosiqra.com/',
      logo: 'https://www.leosiqra.com/images/Logo-new.png',
    },
  ],
};

import MaintenanceGuard from '@/components/MaintenanceGuard';
import StaleReloadGuard from '@/components/StaleReloadGuard';
import { NoZoomGuard } from '@/components/NoZoomGuard';
import { TEXT_SIZE_BOOT } from '@/lib/textSizeBoot';
import LogoUpdateBanner from '@/components/LogoUpdateBanner';
import { InstallPromptCatcher } from '@/components/install/InstallPromptCatcher';
import { InstallBanner } from '@/components/install/InstallBanner';
import { WebAnalytics } from '@/components/privacy/WebAnalytics';
import { SignupSourceCatcher } from '@/components/SignupSourceCatcher';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`h-full antialiased ${serifDisplay.variable} ${jakarta.variable}`}
      data-scroll-behavior="smooth"
      // Halaman auth menulis data-daypart sebelum hydrate (lihat AuthScene).
      suppressHydrationWarning
    >
      <head>
        {/* Next.js 16's `appleWebApp` metadata cuma nulis tag generik
            "mobile-web-app-capable", bukan versi ber-prefix "apple-" yang
            Safari iOS beneran cek buat mode standalone — tanpa ini, "Add to
            Home Screen" cuma jadi bookmark biasa (bukan app standalone),
            jadi navigator.standalone tetap false dan Web Push tidak jalan. */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        {/* Ukuran teks tersimpan (Pengaturan → Tampilan) diterapkan sebelum halaman digambar. */}
        <script dangerouslySetInnerHTML={{ __html: TEXT_SIZE_BOOT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareAppJsonLd).replace(/</g, '\\u003c') }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd).replace(/</g, '\\u003c') }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <StaleReloadGuard />
        <NoZoomGuard />
        <InstallPromptCatcher />
        <SignupSourceCatcher />
        <LogoUpdateBanner />
        <MaintenanceGuard>{children}</MaintenanceGuard>
        <InstallBanner />
        <WebAnalytics />
      </body>
    </html>
  );
}
