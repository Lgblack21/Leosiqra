import type { Metadata, Viewport } from 'next';
import { IOS_STARTUP_IMAGES } from '@/lib/iosStartupImages';
import { DM_Serif_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { OG_GAMBAR } from '@/lib/metaSitus';
import { WEB_BAR, themeColorFor } from '@/lib/themeColor';

const serifDisplay = DM_Serif_Display({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-serif-display',
  display: 'swap',
  preload: false, // hanya dipakai beberapa judul di area member, website memakai Jakarta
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
    icon: '/images/ikon/lambang.png',
    apple: '/images/ikon/leosiqra-180.png',
  },
  manifest: '/manifest.json',
  // Diperlukan supaya "Add to Home Screen" di iOS jadi PWA standalone yang
  // benar — Web Push di Safari cuma jalan lewat PWA yang sudah di-install
  // seperti ini, tidak bisa langsung dari tab Safari biasa.
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Leosiqra',
    startupImage: IOS_STARTUP_IMAGES,
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: 'https://www.leosiqra.com',
    siteName: 'Leosiqra',
    images: [OG_GAMBAR],
    locale: 'id_ID',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_GAMBAR],
  },
};

export const viewport: Viewport = {
  themeColor: themeColorFor(WEB_BAR),
  // Sengaja TANPA viewport-fit=cover: halaman web (dashboard dkk.) tidak memberi jarak
  // safe-area, jadi di APK (Capacitor SystemBars) dan PWA mereka harus tetap di dalam
  // bilah status & navigasi, bukan full layar. Layout yang memang menangani env(safe-area-*)
  // memasang cover sendiri: /app, /masuk, /tim, /olahragaku, /input-cepat.
};

import MaintenanceGuard from '@/components/MaintenanceGuard';
import StaleReloadGuard from '@/components/StaleReloadGuard';
import VersionWatcher from '@/components/VersionWatcher';
import SinkronOtomatis from '@/components/offline/SinkronOtomatis';
import { NoZoomGuard } from '@/components/NoZoomGuard';
import { TEXT_SIZE_BOOT } from '@/lib/textSizeBoot';
import { TEMA_BOOT } from '@/lib/temaBoot';
import { DEMO_BOOT } from '@/lib/demo/sesi';
import { SPLASH_BOOT } from '@/lib/splashLanjut';
import LogoUpdateBanner from '@/components/LogoUpdateBanner';
import { InstallPromptCatcher } from '@/components/install/InstallPromptCatcher';
import { InstallBanner } from '@/components/install/InstallBanner';
import { JagaToko } from '@/components/install/JagaToko';
import { ApkUpdatePrompt } from '@/components/install/ApkUpdatePrompt';
import { WebAnalytics } from '@/components/privacy/WebAnalytics';
import { SignupSourceCatcher } from '@/components/SignupSourceCatcher';
import BilahDemo from '@/components/demo/BilahDemo';
import KunciAplikasi from '@/components/app/KunciAplikasi';
import LembarIzin from '@/components/privasi/LembarIzin';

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
        {/* Mode demo (/contoh): server & penyimpanan sementara dipasang sebelum skrip lain membaca data. */}
        <script dangerouslySetInnerHTML={{ __html: DEMO_BOOT }} />
        {/* Ukuran teks tersimpan (Pengaturan → Tampilan) diterapkan sebelum halaman digambar. */}
        <script dangerouslySetInnerHTML={{ __html: TEXT_SIZE_BOOT + TEMA_BOOT + SPLASH_BOOT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <StaleReloadGuard />
        <VersionWatcher />
        <SinkronOtomatis />
        <NoZoomGuard />
        <InstallPromptCatcher />
        <SignupSourceCatcher />
        <LogoUpdateBanner />
        <MaintenanceGuard>{children}</MaintenanceGuard>
        <InstallBanner />
        <ApkUpdatePrompt />
        <JagaToko />
        <LembarIzin />
        <KunciAplikasi />
        <BilahDemo />
        <WebAnalytics />
      </body>
    </html>
  );
}
