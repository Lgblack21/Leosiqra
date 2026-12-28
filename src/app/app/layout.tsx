import type { Metadata, Viewport } from 'next';
import AppShell from '@/components/app/AppShell';
import { APP_BAR, themeColorFor } from '@/lib/themeColor';
import { IOS_STARTUP_IMAGES } from '@/lib/iosStartupImages';

export const viewport: Viewport = {
  themeColor: themeColorFor(APP_BAR),
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Leosiqra',
    startupImage: IOS_STARTUP_IMAGES,
  },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
