import type { Metadata } from 'next';

// Judul sendiri (bukan judul beranda) supaya Google mengenali halaman ini sebagai
// halaman "Masuk / Login" yang berbeda dan bisa memunculkannya sebagai sitelink.
export const metadata: Metadata = {
  title: 'Masuk (Login) · Leosiqra',
  description:
    'Masuk ke akun Leosiqra kamu dengan email atau Google untuk lanjut mencatat keuangan pribadi & harian.',
  alternates: { canonical: '/auth/login' },
  robots: { index: true, follow: true },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
