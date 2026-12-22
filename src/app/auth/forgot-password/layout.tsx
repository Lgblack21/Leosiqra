import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Lupa Kata Sandi · Leosiqra',
  description: 'Minta tautan untuk membuat kata sandi baru akun Leosiqra lewat email.',
  alternates: { canonical: '/auth/forgot-password' },
};

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
