import type { Metadata } from 'next';

// Dibuka dari tautan email (berisi token) → tidak untuk mesin pencari.
export const metadata: Metadata = {
  title: 'Buat Kata Sandi Baru · Leosiqra',
  description: 'Buat kata sandi baru untuk akun Leosiqra.',
  alternates: { canonical: '/auth/reset-password' },
  robots: { index: false, follow: false },
};

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
