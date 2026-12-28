import { metaSitus } from '@/lib/metaSitus';

export const metadata = metaSitus({
  title: 'Pasang Aplikasi Leosiqra & Input Cepat di HP | Leosiqra',
  description:
    'Unduh APK Leosiqra untuk Android, atau pasang di layar utama iPhone lewat Safari. Input Cepat bisa dipasang berdampingan.',
  path: '/install',
});

export default function InstallLayout({ children }: { children: React.ReactNode }) {
  return children;
}
