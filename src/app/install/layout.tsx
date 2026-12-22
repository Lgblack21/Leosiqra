import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pasang Aplikasi Leosiqra & Input Cepat di HP | Leosiqra',
  description:
    'Unduh APK Leosiqra untuk Android, atau pasang di layar utama iPhone lewat Safari. Input Cepat bisa dipasang berdampingan.',
  alternates: { canonical: '/install' },
};

export default function InstallLayout({ children }: { children: React.ReactNode }) {
  return children;
}
